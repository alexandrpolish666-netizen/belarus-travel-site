(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  if (root && typeof root === "object") {
    root.__belarusBackToTopUtils = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const DEFAULT_THRESHOLD = 360;
  const DEFAULT_RADIUS = 19.5;

  function computeBackToTopMetrics(input = {}) {
    const scrollY = Math.max(0, Number(input.scrollY) || 0);
    const scrollHeight = Math.max(0, Number(input.scrollHeight) || 0);
    const innerHeight = Math.max(0, Number(input.innerHeight) || 0);
    const threshold = Math.max(0, Number.isFinite(Number(input.threshold)) ? Number(input.threshold) : DEFAULT_THRESHOLD);
    const radius = Math.max(1, Number.isFinite(Number(input.radius)) ? Number(input.radius) : DEFAULT_RADIUS);

    const circumference = Number((2 * Math.PI * radius).toFixed(2));
    const maxScroll = Math.max(0, scrollHeight - innerHeight);
    const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
    const dashOffset = Number((circumference * (1 - progress)).toFixed(2));
    const visible = scrollY > threshold;

    return {
      visible,
      progress,
      circumference,
      dashOffset,
    };
  }

  function isBackToTopCoveredByOverlay(state = {}) {
    return Boolean(state.guideOpen || state.drawerOpen || state.toolSheetOpen);
  }

  return {
    DEFAULT_THRESHOLD,
    DEFAULT_RADIUS,
    computeBackToTopMetrics,
    isBackToTopCoveredByOverlay,
  };
});
