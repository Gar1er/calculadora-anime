// ==========================================
// COMPARADOR DE ANIMES Y MARATÓN
// Estrategia híbrida: AniList GraphQL + Supabase (anime_catalog & anime_fillers)
// ==========================================
const COMPARE_SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const COMPARE_SUPABASE_ANON_KEY =
  "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";

const ANILIST_GRAPHQL_URL = "https://graphql.anilist.co";
const ANILIST_CACHE_PREFIX = "ca_compare_anilist_v1:";
const SEARCH_DEBOUNCE_MS = 300;
const MAX_COMPARE_ITEMS = 3;
const DEFAULT_EPISODE_DURATION = 24;
const SKIP_OP_ED_MINUTES = 3;

const ANILIST_SEARCH_QUERY = `
  query ($search: String, $perPage: Int) {
    Page(page: 1, perPage: $perPage) {
      media(
        search: $search
        type: ANIME
        isAdult: false
        sort: [SEARCH_MATCH, POPULARITY_DESC]
      ) {
        id
        idMal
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
        status
        seasonYear
        popularity
      }
    }
  }
`;

let supabaseClient = null;
let compareCatalog = [];
let catalogByAnilistId = new Map();
let catalogByTitle = new Map();
let fillerByAnilistId = new Map();
let fillerByMalId = new Map();
let selectedAnimes = [];
let epsPerDay = 3;
let skipOpEd = false;

let searchDebounceTimer = null;
let activeSearchRequestId = 0;

function escapeCompareHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeCompareText(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function sanitizeCoverUrl(url) {
  if (!url || typeof url !== "string") return "";
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : "";
}

function getCompareInitials(title) {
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

function formatDurationHM(totalMinutes) {
  const safeMinutes = Math.max(0, Math.round(Number(totalMinutes) || 0));
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  if (hours <= 0) return `${mins} min`;
  if (mins === 0) return `${hours} h`;
  return `${hours} h ${mins} min`;
}

function formatPercentValue(value) {
  const num = Number(value) || 0;
  return Number.isInteger(num) ? `${num}%` : `${num.toFixed(1)}%`;
}

function formatFinishDate(daysNeeded) {
  if (!daysNeeded || daysNeeded <= 0) return "—";
  const target = new Date();
  target.setHours(12, 0, 0, 0);
  target.setDate(target.getDate() + Math.max(0, daysNeeded - 1));
  return new Intl.DateTimeFormat("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(target);
}

function formatDaysLabel(days) {
  if (!days || days <= 0) return "—";
  return days === 1 ? "1 día" : `${days} días`;
}

function normalizeCatalogRow(row) {
  const titleEnglish = String(row.title_english || "").trim();
  const titleRomaji = String(row.title_romaji || "").trim();
  const title = titleEnglish || titleRomaji || `Anime #${row.anilist_id || ""}`;
  const subtitle =
    titleEnglish &&
    titleRomaji &&
    titleEnglish.toLowerCase() !== titleRomaji.toLowerCase()
      ? titleRomaji
      : "";

  const episodes = Math.max(0, Number(row.episodes) || 0);
  const duration = Math.max(1, Number(row.duration) || DEFAULT_EPISODE_DURATION);

  return {
    anilistId: row.anilist_id ?? null,
    malId: row.mal_id ?? null,
    key: String(row.anilist_id ?? row.mal_id ?? title),
    title,
    subtitle,
    titleEnglish,
    titleRomaji,
    episodes,
    duration,
    format: String(row.format || "TV").trim(),
    status: String(row.status || "").trim(),
    seasonYear: row.season_year ?? null,
    popularity: Number(row.popularity) || 0,
    coverImage: sanitizeCoverUrl(row.cover_image),
    searchKey: normalizeCompareText(`${titleEnglish} ${titleRomaji}`),
    source: "supabase",
  };
}

function normalizeAniListMedia(media) {
  const titleEnglish = String(media?.title?.english || "").trim();
  const titleRomaji = String(media?.title?.romaji || "").trim();
  const title = titleEnglish || titleRomaji || `Anime #${media?.id || ""}`;
  const subtitle =
    titleEnglish &&
    titleRomaji &&
    titleEnglish.toLowerCase() !== titleRomaji.toLowerCase()
      ? titleRomaji
      : "";

  const episodes = Math.max(0, Number(media?.episodes) || 0);
  const duration = Math.max(
    1,
    Number(media?.duration) || DEFAULT_EPISODE_DURATION,
  );

  return {
    anilistId: media?.id ?? null,
    malId: media?.idMal ?? null,
    key: String(media?.id ?? media?.idMal ?? title),
    title,
    subtitle,
    titleEnglish,
    titleRomaji,
    episodes,
    duration,
    format: String(media?.format || "TV").trim(),
    status: String(media?.status || "").trim(),
    seasonYear: media?.seasonYear ?? null,
    popularity: Number(media?.popularity) || 0,
    coverImage: sanitizeCoverUrl(media?.coverImage?.large || ""),
    searchKey: normalizeCompareText(`${titleEnglish} ${titleRomaji}`),
    source: "anilist",
  };
}

function isOnePieceAnime(anime) {
  if (!anime) return false;
  if (Number(anime.anilistId) === 21 || Number(anime.malId) === 21) return true;
  const norm = normalizeCompareText(
    `${anime.title} ${anime.titleEnglish || ""} ${anime.titleRomaji || ""}`,
  );
  return norm === "one piece" || norm.startsWith("one piece ");
}

function applySupabaseCatalogOverride(anime, catalogRow) {
  if (!catalogRow) return anime;
  const supaEpisodes = Math.max(0, Number(catalogRow.episodes) || 0);
  const supaDuration = Math.max(0, Number(catalogRow.duration) || 0);

  let resolvedEpisodes = anime.episodes;
  if (supaEpisodes > 0) {
    // Prioriza el conteo curado/actualizado de Supabase para One Piece,
    // series en emisión sin total en AniList o cuando Supabase tiene un conteo actualizado
    if (
      isOnePieceAnime(anime) ||
      anime.episodes <= 0 ||
      supaEpisodes !== anime.episodes
    ) {
      resolvedEpisodes = supaEpisodes;
    }
  }

  return {
    ...anime,
    anilistId: anime.anilistId ?? catalogRow.anilistId ?? null,
    malId: anime.malId ?? catalogRow.malId ?? null,
    episodes: resolvedEpisodes,
    duration: supaDuration > 0 ? supaDuration : anime.duration,
    coverImage: anime.coverImage || catalogRow.coverImage || "",
    seasonYear: anime.seasonYear ?? catalogRow.seasonYear ?? null,
  };
}

function findLocalCatalogMatch(anime) {
  if (!anime) return null;
  if (anime.anilistId != null && catalogByAnilistId.has(anime.anilistId)) {
    return catalogByAnilistId.get(anime.anilistId);
  }
  const candidates = [anime.titleEnglish, anime.titleRomaji, anime.title]
    .map(normalizeCompareText)
    .filter(Boolean);
  for (const key of candidates) {
    if (catalogByTitle.has(key)) {
      return catalogByTitle.get(key);
    }
  }
  return null;
}

function getFillerInfoForAnime(anime) {
  if (!anime) return null;
  if (anime.anilistId != null && fillerByAnilistId.has(anime.anilistId)) {
    return fillerByAnilistId.get(anime.anilistId);
  }
  if (anime.malId != null && fillerByMalId.has(anime.malId)) {
    return fillerByMalId.get(anime.malId);
  }
  return null;
}

async function enrichSelectedAnimeFromSupabase(anime) {
  let enriched = applySupabaseCatalogOverride(anime, findLocalCatalogMatch(anime));

  if (!supabaseClient) return enriched;

  try {
    // 1) Consulta puntual en anime_catalog si aún no estaba en el mapa local
    let catalogRow = findLocalCatalogMatch(enriched);
    if (!catalogRow && enriched.anilistId != null) {
      const catRes = await supabaseClient
        .from("anime_catalog")
        .select(
          "anilist_id, mal_id, title_english, title_romaji, episodes, duration, format, status, season_year, popularity, cover_image",
        )
        .eq("anilist_id", enriched.anilistId)
        .maybeSingle();

      if (!catRes.error && catRes.data) {
        catalogRow = normalizeCatalogRow(catRes.data);
        if (catalogRow.anilistId != null) {
          catalogByAnilistId.set(catalogRow.anilistId, catalogRow);
        }
        enriched = applySupabaseCatalogOverride(enriched, catalogRow);
      }
    }

    // Respaldo por coincidencia de título si no hubo match por anilist_id
    if (!catalogRow && enriched.title) {
      const safeTitle = enriched.title.replace(/[%_,()]/g, "").trim();
      if (safeTitle) {
        const titleRes = await supabaseClient
          .from("anime_catalog")
          .select(
            "anilist_id, mal_id, title_english, title_romaji, episodes, duration, format, status, season_year, popularity, cover_image",
          )
          .or(
            `title_english.ilike.${safeTitle},title_romaji.ilike.${safeTitle}`,
          )
          .limit(1);

        if (!titleRes.error && Array.isArray(titleRes.data) && titleRes.data[0]) {
          catalogRow = normalizeCatalogRow(titleRes.data[0]);
          enriched = applySupabaseCatalogOverride(enriched, catalogRow);
        }
      }
    }

    // 2) Consulta puntual en anime_fillers si aún no está en caché local
    if (!getFillerInfoForAnime(enriched) && enriched.anilistId != null) {
      const fillerRes = await supabaseClient
        .from("anime_fillers")
        .select(
          "anilist_id, mal_id, total_episodes, canon_episodes, filler_episodes, recap_episodes, filler_percent",
        )
        .eq("anilist_id", enriched.anilistId)
        .maybeSingle();

      if (!fillerRes.error && fillerRes.data) {
        const row = fillerRes.data;
        if (row.anilist_id != null) fillerByAnilistId.set(row.anilist_id, row);
        if (row.mal_id != null) fillerByMalId.set(row.mal_id, row);
      }
    }
  } catch (err) {
    console.warn("Enriquecimiento puntual con Supabase omitido:", err);
  }

  return enriched;
}

function readAniListCache(normQuery) {
  try {
    const raw = sessionStorage.getItem(`${ANILIST_CACHE_PREFIX}${normQuery}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeAniListCache(normQuery, items) {
  try {
    sessionStorage.setItem(
      `${ANILIST_CACHE_PREFIX}${normQuery}`,
      JSON.stringify(items),
    );
  } catch {
    // Ignora si sessionStorage no está disponible o lleno
  }
}

async function searchAniList(query) {
  const normQuery = normalizeCompareText(query);
  const cached = readAniListCache(normQuery);
  if (cached) return cached;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7000);

  try {
    const response = await fetch(ANILIST_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: ANILIST_SEARCH_QUERY,
        variables: { search: query.trim(), perPage: 8 },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`AniList HTTP ${response.status}`);
    }

    const payload = await response.json();
    const mediaList = payload?.data?.Page?.media;
    if (!Array.isArray(mediaList)) {
      throw new Error("Respuesta inválida de AniList");
    }

    const normalized = mediaList.map((media) => {
      const item = normalizeAniListMedia(media);
      return applySupabaseCatalogOverride(item, findLocalCatalogMatch(item));
    });

    writeAniListCache(normQuery, normalized);
    return normalized;
  } finally {
    clearTimeout(timeoutId);
  }
}

function searchSupabaseFallback(query) {
  const q = normalizeCompareText(query);
  if (!q) return [];
  return compareCatalog
    .filter((anime) => anime.searchKey.includes(q))
    .slice(0, 8);
}

function computeAnimeMetrics(anime) {
  const filler = getFillerInfoForAnime(anime);
  const totalEpisodes =
    anime.episodes > 0
      ? anime.episodes
      : Math.max(0, Number(filler?.total_episodes) || 0);

  const effectiveDuration = skipOpEd
    ? Math.max(4, anime.duration - SKIP_OP_ED_MINUTES)
    : anime.duration;

  const totalMinutes = totalEpisodes * effectiveDuration;
  const days = totalEpisodes > 0 ? Math.ceil(totalEpisodes / epsPerDay) : 0;
  const finishDate = formatFinishDate(days);

  let fillerData = null;
  if (filler) {
    const fillerTotal = Math.max(
      totalEpisodes,
      Number(filler.total_episodes) || 0,
    );
    const fillerEpisodes = Math.max(0, Number(filler.filler_episodes) || 0);
    const recapEpisodes = Math.max(0, Number(filler.recap_episodes) || 0);
    const canonEpisodes =
      filler.canon_episodes != null
        ? Math.max(0, Number(filler.canon_episodes))
        : Math.max(0, fillerTotal - fillerEpisodes - recapEpisodes);
    const fillerPercent =
      filler.filler_percent != null
        ? Math.max(0, Math.min(100, Number(filler.filler_percent)))
        : fillerTotal > 0
          ? Math.round((fillerEpisodes / fillerTotal) * 1000) / 10
          : 0;
    const savedEpisodes = Math.max(0, totalEpisodes - canonEpisodes);
    const savedMinutes = savedEpisodes * effectiveDuration;
    const canonMinutes = canonEpisodes * effectiveDuration;
    const canonDays =
      canonEpisodes > 0 ? Math.ceil(canonEpisodes / epsPerDay) : 0;

    fillerData = {
      fillerPercent,
      fillerEpisodes,
      canonEpisodes,
      savedEpisodes,
      savedMinutes,
      canonMinutes,
      canonDays,
    };
  }

  return {
    totalEpisodes,
    effectiveDuration,
    totalMinutes,
    days,
    finishDate,
    fillerData,
  };
}

function buildCalculatorUrl(anime, metrics) {
  const params = new URLSearchParams();
  params.set("anime", anime.title.slice(0, 60));
  if (metrics.totalEpisodes > 0) {
    params.set("eps", String(metrics.totalEpisodes));
    params.set("total", String(metrics.totalEpisodes));
  }
  if (anime.malId) {
    params.set("mal", String(anime.malId));
  }
  return `index.html?${params.toString()}`;
}

function renderSelectedChips() {
  const container = document.getElementById("compareSelectedChips");
  const countEl = document.getElementById("compareSelectedCount");
  if (!container || !countEl) return;

  countEl.textContent = `${selectedAnimes.length} / ${MAX_COMPARE_ITEMS} seleccionados`;

  if (!selectedAnimes.length) {
    container.innerHTML =
      '<span class="compare-chips-hint">Elige 2 o 3 animes del buscador para iniciar la comparación.</span>';
    return;
  }

  container.innerHTML = selectedAnimes
    .map(
      (anime) => `
      <span class="compare-chip">
        <span class="compare-chip-title">${escapeCompareHtml(anime.title)}</span>
        <button
          type="button"
          class="compare-chip-remove"
          data-remove-key="${escapeCompareHtml(anime.key)}"
          aria-label="Quitar ${escapeCompareHtml(anime.title)}"
        >&times;</button>
      </span>
    `,
    )
    .join("");

  container.querySelectorAll("[data-remove-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-remove-key");
      selectedAnimes = selectedAnimes.filter((item) => item.key !== key);
      renderAll();
    });
  });
}

function renderComparisonGrid() {
  const grid = document.getElementById("compareGrid");
  const feedback = document.getElementById("compareFeedback");
  if (!grid || !feedback) return;

  grid.setAttribute("data-count", String(selectedAnimes.length));

  if (selectedAnimes.length === 0) {
    grid.innerHTML = "";
    feedback.hidden = false;
    feedback.innerHTML =
      "<strong>Sin animes seleccionados.</strong> Busca y agrega entre 2 y 3 series arriba para compararlas lado a lado.";
    return;
  }

  if (selectedAnimes.length === 1) {
    feedback.hidden = false;
    feedback.innerHTML =
      "Agrega <strong>al menos 1 anime más</strong> para comparar tiempos y ver cuál terminas más rápido.";
  } else {
    feedback.hidden = true;
    feedback.textContent = "";
  }

  const enriched = selectedAnimes.map((anime) => ({
    anime,
    metrics: computeAnimeMetrics(anime),
  }));

  // Determinar cuál se termina más rápido (solo si hay >= 2 con minutos > 0)
  let fastestKey = null;
  if (enriched.length >= 2) {
    const valid = enriched.filter((item) => item.metrics.totalMinutes > 0);
    if (valid.length >= 2) {
      valid.sort((a, b) => a.metrics.totalMinutes - b.metrics.totalMinutes);
      if (valid[0].metrics.totalMinutes < valid[1].metrics.totalMinutes) {
        fastestKey = valid[0].anime.key;
      }
    }
  }

  grid.innerHTML = enriched
    .map(({ anime, metrics }) => {
      const isFastest = fastestKey === anime.key;
      const calcHref = buildCalculatorUrl(anime, metrics);
      const coverHtml = anime.coverImage
        ? `<img src="${escapeCompareHtml(anime.coverImage)}" alt="Portada de ${escapeCompareHtml(anime.title)}" loading="lazy" decoding="async" />`
        : `<span class="compare-cover-fallback" aria-hidden="true">${escapeCompareHtml(getCompareInitials(anime.title))}</span>`;

      const fillerBlockHtml = metrics.fillerData
        ? `
          <div class="compare-filler-box">
            <div class="compare-filler-row">
              <span class="compare-metric-label">Relleno registrado</span>
              <span class="compare-filler-pct meta-mono">${escapeCompareHtml(formatPercentValue(metrics.fillerData.fillerPercent))}</span>
            </div>
            <p class="compare-filler-detail">
              ${
                metrics.fillerData.savedMinutes > 0
                  ? `En versión canon (${metrics.fillerData.canonEpisodes} eps) ahorras <strong>${escapeCompareHtml(formatDurationHM(metrics.fillerData.savedMinutes))}</strong> (${escapeCompareHtml(formatDaysLabel(metrics.fillerData.canonDays))}).`
                  : `Serie prácticamente 100% canon (${metrics.fillerData.canonEpisodes} eps de historia principal).`
              }
            </p>
          </div>
        `
        : `
          <div class="compare-filler-box compare-filler-box-muted">
            <div class="compare-filler-row">
              <span class="compare-metric-label">Relleno</span>
              <span class="meta-mono">Sin registro</span>
            </div>
            <p class="compare-filler-detail">
              No figura con arcos de relleno significativos en el catálogo.
            </p>
          </div>
        `;

      return `
        <article class="compare-card${isFastest ? " is-fastest" : ""}">
          <div class="compare-card-top">
            <div class="compare-cover">${coverHtml}</div>
            <div class="compare-card-heading">
              <div class="compare-card-badges">
                ${
                  isFastest
                    ? '<span class="compare-fastest-badge">Se termina más rápido</span>'
                    : ""
                }
                ${
                  anime.seasonYear
                    ? `<span class="compare-meta-tag meta-mono">${escapeCompareHtml(anime.seasonYear)}</span>`
                    : ""
                }
              </div>
              <h2 class="compare-card-title">${escapeCompareHtml(anime.title)}</h2>
              ${
                anime.subtitle
                  ? `<p class="compare-card-subtitle">${escapeCompareHtml(anime.subtitle)}</p>`
                  : ""
              }
            </div>
            <button
              type="button"
              class="compare-card-remove"
              data-remove-key="${escapeCompareHtml(anime.key)}"
              aria-label="Quitar ${escapeCompareHtml(anime.title)}"
              title="Quitar de la comparación"
            >&times;</button>
          </div>

          <dl class="compare-metrics-list">
            <div class="compare-metric-item">
              <dt class="compare-metric-label">Episodios totales</dt>
              <dd class="compare-metric-value meta-mono">${
                metrics.totalEpisodes > 0
                  ? `${metrics.totalEpisodes} eps`
                  : "En emisión / N/D"
              }</dd>
            </div>
            <div class="compare-metric-item">
              <dt class="compare-metric-label">Duración estimada</dt>
              <dd class="compare-metric-value meta-mono">${
                metrics.totalMinutes > 0
                  ? escapeCompareHtml(formatDurationHM(metrics.totalMinutes))
                  : "—"
              }</dd>
            </div>
            <div class="compare-metric-item">
              <dt class="compare-metric-label">Días de maratón</dt>
              <dd class="compare-metric-value meta-mono">${escapeCompareHtml(formatDaysLabel(metrics.days))}</dd>
            </div>
            <div class="compare-metric-item">
              <dt class="compare-metric-label">Fecha aprox. de fin</dt>
              <dd class="compare-metric-value">${escapeCompareHtml(metrics.finishDate)}</dd>
            </div>
          </dl>

          ${fillerBlockHtml}

          <div class="compare-card-footer">
            <a href="${escapeCompareHtml(calcHref)}" class="btn-link-primary compare-calc-btn">
              Abrir en calculadora
            </a>
          </div>
        </article>
      `;
    })
    .join("");

  grid.querySelectorAll("[data-remove-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-remove-key");
      selectedAnimes = selectedAnimes.filter((item) => item.key !== key);
      renderAll();
    });
  });
}

function renderAll() {
  renderSelectedChips();
  renderComparisonGrid();
}

async function addAnimeToSelection(anime) {
  if (!anime) return;
  if (selectedAnimes.some((item) => item.key === anime.key)) return;

  const immediate = applySupabaseCatalogOverride(
    anime,
    findLocalCatalogMatch(anime),
  );

  if (selectedAnimes.length >= MAX_COMPARE_ITEMS) {
    selectedAnimes = [
      ...selectedAnimes.slice(0, MAX_COMPARE_ITEMS - 1),
      immediate,
    ];
  } else {
    selectedAnimes = [...selectedAnimes, immediate];
  }
  renderAll();

  // Enriquecimiento asíncrono con Supabase (anime_catalog + anime_fillers)
  const enriched = await enrichSelectedAnimeFromSupabase(immediate);
  const idx = selectedAnimes.findIndex((item) => item.key === immediate.key);
  if (idx !== -1) {
    selectedAnimes[idx] = enriched;
    renderAll();
  }
}

function renderDropdownItems(matches) {
  const dropdown = document.getElementById("compareSearchDropdown");
  if (!dropdown) return;

  if (!matches.length) {
    dropdown.hidden = false;
    dropdown.innerHTML =
      '<div class="compare-dropdown-empty">No se encontraron animes con ese título.</div>';
    return;
  }

  const selectedKeys = new Set(selectedAnimes.map((a) => a.key));
  dropdown.hidden = false;
  dropdown.innerHTML = matches
    .map((anime, index) => {
      const already = selectedKeys.has(anime.key);
      const epsText =
        anime.episodes > 0 ? `${anime.episodes} eps` : "En emisión / N/D";
      return `
        <button
          type="button"
          class="compare-dropdown-item${already ? " is-selected" : ""}"
          role="option"
          data-pick-index="${index}"
          ${already ? "disabled" : ""}
        >
          <span class="compare-dropdown-title">${escapeCompareHtml(anime.title)}</span>
          <span class="compare-dropdown-meta meta-mono">${
            already ? "Seleccionado" : escapeCompareHtml(epsText)
          }</span>
        </button>
      `;
    })
    .join("");

  dropdown.querySelectorAll("[data-pick-index]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const index = Number(btn.getAttribute("data-pick-index"));
      const found = matches[index];
      if (found) {
        addAnimeToSelection(found);
      }
      const input = document.getElementById("compareSearchInput");
      if (input) input.value = "";
      dropdown.hidden = true;
      dropdown.innerHTML = "";
    });
  });
}

async function handleSearchQuery(rawQuery) {
  const dropdown = document.getElementById("compareSearchDropdown");
  if (!dropdown) return;

  const trimmed = String(rawQuery || "").trim();
  if (!trimmed) {
    dropdown.hidden = true;
    dropdown.innerHTML = "";
    return;
  }

  const requestId = ++activeSearchRequestId;
  dropdown.hidden = false;
  dropdown.innerHTML =
    '<div class="compare-dropdown-empty">Buscando en AniList…</div>';

  try {
    const results = await searchAniList(trimmed);
    if (requestId !== activeSearchRequestId) return;
    renderDropdownItems(results);
  } catch (err) {
    console.warn("AniList no disponible, usando respaldo de Supabase:", err);
    if (requestId !== activeSearchRequestId) return;
    const fallbackMatches = searchSupabaseFallback(trimmed);
    renderDropdownItems(fallbackMatches);
  }
}

async function loadSupabaseReferenceData() {
  const statusEl = document.getElementById("compareCatalogStatus");

  if (window.supabase && typeof window.supabase.createClient === "function") {
    supabaseClient = window.supabase.createClient(
      COMPARE_SUPABASE_URL,
      COMPARE_SUPABASE_ANON_KEY,
    );
  }

  if (!supabaseClient) {
    if (statusEl) statusEl.textContent = "Búsqueda en vivo vía AniList";
    renderAll();
    return;
  }

  try {
    const [catalogRes, fillersRes] = await Promise.all([
      supabaseClient
        .from("anime_catalog")
        .select(
          "anilist_id, mal_id, title_english, title_romaji, episodes, duration, format, status, season_year, popularity, cover_image",
        )
        .gt("episodes", 0)
        .order("popularity", { ascending: false })
        .limit(1000),
      supabaseClient
        .from("anime_fillers")
        .select(
          "anilist_id, mal_id, total_episodes, canon_episodes, filler_episodes, recap_episodes, filler_percent",
        )
        .limit(500),
    ]);

    if (!catalogRes.error && Array.isArray(catalogRes.data)) {
      compareCatalog = catalogRes.data.map(normalizeCatalogRow);
      catalogByAnilistId = new Map();
      catalogByTitle = new Map();

      compareCatalog.forEach((item) => {
        if (item.anilistId != null) {
          catalogByAnilistId.set(item.anilistId, item);
        }
        if (item.titleEnglish) {
          catalogByTitle.set(normalizeCompareText(item.titleEnglish), item);
        }
        if (item.titleRomaji) {
          catalogByTitle.set(normalizeCompareText(item.titleRomaji), item);
        }
      });
    }

    fillerByAnilistId = new Map();
    fillerByMalId = new Map();
    if (!fillersRes.error && Array.isArray(fillersRes.data)) {
      fillersRes.data.forEach((row) => {
        if (row.anilist_id != null) fillerByAnilistId.set(row.anilist_id, row);
        if (row.mal_id != null) fillerByMalId.set(row.mal_id, row);
      });
    }

    if (statusEl) {
      statusEl.textContent = "Catálogo AniList + datos canon";
    }

    // Preselección inicial útil (2 animes populares con distinta duración)
    if (compareCatalog.length >= 2 && selectedAnimes.length === 0) {
      const first = compareCatalog[0];
      const second =
        compareCatalog.find(
          (a) =>
            a.key !== first.key &&
            Math.abs((a.episodes || 0) - (first.episodes || 0)) >= 12,
        ) || compareCatalog[1];
      selectedAnimes = [first, second];
    }

    renderAll();
  } catch (err) {
    console.warn("No se pudo precargar Supabase, AniList seguirá activo:", err);
    if (statusEl) statusEl.textContent = "Búsqueda en vivo vía AniList";
    renderAll();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("compareSearchInput");
  const dropdown = document.getElementById("compareSearchDropdown");
  const paceRange = document.getElementById("compareEpsPerDay");
  const paceValue = document.getElementById("compareEpsPerDayValue");
  const skipToggle = document.getElementById("compareSkipOpEd");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      clearTimeout(searchDebounceTimer);
      const val = searchInput.value;
      if (!val.trim()) {
        if (dropdown) {
          dropdown.hidden = true;
          dropdown.innerHTML = "";
        }
        return;
      }
      searchDebounceTimer = setTimeout(() => {
        handleSearchQuery(val);
      }, SEARCH_DEBOUNCE_MS);
    });

    searchInput.addEventListener("focus", () => {
      if (searchInput.value.trim()) {
        handleSearchQuery(searchInput.value);
      }
    });
  }

  document.addEventListener("click", (event) => {
    if (!dropdown || !searchInput) return;
    if (!dropdown.contains(event.target) && event.target !== searchInput) {
      dropdown.hidden = true;
    }
  });

  if (paceRange) {
    paceRange.addEventListener("input", () => {
      epsPerDay = Math.max(1, Math.min(20, Number(paceRange.value) || 3));
      if (paceValue) {
        paceValue.textContent =
          epsPerDay === 1 ? "1 ep / día" : `${epsPerDay} eps / día`;
      }
      renderComparisonGrid();
    });
  }

  if (skipToggle) {
    skipToggle.addEventListener("change", () => {
      skipOpEd = Boolean(skipToggle.checked);
      renderComparisonGrid();
    });
  }

  loadSupabaseReferenceData();
});
