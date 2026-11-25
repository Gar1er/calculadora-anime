const TURNSTILE_SITE_KEY = "0x4AAAAAAGR8WUuwSjQGrClQ";
const STORAGE_KEY = "ca_daily_vote";

function getTodayKey() {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

function getTodayVote() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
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
    STORAGE_KEY,
    JSON.stringify({ date: getTodayKey(), animeId }),
  );
}

function getTurnstileToken() {
  return new Promise((resolve, reject) => {
    if (!TURNSTILE_SITE_KEY || TURNSTILE_SITE_KEY.includes("PEGA_AQUI")) {
      reject(new Error("Configura tu TURNSTILE_SITE_KEY en js/voting.js."));
      return;
    }
    if (typeof turnstile === "undefined") {
      reject(
        new Error("El módulo anti-bot aún está cargando. Intenta de nuevo."),
      );
      return;
    }

    let container = document.getElementById("turnstile-hidden-box");
    if (!container) {
      container = document.createElement("div");
      container.id = "turnstile-hidden-box";
      container.style.display = "none";
      document.body.appendChild(container);
    }
    container.innerHTML = "";

    const widgetId = turnstile.render(container, {
      sitekey: TURNSTILE_SITE_KEY,
      callback: (token) => {
        turnstile.remove(widgetId);
        resolve(token);
      },
      "error-callback": () => {
        turnstile.remove(widgetId);
        reject(new Error("No se pudo completar la verificación anti-bot."));
      },
    });
  });
}

window.handleAnimeVote = async function (animeId, buttonEl) {
  const votedTodayId = getTodayVote();

  if (votedTodayId) {
    alert(
      votedTodayId === animeId
        ? "Ya votaste por este anime hoy. Vuelve mañana para votar de nuevo."
        : "Ya usaste tu voto diario en otro anime. Vuelve mañana para votar de nuevo.",
    );
    return;
  }

  buttonEl.disabled = true;
  buttonEl.style.opacity = "0.6";

  try {
    const turnstileToken = await getTurnstileToken();

    const res = await fetch("/api/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ animeId, turnstileToken }),
    });

    const data = await res.json();

    if (!res.ok) {
      if (res.status === 409) {
        saveTodayVote(animeId);
        syncVoteButtonsState();
      }
      alert(data.error || "No se pudo registrar tu voto.");
      return;
    }

    saveTodayVote(animeId);

    const countEl = buttonEl.querySelector(".vote-count");
    if (countEl && typeof data.votes === "number") {
      countEl.textContent = data.votes;
    }

    syncVoteButtonsState();
  } catch (err) {
    alert(err.message || "Error de conexión al votar.");
  } finally {
    buttonEl.disabled = false;
    buttonEl.style.opacity = "1";
  }
};

function syncVoteButtonsState() {
  const votedTodayId = getTodayVote();
  document.querySelectorAll("[data-vote-id]").forEach((btn) => {
    const id = btn.getAttribute("data-vote-id");
    btn.classList.toggle("voted", votedTodayId === id);
    btn.classList.toggle(
      "vote-locked",
      Boolean(votedTodayId && votedTodayId !== id),
    );
  });
}

document.addEventListener("DOMContentLoaded", syncVoteButtonsState);
