// ==========================================
// CALENDARIO DE ESTRENOS DE ANIME (ANILIST API)
// ==========================================
const ANILIST_API_URL = "https://graphql.anilist.co";
const CALENDAR_CACHE_PREFIX = "ca_anilist_cal_v1:";
const CALENDAR_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutos
const CALENDAR_PAGE_SIZE = 24;
const SUPPORTED_YEARS = [2027, 2026];

const SEASON_LABELS = {
  WINTER: "Invierno",
  SPRING: "Primavera",
  SUMMER: "Verano",
  FALL: "Otoño",
};

const SEASON_RANK = {
  WINTER: 1,
  SPRING: 2,
  SUMMER: 3,
  FALL: 4,
};

const FORMAT_LABELS = {
  TV: "TV",
  TV_SHORT: "TV Corto",
  MOVIE: "Película",
  OVA: "OVA",
  ONA: "ONA",
  SPECIAL: "Especial",
};

const STATUS_LABELS = {
  airing: "En emisión",
  upcoming: "Próximamente",
  finished: "Finalizado",
};

const STATUS_PRIORITY = {
  upcoming: 0,
  airing: 1,
  finished: 2,
};

const MONTHS_SHORT_ES = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

const ANILIST_CALENDAR_QUERY = `
query ($page: Int, $perPage: Int, $seasonYear: Int, $season: MediaSeason) {
  Page(page: $page, perPage: $perPage) {
    pageInfo {
      hasNextPage
    }
    media(
      type: ANIME
      seasonYear: $seasonYear
      season: $season
      isAdult: false
      format_not: MUSIC
      sort: POPULARITY_DESC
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
      format
      episodes
      duration
      status
      season
      seasonYear
      startDate {
        year
        month
        day
      }
      popularity
      averageScore
      nextAiringEpisode {
        episode
        airingAt
      }
    }
  }
}
`;

let currentEntries = [];
let activeStatusFilter = "all"; // "all" | "airing" | "upcoming" | "finished"
let activeSeasonFilter = "all"; // "all" | "WINTER" | "SPRING" | "SUMMER" | "FALL"
let activeYearFilter = "2027"; // "2027" | "2026" | "all"
let activeSort = "schedule"; // "schedule" | "popular" | "newest" | "episodes_desc" | "title_asc"
let searchCalendarQuery = "";
let visibleCount = CALENDAR_PAGE_SIZE;
let activeRequestToken = 0;

function escapeCalendarHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeCalendarText(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeCalendarImage(url) {
  if (!url || typeof url !== "string") return "";
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : "";
}

function getCalendarInitials(title) {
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

function monthToSeason(monthNum) {
  if (!monthNum || monthNum < 1 || monthNum > 12) return null;
  if (monthNum <= 3) return "WINTER";
  if (monthNum <= 6) return "SPRING";
  if (monthNum <= 9) return "SUMMER";
  return "FALL";
}

function normalizeSeasonKey(rawSeason) {
  const norm = normalizeCalendarText(rawSeason);
  if (!norm || norm === "all" || norm === "todas") return "all";
  if (norm === "winter" || norm === "invierno") return "WINTER";
  if (norm === "spring" || norm === "primavera") return "SPRING";
  if (norm === "summer" || norm === "verano") return "SUMMER";
  if (norm === "fall" || norm === "otono" || norm === "autumn") return "FALL";
  return "all";
}

function formatStartDateIso(startDate) {
  if (!startDate || !startDate.year) return null;
  const y = String(startDate.year).padStart(4, "0");
  const m = String(startDate.month || 1).padStart(2, "0");
  const d = String(startDate.day || 1).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatStartDateEs(startDate) {
  if (!startDate || !startDate.year) return "";
  if (startDate.month && startDate.day) {
    const mon = MONTHS_SHORT_ES[startDate.month - 1] || "";
    return `${startDate.day} ${mon} ${startDate.year}`;
  }
  if (startDate.month) {
    const mon = MONTHS_SHORT_ES[startDate.month - 1] || "";
    return `${mon} ${startDate.year}`;
  }
  return String(startDate.year);
}

function formatAiringAtEs(airingAtSec) {
  if (!airingAtSec) return "";
  const date = new Date(airingAtSec * 1000);
  if (Number.isNaN(date.getTime())) return "";
  const day = date.getDate();
  const mon = MONTHS_SHORT_ES[date.getMonth()] || "";
  return `${day} ${mon}`;
}

function normalizeStatus(rawStatus) {
  const s = String(rawStatus || "").toUpperCase().trim();
  if (s === "RELEASING" || s === "HIATUS") return "airing";
  if (s === "NOT_YET_RELEASED") return "upcoming";
  return "finished";
}

function normalizeAniListMedia(item) {
  const titleEnglish = String(item.title?.english || "").trim();
  const titleRomaji = String(item.title?.romaji || "").trim();
  const title = titleEnglish || titleRomaji || `Anime #${item.id || ""}`;
  const secondaryTitle =
    titleEnglish &&
    titleRomaji &&
    titleEnglish.toLowerCase() !== titleRomaji.toLowerCase()
      ? titleRomaji
      : "";

  const rawSeason = String(item.season || "").toUpperCase().trim();
  const season = SEASON_LABELS[rawSeason]
    ? rawSeason
    : item.startDate?.month
      ? monthToSeason(item.startDate.month)
      : null;

  const parsedYear = Number(item.seasonYear);
  const seasonYear =
    Number.isFinite(parsedYear) && parsedYear > 1950
      ? parsedYear
      : item.startDate?.year || null;

  const rawFormat = String(item.format || "TV").toUpperCase().trim();
  const episodesNum = Number(item.episodes);
  const episodes =
    Number.isFinite(episodesNum) && episodesNum > 0 ? episodesNum : null;

  return {
    id: item.id,
    malId: item.idMal ?? null,
    title,
    secondaryTitle,
    format: rawFormat,
    formatLabel: FORMAT_LABELS[rawFormat] || rawFormat || "TV",
    status: normalizeStatus(item.status),
    episodes,
    duration: Number(item.duration) > 0 ? Number(item.duration) : null,
    season,
    seasonYear,
    startDateIso: formatStartDateIso(item.startDate),
    startDateLabel: formatStartDateEs(item.startDate),
    nextAiringEpisode: item.nextAiringEpisode || null,
    popularity: Number(item.popularity) || 0,
    averageScore: Number(item.averageScore) || 0,
    coverImage: sanitizeCalendarImage(item.coverImage?.large),
    searchKey: normalizeCalendarText(`${title} ${titleRomaji} ${titleEnglish}`),
  };
}

function readSessionCache(cacheKey) {
  try {
    const raw = sessionStorage.getItem(CALENDAR_CACHE_PREFIX + cacheKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items)) return null;
    if (Date.now() - parsed.ts > CALENDAR_CACHE_TTL_MS) {
      sessionStorage.removeItem(CALENDAR_CACHE_PREFIX + cacheKey);
      return null;
    }
    return parsed.items;
  } catch {
    return null;
  }
}

function writeSessionCache(cacheKey, items) {
  try {
    sessionStorage.setItem(
      CALENDAR_CACHE_PREFIX + cacheKey,
      JSON.stringify({ ts: Date.now(), items }),
    );
  } catch {
    // Ignora si sessionStorage está lleno o deshabilitado
  }
}

async function fetchAniListPage(year, season, page = 1) {
  const variables = {
    page,
    perPage: 50,
    seasonYear: year,
  };
  if (season && season !== "all") {
    variables.season = season;
  }

  const res = await fetch(ANILIST_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      query: ANILIST_CALENDAR_QUERY,
      variables,
    }),
  });

  if (!res.ok) {
    throw new Error(`AniList HTTP ${res.status}`);
  }

  const json = await res.json();
  if (Array.isArray(json?.errors) && json.errors.length && !json?.data?.Page) {
    throw new Error(json.errors[0]?.message || "Error en AniList GraphQL");
  }

  return json?.data?.Page || { media: [], pageInfo: { hasNextPage: false } };
}

async function fetchYearSeasonEntries(year, season) {
  const cacheKey = `${year}:${season}`;
  const cached = readSessionCache(cacheKey);
  if (cached) return cached;

  const page1 = await fetchAniListPage(year, season, 1);
  const rawList = [...(page1.media || [])];

  // Si hay más resultados (común cuando se consultan todas las temporadas del año),
  // traemos una segunda página para completar hasta 100 títulos populares.
  if (page1.pageInfo?.hasNextPage) {
    try {
      const page2 = await fetchAniListPage(year, season, 2);
      if (Array.isArray(page2.media)) {
        rawList.push(...page2.media);
      }
    } catch {
      // Mantiene página 1 si falla la segunda
    }
  }

  const deduped = new Map();
  rawList.forEach((item) => {
    if (item && item.id != null && !deduped.has(item.id)) {
      deduped.set(item.id, normalizeAniListMedia(item));
    }
  });

  const normalized = [...deduped.values()];
  writeSessionCache(cacheKey, normalized);
  return normalized;
}

async function fetchCalendarEntries(yearFilter, seasonFilter) {
  if (yearFilter === "all") {
    const results = await Promise.all(
      SUPPORTED_YEARS.map((y) => fetchYearSeasonEntries(y, seasonFilter)),
    );
    const merged = new Map();
    results.flat().forEach((entry) => {
      if (!merged.has(entry.id)) {
        merged.set(entry.id, entry);
      }
    });
    return [...merged.values()];
  }

  const yearNum = parseInt(yearFilter, 10);
  if (!Number.isFinite(yearNum)) return [];
  return fetchYearSeasonEntries(yearNum, seasonFilter);
}

function buildCalculatorHref(entry) {
  const params = new URLSearchParams();
  params.set("anime", entry.title.slice(0, 60));
  if (entry.episodes && entry.episodes > 0) {
    params.set("eps", String(entry.episodes));
    params.set("total", String(entry.episodes));
  }
  if (entry.malId) {
    params.set("mal", String(entry.malId));
  }
  return `index.html?${params.toString()}`;
}

function formatEpisodesLabel(entry) {
  if (entry.format === "MOVIE") {
    if (entry.duration && entry.duration > 0) {
      return `Película · ${entry.duration} min`;
    }
    return "1 película";
  }
  if (entry.episodes && entry.episodes > 0) {
    return `${entry.episodes.toLocaleString("es-MX")} ep${entry.episodes === 1 ? "" : "s"}`;
  }
  return "Por confirmar";
}

function formatSeasonYearLabel(entry) {
  const seasonName = entry.season ? SEASON_LABELS[entry.season] : "";
  if (seasonName && entry.seasonYear) {
    return `${seasonName} ${entry.seasonYear}`;
  }
  if (entry.seasonYear) return String(entry.seasonYear);
  if (seasonName) return seasonName;
  return "Temporada por confirmar";
}

function getEntryRecencyScore(entry) {
  const year = entry.seasonYear || 0;
  const seasonOrder = entry.season ? SEASON_RANK[entry.season] || 0 : 0;
  return year * 10 + seasonOrder;
}

function sortEntries(entries, sortKey) {
  const list = [...entries];
  list.sort((a, b) => {
    if (sortKey === "popular") {
      return (
        b.popularity - a.popularity ||
        getEntryRecencyScore(b) - getEntryRecencyScore(a)
      );
    }
    if (sortKey === "newest") {
      const recDiff = getEntryRecencyScore(b) - getEntryRecencyScore(a);
      if (recDiff !== 0) return recDiff;
      if (a.startDateIso && b.startDateIso && a.startDateIso !== b.startDateIso) {
        return b.startDateIso.localeCompare(a.startDateIso);
      }
      return b.popularity - a.popularity;
    }
    if (sortKey === "episodes_desc") {
      return (b.episodes || 0) - (a.episodes || 0) || b.popularity - a.popularity;
    }
    if (sortKey === "title_asc") {
      return a.title.localeCompare(b.title, "es");
    }

    // "schedule": prioriza próximos y en emisión, luego recientes y populares
    const statusDiff =
      (STATUS_PRIORITY[a.status] ?? 9) - (STATUS_PRIORITY[b.status] ?? 9);
    if (statusDiff !== 0) return statusDiff;

    if (a.status === "upcoming") {
      return b.popularity - a.popularity;
    }
    if (a.status === "airing") {
      return b.popularity - a.popularity;
    }

    const recDiff = getEntryRecencyScore(b) - getEntryRecencyScore(a);
    if (recDiff !== 0) return recDiff;
    return b.popularity - a.popularity;
  });
  return list;
}

function getFilteredEntries() {
  const q = normalizeCalendarText(searchCalendarQuery);
  const isSearching = Boolean(q);
  const yearNum =
    activeYearFilter === "all" ? null : parseInt(activeYearFilter, 10);

  const filtered = currentEntries.filter((entry) => {
    if (isSearching && !entry.searchKey.includes(q)) return false;
    if (activeStatusFilter !== "all" && entry.status !== activeStatusFilter) {
      return false;
    }
    if (activeSeasonFilter !== "all" && entry.season !== activeSeasonFilter) {
      return false;
    }
    if (yearNum && entry.seasonYear !== yearNum) {
      return false;
    }
    // En "En emisión" sin búsqueda activa, excluye series de larga duración anteriores a 2020
    if (
      activeStatusFilter === "airing" &&
      !isSearching &&
      (!entry.seasonYear || entry.seasonYear < 2020)
    ) {
      return false;
    }
    return true;
  });

  return sortEntries(filtered, activeSort);
}

function renderCalendarCard(entry) {
  const safeTitle = escapeCalendarHtml(entry.title);
  const initials = escapeCalendarHtml(getCalendarInitials(entry.title));
  const coverMarkup = entry.coverImage
    ? `<img class="cal-cover" src="${escapeCalendarHtml(entry.coverImage)}" alt="Portada de ${safeTitle}" width="74" height="106" loading="lazy" decoding="async" data-initials="${initials}" />`
    : `<div class="cal-cover-fallback" aria-hidden="true">${initials}</div>`;

  const statusLabel = STATUS_LABELS[entry.status] || "Finalizado";
  const episodesLabel = formatEpisodesLabel(entry);
  const isUnconfirmedEps = episodesLabel === "Por confirmar";
  const seasonYearLabel = formatSeasonYearLabel(entry);

  const subtextMarkup = entry.secondaryTitle
    ? `<p class="cal-subtitle" title="${escapeCalendarHtml(entry.secondaryTitle)}">${escapeCalendarHtml(entry.secondaryTitle)}</p>`
    : "";

  let dateText = "";
  if (entry.nextAiringEpisode?.episode && entry.nextAiringEpisode?.airingAt) {
    const nextDate = formatAiringAtEs(entry.nextAiringEpisode.airingAt);
    dateText = `Ep. ${entry.nextAiringEpisode.episode}${nextDate ? ` · ${nextDate}` : ""}`;
  } else if (entry.startDateLabel) {
    dateText =
      entry.status === "upcoming"
        ? `Estreno: ${entry.startDateLabel}`
        : `Inicio: ${entry.startDateLabel}`;
  } else if (entry.averageScore > 0) {
    dateText = `Nota media: ${(entry.averageScore / 10).toFixed(1)}/10`;
  } else {
    dateText = seasonYearLabel;
  }

  const calcHref = escapeCalendarHtml(buildCalculatorHref(entry));

  return `
    <article class="cal-card">
      <div class="cal-card-top">
        ${coverMarkup}
        <div class="cal-card-head">
          <div class="cal-badges-row">
            <span class="cal-status-badge" data-status="${escapeCalendarHtml(entry.status)}">${escapeCalendarHtml(statusLabel)}</span>
            <span class="cal-format-badge">${escapeCalendarHtml(entry.formatLabel)}</span>
          </div>
          <h2 class="cal-title" title="${safeTitle}">${safeTitle}</h2>
          ${subtextMarkup}
        </div>
      </div>

      <div class="cal-meta-strip" role="list" aria-label="Datos de ${safeTitle}">
        <div class="cal-meta-item" role="listitem">
          <span class="cal-meta-label">Episodios</span>
          <span class="cal-meta-value${isUnconfirmedEps ? " is-muted" : ""}">${escapeCalendarHtml(episodesLabel)}</span>
        </div>
        <div class="cal-meta-item" role="listitem">
          <span class="cal-meta-label">Temporada</span>
          <span class="cal-meta-value">${escapeCalendarHtml(seasonYearLabel)}</span>
        </div>
      </div>

      <div class="cal-card-foot">
        <span class="cal-date-note">${escapeCalendarHtml(dateText)}</span>
        <a href="${calcHref}" class="filler-calc-btn">Calcular tiempo</a>
      </div>
    </article>
  `;
}

function renderLoadingSkeletons(gridEl) {
  gridEl.innerHTML = `
    <div class="filler-skeleton-card" aria-hidden="true">
      <div class="filler-skeleton-line" style="width: 48%"></div>
      <div class="filler-skeleton-line" style="width: 72%"></div>
      <div class="filler-skeleton-line" style="width: 100%; height: 42px"></div>
      <div class="filler-skeleton-line" style="width: 60%"></div>
    </div>
    <div class="filler-skeleton-card" aria-hidden="true">
      <div class="filler-skeleton-line" style="width: 56%"></div>
      <div class="filler-skeleton-line" style="width: 68%"></div>
      <div class="filler-skeleton-line" style="width: 100%; height: 42px"></div>
      <div class="filler-skeleton-line" style="width: 52%"></div>
    </div>
    <div class="filler-skeleton-card" aria-hidden="true">
      <div class="filler-skeleton-line" style="width: 50%"></div>
      <div class="filler-skeleton-line" style="width: 64%"></div>
      <div class="filler-skeleton-line" style="width: 100%; height: 42px"></div>
      <div class="filler-skeleton-line" style="width: 66%"></div>
    </div>
  `;
}

function updateHeaderSummary() {
  const updatedEl = document.getElementById("calendarUpdatedLabel");
  if (!updatedEl) return;

  const yearLabel =
    activeYearFilter === "all" ? "2026–2027" : activeYearFilter;
  const seasonLabel =
    activeSeasonFilter !== "all"
      ? `${SEASON_LABELS[activeSeasonFilter]} `
      : "";

  const airingCount = currentEntries.filter((e) => e.status === "airing").length;
  const upcomingCount = currentEntries.filter(
    (e) => e.status === "upcoming",
  ).length;

  const parts = [];
  if (airingCount > 0) parts.push(`${airingCount} en emisión`);
  if (upcomingCount > 0) parts.push(`${upcomingCount} próximamente`);
  parts.push(`${currentEntries.length} títulos (${seasonLabel}${yearLabel})`);
  updatedEl.innerText = parts.join(" · ");
}

function renderCalendarGrid() {
  const gridEl = document.getElementById("calendarGrid");
  const countEl = document.getElementById("calendarCountLabel");
  const paginationEl = document.getElementById("calendarPagination");
  const loadMoreBtn = document.getElementById("calendarLoadMoreBtn");
  if (!gridEl) return;

  const filteredItems = getFilteredEntries();

  if (countEl) {
    const label = filteredItems.length === 1 ? "título" : "títulos";
    countEl.innerText = `${filteredItems.length.toLocaleString("es-MX")} ${label}`;
  }

  if (!filteredItems.length) {
    const actionsMarkup = [];
    if (activeSeasonFilter !== "all") {
      actionsMarkup.push(
        '<button type="button" class="cal-context-reset" id="calClearSeasonBtn">Todas las temporadas</button>',
      );
    }
    if (activeStatusFilter !== "all") {
      actionsMarkup.push(
        '<button type="button" class="cal-context-reset" id="calClearStatusBtn">Ver todos los estados</button>',
      );
    }
    if (!actionsMarkup.length) {
      actionsMarkup.push(
        '<button type="button" class="cal-context-reset" id="calResetAllBtn">Restablecer filtros</button>',
      );
    }

    gridEl.innerHTML = `
      <div class="filler-state-box">
        <p>No hay animes en esta categoría para la temporada seleccionada.</p>
        <div style="margin-top: 12px; display: flex; flex-wrap: wrap; justify-content: center; gap: 8px;">
          ${actionsMarkup.join("")}
        </div>
      </div>
    `;

    const clearSeasonBtn = document.getElementById("calClearSeasonBtn");
    if (clearSeasonBtn) {
      clearSeasonBtn.addEventListener("click", () => {
        setSeasonFilter("all");
        loadAndRenderCalendar();
      });
    }

    const clearStatusBtn = document.getElementById("calClearStatusBtn");
    if (clearStatusBtn) {
      clearStatusBtn.addEventListener("click", () => {
        setStatusFilter("all");
        visibleCount = CALENDAR_PAGE_SIZE;
        renderCalendarGrid();
      });
    }

    const resetAllBtn = document.getElementById("calResetAllBtn");
    if (resetAllBtn) {
      resetAllBtn.addEventListener("click", resetCalendarFilters);
    }

    if (paginationEl) {
      paginationEl.hidden = true;
      paginationEl.style.display = "none";
    }
    return;
  }

  const visibleEntries = filteredItems.slice(0, visibleCount);
  gridEl.innerHTML = visibleEntries.map(renderCalendarCard).join("");

  // Fallback limpio si alguna portada externa falla al cargar
  gridEl.querySelectorAll("img.cal-cover").forEach((img) => {
    img.addEventListener(
      "error",
      () => {
        const fallback = document.createElement("div");
        fallback.className = "cal-cover-fallback";
        fallback.setAttribute("aria-hidden", "true");
        fallback.innerText = img.getAttribute("data-initials") || "A";
        img.replaceWith(fallback);
      },
      { once: true },
    );
  });

  if (paginationEl && loadMoreBtn) {
    const remaining = filteredItems.length - visibleCount;
    if (remaining > 0) {
      paginationEl.hidden = false;
      paginationEl.style.display = "flex";
      loadMoreBtn.innerText = `Mostrar más títulos (${remaining.toLocaleString("es-MX")} restantes)`;
    } else {
      paginationEl.hidden = true;
      paginationEl.style.display = "none";
    }
  }
}

function setStatusFilter(status) {
  activeStatusFilter = status || "all";
  document.querySelectorAll("[data-cal-status]").forEach((btn) => {
    const isActive = btn.getAttribute("data-cal-status") === activeStatusFilter;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  });
}

function setSeasonFilter(season) {
  activeSeasonFilter = normalizeSeasonKey(season);
  document.querySelectorAll("[data-season], [data-cal-season]").forEach((btn) => {
    const btnSeason = normalizeSeasonKey(
      btn.getAttribute("data-season") || btn.getAttribute("data-cal-season"),
    );
    const isActive = btnSeason === activeSeasonFilter;
    btn.classList.toggle("active", isActive);
    btn.setAttribute("aria-pressed", isActive ? "true" : "false");
  });
}

function resetCalendarFilters() {
  setStatusFilter("all");
  setSeasonFilter("all");
  activeYearFilter = "2027";
  searchCalendarQuery = "";
  visibleCount = CALENDAR_PAGE_SIZE;

  const searchInput = document.getElementById("calendarSearchInput");
  const yearSelect = document.getElementById("calendarYearSelect");
  if (searchInput) searchInput.value = "";
  if (yearSelect) yearSelect.value = "2027";

  loadAndRenderCalendar();
}

async function loadAndRenderCalendar() {
  const gridEl = document.getElementById("calendarGrid");
  const updatedEl = document.getElementById("calendarUpdatedLabel");
  const paginationEl = document.getElementById("calendarPagination");
  if (!gridEl) return;

  const requestToken = ++activeRequestToken;
  visibleCount = CALENDAR_PAGE_SIZE;
  if (paginationEl) {
    paginationEl.hidden = true;
    paginationEl.style.display = "none";
  }
  renderLoadingSkeletons(gridEl);
  if (updatedEl) updatedEl.innerText = "Consultando AniList…";

  try {
    const entries = await fetchCalendarEntries(
      activeYearFilter,
      activeSeasonFilter,
    );
    if (requestToken !== activeRequestToken) return;

    currentEntries = entries;
    updateHeaderSummary();
    renderCalendarGrid();
  } catch {
    if (requestToken !== activeRequestToken) return;
    currentEntries = [];
    if (updatedEl) updatedEl.innerText = "Error de conexión con AniList";
    if (paginationEl) paginationEl.hidden = true;

    gridEl.innerHTML = `
      <div class="filler-state-box">
        <p>No se pudo conectar con AniList en este momento. Revisa tu conexión e intenta nuevamente.</p>
        <div style="margin-top: 12px;">
          <button type="button" class="cal-context-reset" id="calRetryBtn">Reintentar</button>
        </div>
      </div>
    `;

    const retryBtn = document.getElementById("calRetryBtn");
    if (retryBtn) {
      retryBtn.addEventListener("click", loadAndRenderCalendar);
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const searchInput = document.getElementById("calendarSearchInput");
  const yearSelect = document.getElementById("calendarYearSelect");
  const sortSelect = document.getElementById("calendarSortSelect");
  const statusBtns = document.querySelectorAll("[data-cal-status]");
  const seasonBtns = document.querySelectorAll("[data-cal-season]");
  const loadMoreBtn = document.getElementById("calendarLoadMoreBtn");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchCalendarQuery = searchInput.value;
      visibleCount = CALENDAR_PAGE_SIZE;
      renderCalendarGrid();
    });
  }

  if (yearSelect) {
    yearSelect.value = activeYearFilter;
    yearSelect.addEventListener("change", () => {
      activeYearFilter = yearSelect.value || "2027";
      visibleCount = CALENDAR_PAGE_SIZE;
      loadAndRenderCalendar();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      activeSort = sortSelect.value || "schedule";
      visibleCount = CALENDAR_PAGE_SIZE;
      renderCalendarGrid();
    });
  }

  // Delegación única para botones de estado, temporada y "Mostrar más títulos"
  document.addEventListener("click", (event) => {
    const statusBtn = event.target.closest("[data-cal-status]");
    if (statusBtn) {
      setStatusFilter(statusBtn.getAttribute("data-cal-status") || "all");
      visibleCount = CALENDAR_PAGE_SIZE;
      renderCalendarGrid();
      return;
    }

    const seasonBtn = event.target.closest("[data-season], [data-cal-season]");
    if (seasonBtn) {
      const nextSeason = normalizeSeasonKey(
        seasonBtn.getAttribute("data-season") ||
          seasonBtn.getAttribute("data-cal-season"),
      );
      setSeasonFilter(nextSeason);
      visibleCount = CALENDAR_PAGE_SIZE;
      loadAndRenderCalendar();
      return;
    }

    const moreBtn = event.target.closest("#calendarLoadMoreBtn");
    if (moreBtn) {
      visibleCount += CALENDAR_PAGE_SIZE;
      renderCalendarGrid();
    }
  });

  loadAndRenderCalendar();
});
