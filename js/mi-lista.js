// ==========================================
// MI LISTA Y PROGRESO DE ANIME
// Almacenamiento 100% local (localStorage) + Buscador AniList GraphQL
// Respaldo: Supabase anime_catalog y alta manual
// ==========================================
const MYLIST_STORAGE_KEY = "calculadora_anime_mi_lista_v1";
const MYLIST_ANILIST_URL = "https://graphql.anilist.co";
const MYLIST_CACHE_PREFIX = "ca_mylist_anilist_v1:";
const MYLIST_DEBOUNCE_MS = 300;
const MYLIST_DEFAULT_DURATION = 24;

const MYLIST_SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const MYLIST_SUPABASE_ANON_KEY =
  "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";

const MYLIST_ANILIST_QUERY = `
  query ($search: String, $perPage: Int) {
    Page(page: 1, perPage: $perPage) {
      media(
        search: $search
        type: ANIME
        isAdult: false
        sort: [SEARCH_MATCH, POPULARITY_DESC]
      ) {
        id
        title {
          romaji
          english
        }
        coverImage {
          large
        }
        episodes
        duration
        format
        seasonYear
      }
    }
  }
`;

const VALID_STATUSES = new Set(["watching", "pending", "completed"]);

let myList = [];
let activeFilter = "all";
let searchTimer = null;
let activeSearchReqId = 0;
let lastSearchResults = [];
let myListSupabase = null;
let feedbackTimer = null;

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function sanitizeImageUrl(url) {
  if (!url || typeof url !== "string") return "";
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : "";
}

function getInitials(title) {
  const words = String(title || "A")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return String(words[0] || "A")
    .slice(0, 2)
    .toUpperCase();
}

function formatHours(totalMinutes) {
  const mins = Math.max(0, Math.round(Number(totalMinutes) || 0));
  if (mins === 0) return "0 h";
  const hours = mins / 60;
  if (hours < 10) {
    return `${hours.toFixed(1).replace(/\.0$/, "")} h`;
  }
  return `${Math.round(hours).toLocaleString("es-MX")} h`;
}

function normalizeEntry(raw) {
  if (!raw || typeof raw !== "object") return null;
  const title = String(raw.title || "").trim();
  if (!title) return null;

  const episodesTotal = Math.max(0, Math.floor(Number(raw.episodes_total) || 0));
  let episodesWatched = Math.max(
    0,
    Math.floor(Number(raw.episodes_watched) || 0),
  );
  if (episodesTotal > 0 && episodesWatched > episodesTotal) {
    episodesWatched = episodesTotal;
  }

  const duration = Math.max(
    1,
    Math.min(240, Math.floor(Number(raw.duration) || MYLIST_DEFAULT_DURATION)),
  );
  const status = VALID_STATUSES.has(raw.status) ? raw.status : "watching";
  const anilistId =
    raw.anilist_id !== undefined && raw.anilist_id !== null
      ? raw.anilist_id
      : `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

  return {
    anilist_id: anilistId,
    title: title.slice(0, 140),
    cover_image: sanitizeImageUrl(raw.cover_image),
    episodes_total: episodesTotal,
    episodes_watched: episodesWatched,
    duration,
    status,
    added_at:
      typeof raw.added_at === "string" && raw.added_at
        ? raw.added_at
        : new Date().toISOString(),
  };
}

function loadListFromStorage() {
  try {
    const raw = localStorage.getItem(MYLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeEntry).filter(Boolean);
  } catch {
    return [];
  }
}

function saveListToStorage() {
  try {
    localStorage.setItem(MYLIST_STORAGE_KEY, JSON.stringify(myList));
  } catch {
    showFeedback(
      "No se pudo guardar en localStorage (espacio lleno o modo privado).",
      true,
    );
  }
}

function showFeedback(message, isError = false) {
  const el = document.getElementById("myListFeedback");
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("is-error", Boolean(isError));
  el.hidden = false;

  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => {
    el.hidden = true;
  }, 4200);
}

function getSupabaseClient() {
  if (myListSupabase) return myListSupabase;
  if (
    window.supabase &&
    typeof window.supabase.createClient === "function"
  ) {
    myListSupabase = window.supabase.createClient(
      MYLIST_SUPABASE_URL,
      MYLIST_SUPABASE_ANON_KEY,
    );
  }
  return myListSupabase;
}

function buildRemainingCalculatorUrl(entry) {
  const params = new URLSearchParams();
  params.set("anime", entry.title.slice(0, 60));
  const remaining =
    entry.episodes_total > 0
      ? Math.max(0, entry.episodes_total - entry.episodes_watched)
      : 0;
  const epsToCalc = remaining > 0 ? remaining : entry.episodes_total || 12;
  params.set("eps", String(epsToCalc));
  params.set("total", String(epsToCalc));
  return `index.html?${params.toString()}`;
}

function renderSummary() {
  const totalAnimesEl = document.getElementById("statTotalAnimes");
  const breakdownEl = document.getElementById("statBreakdownLabel");
  const totalEpsEl = document.getElementById("statTotalEpisodes");
  const hoursWatchedEl = document.getElementById("statHoursWatched");
  const hoursPendingEl = document.getElementById("statHoursPending");

  let watchingCount = 0;
  let completedCount = 0;
  let totalEpisodesWatched = 0;
  let totalMinutesWatched = 0;
  let totalMinutesPendingWatching = 0;

  for (const item of myList) {
    if (item.status === "watching") watchingCount++;
    if (item.status === "completed") completedCount++;

    const watched = item.episodes_watched || 0;
    const duration = item.duration || MYLIST_DEFAULT_DURATION;
    totalEpisodesWatched += watched;
    totalMinutesWatched += watched * duration;

    if (item.status === "watching" && item.episodes_total > watched) {
      totalMinutesPendingWatching +=
        (item.episodes_total - watched) * duration;
    }
  }

  if (totalAnimesEl) {
    totalAnimesEl.textContent = myList.length.toLocaleString("es-MX");
  }
  if (breakdownEl) {
    breakdownEl.textContent = `${watchingCount} viendo · ${completedCount} completados`;
  }
  if (totalEpsEl) {
    totalEpsEl.textContent = totalEpisodesWatched.toLocaleString("es-MX");
  }
  if (hoursWatchedEl) {
    hoursWatchedEl.textContent = formatHours(totalMinutesWatched);
  }
  if (hoursPendingEl) {
    hoursPendingEl.textContent = formatHours(totalMinutesPendingWatching);
  }
}

function renderList() {
  renderSummary();

  const container = document.getElementById("myListContainer");
  if (!container) return;

  const filtered =
    activeFilter === "all"
      ? myList
      : myList.filter((item) => item.status === activeFilter);

  if (!filtered.length) {
    const emptyTitle =
      myList.length === 0
        ? "Tu lista todavía está vacía"
        : "No hay animes en esta categoría";
    const emptyText =
      myList.length === 0
        ? "Usa el buscador de arriba para agregar cualquier anime de AniList o regístralo manualmente."
        : "Cambia el filtro de estado o actualiza el progreso de tus series.";

    container.innerHTML = `
      <div class="mylist-empty-state">
        <h3>${escapeHtml(emptyTitle)}</h3>
        <p>${escapeHtml(emptyText)}</p>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered
    .map((item) => {
      const idStr = String(item.anilist_id);
      const total = item.episodes_total;
      const watched = item.episodes_watched;
      const pct =
        total > 0
          ? Math.min(100, Math.round((watched / total) * 100))
          : item.status === "completed"
            ? 100
            : 0;
      const isDone = item.status === "completed" || (total > 0 && watched >= total);
      const remaining = total > 0 ? Math.max(0, total - watched) : 0;
      const progressLabel =
        total > 0 ? `${watched} / ${total} eps (${pct}%)` : `${watched} eps vistos`;
      const metaParts = [`${item.duration} min/ep`];
      if (remaining > 0) {
        metaParts.push(
          `Faltan ${remaining} ep (${formatHours(remaining * item.duration)})`,
        );
      } else if (total > 0) {
        metaParts.push("Completado");
      }

      const coverHtml = item.cover_image
        ? `<img class="mylist-card-cover" src="${escapeHtml(item.cover_image)}" alt="" loading="lazy" />`
        : `<div class="mylist-card-cover" aria-hidden="true">${escapeHtml(getInitials(item.title))}</div>`;

      const calcUrl = buildRemainingCalculatorUrl(item);

      return `
        <article class="mylist-card" data-anime-id="${escapeHtml(idStr)}">
          ${coverHtml}
          <div class="mylist-card-body">
            <div class="mylist-card-top">
              <h3 class="mylist-card-title">${escapeHtml(item.title)}</h3>
              <span class="mylist-card-meta">${escapeHtml(metaParts.join(" · "))}</span>
            </div>
            <div class="mylist-progress-row">
              <div class="mylist-progress-track" aria-hidden="true">
                <div class="mylist-progress-fill ${isDone ? "is-completed" : ""}" style="width: ${pct}%"></div>
              </div>
              <span class="mylist-progress-text">${escapeHtml(progressLabel)}</span>
            </div>
          </div>
          <div class="mylist-card-controls">
            <div class="mylist-ep-stepper">
              <button
                type="button"
                class="mylist-step-btn"
                data-action="dec"
                data-id="${escapeHtml(idStr)}"
                aria-label="Restar un episodio a ${escapeHtml(item.title)}"
                ${watched <= 0 ? "disabled" : ""}
              >-1</button>
              <input
                type="number"
                class="mylist-ep-input"
                data-action="ep-input"
                data-id="${escapeHtml(idStr)}"
                min="0"
                ${total > 0 ? `max="${total}"` : ""}
                value="${watched}"
                inputmode="numeric"
                aria-label="Episodios vistos de ${escapeHtml(item.title)}"
              />
              <button
                type="button"
                class="mylist-step-btn"
                data-action="inc"
                data-id="${escapeHtml(idStr)}"
                aria-label="Sumar un episodio a ${escapeHtml(item.title)}"
                ${total > 0 && watched >= total ? "disabled" : ""}
              >+1</button>
              <select
                class="mylist-status-select"
                data-action="status"
                data-id="${escapeHtml(idStr)}"
                aria-label="Estado de ${escapeHtml(item.title)}"
              >
                <option value="watching" ${item.status === "watching" ? "selected" : ""}>Viendo</option>
                <option value="pending" ${item.status === "pending" ? "selected" : ""}>Pendiente</option>
                <option value="completed" ${item.status === "completed" ? "selected" : ""}>Completado</option>
              </select>
            </div>
            <div class="mylist-card-actions">
              <a href="${escapeHtml(calcUrl)}" class="mylist-calc-link">Calcular restante</a>
              <button
                type="button"
                class="mylist-delete-btn"
                data-action="delete"
                data-id="${escapeHtml(idStr)}"
              >Eliminar</button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function addAnimeToList(candidate) {
  const existing = myList.find(
    (item) => String(item.anilist_id) === String(candidate.anilist_id),
  );
  if (existing) {
    showFeedback(`"${existing.title}" ya está en tu lista.`);
    return false;
  }

  const entry = normalizeEntry({
    ...candidate,
    episodes_watched: 0,
    status: "watching",
    added_at: new Date().toISOString(),
  });
  if (!entry) return false;

  myList.unshift(entry);
  saveListToStorage();
  renderList();
  showFeedback(`Se agregó "${entry.title}" a tu lista.`);
  return true;
}

function setEpisodeCount(idStr, rawValue) {
  const item = myList.find((x) => String(x.anilist_id) === idStr);
  if (!item) return;

  const parsed = Math.floor(Number(rawValue));
  let next = Number.isFinite(parsed) ? Math.max(0, parsed) : item.episodes_watched;

  if (item.episodes_total > 0) {
    next = Math.min(item.episodes_total, next);
    if (next >= item.episodes_total) {
      item.status = "completed";
    } else if (item.status === "completed") {
      item.status = "watching";
    } else if (next > 0 && item.status === "pending") {
      item.status = "watching";
    }
  } else if (next > 0 && item.status === "pending") {
    item.status = "watching";
  }

  item.episodes_watched = next;
  saveListToStorage();
  renderList();
}

function updateEpisodeDelta(idStr, delta) {
  const item = myList.find((x) => String(x.anilist_id) === idStr);
  if (!item) return;
  setEpisodeCount(idStr, item.episodes_watched + delta);
}

function updateItemStatus(idStr, nextStatus) {
  if (!VALID_STATUSES.has(nextStatus)) return;
  const item = myList.find((x) => String(x.anilist_id) === idStr);
  if (!item) return;

  item.status = nextStatus;
  if (nextStatus === "completed" && item.episodes_total > 0) {
    item.episodes_watched = item.episodes_total;
  }

  saveListToStorage();
  renderList();
}

function deleteItem(idStr) {
  const idx = myList.findIndex((x) => String(x.anilist_id) === idStr);
  if (idx === -1) return;
  const [removed] = myList.splice(idx, 1);
  saveListToStorage();
  renderList();
  showFeedback(`Se eliminó "${removed.title}" de tu lista.`);
}

// ==========================================
// BUSCADOR (AniList GraphQL + caché sessionStorage + fallback Supabase)
// ==========================================
function getCachedSearch(queryKey) {
  try {
    const raw = sessionStorage.getItem(MYLIST_CACHE_PREFIX + queryKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function setCachedSearch(queryKey, items) {
  try {
    sessionStorage.setItem(
      MYLIST_CACHE_PREFIX + queryKey,
      JSON.stringify(items),
    );
  } catch {
    // Ignorar cuota de sessionStorage
  }
}

async function searchAniList(query) {
  const key = query.toLowerCase();
  const cached = getCachedSearch(key);
  if (cached) return { source: "anilist", items: cached };

  const response = await fetch(MYLIST_ANILIST_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      query: MYLIST_ANILIST_QUERY,
      variables: { search: query, perPage: 8 },
    }),
  });

  if (!response.ok) {
    throw new Error(`AniList HTTP ${response.status}`);
  }

  const payload = await response.json();
  const media = payload?.data?.Page?.media;
  if (!Array.isArray(media)) {
    throw new Error("Respuesta inválida de AniList");
  }

  const normalized = media.map((m) => ({
    anilist_id: m.id,
    title:
      (m.title?.english || m.title?.romaji || `Anime #${m.id}`).trim(),
    cover_image: sanitizeImageUrl(m.coverImage?.large),
    episodes_total: Math.max(0, Number(m.episodes) || 0),
    duration: Math.max(1, Number(m.duration) || MYLIST_DEFAULT_DURATION),
    meta: [
      m.episodes ? `${m.episodes} eps` : "Eps por confirmar",
      `${m.duration || MYLIST_DEFAULT_DURATION} min`,
      m.seasonYear || m.format || "",
    ]
      .filter(Boolean)
      .join(" · "),
  }));

  setCachedSearch(key, normalized);
  return { source: "anilist", items: normalized };
}

async function searchSupabaseFallback(query) {
  const client = getSupabaseClient();
  if (!client) return [];

  const safePattern = `%${query.replace(/[%_]/g, "")}%`;
  const { data, error } = await client
    .from("anime_catalog")
    .select(
      "anilist_id, title_english, title_romaji, cover_image, episodes, duration",
    )
    .or(
      `title_english.ilike.${safePattern},title_romaji.ilike.${safePattern}`,
    )
    .limit(8);

  if (error || !Array.isArray(data)) return [];

  return data.map((row) => ({
    anilist_id: row.anilist_id,
    title: String(
      row.title_english || row.title_romaji || `Anime #${row.anilist_id}`,
    ).trim(),
    cover_image: sanitizeImageUrl(row.cover_image),
    episodes_total: Math.max(0, Number(row.episodes) || 0),
    duration: Math.max(1, Number(row.duration) || MYLIST_DEFAULT_DURATION),
    meta: [
      row.episodes ? `${row.episodes} eps` : "Eps por confirmar",
      `${row.duration || MYLIST_DEFAULT_DURATION} min`,
      "Catálogo respaldo",
    ].join(" · "),
  }));
}

function renderSearchResults(items, statusNote = "") {
  const box = document.getElementById("myListSearchResults");
  if (!box) return;

  lastSearchResults = items;

  if (!items.length) {
    box.innerHTML = `
      <div class="mylist-search-status">
        <span>${escapeHtml(statusNote || "No se encontraron resultados. Puedes agregarlo manualmente.")}</span>
      </div>
    `;
    box.hidden = false;
    return;
  }

  const existingIds = new Set(myList.map((x) => String(x.anilist_id)));
  const headerNote = statusNote
    ? `<div class="mylist-search-status"><span>${escapeHtml(statusNote)}</span></div>`
    : "";

  box.innerHTML =
    headerNote +
    items
      .map((item, idx) => {
        const alreadyInList = existingIds.has(String(item.anilist_id));
        const coverHtml = item.cover_image
          ? `<img class="mylist-search-cover" src="${escapeHtml(item.cover_image)}" alt="" loading="lazy" />`
          : `<div class="mylist-search-cover" aria-hidden="true">${escapeHtml(getInitials(item.title))}</div>`;

        return `
          <div class="mylist-search-item">
            ${coverHtml}
            <div class="mylist-search-info">
              <div class="mylist-search-name">${escapeHtml(item.title)}</div>
              <div class="mylist-search-meta">${escapeHtml(item.meta || "")}</div>
            </div>
            <button
              type="button"
              class="mylist-add-btn"
              data-add-index="${idx}"
              ${alreadyInList ? "disabled" : ""}
            >${alreadyInList ? "En tu lista" : "+ Agregar"}</button>
          </div>
        `;
      })
      .join("");

  box.hidden = false;
}

async function handleSearchInput(rawValue) {
  const box = document.getElementById("myListSearchResults");
  const query = rawValue.trim();

  if (query.length < 2) {
    if (box) {
      box.hidden = true;
      box.innerHTML = "";
    }
    lastSearchResults = [];
    return;
  }

  const reqId = ++activeSearchReqId;
  if (box) {
    box.innerHTML = `<div class="mylist-search-status"><span>Buscando "${escapeHtml(query)}"…</span></div>`;
    box.hidden = false;
  }

  try {
    const res = await searchAniList(query);
    if (reqId !== activeSearchReqId) return;
    renderSearchResults(res.items);
  } catch {
    if (reqId !== activeSearchReqId) return;
    const fallbackItems = await searchSupabaseFallback(query);
    if (reqId !== activeSearchReqId) return;

    if (fallbackItems.length) {
      renderSearchResults(
        fallbackItems,
        "AniList no respondió; mostrando resultados del catálogo de respaldo.",
      );
    } else {
      renderSearchResults(
        [],
        "AniList no respondió en este momento. Usa '+ Agregar manualmente' para añadir tu anime.",
      );
      const manualForm = document.getElementById("manualAddForm");
      const manualToggle = document.getElementById("toggleManualAddBtn");
      if (manualForm && manualForm.hidden) {
        manualForm.hidden = false;
        if (manualToggle) manualToggle.setAttribute("aria-expanded", "true");
      }
    }
  }
}

// ==========================================
// EXPORTAR E IMPORTAR JSON
// ==========================================
function exportListJson() {
  const payload = {
    source: "calculadoraanime.com",
    version: 1,
    exported_at: new Date().toISOString(),
    items: myList,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const dateTag = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `mi-lista-anime-${dateTag}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showFeedback(`Se exportaron ${myList.length} animes en formato JSON.`);
}

function importListJson(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result || ""));
      const rawItems = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.items)
          ? parsed.items
          : null;

      if (!rawItems) {
        showFeedback(
          "El archivo JSON no tiene un formato válido de lista.",
          true,
        );
        return;
      }

      const normalized = rawItems.map(normalizeEntry).filter(Boolean);
      const byId = new Map(myList.map((item) => [String(item.anilist_id), item]));
      let importedCount = 0;

      for (const entry of normalized) {
        byId.set(String(entry.anilist_id), entry);
        importedCount++;
      }

      myList = Array.from(byId.values());
      saveListToStorage();
      renderList();
      showFeedback(
        `Se importaron ${importedCount} animes correctamente a tu lista local.`,
      );
    } catch {
      showFeedback("No se pudo leer el archivo JSON seleccionado.", true);
    }
  };
  reader.readAsText(file);
}

// ==========================================
// INICIALIZACIÓN Y EVENTOS
// ==========================================
function initMyListPage() {
  myList = loadListFromStorage();
  renderList();

  const searchInput = document.getElementById("myListSearchInput");
  const searchResultsBox = document.getElementById("myListSearchResults");
  const toggleManualBtn = document.getElementById("toggleManualAddBtn");
  const manualForm = document.getElementById("manualAddForm");
  const listContainer = document.getElementById("myListContainer");
  const exportBtn = document.getElementById("exportListBtn");
  const importBtn = document.getElementById("importListBtn");
  const importInput = document.getElementById("importListInput");

  if (searchInput) {
    searchInput.addEventListener("input", (e) => {
      clearTimeout(searchTimer);
      const val = e.target.value;
      searchTimer = setTimeout(() => {
        handleSearchInput(val);
      }, MYLIST_DEBOUNCE_MS);
    });
  }

  if (searchResultsBox) {
    searchResultsBox.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-add-index]");
      if (!btn || btn.disabled) return;
      const idx = Number(btn.getAttribute("data-add-index"));
      const candidate = lastSearchResults[idx];
      if (!candidate) return;
      if (addAnimeToList(candidate)) {
        btn.disabled = true;
        btn.textContent = "En tu lista";
      }
    });
  }

  if (toggleManualBtn && manualForm) {
    toggleManualBtn.addEventListener("click", () => {
      const nextHidden = !manualForm.hidden;
      manualForm.hidden = nextHidden;
      toggleManualBtn.setAttribute("aria-expanded", String(!nextHidden));
      if (!nextHidden) {
        const titleInput = document.getElementById("manualTitleInput");
        if (titleInput) titleInput.focus();
      }
    });
  }

  if (manualForm) {
    manualForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const titleInput = document.getElementById("manualTitleInput");
      const epsInput = document.getElementById("manualEpisodesInput");
      const durInput = document.getElementById("manualDurationInput");

      const title = String(titleInput?.value || "").trim();
      const episodesTotal = Math.max(1, Math.floor(Number(epsInput?.value) || 12));
      const duration = Math.max(
        1,
        Math.min(240, Math.floor(Number(durInput?.value) || MYLIST_DEFAULT_DURATION)),
      );
      if (!title) return;

      addAnimeToList({
        anilist_id: `manual_${Date.now()}`,
        title,
        cover_image: "",
        episodes_total: episodesTotal,
        duration,
      });

      manualForm.reset();
      if (epsInput) epsInput.value = "12";
      if (durInput) durInput.value = String(MYLIST_DEFAULT_DURATION);
    });
  }

  document.querySelectorAll("[data-status-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const nextFilter = btn.getAttribute("data-status-filter") || "all";
      activeFilter = nextFilter;
      document.querySelectorAll("[data-status-filter]").forEach((b) => {
        const isActive = b === btn;
        b.classList.toggle("active", isActive);
        b.setAttribute("aria-pressed", String(isActive));
      });
      renderList();
    });
  });

  if (listContainer) {
    listContainer.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-action");
      const idStr = btn.getAttribute("data-id");
      if (!idStr) return;

      if (action === "inc") updateEpisodeDelta(idStr, 1);
      else if (action === "dec") updateEpisodeDelta(idStr, -1);
      else if (action === "delete") deleteItem(idStr);
    });

    listContainer.addEventListener("change", (e) => {
      const select = e.target.closest('select[data-action="status"]');
      if (select) {
        const idStr = select.getAttribute("data-id");
        if (idStr) updateItemStatus(idStr, select.value);
        return;
      }

      const epInput = e.target.closest('input[data-action="ep-input"]');
      if (epInput) {
        const idStr = epInput.getAttribute("data-id");
        if (idStr) setEpisodeCount(idStr, epInput.value);
      }
    });

    listContainer.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      const epInput = e.target.closest('input[data-action="ep-input"]');
      if (!epInput) return;
      e.preventDefault();
      const idStr = epInput.getAttribute("data-id");
      if (idStr) setEpisodeCount(idStr, epInput.value);
    });
  }

  if (exportBtn) {
    exportBtn.addEventListener("click", exportListJson);
  }

  if (importBtn && importInput) {
    importBtn.addEventListener("click", () => importInput.click());
    importInput.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (file) importListJson(file);
      importInput.value = "";
    });
  }
}

document.addEventListener("DOMContentLoaded", initMyListPage);
