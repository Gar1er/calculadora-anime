// ==========================================
// CALCULADORA ANIME - RANKING INTERACTIVO & ESTRENOS
// ==========================================

const PUBLIC_SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const PUBLIC_SUPABASE_KEY = "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";
const TURNSTILE_SITE_KEY = "0x4AAAAAAGR8WUuwSjQGrClQ";

const publicSupabase = window.supabase.createClient(
  PUBLIC_SUPABASE_URL,
  PUBLIC_SUPABASE_KEY,
);

let pendingVotePayload = null;
let seasonSearchTimer = null;
let seasonSearchAbort = null;

function getTodayKey() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

function getCurrentSeasonQueryVars(date = new Date()) {
  const month = date.getUTCMonth() + 1;
  const year = date.getUTCFullYear();
  let season = "FALL";
  if (month <= 3) season = "WINTER";
  else if (month <= 6) season = "SPRING";
  else if (month <= 9) season = "SUMMER";
  return { season, seasonYear: year };
}

function getDeviceId() {
  let id = localStorage.getItem("apt_device_id");
  if (!id) {
    id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now());
    localStorage.setItem("apt_device_id", id);
  }
  return id;
}

function getTodayVotedAnimeId() {
  try {
    const saved = JSON.parse(localStorage.getItem("apt_daily_vote") || "null");
    if (saved && saved.date === getTodayKey()) {
      return saved.animeId;
    }
    return null;
  } catch {
    return null;
  }
}

function saveTodayVote(animeId) {
  localStorage.setItem(
    "apt_daily_vote",
    JSON.stringify({ date: getTodayKey(), animeId }),
  );
}

// Cargar Top Semanal en index.html
async function loadLiveWeeklyRanking() {
  const listEl = document.getElementById("liveRankingList");
  if (!listEl) return;

  const { data, error } = await publicSupabase
    .from("weekly_ranking")
    .select("id, title, subtitle, votes")
    .eq("is_active", true)
    .order("votes", { ascending: false })
    .limit(10);

  if (error || !data || !data.length) return;

  const votedTodayId = getTodayVotedAnimeId();
  listEl.innerHTML = "";

  const highestVotes = Math.max(
    1,
    ...data.map((item) => Number(item.votes) || 0),
  );

  data.forEach((anime, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const isMyVoteToday = votedTodayId === anime.id;
    const isLockedToday = Boolean(votedTodayId && !isMyVoteToday);
    const votes = Math.max(0, Number(anime.votes) || 0);
    const voteShare = Math.max(3, Math.round((votes / highestVotes) * 100));
    const rankClass =
      idx < 3 ? `ranking-place-${idx + 1}` : "ranking-place-rest";

    const li = document.createElement("li");
    li.className = `ranking-entry ${rankClass}`;

    const btnTitle = isMyVoteToday
      ? "Ya votaste por este anime hoy"
      : isLockedToday
        ? "Ya usaste tu voto diario. Vuelve mañana."
        : "Votar por este anime";

    li.innerHTML = `
      <span class="ranking-position" aria-label="Puesto ${idx + 1}">${num}</span>
      <div class="ranking-entry-main">
        <div class="ranking-entry-title-line">
          <span class="anime-title">${escapeHtmlPublic(anime.title)}</span>
          ${anime.subtitle ? `<span class="ranking-subtitle">${escapeHtmlPublic(anime.subtitle)}</span>` : ""}
        </div>
        <div class="ranking-vote-track" aria-hidden="true">
          <span style="--vote-share:${voteShare}%"></span>
        </div>
      </div>
      <button
        type="button"
        class="vote-pill-btn ${isMyVoteToday ? "voted" : ""} ${isLockedToday ? "vote-locked" : ""}"
        ${isMyVoteToday || isLockedToday ? "disabled" : ""}
        onclick="startVoteFlow({ animeId: '${anime.id}' })"
        title="${btnTitle}"
        aria-label="${btnTitle}. ${votes} votos"
      >
        <span class="vote-arrow" aria-hidden="true">↑</span>
        <span class="vote-count">${votes.toLocaleString("es-MX")}</span>
      </button>
    `;
    listEl.appendChild(li);
  });
}

// ==========================================
// BUSCADOR DE TEMPORADA ACTUAL PARA VOTAR
// ==========================================
function closeSeasonSearchResults() {
  const box = document.getElementById("seasonSearchResults");
  if (box) box.hidden = true;
}

async function searchCurrentSeasonAnime(queryText) {
  const resultsBox = document.getElementById("seasonSearchResults");
  if (!resultsBox) return;

  if (seasonSearchAbort) {
    seasonSearchAbort.abort();
  }
  seasonSearchAbort = new AbortController();

  resultsBox.innerHTML = `<div class="ac-status-msg">Buscando animes en emisión...</div>`;
  resultsBox.hidden = false;

  const { season, seasonYear } = getCurrentSeasonQueryVars();

  const gqlQuery = `
    query ($search: String) {
      Page(page: 1, perPage: 8) {
        media(
          search: $search
          type: ANIME
          status: RELEASING
          format_in: [TV, TV_SHORT, ONA]
          isAdult: false
          sort: [SEARCH_MATCH, POPULARITY_DESC]
        ) {
          id
          season
          seasonYear
          title {
            romaji
            english
          }
          coverImage {
            medium
          }
          nextAiringEpisode {
            episode
            airingAt
          }
        }
      }
    }
  `;

  try {
    const res = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        query: gqlQuery,
        variables: { search: queryText },
      }),
      signal: seasonSearchAbort.signal,
    });

    if (!res.ok) throw new Error("AniList search error");
    const json = await res.json();
    const rawItems = json?.data?.Page?.media || [];

    const nowSec = Math.floor(Date.now() / 1000);
    const twoWeeksSec = 14 * 24 * 60 * 60;

    // Pasa si es estreno de esta temporada O tiene capítulo programado en los próximos 14 días
    const items = rawItems
      .filter((media) => {
        const isThisSeason =
          media.season === season && media.seasonYear === seasonYear;
        const airingAt = media.nextAiringEpisode?.airingAt;
        const isActivelyAiring =
          typeof airingAt === "number" &&
          airingAt >= nowSec - 86400 &&
          airingAt <= nowSec + twoWeeksSec;
        return isThisSeason || isActivelyAiring;
      })
      .slice(0, 5);

    if (!items.length) {
      resultsBox.innerHTML = `<div class="ac-status-msg">No se encontraron animes en emisión activa con ese nombre.</div>`;
      return;
    }

    const votedTodayId = getTodayVotedAnimeId();

    resultsBox.innerHTML = items
      .map((media) => {
        const title =
          media.title?.english || media.title?.romaji || "Anime en emisión";
        const epInfo = media.nextAiringEpisode?.episode
          ? `Cap. ${media.nextAiringEpisode.episode} próximo`
          : `Temporada ${seasonYear}`;
        const cover = media.coverImage?.medium || "";

        return `
          <div class="season-ac-row">
            <div class="season-ac-left">
              ${cover ? `<img src="${escapeHtmlPublic(cover)}" alt="" class="season-ac-cover" loading="lazy" />` : ""}
              <div class="season-ac-meta">
                <span class="season-ac-title">${escapeHtmlPublic(title)}</span>
                <span class="season-ac-sub">${escapeHtmlPublic(epInfo)}</span>
              </div>
            </div>
            <button
              type="button"
              class="season-ac-vote-btn"
              ${votedTodayId ? "disabled" : ""}
              onclick="startVoteFlow({ anilistId: ${Number(media.id)} })"
            >
              ${votedTodayId ? "Votado" : "↑ Votar"}
            </button>
          </div>
        `;
      })
      .join("");
  } catch (err) {
    if (err.name === "AbortError") return;
    resultsBox.innerHTML = `<div class="ac-status-msg">Error al buscar en temporada actual.</div>`;
  }
}

function initSeasonSearchBox() {
  const input = document.getElementById("seasonAnimeSearchInput");
  const wrapper = input?.closest(".ranking-season-search");
  if (!input || !wrapper) return;

  input.addEventListener("input", () => {
    const q = input.value.trim();
    clearTimeout(seasonSearchTimer);

    if (q.length < 2) {
      closeSeasonSearchResults();
      return;
    }

    seasonSearchTimer = setTimeout(() => {
      searchCurrentSeasonAnime(q);
    }, 340);
  });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeSeasonSearchResults();
    }
  });

  document.addEventListener("click", (e) => {
    if (!wrapper.contains(e.target)) {
      closeSeasonSearchResults();
    }
  });
}

// Cargar Próximos Estrenos en index.html
async function loadLiveUpcomingReleases() {
  const listEl = document.getElementById("liveReleasesList");
  const seasonEl = document.getElementById("seasonPill");
  if (!listEl) return;

  const { data, error } = await publicSupabase
    .from("upcoming_releases")
    .select("title, subtitle, release_date, season_title")
    .order("release_date", { ascending: true })
    .limit(6);

  if (error || !data || !data.length) return;

  if (seasonEl && data[0].season_title) {
    seasonEl.innerText = data[0].season_title;
  }

  listEl.innerHTML = "";
  data.forEach((rel) => {
    const [y, m, d] = rel.release_date.split("-");
    const formattedDate = `${d}/${m}/${y.slice(2)}`;
    const li = document.createElement("li");
    li.innerHTML = `
      <time datetime="${rel.release_date}">${formattedDate}</time>
      <div>
        <strong>${escapeHtmlPublic(rel.title)}</strong>
        <span>${escapeHtmlPublic(rel.subtitle)}</span>
      </div>
    `;
    listEl.appendChild(li);
  });
}

// Flujo de votación protegido con Cloudflare Turnstile (1 voto diario global)
function startVoteFlow(target) {
  const payload =
    typeof target === "string" ? { animeId: target } : target || {};
  const votedTodayId = getTodayVotedAnimeId();

  if (votedTodayId) {
    alert(
      payload.animeId && votedTodayId === payload.animeId
        ? "Ya votaste por este anime hoy. Vuelve mañana para votar de nuevo."
        : "Ya usaste tu voto diario en otro anime. Vuelve mañana para votar de nuevo.",
    );
    return;
  }

  pendingVotePayload = payload;

  if (!window.turnstile || TURNSTILE_SITE_KEY.startsWith("PEGA_AQUI")) {
    alert(
      "Configura tu TURNSTILE_SITE_KEY para activar los votos en producción.",
    );
    return;
  }

  const container = document.getElementById("turnstileContainer");
  container.innerHTML = "";
  window.turnstile.render("#turnstileContainer", {
    sitekey: TURNSTILE_SITE_KEY,
    callback: async (token) => {
      await submitVoteToBackend(pendingVotePayload, token);
    },
  });
}

async function submitVoteToBackend(votePayload, turnstileToken) {
  try {
    const res = await fetch("/api/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...votePayload,
        turnstileToken,
        deviceId: getDeviceId(),
      }),
    });

    const result = await res.json();
    if (!res.ok) {
      if (res.status === 409) {
        saveTodayVote(result.animeId || votePayload.animeId || "voted");
        closeSeasonSearchResults();
        loadLiveWeeklyRanking();
      }
      alert(result.error || "No se pudo registrar tu voto.");
      return;
    }

    saveTodayVote(result.animeId || votePayload.animeId);
    const searchInput = document.getElementById("seasonAnimeSearchInput");
    if (searchInput) searchInput.value = "";
    closeSeasonSearchResults();
    loadLiveWeeklyRanking();
  } catch {
    alert("Error de conexión al enviar tu voto.");
  }
}

function escapeHtmlPublic(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", () => {
  initSeasonSearchBox();
  loadLiveWeeklyRanking();
  loadLiveUpcomingReleases();
});
