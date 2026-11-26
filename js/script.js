// ==========================================
// Calculadora Anime - NÚCLEO COMPARTIDO
// ==========================================

// Descarga cualquier tarjeta de resultados (#resultsArea) como PNG limpio
function downloadPassCard(boxId, filename, errorMsg) {
  const resultsBox = document.getElementById(boxId);
  const downloadBtn = document.getElementById("btnDownloadCard");
  const shareBar = resultsBox
    ? resultsBox.querySelector(".social-share-bar")
    : null;

  if (!resultsBox) return;

  if (downloadBtn) downloadBtn.style.display = "none";
  if (shareBar) shareBar.style.display = "none";

  html2canvas(resultsBox, {
    backgroundColor: "#171A22",
    scale: 2,
  })
    .then((canvas) => {
      if (downloadBtn) downloadBtn.style.display = "inline-flex";
      if (shareBar) shareBar.style.display = "flex";

      const link = document.createElement("a");
      link.download = filename || "mi-pase-otaku.png";
      link.href = canvas.toDataURL("image/png");
      link.click();
    })
    .catch((err) => {
      console.error("Error al generar la imagen:", err);
      if (downloadBtn) downloadBtn.style.display = "inline-flex";
      if (shareBar) shareBar.style.display = "flex";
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

// Inicialización global (Banner de Cookies)
document.addEventListener("DOMContentLoaded", () => {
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
