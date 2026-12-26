import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const {
  DEFAULT_THRESHOLD,
  DEFAULT_RADIUS,
  computeBackToTopMetrics,
  isBackToTopCoveredByOverlay,
} = require("./back-to-top-utils.js");

test("computeBackToTopMetrics handles top, threshold boundary, mid-scroll, and bottom", () => {
  const circumference = Number((2 * Math.PI * DEFAULT_RADIUS).toFixed(2));

  const atTop = computeBackToTopMetrics({ scrollY: 0, scrollHeight: 4000, innerHeight: 900 });
  assert.equal(atTop.visible, false);
  assert.equal(atTop.progress, 0);
  assert.equal(atTop.circumference, circumference);
  assert.equal(atTop.dashOffset, circumference);

  const atBoundary = computeBackToTopMetrics({ scrollY: DEFAULT_THRESHOLD, scrollHeight: 4000, innerHeight: 900 });
  assert.equal(atBoundary.visible, false);

  const pastThreshold = computeBackToTopMetrics({ scrollY: DEFAULT_THRESHOLD + 1, scrollHeight: 4000, innerHeight: 900 });
  assert.equal(pastThreshold.visible, true);

  const mid = computeBackToTopMetrics({ scrollY: 1550, scrollHeight: 4000, innerHeight: 900 });
  assert.equal(mid.visible, true);
  assert.equal(mid.progress, 0.5);
  assert.equal(mid.dashOffset, Number((circumference * 0.5).toFixed(2)));

  const bottom = computeBackToTopMetrics({ scrollY: 5000, scrollHeight: 4000, innerHeight: 900 });
  assert.equal(bottom.visible, true);
  assert.equal(bottom.progress, 1);
  assert.equal(bottom.dashOffset, 0);
});

test("computeBackToTopMetrics clamps invalid/negative scroll and short documents safely", () => {
  const negative = computeBackToTopMetrics({ scrollY: -120, scrollHeight: 2000, innerHeight: 800 });
  assert.equal(negative.visible, false);
  assert.equal(negative.progress, 0);

  const nonScrollable = computeBackToTopMetrics({ scrollY: 0, scrollHeight: 700, innerHeight: 900 });
  assert.equal(nonScrollable.visible, false);
  assert.equal(nonScrollable.progress, 0);
  assert.equal(nonScrollable.dashOffset, nonScrollable.circumference);

  const nanInput = computeBackToTopMetrics({ scrollY: Number.NaN, scrollHeight: 3000, innerHeight: 900 });
  assert.equal(nanInput.visible, false);
  assert.equal(nanInput.progress, 0);
});

test("isBackToTopCoveredByOverlay detects Alice chat, drawer, and tool sheet overlays", () => {
  assert.equal(isBackToTopCoveredByOverlay({}), false);
  assert.equal(isBackToTopCoveredByOverlay({ guideOpen: true }), true);
  assert.equal(isBackToTopCoveredByOverlay({ drawerOpen: true }), true);
  assert.equal(isBackToTopCoveredByOverlay({ toolSheetOpen: true }), true);
});

test("initBackToTop renders SVG ring and arrow instead of plain arrow character", () => {
  const uiSrc = fs.readFileSync(path.join(process.cwd(), "travel-companion-ui.js"), "utf8");
  assert.match(uiSrc, /tc-back-top-ring/);
  assert.match(uiSrc, /tc-back-top-arc/);
  assert.match(uiSrc, /tc-back-top-arrow/);
  assert.doesNotMatch(uiSrc, /btn\.textContent\s*=\s*["']↑["']/);
});

test("drawer Escape key handler guards against closing when modal or lang picker is open", () => {
  const uiSrc = fs.readFileSync(path.join(process.cwd(), "travel-companion-ui.js"), "utf8");
  assert.match(uiSrc, /lang-picker-backdrop/);
  assert.match(uiSrc, /place-details-modal/);
  assert.match(uiSrc, /guide-postcard-picker/);
});

test("i18n module includes /api/translate endpoint and rate limit backoff logic", () => {
  const i18nSrc = fs.readFileSync(path.join(process.cwd(), "i18n.js"), "utf8");
  assert.match(i18nSrc, /\/api\/translate/);
  assert.match(i18nSrc, /workerRateLimitedUntil/);
  assert.match(i18nSrc, /res\.status === 429/);
});
