// ==========================================
// Calculadora Anime - NÚCLEO COMPARTIDO
// ==========================================

// Configuración centralizada de donaciones voluntarias (Ko-fi / PayPal)
const PAYPAL_DONATION_CONFIG = {
  donationUrl: "https://ko-fi.com/calculadoraanime", // <-- Pon aquí tu usuario exacto de Ko-fi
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
    /^https:\/\/(www\.)?paypal\.(com|me)\//i.test(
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

// Descarga cualquier tarjeta de resultados (#resultsArea) como PNG limpio
function downloadPassCard(boxId, filename, errorMsg) {
  const resultsBox = document.getElementById(boxId);
  const downloadBtn = document.getElementById("btnDownloadCard");
  const shareBar = resultsBox
    ? resultsBox.querySelector(".social-share-bar")
    : null;
  const supportCard = resultsBox
    ? resultsBox.querySelector(".support-reward-card")
    : null;
  const wasSupportVisible = supportCard ? !supportCard.hidden : false;

  if (!resultsBox) return;

  if (downloadBtn) downloadBtn.style.display = "none";
  if (shareBar) shareBar.style.display = "none";
  if (supportCard) supportCard.hidden = true;

  html2canvas(resultsBox, {
    backgroundColor: "#171A22",
    scale: 2,
  })
    .then((canvas) => {
      if (downloadBtn) downloadBtn.style.display = "inline-flex";
      if (shareBar) shareBar.style.display = "grid";
      if (supportCard && wasSupportVisible) supportCard.hidden = false;

      const link = document.createElement("a");
      link.download = filename || "mi-pase-otaku.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    })
    .catch((err) => {
      console.error("Error al generar la imagen:", err);
      if (downloadBtn) downloadBtn.style.display = "inline-flex";
      if (shareBar) shareBar.style.display = "grid";
      if (supportCard && wasSupportVisible) supportCard.hidden = false;
      alert(errorMsg || "Hubo un error al generar la tarjeta.");
    });
}

// Compartir resultados en redes sociales o portapapeles
function sharePassOnSocial(platform, payload) {
  const pageUrl = window.location.href;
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

// Inicialización global (Banner de Cookies + Enlaces PayPal)
document.addEventListener("DOMContentLoaded", () => {
  initPayPalDonationLinks();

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
