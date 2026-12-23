// ==========================================
// GUÍA DE EPISODIOS DE RELLENO Y CANON
// ==========================================
const FILLER_SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const FILLER_SUPABASE_ANON_KEY =
  "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";

const MAX_VISIBLE_RANGES = 10;

let allFillerEntries = [];
let activeFillerFilter = "all"; // "all" | "low" | "medium" | "high"
let activeFillerSort = "popular";
let searchFillerQuery = "";
const expandedRangeIds = new Set();

function escapeFillerHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeSearchText(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function sanitizeImageUrl(url) {
  if (!url || typeof url !== "string") return "";
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : "";
}

function getTitleInitials(title) {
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

function parseFillerRanges(raw) {
  if (Array.isArray(raw)) {
    return raw.map((r) => String(r).trim()).filter(Boolean);
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((r) => String(r).trim()).filter(Boolean);
        }
      } catch {
        // Continúa al fallback por comas
      }
    }
    return trimmed
      .split(",")
      .map((r) => r.trim())
      .filter(Boolean);
  }
  return [];
}

function getFillerLevel(percent) {
  if (percent > 40) return "high";
  if (percent >= 15) return "medium";
  return "low";
}

function formatPercent(value) {
  const num = Number(value) || 0;
  return Number.isInteger(num) ? `${num}%` : `${num.toFixed(1)}%`;
}

function normalizeEntry(row, catalogOverride) {
  const joinedCatalog = Array.isArray(row.anime_catalog)
    ? row.anime_catalog[0]
    : row.anime_catalog;
  const catalog = catalogOverride || joinedCatalog || {};

  const titleEnglish = String(catalog.title_english || "").trim();
  const titleRomaji = String(catalog.title_romaji || "").trim();
  const displayTitle =
    titleEnglish || titleRomaji || `Anime #${row.anilist_id || row.mal_id || ""}`;
  const secondaryTitle =
    titleEnglish && titleRomaji && titleEnglish.toLowerCase() !== titleRomaji.toLowerCase()
      ? titleRomaji
      : "";

  const totalEpisodes = Number(row.total_episodes ?? catalog.episodes ?? 0);
  const fillerEpisodes = Math.max(0, Number(row.filler_episodes ?? 0));
  const recapEpisodes = Math.max(0, Number(row.recap_episodes ?? 0));
  const canonEpisodes =
    row.canon_episodes != null
      ? Math.max(0, Number(row.canon_episodes))
      : Math.max(0, totalEpisodes - fillerEpisodes - recapEpisodes);

  const fillerPercent =
    row.filler_percent != null
      ? Math.max(0, Math.min(100, Number(row.filler_percent)))
      : totalEpisodes > 0
        ? Math.round((fillerEpisodes / totalEpisodes) * 10000) / 100
        : 0;

  return {
    key: String(row.anilist_id ?? row.mal_id ?? displayTitle),
    anilistId: row.anilist_id ?? null,
    malId: row.mal_id ?? null,
    title: displayTitle,
    secondaryTitle,
    searchKey: normalizeSearchText(`${displayTitle} ${titleRomaji} ${titleEnglish}`),
    coverImage: sanitizeImageUrl(catalog.cover_image),
    popularity: Number(catalog.popularity ?? 0),
    seasonYear: catalog.season_year ?? null,
    totalEpisodes,
    canonEpisodes,
    fillerEpisodes,
    recapEpisodes,
    fillerPercent,
    level: getFillerLevel(fillerPercent),
    ranges: parseFillerRanges(row.filler_ranges),
  };
}

function buildCalculatorHref(entry) {
  const params = new URLSearchParams();
  params.set("anime", entry.title.slice(0, 60));
  const preloadEps =
    entry.canonEpisodes > 0 ? entry.canonEpisodes : entry.totalEpisodes;
  if (preloadEps > 0) params.set("eps", String(preloadEps));
  if (entry.totalEpisodes > 0) params.set("total", String(entry.totalEpisodes));
  if (entry.canonEpisodes >= 0) params.set("canon", String(entry.canonEpisodes));
  if (entry.malId) params.set("mal", String(entry.malId));
  if (entry.fillerEpisodes > 0) params.set("skipFiller", "1");
  return `index.html?${params.toString()}`;
}

function getFilteredEntries() {
  const q = normalizeSearchText(searchFillerQuery);

  const filtered = allFillerEntries.filter((entry) => {
    if (q && !entry.searchKey.includes(q)) return false;
    if (activeFillerFilter === "low") return entry.fillerPercent < 15;
    if (activeFillerFilter === "medium") {
      return entry.fillerPercent >= 15 && entry.fillerPercent <= 40;
    }
    if (activeFillerFilter === "high") return entry.fillerPercent > 40;
    return true;
  });

  filtered.sort((a, b) => {
    if (activeFillerSort === "filler_desc") {
      return b.fillerPercent - a.fillerPercent || b.fillerEpisodes - a.fillerEpisodes;
    }
    if (activeFillerSort === "filler_asc") {
      return a.fillerPercent - b.fillerPercent || b.popularity - a.popularity;
    }
    if (activeFillerSort === "episodes_desc") {
      return b.totalEpisodes - a.totalEpisodes || b.popularity - a.popularity;
    }
    if (activeFillerSort === "title_asc") {
      return a.title.localeCompare(b.title, "es");
    }
    return b.popularity - a.popularity || b.totalEpisodes - a.totalEpisodes;
  });

  return filtered;
}

function renderFillerCard(entry) {
  const initials = escapeFillerHtml(getTitleInitials(entry.title));
  const safeTitle = escapeFillerHtml(entry.title);
  const coverMarkup = entry.coverImage
    ? `<img class="filler-cover" src="${escapeFillerHtml(entry.coverImage)}" alt="Portada de ${safeTitle}" width="68" height="98" loading="lazy" decoding="async" data-initials="${initials}" />`
    : `<div class="filler-cover-fallback" aria-hidden="true">${initials}</div>`;

  const totalBase = Math.max(1, entry.totalEpisodes || entry.canonEpisodes + entry.fillerEpisodes + entry.recapEpisodes);
  const canonWidth = Math.max(0, Math.min(100, (entry.canonEpisodes / totalBase) * 100));
  const fillerWidth = Math.max(0, Math.min(100 - canonWidth, (entry.fillerEpisodes / totalBase) * 100));
  const recapWidth = Math.max(0, Math.min(100 - canonWidth - fillerWidth, (entry.recapEpisodes / totalBase) * 100));

  const isExpanded = expandedRangeIds.has(entry.key);
  let rangesMarkup = "";
  if (entry.ranges.length > 0) {
    const visibleRanges = isExpanded
      ? entry.ranges
      : entry.ranges.slice(0, MAX_VISIBLE_RANGES);
    const hiddenCount = entry.ranges.length - visibleRanges.length;

    const chips = visibleRanges
      .map((r) => `<span class="filler-range-chip">${escapeFillerHtml(r)}</span>`)
      .join("");

    const toggleBtn =
      hiddenCount > 0
        ? `<button type="button" class="filler-range-toggle" data-toggle-key="${escapeFillerHtml(entry.key)}">Ver todos (+${hiddenCount})</button>`
        : isExpanded && entry.ranges.length > MAX_VISIBLE_RANGES
          ? `<button type="button" class="filler-range-toggle" data-toggle-key="${escapeFillerHtml(entry.key)}">Ver menos</button>`
          : "";

    rangesMarkup = `
      <span class="filler-ranges-label">Rangos a saltar (episodios)</span>
      <div class="filler-ranges-list">${chips}${toggleBtn}</div>
    `;
  } else if (entry.fillerEpisodes > 0) {
    rangesMarkup = `
      <span class="filler-ranges-label">Rangos a saltar</span>
      <span class="filler-subtitle">Conteo registrado sin desglose de rangos.</span>
    `;
  } else {
    rangesMarkup = `
      <span class="filler-ranges-label">Rangos a saltar</span>
      <span class="filler-range-none">Sin relleno · 100% canon</span>
    `;
  }

  const recapNote =
    entry.recapEpisodes > 0
      ? `<span class="filler-recap-note">Incluye ${entry.recapEpisodes} ep. recopilatorio${entry.recapEpisodes === 1 ? "" : "s"}</span>`
      : entry.seasonYear
        ? `<span class="filler-recap-note">${escapeFillerHtml(entry.seasonYear)}</span>`
        : "";

  const calcHref = escapeFillerHtml(buildCalculatorHref(entry));
  const subtitleMarkup = entry.secondaryTitle
    ? `<p class="filler-subtitle">${escapeFillerHtml(entry.secondaryTitle)}</p>`
    : "";

  return `
    <article class="filler-card">
      <div class="filler-card-top">
        ${coverMarkup}
        <div class="filler-card-head">
          <div class="filler-title-row">
            <h2 class="filler-title">${safeTitle}</h2>
            <span class="filler-level-badge" data-level="${entry.level}">${formatPercent(entry.fillerPercent)}</span>
          </div>
          ${subtitleMarkup}
          <div class="filler-bar-track" aria-hidden="true" title="Canon vs. relleno">
            <span class="filler-bar-canon" style="width:${canonWidth.toFixed(1)}%"></span>
            <span class="filler-bar-filler" style="width:${fillerWidth.toFixed(1)}%"></span>
            <span class="filler-bar-recap" style="width:${recapWidth.toFixed(1)}%"></span>
          </div>
        </div>
      </div>

      <div class="filler-metrics" role="list" aria-label="Resumen de episodios de ${safeTitle}">
        <div class="filler-metric" role="listitem">
          <span class="filler-metric-label">Total</span>
          <span class="filler-metric-value">${entry.totalEpisodes.toLocaleString("es-MX")}</span>
        </div>
        <div class="filler-metric" role="listitem">
          <span class="filler-metric-label">Canon</span>
          <span class="filler-metric-value is-canon">${entry.canonEpisodes.toLocaleString("es-MX")}</span>
        </div>
        <div class="filler-metric" role="listitem">
          <span class="filler-metric-label">Relleno</span>
          <span class="filler-metric-value">${entry.fillerEpisodes.toLocaleString("es-MX")}</span>
        </div>
        <div class="filler-metric" role="listitem">
          <span class="filler-metric-label">% Relleno</span>
          <span class="filler-metric-value">${formatPercent(entry.fillerPercent)}</span>
        </div>
      </div>

      <div class="filler-ranges-block">
        ${rangesMarkup}
      </div>

      <div class="filler-card-foot">
        ${recapNote}
        <a href="${calcHref}" class="filler-calc-btn">Calcular tiempo</a>
      </div>
    </article>
  `;
}

function renderFillerGrid() {
  const gridEl = document.getElementById("fillerGrid");
  const countEl = document.getElementById("fillerCountLabel");
  if (!gridEl) return;

  const filtered = getFilteredEntries();

  if (countEl) {
    const label = filtered.length === 1 ? "anime" : "animes";
    countEl.innerText = `${filtered.length.toLocaleString("es-MX")} ${label}`;
  }

  if (!filtered.length) {
    gridEl.innerHTML = `
      <div class="filler-state-box">
        <p>No se encontraron animes con ese filtro o búsqueda.</p>
      </div>
    `;
    return;
  }

  gridEl.innerHTML = filtered.map(renderFillerCard).join("");

  // Fallback limpio si alguna portada externa falla al cargar
  gridEl.querySelectorAll("img.filler-cover").forEach((img) => {
    img.addEventListener(
      "error",
      () => {
        const fallback = document.createElement("div");
        fallback.className = "filler-cover-fallback";
        fallback.setAttribute("aria-hidden", "true");
        fallback.innerText = img.getAttribute("data-initials") || "A";
        img.replaceWith(fallback);
      },
      { once: true },
    );
  });

  gridEl.querySelectorAll(".filler-range-toggle").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.getAttribute("data-toggle-key");
      if (!key) return;
      if (expandedRangeIds.has(key)) {
        expandedRangeIds.delete(key);
      } else {
        expandedRangeIds.add(key);
      }
      renderFillerGrid();
    });
  });
}

async function fetchFillerCatalog(client) {
  // 1. Intento directo con join relacional en PostgREST (anime_fillers + anime_catalog)
  const joined = await client
    .from("anime_fillers")
    .select(
      "anilist_id, mal_id, total_episodes, canon_episodes, filler_episodes, recap_episodes, filler_percent, filler_ranges, anime_catalog ( title_english, title_romaji, cover_image, popularity, season_year )",
    )
    .order("filler_percent", { ascending: false })
    .limit(500);

  if (!joined.error && Array.isArray(joined.data)) {
    return joined.data.map((row) => normalizeEntry(row));
  }

  // 2. Respaldo si no hay FK declarada entre anime_fillers y anime_catalog
  const fillersRes = await client
    .from("anime_fillers")
    .select(
      "anilist_id, mal_id, total_episodes, canon_episodes, filler_episodes, recap_episodes, filler_percent, filler_ranges",
    )
    .order("filler_percent", { ascending: false })
    .limit(500);

  if (fillersRes.error) throw fillersRes.error;
  const fillerRows = fillersRes.data || [];
  if (!fillerRows.length) return [];

  const anilistIds = [
    ...new Set(fillerRows.map((r) => r.anilist_id).filter((id) => id != null)),
  ];
  const catalogById = new Map();

  // Consultamos en lotes por seguridad si hubiera muchos registros
  for (let i = 0; i < anilistIds.length; i += 200) {
    const chunk = anilistIds.slice(i, i + 200);
    const catRes = await client
      .from("anime_catalog")
      .select("anilist_id, title_english, title_romaji, cover_image, popularity, season_year")
      .in("anilist_id", chunk);

    if (!catRes.error && Array.isArray(catRes.data)) {
      catRes.data.forEach((cat) => {
        catalogById.set(cat.anilist_id, cat);
      });
    }
  }

  return fillerRows.map((row) =>
    normalizeEntry(row, catalogById.get(row.anilist_id) || {}),
  );
}

document.addEventListener("DOMContentLoaded", async () => {
  const gridEl = document.getElementById("fillerGrid");
  const updatedEl = document.getElementById("fillerUpdatedLabel");
  const searchInput = document.getElementById("fillerSearchInput");
  const sortSelect = document.getElementById("fillerSortSelect");
  const filterBtns = document.querySelectorAll("[data-filler-filter]");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchFillerQuery = searchInput.value;
      renderFillerGrid();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener("change", () => {
      activeFillerSort = sortSelect.value || "popular";
      renderFillerGrid();
    });
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-pressed", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-pressed", "true");
      activeFillerFilter = btn.getAttribute("data-filler-filter") || "all";
      renderFillerGrid();
    });
  });

  if (!gridEl) return;

  try {
    if (!window.supabase?.createClient) {
      throw new Error("Supabase SDK no disponible");
    }

    const client = window.supabase.createClient(
      FILLER_SUPABASE_URL,
      FILLER_SUPABASE_ANON_KEY,
    );

    allFillerEntries = await fetchFillerCatalog(client);

    if (!allFillerEntries.length) {
      gridEl.innerHTML = `
        <div class="filler-state-box">
          <p>Todavía no hay datos de episodios de relleno cargados en el catálogo.</p>
        </div>
      `;
      if (updatedEl) updatedEl.innerText = "Sin registros todavía";
      return;
    }

    renderFillerGrid();
    if (updatedEl) {
      updatedEl.innerText = `${allFillerEntries.length.toLocaleString("es-MX")} series indexadas`;
    }
  } catch (err) {
    gridEl.innerHTML = `
      <div class="filler-state-box">
        <p>No se pudo cargar la guía de relleno en este momento. Intenta recargar en unos segundos.</p>
      </div>
    `;
    if (updatedEl) updatedEl.innerText = "Sin conexión";
  }
});
