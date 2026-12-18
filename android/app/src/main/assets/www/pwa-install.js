(() => {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  let deferredPrompt = window.__belarusDeferredPrompt || null;
  let isStandalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    window.navigator.standalone === true ||
    /BelarusGuideAndroid/i.test(window.navigator.userAgent || "") ||
    Boolean(window.Telegram?.WebApp?.initData);

  const ua = window.navigator.userAgent || "";
  const isIOS = /iphone|ipad|ipod/i.test(ua);
  const isAndroid = /android/i.test(ua);

  function registerSwOnce() {
    if (!("serviceWorker" in navigator) || window.__belarusSwRegistered) return;
    window.__belarusSwRegistered = true;
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  }
  if ("serviceWorker" in navigator) {
    if (document.readyState === "complete") {
      registerSwOnce();
    } else {
      window.addEventListener("load", registerSwOnce, { once: true });
    }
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

  async function triggerNativeInstallPrompt() {
    const promptEv = deferredPrompt || window.__belarusDeferredPrompt;
    if (!promptEv) return false;
    try {
      await promptEv.prompt();
      const choice = await promptEv.userChoice;
      deferredPrompt = null;
      window.__belarusDeferredPrompt = null;
      if (choice?.outcome === "accepted") {
        isStandalone = true;
        const btn = document.getElementById("pwa-install-btn");
        if (btn) btn.hidden = true;
        return true;
      }
    } catch {}
    return false;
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
      const note = document.createElement("p");
      note.className = "pwa-install-note";
      const actions = document.createElement("div");
      actions.className = "pwa-install-actions";

      card.append(closeBtn, title, intro, steps, note, actions);
      modal.append(card);
      modal.addEventListener("click", (ev) => {
        if (ev.target === modal) modal.hidden = true;
      });
      document.body.append(modal);
    }

    const title = modal.querySelector("#pwa-install-title");
    const intro = modal.querySelector("p:not(.pwa-install-note)");
    const steps = modal.querySelector("ol");
    const note = modal.querySelector(".pwa-install-note");
    const actions = modal.querySelector(".pwa-install-actions");
    steps.replaceChildren();
    actions.replaceChildren();
    if (note) {
      note.textContent = "";
      note.hidden = true;
    }

    if (isIOS) {
      title.textContent = "Установить на iPhone / iPad";
      intro.textContent = "Откройте путеводитель как отдельное приложение без адресной строки:";
      [
        "Откройте сайт в Safari (если открыли из мессенджера — нажмите «Открыть в Safari»).",
        "Нажмите кнопку «Поделиться» (квадрат со стрелкой вверх) на нижней панели Safari.",
        "Выберите пункт «На экран «Домой»» и нажмите «Добавить».",
      ].forEach((s) => {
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
      title.textContent = isAndroid ? "Установить на Android" : "Установить приложение «БеларусьГид»";
      intro.textContent =
        "Установите путеводитель на телефон прямо через браузер — приложение появится на главном экране с иконкой и офлайн-доступом без ручной установки APK:";
      [
        "Если сайт открыт внутри Telegram или другого приложения — нажмите меню (⋮) → «Открыть в браузере (Chrome)».",
        "В Google Chrome нажмите кнопку (⋮) справа вверху и выберите «Установить приложение» (или «Добавить на главный экран»).",
        "Подтвердите «Установить» — ярлык «БеларусьГид» появится рядом с обычными программами.",
      ].forEach((s) => {
        const li = document.createElement("li");
        li.textContent = s;
        steps.append(li);
      });

      if (note) {
        note.hidden = false;
        note.textContent =
          "Для разработчиков: архив ниже (.zip) содержит исходный проект Android Studio для сборки установочного .apk на компьютере — он не запускается напрямую на телефоне.";
      }

      if (deferredPrompt || window.__belarusDeferredPrompt) {
        const nativeBtn = document.createElement("button");
        nativeBtn.type = "button";
        nativeBtn.className = "pwa-install-primary";
        nativeBtn.textContent = "📲 Установить сейчас";
        nativeBtn.addEventListener("click", async () => {
          const accepted = await triggerNativeInstallPrompt();
          if (accepted) modal.hidden = true;
        });
        actions.append(nativeBtn);
      }

      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.className = deferredPrompt || window.__belarusDeferredPrompt ? "pwa-install-secondary" : "pwa-install-primary";
      okBtn.textContent = "Понятно";
      okBtn.addEventListener("click", () => {
        modal.hidden = true;
      });
      actions.append(okBtn);

      const apkProjLink = document.createElement("a");
      apkProjLink.className = "pwa-install-secondary";
      apkProjLink.href = "/api/download-android-zip";
      apkProjLink.download = "belarus-guide-android.zip";
      apkProjLink.textContent = "💻 Android Studio (ПК, .zip)";
      actions.append(apkProjLink);
    }

    modal.hidden = false;
  }

  async function installAppOrOpenModal() {
    const accepted = await triggerNativeInstallPrompt();
    if (!accepted) {
      openInstallModal();
    }
  }

  window.__openPwaInstallModal = openInstallModal;
  window.__belarusInstallApp = installAppOrOpenModal;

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
      btn.addEventListener("click", installAppOrOpenModal);
    }
    if (deferredPrompt || window.__belarusDeferredPrompt) {
      btn.textContent = "📲 Установить";
    }
    btn.hidden = Boolean(isStandalone);
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event;
    window.__belarusDeferredPrompt = event;
    ensureInstallButton();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    window.__belarusDeferredPrompt = null;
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
