// ==========================================
// GUÍA: ¿EN QUÉ CAPÍTULO DEL MANGA CONTINÚA?
// ==========================================
const BRIDGE_SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const BRIDGE_SUPABASE_ANON_KEY =
  "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";

const BRIDGE_PAGE_SIZE = 12;

let allBridgeEntries = [];
let activeBridgeSort = "popular";
let searchBridgeQuery = "";
let visibleBridgeCount = BRIDGE_PAGE_SIZE;

function escapeBridgeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeBridgeSearch(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function sanitizeBridgeImageUrl(url) {
  if (!url || typeof url !== "string") return "";
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : "";
}

function getBridgeInitials(title) {
  const words = String(title || "M")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return String(words[0] || "M")
    .slice(0, 2)
    .toUpperCase();
}

function toPositiveNumberOrNull(val) {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

function formatChapterLabel(value) {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (!Number.isFinite(num)) return String(value);
  return Number.isInteger(num)
    ? `Cap. ${num.toLocaleString("es-MX")}`
    : `Cap. ${num}`;
}

function formatVolumeLabel(value, isLightNovel = false) {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  const prefix = isLightNovel ? "Vol." : "Tomo";
  if (!Number.isFinite(num)) return String(value);
  return Number.isInteger(num)
    ? `${prefix} ${num.toLocaleString("es-MX")}`
    : `${prefix} ${num}`;
}

function normalizeBridgeEntry(row, catalogOverride) {
  const joinedCatalog = Array.isArray(row.anime_catalog)
    ? row.anime_catalog[0]
    : row.anime_catalog;
  const catalog = catalogOverride || joinedCatalog || {};

  const titleFromRow = String(
    row.anime_title || row.title || row.series_title || "",
  ).trim();
  const titleEnglish = String(catalog.title_english || "").trim();
  const titleRomaji = String(catalog.title_romaji || "").trim();
  const displayTitle =
    titleFromRow ||
    titleEnglish ||
    titleRomaji ||
    `Anime #${row.anilist_id || row.id || ""}`;

  const seasonLabel = String(
    row.season_label ||
      row.season ||
      row.anime_season ||
      row.season_name ||
      row.arc_name ||
      "",
  ).trim();

  const lastEpisodeRaw =
    row.last_episode ??
    row.anime_last_episode ??
    row.last_anime_episode ??
    row.episode_end ??
    row.anime_episode ??
    row.last_ep ??
    null;

  const mangaChapterRaw =
    row.manga_chapter ??
    row.continue_chapter ??
    row.manga_start_chapter ??
    row.chapter_start ??
    row.chapter ??
    null;

  const mangaVolumeRaw =
    row.manga_volume ??
    row.continue_volume ??
    row.manga_start_volume ??
    row.volume_start ??
    row.volume ??
    null;

  const mangaTotalChapters = toPositiveNumberOrNull(
    row.manga_total_chapters ?? row.total_chapters ?? null,
  );
  const mangaChapterNum = toPositiveNumberOrNull(mangaChapterRaw);

  const normalizedSeason = normalizeBridgeSearch(seasonLabel);
  const isComplete =
    normalizedSeason.includes("adaptado") ||
    normalizedSeason.includes("completo") ||
    mangaChapterNum === null ||
    mangaChapterNum <= 0;

  let adaptedChapters = null;
  let remainingChapters = null;
  let progressPercent = null;

  if (isComplete && mangaTotalChapters && mangaTotalChapters > 0) {
    adaptedChapters = mangaTotalChapters;
    remainingChapters = 0;
    progressPercent = 100;
  } else if (
    mangaTotalChapters &&
    mangaTotalChapters > 0 &&
    mangaChapterNum !== null &&
    mangaChapterNum > 0
  ) {
    // Si continúa en el capítulo C, se estima que los C - 1 capítulos previos ya fueron adaptados.
    const prior = Math.max(0, Math.floor(mangaChapterNum) - 1);
    adaptedChapters = Math.min(mangaTotalChapters, prior);
    remainingChapters = Math.max(0, mangaTotalChapters - adaptedChapters);
    progressPercent = Math.max(
      0,
      Math.min(100, Math.round((adaptedChapters / mangaTotalChapters) * 100)),
    );
  }

  const rawNote = String(
    row.note || row.notes || row.description || row.tip || "",
  ).trim();
  const lnPrefixRe = /^\s*\[LN\]\s*/i;
  const isLightNovel =
    String(row.source_type || "").toLowerCase() === "light_novel" ||
    lnPrefixRe.test(rawNote);
  const note = rawNote.replace(lnPrefixRe, "").trim();

  const coverImage = sanitizeBridgeImageUrl(
    row.cover_image || catalog.cover_image || "",
  );

  return {
    key: String(row.id ?? `${row.anilist_id ?? displayTitle}-${seasonLabel}`),
    anilistId: row.anilist_id ?? null,
    title: displayTitle,
    seasonLabel,
    isComplete,
    isLightNovel,
    searchKey: normalizeBridgeSearch(
      `${displayTitle} ${titleEnglish} ${titleRomaji} ${seasonLabel} ${isLightNovel ? "novela ligera light novel" : "manga"}`,
    ),
    coverImage,
    popularity: Number(catalog.popularity ?? 0),
    lastEpisode: lastEpisodeRaw,
    mangaChapterRaw,
    mangaChapterNum,
    mangaVolumeRaw,
    mangaTotalChapters,
    adaptedChapters,
    remainingChapters,
    progressPercent,
    note,
  };
}

function buildMangaCalculatorHref(entry) {
  const params = new URLSearchParams();
  params.set("manga", entry.title.slice(0, 60));
  if (entry.mangaTotalChapters && entry.mangaTotalChapters > 0) {
    params.set("total", String(Math.round(entry.mangaTotalChapters)));
    if (entry.adaptedChapters !== null && entry.adaptedChapters >= 0) {
      params.set("read", String(Math.round(entry.adaptedChapters)));
    }
    if (entry.remainingChapters !== null && entry.remainingChapters >= 0) {
      params.set("remaining", String(Math.round(entry.remainingChapters)));
    }
  }
  if (entry.mangaChapterNum !== null) {
    params.set("chapter", String(entry.mangaChapterRaw));
  }
  if (entry.mangaVolumeRaw !== null && entry.mangaVolumeRaw !== "") {
    params.set("volume", String(entry.mangaVolumeRaw));
  }
  if (entry.seasonLabel) {
    params.set("season", entry.seasonLabel);
  }
  return `manga.html?${params.toString()}`;
}

function getFilteredBridgeEntries() {
  const q = normalizeBridgeSearch(searchBridgeQuery);

  const filtered = allBridgeEntries.filter((entry) => {
    if (!q) return true;
    return entry.searchKey.includes(q);
  });

  filtered.sort((a, b) => {
    if (activeBridgeSort === "title_asc") {
      return a.title.localeCompare(b.title, "es");
    }
    if (activeBridgeSort === "remaining_desc") {
      return (
        (b.remainingChapters ?? -1) - (a.remainingChapters ?? -1) ||
        a.title.localeCompare(b.title, "es")
      );
    }
    if (activeBridgeSort === "progress_asc") {
      return (
        (a.progressPercent ?? 999) - (b.progressPercent ?? 999) ||
        a.title.localeCompare(b.title, "es")
      );
    }
    if (activeBridgeSort === "progress_desc") {
      return (
        (b.progressPercent ?? -1) - (a.progressPercent ?? -1) ||
        a.title.localeCompare(b.title, "es")
      );
    }
    return (
      b.popularity - a.popularity || a.title.localeCompare(b.title, "es")
    );
  });

  return filtered;
}

function renderBridgeCard(entry) {
  const initials = escapeBridgeHtml(getBridgeInitials(entry.title));
  const safeTitle = escapeBridgeHtml(entry.title);
  const coverMarkup = entry.coverImage
    ? `<img class="filler-cover" src="${escapeBridgeHtml(entry.coverImage)}" alt="Portada de ${safeTitle}" width="68" height="98" loading="lazy" decoding="async" data-initials="${initials}" />`
    : `<div class="filler-cover-fallback" aria-hidden="true">${initials}</div>`;

  const seasonBadge = entry.isComplete
    ? `<span class="bridge-season-badge" style="background-color:#182f24;color:#8ce0b3;border-color:#285941;">Completamente adaptado</span>`
    : entry.seasonLabel
      ? `<span class="bridge-season-badge">${escapeBridgeHtml(entry.seasonLabel)}</span>`
      : "";

  const lightNovelBadge = entry.isLightNovel
    ? `<span class="bridge-season-badge" style="background-color:#261f38;color:#d6b8ff;border-color:#4b3a73;">Novela ligera</span>`
    : "";

  const badgesMarkup =
    seasonBadge || lightNovelBadge
      ? `<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">${seasonBadge}${lightNovelBadge}</div>`
      : "";

  const lastEpText =
    entry.lastEpisode !== null &&
    entry.lastEpisode !== undefined &&
    entry.lastEpisode !== ""
      ? `${escapeBridgeHtml(entry.lastEpisode)} eps`
      : "—";

  const chapterText = entry.isComplete
    ? "Completo"
    : escapeBridgeHtml(formatChapterLabel(entry.mangaChapterRaw));
  const volumeText = escapeBridgeHtml(
    formatVolumeLabel(entry.mangaVolumeRaw, entry.isLightNovel),
  );
  const volumeStatLabel = entry.isLightNovel ? "Volumen aprox." : "Tomo aprox.";
  const sourceLabel = entry.isLightNovel ? "Novela ligera" : "Manga";

  let progressMarkup = "";
  if (entry.progressPercent !== null && entry.mangaTotalChapters) {
    const remainingText = entry.isComplete
      ? "Historia terminada"
      : entry.remainingChapters === 0
        ? entry.isLightNovel
          ? "Al día con la novela"
          : "Al día con el manga"
        : `${entry.remainingChapters.toLocaleString("es-MX")} caps restantes`;
    progressMarkup = `
      <div class="bridge-progress-block">
        <div class="bridge-progress-head">
          <span>Adaptado: ${entry.adaptedChapters.toLocaleString("es-MX")} / ${entry.mangaTotalChapters.toLocaleString("es-MX")} caps · ${remainingText}</span>
          <span class="bridge-progress-pct">${entry.progressPercent}%</span>
        </div>
        <div class="filler-bar-track" aria-hidden="true" title="Progreso estimado respecto ${entry.isLightNovel ? "a la novela ligera" : "al manga"}">
          <span class="filler-bar-canon" style="width:${entry.progressPercent}%"></span>
        </div>
      </div>
    `;
  } else if (entry.mangaTotalChapters) {
    progressMarkup = `
      <div class="bridge-progress-block">
        <div class="bridge-progress-head">
          <span>Total registrado: ${entry.mangaTotalChapters.toLocaleString("es-MX")} caps</span>
          <span class="bridge-progress-pct">—</span>
        </div>
      </div>
    `;
  }

  const noteMarkup = entry.note
    ? `<p class="bridge-note">${escapeBridgeHtml(entry.note)}</p>`
    : "";

  const totalBadge = entry.mangaTotalChapters
    ? `<span class="filler-recap-note">${sourceLabel}: ${entry.mangaTotalChapters.toLocaleString("es-MX")} caps</span>`
    : "";

  const calcHref = escapeBridgeHtml(buildMangaCalculatorHref(entry));

  return `
    <article class="filler-card">
      <div class="filler-card-top">
        ${coverMarkup}
        <div class="filler-card-head">
          <h2 class="filler-title">${safeTitle}</h2>
          ${badgesMarkup}
        </div>
      </div>

      <div class="bridge-stats-grid" role="list" aria-label="Equivalencia anime a ${entry.isLightNovel ? "novela ligera" : "manga"} de ${safeTitle}">
        <div class="bridge-stat" role="listitem">
          <span class="bridge-stat-label">Episodios</span>
          <span class="bridge-stat-value">${lastEpText}</span>
        </div>
        <div class="bridge-stat" role="listitem">
          <span class="bridge-stat-label">${entry.isComplete ? "Estado" : "Continuar en"}</span>
          <span class="bridge-stat-value is-accent">${chapterText}</span>
        </div>
        <div class="bridge-stat" role="listitem">
          <span class="bridge-stat-label">${volumeStatLabel}</span>
          <span class="bridge-stat-value">${volumeText}</span>
        </div>
      </div>

      ${progressMarkup}
      ${noteMarkup}

      <div class="filler-card-foot">
        ${totalBadge}
        <a href="${calcHref}" class="filler-calc-btn">Calcular lectura restante</a>
      </div>
    </article>
  `;
}

function renderBridgeGrid() {
  const gridEl = document.getElementById("bridgeGrid");
  const countEl = document.getElementById("bridgeCountLabel");
  const loadMoreWrap = document.getElementById("bridgeLoadMoreWrap");
  const loadMoreBtn = document.getElementById("btnBridgeLoadMore");
  if (!gridEl) return;

  const filtered = getFilteredBridgeEntries();

  if (countEl) {
    const label = filtered.length === 1 ? "equivalencia" : "equivalencias";
    countEl.innerText = `${filtered.length.toLocaleString("es-MX")} ${label}`;
  }

  if (!filtered.length) {
    gridEl.innerHTML = `
      <div class="filler-state-box">
        <p>Estamos trabajando para traerte tus animes favoritos.</p>
        <p style="margin-top:8px;font-size:0.88rem;color:#a8a096;">
          ¿Falta alguno? <a href="contacto.html" style="color:#ffcf99;text-decoration:underline;">Sugiérelo aquí</a>.
        </p>
      </div>
    `;
    if (loadMoreWrap) loadMoreWrap.style.display = "none";
    return;
  }

  const visibleItems = filtered.slice(0, visibleBridgeCount);
  gridEl.innerHTML = visibleItems.map(renderBridgeCard).join("");

  if (loadMoreWrap && loadMoreBtn) {
    const remaining = filtered.length - visibleItems.length;
    if (remaining > 0) {
      loadMoreWrap.style.display = "flex";
      loadMoreBtn.innerText = `Cargar más (${remaining} restantes)`;
    } else {
      loadMoreWrap.style.display = "none";
    }
  }

  // Fallback limpio si una portada externa falla al cargar
  gridEl.querySelectorAll("img.filler-cover").forEach((img) => {
    img.addEventListener(
      "error",
      () => {
        const fallback = document.createElement("div");
        fallback.className = "filler-cover-fallback";
        fallback.setAttribute("aria-hidden", "true");
        fallback.innerText = img.getAttribute("data-initials") || "M";
        img.replaceWith(fallback);
      },
      { once: true },
    );
  });
}

async function fetchMangaBridges(client) {
  // 1. Intento directo con join relacional a anime_catalog (vía anilist_id)
  const joined = await client
    .from("manga_bridges")
    .select(
      "*, anime_catalog ( title_english, title_romaji, cover_image, popularity )",
    )
    .limit(500);

  if (!joined.error && Array.isArray(joined.data)) {
    return joined.data.map((row) => normalizeBridgeEntry(row));
  }

  // 2. Respaldo si no hay FK declarada entre manga_bridges y anime_catalog
  const bridgesRes = await client.from("manga_bridges").select("*").limit(500);
  if (bridgesRes.error) throw bridgesRes.error;

  const rows = bridgesRes.data || [];
  if (!rows.length) return [];

  const anilistIds = [
    ...new Set(rows.map((r) => r.anilist_id).filter((id) => id != null)),
  ];
  const catalogById = new Map();

  for (let i = 0; i < anilistIds.length; i += 200) {
    const chunk = anilistIds.slice(i, i + 200);
    const catRes = await client
      .from("anime_catalog")
      .select("anilist_id, title_english, title_romaji, cover_image, popularity")
      .in("anilist_id", chunk);

    if (!catRes.error && Array.isArray(catRes.data)) {
      catRes.data.forEach((cat) => {
        catalogById.set(cat.anilist_id, cat);
      });
    }
  }

  return rows.map((row) =>
    normalizeBridgeEntry(row, catalogById.get(row.anilist_id) || {}),
  );
}

document.addEventListener("DOMContentLoaded", async () => {
  const gridEl = document.getElementById("bridgeGrid");
  const updatedEl = document.getElementById("bridgeUpdatedLabel");
  const searchInput = document.getElementById("bridgeSearchInput");
  const sortSelect = document.getElementById("bridgeSortSelect");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchBridgeQuery = searchInput.value;
      visibleBridgeCount = BRIDGE_PAGE_SIZE;
      renderBridgeGrid();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      activeBridgeSort = sortSelect.value || "popular";
      visibleBridgeCount = BRIDGE_PAGE_SIZE;
      renderBridgeGrid();
    });
  }

  const loadMoreBtn = document.getElementById("btnBridgeLoadMore");
  if (loadMoreBtn) {
    loadMoreBtn.addEventListener("click", () => {
      visibleBridgeCount += BRIDGE_PAGE_SIZE;
      renderBridgeGrid();
    });
  }

  if (!gridEl) return;

  try {
    if (!window.supabase?.createClient) {
      throw new Error("Supabase SDK no disponible");
    }

    const client = window.supabase.createClient(
      BRIDGE_SUPABASE_URL,
      BRIDGE_SUPABASE_ANON_KEY,
    );

    allBridgeEntries = await fetchMangaBridges(client);

    if (!allBridgeEntries.length) {
      gridEl.innerHTML = `
        <div class="filler-state-box">
          <p>Todavía no hay equivalencias anime → manga registradas.</p>
        </div>
      `;
      if (updatedEl) updatedEl.innerText = "Sin registros todavía";
      return;
    }

    renderBridgeGrid();
    if (updatedEl) {
      updatedEl.innerText = `${allBridgeEntries.length.toLocaleString("es-MX")} equivalencias disponibles`;
    }
  } catch (err) {
    gridEl.innerHTML = `
      <div class="filler-state-box">
        <p>No se pudo cargar la guía en este momento. Intenta recargar en unos segundos.</p>
      </div>
    `;
    if (updatedEl) updatedEl.innerText = "Sin conexión";
  }
});
