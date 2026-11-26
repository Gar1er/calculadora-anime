// ==========================================
// Calculadora Anime - CALCULADORA DE ANIME
// ==========================================

const translations = {
  es: {
    mainHeading: "Calcula cuánto tardarás en terminar tu próximo anime",
    mainSub:
      "Tu centro de control y cálculo otaku definitivo. Define tus episodios, ritmo diario y descarga tu pase personalizado.",
    topWeeklyTitle: "Top Semanal",
    calcHeader: "Anime Time",
    calcSub: "Calculadora & Rangos",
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
  },
  en: {
    mainHeading: "Calculate how long it will take to finish your next anime",
    mainSub:
      "Your ultimate otaku calculation center. Set your episodes, daily pace, and download your custom marathon pass.",
    topWeeklyTitle: "Weekly Top",
    calcHeader: "Anime Time",
    calcSub: "Calculator & Ranks",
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
  },
  jp: {
    mainHeading: "次のアニメを見終えるまでの時間を計算しよう",
    mainSub:
      "究極のオタク視聴時間計算ツール。話数と1日の視聴ペースを設定して、専用パスをダウンロードできます。",
    topWeeklyTitle: "週間トップ",
    calcHeader: "アニメタイム",
    calcSub: "電卓 ＆ ランク",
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
  },
};

function calculateAnime() {
  const lang = document.getElementById("langSelect").value;
  const userAlias = document
    .getElementById("userName")
    .value.trim()
    .slice(0, 20);
  const animeInput = document
    .getElementById("animeName")
    .value.trim()
    .slice(0, 60);
  const animeName =
    animeInput ||
    (lang === "en"
      ? "Your anime"
      : lang === "jp"
        ? "あなたのアニメ"
        : "Tu anime");

  let durationPerEp = parseInt(
    document.getElementById("episodeType").value,
    10,
  );
  const epInputEl = document.getElementById("episodeCount");
  let eps = parseInt(epInputEl.value, 10);
  if (eps > 50000) {
    eps = 50000;
    epInputEl.value = 50000;
  }

  const epsPerDay = parseInt(document.getElementById("pacingRange").value, 10);
  const skipOpEd = document.getElementById("skipOpenings").checked;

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

  const totalMinutes = eps * durationPerEp;
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const daysNeeded = Math.ceil(eps / epsPerDay);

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

  document.getElementById("resultsArea").style.display = "flex";
}

function downloadResultCard() {
  const lang = document.getElementById("langSelect").value;
  const errMsg = translations[lang]
    ? translations[lang].alertCanvasError
    : "Hubo un error al generar la tarjeta.";
  downloadPassCard("resultsArea", "mi-maraton-anime.png", errMsg);
}

function shareOnSocial(platform) {
  const lang = document.getElementById("langSelect").value;
  const t = translations[lang];

  sharePassOnSocial(platform, {
    intro: t.shareText,
    lines: [
      document.getElementById("resTitle").innerText,
      document.getElementById("resTotalTime").innerText,
      document.getElementById("resDaysToFinish").innerText,
      document.getElementById("resBadge").innerText,
    ],
    alertIg: t.alertIgCopied,
    alertCopy: t.alertCopied,
  });
}

document.addEventListener("DOMContentLoaded", () => {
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

    document.getElementById("mainHeading").innerText = t.mainHeading;
    document.getElementById("mainSubtitle").innerText = t.mainSub;
    document.getElementById("topWeeklyHeading").innerText = t.topWeeklyTitle;
    document.getElementById("upcomingHeading").innerText = t.upcomingTitle;
    document.getElementById("seasonPill").innerText = t.seasonTitle;
    document.getElementById("calcTitle").innerText = t.calcHeader;
    document.getElementById("calcSubtitle").innerText = t.calcSub;

    document.getElementById("labelUserField").innerHTML =
      `${t.labelUser} <span class="label-optional">${t.labelOptional}</span>`;
    document.getElementById("labelAnimeField").innerText = t.labelName;
    document.getElementById("labelEpsField").innerText = t.labelEps;
    document.getElementById("labelFormatField").innerText = t.labelFormat;
    document.getElementById("labelPacingField").innerText = t.labelPacing;

    document.getElementById("labelSkip").innerText = t.labelSkipText;
    document.getElementById("labelSkipSub").innerText = t.labelSkipSub;

    document.getElementById("userName").placeholder = t.placeholderUser;
    document.getElementById("animeName").placeholder = t.placeholderName;
    document.getElementById("episodeCount").placeholder = t.placeholderEps;

    document.getElementById("btnCalculateText").innerText = t.btnCalc;
    document.getElementById("btnDownloadText").innerText = t.btnDownload;
    document.getElementById("btnCopyLink").innerText = t.btnCopy;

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
