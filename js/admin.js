// ==========================================
// CALCULADORA ANIME - PANEL ADMIN & ANILIST API
// ==========================================

const SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";
const NEWS_TABLE = "anime_news";
const CATALOG_TABLE = "anime_catalog";
const FILLERS_TABLE = "anime_fillers";
const BRIDGES_TABLE = "manga_bridges";

const supabaseClient = window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
);

const loginView = document.getElementById("loginView");
const dashboardView = document.getElementById("dashboardView");
const loginError = document.getElementById("loginError");
const dashboardStatus = document.getElementById("dashboardStatus");

function setStatus(msg) {
  if (dashboardStatus) dashboardStatus.innerText = msg;
}

// ==========================================
// 1. AUTENTICACIÓN SEGURA (SUPABASE AUTH)
// ==========================================
async function checkSession() {
  const { data } = await supabaseClient.auth.getSession();
  if (data.session) {
    showDashboard(data.session.user);
  } else {
    loginView.style.display = "flex";
    dashboardView.style.display = "none";
  }
}

function showDashboard(user) {
  loginView.style.display = "none";
  dashboardView.style.display = "block";
  document.getElementById("adminUserBadge").innerText = user.email;
  loadAdminData();
}

document
  .getElementById("adminLoginForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    loginError.innerText = "Verificando credenciales...";

    const email = document.getElementById("adminEmail").value.trim();
    const password = document.getElementById("adminPassword").value;

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      loginError.innerText =
        "Acceso denegado: correo o contraseña incorrectos.";
      return;
    }

    loginError.innerText = "";
    showDashboard(data.user);
  });

document.getElementById("btnLogout").addEventListener("click", async () => {
  await supabaseClient.auth.signOut();
  location.reload();
});

// ==========================================
// 2. CARGA Y GESTIÓN DE DATOS EN SUPABASE
// ==========================================
async function loadAdminData() {
  const dateInput = document.getElementById("newNewsDate");
  if (dateInput && !dateInput.value) {
    dateInput.value = new Date().toISOString().split("T")[0];
  }
  await Promise.all([loadRankingAdmin(), loadReleasesAdmin(), loadNewsAdmin()]);
}

async function loadRankingAdmin() {
  const list = document.getElementById("adminRankingList");
  const { data, error } = await supabaseClient
    .from("weekly_ranking")
    .select("*")
    .order("votes", { ascending: false });

  if (error) {
    setStatus("Error cargando ranking: " + error.message);
    return;
  }

  list.innerHTML = "";
  data.forEach((item, index) => {
    const li = document.createElement("li");
    li.className = `admin-ranking-row ${index < 3 ? `admin-ranking-place-${index + 1}` : ""}`;
    li.innerHTML = `
      <span>
        <strong><span class="admin-ranking-position">${String(index + 1).padStart(2, "0")}</span>${escapeHtml(item.title)} <span class="admin-ranking-votes">${Number(item.votes) || 0} votos</span></strong>
        <small>${escapeHtml(item.subtitle || "Sin etiqueta")}</small>
      </span>
      <button type="button" class="btn-mini btn-danger" onclick="deleteRankingItem('${item.id}')">
        Eliminar
      </button>
    `;
    list.appendChild(li);
  });
}

async function loadReleasesAdmin() {
  const list = document.getElementById("adminReleasesList");
  const { data, error } = await supabaseClient
    .from("upcoming_releases")
    .select("*")
    .order("release_date", { ascending: true });

  if (error) {
    setStatus("Error cargando estrenos: " + error.message);
    return;
  }

  list.innerHTML = "";
  data.forEach((item) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <span>
        <strong>${escapeHtml(item.title)} — ${item.release_date}</strong>
        <small>${escapeHtml(item.subtitle)} (${escapeHtml(item.season_title || "")})</small>
      </span>
      <button type="button" class="btn-mini btn-danger" onclick="deleteReleaseItem('${item.id}')">
        Eliminar
      </button>
    `;
    list.appendChild(li);
  });
}

async function addAnimeToRanking(title, subtitle = "Temporada Actual") {
  setStatus(`Agregando "${title}" al Top Semanal...`);
  const { error } = await supabaseClient
    .from("weekly_ranking")
    .insert([{ title, subtitle, votes: 0, is_active: true }]);

  if (error) {
    setStatus("Error al agregar: " + error.message);
    return;
  }
  setStatus(`"${title}" agregado al Top Semanal.`);
  loadRankingAdmin();
}

async function addAnimeToReleases(
  title,
  subtitle,
  releaseDate,
  seasonTitle = "Próxima Temporada",
) {
  setStatus(`Agregando "${title}" a Próximos Estrenos...`);
  const { error } = await supabaseClient
    .from("upcoming_releases")
    .insert([
      { title, subtitle, release_date: releaseDate, season_title: seasonTitle },
    ]);

  if (error) {
    setStatus("Error al agregar estreno: " + error.message);
    return;
  }
  setStatus(`"${title}" agregado a Próximos Estrenos.`);
  loadReleasesAdmin();
}

async function deleteRankingItem(id) {
  const { error } = await supabaseClient
    .from("weekly_ranking")
    .delete()
    .eq("id", id);
  if (error) return setStatus("Error: " + error.message);
  setStatus("Anime eliminado del ranking.");
  loadRankingAdmin();
}

async function deleteReleaseItem(id) {
  const { error } = await supabaseClient
    .from("upcoming_releases")
    .delete()
    .eq("id", id);
  if (error) return setStatus("Error: " + error.message);
  setStatus("Estreno eliminado.");
  loadReleasesAdmin();
}

// ==========================================
// GESTIÓN DE NOTICIAS (SUPABASE: anime_news)
// ==========================================
async function loadNewsAdmin() {
  const list = document.getElementById("adminNewsList");
  if (!list) return;

  const { data, error } = await supabaseClient
    .from(NEWS_TABLE)
    .select("*")
    .order("pinned", { ascending: false })
    .order("published_at", { ascending: false });

  if (error) {
    setStatus("Error cargando noticias: " + error.message);
    return;
  }

  list.innerHTML = "";
  if (!data || !data.length) {
    list.innerHTML = `
      <li style="justify-content:center;color:#9a9ca4;font-size:0.86rem;">
        Aún no hay noticias publicadas.
      </li>
    `;
    return;
  }

  data.forEach((item) => {
    const li = document.createElement("li");
    li.className = "admin-news-row";
    const safeUrl =
      item.source_url && /^https?:\/\//i.test(item.source_url)
        ? escapeHtml(item.source_url)
        : "";
    const dateLabel = item.published_at
      ? String(item.published_at).slice(0, 10)
      : "";
    const sourceText = item.source_label
      ? escapeHtml(item.source_label)
      : "Ver fuente original";

    li.innerHTML = `
      <div class="admin-news-copy">
        <div class="admin-news-meta">
          <span class="admin-news-tag">${escapeHtml(item.category || "General")}</span>
          ${
            item.pinned
              ? `<span class="admin-news-tag" style="color:#ff784f;border-color:#6e2f1e;">Fijada</span>`
              : ""
          }
          <span class="admin-news-date">${escapeHtml(dateLabel)}</span>
        </div>
        <p style="margin-top:6px;color:#fff8f0;">${escapeHtml(item.body || "")}</p>
        ${
          safeUrl
            ? `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">${sourceText}</a>`
            : item.source_label
              ? `<span style="display:inline-block;margin-top:4px;color:#9a9ca4;font-size:0.78rem;">Fuente: ${sourceText}</span>`
              : ""
        }
      </div>
      <button type="button" class="btn-mini btn-danger" onclick="deleteNewsItem('${item.id}')">
        Eliminar
      </button>
    `;
    list.appendChild(li);
  });
}

async function addNewsItem(payload) {
  setStatus("Publicando noticia...");
  const { error } = await supabaseClient.from(NEWS_TABLE).insert([payload]);

  if (error) {
    setStatus("Error al publicar noticia: " + error.message);
    return false;
  }

  setStatus("Noticia publicada.");
  loadNewsAdmin();
  return true;
}

async function deleteNewsItem(id) {
  if (!confirm("¿Seguro que quieres eliminar esta noticia?")) return;
  const { error } = await supabaseClient.from(NEWS_TABLE).delete().eq("id", id);

  if (error) return setStatus("Error al eliminar noticia: " + error.message);
  setStatus("Noticia eliminada.");
  loadNewsAdmin();
}

const addNewsForm = document.getElementById("addNewsForm");
if (addNewsForm) {
  addNewsForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const category = document.getElementById("newNewsCategory").value;
    const body = document.getElementById("newNewsBody").value.trim();
    const source_label = document
      .getElementById("newNewsSourceLabel")
      .value.trim();
    const source_url = document.getElementById("newNewsSourceUrl").value.trim();
    const pinned = Boolean(document.getElementById("newNewsPinned")?.checked);
    const dateVal = document.getElementById("newNewsDate").value;

    if (!body || !dateVal) return;

    const published_at = new Date(`${dateVal}T12:00:00Z`).toISOString();

    const ok = await addNewsItem({
      category,
      body,
      source_label: source_label || null,
      source_url: source_url || null,
      pinned,
      published_at,
    });

    if (ok) {
      e.target.reset();
      document.getElementById("newNewsDate").value = new Date()
        .toISOString()
        .split("T")[0];
    }
  });
}

document
  .getElementById("addRankingForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("newRankTitle").value.trim();
    const sub = document.getElementById("newRankSub").value.trim();
    if (!title) return;
    await addAnimeToRanking(title, sub);
    e.target.reset();
  });

document
  .getElementById("addReleaseForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("newRelTitle").value.trim();
    const sub = document.getElementById("newRelSub").value.trim();
    const date = document.getElementById("newRelDate").value;
    const season =
      document.getElementById("newRelSeason").value.trim() ||
      "Próxima Temporada";
    if (!title || !date) return;
    await addAnimeToReleases(title, sub, date, season);
    e.target.reset();
  });

document.getElementById("btnResetVotes").addEventListener("click", async () => {
  if (
    !confirm(
      "¿Seguro que quieres reiniciar todos los votos del Top Semanal a 0?",
    )
  )
    return;
  const { error } = await supabaseClient
    .from("weekly_ranking")
    .update({ votes: 0 })
    .neq("id", "00000000-0000-0000-0000-000000000000");

  if (error) return setStatus("Error al reiniciar votos: " + error.message);
  setStatus("Todos los votos fueron reiniciados a 0.");
  loadRankingAdmin();
});

// ==========================================
// 3. CONSULTA DIRECTA A ANILIST GRAPHQL API
// ==========================================
async function queryAniList(mode = "SEARCH", searchTerm = "") {
  const resultsDiv = document.getElementById("anilistResults");
  resultsDiv.innerHTML =
    "<p style='color:#FFCF99;font-size:0.86rem;'>Consultando AniList...</p>";

  const query = `
    query ($search: String, $status: MediaStatus, $sort: [MediaSort]) {
      Page(page: 1, perPage: 8) {
        media(type: ANIME, search: $search, status: $status, sort: $sort, isAdult: false) {
          id
          title { romaji english }
          episodes
          status
          coverImage { medium }
          startDate { year month day }
        }
      }
    }
  `;

  const variables = {};
  if (mode === "SEARCH" && searchTerm) {
    variables.search = searchTerm;
    variables.sort = ["POPULARITY_DESC"];
  } else if (mode === "AIRING") {
    variables.status = "RELEASING";
    variables.sort = ["TRENDING_DESC"];
  } else if (mode === "UPCOMING") {
    variables.status = "NOT_YET_RELEASED";
    variables.sort = ["POPULARITY_DESC"];
  }

  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ query, variables }),
    });
    const json = await res.json();
    const mediaList = json?.data?.Page?.media || [];

    if (!mediaList.length) {
      resultsDiv.innerHTML =
        "<p style='color:#C7BFB5;font-size:0.86rem;'>No se encontraron resultados.</p>";
      return;
    }

    resultsDiv.innerHTML = "";
    mediaList.forEach((anime) => {
      const displayTitle = anime.title.english || anime.title.romaji;
      const y = anime.startDate?.year || 2026;
      const m = String(anime.startDate?.month || 10).padStart(2, "0");
      const d = String(anime.startDate?.day || 1).padStart(2, "0");
      const isoDate = `${y}-${m}-${d}`;
      const epInfo = anime.episodes
        ? `${anime.episodes} eps`
        : "En emisión / Próximo";

      const row = document.createElement("div");
      row.className = "anilist-item";
      row.innerHTML = `
        <div class="anilist-item-info">
          <img src="${anime.coverImage.medium}" alt="${escapeHtml(displayTitle)}" />
          <div>
            <strong>${escapeHtml(displayTitle)}</strong>
            <small>${epInfo} · Estreno: ${isoDate}</small>
          </div>
        </div>
        <div class="anilist-actions">
          <button type="button" class="btn-mini">+ Top</button>
          <button type="button" class="btn-mini">+ Estreno</button>
        </div>
      `;

      const [btnTop, btnRel] = row.querySelectorAll("button");
      btnTop.addEventListener("click", () =>
        addAnimeToRanking(displayTitle, "Temporada Actual"),
      );
      btnRel.addEventListener("click", () =>
        addAnimeToReleases(displayTitle, epInfo, isoDate, "Próxima Temporada"),
      );

      resultsDiv.appendChild(row);
    });
  } catch (err) {
    resultsDiv.innerHTML =
      "<p style='color:#FFD6D6;font-size:0.86rem;'>Error conectando con AniList API.</p>";
  }
}

document.getElementById("btnSearchAniList").addEventListener("click", () => {
  const term = document.getElementById("anilistSearchInput").value.trim();
  if (term) queryAniList("SEARCH", term);
});

document
  .getElementById("btnLoadAiring")
  .addEventListener("click", () => queryAniList("AIRING"));
document
  .getElementById("btnLoadUpcoming")
  .addEventListener("click", () => queryAniList("UPCOMING"));

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// ==========================================
// 4. ADMINISTRADOR DE GUÍAS DE RELLENO
// ==========================================
const fillerSearchCache = new Map();
let lastFillerSearchTerm = "";
let selectedFillerContext = null;

function setFillerStatus(msg, isError = false) {
  const el = document.getElementById("fillerAdminStatus");
  if (!el) return;
  el.innerText = msg;
  el.style.color = isError ? "#ff9a9a" : "#ffcf99";
}

function setFillerValidation(msg, type = "") {
  const el = document.getElementById("fillerValidationMsg");
  if (!el) return;
  el.innerText = msg;
  el.className = `filler-validation-msg${type ? ` is-${type}` : ""}`;
}

function formatAniListDate(d) {
  if (!d || !d.year) return null;
  const y = String(d.year).padStart(4, "0");
  const m = String(d.month || 1).padStart(2, "0");
  const day = String(d.day || 1).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function compactEpisodeRanges(nums) {
  if (!nums.length) return [];
  const sorted = [...new Set(nums)].sort((a, b) => a - b);
  const ranges = [];
  let start = sorted[0];
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const n = sorted[i];
    if (n === prev + 1) {
      prev = n;
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = prev = n;
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
  return ranges;
}

function parseAndValidateFillerRanges(rawText, totalEpisodes) {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) {
    return { ok: true, ranges: [], count: 0 };
  }

  const tokens = trimmed
    .split(/[,\n;]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const episodesSet = new Set();

  for (const token of tokens) {
    const match = token.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
    if (!match) {
      return {
        ok: false,
        error: `Formato inválido en "${token}". Usa números o rangos como "9-11, 27-29".`,
      };
    }

    const start = Number(match[1]);
    const end = match[2] != null ? Number(match[2]) : start;

    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 1) {
      return {
        ok: false,
        error: `El rango "${token}" debe contener episodios positivos (>= 1).`,
      };
    }

    if (end < start) {
      return {
        ok: false,
        error: `El rango "${token}" está invertido (${start} es mayor que ${end}).`,
      };
    }

    if (totalEpisodes > 0 && end > totalEpisodes) {
      return {
        ok: false,
        error: `El episodio ${end} en "${token}" supera el total de episodios (${totalEpisodes}).`,
      };
    }

    if (end - start > 5000) {
      return {
        ok: false,
        error: `El rango "${token}" es demasiado grande.`,
      };
    }

    for (let ep = start; ep <= end; ep++) {
      episodesSet.add(ep);
    }
  }

  const uniqueEps = [...episodesSet];
  return {
    ok: true,
    ranges: compactEpisodeRanges(uniqueEps),
    count: uniqueEps.length,
  };
}

function formatSupabaseError(tableName, error) {
  const msg = String(error?.message || "");
  const code = String(error?.code || "");
  const isRls =
    code === "42501" ||
    /row-level security|permission denied|violates row-level security/i.test(
      msg,
    );

  if (isRls) {
    return `Permiso denegado por RLS en "${tableName}". Verifica que existan políticas INSERT/UPDATE para usuarios autenticados en Supabase (${msg}).`;
  }
  return `Error en "${tableName}": ${msg || "operación rechazada"}`;
}

function getFillerStateMeta(inCatalog, hasGuide) {
  if (hasGuide) {
    return { label: "Guía existente", cls: "is-existing", btn: "Editar guía" };
  }
  if (inCatalog) {
    return {
      label: "Registrado sin guía",
      cls: "is-catalog",
      btn: "Crear guía",
    };
  }
  return { label: "Sin registrar", cls: "is-new", btn: "Registrar y crear" };
}

function recalculateFillerFromRanges(updateFillerFromRanges = true) {
  const totalInput = document.getElementById("fillerTotalEpisodes");
  const rangesInput = document.getElementById("fillerRangesInput");
  const fillerInput = document.getElementById("fillerEpisodesCount");
  const recapInput = document.getElementById("fillerRecapEpisodes");
  const canonInput = document.getElementById("fillerCanonEpisodes");
  const percentInput = document.getElementById("fillerPercentValue");

  const total = Number(totalInput.value) || 0;
  const recap = Math.max(0, Number(recapInput.value) || 0);
  const parsed = parseAndValidateFillerRanges(rangesInput.value, total);

  if (!parsed.ok) {
    setFillerValidation(parsed.error, "error");
    return { ok: false, error: parsed.error };
  }

  let filler = updateFillerFromRanges
    ? parsed.count
    : Math.max(0, Number(fillerInput.value) || 0);

  if (updateFillerFromRanges) {
    fillerInput.value = String(filler);
  }

  const canon =
    updateFillerFromRanges || document.activeElement !== canonInput
      ? Math.max(0, total - filler - recap)
      : Math.max(0, Number(canonInput.value) || 0);

  if (updateFillerFromRanges || document.activeElement !== canonInput) {
    canonInput.value = String(canon);
  }

  const percent =
    total > 0 ? Math.round((filler / total) * 10000) / 100 : 0;
  percentInput.value = String(Math.min(100, Math.max(0, percent)));

  if (total <= 0) {
    setFillerValidation(
      "Ingresa el total de episodios (debe ser mayor a 0).",
      "error",
    );
    return { ok: false, error: "Total de episodios inválido." };
  }

  if (filler + recap > total) {
    const err = `Relleno (${filler}) + recopilatorios (${recap}) supera el total de episodios (${total}).`;
    setFillerValidation(err, "error");
    return { ok: false, error: err };
  }

  if (canon + filler + recap > total) {
    const err = `Canon (${canon}) + relleno (${filler}) + recopilatorios (${recap}) supera el total (${total}).`;
    setFillerValidation(err, "error");
    return { ok: false, error: err };
  }

  const summary =
    parsed.ranges.length > 0
      ? `Rangos válidos (${parsed.ranges.length} bloques · ${parsed.count} eps de relleno).`
      : "Sin rangos de relleno (100% canon o conteo manual).";
  setFillerValidation(summary, "ok");

  return {
    ok: true,
    ranges: parsed.ranges,
    total,
    filler,
    recap,
    canon,
    percent: Math.min(100, Math.max(0, percent)),
  };
}

function renderFillerSearchResults() {
  const container = document.getElementById("fillerAniListResults");
  if (!container) return;

  const items = [...fillerSearchCache.values()];
  if (!items.length) {
    container.innerHTML =
      "<p style='color:#C7BFB5;font-size:0.86rem;'>No se encontraron resultados en AniList.</p>";
    return;
  }

  container.innerHTML = "";
  items.forEach(({ media, catalogRow, fillerRow }) => {
    const displayTitle =
      media.title?.english || media.title?.romaji || `Anime #${media.id}`;
    const year = media.seasonYear || media.startDate?.year || "Año N/D";
    const epsText = media.episodes ? `${media.episodes} eps` : "Eps N/D";
    const state = getFillerStateMeta(Boolean(catalogRow), Boolean(fillerRow));
    const coverUrl =
      media.coverImage?.medium || media.coverImage?.large || "";

    const row = document.createElement("div");
    row.className = "anilist-item";
    row.innerHTML = `
      <div class="anilist-item-info">
        ${
          coverUrl
            ? `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(displayTitle)}" />`
            : ""
        }
        <div>
          <strong>${escapeHtml(displayTitle)}</strong>
          <small>ID ${media.id} · ${escapeHtml(String(year))} · ${escapeHtml(epsText)}</small>
        </div>
      </div>
      <div class="anilist-actions" style="align-items:center;">
        <span class="filler-status-badge ${state.cls}">${state.label}</span>
        <button type="button" class="btn-mini">${state.btn}</button>
      </div>
    `;

    row
      .querySelector("button")
      .addEventListener("click", () => selectAnimeForFillerEditor(media.id));

    container.appendChild(row);
  });
}

async function fetchAniListCatalogSearch(searchTerm) {
  const query = `
    query ($search: String) {
      Page(page: 1, perPage: 10) {
        media(type: ANIME, search: $search, sort: POPULARITY_DESC, isAdult: false) {
          id
          idMal
          title { romaji english }
          format
          status
          episodes
          duration
          season
          seasonYear
          averageScore
          popularity
          genres
          coverImage { large medium }
          startDate { year month day }
        }
      }
    }
  `;

  const res = await fetch("https://graphql.anilist.co", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ query, variables: { search: searchTerm } }),
  });

  if (!res.ok) {
    throw new Error(`AniList respondió con estado ${res.status}`);
  }

  const json = await res.json();
  return json?.data?.Page?.media || [];
}

function buildCatalogPayload(media, catalogRow, overrides = {}) {
  return {
    anilist_id: overrides.anilistId ?? media.id,
    mal_id: overrides.malId ?? catalogRow?.mal_id ?? media.idMal ?? null,
    title_romaji:
      overrides.titleRomaji ??
      catalogRow?.title_romaji ??
      media.title?.romaji ??
      "",
    title_english:
      overrides.titleEnglish !== undefined
        ? overrides.titleEnglish
        : (catalogRow?.title_english ?? media.title?.english ?? null),
    format: catalogRow?.format ?? media.format ?? null,
    status: catalogRow?.status ?? media.status ?? null,
    episodes:
      overrides.episodes !== undefined
        ? overrides.episodes
        : (catalogRow?.episodes ?? media.episodes ?? null),
    duration: catalogRow?.duration ?? media.duration ?? null,
    season: catalogRow?.season ?? media.season ?? null,
    season_year:
      overrides.seasonYear !== undefined
        ? overrides.seasonYear
        : (catalogRow?.season_year ??
          media.seasonYear ??
          media.startDate?.year ??
          null),
    average_score: catalogRow?.average_score ?? media.averageScore ?? null,
    popularity: catalogRow?.popularity ?? media.popularity ?? null,
    genres: catalogRow?.genres ?? media.genres ?? [],
    cover_image:
      overrides.coverImage !== undefined
        ? overrides.coverImage
        : (catalogRow?.cover_image ??
          media.coverImage?.large ??
          media.coverImage?.medium ??
          null),
    start_date:
      catalogRow?.start_date ?? formatAniListDate(media.startDate) ?? null,
  };
}

async function upsertAnimeCatalog(catalogPayload) {
  return supabaseClient
    .from(CATALOG_TABLE)
    .upsert(catalogPayload, { onConflict: "anilist_id" });
}

async function searchAniListForFillers(searchTerm) {
  const container = document.getElementById("fillerAniListResults");
  if (!container) return;

  lastFillerSearchTerm = searchTerm;
  setFillerStatus(
    `Buscando "${searchTerm}" en AniList y verificando estado en Supabase...`,
  );
  container.innerHTML =
    "<p style='color:#FFCF99;font-size:0.86rem;'>Consultando AniList...</p>";

  try {
    const mediaList = await fetchAniListCatalogSearch(searchTerm);

    fillerSearchCache.clear();
    if (!mediaList.length) {
      setFillerStatus("Sin resultados en AniList.");
      renderFillerSearchResults();
      return;
    }

    const ids = mediaList.map((m) => m.id);
    const [catRes, fillRes] = await Promise.all([
      supabaseClient.from(CATALOG_TABLE).select("*").in("anilist_id", ids),
      supabaseClient.from(FILLERS_TABLE).select("*").in("anilist_id", ids),
    ]);

    if (catRes.error) {
      setFillerStatus(formatSupabaseError(CATALOG_TABLE, catRes.error), true);
    } else if (fillRes.error) {
      setFillerStatus(formatSupabaseError(FILLERS_TABLE, fillRes.error), true);
    } else {
      setFillerStatus(
        `${mediaList.length} resultados encontrados. Selecciona un anime para administrar su guía.`,
      );
    }

    const catalogMap = new Map(
      (catRes.data || []).map((row) => [row.anilist_id, row]),
    );
    const fillerMap = new Map(
      (fillRes.data || []).map((row) => [row.anilist_id, row]),
    );

    mediaList.forEach((media) => {
      fillerSearchCache.set(media.id, {
        media,
        catalogRow: catalogMap.get(media.id) || null,
        fillerRow: fillerMap.get(media.id) || null,
      });
    });

    renderFillerSearchResults();
  } catch (err) {
    container.innerHTML =
      "<p style='color:#FFD6D6;font-size:0.86rem;'>Error consultando AniList API.</p>";
    setFillerStatus("Error al consultar AniList: " + err.message, true);
  }
}

function selectAnimeForFillerEditor(anilistId) {
  const entry = fillerSearchCache.get(anilistId);
  if (!entry) return;

  selectedFillerContext = entry;
  const { media, catalogRow, fillerRow } = entry;
  const form = document.getElementById("fillerAdminForm");
  const state = getFillerStateMeta(Boolean(catalogRow), Boolean(fillerRow));

  const titleEnglish =
    catalogRow?.title_english ?? media.title?.english ?? "";
  const titleRomaji =
    catalogRow?.title_romaji ?? media.title?.romaji ?? "";
  const displayTitle = titleEnglish || titleRomaji || `Anime #${media.id}`;
  const coverImage =
    catalogRow?.cover_image ||
    media.coverImage?.large ||
    media.coverImage?.medium ||
    "";
  const seasonYear =
    catalogRow?.season_year ?? media.seasonYear ?? media.startDate?.year ?? "";
  const resolvedTotal =
    fillerRow?.total_episodes ?? catalogRow?.episodes ?? media.episodes ?? "";

  document.getElementById("fillerPreviewCover").src = coverImage;
  document.getElementById("fillerEditorHeading").innerText = displayTitle;
  const badge = document.getElementById("fillerEditorStateBadge");
  badge.innerText = state.label;
  badge.className = `filler-status-badge ${state.cls}`;
  document.getElementById("fillerEditorMetaSummary").innerText =
    `AniList #${media.id}${media.status ? ` · ${media.status}` : ""}`;

  document.getElementById("fillerAnilistId").value = media.id;
  document.getElementById("fillerMalId").value =
    fillerRow?.mal_id ?? catalogRow?.mal_id ?? media.idMal ?? "";
  document.getElementById("fillerTitleEnglish").value = titleEnglish;
  document.getElementById("fillerTitleRomaji").value = titleRomaji;
  document.getElementById("fillerCoverImage").value = coverImage;
  document.getElementById("fillerSeasonYear").value = seasonYear;
  document.getElementById("fillerTotalEpisodes").value = resolvedTotal;

  const epsHint = document.getElementById("fillerEpisodesHint");
  if (media.episodes == null) {
    epsHint.innerText =
      "AniList devolvió episodios como null (en emisión o sin confirmar). Ingresa o ajusta el total manualmente.";
    epsHint.className = "filler-field-hint is-warning";
  } else {
    epsHint.innerText = `AniList reporta ${media.episodes} episodios (editable).`;
    epsHint.className = "filler-field-hint";
  }

  const existingRanges = Array.isArray(fillerRow?.filler_ranges)
    ? fillerRow.filler_ranges.join(", ")
    : typeof fillerRow?.filler_ranges === "string"
      ? fillerRow.filler_ranges
      : "";

  document.getElementById("fillerRangesInput").value = existingRanges;
  document.getElementById("fillerRecapEpisodes").value = String(
    fillerRow?.recap_episodes ?? 0,
  );

  if (fillerRow) {
    document.getElementById("fillerEpisodesCount").value = String(
      fillerRow.filler_episodes ?? 0,
    );
    document.getElementById("fillerCanonEpisodes").value = String(
      fillerRow.canon_episodes ?? 0,
    );
    document.getElementById("fillerPercentValue").value = String(
      fillerRow.filler_percent ?? 0,
    );
    recalculateFillerFromRanges(false);
  } else {
    recalculateFillerFromRanges(true);
  }

  form.style.display = "flex";
  form.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function saveFillerGuide(e) {
  e.preventDefault();
  if (!selectedFillerContext) return;

  const validation = recalculateFillerFromRanges(false);
  if (!validation.ok) {
    setFillerStatus("Corrige los errores de validación antes de guardar.", true);
    return;
  }

  const saveBtn = document.getElementById("btnSaveFillerGuide");
  const originalLabel = saveBtn.innerText;
  saveBtn.disabled = true;
  saveBtn.innerText = "Guardando...";

  const { media, catalogRow } = selectedFillerContext;
  const anilistId = Number(document.getElementById("fillerAnilistId").value);
  const malIdRaw = document.getElementById("fillerMalId").value;
  const malId = malIdRaw ? Number(malIdRaw) : null;
  const titleEnglish =
    document.getElementById("fillerTitleEnglish").value.trim() || null;
  const titleRomaji =
    document.getElementById("fillerTitleRomaji").value.trim();
  const coverImage =
    document.getElementById("fillerCoverImage").value.trim() || null;
  const seasonYearRaw = document.getElementById("fillerSeasonYear").value;
  const seasonYear = seasonYearRaw ? Number(seasonYearRaw) : null;

  const catalogPayload = buildCatalogPayload(media, catalogRow, {
    anilistId,
    malId,
    titleRomaji,
    titleEnglish,
    episodes: validation.total,
    seasonYear,
    coverImage,
  });

  const fillerPayload = {
    anilist_id: anilistId,
    mal_id: malId,
    total_episodes: validation.total,
    canon_episodes: validation.canon,
    filler_episodes: validation.filler,
    recap_episodes: validation.recap,
    filler_percent: validation.percent,
    filler_ranges: validation.ranges,
  };

  try {
    setFillerStatus("Guardando metadatos en anime_catalog...");
    const catRes = await upsertAnimeCatalog(catalogPayload);

    if (catRes.error) {
      const errMsg = formatSupabaseError(CATALOG_TABLE, catRes.error);
      setFillerStatus(errMsg, true);
      setStatus(errMsg);
      return;
    }

    setFillerStatus("Guardando guía en anime_fillers...");
    const fillRes = await supabaseClient
      .from(FILLERS_TABLE)
      .upsert(fillerPayload, { onConflict: "anilist_id" });

    if (fillRes.error) {
      const errMsg = formatSupabaseError(FILLERS_TABLE, fillRes.error);
      setFillerStatus(errMsg, true);
      setStatus(errMsg);
      return;
    }

    // Actualiza el estado local en caché para reflejar "Guía existente"
    selectedFillerContext.catalogRow = {
      ...(catalogRow || {}),
      ...catalogPayload,
    };
    selectedFillerContext.fillerRow = fillerPayload;
    fillerSearchCache.set(anilistId, selectedFillerContext);
    renderFillerSearchResults();

    const badge = document.getElementById("fillerEditorStateBadge");
    badge.innerText = "Guía existente";
    badge.className = "filler-status-badge is-existing";

    const okMsg = `Guía guardada correctamente para "${titleEnglish || titleRomaji}" (ID ${anilistId}). Ya está disponible en relleno.html.`;
    setFillerStatus(okMsg, false);
    setStatus(okMsg);
  } finally {
    saveBtn.disabled = false;
    saveBtn.innerText = originalLabel;
  }
}

const btnSearchFillerAniList = document.getElementById(
  "btnSearchFillerAniList",
);
const fillerSearchInput = document.getElementById("fillerSearchInput");

if (btnSearchFillerAniList && fillerSearchInput) {
  btnSearchFillerAniList.addEventListener("click", () => {
    const term = fillerSearchInput.value.trim();
    if (term) searchAniListForFillers(term);
  });

  fillerSearchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const term = fillerSearchInput.value.trim();
      if (term) searchAniListForFillers(term);
    }
  });
}

const fillerAdminForm = document.getElementById("fillerAdminForm");
if (fillerAdminForm) {
  fillerAdminForm.addEventListener("submit", saveFillerGuide);

  document
    .getElementById("fillerRangesInput")
    .addEventListener("input", () => recalculateFillerFromRanges(true));
  document
    .getElementById("fillerTotalEpisodes")
    .addEventListener("input", () => recalculateFillerFromRanges(true));
  document
    .getElementById("fillerRecapEpisodes")
    .addEventListener("input", () => recalculateFillerFromRanges(true));
  document
    .getElementById("fillerEpisodesCount")
    .addEventListener("input", () => recalculateFillerFromRanges(false));
  document
    .getElementById("fillerCanonEpisodes")
    .addEventListener("input", () => recalculateFillerFromRanges(false));

  document
    .getElementById("btnCancelFillerEdit")
    .addEventListener("click", () => {
      fillerAdminForm.style.display = "none";
      selectedFillerContext = null;
      setFillerValidation("");
    });
}

// ==========================================
// 5. ADMINISTRADOR DE CONTINUAR MANGA (manga_bridges)
// ==========================================
const bridgeSearchCache = new Map();
let selectedBridgeContext = null;

function setBridgeStatus(msg, isError = false) {
  const el = document.getElementById("bridgeAdminStatus");
  if (!el) return;
  el.innerText = msg;
  el.style.color = isError ? "#ff9a9a" : "#ffcf99";
}

function setBridgeValidation(msg, type = "") {
  const el = document.getElementById("bridgeValidationMsg");
  if (!el) return;
  el.innerText = msg;
  el.className = `filler-validation-msg${type ? ` is-${type}` : ""}`;
}

function getBridgeStateMeta(inCatalog, hasBridge) {
  if (hasBridge) {
    return {
      label: "Equivalencia existente",
      cls: "is-existing",
      btn: "Editar equivalencia",
    };
  }
  if (inCatalog) {
    return {
      label: "Registrado sin equivalencia",
      cls: "is-catalog",
      btn: "Crear equivalencia",
    };
  }
  return { label: "Sin registrar", cls: "is-new", btn: "Registrar y crear" };
}

const LIGHT_NOVEL_NOTE_PREFIX_RE = /^\s*\[LN\]\s*/i;

function isLightNovelBridgeRow(row) {
  if (!row) return false;
  if (String(row.source_type || "").toLowerCase() === "light_novel") {
    return true;
  }
  return LIGHT_NOVEL_NOTE_PREFIX_RE.test(String(row.notes || ""));
}

function stripLightNovelPrefix(notes) {
  return String(notes || "").replace(LIGHT_NOVEL_NOTE_PREFIX_RE, "").trim();
}

function encodeBridgeNotes(rawNotes, isLightNovel) {
  const clean = stripLightNovelPrefix(rawNotes);
  if (isLightNovel) {
    return clean ? `[LN] ${clean}` : "[LN]";
  }
  return clean || null;
}

function syncBridgeSourceTypeUI() {
  const isLN = Boolean(
    document.getElementById("bridgeIsLightNovel")?.checked,
  );
  const isComplete = Boolean(
    document.getElementById("bridgeIsComplete")?.checked,
  );

  const labelComplete = document.getElementById("labelBridgeIsComplete");
  const labelChapter = document.getElementById("labelBridgeMangaChapter");
  const labelVolume = document.getElementById("labelBridgeMangaVolume");
  const labelTotal = document.getElementById("labelBridgeMangaTotalChapters");

  const chapterInput = document.getElementById("bridgeMangaChapter");
  const volumeInput = document.getElementById("bridgeMangaVolume");
  const totalInput = document.getElementById("bridgeMangaTotalChapters");

  if (labelComplete) {
    labelComplete.innerText = isLN
      ? "Adaptación completa (Anime terminado — ya adaptó toda la novela ligera)"
      : "Adaptación completa (Anime terminado — ya adaptó todo el manga)";
  }
  if (labelChapter) {
    labelChapter.innerText = isLN ? "Capítulo novela ligera" : "Capítulo manga";
  }
  if (labelVolume) {
    labelVolume.innerText = isLN ? "Volumen aprox." : "Tomo aprox.";
  }
  if (labelTotal) {
    labelTotal.innerText = isLN
      ? "Total caps novela ligera"
      : "Total caps manga";
  }

  if (chapterInput) {
    chapterInput.placeholder = isComplete
      ? "Opcional (0 = completo)"
      : isLN
        ? "Ej. 1"
        : "Ej. 137";
  }
  if (volumeInput) {
    volumeInput.placeholder = isLN ? "Ej. 5" : "Ej. 16";
  }
  if (totalInput) {
    totalInput.placeholder = isLN ? "Ej. 18" : "Ej. 271";
  }
}

function isCompleteBridgeRow(row) {
  if (!row) return false;
  const label = String(row.season_label || "").toLowerCase();
  const hasCompleteLabel =
    label.includes("adaptado") || label.includes("completo");
  const noChapter =
    row.manga_chapter === null ||
    row.manga_chapter === undefined ||
    row.manga_chapter === "" ||
    Number(row.manga_chapter) <= 0;
  return hasCompleteLabel || noChapter;
}

function syncBridgeCompleteUI() {
  const isComplete = Boolean(
    document.getElementById("bridgeIsComplete")?.checked,
  );
  const chapterInput = document.getElementById("bridgeMangaChapter");
  const seasonInput = document.getElementById("bridgeSeasonLabel");

  if (chapterInput) {
    const isLN = Boolean(
      document.getElementById("bridgeIsLightNovel")?.checked,
    );
    chapterInput.required = !isComplete;
    chapterInput.placeholder = isComplete
      ? "Opcional (0 = completo)"
      : isLN
        ? "Ej. 1"
        : "Ej. 137";
  }

  if (seasonInput) {
    const current = seasonInput.value.trim();
    if (isComplete && !current) {
      seasonInput.value = "Adaptado por completo";
    } else if (!isComplete && current === "Adaptado por completo") {
      seasonInput.value = "";
    }
  }
}

function validateAndPreviewBridge() {
  const isComplete = Boolean(
    document.getElementById("bridgeIsComplete")?.checked,
  );
  const lastEpRaw = document.getElementById("bridgeLastEpisode").value.trim();
  const chapterRaw = document.getElementById("bridgeMangaChapter").value.trim();
  const volumeRaw = document.getElementById("bridgeMangaVolume").value.trim();
  const totalRaw = document
    .getElementById("bridgeMangaTotalChapters")
    .value.trim();

  const lastEpisode = Number(lastEpRaw);
  const mangaChapter = chapterRaw !== "" ? Number(chapterRaw) : isComplete ? 0 : NaN;
  const mangaVolume = volumeRaw ? Number(volumeRaw) : null;
  const mangaTotalChapters = totalRaw ? Number(totalRaw) : null;

  if (!lastEpRaw || !Number.isInteger(lastEpisode) || lastEpisode < 1) {
    const err =
      "El total de episodios animados debe ser un número entero mayor o igual a 1.";
    setBridgeValidation(err, "error");
    return { ok: false, error: err };
  }

  if (!isComplete && (!chapterRaw || !Number.isFinite(mangaChapter) || mangaChapter <= 0)) {
    const err =
      "El capítulo del manga debe ser un número mayor a 0 (o marca 'Adaptación completa').";
    setBridgeValidation(err, "error");
    return { ok: false, error: err };
  }

  if (isComplete && (!Number.isFinite(mangaChapter) || mangaChapter < 0)) {
    const err = "El capítulo del manga debe ser 0 o un número positivo.";
    setBridgeValidation(err, "error");
    return { ok: false, error: err };
  }

  if (
    mangaVolume !== null &&
    (!Number.isInteger(mangaVolume) || mangaVolume < 1)
  ) {
    const err = "El tomo aproximado debe ser un número entero mayor o igual a 1.";
    setBridgeValidation(err, "error");
    return { ok: false, error: err };
  }

  if (
    mangaTotalChapters !== null &&
    (!Number.isInteger(mangaTotalChapters) || mangaTotalChapters < 1)
  ) {
    const err =
      "El total de capítulos del manga debe ser un número entero mayor o igual a 1.";
    setBridgeValidation(err, "error");
    return { ok: false, error: err };
  }

  if (isComplete) {
    setBridgeValidation(
      "Marcado como adaptación completa (se mostrará el badge 'Completamente adaptado').",
      "ok",
    );
  } else if (mangaTotalChapters !== null) {
    const prior = Math.max(0, Math.floor(mangaChapter) - 1);
    const adapted = Math.min(mangaTotalChapters, prior);
    const remaining = Math.max(0, mangaTotalChapters - adapted);
    const pct = Math.max(
      0,
      Math.min(100, Math.round((adapted / mangaTotalChapters) * 100)),
    );
    setBridgeValidation(
      `Vista previa: ${pct}% adaptado (${adapted}/${mangaTotalChapters} caps · ${remaining} restantes).`,
      "ok",
    );
  } else {
    setBridgeValidation(
      "Datos válidos. Agrega el total de capítulos del manga si quieres mostrar barra de progreso.",
      "ok",
    );
  }

  return {
    ok: true,
    isComplete,
    lastEpisode,
    mangaChapter,
    mangaVolume,
    mangaTotalChapters,
  };
}

function renderBridgeSearchResults() {
  const container = document.getElementById("bridgeAniListResults");
  if (!container) return;

  const items = [...bridgeSearchCache.values()];
  if (!items.length) {
    container.innerHTML =
      "<p style='color:#C7BFB5;font-size:0.86rem;'>No se encontraron resultados en AniList.</p>";
    return;
  }

  container.innerHTML = "";
  items.forEach(({ media, catalogRow, bridgeRow }) => {
    const displayTitle =
      media.title?.english || media.title?.romaji || `Anime #${media.id}`;
    const year = media.seasonYear || media.startDate?.year || "Año N/D";
    const epsText = media.episodes ? `${media.episodes} eps` : "Eps N/D";
    const state = getBridgeStateMeta(Boolean(catalogRow), Boolean(bridgeRow));
    const coverUrl =
      media.coverImage?.medium || media.coverImage?.large || "";

    const row = document.createElement("div");
    row.className = "anilist-item";
    row.innerHTML = `
      <div class="anilist-item-info">
        ${
          coverUrl
            ? `<img src="${escapeHtml(coverUrl)}" alt="${escapeHtml(displayTitle)}" />`
            : ""
        }
        <div>
          <strong>${escapeHtml(displayTitle)}</strong>
          <small>ID ${media.id} · ${escapeHtml(String(year))} · ${escapeHtml(epsText)}${
            bridgeRow?.manga_chapter != null
              ? ` · Cap. ${escapeHtml(String(bridgeRow.manga_chapter))}`
              : ""
          }</small>
        </div>
      </div>
      <div class="anilist-actions" style="align-items:center;">
        <span class="filler-status-badge ${state.cls}">${state.label}</span>
        <button type="button" class="btn-mini">${state.btn}</button>
      </div>
    `;

    row
      .querySelector("button")
      .addEventListener("click", () => selectAnimeForBridgeEditor(media.id));

    container.appendChild(row);
  });
}

async function searchAniListForBridges(searchTerm) {
  const container = document.getElementById("bridgeAniListResults");
  if (!container) return;

  setBridgeStatus(
    `Buscando "${searchTerm}" en AniList y verificando estado en Supabase...`,
  );
  container.innerHTML =
    "<p style='color:#FFCF99;font-size:0.86rem;'>Consultando AniList...</p>";

  try {
    const mediaList = await fetchAniListCatalogSearch(searchTerm);

    bridgeSearchCache.clear();
    if (!mediaList.length) {
      setBridgeStatus("Sin resultados en AniList.");
      renderBridgeSearchResults();
      return;
    }

    const ids = mediaList.map((m) => m.id);
    const [catRes, bridgeRes] = await Promise.all([
      supabaseClient.from(CATALOG_TABLE).select("*").in("anilist_id", ids),
      supabaseClient.from(BRIDGES_TABLE).select("*").in("anilist_id", ids),
    ]);

    if (catRes.error) {
      setBridgeStatus(formatSupabaseError(CATALOG_TABLE, catRes.error), true);
    } else if (bridgeRes.error) {
      setBridgeStatus(
        formatSupabaseError(BRIDGES_TABLE, bridgeRes.error),
        true,
      );
    } else {
      setBridgeStatus(
        `${mediaList.length} resultados encontrados. Selecciona un anime para administrar su equivalencia.`,
      );
    }

    const catalogMap = new Map(
      (catRes.data || []).map((row) => [row.anilist_id, row]),
    );
    const bridgeMap = new Map(
      (bridgeRes.data || []).map((row) => [row.anilist_id, row]),
    );

    mediaList.forEach((media) => {
      bridgeSearchCache.set(media.id, {
        media,
        catalogRow: catalogMap.get(media.id) || null,
        bridgeRow: bridgeMap.get(media.id) || null,
      });
    });

    renderBridgeSearchResults();
  } catch (err) {
    container.innerHTML =
      "<p style='color:#FFD6D6;font-size:0.86rem;'>Error consultando AniList API.</p>";
    setBridgeStatus("Error al consultar AniList: " + err.message, true);
  }
}

function selectAnimeForBridgeEditor(anilistId) {
  const entry = bridgeSearchCache.get(anilistId);
  if (!entry) return;

  selectedBridgeContext = entry;
  const { media, catalogRow, bridgeRow } = entry;
  const form = document.getElementById("bridgeAdminForm");
  const state = getBridgeStateMeta(Boolean(catalogRow), Boolean(bridgeRow));

  const titleEnglish =
    catalogRow?.title_english ?? media.title?.english ?? "";
  const titleRomaji =
    catalogRow?.title_romaji ?? media.title?.romaji ?? "";
  const displayTitle =
    bridgeRow?.anime_title ||
    titleEnglish ||
    titleRomaji ||
    `Anime #${media.id}`;
  const coverImage =
    catalogRow?.cover_image ||
    media.coverImage?.large ||
    media.coverImage?.medium ||
    "";
  const seasonYear =
    catalogRow?.season_year ?? media.seasonYear ?? media.startDate?.year ?? "";

  document.getElementById("bridgePreviewCover").src = coverImage;
  document.getElementById("bridgeEditorHeading").innerText = displayTitle;
  const badge = document.getElementById("bridgeEditorStateBadge");
  badge.innerText = state.label;
  badge.className = `filler-status-badge ${state.cls}`;
  document.getElementById("bridgeEditorMetaSummary").innerText =
    `AniList #${media.id}${media.status ? ` · ${media.status}` : ""}`;

  document.getElementById("bridgeRecordId").value = bridgeRow?.id ?? "";
  document.getElementById("bridgeMalId").value =
    catalogRow?.mal_id ?? media.idMal ?? "";
  document.getElementById("bridgeAnilistId").value = media.id;
  document.getElementById("bridgeAnimeTitle").value = displayTitle;
  document.getElementById("bridgeTitleEnglish").value = titleEnglish;
  document.getElementById("bridgeTitleRomaji").value = titleRomaji;
  document.getElementById("bridgeCoverImage").value = coverImage;
  document.getElementById("bridgeSeasonYear").value = seasonYear;

  const isComplete = isCompleteBridgeRow(bridgeRow);
  const completeCheckbox = document.getElementById("bridgeIsComplete");
  if (completeCheckbox) completeCheckbox.checked = isComplete;

  const isLightNovel = isLightNovelBridgeRow(bridgeRow);
  const lightNovelCheckbox = document.getElementById("bridgeIsLightNovel");
  if (lightNovelCheckbox) lightNovelCheckbox.checked = isLightNovel;

  document.getElementById("bridgeSeasonLabel").value =
    bridgeRow?.season_label ?? "";
  document.getElementById("bridgeLastEpisode").value =
    bridgeRow?.last_episode ?? media.episodes ?? "";
  document.getElementById("bridgeMangaChapter").value =
    bridgeRow?.manga_chapter ?? "";
  document.getElementById("bridgeMangaVolume").value =
    bridgeRow?.manga_volume ?? "";
  document.getElementById("bridgeMangaTotalChapters").value =
    bridgeRow?.manga_total_chapters ?? "";
  document.getElementById("bridgeNotes").value = stripLightNovelPrefix(
    bridgeRow?.notes ?? "",
  );

  syncBridgeSourceTypeUI();
  syncBridgeCompleteUI();

  const deleteBtn = document.getElementById("btnDeleteBridge");
  if (deleteBtn) {
    deleteBtn.style.display = bridgeRow?.id ? "inline-flex" : "none";
  }

  if (bridgeRow) {
    validateAndPreviewBridge();
  } else {
    setBridgeValidation(
      "Completa el total de episodios animados y el capítulo del manga (o marca adaptación completa).",
    );
  }

  form.style.display = "flex";
  form.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function saveMangaBridge(e) {
  e.preventDefault();
  if (!selectedBridgeContext) return;

  const validation = validateAndPreviewBridge();
  if (!validation.ok) {
    setBridgeStatus(
      "Corrige los errores de validación antes de guardar.",
      true,
    );
    return;
  }

  const saveBtn = document.getElementById("btnSaveBridge");
  const originalLabel = saveBtn.innerText;
  saveBtn.disabled = true;
  saveBtn.innerText = "Guardando...";

  const { media, catalogRow, bridgeRow } = selectedBridgeContext;
  const anilistId = Number(document.getElementById("bridgeAnilistId").value);
  const malIdRaw = document.getElementById("bridgeMalId").value;
  const malId = malIdRaw ? Number(malIdRaw) : null;
  const titleEnglish =
    document.getElementById("bridgeTitleEnglish").value.trim() || null;
  const titleRomaji =
    document.getElementById("bridgeTitleRomaji").value.trim();
  const coverImage =
    document.getElementById("bridgeCoverImage").value.trim() || null;
  const seasonYearRaw = document.getElementById("bridgeSeasonYear").value;
  const seasonYear = seasonYearRaw ? Number(seasonYearRaw) : null;
  const seasonLabel =
    document.getElementById("bridgeSeasonLabel").value.trim() ||
    (validation.isComplete ? "Adaptado por completo" : null);
  const isLightNovel = Boolean(
    document.getElementById("bridgeIsLightNovel")?.checked,
  );
  const notes = encodeBridgeNotes(
    document.getElementById("bridgeNotes").value,
    isLightNovel,
  );

  const animeTitle =
    document.getElementById("bridgeAnimeTitle").value.trim() ||
    titleEnglish ||
    titleRomaji ||
    `Anime #${anilistId}`;

  const catalogPayload = buildCatalogPayload(media, catalogRow, {
    anilistId,
    malId,
    titleRomaji,
    titleEnglish,
    seasonYear,
    coverImage,
  });

  const bridgePayload = {
    anilist_id: anilistId,
    anime_title: animeTitle,
    season_label: seasonLabel,
    last_episode: validation.lastEpisode,
    manga_chapter: validation.mangaChapter,
    manga_volume: validation.mangaVolume,
    manga_total_chapters: validation.mangaTotalChapters,
    notes,
    updated_at: new Date().toISOString(),
  };

  try {
    setBridgeStatus("Guardando metadatos en anime_catalog...");
    const catRes = await upsertAnimeCatalog(catalogPayload);

    if (catRes.error) {
      const errMsg = formatSupabaseError(CATALOG_TABLE, catRes.error);
      setBridgeStatus(errMsg, true);
      setStatus(errMsg);
      return;
    }

    let existingId =
      Number(document.getElementById("bridgeRecordId").value) ||
      bridgeRow?.id ||
      null;

    // Evita duplicados si ya existe un registro para este anilist_id en Supabase
    if (!existingId) {
      const lookupRes = await supabaseClient
        .from(BRIDGES_TABLE)
        .select("id")
        .eq("anilist_id", anilistId)
        .maybeSingle();

      if (lookupRes.error) {
        const errMsg = formatSupabaseError(BRIDGES_TABLE, lookupRes.error);
        setBridgeStatus(errMsg, true);
        setStatus(errMsg);
        return;
      }
      if (lookupRes.data?.id) {
        existingId = lookupRes.data.id;
      }
    }

    setBridgeStatus("Guardando equivalencia en manga_bridges...");
    let savedRow = null;

    if (existingId) {
      const updateRes = await supabaseClient
        .from(BRIDGES_TABLE)
        .update(bridgePayload)
        .eq("id", existingId)
        .select("*")
        .single();

      if (updateRes.error) {
        const errMsg = formatSupabaseError(BRIDGES_TABLE, updateRes.error);
        setBridgeStatus(errMsg, true);
        setStatus(errMsg);
        return;
      }
      savedRow = updateRes.data;
    } else {
      const insertRes = await supabaseClient
        .from(BRIDGES_TABLE)
        .insert([bridgePayload])
        .select("*")
        .single();

      if (insertRes.error) {
        const errMsg = formatSupabaseError(BRIDGES_TABLE, insertRes.error);
        setBridgeStatus(errMsg, true);
        setStatus(errMsg);
        return;
      }
      savedRow = insertRes.data;
    }

    selectedBridgeContext.catalogRow = {
      ...(catalogRow || {}),
      ...catalogPayload,
    };
    selectedBridgeContext.bridgeRow = savedRow || {
      id: existingId,
      ...bridgePayload,
    };
    bridgeSearchCache.set(anilistId, selectedBridgeContext);
    renderBridgeSearchResults();

    if (selectedBridgeContext.bridgeRow?.id) {
      document.getElementById("bridgeRecordId").value = String(
        selectedBridgeContext.bridgeRow.id,
      );
      const deleteBtn = document.getElementById("btnDeleteBridge");
      if (deleteBtn) deleteBtn.style.display = "inline-flex";
    }

    const badge = document.getElementById("bridgeEditorStateBadge");
    badge.innerText = "Equivalencia existente";
    badge.className = "filler-status-badge is-existing";

    const okMsg = `Equivalencia guardada para "${animeTitle}" (ID ${anilistId}). Ya está disponible en continuar-manga.html.`;
    setBridgeStatus(okMsg, false);
    setStatus(okMsg);
  } finally {
    saveBtn.disabled = false;
    saveBtn.innerText = originalLabel;
  }
}

async function deleteMangaBridge() {
  if (!selectedBridgeContext?.bridgeRow?.id) return;
  const { media, bridgeRow } = selectedBridgeContext;
  const title =
    bridgeRow.anime_title ||
    media.title?.english ||
    media.title?.romaji ||
    `Anime #${media.id}`;

  if (
    !confirm(
      `¿Seguro que quieres eliminar la equivalencia de "${title}" en manga_bridges?`,
    )
  ) {
    return;
  }

  setBridgeStatus("Eliminando equivalencia...");
  const { error } = await supabaseClient
    .from(BRIDGES_TABLE)
    .delete()
    .eq("id", bridgeRow.id);

  if (error) {
    const errMsg = formatSupabaseError(BRIDGES_TABLE, error);
    setBridgeStatus(errMsg, true);
    setStatus(errMsg);
    return;
  }

  selectedBridgeContext.bridgeRow = null;
  bridgeSearchCache.set(media.id, selectedBridgeContext);
  renderBridgeSearchResults();

  document.getElementById("bridgeAdminForm").style.display = "none";
  selectedBridgeContext = null;
  setBridgeValidation("");

  const okMsg = `Equivalencia eliminada para "${title}".`;
  setBridgeStatus(okMsg, false);
  setStatus(okMsg);
}

const btnSearchBridgeAniList = document.getElementById(
  "btnSearchBridgeAniList",
);
const bridgeSearchInput = document.getElementById("bridgeSearchInput");

if (btnSearchBridgeAniList && bridgeSearchInput) {
  btnSearchBridgeAniList.addEventListener("click", () => {
    const term = bridgeSearchInput.value.trim();
    if (term) searchAniListForBridges(term);
  });

  bridgeSearchInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      const term = bridgeSearchInput.value.trim();
      if (term) searchAniListForBridges(term);
    }
  });
}

const bridgeAdminForm = document.getElementById("bridgeAdminForm");
if (bridgeAdminForm) {
  bridgeAdminForm.addEventListener("submit", saveMangaBridge);

  [
    "bridgeLastEpisode",
    "bridgeMangaChapter",
    "bridgeMangaVolume",
    "bridgeMangaTotalChapters",
  ].forEach((id) => {
    document
      .getElementById(id)
      ?.addEventListener("input", validateAndPreviewBridge);
  });

  document
    .getElementById("bridgeIsComplete")
    ?.addEventListener("change", () => {
      syncBridgeCompleteUI();
      validateAndPreviewBridge();
    });

  document
    .getElementById("bridgeIsLightNovel")
    ?.addEventListener("change", () => {
      syncBridgeSourceTypeUI();
      validateAndPreviewBridge();
    });

  document
    .getElementById("btnCancelBridgeEdit")
    ?.addEventListener("click", () => {
      bridgeAdminForm.style.display = "none";
      selectedBridgeContext = null;
      setBridgeValidation("");
    });

  document
    .getElementById("btnDeleteBridge")
    ?.addEventListener("click", deleteMangaBridge);
}

checkSession();
