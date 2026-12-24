// ==========================================
// Calculadora Anime - CALCULADORA DE ANIME
// ==========================================

const translations = {
  es: {
    tabFull: "Detallada",
    tabSimple: "Sencilla",
    mainHeading: "Planea tu próximo maratón de anime",
    mainSub:
      "Calcula el tiempo de tu maratón, ajusta tu ritmo y crea una tarjeta para compartir.",
    topWeeklyTitle: "Top Semanal",
    calcHeader: "Anime Time",
    calcSub: "Calculadora & Rangos",
    calcSubSimple: "Cálculo Rápido",
    labelUser: "Tu apodo",
    labelOptional: "(opcional)",
    placeholderUser: "Ej. OtakuPro99, Carlos...",
    labelName: "Nombre del anime",
    placeholderName: "Ej. Naruto, Bleach...",
    labelFormat: "Formato / Duración",
    optStandard: "Serie Estándar (24 min/cap)",
    optShort: "Formato Corto (12 min/cap)",
    optMovie: "Película (120 min)",
    labelEps: "Número de capítulos",
    placeholderEps: "Ej. 12, 24...",
    labelPacing: "Capítulos por día que planeas ver",
    labelSkipText: "Saltar Openings y Endings (-3 min por cap)",
    labelSkipSub: "Optimiza la duración real de cada episodio",
    labelSkipFiller: "Sin relleno",
    labelSkipFillerSub:
      "Resta episodios de relleno usando nuestra guía verificada",
    fillerVerifiedHint: "Guía verificada: -{count} episodios de relleno",
    fillerVerifiedHintOne: "Guía verificada: -1 episodio de relleno",
    fillerNoGuideHint: "Sin guía de relleno verificada para este anime.",
    btnCalc: "Calcular Maratón",
    btnDownload: "Descargar Tarjeta para Redes",
    btnCopy: "Copiar Enlace",
    upcomingTitle: "Próximos Estrenos",
    seasonTitle: "Temporada Otoño",
    alertError: "Por favor, ingresa un número válido de capítulos.",
    alertCanvasError:
      "Hubo un error al generar la tarjeta. ¡Inténtalo de nuevo!",
    alertCopied: "¡Enlace y resultado copiado al portapapeles!",
    alertIgCopied:
      "¡Texto copiado al portapapeles! Pégalo en tu historia de Instagram junto con la imagen descargada.",
    shareText:
      "¡Calculé mi maratón de anime en Calculadora Anime! Checa cuánto tardaré:",
    acSearching: "Buscando en catálogo...",
    acNoResults:
      "No aparece en el catálogo. Puedes escribir tus capítulos abajo.",
    acUseManual: "Usar este nombre manualmente",
    acAiringTag: "En emisión",
    acEpsUnit: "caps",
    acMovieTag: "Película",
    acHintFilled: "Datos cargados desde AniList (puedes editarlos libremente).",
    acHintAiring:
      "Serie en emisión: ajusta manualmente los capítulos que planeas ver.",
  },
  en: {
    tabFull: "Detailed",
    tabSimple: "Simple",
    mainHeading: "Plan your next anime marathon",
    mainSub:
      "Estimate your marathon time, set your pace, and create a card to share.",
    topWeeklyTitle: "Weekly Top",
    calcHeader: "Anime Time",
    calcSub: "Calculator & Ranks",
    calcSubSimple: "Quick Calculator",
    labelUser: "Your nickname",
    labelOptional: "(optional)",
    placeholderUser: "E.g. OtakuPro99, Carlos...",
    labelName: "Anime name",
    placeholderName: "E.g. Naruto, Bleach...",
    labelFormat: "Format / Duration",
    optStandard: "Standard Series (24 min/ep)",
    optShort: "Short Format (12 min/ep)",
    optMovie: "Movie (120 min)",
    labelEps: "Number of episodes",
    placeholderEps: "E.g. 12, 24...",
    labelPacing: "Episodes per day you plan to watch",
    labelSkipText: "Skip Openings and Endings (-3 min per ep)",
    labelSkipSub: "Optimizes the actual runtime of each episode",
    labelSkipFiller: "Skip filler",
    labelSkipFillerSub:
      "Subtracts filler episodes using our verified filler guide",
    fillerVerifiedHint: "Verified guide: -{count} filler episodes",
    fillerVerifiedHintOne: "Verified guide: -1 filler episode",
    fillerNoGuideHint: "No verified filler guide for this anime.",
    btnCalc: "Calculate Marathon",
    btnDownload: "Download Card for Socials",
    btnCopy: "Copy Link",
    upcomingTitle: "Upcoming Releases",
    seasonTitle: "Autumn Season",
    alertError: "Please enter a valid number of episodes.",
    alertCanvasError:
      "An error occurred while generating the card. Please try again!",
    alertCopied: "Link and result copied to clipboard!",
    alertIgCopied:
      "Text copied! Now paste it into your Instagram Story along with the downloaded card image.",
    shareText:
      "I calculated my anime marathon on Calculadora Anime! Check how long it will take me:",
    acSearching: "Searching catalog...",
    acNoResults: "Not found in catalog. You can enter episodes manually below.",
    acUseManual: "Use this title manually",
    acAiringTag: "Airing",
    acEpsUnit: "eps",
    acMovieTag: "Movie",
    acHintFilled: "Loaded from AniList (feel free to edit any field).",
    acHintAiring:
      "Currently airing: adjust the episode count manually if needed.",
  },
  jp: {
    tabFull: "詳細",
    tabSimple: "かんたん",
    mainHeading: "次のアニメマラソンを計画しよう",
    mainSub: "視聴時間を計算し、ペースを設定して、共有カードを作成できます。",
    topWeeklyTitle: "週間トップ",
    calcHeader: "アニメタイム",
    calcSub: "電卓 ＆ ランク",
    calcSubSimple: "クイック計算",
    labelUser: "ニックネーム",
    labelOptional: "(任意)",
    placeholderUser: "例: オタクプロ99, 太郎...",
    labelName: "アニメ名",
    placeholderName: "例: ナルト, ブリーチ...",
    labelFormat: "フォーマット / 長さ",
    optStandard: "標準シリーズ (24分/話)",
    optShort: "短編形式 (12分/話)",
    optMovie: "映画 (120分)",
    labelEps: "話数",
    placeholderEps: "例: 12, 24...",
    labelPacing: "1日に見る予定の話数",
    labelSkipText: "OP・EDをスキップ (-3分/話)",
    labelSkipSub: "各話の正味視聴時間を最適化します",
    labelSkipFiller: "フィラーを除外",
    labelSkipFillerSub: "検証済みガイドを使ってフィラー話数を除外します",
    fillerVerifiedHint: "検証済みガイド: -{count}話のフィラーを除外",
    fillerVerifiedHintOne: "検証済みガイド: -1話のフィラーを除外",
    fillerNoGuideHint: "この作品の検証済みフィラーガイドはありません。",
    btnCalc: "マラソンを計算",
    btnDownload: "SNS用カードをダウンロード",
    btnCopy: "リンクをコピー",
    upcomingTitle: "今後のリリース",
    seasonTitle: "秋アニメ",
    alertError: "有効な話数を入力してください。",
    alertCanvasError:
      "カードの生成中にエラーが発生しました。もう一度お試しください！",
    alertCopied: "リンクと結果がクリップボードにコピーされました！",
    alertIgCopied:
      "テキストがコピーされました！Instagramのストーリーにカード画像と一緒に貼り付けてください。",
    shareText: "アニメポータル＆タイムでアニメのマラソン時間を計算しました！",
    acSearching: "カタログを検索中...",
    acNoResults: "見つかりませんでした。下の欄に直接話数を入力できます。",
    acUseManual: "このタイトルを手動で使用",
    acAiringTag: "放送中",
    acEpsUnit: "話",
    acMovieTag: "映画",
    acHintFilled: "AniListから自動入力しました（自由に変更できます）。",
    acHintAiring: "放送中の作品です。必要に応じて話数を調整してください。",
  },
};

const ANIME_FILLER_SUPABASE_URL = "https://mqikicgxjlgcixmajohz.supabase.co";
const ANIME_FILLER_SUPABASE_ANON_KEY =
  "sb_publishable_6fjmi5qFBWLY_lI1tAT7bg_dqWyU8zw";

let animeFillerSupabaseClient = null;
let activeCounterRaf = null;
let currentAnimeCalcMode = "full"; // "full" | "simple"
let acDebounceTimer = null;
let acAbortController = null;
let selectedAnimeAnilistId = null;
let selectedAnimeMalId = null;
let selectedAnimeTotalEps = null;
let selectedAnimeFillerEpisodes = null;
let fillerLookupRequestId = 0;
const animeFillerGuideCache = new Map();

function setAnimeCalcMode(mode) {
  currentAnimeCalcMode = mode === "simple" ? "simple" : "full";
  const isSimple = currentAnimeCalcMode === "simple";

  const tabFull = document.getElementById("tabAnimeFull");
  const tabSimple = document.getElementById("tabAnimeSimple");
  if (tabFull && tabSimple) {
    tabFull.classList.toggle("active", !isSimple);
    tabFull.setAttribute("aria-pressed", String(!isSimple));
    tabSimple.classList.toggle("active", isSimple);
    tabSimple.setAttribute("aria-pressed", String(isSimple));
  }

  const rowNames = document.getElementById("fieldRowNames");
  const groupFormat = document.getElementById("fieldGroupFormat");
  const skipCard = document.getElementById("fieldSkipCard");
  const skipFillerCard = document.getElementById("fieldSkipFillerCard");
  if (skipFillerCard) skipFillerCard.style.display = isSimple ? "none" : "";
  updateSkipFillerHintUI();

  if (rowNames) rowNames.style.display = isSimple ? "none" : "";
  if (groupFormat) groupFormat.style.display = isSimple ? "none" : "";
  if (skipCard) skipCard.style.display = isSimple ? "none" : "";
  if (isSimple) closeAnimeAutocomplete();

  const lang = document.getElementById("langSelect")?.value || "es";
  const t = translations[lang] || translations.es;
  const calcSub = document.getElementById("calcSubtitle");
  if (calcSub) {
    calcSub.innerText = isSimple ? t.calcSubSimple : t.calcSub;
  }

  const resultsBox = document.getElementById("resultsArea");
  if (resultsBox && resultsBox.style.display === "flex") {
    calculateAnime();
  }
}

// ==========================================
// AUTOCOMPLETADO INTELIGENTE CON ANILIST
// ==========================================
function closeAnimeAutocomplete() {
  const listEl = document.getElementById("animeAutocompleteList");
  const inputEl = document.getElementById("animeName");
  if (listEl) listEl.hidden = true;
  if (inputEl) inputEl.setAttribute("aria-expanded", "false");
}

function escapeHtmlSafe(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

async function searchAnimeSuggestions(queryText) {
  const listEl = document.getElementById("animeAutocompleteList");
  const inputEl = document.getElementById("animeName");
  if (!listEl || !inputEl) return;

  const lang = document.getElementById("langSelect")?.value || "es";
  const t = translations[lang] || translations.es;

  if (acAbortController) {
    acAbortController.abort();
  }
  acAbortController = new AbortController();

  listEl.innerHTML = `<div class="ac-status-msg">${escapeHtmlSafe(t.acSearching)}</div>`;
  listEl.hidden = false;
  inputEl.setAttribute("aria-expanded", "true");

  const gqlQuery = `
    query ($search: String) {
      Page(page: 1, perPage: 6) {
        media(search: $search, type: ANIME, sort: [SEARCH_MATCH, POPULARITY_DESC]) {
          id
          idMal
          format
          status
          episodes
          duration
          seasonYear
          title {
            romaji
            english
            native
          }
          coverImage {
            medium
          }
          nextAiringEpisode {
            episode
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
      signal: acAbortController.signal,
    });

    if (!res.ok) throw new Error("AniList HTTP error");
    const json = await res.json();
    const items = json?.data?.Page?.media || [];

    renderAnimeSuggestions(items, queryText);
  } catch (err) {
    if (err.name === "AbortError") return;
    listEl.innerHTML = `
      <div class="ac-status-msg">${escapeHtmlSafe(t.acNoResults)}</div>
      <button type="button" class="ac-manual-btn" id="acManualKeepBtn">
        ${escapeHtmlSafe(t.acUseManual)}
      </button>
    `;
    document
      .getElementById("acManualKeepBtn")
      ?.addEventListener("click", closeAnimeAutocomplete);
  }
}

function renderAnimeSuggestions(items, rawQuery) {
  const listEl = document.getElementById("animeAutocompleteList");
  if (!listEl) return;

  const lang = document.getElementById("langSelect")?.value || "es";
  const t = translations[lang] || translations.es;

  if (!items.length) {
    listEl.innerHTML = `
      <div class="ac-status-msg">${escapeHtmlSafe(t.acNoResults)}</div>
      <button type="button" class="ac-manual-btn" id="acManualKeepBtn">
        ${escapeHtmlSafe(t.acUseManual)} ("${escapeHtmlSafe(rawQuery)}")
      </button>
    `;
    document
      .getElementById("acManualKeepBtn")
      ?.addEventListener("click", closeAnimeAutocomplete);
    return;
  }

  const buttonsHtml = items
    .map((media, idx) => {
      const displayTitle =
        lang === "jp"
          ? media.title?.native || media.title?.romaji || media.title?.english
          : media.title?.english || media.title?.romaji || media.title?.native;

      const secondaryTitle =
        media.title?.romaji && media.title.romaji !== displayTitle
          ? ` · ${media.title.romaji}`
          : "";

      const airedSoFar = media.nextAiringEpisode?.episode
        ? Math.max(1, media.nextAiringEpisode.episode - 1)
        : null;

      let metaLabel = "";
      if (media.format === "MOVIE") {
        metaLabel = `${t.acMovieTag}${media.duration ? ` · ${media.duration} min` : ""}`;
      } else if (media.episodes) {
        metaLabel = `${media.episodes} ${t.acEpsUnit}`;
      } else if (media.status === "RELEASING") {
        metaLabel = airedSoFar
          ? `${t.acAiringTag} (${airedSoFar} ${t.acEpsUnit})`
          : t.acAiringTag;
      } else {
        metaLabel = media.format || "ANIME";
      }

      if (media.seasonYear) {
        metaLabel += ` · ${media.seasonYear}`;
      }

      const coverSrc = media.coverImage?.medium || "";

      return `
        <button type="button" class="ac-item" role="option" data-ac-idx="${idx}">
          ${coverSrc ? `<img src="${escapeHtmlSafe(coverSrc)}" alt="" class="ac-cover" loading="lazy" />` : ""}
          <span class="ac-info">
            <span class="ac-title">${escapeHtmlSafe(displayTitle)}${escapeHtmlSafe(secondaryTitle)}</span>
            <span class="ac-meta">${escapeHtmlSafe(metaLabel)}</span>
          </span>
        </button>
      `;
    })
    .join("");

  listEl.innerHTML = `${buttonsHtml}
    <button type="button" class="ac-manual-btn" id="acManualKeepBtn">
      ${escapeHtmlSafe(t.acUseManual)}
    </button>
  `;

  listEl.querySelectorAll(".ac-item").forEach((btn) => {
    btn.addEventListener("click", () => {
      const index = Number(btn.getAttribute("data-ac-idx"));
      const selected = items[index];
      if (selected) applyAnimeSelection(selected);
    });
  });

  document
    .getElementById("acManualKeepBtn")
    ?.addEventListener("click", closeAnimeAutocomplete);
}

function applyAnimeSelection(media) {
  selectedAnimeAnilistId = media.id || null;
  selectedAnimeMalId = media.idMal || null;
  selectedAnimeTotalEps = media.episodes || null;
  selectedAnimeFillerEpisodes = null;

  resetFillerControlState();

  const lang = document.getElementById("langSelect")?.value || "es";
  const t = translations[lang] || translations.es;

  const inputEl = document.getElementById("animeName");
  const epsEl = document.getElementById("episodeCount");
  const typeEl = document.getElementById("episodeType");
  const hintEl = document.getElementById("animeAutofillHint");

  const chosenTitle =
    lang === "jp"
      ? media.title?.native || media.title?.romaji || media.title?.english
      : media.title?.english || media.title?.romaji || media.title?.native;

  if (inputEl && chosenTitle) {
    inputEl.value = chosenTitle.slice(0, 60);
  }

  // Seleccionar formato automáticamente
  if (typeEl) {
    if (media.format === "MOVIE") {
      typeEl.value = "120";
    } else if (media.duration && media.duration <= 15) {
      typeEl.value = "12";
    } else {
      typeEl.value = "24";
    }
  }

  // Rellenar capítulos o emitir aviso si sigue en emisión
  const airedSoFar = media.nextAiringEpisode?.episode
    ? Math.max(1, media.nextAiringEpisode.episode - 1)
    : null;

  if (epsEl) {
    if (media.format === "MOVIE" && !media.episodes) {
      epsEl.value = 1;
    } else if (media.episodes) {
      epsEl.value = media.episodes;
    } else if (airedSoFar) {
      epsEl.value = airedSoFar;
    }
  }

  if (hintEl) {
    const isOngoingWithoutTotal =
      media.status === "RELEASING" && !media.episodes;
    hintEl.innerText = isOngoingWithoutTotal ? t.acHintAiring : t.acHintFilled;
    hintEl.hidden = false;
  }

  closeAnimeAutocomplete();
  loadVerifiedFillerForAnime(selectedAnimeAnilistId);
}

function initAnimeAutocomplete() {
  const inputEl = document.getElementById("animeName");
  const groupEl = inputEl?.closest(".autocomplete-group");
  if (!inputEl || !groupEl) return;

  inputEl.addEventListener("input", () => {
    const hintEl = document.getElementById("animeAutofillHint");
    if (hintEl) hintEl.hidden = true;

    selectedAnimeAnilistId = null;
    selectedAnimeMalId = null;
    selectedAnimeTotalEps = null;
    selectedAnimeFillerEpisodes = null;
    fillerLookupRequestId += 1;
    resetFillerControlState();

    const q = inputEl.value.trim();
    clearTimeout(acDebounceTimer);

    if (q.length < 2) {
      closeAnimeAutocomplete();
      return;
    }

    acDebounceTimer = setTimeout(() => {
      searchAnimeSuggestions(q);
    }, 320);
  });

  inputEl.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeAnimeAutocomplete();
    }
  });

  document.addEventListener("click", (e) => {
    if (!groupEl.contains(e.target)) {
      closeAnimeAutocomplete();
    }
  });
}

// ==========================================
// FILTRO DE RELLENO VERIFICADO (SUPABASE: anime_fillers)
// ==========================================
function getAnimeFillerSupabaseClient() {
  if (typeof publicSupabase !== "undefined" && publicSupabase) {
    return publicSupabase;
  }
  if (!animeFillerSupabaseClient && window.supabase?.createClient) {
    animeFillerSupabaseClient = window.supabase.createClient(
      ANIME_FILLER_SUPABASE_URL,
      ANIME_FILLER_SUPABASE_ANON_KEY,
    );
  }
  return animeFillerSupabaseClient;
}

function getFillerHintText(type, count = 0) {
  const lang = document.getElementById("langSelect")?.value || "es";
  const t = translations[lang] || translations.es;
  if (type === "verified") {
    if (count === 1) return t.fillerVerifiedHintOne;
    return t.fillerVerifiedHint.replace("{count}", String(count));
  }
  return t.fillerNoGuideHint;
}

function setSkipFillerDisabled(isDisabled) {
  const checkbox = document.getElementById("skipFiller");
  const card = document.getElementById("fieldSkipFillerCard");
  if (checkbox) {
    checkbox.disabled = isDisabled;
    if (isDisabled) checkbox.checked = false;
  }
  if (card) {
    card.classList.toggle("is-disabled", isDisabled);
  }
}

function resetFillerControlState() {
  const fillerHintEl = document.getElementById("fillerStatusHint");
  setSkipFillerDisabled(true);
  if (fillerHintEl) {
    fillerHintEl.hidden = true;
    fillerHintEl.classList.remove("is-muted");
    fillerHintEl.innerText = "";
  }
}

async function fetchVerifiedFillerByAnilistId(anilistId) {
  const numericId = Number(anilistId);
  if (!Number.isFinite(numericId) || numericId <= 0) return null;

  if (animeFillerGuideCache.has(numericId)) {
    return animeFillerGuideCache.get(numericId);
  }

  const client = getAnimeFillerSupabaseClient();
  if (!client) return null;

  const { data, error } = await client
    .from("anime_fillers")
    .select("anilist_id, filler_episodes, canon_episodes, total_episodes")
    .eq("anilist_id", numericId)
    .maybeSingle();

  if (error || !data || data.filler_episodes == null) {
    animeFillerGuideCache.set(numericId, null);
    return null;
  }

  const parsed = {
    anilistId: Number(data.anilist_id),
    fillerEpisodes: Math.max(0, Number(data.filler_episodes) || 0),
    canonEpisodes:
      data.canon_episodes != null
        ? Math.max(0, Number(data.canon_episodes))
        : null,
    totalEpisodes:
      data.total_episodes != null
        ? Math.max(0, Number(data.total_episodes))
        : null,
  };

  animeFillerGuideCache.set(numericId, parsed);
  return parsed;
}

async function loadVerifiedFillerForAnime(anilistId) {
  const reqId = ++fillerLookupRequestId;
  const fillerHintEl = document.getElementById("fillerStatusHint");

  if (!anilistId) {
    resetFillerControlState();
    return;
  }

  try {
    const guide = await fetchVerifiedFillerByAnilistId(anilistId);
    if (reqId !== fillerLookupRequestId) return;

    if (guide) {
      selectedAnimeFillerEpisodes = guide.fillerEpisodes;
      setSkipFillerDisabled(false);
      if (fillerHintEl) {
        fillerHintEl.hidden = true;
        fillerHintEl.classList.remove("is-muted");
        fillerHintEl.innerText = "";
      }
    } else {
      selectedAnimeFillerEpisodes = null;
      setSkipFillerDisabled(true);
      if (fillerHintEl && currentAnimeCalcMode !== "simple") {
        fillerHintEl.innerText = getFillerHintText("none");
        fillerHintEl.classList.add("is-muted");
        fillerHintEl.hidden = false;
      }
    }
  } catch {
    if (reqId !== fillerLookupRequestId) return;
    selectedAnimeFillerEpisodes = null;
    setSkipFillerDisabled(true);
    if (fillerHintEl && currentAnimeCalcMode !== "simple") {
      fillerHintEl.innerText = getFillerHintText("none");
      fillerHintEl.classList.add("is-muted");
      fillerHintEl.hidden = false;
    }
  }
}

function updateSkipFillerHintUI() {
  const checkbox = document.getElementById("skipFiller");
  const hintEl = document.getElementById("fillerStatusHint");
  if (!checkbox || !hintEl) return;

  if (currentAnimeCalcMode === "simple") {
    hintEl.hidden = true;
    return;
  }

  if (checkbox.checked && selectedAnimeFillerEpisodes != null) {
    hintEl.innerText = getFillerHintText(
      "verified",
      selectedAnimeFillerEpisodes,
    );
    hintEl.classList.remove("is-muted");
    hintEl.hidden = false;
  } else if (selectedAnimeFillerEpisodes != null) {
    hintEl.hidden = true;
    hintEl.classList.remove("is-muted");
    hintEl.innerText = "";
  } else if (selectedAnimeAnilistId != null) {
    hintEl.innerText = getFillerHintText("none");
    hintEl.classList.add("is-muted");
    hintEl.hidden = false;
  } else {
    hintEl.hidden = true;
    hintEl.innerText = "";
  }
}

function initSkipFillerToggle() {
  const checkbox = document.getElementById("skipFiller");
  if (!checkbox) return;

  setSkipFillerDisabled(true);

  checkbox.addEventListener("change", () => {
    if (checkbox.checked && selectedAnimeFillerEpisodes == null) {
      checkbox.checked = false;
      return;
    }

    updateSkipFillerHintUI();

    const resultsBox = document.getElementById("resultsArea");
    if (resultsBox && resultsBox.style.display === "flex") {
      calculateAnime();
    }
  });
}

function animateTimeCounter(targetHours, targetMinutes) {
  const hoursEl = document.getElementById("resHoursCounter");
  const minsEl = document.getElementById("resMinutesCounter");
  if (!hoursEl || !minsEl) return;

  if (activeCounterRaf) {
    cancelAnimationFrame(activeCounterRaf);
    activeCounterRaf = null;
  }

  const prefersReduced =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (prefersReduced) {
    hoursEl.innerText = String(targetHours);
    minsEl.innerText = String(targetMinutes).padStart(2, "0");
    return;
  }

  const durationMs = 680;
  const startTime = performance.now();

  function step(now) {
    const elapsed = now - startTime;
    const progress = Math.min(1, elapsed / durationMs);
    const eased = 1 - Math.pow(1 - progress, 3);

    const currentH = Math.round(targetHours * eased);
    const currentM = Math.round(targetMinutes * eased);

    hoursEl.innerText = String(currentH);
    minsEl.innerText = String(currentM).padStart(2, "0");

    if (progress < 1) {
      activeCounterRaf = requestAnimationFrame(step);
    } else {
      hoursEl.innerText = String(targetHours);
      minsEl.innerText = String(targetMinutes).padStart(2, "0");
      activeCounterRaf = null;
    }
  }

  activeCounterRaf = requestAnimationFrame(step);
}

function updateRewardTelemetryUI(
  lang,
  eps,
  epsPerDay,
  daysNeeded,
  targetDateStr,
) {
  const modePill = document.getElementById("rewardModePill");
  const subjectLabel = document.getElementById("rewardSubjectLabel");
  const timeLabel = document.getElementById("rewardTimeLabel");
  const hoursUnit = document.getElementById("resHoursUnit");
  const minsUnit = document.getElementById("resMinutesUnit");

  const telLabelEps = document.getElementById("telLabelEps");
  const telLabelPace = document.getElementById("telLabelPace");
  const telLabelDays = document.getElementById("telLabelDays");
  const telLabelDate = document.getElementById("telLabelDate");

  const statEps = document.getElementById("resStatEpisodes");
  const statPace = document.getElementById("resStatPace");
  const statDays = document.getElementById("resStatDays");
  const statDate = document.getElementById("resStatDate");

  const paceTitle = document.getElementById("paceMeterTitle");
  const paceTag = document.getElementById("paceMeterTag");
  const segments = document.querySelectorAll("#paceSegmentsBar span");

  if (lang === "en") {
    if (modePill) modePill.innerText = "ANIME TIME / MARATHON";
    if (subjectLabel) subjectLabel.innerText = "MARATHON TARGET";
    if (timeLabel) timeLabel.innerText = "TOTAL WATCH TIME";
    if (hoursUnit) hoursUnit.innerText = "HRS";
    if (minsUnit) minsUnit.innerText = "MIN";
    if (telLabelEps) telLabelEps.innerText = "EPISODES";
    if (telLabelPace) telLabelPace.innerText = "DAILY PACE";
    if (telLabelDays) telLabelDays.innerText = "EST. DURATION";
    if (telLabelDate) telLabelDate.innerText = "FINISH DATE";
    if (statEps) statEps.innerText = `${eps} eps`;
    if (statPace) statPace.innerText = `${epsPerDay} eps/day`;
    if (statDays) statDays.innerText = `~${daysNeeded} days`;
    if (paceTitle) paceTitle.innerText = "DAILY PACE INTENSITY";
    if (paceTag) paceTag.innerText = `${epsPerDay} / 25 EPS PER DAY`;
  } else if (lang === "jp") {
    if (modePill) modePill.innerText = "ANIME TIME / マラソン";
    if (subjectLabel) subjectLabel.innerText = "マラソン目標";
    if (timeLabel) timeLabel.innerText = "合計視聴時間";
    if (hoursUnit) hoursUnit.innerText = "時間";
    if (minsUnit) minsUnit.innerText = "分";
    if (telLabelEps) telLabelEps.innerText = "総話数";
    if (telLabelPace) telLabelPace.innerText = "1日のペース";
    if (telLabelDays) telLabelDays.innerText = "所要日数";
    if (telLabelDate) telLabelDate.innerText = "完了予定日";
    if (statEps) statEps.innerText = `${eps}話`;
    if (statPace) statPace.innerText = `1日${epsPerDay}話`;
    if (statDays) statDays.innerText = `約${daysNeeded}日`;
    if (paceTitle) paceTitle.innerText = "視聴ペース強度";
    if (paceTag) paceTag.innerText = `${epsPerDay} / 25 話・日`;
  } else {
    if (modePill) modePill.innerText = "ANIME TIME / MARATÓN";
    if (subjectLabel) subjectLabel.innerText = "OBJETIVO DE MARATÓN";
    if (timeLabel) timeLabel.innerText = "TIEMPO TOTAL DE VISUALIZACIÓN";
    if (hoursUnit) hoursUnit.innerText = "HRS";
    if (minsUnit) minsUnit.innerText = "MIN";
    if (telLabelEps) telLabelEps.innerText = "EPISODIOS";
    if (telLabelPace) telLabelPace.innerText = "RITMO DIARIO";
    if (telLabelDays) telLabelDays.innerText = "DURACIÓN";
    if (telLabelDate) telLabelDate.innerText = "META ESTIMADA";
    if (statEps) statEps.innerText = `${eps} caps`;
    if (statPace) statPace.innerText = `${epsPerDay} caps/día`;
    if (statDays) statDays.innerText = `~${daysNeeded} días`;
    if (paceTitle) paceTitle.innerText = "INTENSIDAD DE RITMO DIARIO";
    if (paceTag) paceTag.innerText = `${epsPerDay} / 25 CAPS POR DÍA`;
  }

  if (statDate) statDate.innerText = targetDateStr;

  const activeBlocks = Math.max(
    1,
    Math.min(10, Math.round((epsPerDay / 25) * 10)),
  );
  segments.forEach((seg, idx) => {
    seg.classList.toggle("is-active", idx < activeBlocks);
  });
}

function calculateAnime() {
  closeAnimeAutocomplete();
  const lang = document.getElementById("langSelect").value;
  const isSimple = currentAnimeCalcMode === "simple";

  const userAlias = isSimple
    ? ""
    : document.getElementById("userName").value.trim().slice(0, 20);
  const animeInput = isSimple
    ? ""
    : document.getElementById("animeName").value.trim().slice(0, 60);
  const animeName =
    animeInput ||
    (lang === "en"
      ? "Your anime"
      : lang === "jp"
        ? "あなたのアニメ"
        : "Tu anime");

  let durationPerEp = isSimple
    ? 24
    : parseInt(document.getElementById("episodeType").value, 10);

  const epInputEl = document.getElementById("episodeCount");
  let eps = parseInt(epInputEl.value, 10);
  if (eps > 50000) {
    eps = 50000;
    epInputEl.value = 50000;
  }

  const skipFillerChecked =
    !isSimple &&
    Boolean(document.getElementById("skipFiller")?.checked) &&
    selectedAnimeFillerEpisodes != null;

  const effectiveTotalEps = skipFillerChecked
    ? Math.max(0, eps - selectedAnimeFillerEpisodes)
    : eps;

  const watchedEl = document.getElementById("watchedEpisodes");
  let watchedEps = parseInt(watchedEl?.value, 10) || 0;
  if (watchedEps < 0) watchedEps = 0;
  if (watchedEps > effectiveTotalEps) watchedEps = effectiveTotalEps;
  if (watchedEl && Number(watchedEl.value) !== watchedEps) {
    watchedEl.value = watchedEps;
  }
  const remainingEps = Math.max(0, effectiveTotalEps - watchedEps);

  const epsPerDay = parseInt(document.getElementById("pacingRange").value, 10);
  const skipOpEd = isSimple
    ? false
    : document.getElementById("skipOpenings").checked;

  if (skipOpEd && durationPerEp > 12) {
    durationPerEp -= 3;
  }

  const alertMsg = translations[lang]
    ? translations[lang].alertError
    : "Por favor, ingresa un número válido de capítulos.";

  if (isNaN(eps) || eps <= 0) {
    alert(alertMsg);
    return;
  }

  const totalMinutes = remainingEps * durationPerEp;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const daysNeeded =
    remainingEps === 0 ? 0 : Math.ceil(remainingEps / epsPerDay);

  const today = new Date();
  today.setDate(today.getDate() + daysNeeded);
  const optionsDate = { year: "numeric", month: "long", day: "numeric" };
  const localeString =
    lang === "en" ? "en-US" : lang === "jp" ? "ja-JP" : "es-ES";
  const targetDateStr = today.toLocaleDateString(localeString, optionsDate);

  let rank = "Principiante de Shonen";
  if (lang === "en") {
    rank = "Shonen Beginner";
    if (eps > 50) rank = "Expert Marathoner";
    if (eps > 150) rank = "Legendary Otaku";
    if (eps > 300) rank = "God of Anime & Leisure";
  } else if (lang === "jp") {
    rank = "初心者アニメファン";
    if (eps > 50) rank = "エキスパート・マラソン";
    if (eps > 150) rank = "伝説のオタク";
    if (eps > 300) rank = "アニメの神様";
  } else {
    if (eps > 50) rank = "Maratonista Experto";
    if (eps > 150) rank = "Otaku Legendario";
    if (eps > 300) rank = "Dios del Anime y el Ocio";
  }

  const prefix = userAlias
    ? lang === "jp"
      ? `${userAlias}さん — `
      : `${userAlias} — `
    : "";

  const subjectBlock = document.querySelector(".reward-hero-subject");
  if (subjectBlock) {
    subjectBlock.style.display = isSimple ? "none" : "";
  }

  if (lang === "en") {
    document.getElementById("resTitle").innerText = `${prefix}${animeName}`;
    document.getElementById("resTotalTime").innerText =
      `Total time: ${hours} hrs ${minutes} min`;
    document.getElementById("resDaysToFinish").innerText =
      `${daysNeeded} days approx. (${epsPerDay} eps/day) — Finish: ${targetDateStr}`;
    document.getElementById("resBadge").innerText = `Rank: ${rank}`;
  } else if (lang === "jp") {
    document.getElementById("resTitle").innerText = `${prefix}${animeName}`;
    document.getElementById("resTotalTime").innerText =
      `合計時間: ${hours}時間 ${minutes}分`;
    document.getElementById("resDaysToFinish").innerText =
      `約${daysNeeded}日 (1日${epsPerDay}話) — 完了予定: ${targetDateStr}`;
    document.getElementById("resBadge").innerText = `ランク: ${rank}`;
  } else {
    document.getElementById("resTitle").innerText = `${prefix}${animeName}`;
    document.getElementById("resTotalTime").innerText =
      `Tiempo total: ${hours} hrs ${minutes} min`;
    document.getElementById("resDaysToFinish").innerText =
      `Aprox. ${daysNeeded} días (${epsPerDay} caps/día) — Fin: ${targetDateStr}`;
    document.getElementById("resBadge").innerText = `Rango: ${rank}`;
  }

  updateRewardTelemetryUI(
    lang,
    remainingEps,
    epsPerDay,
    daysNeeded,
    targetDateStr,
  );

  const resultsBox = document.getElementById("resultsArea");
  const rankWrapper = document.getElementById("rewardRankWrapper");

  resultsBox.classList.remove("is-entering");
  if (rankWrapper) rankWrapper.classList.remove("rank-ignite");

  resultsBox.style.display = "flex";
  void resultsBox.offsetWidth;

  resultsBox.classList.add("is-entering");
  if (rankWrapper) rankWrapper.classList.add("rank-ignite");

  animateTimeCounter(hours, minutes);

  if (typeof revealSupportCard === "function") {
    revealSupportCard("supportCardAnime");
  }
}

function downloadResultCard() {
  const lang = document.getElementById("langSelect").value;
  const errMsg = translations[lang]
    ? translations[lang].alertCanvasError
    : "Hubo un error al generar la tarjeta.";
  downloadPassCard("resultsArea", "mi-maraton-anime.png", errMsg, "anime");
}

function shareOnSocial(platform) {
  const lang = document.getElementById("langSelect").value;
  const t = translations[lang];

  const btnMap = {
    whatsapp: "btnShareWhatsApp",
    twitter: "btnShareTwitter",
    facebook: "btnShareFacebook",
    instagram: "btnShareInstagram",
    copy: "btnCopyLink",
  };
  const targetBtn = document.getElementById(btnMap[platform]);
  if (targetBtn) {
    targetBtn.classList.add("is-confirmed");
    setTimeout(() => targetBtn.classList.remove("is-confirmed"), 900);
  }

  const lines = [];
  if (currentAnimeCalcMode !== "simple") {
    lines.push(document.getElementById("resTitle").innerText);
  }
  lines.push(
    document.getElementById("resTotalTime").innerText,
    document.getElementById("resDaysToFinish").innerText,
    document.getElementById("resBadge").innerText,
  );

  sharePassOnSocial(platform, {
    intro: t.shareText,
    lines,
    alertIg: t.alertIgCopied,
    alertCopy: t.alertCopied,
  });
}

function preloadAnimeFromQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const animeParam = (params.get("anime") || "").trim();
  const epsParam = parseInt(params.get("eps") || "", 10);
  const totalParam = parseInt(params.get("total") || "", 10);
  const canonParam = parseInt(params.get("canon") || "", 10);
  const malParam = parseInt(params.get("mal") || "", 10);
  const skipFillerParam = params.get("skipFiller") === "1";

  if (!animeParam && Number.isNaN(epsParam)) return;

  const animeInput = document.getElementById("animeName");
  const epInput = document.getElementById("episodeCount");
  const skipFillerEl = document.getElementById("skipFiller");
  const fillerHintEl = document.getElementById("fillerStatusHint");
  const autofillHintEl = document.getElementById("animeAutofillHint");

  if (animeInput && animeParam) {
    animeInput.value = animeParam.slice(0, 60);
  }

  if (!Number.isNaN(malParam) && malParam > 0) {
    selectedAnimeMalId = malParam;
  }
  if (!Number.isNaN(totalParam) && totalParam > 0) {
    selectedAnimeTotalEps = totalParam;
  }

  if (
    skipFillerParam &&
    skipFillerEl &&
    !Number.isNaN(totalParam) &&
    totalParam > 0 &&
    !Number.isNaN(canonParam) &&
    canonParam >= 0 &&
    canonParam <= totalParam
  ) {
    const skipped = Math.max(0, totalParam - canonParam);
    selectedAnimeFillerEpisodes = skipped;
    if (epInput) {
      epInput.value = Math.min(50000, totalParam);
    }
    setSkipFillerDisabled(false);
    skipFillerEl.checked = true;
    updateSkipFillerHintUI();
  } else {
    if (epInput && !Number.isNaN(epsParam) && epsParam > 0) {
      epInput.value = Math.min(50000, epsParam);
    }
    if (autofillHintEl && animeParam && !Number.isNaN(epsParam) && epsParam > 0) {
      autofillHintEl.innerText =
        "Datos precargados desde la Guía de Relleno (puedes editarlos libremente).";
      autofillHintEl.hidden = false;
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  initAnimeAutocomplete();
  initSkipFillerToggle();
  preloadAnimeFromQueryParams();

  const epInput = document.getElementById("episodeCount");
  if (epInput) {
    epInput.addEventListener("input", () => {
      if (Number(epInput.value) > 50000) epInput.value = 50000;
    });
  }

  const langSelect = document.getElementById("langSelect");
  if (!langSelect) return;

  langSelect.addEventListener("change", (e) => {
    const t = translations[e.target.value];
    if (!t) return;

    const tabFull = document.getElementById("tabAnimeFull");
    const tabSimple = document.getElementById("tabAnimeSimple");
    if (tabFull) tabFull.innerText = t.tabFull;
    if (tabSimple) tabSimple.innerText = t.tabSimple;

    document.getElementById("mainHeading").innerText = t.mainHeading;
    document.getElementById("mainSubtitle").innerText = t.mainSub;
    document.getElementById("topWeeklyHeading").innerText = t.topWeeklyTitle;
    document.getElementById("upcomingHeading").innerText = t.upcomingTitle;
    document.getElementById("seasonPill").innerText = t.seasonTitle;
    document.getElementById("calcTitle").innerText = t.calcHeader;
    document.getElementById("calcSubtitle").innerText =
      currentAnimeCalcMode === "simple" ? t.calcSubSimple : t.calcSub;

    document.getElementById("labelUserField").innerHTML =
      `${t.labelUser} <span class="label-optional">${t.labelOptional}</span>`;
    document.getElementById("labelAnimeField").innerText = t.labelName;
    document.getElementById("labelEpsField").innerText = t.labelEps;
    document.getElementById("labelFormatField").innerText = t.labelFormat;
    document.getElementById("labelPacingField").innerText = t.labelPacing;

    document.getElementById("labelSkip").innerText = t.labelSkipText;
    document.getElementById("labelSkipSub").innerText = t.labelSkipSub;
    const labelSkipFillerEl = document.getElementById("labelSkipFiller");
    const labelSkipFillerSubEl = document.getElementById("labelSkipFillerSub");
    if (labelSkipFillerEl) labelSkipFillerEl.innerText = t.labelSkipFiller;
    if (labelSkipFillerSubEl)
      labelSkipFillerSubEl.innerText = t.labelSkipFillerSub;
    updateSkipFillerHintUI();

    document.getElementById("userName").placeholder = t.placeholderUser;
    document.getElementById("animeName").placeholder = t.placeholderName;
    document.getElementById("episodeCount").placeholder = t.placeholderEps;

    document.getElementById("btnCalculateText").innerText = t.btnCalc;
    document.getElementById("btnDownloadText").innerText = t.btnDownload;

    const copyTextEl = document.getElementById("btnCopyLinkText");
    if (copyTextEl) {
      copyTextEl.innerText = t.btnCopy;
    } else {
      document.getElementById("btnCopyLink").innerText = t.btnCopy;
    }

    const options = document.getElementById("episodeType").options;
    if (options.length >= 3) {
      options[0].text = t.optStandard;
      options[1].text = t.optShort;
      options[2].text = t.optMovie;
    }

    if (document.getElementById("resultsArea").style.display === "flex") {
      calculateAnime();
    }
  });
});
