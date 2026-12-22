// ==========================================
// CALCULADORA ANIME - PANEL ADMIN & ANILIST API
// ==========================================

const SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";
const NEWS_TABLE = "anime_news";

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

checkSession();
