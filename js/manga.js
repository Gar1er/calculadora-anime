// ==========================================
// Calculadora Anime - CALCULADORA DE MANGA
// ==========================================

const mangaFormats = {
  weekly: { minsPerCap: 7.5, capsPerVol: 10 },
  biweekly: { minsPerCap: 14, capsPerVol: 7 },
  monthly: { minsPerCap: 22, capsPerVol: 4 },
  "4koma": { minsPerCap: 2, capsPerVol: 18 },
  oneshot: { minsPerCap: 32, capsPerVol: 1 },
};

const mangaTranslations = {
  es: {
    mainHeading: "Calcula cuánto tardarás en leer tu próximo manga",
    mainSub:
      "Calcula por capítulos o tomos según su publicación (semanal, quincenal, mensual o 4-koma) y obtén tu fecha exacta de finalización.",
    calcHeader: "Manga Time",
    calcSub: "Lectura por Capítulos & Tomos",
    labelUser: "Tu apodo",
    labelOptional: "(opcional)",
    placeholderUser: "Ej. LectorOtaku, Carlos...",
    labelManga: "Nombre del manga",
    placeholderManga: "Ej. Berserk, One Piece...",
    labelQty: "Cantidad",
    placeholderQty: "Ej. 10, 100...",
    labelUnit: "Medir por",
    optChapters: "Capítulos individuales",
    optVolumes: "Tomos / Volúmenes",
    labelPubType: "Tipo de publicación (páginas por capítulo)",
    optWeekly: "Semanal (15–20 págs · ~7.5 min/cap — One Piece, JJK)",
    optBiweekly:
      "Quincenal (25–35 págs · ~14 min/cap — Spy x Family, Dandadan)",
    optMonthly: "Mensual (40–60 págs · ~22 min/cap — Berserk, Vinland Saga)",
    opt4Koma: "Tiras 4-koma (4–8 págs · ~2 min/cap — Bocchi the Rock!, K-On!)",
    optOneshot: "One-shot / Especial (45–80+ págs · ~32 min/cap)",
    labelPacing: "Capítulos por día que planeas leer",
    labelFastRead: "Lectura ágil / Mucha acción (-20% de tiempo)",
    labelFastReadSub: "Ideal para combates dinámicos con poco texto",
    btnCalc: "Calcular Lectura",
    btnDownload: "Descargar Tarjeta para Redes",
    btnCopy: "Copiar Enlace",
    alertError: "Por favor, ingresa una cantidad válida.",
    alertCanvasError:
      "Hubo un error al generar la tarjeta. ¡Inténtalo de nuevo!",
    alertCopied: "¡Enlace y resultado copiado al portapapeles!",
    alertIgCopied:
      "¡Texto copiado al portapapeles! Pégalo en tu historia de Instagram junto con la imagen descargada.",
    shareText: "¡Calculé mi maratón de lectura de manga en Calculadora Anime!",
  },
  en: {
    mainHeading: "Calculate how long it will take to read your next manga",
    mainSub:
      "Calculate by chapters or volumes based on release schedule (weekly, biweekly, monthly, or 4-koma) and get your exact finish date.",
    calcHeader: "Manga Time",
    calcSub: "Chapters & Volumes Calculator",
    labelUser: "Your nickname",
    labelOptional: "(optional)",
    placeholderUser: "E.g. MangaReader, Alex...",
    labelManga: "Manga title",
    placeholderManga: "E.g. Berserk, One Piece...",
    labelQty: "Amount",
    placeholderQty: "E.g. 10, 100...",
    labelUnit: "Measure by",
    optChapters: "Individual chapters",
    optVolumes: "Volumes / Tankōbon",
    labelPubType: "Publication type (pages per chapter)",
    optWeekly: "Weekly (15–20 pages · ~7.5 min/ch — One Piece, JJK)",
    optBiweekly: "Biweekly (25–35 pages · ~14 min/ch — Spy x Family, Dandadan)",
    optMonthly: "Monthly (40–60 pages · ~22 min/ch — Berserk, Vinland Saga)",
    opt4Koma: "4-koma strips (4–8 pages · ~2 min/ch — Bocchi the Rock!, K-On!)",
    optOneshot: "One-shot / Special (45–80+ pages · ~32 min/ch)",
    labelPacing: "Chapters per day you plan to read",
    labelFastRead: "Fast reading / Action-heavy (-20% time)",
    labelFastReadSub: "Ideal for dynamic fights with light dialogue",
    btnCalc: "Calculate Reading Time",
    btnDownload: "Download Card for Socials",
    btnCopy: "Copy Link",
    alertError: "Please enter a valid number.",
    alertCanvasError:
      "An error occurred while generating the card. Please try again!",
    alertCopied: "Link and result copied to clipboard!",
    alertIgCopied:
      "Text copied! Paste it into your Instagram Story along with the downloaded card.",
    shareText: "I calculated my manga reading marathon on Calculadora Anime!",
  },
  jp: {
    mainHeading: "次の漫画を読み終えるまでの時間を計算しよう",
    mainSub:
      "週刊・隔週・月刊・4コマの掲載ペースに合わせて、話数または単行本（巻数）から読了予定日を計算します。",
    calcHeader: "マンガタイム",
    calcSub: "話数 ＆ 巻数計算機",
    labelUser: "ニックネーム",
    labelOptional: "(任意)",
    placeholderUser: "例: 漫画好き, 太郎...",
    labelManga: "漫画タイトル",
    placeholderManga: "例: ベルセルク, ワンピース...",
    labelQty: "数量",
    placeholderQty: "例: 10, 100...",
    labelUnit: "計算単位",
    optChapters: "話数で計算",
    optVolumes: "単行本（巻数）で計算",
    labelPubType: "掲載ペース（1話あたりのページ数）",
    optWeekly: "週刊 (15〜20頁 · 約7.5分/話 — ワンピース, 呪術廻戦)",
    optBiweekly: "隔週 (25〜35頁 · 約14分/話 — SPY×FAMILY, ダンダダン)",
    optMonthly: "月刊 (40〜60頁 · 約22分/話 — ベルセルク, ヴィンランド・サガ)",
    opt4Koma: "4コマ漫画 (4〜8頁 · 約2分/話 — ぼっち・ざ・ろっく！)",
    optOneshot: "読切・特別編 (45〜80頁以上 · 約32分/話)",
    labelPacing: "1日に読む予定の話数",
    labelFastRead: "スピード読書 / アクション中心 (-20%短縮)",
    labelFastReadSub: "セリフが少なめのバトル作品に最適",
    btnCalc: "読書時間を計算",
    btnDownload: "SNS用カードをダウンロード",
    btnCopy: "リンクをコピー",
    alertError: "有効な数値を入力してください。",
    alertCanvasError:
      "カードの生成中にエラーが発生しました。もう一度お試しください！",
    alertCopied: "リンクと結果がクリップボードにコピーされました！",
    alertIgCopied:
      "テキストがコピーされました！Instagramのストーリーに画像と一緒に貼り付けてください。",
    shareText: "アニメポータル＆タイムで漫画の読書時間を計算しました！",
  },
};

const mangaPubBadges = {
  es: {
    weekly: "Semanal",
    biweekly: "Quincenal",
    monthly: "Mensual",
    "4koma": "Tiras 4-koma",
    oneshot: "One-shot / Especial",
  },
  en: {
    weekly: "Weekly",
    biweekly: "Biweekly",
    monthly: "Monthly",
    "4koma": "4-koma strips",
    oneshot: "One-shot / Special",
  },
  jp: {
    weekly: "週刊",
    biweekly: "隔週",
    monthly: "月刊",
    "4koma": "4コマ漫画",
    oneshot: "読切・特別編",
  },
};

let mangaCounterRaf = null;

function animateMangaTimeCounter(targetHours, targetMinutes) {
  const hoursEl = document.getElementById("resMangaHoursCounter");
  const minsEl = document.getElementById("resMangaMinutesCounter");
  if (!hoursEl || !minsEl) return;

  if (mangaCounterRaf) {
    cancelAnimationFrame(mangaCounterRaf);
    mangaCounterRaf = null;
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

    hoursEl.innerText = String(Math.round(targetHours * eased));
    minsEl.innerText = String(Math.round(targetMinutes * eased)).padStart(
      2,
      "0",
    );

    if (progress < 1) {
      mangaCounterRaf = requestAnimationFrame(step);
    } else {
      hoursEl.innerText = String(targetHours);
      minsEl.innerText = String(targetMinutes).padStart(2, "0");
      mangaCounterRaf = null;
    }
  }

  mangaCounterRaf = requestAnimationFrame(step);
}

function updateMangaPassTelemetry({
  lang,
  pubKey,
  isFast,
  totalChapters,
  totalVolumes,
  chapsPerDay,
  daysNeeded,
  targetDateStr,
  rankTier,
}) {
  const rankWrapper = document.getElementById("mangaRankBadgeWrapper");
  if (rankWrapper) {
    rankWrapper.setAttribute("data-rank-tier", String(rankTier));
  }

  const pubMap = mangaPubBadges[lang] || mangaPubBadges.es;
  const pubName = pubMap[pubKey] || pubMap.weekly;

  const passTag = document.getElementById("mangaPassTag");
  const subjectKicker = document.getElementById("mangaSubjectKicker");
  const pubTypeText = document.getElementById("resPubTypeText");
  const fastChip = document.getElementById("resFastModeChip");
  const fastText = document.getElementById("resFastModeText");
  const timeLabel = document.getElementById("mangaTimeSectionLabel");
  const hoursUnit = document.getElementById("resMangaHoursUnit");
  const minsUnit = document.getElementById("resMangaMinutesUnit");

  const lblChaps = document.getElementById("mStatLabelChaps");
  const lblVols = document.getElementById("mStatLabelVols");
  const lblPace = document.getElementById("mStatLabelPace");
  const lblDays = document.getElementById("mStatLabelDays");
  const lblDate = document.getElementById("mStatLabelDate");

  const valChaps = document.getElementById("mStatValChaps");
  const valVols = document.getElementById("mStatValVols");
  const valPace = document.getElementById("mStatValPace");
  const valDays = document.getElementById("mStatValDays");
  const valDate = document.getElementById("mStatValDate");

  if (lang === "en") {
    if (passTag) passTag.innerText = "MANGA TIME / READING PASS";
    if (subjectKicker) subjectKicker.innerText = "READING LOG";
    if (pubTypeText) pubTypeText.innerText = `Format: ${pubName}`;
    if (fastText) fastText.innerText = "Fast reading (-20%)";
    if (timeLabel) timeLabel.innerText = "TOTAL READING TIME";
    if (hoursUnit) hoursUnit.innerText = "HRS";
    if (minsUnit) minsUnit.innerText = "MIN";
    if (lblChaps) lblChaps.innerText = "TOTAL CHAPTERS";
    if (lblVols) lblVols.innerText = "EST. VOLUMES";
    if (lblPace) lblPace.innerText = "DAILY PACE";
    if (lblDays) lblDays.innerText = "EST. DAYS";
    if (lblDate) lblDate.innerText = "ESTIMATED FINISH DATE";
    if (valChaps) valChaps.innerText = `${totalChapters} ch`;
    if (valVols) valVols.innerText = `~${totalVolumes} vols`;
    if (valPace) valPace.innerText = `${chapsPerDay} ch/day`;
    if (valDays) valDays.innerText = `~${daysNeeded} days`;
  } else if (lang === "jp") {
    if (passTag) passTag.innerText = "MANGA TIME / 読書パス";
    if (subjectKicker) subjectKicker.innerText = "読書記録データ";
    if (pubTypeText) pubTypeText.innerText = `掲載形式: ${pubName}`;
    if (fastText) fastText.innerText = "スピード読書 (-20%)";
    if (timeLabel) timeLabel.innerText = "合計読書時間";
    if (hoursUnit) hoursUnit.innerText = "時間";
    if (minsUnit) minsUnit.innerText = "分";
    if (lblChaps) lblChaps.innerText = "合計話数";
    if (lblVols) lblVols.innerText = "換算巻数（目安）";
    if (lblPace) lblPace.innerText = "1日のペース";
    if (lblDays) lblDays.innerText = "所要日数（目安）";
    if (lblDate) lblDate.innerText = "読了予定日";
    if (valChaps) valChaps.innerText = `${totalChapters}話`;
    if (valVols) valVols.innerText = `約${totalVolumes}巻`;
    if (valPace) valPace.innerText = `1日${chapsPerDay}話`;
    if (valDays) valDays.innerText = `約${daysNeeded}日`;
  } else {
    if (passTag) passTag.innerText = "MANGA TIME / READING PASS";
    if (subjectKicker) subjectKicker.innerText = "REGISTRO DE LECTURA";
    if (pubTypeText) pubTypeText.innerText = `Publicación: ${pubName}`;
    if (fastText) fastText.innerText = "Lectura ágil (-20%)";
    if (timeLabel) timeLabel.innerText = "TIEMPO TOTAL DE LECTURA";
    if (hoursUnit) hoursUnit.innerText = "HRS";
    if (minsUnit) minsUnit.innerText = "MIN";
    if (lblChaps) lblChaps.innerText = "CAPÍTULOS";
    if (lblVols) lblVols.innerText = "TOMOS APROX.";
    if (lblPace) lblPace.innerText = "RITMO DIARIO";
    if (lblDays) lblDays.innerText = "DÍAS APROX.";
    if (lblDate) lblDate.innerText = "FECHA ESTIMADA DE FINALIZACIÓN";
    if (valChaps) valChaps.innerText = `${totalChapters} caps`;
    if (valVols) valVols.innerText = `~${totalVolumes} tomos`;
    if (valPace) valPace.innerText = `${chapsPerDay} caps/día`;
    if (valDays) valDays.innerText = `~${daysNeeded} días`;
  }

  if (valDate) valDate.innerText = targetDateStr;
  if (fastChip) fastChip.hidden = !isFast;
}

function calculateManga() {
  const lang = document.getElementById("langSelect").value;
  const userAlias = document
    .getElementById("userName")
    .value.trim()
    .slice(0, 20);
  const mangaInput = document
    .getElementById("mangaName")
    .value.trim()
    .slice(0, 60);
  const mangaName =
    mangaInput ||
    (lang === "en"
      ? "Your manga"
      : lang === "jp"
        ? "あなたの漫画"
        : "Tu manga");

  const mangaCountEl = document.getElementById("mangaCount");
  let rawCount = parseInt(mangaCountEl.value, 10);
  if (rawCount > 50000) {
    rawCount = 50000;
    mangaCountEl.value = 50000;
  }

  const unit = document.getElementById("mangaUnit").value;
  const pubKey = document.getElementById("pubType").value;
  const chapsPerDay = parseInt(
    document.getElementById("mangaPacingRange").value,
    10,
  );
  const isFast = document.getElementById("fastReading").checked;

  const alertMsg = mangaTranslations[lang]
    ? mangaTranslations[lang].alertError
    : "Por favor, ingresa una cantidad válida.";

  if (isNaN(rawCount) || rawCount <= 0) {
    alert(alertMsg);
    return;
  }

  const formatData = mangaFormats[pubKey] || mangaFormats.weekly;
  let totalChapters = 0;
  let totalVolumes = 0;

  if (unit === "volumes") {
    totalVolumes = rawCount;
    totalChapters = rawCount * formatData.capsPerVol;
  } else {
    totalChapters = rawCount;
    totalVolumes = Math.max(
      1,
      Math.round((rawCount / formatData.capsPerVol) * 10) / 10,
    );
  }

  let minsPerCap = formatData.minsPerCap;
  if (isFast) minsPerCap *= 0.8;

  const totalMinutes = Math.round(totalChapters * minsPerCap);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const daysNeeded = Math.ceil(totalChapters / chapsPerDay);

  const today = new Date();
  today.setDate(today.getDate() + daysNeeded);
  const optionsDate = { year: "numeric", month: "long", day: "numeric" };
  const localeString =
    lang === "en" ? "en-US" : lang === "jp" ? "ja-JP" : "es-ES";
  const targetDateStr = today.toLocaleDateString(localeString, optionsDate);

  let rank = "Lector Casual";
  let rankTier = 1;
  if (lang === "en") {
    rank = "Casual Reader";
    if (totalChapters > 50) {
      rank = "Volume Devourer";
      rankTier = 2;
    }
    if (totalChapters > 150) {
      rank = "Otaku Librarian";
      rankTier = 3;
    }
    if (totalChapters > 300) {
      rank = "Tankōbon Sage";
      rankTier = 4;
    }
  } else if (lang === "jp") {
    rank = "カジュアル読者";
    if (totalChapters > 50) {
      rank = "単行本ハンター";
      rankTier = 2;
    }
    if (totalChapters > 150) {
      rank = "オタク司書";
      rankTier = 3;
    }
    if (totalChapters > 300) {
      rank = "単行本の賢者";
      rankTier = 4;
    }
  } else {
    if (totalChapters > 50) {
      rank = "Devorador de Tomos";
      rankTier = 2;
    }
    if (totalChapters > 150) {
      rank = "Bibliotecario Otaku";
      rankTier = 3;
    }
    if (totalChapters > 300) {
      rank = "Sabio del Tankōbon";
      rankTier = 4;
    }
  }

  const prefix = userAlias
    ? lang === "jp"
      ? `${userAlias}さん — `
      : `${userAlias} — `
    : "";

  if (lang === "en") {
    document.getElementById("resTitle").innerText = `${prefix}${mangaName}`;
    document.getElementById("resTotalTime").innerText =
      `Total time: ${hours} hrs ${minutes} min`;
    document.getElementById("resEquivalence").innerText =
      `Total: ${totalChapters} chapters (~${totalVolumes} volumes)`;
    document.getElementById("resDaysToFinish").innerText =
      `${daysNeeded} days approx. (${chapsPerDay} ch/day) — Finish: ${targetDateStr}`;
    document.getElementById("resBadge").innerText = `Rank: ${rank}`;
  } else if (lang === "jp") {
    document.getElementById("resTitle").innerText = `${prefix}${mangaName}`;
    document.getElementById("resTotalTime").innerText =
      `合計時間: ${hours}時間 ${minutes}分`;
    document.getElementById("resEquivalence").innerText =
      `合計: ${totalChapters}話 (約${totalVolumes}巻)`;
    document.getElementById("resDaysToFinish").innerText =
      `約${daysNeeded}日 (1日${chapsPerDay}話) — 読了予定: ${targetDateStr}`;
    document.getElementById("resBadge").innerText = `ランク: ${rank}`;
  } else {
    document.getElementById("resTitle").innerText = `${prefix}${mangaName}`;
    document.getElementById("resTotalTime").innerText =
      `Tiempo total: ${hours} hrs ${minutes} min`;
    document.getElementById("resEquivalence").innerText =
      `Total: ${totalChapters} capítulos (~${totalVolumes} tomos)`;
    document.getElementById("resDaysToFinish").innerText =
      `Aprox. ${daysNeeded} días (${chapsPerDay} caps/día) — Fin: ${targetDateStr}`;
    document.getElementById("resBadge").innerText = `Rango: ${rank}`;
  }

  updateMangaPassTelemetry({
    lang,
    pubKey,
    isFast,
    totalChapters,
    totalVolumes,
    chapsPerDay,
    daysNeeded,
    targetDateStr,
    rankTier,
  });

  const resultsBox = document.getElementById("resultsArea");
  const rankWrapper = document.getElementById("mangaRankBadgeWrapper");

  resultsBox.classList.remove("is-entering");
  if (rankWrapper) rankWrapper.classList.remove("rank-reveal");

  resultsBox.style.display = "flex";
  void resultsBox.offsetWidth;

  resultsBox.classList.add("is-entering");
  if (rankWrapper) rankWrapper.classList.add("rank-reveal");

  animateMangaTimeCounter(hours, minutes);

  if (typeof revealSupportCard === "function") {
    revealSupportCard("supportCardManga");
  }
}

function downloadMangaCard() {
  const lang = document.getElementById("langSelect").value;
  const errMsg = mangaTranslations[lang]
    ? mangaTranslations[lang].alertCanvasError
    : "Hubo un error al generar la tarjeta.";
  downloadPassCard("resultsArea", "mi-lectura-manga.png", errMsg, "manga");
}

function shareMangaOnSocial(platform) {
  const lang = document.getElementById("langSelect").value;
  const t = mangaTranslations[lang];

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

  sharePassOnSocial(platform, {
    intro: t.shareText,
    lines: [
      document.getElementById("resTitle").innerText,
      document.getElementById("resTotalTime").innerText,
      document.getElementById("resEquivalence").innerText,
      document.getElementById("resDaysToFinish").innerText,
      document.getElementById("resBadge").innerText,
    ],
    alertIg: t.alertIgCopied,
    alertCopy: t.alertCopied,
  });
}

document.addEventListener("DOMContentLoaded", () => {
  const mangaCountInput = document.getElementById("mangaCount");
  if (mangaCountInput) {
    mangaCountInput.addEventListener("input", () => {
      if (Number(mangaCountInput.value) > 50000) mangaCountInput.value = 50000;
    });
  }

  const langSelect = document.getElementById("langSelect");
  if (!langSelect) return;

  langSelect.addEventListener("change", (e) => {
    const t = mangaTranslations[e.target.value];
    if (!t) return;

    document.getElementById("mainHeading").innerText = t.mainHeading;
    document.getElementById("mainSubtitle").innerText = t.mainSub;
    document.getElementById("calcTitle").innerText = t.calcHeader;
    document.getElementById("calcSubtitle").innerText = t.calcSub;

    document.getElementById("labelUserField").innerHTML =
      `${t.labelUser} <span class="label-optional">${t.labelOptional}</span>`;
    document.getElementById("labelMangaField").innerText = t.labelManga;
    document.getElementById("labelQtyField").innerText = t.labelQty;
    document.getElementById("labelUnitField").innerText = t.labelUnit;
    document.getElementById("labelPubTypeField").innerText = t.labelPubType;
    document.getElementById("labelPacingField").innerText = t.labelPacing;

    document.getElementById("labelFastRead").innerText = t.labelFastRead;
    document.getElementById("labelFastReadSub").innerText = t.labelFastReadSub;

    document.getElementById("userName").placeholder = t.placeholderUser;
    document.getElementById("mangaName").placeholder = t.placeholderManga;
    document.getElementById("mangaCount").placeholder = t.placeholderQty;

    document.getElementById("btnCalculateText").innerText = t.btnCalc;
    document.getElementById("btnDownloadText").innerText = t.btnDownload;

    const copyTextEl = document.getElementById("btnCopyLinkText");
    if (copyTextEl) {
      copyTextEl.innerText = t.btnCopy;
    } else {
      document.getElementById("btnCopyLink").innerText = t.btnCopy;
    }

    const unitOpts = document.getElementById("mangaUnit").options;
    if (unitOpts.length >= 2) {
      unitOpts[0].text = t.optChapters;
      unitOpts[1].text = t.optVolumes;
    }

    const pubOpts = document.getElementById("pubType").options;
    if (pubOpts.length >= 5) {
      pubOpts[0].text = t.optWeekly;
      pubOpts[1].text = t.optBiweekly;
      pubOpts[2].text = t.optMonthly;
      pubOpts[3].text = t.opt4Koma;
      pubOpts[4].text = t.optOneshot;
    }

    if (document.getElementById("resultsArea").style.display === "flex") {
      calculateManga();
    }
  });
});
