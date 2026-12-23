// ==========================================
// RULETA DE ANIME ("¿Qué anime ver hoy?")
// Fuente primaria: AniList GraphQL API (isAdult: false, caché sessionStorage 15 min)
// Respaldo automático: Supabase anime_catalog
// ==========================================
const RULETA_ANILIST_URL = "https://graphql.anilist.co";
const RULETA_CACHE_PREFIX = "ca_ruleta_anilist_v1:";
const RULETA_CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutos
const RULETA_MYLIST_KEY = "calculadora_anime_mi_lista_v1";
const RULETA_DEFAULT_DURATION = 24;

const RULETA_SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const RULETA_SUPABASE_ANON_KEY =
  "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";

const RULETA_ANILIST_QUERY = `
  query (
    $page: Int
    $perPage: Int
    $genre: String
    $status: MediaStatus
    $format: MediaFormat
    $formatNot: MediaFormat
    $episodesGreater: Int
    $episodesLesser: Int
  ) {
    Page(page: $page, perPage: $perPage) {
      media(
        type: ANIME
        isAdult: false
        genre: $genre
        status: $status
        format: $format
        format_not: $formatNot
        episodes_greater: $episodesGreater
        episodes_lesser: $episodesLesser
        sort: [POPULARITY_DESC, SCORE_DESC]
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
        averageScore
        seasonYear
        status
        genres
        description(asHtml: false)
      }
    }
  }
`;

const GENRE_LABELS_ES = {
  Action: "Acción",
  Adventure: "Aventura",
  Comedy: "Comedia",
  Drama: "Drama",
  Fantasy: "Fantasía",
  Romance: "Romance",
  "Sci-Fi": "Sci-Fi",
  Mystery: "Misterio",
  Sports: "Deportes",
  "Slice of Life": "Slice of Life",
  Supernatural: "Sobrenatural",
  Thriller: "Thriller",
  Horror: "Terror",
  Psychological: "Psicológico",
  Mecha: "Mecha",
  Music: "Música",
  MahouShoujo: "Mahou Shoujo",
  "Mahou Shoujo": "Mahou Shoujo",
};

const FORMAT_LABELS_ES = {
  TV: "Serie TV",
  TV_SHORT: "TV Corto",
  MOVIE: "Película",
  OVA: "OVA",
  ONA: "ONA",
  SPECIAL: "Especial",
  MUSIC: "Musical",
};

const STATUS_LABELS_ES = {
  FINISHED: "Finalizado",
  RELEASING: "En emisión",
  NOT_YET_RELEASED: "Próximamente",
  CANCELLED: "Cancelado",
  HIATUS: "En pausa",
};

let ruletaSupabase = null;
let supabaseCatalogCache = null;
let currentAnime = null;
let lastAnimeKey = null;
let isSpinning = false;
let feedbackTimer = null;

function sanitizeImageUrl(url) {
  if (!url || typeof url !== "string") return "";
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : "";
}

function getInitials(title) {
  const words = String(title || "AN")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return String(words[0] || "AN")
    .slice(0, 2)
    .toUpperCase();
}

function cleanSynopsis(raw, maxLen = 280) {
  if (!raw || typeof raw !== "string") {
    return "Sinopsis no disponible para este título. Puedes ver sus datos principales y calcular el tiempo de maratón directamente.";
  }
  const stripped = raw
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&amp;/gi, "&")
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();

  if (!stripped) {
    return "Sinopsis no disponible para este título.";
  }
  if (stripped.length <= maxLen) return stripped;

  const sliced = stripped.slice(0, maxLen);
  const lastSpace = sliced.lastIndexOf(" ");
  const safeCut = lastSpace > maxLen * 0.65 ? sliced.slice(0, lastSpace) : sliced;
  return `${safeCut.replace(/[,;:\s]+$/, "")}…`;
}

function formatTotalDuration(episodes, durationPerEp, format) {
  const epCount = Number(episodes) > 0 ? Number(episodes) : format === "MOVIE" ? 1 : 0;
  const minsPerEp =
    Number(durationPerEp) > 0
      ? Number(durationPerEp)
      : format === "MOVIE"
        ? 100
        : RULETA_DEFAULT_DURATION;

  if (epCount <= 0) return "Por confirmar";
  const totalMins = Math.round(epCount * minsPerEp);
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;

  if (hours <= 0) return `${mins} min`;
  if (mins === 0) return `${hours} h`;
  return `${hours} h ${mins} min`;
}

function formatGenreEs(genre) {
  return GENRE_LABELS_ES[genre] || genre;
}

function formatFormatEs(format) {
  return FORMAT_LABELS_ES[format] || format || "Anime";
}

function formatStatusEs(status) {
  return STATUS_LABELS_ES[status] || status || "";
}

function getFilters() {
  const genreEl = document.getElementById("ruletaGenreSelect");
  const durationEl = document.getElementById("ruletaDurationSelect");
  const statusEl = document.getElementById("ruletaStatusSelect");

  return {
    genre: genreEl ? genreEl.value : "all",
    duration: durationEl ? durationEl.value : "any",
    status: statusEl ? statusEl.value : "any",
  };
}

function getCacheKey(filters) {
  return `${RULETA_CACHE_PREFIX}${filters.genre}|${filters.duration}|${filters.status}`;
}

function readPoolCache(filters) {
  try {
    const raw = sessionStorage.getItem(getCacheKey(filters));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.items) || !parsed.ts) return null;
    if (Date.now() - parsed.ts > RULETA_CACHE_TTL_MS) {
      sessionStorage.removeItem(getCacheKey(filters));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writePoolCache(filters, items, source) {
  try {
    sessionStorage.setItem(
      getCacheKey(filters),
      JSON.stringify({
        ts: Date.now(),
        source,
        items,
      }),
    );
  } catch {
    // Ignora si sessionStorage está lleno o deshabilitado
  }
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

  const format = String(media?.format || "TV").toUpperCase();
  const episodes = Number(media?.episodes) > 0 ? Number(media.episodes) : format === "MOVIE" ? 1 : 0;
  const duration =
    Number(media?.duration) > 0
      ? Number(media.duration)
      : format === "MOVIE"
        ? 100
        : RULETA_DEFAULT_DURATION;

  return {
    key: `al_${media.id}`,
    anilist_id: media.id,
    mal_id: media.idMal || null,
    title,
    subtitle,
    cover_image: sanitizeImageUrl(media?.coverImage?.large),
    format,
    episodes,
    duration,
    score: Number(media?.averageScore) > 0 ? Number(media.averageScore) : null,
    year: Number(media?.seasonYear) > 0 ? Number(media.seasonYear) : null,
    status: String(media?.status || "").toUpperCase(),
    genres: Array.isArray(media?.genres) ? media.genres.slice(0, 4) : [],
    synopsis: cleanSynopsis(media?.description),
  };
}

function normalizeSupabaseRow(row) {
  const titleEnglish = String(row?.title_english || "").trim();
  const titleRomaji = String(row?.title_romaji || "").trim();
  const title = titleEnglish || titleRomaji || `Anime #${row?.anilist_id || ""}`;
  const subtitle =
    titleEnglish &&
    titleRomaji &&
    titleEnglish.toLowerCase() !== titleRomaji.toLowerCase()
      ? titleRomaji
      : "";

  const format = String(row?.format || "TV").toUpperCase();
  const episodes = Number(row?.episodes) > 0 ? Number(row.episodes) : format === "MOVIE" ? 1 : 0;
  const duration =
    Number(row?.duration) > 0
      ? Number(row.duration)
      : format === "MOVIE"
        ? 100
        : RULETA_DEFAULT_DURATION;

  return {
    key: `sb_${row.anilist_id ?? title}`,
    anilist_id: row.anilist_id ?? null,
    mal_id: row.mal_id ?? null,
    title,
    subtitle,
    cover_image: sanitizeImageUrl(row?.cover_image),
    format,
    episodes,
    duration,
    score: null,
    year: Number(row?.season_year) > 0 ? Number(row.season_year) : null,
    status: String(row?.status || "").toUpperCase(),
    genres: [],
    synopsis:
      "Recomendación cargada desde el catálogo de respaldo de Calculadora Anime. Puedes calcular su duración total o guardarlo en Mi Lista.",
  };
}

function buildAniListVariables(filters, page) {
  const vars = {
    page,
    perPage: 50,
  };

  if (filters.genre && filters.genre !== "all") {
    vars.genre = filters.genre;
  }

  if (filters.status && filters.status !== "any") {
    vars.status = filters.status;
  }

  switch (filters.duration) {
    case "short":
      vars.formatNot = "MOVIE";
      vars.episodesGreater = 0;
      vars.episodesLesser = 14;
      break;
    case "medium":
      vars.formatNot = "MOVIE";
      vars.episodesGreater = 13;
      vars.episodesLesser = 27;
      break;
    case "long":
      vars.formatNot = "MOVIE";
      vars.episodesGreater = 26;
      break;
    case "movie":
      vars.format = "MOVIE";
      break;
    default:
      break;
  }

  return vars;
}

async function fetchAniListPool(filters) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    // Elegimos una página entre 1 y 2 para mayor variedad sin perder calidad
    const page = 1;
    const response = await fetch(RULETA_ANILIST_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: RULETA_ANILIST_QUERY,
        variables: buildAniListVariables(filters, page),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`AniList HTTP ${response.status}`);
    }

    const payload = await response.json();
    if (payload.errors && payload.errors.length > 0) {
      throw new Error(payload.errors[0].message || "AniList GraphQL error");
    }

    const list = payload?.data?.Page?.media;
    if (!Array.isArray(list)) {
      throw new Error("Respuesta inválida de AniList");
    }

    return list.map(normalizeAniListMedia);
  } finally {
    clearTimeout(timeoutId);
  }
}

function getRuletaSupabase() {
  if (ruletaSupabase) return ruletaSupabase;
  if (window.supabase && typeof window.supabase.createClient === "function") {
    ruletaSupabase = window.supabase.createClient(
      RULETA_SUPABASE_URL,
      RULETA_SUPABASE_ANON_KEY,
    );
  }
  return ruletaSupabase;
}

function matchesSupabaseFilters(item, filters) {
  if (filters.status && filters.status !== "any") {
    if (item.status && item.status !== filters.status) return false;
  }

  switch (filters.duration) {
    case "short":
      if (item.format === "MOVIE") return false;
      if (item.episodes < 1 || item.episodes > 13) return false;
      break;
    case "medium":
      if (item.format === "MOVIE") return false;
      if (item.episodes < 14 || item.episodes > 26) return false;
      break;
    case "long":
      if (item.format === "MOVIE") return false;
      if (item.episodes < 27) return false;
      break;
    case "movie":
      if (item.format !== "MOVIE") return false;
      break;
    default:
      break;
  }

  return true;
}

async function fetchSupabaseFallbackPool(filters) {
  if (!supabaseCatalogCache) {
    const client = getRuletaSupabase();
    if (!client) {
      throw new Error("Cliente de respaldo no disponible");
    }

    const { data, error } = await client
      .from("anime_catalog")
      .select(
        "anilist_id, mal_id, title_english, title_romaji, episodes, duration, format, status, season_year, popularity, cover_image",
      )
      .order("popularity", { ascending: false })
      .limit(400);

    if (error || !Array.isArray(data)) {
      throw new Error("No se pudo consultar anime_catalog");
    }

    supabaseCatalogCache = data.map(normalizeSupabaseRow);
  }

  const filtered = supabaseCatalogCache.filter((item) =>
    matchesSupabaseFilters(item, filters),
  );
  return filtered.length > 0 ? filtered : supabaseCatalogCache;
}

async function getCandidatePool(filters) {
  const cached = readPoolCache(filters);
  if (cached && cached.items.length > 0) {
    return { items: cached.items, source: cached.source, fromCache: true };
  }

  try {
    const items = await fetchAniListPool(filters);
    if (items.length > 0) {
      writePoolCache(filters, items, "anilist");
      return { items, source: "anilist", fromCache: false };
    }
    return { items: [], source: "anilist", fromCache: false };
  } catch {
    const fallbackItems = await fetchSupabaseFallbackPool(filters);
    if (fallbackItems.length > 0) {
      writePoolCache(filters, fallbackItems, "supabase");
    }
    return { items: fallbackItems, source: "supabase", fromCache: false };
  }
}

function pickRandomAnime(pool) {
  if (!Array.isArray(pool) || pool.length === 0) return null;
  if (pool.length === 1) return pool[0];

  const candidates = lastAnimeKey
    ? pool.filter((item) => item.key !== lastAnimeKey)
    : pool;
  const source = candidates.length > 0 ? candidates : pool;
  const idx = Math.floor(Math.random() * source.length);
  return source[idx];
}

function loadMyList() {
  try {
    const raw = localStorage.getItem(RULETA_MYLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function isAnimeInMyList(anime) {
  if (!anime) return false;
  const list = loadMyList();
  return list.some((entry) => {
    if (
      anime.anilist_id != null &&
      entry.anilist_id != null &&
      String(entry.anilist_id) === String(anime.anilist_id)
    ) {
      return true;
    }
    return (
      String(entry.title || "").trim().toLowerCase() ===
      String(anime.title || "").trim().toLowerCase()
    );
  });
}

function addAnimeToMyList(anime) {
  if (!anime) return { added: false, alreadyExists: false };
  const list = loadMyList();

  const exists = list.some((entry) => {
    if (
      anime.anilist_id != null &&
      entry.anilist_id != null &&
      String(entry.anilist_id) === String(anime.anilist_id)
    ) {
      return true;
    }
    return (
      String(entry.title || "").trim().toLowerCase() ===
      String(anime.title || "").trim().toLowerCase()
    );
  });

  if (exists) {
    return { added: false, alreadyExists: true };
  }

  const newEntry = {
    anilist_id:
      anime.anilist_id ??
      `manual_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    title: String(anime.title || "Anime").slice(0, 140),
    cover_image: sanitizeImageUrl(anime.cover_image),
    episodes_total: Math.max(0, Math.floor(Number(anime.episodes) || 0)),
    episodes_watched: 0,
    duration: Math.max(
      1,
      Math.min(240, Math.floor(Number(anime.duration) || RULETA_DEFAULT_DURATION)),
    ),
    status: "pending",
    added_at: new Date().toISOString(),
  };

  list.unshift(newEntry);

  try {
    localStorage.setItem(RULETA_MYLIST_KEY, JSON.stringify(list));
    return { added: true, alreadyExists: false };
  } catch {
    return { added: false, alreadyExists: false, storageError: true };
  }
}

function buildCalculatorUrl(anime) {
  const params = new URLSearchParams();
  params.set("anime", String(anime.title || "").slice(0, 60));
  const eps = anime.episodes > 0 ? anime.episodes : anime.format === "MOVIE" ? 1 : 12;
  params.set("eps", String(eps));
  params.set("total", String(eps));
  if (anime.mal_id) {
    params.set("mal", String(anime.mal_id));
  }
  return `index.html?${params.toString()}`;
}

function showFeedback(message, isError = false) {
  const el = document.getElementById("ruletaFeedback");
  if (!el) return;
  el.textContent = message;
  el.classList.toggle("is-error", Boolean(isError));
  el.hidden = false;

  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => {
    el.hidden = true;
  }, 3600);
}

function updateAddListButtonState(anime) {
  const btn = document.getElementById("ruletaAddListBtn");
  if (!btn || !anime) return;

  const already = isAnimeInMyList(anime);
  btn.textContent = already ? "Ya está en Mi Lista" : "Agregar a Mi Lista";
  btn.classList.toggle("is-saved", already);
  btn.disabled = already;
}

function renderResult(anime, source) {
  currentAnime = anime;
  lastAnimeKey = anime.key;

  const section = document.getElementById("ruletaResultSection");
  const coverImg = document.getElementById("ruletaCoverImg");
  const coverFallback = document.getElementById("ruletaCoverFallback");
  const badgesEl = document.getElementById("ruletaMetaBadges");
  const titleEl = document.getElementById("ruletaResultTitle");
  const subtitleEl = document.getElementById("ruletaResultSubtitle");
  const formatEl = document.getElementById("ruletaStatFormat");
  const episodesEl = document.getElementById("ruletaStatEpisodes");
  const totalTimeEl = document.getElementById("ruletaStatTotalTime");
  const scoreEl = document.getElementById("ruletaStatScore");
  const yearEl = document.getElementById("ruletaStatYear");
  const genresEl = document.getElementById("ruletaGenresList");
  const synopsisEl = document.getElementById("ruletaSynopsis");
  const calcLink = document.getElementById("ruletaCalcLink");
  const sourceLabel = document.getElementById("ruletaSourceLabel");

  if (coverImg && coverFallback) {
    if (anime.cover_image) {
      coverImg.src = anime.cover_image;
      coverImg.alt = `Portada de ${anime.title}`;
      coverImg.hidden = false;
      coverFallback.hidden = true;
      coverImg.onerror = () => {
        coverImg.hidden = true;
        coverFallback.textContent = getInitials(anime.title);
        coverFallback.hidden = false;
      };
    } else {
      coverImg.hidden = true;
      coverFallback.textContent = getInitials(anime.title);
      coverFallback.hidden = false;
    }
  }

  if (badgesEl) {
    badgesEl.innerHTML = "";
    const statusText = formatStatusEs(anime.status);
    if (statusText) {
      const span = document.createElement("span");
      span.className = "ruleta-badge";
      span.textContent = statusText;
      badgesEl.appendChild(span);
    }
    const formatBadge = document.createElement("span");
    formatBadge.className = "ruleta-badge ruleta-badge-accent";
    formatBadge.textContent = formatFormatEs(anime.format);
    badgesEl.appendChild(formatBadge);
  }

  if (titleEl) titleEl.textContent = anime.title;

  if (subtitleEl) {
    if (anime.subtitle) {
      subtitleEl.textContent = anime.subtitle;
      subtitleEl.hidden = false;
    } else {
      subtitleEl.hidden = true;
    }
  }

  if (formatEl) formatEl.textContent = formatFormatEs(anime.format);
  if (episodesEl) {
    episodesEl.textContent =
      anime.episodes > 0 ? String(anime.episodes) : "En emisión";
  }
  if (totalTimeEl) {
    totalTimeEl.textContent = formatTotalDuration(
      anime.episodes,
      anime.duration,
      anime.format,
    );
  }
  if (scoreEl) {
    scoreEl.textContent = anime.score ? `${anime.score} / 100` : "N/D";
  }
  if (yearEl) {
    yearEl.textContent = anime.year ? String(anime.year) : "N/D";
  }

  if (genresEl) {
    genresEl.innerHTML = "";
    if (anime.genres && anime.genres.length > 0) {
      anime.genres.forEach((g) => {
        const chip = document.createElement("span");
        chip.className = "ruleta-genre-chip";
        chip.textContent = formatGenreEs(g);
        genresEl.appendChild(chip);
      });
      genresEl.hidden = false;
    } else {
      genresEl.hidden = true;
    }
  }

  if (synopsisEl) {
    synopsisEl.textContent = anime.synopsis;
  }

  if (calcLink) {
    calcLink.href = buildCalculatorUrl(anime);
  }

  if (sourceLabel) {
    sourceLabel.textContent =
      source === "supabase"
        ? "Fuente: Catálogo de respaldo (Supabase)"
        : "Fuente: AniList (caché 15 min)";
  }

  updateAddListButtonState(anime);

  if (section) {
    section.hidden = false;
    section.classList.remove("is-revealed");
    void section.offsetWidth;
    section.classList.add("is-revealed");
  }
}

function runSlotAnimation(pool, finalAnime) {
  return new Promise((resolve) => {
    const slotBox = document.getElementById("ruletaSlotBox");
    const slotTitle = document.getElementById("ruletaSlotTitle");
    if (!slotBox || !slotTitle) {
      resolve();
      return;
    }

    const prefersReduced =
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      resolve();
      return;
    }

    slotBox.hidden = false;
    const totalSteps = 10;
    let step = 0;

    function tick() {
      if (step >= totalSteps) {
        slotTitle.textContent = finalAnime.title;
        setTimeout(() => {
          slotBox.hidden = true;
          resolve();
        }, 160);
        return;
      }

      const sample = pool[Math.floor(Math.random() * pool.length)] || finalAnime;
      slotTitle.textContent = sample.title;
      step += 1;
      const delay = 55 + step * 12;
      setTimeout(tick, delay);
    }

    tick();
  });
}

function setSpinningState(spinning) {
  isSpinning = spinning;
  const spinBtn = document.getElementById("ruletaSpinBtn");
  const respinBtn = document.getElementById("ruletaRespinBtn");
  const label = document.getElementById("ruletaSpinBtnLabel");

  if (spinBtn) {
    spinBtn.disabled = spinning;
    spinBtn.classList.toggle("is-spinning", spinning);
  }
  if (respinBtn) {
    respinBtn.disabled = spinning;
  }
  if (label) {
    label.textContent = spinning ? "Girando…" : "Girar / Sorpréndeme";
  }
}

async function handleSpin() {
  if (isSpinning) return;

  const statusMsg = document.getElementById("ruletaStatusMsg");
  const filters = getFilters();

  setSpinningState(true);
  if (statusMsg) {
    statusMsg.textContent = "Consultando catálogo según tus filtros…";
  }

  try {
    const { items, source } = await getCandidatePool(filters);

    if (!items || items.length === 0) {
      if (statusMsg) {
        statusMsg.textContent =
          "No encontramos animes con esa combinación exacta. Prueba flexibilizar un filtro.";
      }
      showFeedback(
        "Sin resultados para esa combinación de filtros. Intenta cambiar género, duración o estado.",
        true,
      );
      return;
    }

    const chosen = pickRandomAnime(items);
    if (!chosen) return;

    await runSlotAnimation(items, chosen);
    renderResult(chosen, source);

    if (statusMsg) {
      statusMsg.textContent =
        source === "supabase"
          ? "AniList no respondió; mostramos una recomendación de nuestro catálogo de respaldo."
          : `Elegido al azar entre ${items.length} títulos que cumplen tus filtros.`;
    }
  } catch {
    if (statusMsg) {
      statusMsg.textContent =
        "No se pudo conectar en este momento. Intenta girar de nuevo en unos segundos.";
    }
    showFeedback(
      "Error al cargar recomendaciones. Verifica tu conexión e intenta de nuevo.",
      true,
    );
  } finally {
    setSpinningState(false);
  }
}

function initRuletaPage() {
  const spinBtn = document.getElementById("ruletaSpinBtn");
  const respinBtn = document.getElementById("ruletaRespinBtn");
  const addListBtn = document.getElementById("ruletaAddListBtn");

  if (spinBtn) {
    spinBtn.addEventListener("click", handleSpin);
  }
  if (respinBtn) {
    respinBtn.addEventListener("click", handleSpin);
  }
  if (addListBtn) {
    addListBtn.addEventListener("click", () => {
      if (!currentAnime) return;
      const result = addAnimeToMyList(currentAnime);
      if (result.added) {
        updateAddListButtonState(currentAnime);
        showFeedback(`"${currentAnime.title}" se agregó a Mi Lista (Pendiente).`);
      } else if (result.alreadyExists) {
        updateAddListButtonState(currentAnime);
        showFeedback(`"${currentAnime.title}" ya está en Mi Lista.`);
      } else if (result.storageError) {
        showFeedback(
          "No se pudo guardar en localStorage (espacio lleno o modo privado).",
          true,
        );
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", initRuletaPage);
