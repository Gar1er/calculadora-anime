// ==========================================
// Calculadora Anime - NÚCLEO COMPARTIDO
// ==========================================

const CANONICAL_ORIGIN = "https://calculadoraanime.com";
const GA_MEASUREMENT_ID = "G-P6GEYPVNPW";

// Respaldo por si alguna página secundaria no tiene el snippet en <head>
function initGoogleAnalytics() {
  window.dataLayer = window.dataLayer || [];
  window.gtag =
    window.gtag ||
    function () {
      window.dataLayer.push(arguments);
    };

  if (
    document.querySelector(
      `script[src*="googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}"]`,
    ) ||
    window.__gaInitialized
  ) {
    return;
  }
  window.__gaInitialized = true;

  window.gtag("js", new Date());
  window.gtag("config", GA_MEASUREMENT_ID);

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  document.head.appendChild(script);
}

// Envía eventos personalizados a Google Analytics 4
function trackAnalyticsEvent(eventName, params = {}) {
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, params);
  }
}

// Registra interacciones principales (calcular, descargar tarjeta, compartir, votar, apoyar)
function initInteractionTracking() {
  document.addEventListener("click", (e) => {
    const target = e.target.closest("button, a");
    if (!target) return;

    if (target.id === "btnCalculateMain" || target.id === "btnCalculateManga") {
      trackAnalyticsEvent("calculate_marathon", {
        calculator_type: target.id === "btnCalculateManga" ? "manga" : "anime",
      });
    } else if (target.id === "btnDownloadCard") {
      trackAnalyticsEvent("download_pass_card", {
        page: window.location.pathname,
      });
    } else if (target.classList.contains("btn-social")) {
      trackAnalyticsEvent("share_result", {
        network: target.id || "social",
        page: window.location.pathname,
      });
    } else if (target.classList.contains("js-paypal-donate-btn")) {
      trackAnalyticsEvent("click_support_kofi", {
        location: target.id || "card",
      });
    } else if (
      target.closest("#liveRankingList") ||
      target.classList.contains("vote-btn")
    ) {
      trackAnalyticsEvent("vote_weekly_anime");
    }
  });
}

// Configuración centralizada de donaciones voluntarias (Ko-fi / PayPal)
const PAYPAL_DONATION_CONFIG = {
  donationUrl: "https://ko-fi.com/calculadoraanime",
  pendingMessage:
    "El enlace oficial de apoyo se habilitará muy pronto. ¡Gracias por querer apoyar CalculadoraAnime!",
};

let supportRevealTimer = null;

// Revela la tarjeta de donación después de mostrar resultados válidos (sin duplicar)
function revealSupportCard(cardId) {
  const card = document.getElementById(cardId);
  if (!card) return;

  if (supportRevealTimer) {
    clearTimeout(supportRevealTimer);
    supportRevealTimer = null;
  }

  supportRevealTimer = setTimeout(() => {
    card.hidden = false;
    card.classList.remove("is-revealed");
    void card.offsetWidth;
    card.classList.add("is-revealed");
  }, 320);
}

// Vincula todos los botones y enlaces de apoyo con la configuración centralizada
function initPayPalDonationLinks() {
  const donateTriggers = document.querySelectorAll(".js-paypal-donate-btn");
  if (!donateTriggers.length) return;

  const isConfigured =
    PAYPAL_DONATION_CONFIG.donationUrl &&
    PAYPAL_DONATION_CONFIG.donationUrl !== "PLACEHOLDER_PAYPAL_DONATION_URL" &&
    /^https:\/\/(www\.)?(ko-fi\.com|paypal\.(com|me))\//i.test(
      PAYPAL_DONATION_CONFIG.donationUrl,
    );

  donateTriggers.forEach((el) => {
    if (isConfigured) {
      el.setAttribute("href", PAYPAL_DONATION_CONFIG.donationUrl);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer nofollow");
    } else {
      el.setAttribute("href", "#paypal-config-pending");
      el.removeAttribute("target");
      el.addEventListener("click", (e) => {
        e.preventDefault();
        alert(PAYPAL_DONATION_CONFIG.pendingMessage);
      });
    }
  });
}

// Construye una tarjeta editorial independiente: la interfaz y sus botones nunca aparecen en el PNG.
function escapeCardText(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}

function readCardText(id, fallback = "—") {
  const node = document.getElementById(id);
  return node ? node.textContent.trim() || fallback : fallback;
}

function makeExportCard(kind, format) {
  const isManga = kind === "manga";
  const width = 432;
  const height = format === "story" ? 768 : 540;
  const nickname =
    document.getElementById("userName")?.value.trim() || "MI RETO OTAKU";
  const title = readCardText("resTitle", isManga ? "Mi lectura" : "Mi maratón");
  const rank = readCardText("resBadge", "Rango sin definir");
  const hours = readCardText(
    isManga ? "resMangaHoursCounter" : "resHoursCounter",
    "0",
  );
  const minutes = readCardText(
    isManga ? "resMangaMinutesCounter" : "resMinutesCounter",
    "00",
  );
  const total = readCardText("resTotalTime", "Tiempo estimado");
  const eyebrow = isManga
    ? "MANGA TIME / READING LOG"
    : "ANIME TIME / WATCH LOG";
  const mainLabel = isManga ? "TIEMPO DE LECTURA" : "TIEMPO DE MARATÓN";
  const stats = isManga
    ? [
        [
          readCardText("mStatLabelChaps", "CAPÍTULOS"),
          readCardText("mStatValChaps"),
        ],
        [
          readCardText("mStatLabelVols", "TOMOS APROX."),
          readCardText("mStatValVols"),
        ],
        [
          readCardText("mStatLabelPace", "RITMO DIARIO"),
          readCardText("mStatValPace"),
        ],
        [
          readCardText("mStatLabelDays", "DÍAS APROX."),
          readCardText("mStatValDays"),
        ],
        [
          readCardText("mStatLabelDate", "META ESTIMADA"),
          readCardText("mStatValDate"),
        ],
      ]
    : [
        [
          readCardText("telLabelEps", "EPISODIOS"),
          readCardText("resStatEpisodes"),
        ],
        [
          readCardText("telLabelPace", "RITMO DIARIO"),
          readCardText("resStatPace"),
        ],
        [readCardText("telLabelDays", "DURACIÓN"), readCardText("resStatDays")],
        [
          readCardText("telLabelDate", "META ESTIMADA"),
          readCardText("resStatDate"),
        ],
      ];

  const card = document.createElement("div");
  card.setAttribute("aria-hidden", "true");
  card.style.cssText = `
    position:fixed;left:-10000px;top:0;width:${width}px;height:${height}px;
    box-sizing:border-box;overflow:hidden;padding:${format === "story" ? 34 : 22}px;display:flex;flex-direction:column;
    color:#f4f1ec;background:#17191e;font-family:Inter,Arial,sans-serif;
    border:1px solid #343840;
  `;
  const statsMarkup = stats
    .map(
      ([label, value], index) => `
    <div style="min-width:0;padding:${format === "story" ? 13 : 8}px 10px;background:${index === stats.length - 1 ? "#30241f" : "#22252c"};border:1px solid ${index === stats.length - 1 ? "#8b492f" : "#383c45"};">
      <div style="font-size:9px;line-height:1.25;letter-spacing:1px;color:#a9adb5;font-weight:800;margin-bottom:4px;">${escapeCardText(label)}</div>
      <div style="font-size:${String(value).length > 14 ? 13 : format === "story" ? 19 : 16}px;line-height:1.2;color:${index === stats.length - 1 ? "#ff784b" : "#f4f1ec"};font-weight:800;overflow-wrap:anywhere;">${escapeCardText(value)}</div>
    </div>`,
    )
    .join("");

  card.innerHTML = `
    <div style="height:4px;width:100%;background:#ff7045;margin-bottom:${format === "story" ? 24 : 13}px;"></div>
    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:${format === "story" ? 28 : 13}px;">
      <div>
        <div style="font-size:${format === "story" ? 17 : 15}px;font-weight:900;letter-spacing:1.2px;">CALCULADORA <span style="color:#ff7045;">ANIME</span></div>
        <div style="font-size:9px;letter-spacing:2px;color:#9da2ac;margin-top:5px;">${eyebrow}</div>
      </div>
      <div style="max-width:46%;padding:8px 10px;border:1px solid #a85637;color:#ff916c;font-size:10px;font-weight:800;letter-spacing:.5px;text-align:center;">${escapeCardText(rank)}</div>
    </div>
    <div style="font-size:9px;color:#ff865e;letter-spacing:2px;font-weight:800;margin-bottom:6px;">${escapeCardText(nickname)}</div>
    <div style="font-size:${title.length > 26 ? (format === "story" ? 24 : 20) : format === "story" ? 31 : 25}px;line-height:1.05;font-weight:900;letter-spacing:-.8px;overflow-wrap:anywhere;margin-bottom:${format === "story" ? 24 : 13}px;">${escapeCardText(title)}</div>
    <div style="padding:${format === "story" ? 20 : 12}px 16px;background:#20232a;border:1px solid #3b404a;position:relative;margin-bottom:${format === "story" ? 18 : 10}px;">
      <div style="font-size:9px;color:#a9adb5;letter-spacing:1.7px;font-weight:800;margin-bottom:13px;">${mainLabel}</div>
      <div style="display:flex;align-items:baseline;gap:8px;white-space:nowrap;">
        <span style="font-size:${String(hours).length > 5 ? 38 : format === "story" ? 54 : 44}px;line-height:1;font-weight:900;letter-spacing:-2px;color:#fff;">${escapeCardText(hours)}</span>
        <span style="font-size:12px;color:#ff8057;font-weight:900;">HRS</span>
        <span style="font-size:36px;color:#777d88;font-weight:300;">:</span>
        <span style="font-size:${format === "story" ? 48 : 40}px;line-height:1;font-weight:900;letter-spacing:-2px;color:#fff;">${escapeCardText(minutes)}</span>
        <span style="font-size:12px;color:#ff8057;font-weight:900;">MIN</span>
      </div>
      <div style="font-size:10px;color:#a9adb5;margin-top:12px;">${escapeCardText(total)}</div>
    </div>
    <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;">${statsMarkup}</div>
    <div style="flex:1;min-height:12px;"></div>
    <div style="display:flex;justify-content:space-between;align-items:center;border-top:1px solid #3a3e46;padding-top:13px;gap:8px;">
      <span style="font-size:9px;letter-spacing:1.5px;color:#a9adb5;font-weight:800;">TU SIGUIENTE MARATÓN EMPIEZA AQUÍ</span>
      <span style="font-size:10px;color:#ff8057;font-weight:900;">calculadoraanime.com</span>
    </div>
  `;
  document.body.appendChild(card);
  return { card, width, height };
}

async function downloadPassCard(boxId, filename, errorMsg, kind) {
  const resultsBox = document.getElementById(boxId);
  if (!resultsBox) return;

  const format = document.getElementById("cardFormatSelect")?.value || "post";
  const { card, width, height } = makeExportCard(kind, format);
  try {
    const canvas = await html2canvas(card, {
      backgroundColor: "#17191e",
      scale: 2.5,
      width,
      height,
      windowWidth: width,
      windowHeight: height,
      logging: false,
    });
    const link = document.createElement("a");
    const suffix = format === "story" ? "historia" : "post";
    link.download = (filename || "mi-pase-otaku.png").replace(
      /\.png$/i,
      `-${suffix}.png`,
    );
    link.href = canvas.toDataURL("image/png");
    link.click();
  } catch (err) {
    console.error("Error al generar la tarjeta:", err);
    alert(errorMsg || "Hubo un error al generar la tarjeta.");
  } finally {
    card.remove();
  }
}

function getCanonicalShareUrl() {
  const path = window.location.pathname || "/";
  if (path.endsWith("/manga.html")) {
    return `${CANONICAL_ORIGIN}/manga.html`;
  }
  return `${CANONICAL_ORIGIN}/`;
}

// Compartir resultados en redes sociales o portapapeles
function sharePassOnSocial(platform, payload) {
  const pageUrl = getCanonicalShareUrl();
  const message = `${payload.intro}\n${payload.lines.join("\n")}\n${pageUrl}`;

  if (platform === "whatsapp") {
    window.open(
      `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  } else if (platform === "twitter") {
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(message)}`,
      "_blank",
    );
  } else if (platform === "facebook") {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(pageUrl)}`,
      "_blank",
    );
  } else if (platform === "instagram") {
    navigator.clipboard.writeText(message).then(() => {
      alert(payload.alertIg);
    });
  } else if (platform === "copy") {
    navigator.clipboard.writeText(message).then(() => {
      alert(payload.alertCopy);
    });
  }
}

// Inicialización global (Analytics + Banner de Cookies + Enlaces de apoyo)
initGoogleAnalytics();

document.addEventListener("DOMContentLoaded", () => {
  initPayPalDonationLinks();
  initInteractionTracking();

  const banner = document.getElementById("cookieBanner");
  const acceptBtn = document.getElementById("acceptCookiesBtn");

  if (banner && acceptBtn && !localStorage.getItem("apt_cookies_accepted")) {
    banner.hidden = false;
    acceptBtn.addEventListener("click", () => {
      localStorage.setItem("apt_cookies_accepted", "true");
      banner.hidden = true;
    });
  }
});

// ==========================================
// MENÚ HAMBURGUESA MÓVIL
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  const menuBtn = document.getElementById("mobileMenuBtn");
  const drawer = document.getElementById("mobileNavDrawer");
  if (!menuBtn || !drawer) return;

  function setMenuOpen(isOpen) {
    menuBtn.setAttribute("aria-expanded", String(isOpen));
    menuBtn.setAttribute(
      "aria-label",
      isOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación",
    );
    drawer.hidden = !isOpen;
  }

  menuBtn.addEventListener("click", () => {
    const isExpanded = menuBtn.getAttribute("aria-expanded") === "true";
    setMenuOpen(!isExpanded);
  });

  drawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMenuOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !drawer.hidden) {
      setMenuOpen(false);
      menuBtn.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth >= 768 && !drawer.hidden) {
      setMenuOpen(false);
    }
  });
});

// ==========================================
// MENÚ DESPLEGABLE DE HERRAMIENTAS (DESKTOP)
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  const moreBtn = document.getElementById("desktopMoreBtn");
  const moreMenu = document.getElementById("desktopMoreMenu");
  if (!moreBtn || !moreMenu) return;

  function setMoreOpen(isOpen) {
    moreBtn.setAttribute("aria-expanded", String(isOpen));
    moreMenu.hidden = !isOpen;
  }

  moreBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isExpanded = moreBtn.getAttribute("aria-expanded") === "true";
    setMoreOpen(!isExpanded);
  });

  moreMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setMoreOpen(false));
  });

  document.addEventListener("click", (e) => {
    if (!moreMenu.hidden && !e.target.closest(".desktop-more-wrap")) {
      setMoreOpen(false);
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !moreMenu.hidden) {
      setMoreOpen(false);
      moreBtn.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth < 768 && !moreMenu.hidden) {
      setMoreOpen(false);
    }
  });
});
