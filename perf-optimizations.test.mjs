import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const winterJs = fs.readFileSync(new URL("./winter-vibe.js", import.meta.url), "utf8");
const winterCss = fs.readFileSync(new URL("./winter-vibe.css", import.meta.url), "utf8");
const motionJs = fs.readFileSync(new URL("./motion-craft.js", import.meta.url), "utf8");
const indexHtml = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");
const swJs = fs.readFileSync(new URL("./sw.js", import.meta.url), "utf8");

test("drawBank avoids GPU shadowBlur and uses two-pass contact fill", () => {
  const start = winterJs.indexOf("function drawBank(");
  const end = winterJs.indexOf("function paintCapCanvas(");
  assert.ok(start !== -1 && end > start);
  const fnBody = winterJs.slice(start, end);
  assert.equal(/shadowBlur\s*=/.test(fnBody), false, "drawBank must not use shadowBlur");
  assert.equal(/traceSeg\(1\.5\)/.test(fnBody), true, "drawBank should render soft offset contact pass");
});

test("winter-vibe.js budgets passive cap repaints, batches sprites, recycles flakes, and narrows MutationObserver", () => {
  assert.ok(winterJs.includes("passivePaints < passiveLimit"), "Passive snow cap repaints must be adaptively budgeted per frame");
  assert.ok(winterJs.includes("rec.forcePaint"), "User brush sweeps must repaint immediately");
  assert.ok(winterJs.includes("nodeTouchesHost"), "bodyMo must filter to HOST_SELECTOR additions/removals");
  assert.ok(winterJs.includes("ctx.setTransform(cos, sin, -sin, cos"), "Crystal rendering should use setTransform");
  assert.ok(winterJs.includes("bankGradCache"), "Snow bank gradients must be cached");
  assert.ok(winterJs.includes("warmAuraSprite"), "Warm cursor aura must use cached offscreen sprite");
  assert.ok(winterJs.includes("function resetFlake("), "Flakes must be recycled without per-frame allocations");
  assert.ok(winterJs.includes("dotBatch") && winterJs.includes("crystalBatch"), "Flakes must render in batched dot/crystal passes");
  assert.ok(winterJs.includes("baseY: rect.top"), "activeSurfaces must support delta-scrollY tracking without per-frame reflow");
  assert.ok(winterJs.includes("winter-cord-drop"), "Garland cord shadows must use pure vector strokes");
  assert.ok(winterJs.includes("SIN_LUT"), "Snow engine must use trig lookup table for sub-1ms frames");
  assert.ok(winterJs.includes("if (currY < surf.y - 68) break;"), "trySettleOnCard must early-break on sorted surfaces");
  const hcStart = winterJs.indexOf("function drawHeaderCap(");
  const hcEnd = winterJs.indexOf("// ---------------- 4.", hcStart);
  assert.equal(/shadowBlur\s*=/.test(winterJs.slice(hcStart, hcEnd)), false, "drawHeaderCap must not use shadowBlur");
  assert.ok(winterJs.includes("estMaxFps"), "stats() should report frame budget telemetry");
});

test("winter-vibe.css removes bulb filter blur/brightness, cord drop-shadow, and backdrop-filter transitions", () => {
  const bulbStart = winterCss.indexOf(".winter-bulb::after");
  const bulbEnd = winterCss.indexOf(".winter-bulb-glass");
  assert.ok(bulbStart !== -1 && bulbEnd > bulbStart);
  assert.equal(/filter:\s*blur/i.test(winterCss.slice(bulbStart, bulbEnd)), false, "bulb halo must not use filter:blur");

  const cordStart = winterCss.indexOf(".winter-cord {");
  const cordEnd = winterCss.indexOf(".winter-cord path");
  assert.ok(cordStart !== -1 && cordEnd > cordStart);
  assert.equal(/filter:\s*drop-shadow/i.test(winterCss.slice(cordStart, cordEnd)), false, "winter-cord must not use GPU drop-shadow filter");

  const kfStart = winterCss.indexOf("@keyframes winterBulbGlow");
  const kfEnd = winterCss.indexOf("/* ---------- 6b.");
  assert.ok(kfStart !== -1 && kfEnd > kfStart);
  assert.equal(/filter:/i.test(winterCss.slice(kfStart, kfEnd)), false, "winterBulbGlow must be opacity-only");

  assert.equal(/transition:[^;]*backdrop-filter/i.test(winterCss), false, "must never transition backdrop-filter");
  assert.equal(/backdrop-filter:/i.test(winterCss.slice(winterCss.indexOf(".apple-marquee-band"), winterCss.indexOf(".apple-marquee-track"))), false, "marquee must not use backdrop-filter");
  assert.ok(winterCss.includes("will-change: transform;"), "winter-canvas should be layer-promoted");
});

test("motion-craft.js has no global document.body subtree MutationObserver, no lagSmoothing(0), and caches maxScroll", () => {
  assert.equal(motionJs.includes("lagSmoothing(0)"), false, "lagSmoothing(0) must be removed");
  assert.equal(
    /obs\.observe\(document\.body,\s*\{\s*attributes:\s*true,\s*subtree:\s*true/m.test(motionJs),
    false,
    "overlay observer must not observe document.body subtree"
  );
  assert.equal(
    /bodyObs\.observe\(document\.body,\s*\{\s*childList:\s*true,\s*subtree:\s*true/m.test(motionJs),
    false,
    "segmented controls must not observe document.body subtree"
  );
  assert.ok(motionJs.includes("measureMax"), "scroll progress bar must cache maxScroll");
});

test("cache-busting query versions are bumped consistently", () => {
  assert.ok(indexHtml.includes("winter-vibe.css?v=20261230-5"));
  assert.ok(indexHtml.includes("winter-vibe.js?v=20261231-1"));
  assert.ok(indexHtml.includes("real-road-routing.js?v=20261227-3"));
  assert.ok(indexHtml.includes("motion-craft.js?v=20261230-7"));
  assert.ok(indexHtml.includes("site-polish.css?v=20261230-1"));
  assert.ok(indexHtml.includes("image-config.js?v=20261227-7"));
  assert.ok(indexHtml.includes("alice-ai.js?v=20261229-1"));
  assert.ok(indexHtml.includes("voice-tts.js?v=20261230-3"));
  assert.ok(indexHtml.includes("travel-companion-ui.js?v=20261230-2"));
  assert.ok(indexHtml.includes("i18n.js?v=20261230-1"));
  assert.ok(indexHtml.includes("guide.css?v=20261231-1"));
  assert.ok(indexHtml.includes("bison-guide.css?v=20261231-1"));
  assert.ok(indexHtml.includes("travel-enhancements.css?v=20261231-1"));
  assert.ok(indexHtml.includes("i18n.css?v=20261231-1"));
  assert.ok(swJs.includes("belarus-guide-v20261231-2"));
});

test("startup critical path avoids render-blocking CDN scripts, eager 955KB model-viewer preload, and eager foreign dicts", () => {
  assert.ok(indexHtml.includes('telegram-web-app.js" crossorigin="anonymous" defer></script>'), "telegram-web-app.js must be deferred");
  assert.equal(indexHtml.includes('rel="modulepreload" href="https://ajax.googleapis.com/ajax/libs/model-viewer/'), false, "model-viewer must not eagerly modulepreload on startup");
  assert.ok(indexHtml.includes('rel="preload" href="site-polish.css?v=20261230-1" as="style"'), "site-polish.css must be preloaded in head");
  assert.ok(indexHtml.includes('rel="preload" href="winter-vibe.css?v=20261230-5" as="style"'), "winter-vibe.css must be preloaded in head");
  assert.equal(indexHtml.includes('src="i18n-dicts.js'), false, "i18n-dicts.js must be lazy-loaded by i18n.js when switching language");

  const i18nJs = fs.readFileSync(new URL("./i18n.js", import.meta.url), "utf8");
  assert.ok(i18nJs.includes('translateEndpoints.includes("/api/translate")'), "i18n.js must recognize /api/translate as a local proxy to avoid CORS-blocked browser calls");
  assert.equal(i18nJs.includes('getTranslateEndpoints()[0] === "/api/alice-worker"'), false, "stale index-0 proxy check must not return");
});

test("deep antique woody parchment background is active with GPU layer promotion", () => {
  assert.ok(indexHtml.includes('name="theme-color" content="#9e632f"'));
  assert.ok(winterCss.includes("background-color: #9e632f;"));
  assert.ok(winterCss.includes("background-color: #8c5324;"));
  assert.ok(winterCss.includes("linear-gradient(115deg, #8e5222 0%, #c98c4b 38%, #ad6e35 76%, #7d4319 100%)"));
});

test("model-viewer tags and offscreen place photos are lazy-loaded", () => {
  assert.ok(indexHtml.includes('loading="lazy" reveal="auto"'), "model-viewer must be lazy-loaded");
  assert.equal(indexHtml.includes('id="bison-model-viewer"') && /id="bison-model-viewer"[\s\S]*?loading="eager"/.test(indexHtml.slice(indexHtml.indexOf('id="bison-model-viewer"'), indexHtml.indexOf("</model-viewer>", indexHtml.indexOf('id="bison-model-viewer"')))), false, "bison-model-viewer must not load eagerly");
  assert.equal(indexHtml.includes('if(byId("bison-title"))loadModelViewer()'), false, "initializePage must not eagerly load model-viewer");
  assert.ok(indexHtml.includes("(idx<4?'loading=\"eager\" fetchpriority=\"high\"':'loading=\"lazy\"')"), "below-fold place photos must be lazy-loaded");
});

test("snow loop uses sprite drawImage for all particles and zero-DOM-read idle scroll sync", () => {
  assert.ok(winterJs.includes("glintSprite") && winterJs.includes("puffSprite") && winterJs.includes("dropletSprite"));
  assert.ok(winterJs.includes("scrollDirty") && winterJs.includes("lastRegrowAt"));
  assert.ok(winterJs.includes("Math.min(20000"), "stats() should report sub-0.2ms theoretical FPS headroom above 1000");
});

test("server enables cached compression, immutable headers, and whitelisted photo cache proxy", () => {
  const serverJs = fs.readFileSync(new URL("./server.js", import.meta.url), "utf8");
  assert.ok(serverJs.includes("PLACE_PHOTO_FILES"), "server must whitelist place photo IDs");
  assert.ok(serverJs.includes('app.get("/photos/:id"'), "server must expose local cached photo route");
  assert.ok(serverJs.includes("brotliCompressSync") && serverJs.includes("gzipSync"), "server must compress static text assets");
  assert.ok(serverJs.includes("public, max-age=31536000, immutable"), "server must set immutable cache headers for static media");
  assert.ok(indexHtml.includes("warmAssetsOnIdle()"), "index.html must warm remaining photos/map script on idle");
  assert.ok(swJs.includes('url.pathname.startsWith("/photos/")'), "sw.js must serve /photos/ Cache-First");
  assert.ok(swJs.includes('url.pathname.startsWith("/vendor/")'), "sw.js must serve /vendor/ Cache-First");
});

test("every card gets 2.5x deeper brushable snow caps with pre-sweep surface sync", () => {
  assert.ok(winterJs.includes("const maxCapHeight = isCompact ? 37.5 : 56.25;"), "card snow caps must be 2.5x deeper");
  assert.ok(winterJs.includes("const capMax = isCompact ? 37.5 : 56.25;"), "updateSurfaces must preserve 2.5x max snow height");
  for (const sel of [".places .place", ".feature", ".stop", ".creature", ".questcard", ".school", ".route", ".route-featured-banner", ".route-controls", ".map-panel", ".bison-feature", ".collection", ".closing"]) {
    assert.ok(winterJs.includes(`"${sel}"`), `HOST_SELECTOR must include ${sel}`);
  }
  assert.equal(winterJs.includes('".hero .map"'), false, "HOST_SELECTOR must not include borderless .hero .map");
  assert.ok(winterJs.includes("by >= surf.y - Math.max(48, pileH) - 24 && by <= surf.y + 34"), "brush hitbox must match 2.5x deeper snow caps");
});

test("maps, photos, and 3D models use full RAM/disk/SW prewarming and zero direct Wikimedia popups", () => {
  const serverJs = fs.readFileSync(new URL("./server.js", import.meta.url), "utf8");
  assert.ok(swJs.includes("./vendor/maplibre/maplibre-gl.js"), "sw.js must precache maplibre-gl.js");
  assert.ok(serverJs.includes("readDiskModelCache") && serverJs.includes("MODEL_CACHE_DIR"), "server must disk-cache proxied 3D models");
  assert.ok(serverJs.includes("prewarmCriticalStaticAssets"), "server must pre-compress critical assets into RAM on startup");
  assert.ok(serverJs.includes("HIT-MEM-800"), "server must fall back to cached 800px photo in RAM for smaller widths");
  assert.ok(serverJs.includes("MAX_COMPRESS_CACHE_ENTRIES = 160"), "compression cache must hold all static assets without eviction");
  assert.ok(indexHtml.includes("function localPlacePhotoUrl("), "index.html must centralize local cached place photo URLs");
  assert.ok(indexHtml.includes("img.src=localPlacePhotoUrl(id,800)"), "details modal must use instant local cached photo first");
  assert.ok(indexHtml.includes('rel="preconnect" href="https://core-renderer-tiles.maps.yandex.net"'), "Yandex tile host must use preconnect");
});

test("every snowy card (including revealed drawer panes) shakes snow off by mouse without any button", () => {
  assert.ok(winterJs.includes("function shakeCardSnow("), "shakeCardSnow must be implemented");
  assert.ok(winterJs.includes("function trackCardShakeGesture("), "trackCardShakeGesture must detect cursor/touch wiggle");
  assert.equal(winterJs.includes("winter-shake-btn"), false, "no shake button element may be created");
  assert.ok(winterJs.includes('attributeFilter: ["hidden"]'), "bodyMo must observe hidden attribute so tool drawer cards receive snow");
  assert.ok(winterJs.includes("shakenCount"), "stats() must track shaken cards");
  assert.ok(winterCss.includes("@keyframes winterCardShake"), "winterCardShake physical animation must be defined");
  assert.equal(winterCss.includes(".winter-shake-btn"), false, "no .winter-shake-btn styles may remain");
});

test("map teardown, rapid language switch cancellation, TTS prefetch guard, and editorial craft styles hold", () => {
  const routingJs = fs.readFileSync(new URL("./real-road-routing.js", import.meta.url), "utf8");
  const i18nJs = fs.readFileSync(new URL("./i18n.js", import.meta.url), "utf8");
  const voiceJs = fs.readFileSync(new URL("./voice-tts.js", import.meta.url), "utf8");

  assert.ok(routingJs.includes("map._zoomAnimated = false;"), "destroyLeafletMap must disarm zoom transition before remove()");
  assert.ok(routingJs.includes("gl.stop()") && routingJs.includes("gl.remove()"), "destroyLeafletMap must stop/remove MapLibre layer safely");
  assert.ok(routingJs.includes('err?.name === "AbortError"'), "OpenFreeMap async teardown must ignore AbortError");

  assert.ok(i18nJs.includes("abortActiveTranslateRequests()"), "setLanguage must abort previous language translate requests");
  assert.ok(i18nJs.includes("const concurrency = isLocalProxy ? 1 : 2;"), "local translate proxy batches must run sequentially to avoid 429 bursts");
  assert.ok(voiceJs.includes("if (nextPromise) nextPromise.catch(() => {});"), "prefetched TTS chunk must attach noop catch handler");
  assert.ok(voiceJs.includes("TTS_PLAYBACK_RATE = 1.0") && voiceJs.includes("webkitPreservesPitch = true"), "TTS playback must preserve natural pitch at natural 1.0x tempo including on Safari");

  assert.equal(winterCss.includes("feTurbulence"), false, "must avoid expensive live feTurbulence filter");
  assert.equal(winterCss.includes("body::after {"), false, "must not add an extra full-viewport body::after compositing overlay");
  assert.ok(winterCss.includes("repeating-linear-gradient("), "fluted glass header sheen and pure-CSS parchment texture must be present");
  assert.ok(winterCss.includes(".ui-icon"), "Iconoir-style monochrome SVG icon class must be styled");
  assert.ok(indexHtml.includes('class="ui-icon"'), "primary route CTAs must use crisp inline SVG icons");
  assert.ok(winterCss.includes("grid-template-columns: repeat(12, minmax(0, 1fr))"), "desktop features bento grid must be defined");
  assert.ok(winterCss.includes("html body main section.wrap.closing > a.btn.btn"), "closing CTA gold button must beat global pill specificity");
  assert.ok(winterCss.includes("max-width: 26ch !important;"), "closing heading must allow balanced 26ch width");
});

test("GitHub Pages photo URLs, single-active-WebGL #creatures-grid, mobile search wrap, and .glb SW cache hold", () => {
  assert.ok(indexHtml.includes('rel="preconnect" href="https://ajax.googleapis.com" crossorigin'), "ajax.googleapis.com must use preconnect");
  assert.ok(indexHtml.includes("function isStaticGitHubPages("), "index.html must detect static GitHub Pages host");
  assert.ok(indexHtml.includes("isStaticGitHubPages()?commonsFileUrl("), "localPlacePhotoUrl must bypass /photos/:id on GitHub Pages");
  assert.ok(indexHtml.includes("function creaturePosterHtml("), "inactive companion cards must render lightweight posters instead of 8 live WebGL viewers");
  assert.ok(indexHtml.includes("function mountCreaturePreview("), "clicking an unlocked companion must swap the single active WebGL viewer");
  assert.ok(indexHtml.includes("warmModelFile(activeCreatureId||\"stonewatch\")"), "warmAssetsOnIdle must prefetch the active companion model");
  assert.ok(winterCss.includes(".place-tools .mc-search-wrap,"), "mobile media query must make .mc-search-wrap span 100% width");
  assert.ok(swJs.includes("contentLen <= 20 * 1024 * 1024"), "sw.js must cache full 200 .glb models up to 20MB");
  assert.ok(swJs.includes("/\\/photos\\//i.test(url.pathname)"), "sw.js /photos/ match must be subpath-safe for GitHub Pages");
  assert.ok(swJs.includes("/\\/vendor\\//i.test(url.pathname)"), "sw.js /vendor/ match must be subpath-safe for GitHub Pages");
  const i18nJs = fs.readFileSync(new URL("./i18n.js", import.meta.url), "utf8");
  assert.ok(i18nJs.includes("let myMemoryBlockedUntil = 0;"), "i18n.js must circuit-break MyMemory CORS failures");
  assert.ok(i18nJs.includes("let clients5Blocked = true;"), "i18n.js must never call CORS-blocked clients5.google.com directly from browser");
  assert.ok(i18nJs.includes("!hasRemoteWorker && Date.now() >= browserGtxBlockedUntil"), "i18n.js must skip direct CORS-blocked fallbacks when Cloudflare Worker endpoint is configured");
});

test("DesignBookmark Motion v2 components, reduced-motion fallbacks, and publication metadata hold", () => {
  const manifest = JSON.parse(fs.readFileSync(new URL("./manifest.webmanifest", import.meta.url), "utf8"));
  for (const fnName of [
    "initOdometerCounters",
    "stepSpring",
    "initRollLinks",
    "initParallaxTickets",
    "initSpringStarRating",
    "initLoadingSuccessButtons",
    "initRouteStepProgress",
    "initReadAlongGuide",
  ]) {
    assert.ok(motionJs.includes(fnName), `motion-craft.js must include ${fnName}`);
  }
  assert.ok(motionJs.includes("mc-search-undo"), "vortex-clear undo button must be wired");
  for (const cls of [
    ".mc-seg-track.is-spring-driven",
    ".mc-seg-dark",
    ".mc-odo",
    ".mc-search-undo",
    ".mc-roll-link",
    ".mc-ticket",
    ".mc-star-rating",
    ".mc-btn-loading",
    ".is-action-done",
    ".mc-step-rail",
    "#guide-message.mc-read-in",
  ]) {
    assert.ok(winterCss.includes(cls), `winter-vibe.css must style ${cls}`);
  }
  assert.ok(winterCss.includes("15. DESIGNBOOKMARK MOTION V2 PACK"));
  assert.equal(manifest.theme_color, "#9e632f", "manifest theme_color must match page theme-color");
  assert.ok(indexHtml.includes('property="og:image" content="./pwa-512x512.png"'));
  assert.ok(indexHtml.includes('name="twitter:card" content="summary_large_image"'));
  assert.ok(indexHtml.includes('name="robots" content="index,follow"'));
});

test("all 20 postcard folders and archive images are complete, non-empty, valid JPEGs", () => {
  const places = [
    "mir", "nesvizh", "lida", "grodno", "kolozha", "torhovaya", "gervyaty",
    "kossovo", "ruzhany", "kamenets", "polotsk", "euphrosyne", "minsk",
    "troitskoye", "gomel", "krasnybereg", "zhilichi", "vitebsk-station",
    "novogrudok", "brest",
  ];
  const styles = ["real", "instant", "sunset", "winter", "mist", "night", "archive"];
  for (const id of places) {
    assert.ok(fs.existsSync(new URL(`./archive/${id}.jpg`, import.meta.url)), `Missing archive/${id}.jpg`);
    for (const st of styles) {
      for (const v of [1, 2, 3]) {
        const rel = `./postcards/${id}/${st}-${v}.jpg`;
        const buf = fs.readFileSync(new URL(rel, import.meta.url));
        assert.ok(buf.length > 20000, `${rel} too small (${buf.length} bytes)`);
        assert.equal(buf[0] === 0xff && buf[1] === 0xd8, true, `${rel} must be valid JPEG`);
      }
    }
  }
});

test("mobile polish guards: drawer tool links keep flex chevrons, tool tabs wrap, route-mode stays 2-col, and mobile inputs stay 16px", () => {
  const sitePolish = fs.readFileSync(new URL("./site-polish.css", import.meta.url), "utf8");
  const i18nJs = fs.readFileSync(new URL("./i18n.js", import.meta.url), "utf8");
  const companionJs = fs.readFileSync(new URL("./travel-companion-ui.js", import.meta.url), "utf8");
  assert.equal(motionJs.includes(".thaleora-drawer-tool-btn"), false, "initRollLinks must not hijack drawer tool buttons");
  assert.ok(motionJs.includes("while (remaining > 0)"), "stepSpring must sub-step across dropped mobile frames");
  assert.ok(motionJs.includes("belarus:i18n-mounted") && i18nJs.includes("belarus:i18n-mounted"), "i18n mount must wire language segmented pill immediately");
  assert.ok(motionJs.includes("belarus:tool-sheet-opened") && companionJs.includes("belarus:tool-sheet-opened"), "tool sheet open must wire tool tab pill cleanly");
  assert.ok(indexHtml.includes('classList.contains("tc-tool-sheet-open"))return;') && indexHtml.includes("quiz-jump-btn"), "quest jump must not scroll page behind open tool sheet");
  assert.ok(companionJs.includes("dockRect.top - 10"), "hero map popover must clear bottom floating dock on narrow mobile viewports");
  assert.ok(sitePolish.includes("flex-wrap: wrap;") && sitePolish.includes(".tc-tool-tabs"), "mobile tool tabs must wrap cleanly");
  assert.equal(/\.route-mode-switch\s*\{\s*grid-template-columns:\s*1fr\s*;/.test(sitePolish), false, "route-mode-switch must not stack into a 1-col pill egg at 360px");
  assert.ok(winterCss.includes("--progress-bar-height: 0px;"), "modal 3D companions must hide stray progress bar line");
  assert.ok(winterCss.includes("font-size: 16px !important;"), "mobile inputs must enforce 16px font-size to prevent iOS Safari auto-zoom");
});

test("iOS Safari and Android Chrome polish: -webkit-backdrop-filter, dvh fallbacks, and maskable icon precache", () => {
  const bisonCss = fs.readFileSync(new URL("./bison-guide.css", import.meta.url), "utf8");
  const guideCss = fs.readFileSync(new URL("./guide.css", import.meta.url), "utf8");
  const i18nCss = fs.readFileSync(new URL("./i18n.css", import.meta.url), "utf8");
  const travelEnhCss = fs.readFileSync(new URL("./travel-enhancements.css", import.meta.url), "utf8");

  assert.ok(bisonCss.includes("-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)"));
  assert.ok(guideCss.includes("-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)"));
  assert.ok(i18nCss.includes("-webkit-backdrop-filter: blur(2px);"));
  assert.ok(travelEnhCss.includes("-webkit-backdrop-filter: blur(5px);"));
  assert.ok(indexHtml.includes("-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);"));
  assert.ok(indexHtml.includes("-webkit-backdrop-filter:blur(5px);backdrop-filter:blur(5px)"));

  assert.ok(i18nCss.includes("max-height: min(82dvh, 560px);"));
  assert.ok(travelEnhCss.includes("max-height: 90dvh;"));
  assert.ok(swJs.includes("./pwa-maskable-512x512.png"));
  assert.ok(winterJs.includes("rgba(42, 22, 8, ${shadowAlpha})"), "snowflake sprites must use crisp dark-warm rim shadow");
  assert.ok(winterJs.includes("isCompact ? 115 : 220"), "snowflake density must remain clearly noticeable on desktop and mobile");
});



