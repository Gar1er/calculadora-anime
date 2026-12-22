// ==========================================
// FEED DE NOTICIAS (ESTILO X / THREADS)
// ==========================================
const NEWS_SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const NEWS_SUPABASE_ANON_KEY = "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";

const FALLBACK_NEWS = [
  {
    id: "demo-1",
    category: "Estrenos",
    body: "Ya está disponible la sección de noticias en formato hilo corto: avisos rápidos de estrenos, temporadas y manga sin depender de imágenes de terceros.",
    source_label: "Calculadora Anime",
    source_url: "",
    published_at: new Date().toISOString(),
  },
  {
    id: "demo-2",
    category: "Manga",
    body: "Recordatorio: en la calculadora de manga ahora puedes descontar los capítulos o tomos que ya leíste para saber exactamente cuánto te falta.",
    source_label: "Ir a Manga Time",
    source_url: "manga.html",
    published_at: new Date().toISOString(),
  },
];

let allNewsItems = [];
let activeNewsCategory = "Todas";

function escapeNewsHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatNewsDate(isoStr) {
  const date = new Date(isoStr);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function renderNewsFeed() {
  const listEl = document.getElementById("newsFeedList");
  if (!listEl) return;

  const filtered =
    activeNewsCategory === "Todas"
      ? allNewsItems
      : allNewsItems.filter((item) => item.category === activeNewsCategory);

  if (!filtered.length) {
    listEl.innerHTML =
      '<article class="news-post news-empty">No hay publicaciones en esta categoría todavía.</article>';
    return;
  }

  listEl.innerHTML = filtered
    .map((item) => {
      const dateStr = formatNewsDate(item.published_at);
      const sourceLink = item.source_url
        ? `<a class="news-action-link" href="${escapeNewsHtml(item.source_url)}" ${
            item.source_url.startsWith("http")
              ? 'target="_blank" rel="noopener noreferrer"'
              : ""
          }>${escapeNewsHtml(item.source_label || "Fuente")}</a>`
        : "";

      return `
        <article class="news-post">
          <div class="news-post-avatar" aria-hidden="true">CA</div>
          <div>
            <div class="news-post-head">
              <span class="news-post-author">Calculadora Anime</span>
              <span class="news-post-meta">@calculadoraanime · ${escapeNewsHtml(dateStr)}</span>
            </div>
            <p class="news-post-body">${escapeNewsHtml(item.body)}</p>
            <div class="news-post-foot">
              <span class="news-tag">${escapeNewsHtml(item.category)}</span>
              ${sourceLink}
              <button type="button" class="news-copy-btn" data-copy-text="${escapeNewsHtml(item.body)}">
                Copiar texto
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");

  listEl.querySelectorAll(".news-copy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const text = btn.getAttribute("data-copy-text") || "";
      try {
        await navigator.clipboard.writeText(
          `${text}\n— calculadoraanime.com/noticias.html`,
        );
        const original = btn.innerText;
        btn.innerText = "Copiado";
        setTimeout(() => {
          btn.innerText = original;
        }, 1200);
      } catch {
        // Silencioso si el navegador bloquea el portapapeles
      }
    });
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  document.querySelectorAll(".feed-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(".feed-filter-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeNewsCategory = btn.getAttribute("data-cat") || "Todas";
      renderNewsFeed();
    });
  });

  try {
    if (NEWS_SUPABASE_URL === "TU_SUPABASE_URL") {
      allNewsItems = FALLBACK_NEWS;
      renderNewsFeed();
      return;
    }

    const client = window.supabase.createClient(
      NEWS_SUPABASE_URL,
      NEWS_SUPABASE_ANON_KEY,
    );

    const { data, error } = await client
      .from("anime_news")
      .select(
        "id, category, body, source_label, source_url, published_at, pinned",
      )
      .order("pinned", { ascending: false })
      .order("published_at", { ascending: false })
      .limit(30);

    if (error) throw error;
    allNewsItems = data && data.length ? data : FALLBACK_NEWS;
  } catch {
    allNewsItems = FALLBACK_NEWS;
  }

  renderNewsFeed();
});
