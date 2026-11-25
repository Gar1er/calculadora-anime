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

let pendingVoteAnimeId = null;

function getTodayKey() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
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

  data.forEach((anime, idx) => {
    const num = String(idx + 1).padStart(2, "0");
    const isMyVoteToday = votedTodayId === anime.id;
    const isLockedToday = Boolean(votedTodayId && !isMyVoteToday);

    const li = document.createElement("li");
    li.style.justifyContent = "space-between";

    const btnTitle = isMyVoteToday
      ? "Ya votaste por este anime hoy"
      : isLockedToday
        ? "Ya usaste tu voto diario. Vuelve mañana."
        : "Votar por este anime";

    li.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;min-width:0;">
        <strong>${num}</strong>
        <span class="anime-title">
          ${escapeHtmlPublic(anime.title)}
          ${anime.subtitle ? `<small>(${escapeHtmlPublic(anime.subtitle)})</small>` : ""}
        </span>
      </div>
      <button
        type="button"
        class="vote-pill-btn ${isMyVoteToday ? "voted" : ""}"
        ${isMyVoteToday ? "disabled" : ""}
        style="${isLockedToday ? "opacity:0.45;cursor:not-allowed;" : ""}"
        onclick="startVoteFlow('${anime.id}')"
        title="${btnTitle}"
      >
        ▲ <span>${anime.votes}</span>
      </button>
    `;
    listEl.appendChild(li);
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
function startVoteFlow(animeId) {
  const votedTodayId = getTodayVotedAnimeId();
  if (votedTodayId) {
    alert(
      votedTodayId === animeId
        ? "Ya votaste por este anime hoy. Vuelve mañana para votar de nuevo."
        : "Ya usaste tu voto diario en otro anime. Vuelve mañana para votar de nuevo.",
    );
    return;
  }

  pendingVoteAnimeId = animeId;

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
      await submitVoteToBackend(pendingVoteAnimeId, token);
    },
  });
}

async function submitVoteToBackend(animeId, turnstileToken) {
  try {
    const res = await fetch("/api/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        animeId,
        turnstileToken,
        deviceId: getDeviceId(),
      }),
    });

    const result = await res.json();
    if (!res.ok) {
      if (res.status === 409) {
        saveTodayVote(animeId);
        loadLiveWeeklyRanking();
      }
      alert(result.error || "No se pudo registrar tu voto.");
      return;
    }

    saveTodayVote(animeId);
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
  loadLiveWeeklyRanking();
  loadLiveUpcomingReleases();
});
