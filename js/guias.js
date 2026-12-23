// ==========================================
// GUÍAS Y ORDEN PARA VER ANIME
// ==========================================
const GUIDES_SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const GUIDES_SUPABASE_ANON_KEY =
  "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";

const FRANCHISE_GUIDES = [
  {
    id: "demon-slayer",
    title: "Demon Slayer (Kimetsu no Yaiba)",
    altSearch: "kimetsu no yaiba guardianes de la noche",
    orderLabel: "Orden de emisión recomendado",
    categories: ["movies", "beginner"],
    coverAnilistId: 101922,
    coverLookup: "Kimetsu no Yaiba",
    defaultOpen: true,
    steps: [
      {
        title: "Kimetsu no Yaiba (Temporada 1)",
        anilistId: 101922,
        matchTitle: "Kimetsu no Yaiba",
        format: "TV",
        episodes: 26,
        year: 2019,
        required: true,
        note: "Presentación de Tanjiro, Nezuko y la organización de cazadores.",
      },
      {
        title: "Mugen Train (Película)",
        anilistId: 112151,
        matchTitle: "Kimetsu no Yaiba: Mugen Ressha-hen",
        format: "MOVIE",
        episodes: 1,
        durationMin: 117,
        year: 2020,
        required: true,
        note: "También existe versión en TV de 7 episodios con un capítulo extra inicial.",
      },
      {
        title: "Entertainment District Arc (Temporada 2)",
        anilistId: 142329,
        matchTitle: "Kimetsu no Yaiba: Yuukaku-hen",
        format: "TV",
        episodes: 11,
        year: 2021,
        required: true,
        note: "Continúa inmediatamente después del Tren Infinito.",
      },
      {
        title: "Swordsmith Village Arc (Temporada 3)",
        anilistId: 145139,
        matchTitle: "Kimetsu no Yaiba: Katanakaji no Sato-hen",
        format: "TV",
        episodes: 11,
        year: 2023,
        required: true,
      },
      {
        title: "Hashira Training Arc (Temporada 4)",
        anilistId: 166240,
        matchTitle: "Kimetsu no Yaiba: Hashira Geiko-hen",
        format: "TV",
        episodes: 8,
        year: 2024,
        required: true,
        note: "Prepara el inicio del arco final en trilogía de películas.",
      },
    ],
  },
  {
    id: "jujutsu-kaisen",
    title: "Jujutsu Kaisen",
    altSearch: "jjk gojo itadori",
    orderLabel: "Orden de emisión recomendado",
    categories: ["movies", "beginner"],
    coverAnilistId: 113415,
    coverLookup: "JUJUTSU KAISEN",
    defaultOpen: true,
    steps: [
      {
        title: "Jujutsu Kaisen (Temporada 1)",
        anilistId: 113415,
        matchTitle: "JUJUTSU KAISEN",
        format: "TV",
        episodes: 24,
        year: 2020,
        required: true,
        note: "Introduce el mundo de las maldiciones y los personajes principales.",
      },
      {
        title: "Jujutsu Kaisen 0 (Película)",
        anilistId: 131573,
        matchTitle: "JUJUTSU KAISEN 0",
        format: "MOVIE",
        episodes: 1,
        durationMin: 105,
        year: 2021,
        required: true,
        note: "Precuela canon sobre Yuta Okkotsu; conviene verla antes de la T2.",
      },
      {
        title: "Jujutsu Kaisen (Temporada 2)",
        anilistId: 145064,
        matchTitle: "JUJUTSU KAISEN 2nd Season",
        format: "TV",
        episodes: 23,
        year: 2023,
        required: true,
        note: "Incluye el pasado de Gojo y el Incidente de Shibuya.",
      },
    ],
  },
  {
    id: "attack-on-titan",
    title: "Attack on Titan (Shingeki no Kyojin)",
    altSearch: "shingeki no kyojin snk aot titanes",
    orderLabel: "Orden cronológico de emisión",
    categories: ["beginner"],
    coverAnilistId: 16498,
    coverLookup: "Shingeki no Kyojin",
    defaultOpen: false,
    steps: [
      {
        title: "Temporada 1",
        anilistId: 16498,
        matchTitle: "Shingeki no Kyojin",
        format: "TV",
        episodes: 25,
        year: 2013,
        required: true,
      },
      {
        title: "Temporada 2",
        anilistId: 20958,
        matchTitle: "Shingeki no Kyojin Season 2",
        format: "TV",
        episodes: 12,
        year: 2017,
        required: true,
      },
      {
        title: "Temporada 3 — Parte 1",
        anilistId: 99147,
        matchTitle: "Shingeki no Kyojin Season 3",
        format: "TV",
        episodes: 12,
        year: 2018,
        required: true,
      },
      {
        title: "Temporada 3 — Parte 2",
        anilistId: 104578,
        matchTitle: "Shingeki no Kyojin Season 3 Part 2",
        format: "TV",
        episodes: 10,
        year: 2019,
        required: true,
      },
      {
        title: "The Final Season — Parte 1",
        anilistId: 110277,
        matchTitle: "Shingeki no Kyojin: The Final Season",
        format: "TV",
        episodes: 16,
        year: 2020,
        required: true,
      },
      {
        title: "The Final Season — Parte 2",
        anilistId: 131681,
        matchTitle: "Shingeki no Kyojin: The Final Season Part 2",
        format: "TV",
        episodes: 12,
        year: 2022,
        required: true,
      },
      {
        title: "The Final Chapters (Especiales 1 y 2)",
        anilistId: 146984,
        matchTitle: "Shingeki no Kyojin: The Final Season - Kanketsu-hen",
        format: "SPECIAL",
        episodes: 2,
        year: 2023,
        required: true,
        note: "Dos episodios extendidos que cierran por completo la historia.",
      },
    ],
  },
  {
    id: "fullmetal-alchemist-brotherhood",
    title: "Fullmetal Alchemist: Brotherhood",
    altSearch: "fma fmab hagaren",
    orderLabel: "Serie autoconclusiva",
    categories: ["beginner"],
    coverAnilistId: 5114,
    coverLookup: "Hagane no Renkinjutsushi: FULLMETAL ALCHEMIST",
    defaultOpen: false,
    steps: [
      {
        title: "Fullmetal Alchemist: Brotherhood",
        anilistId: 5114,
        matchTitle: "Hagane no Renkinjutsushi: FULLMETAL ALCHEMIST",
        format: "TV",
        episodes: 64,
        year: 2009,
        required: true,
        note: "Adaptación fiel al manga de principio a fin, ideal para empezar.",
      },
      {
        title: "OVAs especiales",
        matchTitle: "Fullmetal Alchemist: Brotherhood OVA",
        format: "OVA",
        episodes: 4,
        year: 2009,
        required: false,
        note: "Historias cortas centradas en personajes secundarios.",
      },
    ],
  },
  {
    id: "naruto",
    title: "Naruto",
    altSearch: "naruto shippuden boruto",
    orderLabel: "Orden de emisión (canon + secuela)",
    categories: ["long", "movies"],
    coverAnilistId: 20,
    coverLookup: "NARUTO",
    defaultOpen: false,
    steps: [
      {
        title: "Naruto",
        anilistId: 20,
        matchTitle: "NARUTO",
        format: "TV",
        episodes: 220,
        year: 2002,
        required: true,
        note: "Combina nuestra Guía de Relleno para saltar los episodios no canon.",
      },
      {
        title: "Naruto Shippuden",
        anilistId: 1735,
        matchTitle: "NARUTO: Shippuuden",
        format: "TV",
        episodes: 500,
        year: 2007,
        required: true,
      },
      {
        title: "The Last: Naruto the Movie",
        anilistId: 16870,
        matchTitle: "THE LAST -NARUTO THE MOVIE-",
        format: "MOVIE",
        episodes: 1,
        durationMin: 112,
        year: 2014,
        required: true,
        note: "Película canon que cierra el romance principal antes del epílogo.",
      },
      {
        title: "Boruto: Naruto Next Generations",
        anilistId: 97938,
        matchTitle: "BORUTO: NARUTO NEXT GENERATIONS",
        format: "TV",
        episodes: 293,
        year: 2017,
        required: false,
        note: "Secuela centrada en la siguiente generación.",
      },
    ],
  },
  {
    id: "bleach",
    title: "Bleach",
    altSearch: "bleach tybw thousand year blood war",
    orderLabel: "Orden de emisión",
    categories: ["long"],
    coverAnilistId: 269,
    coverLookup: "BLEACH",
    defaultOpen: false,
    steps: [
      {
        title: "Bleach (Serie original)",
        anilistId: 269,
        matchTitle: "BLEACH",
        format: "TV",
        episodes: 366,
        year: 2004,
        required: true,
        note: "Tiene bastante relleno; puedes omitirlo usando la Guía de Relleno.",
      },
      {
        title: "Thousand-Year Blood War — Parte 1",
        anilistId: 116674,
        matchTitle: "BLEACH: Sennen Kessen-hen",
        format: "TV",
        episodes: 13,
        year: 2022,
        required: true,
      },
      {
        title: "Thousand-Year Blood War — Parte 2: The Separation",
        anilistId: 159322,
        matchTitle: "BLEACH: Sennen Kessen-hen - Ketsubetsu-tan",
        format: "TV",
        episodes: 13,
        year: 2023,
        required: true,
      },
      {
        title: "Thousand-Year Blood War — Parte 3: The Conflict",
        anilistId: 169755,
        matchTitle: "BLEACH: Sennen Kessen-hen - Soukoku-tan",
        format: "TV",
        episodes: 14,
        year: 2024,
        required: true,
      },
    ],
  },
  {
    id: "dragon-ball",
    title: "Dragon Ball",
    altSearch: "dbz dragon ball z super kai broly",
    orderLabel: "Orden cronológico principal",
    categories: ["long", "movies"],
    coverAnilistId: 223,
    coverLookup: "Dragon Ball",
    defaultOpen: false,
    steps: [
      {
        title: "Dragon Ball",
        anilistId: 223,
        matchTitle: "Dragon Ball",
        format: "TV",
        episodes: 153,
        year: 1986,
        required: true,
      },
      {
        title: "Dragon Ball Z (o Kai para menos relleno)",
        anilistId: 813,
        matchTitle: "Dragon Ball Z",
        format: "TV",
        episodes: 291,
        year: 1989,
        required: true,
        note: "Alternativa más ágil: Dragon Ball Z Kai (167 episodios).",
      },
      {
        title: "Dragon Ball Super",
        anilistId: 21175,
        matchTitle: "Dragon Ball Super",
        format: "TV",
        episodes: 131,
        year: 2015,
        required: true,
      },
      {
        title: "Dragon Ball Super: Broly",
        anilistId: 101302,
        matchTitle: "Dragon Ball Super: Broly",
        format: "MOVIE",
        episodes: 1,
        durationMin: 100,
        year: 2018,
        required: true,
        note: "Película canon que continúa tras el Torneo del Poder.",
      },
      {
        title: "Dragon Ball Super: Super Hero",
        anilistId: 133845,
        matchTitle: "Dragon Ball Super: Super Hero",
        format: "MOVIE",
        episodes: 1,
        durationMin: 100,
        year: 2022,
        required: false,
        note: "Historia canon posterior a Broly, enfocada en Gohan y Piccolo.",
      },
    ],
  },
  {
    id: "fate-stay-night",
    title: "Fate/stay night",
    altSearch: "fate zero ubw unlimited blade works heavens feel",
    orderLabel: "Orden recomendado sin spoilers de precuela",
    categories: ["movies"],
    coverAnilistId: 19603,
    coverLookup: "Fate/stay night: Unlimited Blade Works",
    defaultOpen: false,
    steps: [
      {
        title: "Fate/stay night: Unlimited Blade Works",
        anilistId: 19603,
        matchTitle: "Fate/stay night: Unlimited Blade Works",
        format: "TV",
        episodes: 25,
        year: 2014,
        required: true,
        note: "Mejor punto de entrada moderno; evita spoilers de las películas.",
      },
      {
        title: "Heaven's Feel I. Presage Flower",
        anilistId: 20791,
        matchTitle: "Fate/stay night [Heaven's Feel] I. presage flower",
        format: "MOVIE",
        episodes: 1,
        durationMin: 120,
        year: 2017,
        required: true,
      },
      {
        title: "Heaven's Feel II. Lost Butterfly",
        anilistId: 21718,
        matchTitle: "Fate/stay night [Heaven's Feel] II. lost butterfly",
        format: "MOVIE",
        episodes: 1,
        durationMin: 117,
        year: 2019,
        required: true,
      },
      {
        title: "Heaven's Feel III. Spring Song",
        anilistId: 21719,
        matchTitle: "Fate/stay night [Heaven's Feel] III. spring song",
        format: "MOVIE",
        episodes: 1,
        durationMin: 122,
        year: 2020,
        required: true,
      },
      {
        title: "Fate/Zero (Precuela)",
        anilistId: 10087,
        matchTitle: "Fate/Zero",
        format: "TV",
        episodes: 25,
        year: 2011,
        required: false,
        note: "Ocurre 10 años antes; se disfruta mejor después de Heaven's Feel.",
      },
    ],
  },
  {
    id: "haikyuu",
    title: "Haikyuu!!",
    altSearch: "haikyu voleibol karasuno",
    orderLabel: "Orden de emisión recomendado",
    categories: ["movies", "beginner"],
    coverAnilistId: 20464,
    coverLookup: "Haikyuu!!",
    defaultOpen: false,
    steps: [
      {
        title: "Haikyuu!! (Temporada 1)",
        anilistId: 20464,
        matchTitle: "Haikyuu!!",
        format: "TV",
        episodes: 25,
        year: 2014,
        required: true,
      },
      {
        title: "Haikyuu!! Second Season",
        anilistId: 20992,
        matchTitle: "Haikyuu!! Second Season",
        format: "TV",
        episodes: 25,
        year: 2015,
        required: true,
      },
      {
        title: "Haikyuu!! (Temporada 3)",
        anilistId: 21698,
        matchTitle: "Haikyuu!! Karasuno Koukou VS Shiratorizawa Gakuen Koukou",
        format: "TV",
        episodes: 10,
        year: 2016,
        required: true,
      },
      {
        title: "Land vs. Air (OVAs)",
        anilistId: 111777,
        matchTitle: "Haikyuu!! Riku VS Kuu",
        format: "OVA",
        episodes: 2,
        year: 2020,
        required: true,
        note: "Conecta directamente el torneo de Tokio con la Temporada 4.",
      },
      {
        title: "Haikyuu!! To the Top (Temporada 4)",
        anilistId: 106625,
        matchTitle: "Haikyuu!! TO THE TOP",
        format: "TV",
        episodes: 25,
        year: 2020,
        required: true,
      },
      {
        title: "The Dumpster Battle (Película)",
        anilistId: 153655,
        matchTitle: "Haikyuu!! Gomi Suteba no Kessen",
        format: "MOVIE",
        episodes: 1,
        durationMin: 85,
        year: 2024,
        required: true,
        note: "Continúa la historia canon del torneo nacional.",
      },
    ],
  },
  {
    id: "jojo",
    title: "JoJo's Bizarre Adventure",
    altSearch: "jojos bizzare adventure stardust crusaders golden wind",
    orderLabel: "Orden cronológico por partes",
    categories: ["long"],
    coverAnilistId: 14719,
    coverLookup: "JoJo no Kimyou na Bouken (TV)",
    defaultOpen: false,
    steps: [
      {
        title: "Phantom Blood & Battle Tendency (Partes 1–2)",
        anilistId: 14719,
        matchTitle: "JoJo no Kimyou na Bouken (TV)",
        format: "TV",
        episodes: 26,
        year: 2012,
        required: true,
      },
      {
        title: "Stardust Crusaders (Parte 3)",
        anilistId: 20474,
        matchTitle: "JoJo no Kimyou na Bouken: Stardust Crusaders",
        format: "TV",
        episodes: 48,
        year: 2014,
        required: true,
      },
      {
        title: "Diamond is Unbreakable (Parte 4)",
        anilistId: 21450,
        matchTitle: "JoJo no Kimyou na Bouken: Diamond wa Kudakenai",
        format: "TV",
        episodes: 39,
        year: 2016,
        required: true,
      },
      {
        title: "Golden Wind (Parte 5)",
        anilistId: 102883,
        matchTitle: "JoJo no Kimyou na Bouken: Ougon no Kaze",
        format: "TV",
        episodes: 39,
        year: 2018,
        required: true,
      },
      {
        title: "Stone Ocean (Parte 6)",
        anilistId: 131942,
        matchTitle: "JoJo no Kimyou na Bouken: Stone Ocean",
        format: "TV",
        episodes: 38,
        year: 2021,
        required: true,
      },
    ],
  },
  {
    id: "one-piece",
    title: "One Piece",
    altSearch: "luffy one piece film red",
    orderLabel: "Orden lineal principal",
    categories: ["long"],
    coverAnilistId: 21,
    coverLookup: "ONE PIECE",
    defaultOpen: false,
    steps: [
      {
        title: "One Piece (Serie principal)",
        anilistId: 21,
        matchTitle: "ONE PIECE",
        format: "TV",
        episodes: 1122,
        year: 1999,
        required: true,
        note: "Sigue en emisión; puedes consultar episodios de relleno en la Guía de Relleno.",
      },
      {
        title: "One Piece Film: Red",
        anilistId: 141902,
        matchTitle: "ONE PIECE FILM RED",
        format: "MOVIE",
        episodes: 1,
        durationMin: 115,
        year: 2022,
        required: false,
        note: "Película especial fuera de la continuidad principal, aunque presenta un personaje canon.",
      },
    ],
  },
];

const CATEGORY_LABELS = {
  long: "Larga",
  movies: "Películas canon",
  beginner: "Para empezar",
};

const FORMAT_LABELS = {
  TV: "TV",
  TV_SHORT: "TV corta",
  MOVIE: "Película",
  OVA: "OVA",
  ONA: "ONA",
  SPECIAL: "Especial",
};

let hydratedGuides = [];
let activeGuideFilter = "all"; // "all" | "long" | "movies" | "beginner"
let searchGuideQuery = "";

function escapeGuideHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function normalizeGuideText(str) {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function sanitizeGuideImageUrl(url) {
  if (!url || typeof url !== "string") return "";
  return /^https?:\/\//i.test(url.trim()) ? url.trim() : "";
}

function getGuideInitials(title) {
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

function findCatalogMatch(step, byId, byTitle) {
  if (step.anilistId && byId.has(step.anilistId)) {
    return byId.get(step.anilistId);
  }
  const key = normalizeGuideText(step.matchTitle || step.title);
  if (key && byTitle.has(key)) {
    return byTitle.get(key);
  }
  return null;
}

function hydrateGuidesFromCatalog(catalogRows) {
  const byId = new Map();
  const byTitle = new Map();

  (catalogRows || []).forEach((row) => {
    if (row.anilist_id != null) byId.set(row.anilist_id, row);
    const kRomaji = normalizeGuideText(row.title_romaji);
    const kEng = normalizeGuideText(row.title_english);
    if (kRomaji && !byTitle.has(kRomaji)) byTitle.set(kRomaji, row);
    if (kEng && !byTitle.has(kEng)) byTitle.set(kEng, row);
  });

  return FRANCHISE_GUIDES.map((guide) => {
    const coverEntry =
      (guide.coverAnilistId && byId.get(guide.coverAnilistId)) ||
      byTitle.get(normalizeGuideText(guide.coverLookup)) ||
      null;

    let coverImage = sanitizeGuideImageUrl(coverEntry?.cover_image || "");
    let relationCount = Array.isArray(coverEntry?.relations)
      ? coverEntry.relations.length
      : 0;

    const steps = guide.steps.map((step) => {
      const cat = findCatalogMatch(step, byId, byTitle);
      if (!coverImage && cat?.cover_image) {
        coverImage = sanitizeGuideImageUrl(cat.cover_image);
      }

      const format = String(step.format || cat?.format || "TV").toUpperCase();
      const episodes =
        format === "MOVIE"
          ? 1
          : Number(cat?.episodes ?? step.episodes ?? 0);
      const durationMin =
        format === "MOVIE"
          ? Number(cat?.duration ?? step.durationMin ?? 0)
          : Number(step.durationMin ?? 0);
      const year = cat?.season_year ?? step.year ?? null;

      return {
        ...step,
        format,
        episodes,
        durationMin,
        year,
        inCatalog: Boolean(cat),
      };
    });

    const requiredSeriesEps = steps
      .filter((s) => s.required && s.format !== "MOVIE")
      .reduce((acc, s) => acc + (s.episodes || 0), 0);

    const requiredMovies = steps.filter(
      (s) => s.required && s.format === "MOVIE",
    ).length;

    const optionalCount = steps.filter((s) => !s.required).length;

    const searchKey = normalizeGuideText(
      [
        guide.title,
        guide.altSearch || "",
        ...steps.map((s) => `${s.title} ${s.matchTitle || ""}`),
      ].join(" "),
    );

    return {
      ...guide,
      coverImage,
      relationCount,
      steps,
      requiredSeriesEps,
      requiredMovies,
      optionalCount,
      searchKey,
    };
  });
}

function buildMarathonHref(guide) {
  const params = new URLSearchParams();
  params.set("anime", guide.title.slice(0, 60));
  if (guide.requiredSeriesEps > 0) {
    params.set("eps", String(guide.requiredSeriesEps));
  }
  return `index.html?${params.toString()}`;
}

function formatStepLength(step) {
  if (step.format === "MOVIE") {
    return step.durationMin > 0 ? `${step.durationMin} min` : "Película";
  }
  if (step.episodes > 0) {
    return `${step.episodes.toLocaleString("es-MX")} ep${step.episodes === 1 ? "" : "s"}`;
  }
  return "Por confirmar";
}

function formatGuideSummaryTotal(guide) {
  const parts = [];
  if (guide.requiredSeriesEps > 0) {
    parts.push(`${guide.requiredSeriesEps.toLocaleString("es-MX")} eps oblig.`);
  }
  if (guide.requiredMovies > 0) {
    parts.push(
      `${guide.requiredMovies} pel${guide.requiredMovies === 1 ? "ícula" : "ículas"} canon`,
    );
  }
  return parts.join(" + ") || `${guide.steps.length} pasos`;
}

function getFilteredGuides() {
  const q = normalizeGuideText(searchGuideQuery);
  return hydratedGuides.filter((guide) => {
    if (q && !guide.searchKey.includes(q)) return false;
    if (activeGuideFilter !== "all") {
      return guide.categories.includes(activeGuideFilter);
    }
    return true;
  });
}

function renderGuideCard(guide) {
  const initials = escapeGuideHtml(getGuideInitials(guide.title));
  const safeTitle = escapeGuideHtml(guide.title);
  const coverMarkup = guide.coverImage
    ? `<img class="guide-summary-cover" src="${escapeGuideHtml(guide.coverImage)}" alt="Portada de ${safeTitle}" width="52" height="74" loading="lazy" decoding="async" data-initials="${initials}" />`
    : `<div class="guide-summary-fallback" aria-hidden="true">${initials}</div>`;

  const tagsMarkup = guide.categories
    .map((cat) => {
      const label = CATEGORY_LABELS[cat] || cat;
      const accentClass = cat === "beginner" ? " is-accent" : "";
      return `<span class="guide-tag${accentClass}">${escapeGuideHtml(label)}</span>`;
    })
    .join("");

  const stepsMarkup = guide.steps
    .map((step, idx) => {
      const num = idx + 1;
      const optClass = step.required ? "" : " is-optional";
      const priorityClass = step.required ? " is-required" : "";
      const priorityLabel = step.required ? "Obligatorio" : "Opcional";
      const formatLabel = FORMAT_LABELS[step.format] || step.format;
      const lenLabel = formatStepLength(step);
      const yearLabel = step.year ? `<span>${escapeGuideHtml(step.year)}</span>` : "";
      const noteMarkup = step.note
        ? `<p class="guide-step-note">${escapeGuideHtml(step.note)}</p>`
        : "";

      return `
        <li class="guide-step${optClass}">
          <span class="guide-step-num" aria-hidden="true">${num}</span>
          <div class="guide-step-content">
            <div class="guide-step-head">
              <span class="guide-step-title">${escapeGuideHtml(step.title)}</span>
              <span class="guide-step-priority${priorityClass}">${priorityLabel}</span>
            </div>
            <div class="guide-step-meta">
              <span>${escapeGuideHtml(formatLabel)}</span>
              <span>${escapeGuideHtml(lenLabel)}</span>
              ${yearLabel}
            </div>
            ${noteMarkup}
          </div>
        </li>
      `;
    })
    .join("");

  const footerBits = [formatGuideSummaryTotal(guide)];
  if (guide.optionalCount > 0) {
    footerBits.push(
      `${guide.optionalCount} opcional${guide.optionalCount === 1 ? "" : "es"}`,
    );
  }
  if (guide.relationCount > 0) {
    footerBits.push(`${guide.relationCount} relacionadas en catálogo`);
  }

  const openAttr = guide.defaultOpen || searchGuideQuery.trim() ? " open" : "";
  const calcHref = escapeGuideHtml(buildMarathonHref(guide));

  return `
    <details class="guide-card"${openAttr}>
      <summary class="guide-summary">
        ${coverMarkup}
        <div class="guide-summary-main">
          <div class="guide-summary-title-row">
            <h2 class="guide-title">${safeTitle}</h2>
            <span class="guide-order-meta">${escapeGuideHtml(guide.orderLabel)}</span>
          </div>
          <div class="guide-tags-row">
            ${tagsMarkup}
            <span class="guide-summary-stats">${guide.steps.length} pasos · ${escapeGuideHtml(formatGuideSummaryTotal(guide))}</span>
          </div>
        </div>
        <svg
          class="guide-chevron"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </summary>

      <div class="guide-body">
        <ol class="guide-timeline" aria-label="Orden paso a paso de ${safeTitle}">
          ${stepsMarkup}
        </ol>

        <div class="guide-footer">
          <span class="guide-footer-note">${escapeGuideHtml(footerBits.join(" · "))}</span>
          <a href="${calcHref}" class="filler-calc-btn">Calcular maratón completo</a>
        </div>
      </div>
    </details>
  `;
}

function renderGuidesList() {
  const listEl = document.getElementById("guideList");
  const countEl = document.getElementById("guideCountLabel");
  if (!listEl) return;

  const filtered = getFilteredGuides();

  if (countEl) {
    const label = filtered.length === 1 ? "guía" : "guías";
    countEl.innerText = `${filtered.length} ${label}`;
  }

  if (!filtered.length) {
    listEl.innerHTML = `
      <div class="filler-state-box">
        <p>No se encontraron guías para esa búsqueda o filtro.</p>
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered.map(renderGuideCard).join("");

  // Fallback limpio si una portada externa falla al cargar
  listEl.querySelectorAll("img.guide-summary-cover").forEach((img) => {
    img.addEventListener(
      "error",
      () => {
        const fallback = document.createElement("div");
        fallback.className = "guide-summary-fallback";
        fallback.setAttribute("aria-hidden", "true");
        fallback.innerText = img.getAttribute("data-initials") || "A";
        img.replaceWith(fallback);
      },
      { once: true },
    );
  });
}

async function fetchGuideCatalogRows(client) {
  const ids = [
    ...new Set(
      FRANCHISE_GUIDES.flatMap((g) => [
        g.coverAnilistId,
        ...g.steps.map((s) => s.anilistId),
      ]).filter((id) => id != null),
    ),
  ];

  if (!ids.length) return [];

  const rows = [];
  for (let i = 0; i < ids.length; i += 100) {
    const chunk = ids.slice(i, i + 100);
    const { data, error } = await client
      .from("anime_catalog")
      .select(
        "anilist_id, title_romaji, title_english, format, episodes, duration, season_year, cover_image, relations",
      )
      .in("anilist_id", chunk);

    if (!error && Array.isArray(data)) {
      rows.push(...data);
    }
  }
  return rows;
}

document.addEventListener("DOMContentLoaded", async () => {
  const updatedEl = document.getElementById("guideUpdatedLabel");
  const searchInput = document.getElementById("guideSearchInput");
  const filterBtns = document.querySelectorAll("[data-guide-filter]");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      searchGuideQuery = searchInput.value;
      renderGuidesList();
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
      activeGuideFilter = btn.getAttribute("data-guide-filter") || "all";
      renderGuidesList();
    });
  });

  // Render inicial inmediato con respaldo curado para que nunca quede vacío
  hydratedGuides = hydrateGuidesFromCatalog([]);
  renderGuidesList();

  try {
    if (!window.supabase?.createClient) {
      if (updatedEl) {
        updatedEl.innerText = `${hydratedGuides.length} sagas disponibles`;
      }
      return;
    }

    const client = window.supabase.createClient(
      GUIDES_SUPABASE_URL,
      GUIDES_SUPABASE_ANON_KEY,
    );

    const catalogRows = await fetchGuideCatalogRows(client);
    hydratedGuides = hydrateGuidesFromCatalog(catalogRows);
    renderGuidesList();

    if (updatedEl) {
      updatedEl.innerText =
        catalogRows.length > 0
          ? `${hydratedGuides.length} sagas · portadas sincronizadas`
          : `${hydratedGuides.length} sagas disponibles`;
    }
  } catch {
    // Mantiene la estructura curada si Supabase no responde
    if (updatedEl) {
      updatedEl.innerText = `${hydratedGuides.length} sagas disponibles`;
    }
  }
});
