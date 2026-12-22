// ==========================================
// RANKING SEMANAL — SOLO LECTURA
// ==========================================
const RANKING_SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const RANKING_SUPABASE_ANON_KEY =
  "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";

function escapeRankHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", async () => {
  const listEl = document.getElementById("rankingBoardList");
  const updatedEl = document.getElementById("rankingUpdatedLabel");
  if (!listEl) return;

  try {
    const client = window.supabase.createClient(
      RANKING_SUPABASE_URL,
      RANKING_SUPABASE_ANON_KEY,
    );

    const { data, error } = await client
      .from("weekly_ranking")
      .select("title, votes")
      .order("votes", { ascending: false })
      .limit(20);

    if (error) throw error;

    if (!data || !data.length) {
      listEl.innerHTML =
        '<li class="board-empty">Aún no hay votos registrados esta semana.</li>';
      if (updatedEl) updatedEl.innerText = "Sin votos todavía";
      return;
    }

    listEl.innerHTML = data
      .map((item, idx) => {
        const pos = String(idx + 1).padStart(2, "0");
        const votes = Number(item.votes || 0).toLocaleString("es-MX");
        return `
          <li class="ranking-board-row">
            <span class="board-rank">#${pos}</span>
            <span class="board-title">${escapeRankHtml(item.title)}</span>
            <span class="board-votes">${votes}</span>
          </li>
        `;
      })
      .join("");

    if (updatedEl) {
      const now = new Date();
      updatedEl.innerText = `Actualizado ${now.toLocaleDateString("es-MX")}`;
    }
  } catch (err) {
    listEl.innerHTML =
      '<li class="board-empty">No se pudo cargar el ranking en este momento.</li>';
    if (updatedEl) updatedEl.innerText = "Sin conexión";
  }
});
