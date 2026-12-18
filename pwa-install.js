(() => {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  let deferredPrompt = null;
  let isStandalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    window.navigator.standalone === true ||
    /BelarusGuideAndroid/i.test(window.navigator.userAgent || "") ||
    Boolean(window.Telegram?.WebApp?.initData);

  const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent || "");

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }, { once: true });
  }

  function ensureOfflineBanner() {
    if (document.getElementById("tc-offline-banner")) return;
    let banner = document.getElementById("pwa-offline-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.id = "pwa-offline-banner";
      banner.className = "pwa-offline-banner";
      banner.setAttribute("role", "status");
      banner.setAttribute("aria-live", "polite");
      const dot = document.createElement("span");
      dot.className = "pwa-offline-dot";
      dot.setAttribute("aria-hidden", "true");
      const txt = document.createElement("span");
      txt.textContent = "Офлайн-режим · работают сохранённые карты и открытки";
      banner.append(dot, txt);
      document.body.append(banner);
    }
    banner.hidden = navigator.onLine !== false;
  }

  function openInstallModal() {
    let modal = document.getElementById("pwa-install-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "pwa-install-modal";
      modal.className = "pwa-install-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "pwa-install-title");
      modal.hidden = true;

      const card = document.createElement("div");
      card.className = "pwa-install-card";
      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "pwa-install-close";
      closeBtn.setAttribute("aria-label", "Закрыть окно установки");
      closeBtn.textContent = "×";
      closeBtn.addEventListener("click", () => {
        modal.hidden = true;
      });

      const title = document.createElement("h3");
      title.id = "pwa-install-title";

      const intro = document.createElement("p");
      const steps = document.createElement("ol");
      const actions = document.createElement("div");
      actions.className = "pwa-install-actions";

      card.append(closeBtn, title, intro, steps, actions);
      modal.append(card);
      modal.addEventListener("click", (ev) => {
        if (ev.target === modal) modal.hidden = true;
      });
      document.body.append(modal);
    }

    const title = modal.querySelector("#pwa-install-title");
    const intro = modal.querySelector("p");
    const steps = modal.querySelector("ol");
    const actions = modal.querySelector(".pwa-install-actions");
    steps.replaceChildren();
    actions.replaceChildren();

    if (isIOS) {
      title.textContent = "Установить на iPhone / iPad";
      intro.textContent = "Откройте путеводитель как отдельное приложение без адресной строки:";
      ["Нажмите кнопку «Поделиться» в нижней панели Safari.", "Выберите пункт «На экран «Домой»» и подтвердите."].forEach((s) => {
        const li = document.createElement("li");
        li.textContent = s;
        steps.append(li);
      });
      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.className = "pwa-install-primary";
      okBtn.textContent = "Понятно";
      okBtn.addEventListener("click", () => {
        modal.hidden = true;
      });
      actions.append(okBtn);
    } else {
      title.textContent = "Приложение для Android";
      intro.textContent = "Установите сайт в один клик через Chrome как полноценное Android-приложение или скачайте готовый Android Studio / Kotlin проект для сборки APK:";
      [
        "Быстрая установка на телефон: откройте меню Chrome (⋮) → «Установить приложение».",
        "Полноценный APK: скачайте Android-проект ниже, откройте папку android/ в Android Studio и нажмите Build → Build APK(s).",
      ].forEach((s) => {
        const li = document.createElement("li");
        li.textContent = s;
        steps.append(li);
      });

      const apkProjLink = document.createElement("a");
      apkProjLink.className = "pwa-install-primary";
      apkProjLink.href = "/api/download-android-zip";
      apkProjLink.download = "belarus-guide-android.zip";
      apkProjLink.textContent = "📦 Скачать Android-проект (APK)";

      const closeAction = document.createElement("button");
      closeAction.type = "button";
      closeAction.className = "pwa-install-secondary";
      closeAction.textContent = "Закрыть";
      closeAction.addEventListener("click", () => {
        modal.hidden = true;
      });
      actions.append(apkProjLink, closeAction);
    }

    modal.hidden = false;
  }

  window.__openPwaInstallModal = openInstallModal;

  function ensureInstallButton() {
    const nav = document.querySelector("header .nav");
    const cta = nav?.querySelector(".btn");
    if (!nav || !cta) return;

    let btn = document.getElementById("pwa-install-btn");
    if (!btn) {
      btn = document.createElement("button");
      btn.type = "button";
      btn.id = "pwa-install-btn";
      btn.className = "pwa-nav-install-btn";
      btn.textContent = "📲 Приложение";
      cta.before(btn);
      btn.addEventListener("click", async () => {
        if (deferredPrompt) {
          try {
            await deferredPrompt.prompt();
            const choice = await deferredPrompt.userChoice;
            if (choice?.outcome === "accepted") {
              deferredPrompt = null;
              isStandalone = true;
              btn.hidden = true;
              return;
            }
          } catch {}
        }
        openInstallModal();
      });
    }
    btn.hidden = Boolean(isStandalone);
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    ensureInstallButton();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    isStandalone = true;
    const btn = document.getElementById("pwa-install-btn");
    if (btn) btn.hidden = true;
  });

  window.addEventListener("online", ensureOfflineBanner);
  window.addEventListener("offline", ensureOfflineBanner);

  if (typeof window.AndroidDownloadBridge?.saveBase64File === "function") {
    document.addEventListener(
      "click",
      (ev) => {
        const anchor = ev.target instanceof Element ? ev.target.closest("a[download]") : null;
        if (!anchor) return;
        const href = String(anchor.getAttribute("href") || anchor.href || "");
        const fileName = String(anchor.getAttribute("download") || "belarus-guide-file").trim();
        if (href.startsWith("data:")) {
          ev.preventDefault();
          const mime = href.slice(5).split(";")[0] || "application/octet-stream";
          window.AndroidDownloadBridge.saveBase64File(href, fileName, mime);
        } else if (href.startsWith("blob:")) {
          ev.preventDefault();
          fetch(href)
            .then((r) => r.blob())
            .then((blob) => {
              const reader = new FileReader();
              reader.onloadend = () => {
                if (typeof reader.result === "string") {
                  window.AndroidDownloadBridge.saveBase64File(
                    reader.result,
                    fileName,
                    blob.type || "application/octet-stream",
                  );
                }
              };
              reader.readAsDataURL(blob);
            })
            .catch(() => {});
        }
      },
      true,
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      ensureInstallButton();
      ensureOfflineBanner();
    }, { once: true });
  } else {
    ensureInstallButton();
    ensureOfflineBanner();
  }
})();
