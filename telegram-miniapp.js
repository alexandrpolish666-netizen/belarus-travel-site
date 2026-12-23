(() => {
  const tg = window.Telegram && window.Telegram.WebApp;
  const isMiniApp = Boolean(
    tg && (
      (typeof tg.initData === "string" && tg.initData.length > 0) ||
      (typeof tg.platform === "string" && tg.platform !== "unknown")
    )
  );

  if (isMiniApp) {
    const root = document.documentElement;
    root.classList.add("tg-miniapp");
    root.dataset.tgPlatform = tg.platform || "unknown";

    function syncViewport() {
      const vh = Number(tg.viewportHeight) || window.innerHeight;
      const stableVh = Number(tg.viewportStableHeight) || vh;
      root.style.setProperty("--tg-viewport-height", `${vh}px`);
      root.style.setProperty("--tg-viewport-stable-height", `${stableVh}px`);
    }

    function syncSafeArea() {
      const safe = tg.safeAreaInset || {};
      const contentSafe = tg.contentSafeAreaInset || {};
      root.style.setProperty("--tg-safe-top", `${Number(safe.top) || 0}px`);
      root.style.setProperty("--tg-safe-bottom", `${Number(safe.bottom) || 0}px`);
      root.style.setProperty("--tg-content-safe-top", `${Number(contentSafe.top) || 0}px`);
      root.style.setProperty("--tg-content-safe-bottom", `${Number(contentSafe.bottom) || 0}px`);
    }

    function applyTheme() {
      const scheme = tg.colorScheme === "dark" ? "dark" : "light";
      root.dataset.tgScheme = scheme;

      const params = tg.themeParams || {};
      const varMap = {
        "--tg-bg-color": params.bg_color,
        "--tg-secondary-bg-color": params.secondary_bg_color,
        "--tg-text-color": params.text_color,
        "--tg-hint-color": params.hint_color,
        "--tg-accent-color": params.accent_text_color || params.link_color,
        "--tg-button-color": params.button_color,
        "--tg-button-text-color": params.button_text_color,
      };
      Object.entries(varMap).forEach(([cssVar, val]) => {
        if (typeof val === "string" && val) {
          root.style.setProperty(cssVar, val);
        }
      });

      const headerColor = scheme === "dark" ? "#221811" : "#e7c68b";
      const bgColor = scheme === "dark" ? "#1a120c" : "#d4a464";
      const metaTheme = document.querySelector('meta[name="theme-color"]');
      if (metaTheme) metaTheme.setAttribute("content", headerColor);

      try {
        if (typeof tg.setHeaderColor === "function") tg.setHeaderColor(headerColor);
        if (typeof tg.setBackgroundColor === "function") tg.setBackgroundColor(bgColor);
      } catch {
        // Older Telegram WebApp clients ignore custom hex colors
      }
    }

    try {
      tg.ready();
      tg.expand();
      if (typeof tg.disableVerticalSwipes === "function") {
        tg.disableVerticalSwipes();
      }
    } catch {
      // Ignore unsupported WebApp lifecycle methods on older clients
    }

    syncViewport();
    syncSafeArea();
    applyTheme();

    async function syncMiniAppWithBot(forceFresh = false) {
      try {
        if (typeof window.exchangeTelegramAuthWithBot === "function" && tg.initData) {
          const res = await window.exchangeTelegramAuthWithBot({
            mode: "webapp",
            initData: tg.initData,
            quiet: true,
            force: forceFresh,
          });
          if (res?.ok) return;
        }
      } catch {}
      if (typeof window.pullSyncFromCloudAndBot === "function") {
        window.pullSyncFromCloudAndBot({ quiet: true });
      }
    }

    if (typeof tg.onEvent === "function") {
      tg.onEvent("viewportChanged", syncViewport);
      tg.onEvent("safeAreaChanged", syncSafeArea);
      tg.onEvent("contentSafeAreaChanged", syncSafeArea);
      tg.onEvent("themeChanged", applyTheme);
      tg.onEvent("activated", () => {
        syncMiniAppWithBot(false);
      });
    }

    setTimeout(() => {
      syncMiniAppWithBot(false);
    }, 350);

    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") syncMiniAppWithBot(false);
    });
    window.addEventListener("focus", () => {
      syncMiniAppWithBot(false);
    });
    setInterval(() => {
      if (document.visibilityState === "visible") syncMiniAppWithBot(false);
    }, 20000);

    // Prefill traveler name from Telegram profile only if no custom name has been saved yet
    try {
      const PROFILE_KEY = "magic-traveler-name-v1";
      const existingProfile = localStorage.getItem(PROFILE_KEY);
      const tgUser = tg.initDataUnsafe && tg.initDataUnsafe.user;
      const firstName = tgUser && typeof tgUser.first_name === "string" ? tgUser.first_name.trim() : "";
      const travelerInput = document.getElementById("traveler-name");
      if (!existingProfile && firstName && travelerInput) {
        travelerInput.value = firstName.slice(0, 24);
        travelerInput.dispatchEvent(new Event("input", { bubbles: true }));
      }
    } catch {
      // Ignore storage/profile restrictions
    }

    // Sync Telegram BackButton with open modals or the floating Alice panel
    const placeModal = document.getElementById("place-details-modal");
    const visitModal = document.getElementById("visit-result-modal") || document.getElementById("visit-modal");
    const guidePanel = document.getElementById("guide-panel");

    function syncBackButton() {
      if (!tg.BackButton) return;
      const hasOpenOverlay = Boolean(
        (visitModal && !visitModal.hidden) ||
        (placeModal && !placeModal.hidden) ||
        (guidePanel && !guidePanel.hidden)
      );
      try {
        if (hasOpenOverlay) tg.BackButton.show();
        else tg.BackButton.hide();
      } catch {
        // Ignore BackButton errors on unsupported versions
      }
    }

    if (tg.BackButton && typeof tg.BackButton.onClick === "function") {
      tg.BackButton.onClick(() => {
        if (visitModal && !visitModal.hidden) {
          (visitModal.querySelector(".visit-modal-close, .visit-modal-action") ||
            document.getElementById("visit-modal-close") ||
            document.getElementById("visit-modal-action"))?.click();
          return;
        }
        if (placeModal && !placeModal.hidden) {
          document.getElementById("place-details-close")?.click();
          return;
        }
        if (guidePanel && !guidePanel.hidden) {
          document.getElementById("guide-collapse")?.click();
        }
      });

      const observer = new MutationObserver(syncBackButton);
      [visitModal, placeModal, guidePanel].forEach((el) => {
        if (el) observer.observe(el, { attributes: true, attributeFilter: ["hidden"] });
      });
      syncBackButton();
    }

    // Open external target="_blank" links (Yandex Maps, Wikipedia, UNESCO, etc.) cleanly via Telegram SDK
    document.addEventListener("click", (event) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link) return;
      const rawHref = link.getAttribute("href") || "";
      if (!rawHref || rawHref.startsWith("#")) return;
      if (link.getAttribute("aria-disabled") === "true") {
        event.preventDefault();
        return;
      }

      let parsed;
      try {
        parsed = new URL(link.href, window.location.href);
      } catch {
        return;
      }

      const isExternal = parsed.origin !== window.location.origin;
      if (link.target === "_blank" || isExternal) {
        if (parsed.hostname === "t.me" && typeof tg.openTelegramLink === "function") {
          event.preventDefault();
          tg.openTelegramLink(parsed.href);
        } else if ((parsed.protocol === "https:" || parsed.protocol === "http:") && typeof tg.openLink === "function") {
          event.preventDefault();
          tg.openLink(parsed.href);
        }
      }
    });
  }

  // Deep-link handler: opens requested monument modal (?place=<id>) or scrolls to section (?section=<id>)
  function applyDeepLink() {
    const params = new URLSearchParams(window.location.search);
    const startParam = tg && tg.initDataUnsafe && typeof tg.initDataUnsafe.start_param === "string"
      ? tg.initDataUnsafe.start_param.trim()
      : "";

    let placeId = (params.get("place") || "").trim();
    let sectionId = (params.get("section") || "").trim();

    if (!placeId && startParam.startsWith("place_")) {
      placeId = startParam.slice(6);
    } else if (!sectionId && startParam.startsWith("section_")) {
      sectionId = startParam.slice(8);
    }

    if (placeId) {
      let attempts = 0;
      const tryOpenPlace = () => {
        if (typeof window.showPlaceDetails === "function") {
          const card = document.getElementById(placeId);
          if (card) card.scrollIntoView({ behavior: "auto", block: "center" });
          window.showPlaceDetails(placeId);
          return;
        }
        if (attempts < 20) {
          attempts += 1;
          setTimeout(tryOpenPlace, 60);
        }
      };
      setTimeout(tryOpenPlace, 80);
      return;
    }

    const toolSections = new Set(["events-section", "passport-section", "quest", "trip-kit", "verify"]);
    if (sectionId && toolSections.has(sectionId)) {
      setTimeout(() => {
        if (typeof window.__belarusOpenToolSheet === "function") {
          window.__belarusOpenToolSheet(sectionId);
        } else {
          const target = document.getElementById(sectionId);
          target?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 220);
      return;
    }

    const allowedSections = new Set(["places", "map-route", "route", "collection", "about-project"]);
    if (sectionId && allowedSections.has(sectionId)) {
      const target = document.getElementById(sectionId);
      if (target) {
        setTimeout(() => {
          target.scrollIntoView({ behavior: "smooth", block: "start" });
        }, 120);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", applyDeepLink, { once: true });
  } else {
    applyDeepLink();
  }
})();
