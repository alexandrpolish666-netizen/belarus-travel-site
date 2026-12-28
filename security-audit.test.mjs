import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const workerSrcJs = fs.readFileSync(new URL("./cloudflare-worker/src/index.js", import.meta.url), "utf8");
const workerRootJs = fs.readFileSync(new URL("./cloudflare-worker/index.js", import.meta.url), "utf8");
const workerCompactJs = fs.readFileSync(new URL("./cloudflare-worker-index.js", import.meta.url), "utf8");
const serverJs = fs.readFileSync(new URL("./server.js", import.meta.url), "utf8");
const indexHtml = fs.readFileSync(new URL("./index.html", import.meta.url), "utf8");
const roadRoutingJs = fs.readFileSync(new URL("./real-road-routing.js", import.meta.url), "utf8");
const motionJs = fs.readFileSync(new URL("./motion-craft.js", import.meta.url), "utf8");
const travelEnhJs = fs.readFileSync(new URL("./travel-enhancements.js", import.meta.url), "utf8");
const exportDrawerJs = fs.readFileSync(new URL("./export-drawer.js", import.meta.url), "utf8");
const winterJs = fs.readFileSync(new URL("./winter-vibe.js", import.meta.url), "utf8");

test("worker verifySyncToken fails closed when signing secret is unconfigured", async () => {
  for (const [label, src] of [
    ["cloudflare-worker/src/index.js", workerSrcJs],
    ["cloudflare-worker/index.js", workerRootJs],
  ]) {
    const start = src.indexOf("async function verifySyncToken(");
    const end = src.indexOf("function resolveAllowedOrigin(", start);
    assert.ok(start !== -1 && end > start, `${label} must define verifySyncToken`);
    const fnBody = src.slice(start, end);
    assert.ok(fnBody.includes("if (!secret) return false;"), `${label} verifySyncToken must return false without secret`);
    assert.equal(fnBody.includes("if (!secret) return true;"), false, `${label} must not fail open`);

    const factory = new Function(`${fnBody}; return verifySyncToken;`);
    const verifySyncToken = factory();
    assert.equal(await verifySyncToken({}, "tg_12345", "1700000000000:" + "0".repeat(64)), false);
  }
});

test("worker fetchReferenceBlob restricts external reference fetches to HTTPS port 443 and allowlisted hosts", () => {
  for (const [label, src] of [
    ["cloudflare-worker/src/index.js", workerSrcJs],
    ["cloudflare-worker/index.js", workerRootJs],
    ["cloudflare-worker-index.js", workerCompactJs],
  ]) {
    const start = src.indexOf("async function fetchReferenceBlob(");
    const end = src.indexOf("async function blobToGeminiPart(", start);
    assert.ok(start !== -1 && end > start, `${label} must define fetchReferenceBlob`);
    const fnBody = src.slice(start, end);
    assert.ok(fnBody.includes('parsed.port && parsed.port !== "443"'), `${label} must block explicit non-443 ports`);
    assert.ok(fnBody.includes("ALLOWED_REFERENCE_HOSTS.has(parsed.hostname)"), `${label} must check host allowlist`);
    assert.ok(fnBody.includes('redirect: "manual"'), `${label} must manually validate redirects`);
  }
});

test("server static compression middleware enforces symlink and realpath confinement and exposes health capability", () => {
  const mwStart = serverJs.indexOf("app.use((req, res, next) => {");
  const mwEnd = serverJs.indexOf("app.use(\n  express.static(", mwStart);
  assert.ok(mwStart !== -1 && mwEnd > mwStart);
  const mwBody = serverJs.slice(mwStart, mwEnd);
  assert.ok(mwBody.includes("fs.lstatSync(abs)"), "compression middleware must lstat target path");
  assert.ok(mwBody.includes("lstat.isSymbolicLink()"), "compression middleware must reject symlinks");
  assert.ok(mwBody.includes("fs.realpathSync(__dirname)"), "compression middleware must resolve real base dir");
  assert.ok(mwBody.includes("realTarget.startsWith(realBase + path.sep)"), "compression middleware must confine realpath");

  assert.ok(serverJs.includes('app.get("/api/health"'), "server must expose /api/health capability check");
  assert.ok(serverJs.includes("devExport: isAuthorizedDevExportReq(req)"), "/api/health must reflect devExport auth");
});

test("map popups avoid inline onclick/onerror attributes and guard async Yandex mount", () => {
  const hintStart = indexHtml.indexOf("function buildYandexHintHtml(");
  const popupEnd = indexHtml.indexOf("window.__belarusAtlasData=", hintStart);
  const yandexPopupSection = indexHtml.slice(hintStart, popupEnd);
  assert.equal(/onclick=/i.test(yandexPopupSection), false, "Yandex popup builders must not emit inline onclick");
  assert.equal(/onerror=/i.test(yandexPopupSection), false, "Yandex popup builders must not emit inline onerror");
  assert.ok(yandexPopupSection.includes("data-place-details="), "Yandex balloon action must use data-place-details attribute");
  assert.ok(yandexPopupSection.includes("bindMapPopupDelegation"), "Map host must delegate popup click and image error events");

  const yandexMountStart = indexHtml.indexOf("function tryMountYandex(", popupEnd);
  const yandexEnd = indexHtml.indexOf("async function initializeMap(", yandexMountStart);
  const yandexMountSection = indexHtml.slice(yandexMountStart, yandexEnd);
  assert.ok(yandexMountSection.includes("mountedMap.destroy()"), "Stale async Yandex mount must destroy orphaned map instance");

  const offlineStart = indexHtml.indexOf("function renderOfflineMap(");
  const offlineEnd = indexHtml.indexOf("const buildings=[", offlineStart);
  const offlineSection = indexHtml.slice(offlineStart, offlineEnd);
  assert.equal(/onerror=/i.test(offlineSection), false, "Offline map popover must not use inline onerror");

  const rrMarkStart = roadRoutingJs.indexOf("const hintHtml =");
  const rrMarkEnd = roadRoutingJs.indexOf("const mark = new window.ymaps.Placemark", rrMarkStart);
  const rrMarkSection = roadRoutingJs.slice(rrMarkStart, rrMarkEnd);
  assert.equal(/onclick=/i.test(rrMarkSection), false, "road-routing balloon must not use inline onclick");
  assert.equal(/onerror=/i.test(rrMarkSection), false, "road-routing popup must not use inline onerror");
  assert.ok(rrMarkSection.includes("data-place-details="), "road-routing balloon must use data-place-details");
});

test("travel-enhancements esc escapes single quotes", () => {
  const start = travelEnhJs.indexOf("function esc(str)");
  const end = travelEnhJs.indexOf("function getUnlockedGear(", start);
  const fnBody = travelEnhJs.slice(start, end);
  assert.ok(fnBody.includes("&#39;"), "esc() must escape single quotes");
  const factory = new Function(`${fnBody}; return esc;`);
  const esc = factory();
  assert.equal(esc(`'hello' <"world">&`), "&#39;hello&#39; &lt;&quot;world&quot;&gt;&amp;");
});

test("Lenis does not break Leaflet global resolution and vendor/leaflet resolves immediately", () => {
  assert.ok(motionJs.includes("window.leaflet") && motionJs.includes("window.L = window.leaflet"), "motion-craft.js must restore Leaflet global after Lenis");
  const rrStart = roadRoutingJs.indexOf("function resolveGlobalLeaflet()");
  const rrEnd = roadRoutingJs.indexOf("function hasWebGLSupport()", rrStart);
  const rrBody = roadRoutingJs.slice(rrStart, rrEnd);
  assert.ok(rrBody.includes("resolveGlobalLeaflet()"), "ensureLeaflet and loadScript must resolve Leaflet via resolveGlobalLeaflet");
  assert.ok(rrBody.includes("window.leaflet"), "resolveGlobalLeaflet must check window.leaflet fallback when window.L was clobbered");
});

test("export-drawer filters restricted backend files in non-dev preview and winter-vibe preserves mouse shake", () => {
  assert.ok(exportDrawerJs.includes("DEV_RESTRICTED_PATHS"), "export-drawer.js must track dev-restricted backend files");
  assert.ok(exportDrawerJs.includes("/api/health"), "export-drawer.js must check /api/health capability before rendering restricted files");
  assert.equal(winterJs.includes("winter-shake-btn"), false, "no shake button may be present");
  assert.ok(winterJs.includes("bottomMax = isCompact ? 5 : 8"), "bottom snow band must stay compact and subtle");

  const imgCfg = fs.readFileSync(new URL("./image-config.js", import.meta.url), "utf8");
  const envEx = fs.readFileSync(new URL("./.env.example", import.meta.url), "utf8");
  assert.equal(/FISH_API_KEY|GEMINI_API_KEY/i.test(imgCfg), false, "image-config.js must never hold private Fish/Gemini keys");
  assert.equal(/AIza[0-9A-Za-z_-]{20,}/.test(envEx), false, ".env.example must not contain hardcoded secrets");
});

test("server hardens /api/download headers and registers global error fallback", () => {
  const dlStart = serverJs.indexOf('app.get("/api/download"');
  const dlEnd = serverJs.indexOf('app.get("/api/download-zip"', dlStart);
  assert.ok(dlStart !== -1 && dlEnd > dlStart);
  const dlBody = serverJs.slice(dlStart, dlEnd);
  assert.ok(dlBody.includes('res.setHeader("X-Content-Type-Options", "nosniff")'), "/api/download must enforce nosniff");
  assert.ok(dlBody.includes('res.setHeader("Cache-Control", "no-store")'), "/api/download must disable caching");
  assert.ok(serverJs.includes("app.use((err, _req, res, _next) => {"), "server must register a fallback Express error handler");
});

test("all Gemini API calls run server-side and metadata.json includes MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API", () => {
  const meta = JSON.parse(fs.readFileSync(new URL("./metadata.json", import.meta.url), "utf8"));
  assert.ok(Array.isArray(meta.majorCapabilities), "metadata.json must include majorCapabilities array");
  assert.ok(
    meta.majorCapabilities.includes("MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"),
    "metadata.json majorCapabilities must include MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"
  );
  assert.ok(
    Array.isArray(meta.capabilities) && meta.capabilities.includes("MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"),
    "metadata.json capabilities must preserve MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"
  );

  assert.ok(serverJs.includes('import { GoogleGenAI } from "@google/genai"'), "server.js must import GoogleGenAI from @google/genai");
  assert.ok(serverJs.includes('process.env.GEMINI_API_KEY'), "server.js must access Gemini API via process.env.GEMINI_API_KEY");
  assert.ok(serverJs.includes('/api/gemini/generate'), "server.js must provide server-side /api/gemini/generate route");

  // Client-side scripts must not use legacy AI Studio key selectors
  for (const clientFile of ["alice-ai.js", "travel-companion-ui.js", "index.html", "voice-tts.js"]) {
    const content = fs.readFileSync(new URL(`./${clientFile}`, import.meta.url), "utf8");
    assert.equal(
      /hasSelectedApiKey|openSelectKey|window\.aistudio/i.test(content),
      false,
      `${clientFile} must not use legacy client-side key-selection helpers`
    );
    assert.equal(
      /@google\/genai/i.test(content),
      false,
      `${clientFile} must not import @google/genai on the client`
    );
  }
});

