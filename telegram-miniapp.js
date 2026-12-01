(() => {
  const tg = window.Telegram && window.Telegram.WebApp;
  if (!tg) return;

  try {
    tg.ready();
    tg.expand();
    if (typeof tg.setHeaderColor === "function") tg.setHeaderColor("#e4b571");
    if (typeof tg.setBackgroundColor === "function") tg.setBackgroundColor("#bd7838");
    if (typeof tg.disableVerticalSwipes === "function") tg.disableVerticalSwipes();

    const updateViewport = () => {
      const height = Number(tg.viewportStableHeight || tg.viewportHeight || window.innerHeight);
      if (Number.isFinite(height) && height > 0) {
        document.documentElement.style.setProperty("--tg-viewport-height", `${height}px`);
      }
    };
    updateViewport();
    if (typeof tg.onEvent === "function") {
      tg.onEvent("viewportChanged", updateViewport);
      tg.onEvent("themeChanged", () => {
        const color = tg.themeParams && tg.themeParams.bg_color;
        if (color && /^#[0-9a-f]{6}$/i.test(color)) document.documentElement.style.setProperty("--tg-theme-bg", color);
      });
    }
  } catch (error) {
    console.warn("Telegram Mini App initialization failed", error);
  }
})();
