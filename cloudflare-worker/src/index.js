const GEMINI_CHAT_MODEL = "gemini-helium";
const CHAT_MODEL_FAST = "@cf/meta/llama-3.1-8b-instruct-fast";
const CHAT_MODEL_FALLBACK = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MODEL_FLUX2_9B = "@cf/black-forest-labs/flux-2-klein-9b";
const MODEL_FLUX2_4B = "@cf/black-forest-labs/flux-2-klein-4b";
const MODEL_SCHNELL = "@cf/black-forest-labs/flux-1-schnell";
const MODEL_SDXL_LIGHTNING = "@cf/bytedance/stable-diffusion-xl-lightning";
const MODEL_DREAMSHAPER_LCM = "@cf/lykon/dreamshaper-8-lcm";
const MODEL_PHOENIX = "@cf/leonardo/phoenix-1.0";
const MAX_PROMPT_LENGTH = 2048;

// Пул URL запасных Cloudflare Workers (#2 ... #10) на других аккаунтах.
// Когда лимит 10 000 Neurons у основного воркера (#1) исчерпан, он сам перенаправляет
// генерацию фото/чата на #2 -> #3 ... -> #10, кэширует результат в общий R2-бакет
// и автоматически возвращается к #1 после сброса квоты (00:01 UTC).
const MAX_CF_RELAY_WORKERS = 9;
const DEFAULT_CF_RELAY_WORKERS = [
  "https://shiny-queen-fa85.alexpolishchuk999.workers.dev", // #2 резервный Cloudflare Worker
  "https://quiet-queen-41e0.alexpolishchyk2.workers.dev", // #3 резервный Cloudflare Worker
  "https://proud-morning-9f6a.alexpolishchyk3.workers.dev", // #4 резервный Cloudflare Worker
  "https://flat-wave-c9f0.matveybatis.workers.dev", // #5 резервный Cloudflare Worker
  "https://purple-mud-9fd4.mishapidor6666.workers.dev", // #6 резервный Cloudflare Worker
  "https://soft-union-1ab2.polisukv093.workers.dev", // #7 резервный Cloudflare Worker
  "", // #8 резервный Cloudflare Worker
  "", // #9 резервный Cloudflare Worker
  "", // #10 резервный Cloudflare Worker
];
const cfRelayCooldowns = new Map();
let selfAiNeuronsExhaustedUntil = 0;

function isWorkersAiDailyLimitMessage(msg = "") {
  return /neurons|daily.*limit|allocation|limit reached|exceeded.*quota|4006|quota/i.test(String(msg || ""));
}

function isSelfAiHealthy(nowMs = Date.now()) {
  if (!selfAiNeuronsExhaustedUntil) return true;
  if (nowMs >= selfAiNeuronsExhaustedUntil) {
    selfAiNeuronsExhaustedUntil = 0;
    return true;
  }
  return false;
}

function noteSelfAiLimitIfExhausted(msg = "", nowMs = Date.now()) {
  if (isWorkersAiDailyLimitMessage(msg)) {
    const resetAt = Date.UTC(
      new Date(nowMs).getUTCFullYear(),
      new Date(nowMs).getUTCMonth(),
      new Date(nowMs).getUTCDate() + 1,
      0,
      1,
      0
    );
    selfAiNeuronsExhaustedUntil = Math.max(selfAiNeuronsExhaustedUntil, resetAt);
    return true;
  }
  return false;
}

function sanitizeRelayWorkerUrl(rawUrl, selfOrigin = "") {
  if (typeof rawUrl !== "string") return "";
  const clean = rawUrl.trim();
  if (!clean || clean.length > 400) return "";
  let parsed;
  try {
    parsed = new URL(clean);
  } catch {
    return "";
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash) {
    return "";
  }
  if (parsed.port && parsed.port !== "443") return "";
  const host = parsed.hostname.toLowerCase();
  if (!/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.workers\.dev$/i.test(host)) return "";
  if (selfOrigin && parsed.origin.toLowerCase() === String(selfOrigin).trim().toLowerCase()) return "";
  return parsed.origin;
}

function collectRelayWorkerPool(env = {}, selfOrigin = "") {
  const pool = [];
  const seen = new Set();
  const pushSafe = (rawUrl) => {
    if (pool.length >= MAX_CF_RELAY_WORKERS) return;
    const safe = sanitizeRelayWorkerUrl(rawUrl, selfOrigin);
    if (!safe || seen.has(safe)) return;
    seen.add(safe);
    pool.push(safe);
  };
  for (let i = 2; i <= 10; i += 1) {
    pushSafe(env?.[`CF_RELAY_URL_${i}`]);
    pushSafe(env?.[`CF_WORKER_${i}`]);
    pushSafe(env?.[`ALICE_WORKER_URL_${i}`]);
    pushSafe(env?.[`CF_RELAY_${i}`]);
  }
  const listRaw = env?.CF_RELAY_URLS || env?.ALICE_WORKER_URLS || "";
  if (typeof listRaw === "string" && listRaw.trim()) {
    for (const part of listRaw.split(/[\r\n,;]+/)) {
      pushSafe(part);
    }
  }
  for (const rawUrl of DEFAULT_CF_RELAY_WORKERS) {
    pushSafe(rawUrl);
  }
  return pool;
}

function resolveAvailableRelayWorkers(env = {}, selfOrigin = "", nowMs = Date.now()) {
  const all = collectRelayWorkerPool(env, selfOrigin);
  for (const [k, until] of cfRelayCooldowns.entries()) {
    if (!Number.isFinite(until) || nowMs >= until) cfRelayCooldowns.delete(k);
  }
  return all.filter((u) => nowMs >= (cfRelayCooldowns.get(u) || 0));
}

async function relayAiRequestToPool(env = {}, payload = {}, selfOrigin = "", nowMs = Date.now()) {
  const available = resolveAvailableRelayWorkers(env, selfOrigin, nowMs);
  if (!available.length) return null;
  const resetMidnight = Date.UTC(
    new Date(nowMs).getUTCFullYear(),
    new Date(nowMs).getUTCMonth(),
    new Date(nowMs).getUTCDate() + 1,
    0,
    1,
    0
  );
  const fullPool = collectRelayWorkerPool(env, selfOrigin);
  let lastError = "";
  let sawDailyLimit = false;
  for (const targetUrl of available) {
    const slotNum = fullPool.indexOf(targetUrl) + 2;
    try {
      const res = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-Alice-Relay-Hop": "1",
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(26000),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data) {
        if (payload.mode === "image" && typeof data.imageUrl === "string" && data.imageUrl.startsWith("data:image/")) {
          cfRelayCooldowns.delete(targetUrl);
          return { ok: true, slot: slotNum, url: targetUrl, data };
        }
        if (payload.mode !== "image" && (data.text || data.answer || data.prompt || data.translations)) {
          cfRelayCooldowns.delete(targetUrl);
          return { ok: true, slot: slotNum, url: targetUrl, data };
        }
      }
      const errMsg = String(data?.error || `HTTP ${res.status}`);
      const isDaily = res.status === 429 && (data?.dailyLimitReached || data?.errorCode === "cf_daily_limit" || isWorkersAiDailyLimitMessage(errMsg));
      if (isDaily) {
        cfRelayCooldowns.set(targetUrl, resetMidnight);
        sawDailyLimit = true;
      } else {
        cfRelayCooldowns.set(targetUrl, nowMs + 65 * 1000);
      }
      lastError = errMsg;
    } catch (err) {
      cfRelayCooldowns.set(targetUrl, nowMs + 65 * 1000);
      lastError = err instanceof Error ? err.message : String(err || "Relay network error");
    }
  }
  return { ok: false, error: lastError, dailyLimitReached: sawDailyLimit };
}

const ALLOWED_REFERENCE_HOSTS = new Set([
  "commons.wikimedia.org",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "alexandrpolish666-netizen.github.io"
]);

const ALLOWED_WORKER_MODES = new Set([
  "tts",
  "hydrogen-stress",
  "chat",
  "translate",
  "verify-visit",
  "verify-detail",
  "stt",
  "reviews-list",
  "reviews-add",
  "sync-pull",
  "sync-push",
  "bot-info",
  "telegram-login-verify",
  "maps-config",
  "ref-photo",
  "health",
  "image"
]);

const DANGEROUS_PROTO_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function sanitizeJsonValue(value, depth = 0) {
  if (depth > 8 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => sanitizeJsonValue(item, depth + 1));
  const out = {};
  for (const key of Object.keys(value)) {
    if (DANGEROUS_PROTO_KEYS.has(key)) continue;
    out[key] = sanitizeJsonValue(value[key], depth + 1);
  }
  return out;
}

function cleanPlainTextField(raw, maxLen = 600) {
  return String(raw || "")
    .replace(/[\u0000-\u001F\u007F<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

async function signSyncToken(env, syncKey, ttlMs = 30 * 86400 * 1000) {
  const secret = String(env?.SYNC_HMAC_SECRET || env?.TELEGRAM_BOT_TOKEN || "").trim();
  if (!secret || !syncKey) return "";
  const exp = String(Date.now() + ttlMs);
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(`sync-tok:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sigBuf = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${syncKey}:${exp}`)));
  const sigHex = Array.from(sigBuf, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${exp}:${sigHex}`;
}

async function verifySyncToken(env, syncKey, token) {
  const secret = String(env?.SYNC_HMAC_SECRET || env?.TELEGRAM_BOT_TOKEN || "").trim();
  if (!secret) return false;
  const parts = String(token || "").trim().split(":");
  if (parts.length !== 2 || !/^\d{10,16}$/.test(parts[0]) || !/^[0-9a-f]{64}$/i.test(parts[1])) return false;
  const expMs = Number(parts[0]);
  if (!Number.isFinite(expMs) || expMs < Date.now()) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(`sync-tok:${secret}`), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sigBuf = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`${syncKey}:${parts[0]}`)));
  const expected = Array.from(sigBuf, (b) => b.toString(16).padStart(2, "0")).join("");
  const received = parts[1].toLowerCase();
  let diff = 0;
  for (let i = 0; i < 64; i += 1) diff |= expected.charCodeAt(i) ^ received.charCodeAt(i);
  return diff === 0;
}

function resolveAllowedOrigin(originHeader, envAllowedCsv = "") {
  const origin = String(originHeader || "").trim();
  if (!origin) return "";
  const explicitList = String(envAllowedCsv || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (explicitList.includes(origin)) return origin;
  if (
    origin === "https://alexandrpolish666-netizen.github.io" ||
    origin === "https://web.telegram.org" ||
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/i.test(origin) ||
    /^https:\/\/ais-(?:dev|pre)-[a-z0-9-]+\.[a-z0-9-]+\.run\.app$/i.test(origin) ||
    /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:aistudio\.google\.com|googleusercontent\.com)$/i.test(origin)
  ) {
    return origin;
  }
  return "";
}

function jsonResponse(payload, status, allowedOrigin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "X-Permitted-Cross-Domain-Policies": "none",
    "Referrer-Policy": "no-referrer"
  };
  if (allowedOrigin) {
    headers["Access-Control-Allow-Origin"] = allowedOrigin;
    headers["Access-Control-Allow-Methods"] = "GET, POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
    headers["Access-Control-Max-Age"] = "86400";
    headers.Vary = "Origin";
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

async function sha256Hex(input) {
  const str = String(input || "");
  if (typeof crypto !== "undefined" && crypto?.subtle && typeof TextEncoder !== "undefined") {
    const bytes = new TextEncoder().encode(str);
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < str.length; i += 1) {
    const c = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (c + i), 0x85ebca6b) >>> 0;
  }
  return h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0");
}

function getR2Bucket(env) {
  return env?.AUDIO_CACHE || env?.TTS_CACHE || env?.IMAGE_CACHE || env?.POSTCARD_CACHE || null;
}

async function readTtsR2Cache(env, cacheKey) {
  const r2 = getR2Bucket(env);
  if (r2 && typeof r2.get === "function") {
    try {
      const obj = await r2.get(`tts/v3/${cacheKey}.mp3`);
      if (obj) {
        const bytes = new Uint8Array(await obj.arrayBuffer());
        if (bytes.byteLength > 256) {
          return {
            bytes,
            mimeType: obj.httpMetadata?.contentType || "audio/mpeg",
            voice: obj.customMetadata?.voice || "",
            provider: obj.customMetadata?.provider || ""
          };
        }
      }
    } catch {}
  }
  return null;
}

async function readTtsEdgeCache(cacheKey) {
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const edgeHit = await caches.default.match(`https://belarus-cache.internal/v3/tts/${cacheKey}.mp3`);
      if (edgeHit?.ok) {
        const bytes = new Uint8Array(await edgeHit.arrayBuffer());
        if (bytes.byteLength > 256) {
          return {
            bytes,
            mimeType: edgeHit.headers.get("content-type") || "audio/mpeg",
            voice: edgeHit.headers.get("x-tts-voice") || "",
            provider: edgeHit.headers.get("x-tts-provider") || ""
          };
        }
      }
    }
  } catch {}
  return null;
}

async function writeTtsEdgeCache(cacheKey, audioBytes, mimeType = "audio/mpeg", voice = "", provider = "") {
  try {
    if (typeof caches !== "undefined" && caches.default) {
      await caches.default.put(
        `https://belarus-cache.internal/v3/tts/${cacheKey}.mp3`,
        new Response(audioBytes, {
          headers: {
            "Content-Type": mimeType,
            "Cache-Control": "public, max-age=31536000",
            ...(voice ? { "X-TTS-Voice": String(voice) } : {}),
            ...(provider ? { "X-TTS-Provider": String(provider) } : {})
          },
        })
      );
    }
  } catch {}
}

async function writeTtsCache(env, ctx, cacheKey, audioBytes, mimeType = "audio/mpeg", voice = "", provider = "") {
  const tasks = [];
  const r2 = getR2Bucket(env);
  if (r2 && typeof r2.put === "function") {
    tasks.push(
      r2.put(`tts/v3/${cacheKey}.mp3`, audioBytes, {
        httpMetadata: { contentType: mimeType },
        ...(voice || provider ? { customMetadata: { voice: String(voice || ""), provider: String(provider || "") } } : {})
      }).catch(() => {})
    );
  }
  tasks.push(writeTtsEdgeCache(cacheKey, audioBytes, mimeType, voice, provider));
  const all = Promise.all(tasks);
  if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(all);
  else await all;
}

async function readImageCache(env, cacheKey) {
  const r2 = getR2Bucket(env);
  if (r2 && typeof r2.get === "function") {
    try {
      const obj = await r2.get(`img/${cacheKey}.json`);
      if (obj) {
        const parsed = await obj.json().catch(() => null);
        if (parsed?.imageUrl) return parsed;
      }
    } catch {}
  }
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const edgeHit = await caches.default.match(`https://belarus-cache.internal/v1/image/${cacheKey}`);
      if (edgeHit?.ok) {
        const parsed = await edgeHit.json().catch(() => null);
        if (parsed?.imageUrl) return parsed;
      }
    }
  } catch {}
  return null;
}

async function writeImageCache(env, ctx, cacheKey, payload) {
  const serialized = JSON.stringify({
    imageUrl: payload.imageUrl,
    modelUsed: payload.modelUsed,
    usedReferencePhoto: Boolean(payload.usedReferencePhoto)
  });
  const tasks = [];
  const r2 = getR2Bucket(env);
  if (r2 && typeof r2.put === "function") {
    tasks.push(
      r2.put(`img/${cacheKey}.json`, serialized, {
        httpMetadata: { contentType: "application/json; charset=utf-8" }
      }).catch(() => {})
    );
  }
  try {
    if (typeof caches !== "undefined" && caches.default) {
      tasks.push(
        caches.default.put(
          `https://belarus-cache.internal/v1/image/${cacheKey}`,
          new Response(serialized, {
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "public, max-age=604800"
            }
          })
        ).catch(() => {})
      );
    }
  } catch {}
  if (tasks.length) {
    const all = Promise.all(tasks);
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(all);
    else await all;
  }
}

function bytesToBase64(bytes) {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function imageToBase64(image) {
  if (typeof image === "string") {
    const value = image.replace(/^data:image\/[^;]+;base64,/i, "");
    return value.length > 32 ? value : "";
  }
  const buffer =
    image instanceof ReadableStream
      ? await new Response(image).arrayBuffer()
      : image instanceof ArrayBuffer
        ? image
        : ArrayBuffer.isView(image)
          ? image.buffer.slice(image.byteOffset, image.byteOffset + image.byteLength)
          : null;
  if (!buffer || buffer.byteLength < 64) return "";
  return bytesToBase64(new Uint8Array(buffer));
}

async function resultToBase64(result) {
  for (const image of [result?.image, result?.result?.image, result]) {
    const base64 = await imageToBase64(image);
    if (base64) return base64;
  }
  return "";
}

const WORKER_PLACE_CATALOG = [
  { id: "mir", re: /мирск|посел[ое]к\s+мир|mir[\s_-]?castle/i, en: "Mir Castle in Belarus, 16th-century Gothic-Renaissance red-brick square fortress with four corner towers and central gate tower capped by steep red-tiled roofs and distinctive white plastered niches" },
  { id: "nesvizh", re: /несвиж|radziwill|радзивил/i, en: "Nesvizh Palace in Belarus, historic Radziwill residence with yellow-and-white baroque facades, central arched courtyard wings, clock-bell tower, red-tiled roofs, earthen ramparts and surrounding park pond" },
  { id: "lida", re: /лидск|город\s+лида|lida/i, en: "Lida Castle in Belarus, monumental 14th-century medieval trapezoidal fortress built of dark red brick and rough fieldstone with tall stepped defensive walls and two red-tiled corner towers" },
  { id: "grodno", re: /старый\s+замок|замок.*гродн/i, en: "Old Grodno Castle in Belarus standing high on Castle Hill above the Neman River with stone and brick Renaissance fortifications and entrance bridge" },
  { id: "kolozha", re: /колож|борисоглебск/i, en: "Kalozha Church of Saints Boris and Gleb in Grodno, 12th-century Old Rus brick church with unique colorful polished boulders and majolica crosses inlaid in walls and steep wooden side wall" },
  { id: "torhovaya", re: /советск\w*\s+улиц|торгов\w*\s+улиц/i, en: "Sovetskaya pedestrian street in historic Grodno Belarus lined with warm pastel 19th-century townhouses, wrought-iron balconies and cobblestone pavement" },
  { id: "gervyaty", re: /гервят|троицк\w*\s+кост/i, en: "Church of the Holy Trinity in Gervyaty Belarus, soaring red-brick Neo-Gothic cathedral with a needle-sharp 61-meter bell spire, pointed lancet windows and manicured evergreen gardens" },
  { id: "kossovo", re: /коссов|пусловск|меречовщин/i, en: "Kossovo Palace (Puslovsky Palace) in Belarus, romantic white-and-cream Neo-Gothic fairytale palace with crenellated octagonal turrets, pointed arches and terraced green hillside" },
  { id: "ruzhany", re: /ружан|сапег/i, en: "Ruzhany Palace of the Sapieha family in Belarus, grand 18th-century classical palace complex featuring a restored arched triumphal entrance gate, red-tiled flank pavilions and historic colonnade ruins" },
  { id: "kamenets", re: /каменец|белая\s+вежа|kam[ey]nets/i, en: "Tower of Kamenets in Belarus, solemn 13th-century 30-meter cylindrical red-brick defensive donjon tower crowned with rectangular battlements on a grassy riverbank mound" },
  { id: "polotsk", re: /софийск\w*\s+собор|полоцк.*софи/i, en: "Saint Sophia Cathedral in Polotsk Belarus, gleaming white Vilna Baroque twin-towered cathedral perched above the steep bank of the Western Dvina River" },
  { id: "euphrosyne", re: /ефросин|спасо-ефросин/i, en: "Spaso-Euphrosyne Convent in Polotsk Belarus, serene white-walled 12th-century Transfiguration Church topped by a helmet dome and golden monastery bell towers" },
  { id: "minsk", re: /ратуш|верхн\w*\s+город.*минск/i, en: "Minsk City Hall in Upper Town Belarus, classic snow-white neoclassical building with symmetrical columned portico, clock tower spire and cobblestone Freedom Square" },
  { id: "troitskoye", re: /троицк\w*\s+предмест/i, en: "Trinity Suburb in Minsk Belarus, picturesque historic riverside quarter of low-rise ochre, cream and terracotta houses with red-tiled roofs beside the Svisloch River" },
  { id: "gomel", re: /гомел|румянцев|паскевич/i, en: "Gomel Rumyantsev-Paskevich Palace in Belarus, golden-ochre and white neoclassical residence with central belvedere dome, grand columns and riverside park" },
  { id: "krasnybereg", re: /красн\w*\s+берег|козелл-поклевск/i, en: "Kozell-Poklevsky Manor in Krasny Bereg Belarus, romantic late-19th-century red-brick eclectic mansion with steep dark roofs, decorative turrets and arched windows" },
  { id: "zhilichi", re: /жилич|булгак/i, en: "Bulgak Palace in Zhilichi Belarus, grand 19th-century yellow-and-white classical palace courtyard with curved colonnade wings and Corinthian portico" },
  { id: "vitebsk-station", re: /витебск\w*\s+вокзал|вокзал.*витебск/i, en: "Vitebsk Railway Station in Belarus, stately postwar neoclassical station facade in warm cream and terracotta with triple arched entrance and clock tower" },
  { id: "novogrudok", re: /новогруд/i, en: "Novogrudok Castle Ruins in Belarus, dramatic medieval red-brick and stone Church and Shield tower remnants standing high atop grassy Castle Hill" }
];

const VALID_SYNC_PLACE_IDS = new Set([
  "mir", "nesvizh", "lida", "grodno", "kolozha",
  "torhovaya", "gervyaty", "kossovo", "ruzhany", "kamenets",
  "polotsk", "euphrosyne", "minsk", "troitskoye",
  "gomel", "krasnybereg", "zhilichi", "vitebsk-station", "novogrudok"
]);
const VALID_SYNC_CREATURE_IDS = new Set([
  "stonewatch", "brickfox", "scrollwing", "towerbug",
  "ironowl", "riverbloom", "spirestag", "lightcat"
]);

function normalizeSyncKey(raw) {
  const clean = typeof raw === "string" ? raw.trim() : "";
  return /^(?:tg_\d{4,20}|room_[A-Za-z0-9_-]{3,48})$/.test(clean) ? clean : "";
}

function sanitizePlaceIdArray(list) {
  if (!Array.isArray(list)) return [];
  const out = [];
  const seen = new Set();
  for (const raw of list) {
    const id = typeof raw === "string" ? raw.trim() : "";
    if (id && VALID_SYNC_PLACE_IDS.has(id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

function sanitizeSyncState(raw = {}) {
  const active = typeof raw?.activeCreatureId === "string" && VALID_SYNC_CREATURE_IDS.has(raw.activeCreatureId.trim())
    ? raw.activeCreatureId.trim()
    : "stonewatch";
  const travelerName = typeof raw?.travelerName === "string" ? raw.travelerName.trim().slice(0, 32) : "";
  const updatedAtNum = Number(raw?.updatedAt);
  const favUpdatedAtNum = Number(raw?.favoritesUpdatedAt);
  const cleanBingo = {};
  if (raw?.detailBingo && typeof raw.detailBingo === "object") {
    for (const [pid, arr] of Object.entries(raw.detailBingo)) {
      if (!VALID_SYNC_PLACE_IDS.has(pid) || !Array.isArray(arr)) continue;
      const indices = [...new Set(arr.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n >= 0 && n <= 8))];
      if (indices.length) cleanBingo[pid] = indices;
    }
  }
  const activeAccessory = typeof raw?.activeAccessory === "string" ? raw.activeAccessory.trim().slice(0, 32) : "";
  const activeMood = typeof raw?.activeMood === "string" ? raw.activeMood.trim().slice(0, 32) : "";
  const eventReminders = typeof raw?.eventReminders === "boolean" ? raw.eventReminders : false;
  return {
    visited: sanitizePlaceIdArray(raw?.visited),
    verified: sanitizePlaceIdArray(raw?.verified),
    favorites: sanitizePlaceIdArray(raw?.favorites),
    favoritesUpdatedAt: Number.isFinite(favUpdatedAtNum) && favUpdatedAtNum > 0 ? favUpdatedAtNum : 0,
    activeCreatureId: active,
    travelerName,
    detailBingo: cleanBingo,
    activeAccessory,
    activeMood,
    eventReminders,
    updatedAt: Number.isFinite(updatedAtNum) && updatedAtNum > 0 ? updatedAtNum : 0
  };
}

function mergeCloudSyncPayloads(existing = {}, incoming = {}) {
  const prev = sanitizeSyncState(existing);
  const next = sanitizeSyncState(incoming);
  const union = (a, b) => [...new Set([...a, ...b])];
  const hasPrev = Boolean(prev.visited.length || prev.verified.length || prev.favorites.length || Object.keys(prev.detailBingo).length || prev.updatedAt > 0 || prev.favoritesUpdatedAt > 0);
  const pickNewer = !hasPrev || next.updatedAt === 0 || next.updatedAt >= prev.updatedAt;
  const hasIncomingFavTs = next.favoritesUpdatedAt > 0;
  const hasPrevFavTs = prev.favoritesUpdatedAt > 0;
  let mergedFavorites;
  let mergedFavUpdatedAt = Math.max(prev.favoritesUpdatedAt || 0, next.favoritesUpdatedAt || 0);
  if (hasIncomingFavTs || hasPrevFavTs) {
    if (!hasPrev || (hasIncomingFavTs && next.favoritesUpdatedAt >= prev.favoritesUpdatedAt)) {
      mergedFavorites = next.favorites;
    } else {
      mergedFavorites = prev.favorites;
    }
  } else {
    mergedFavorites = union(prev.favorites, next.favorites);
  }
  const mergedBingo = { ...prev.detailBingo };
  for (const [pid, arr] of Object.entries(next.detailBingo)) {
    mergedBingo[pid] = [...new Set([...(mergedBingo[pid] || []), ...arr])];
  }
  const nextHasAccessory = Object.prototype.hasOwnProperty.call(incoming || {}, "activeAccessory");
  const nextHasMood = Object.prototype.hasOwnProperty.call(incoming || {}, "activeMood");
  const nextHasName = typeof incoming?.travelerName === "string" && incoming.travelerName.trim().length > 0 && incoming.travelerName.trim() !== "Путешественник";
  return {
    visited: union(prev.visited, next.visited),
    verified: union(prev.verified, next.verified),
    favorites: mergedFavorites,
    favoritesUpdatedAt: mergedFavUpdatedAt,
    activeCreatureId: pickNewer ? (next.activeCreatureId || prev.activeCreatureId) : (prev.activeCreatureId || next.activeCreatureId),
    travelerName: pickNewer && nextHasName ? next.travelerName : (prev.travelerName || next.travelerName || ""),
    detailBingo: mergedBingo,
    activeAccessory: pickNewer && nextHasAccessory ? next.activeAccessory : prev.activeAccessory,
    activeMood: pickNewer && nextHasMood ? next.activeMood : prev.activeMood,
    eventReminders: Boolean(pickNewer ? (incoming.eventReminders !== undefined ? next.eventReminders : prev.eventReminders) : prev.eventReminders),
    updatedAt: Math.max(prev.updatedAt || 0, next.updatedAt || 0, mergedFavUpdatedAt || 0, Date.now())
  };
}

async function readCloudSyncState(env, keyHash) {
  const r2 = getR2Bucket(env);
  if (r2 && typeof r2.get === "function") {
    try {
      const obj = await r2.get(`sync/${keyHash}.json`);
      if (obj) {
        const parsed = await obj.json().catch(() => null);
        if (parsed && typeof parsed === "object") return sanitizeSyncState(parsed);
      }
    } catch {}
  }
  try {
    if (typeof caches !== "undefined" && caches.default) {
      const hit = await caches.default.match(`https://belarus-cache.internal/v1/sync/${keyHash}`);
      if (hit?.ok) {
        const parsed = await hit.json().catch(() => null);
        if (parsed && typeof parsed === "object") return sanitizeSyncState(parsed);
      }
    }
  } catch {}
  return null;
}

async function writeCloudSyncState(env, ctx, keyHash, state) {
  const clean = sanitizeSyncState(state);
  const serialized = JSON.stringify(clean);
  const tasks = [];
  const r2 = getR2Bucket(env);
  if (r2 && typeof r2.put === "function") {
    tasks.push(
      r2.put(`sync/${keyHash}.json`, serialized, {
        httpMetadata: { contentType: "application/json; charset=utf-8" }
      }).catch(() => {})
    );
  }
  try {
    if (typeof caches !== "undefined" && caches.default) {
      tasks.push(
        caches.default.put(
          `https://belarus-cache.internal/v1/sync/${keyHash}`,
          new Response(serialized, {
            headers: {
              "Content-Type": "application/json; charset=utf-8",
              "Cache-Control": "public, max-age=2592000"
            }
          })
        ).catch(() => {})
      );
    }
  } catch {}
  if (tasks.length) {
    const all = Promise.all(tasks);
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(all);
    else await all;
  }
  return clean;
}

function findWorkerCatalogPlace(text = "", placeId = "") {
  const normalizedId = placeId === "vitebsk-station" ? "vitebsk-station" : placeId;
  const byId = normalizedId ? WORKER_PLACE_CATALOG.find((p) => p.id === normalizedId) : null;
  if (byId) return byId;
  const clean = String(text || "");
  return WORKER_PLACE_CATALOG.find((p) => p.re.test(clean)) || null;
}

function normalizeWikimediaUrl(rawUrl, preferWidth = 768) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.hostname === "commons.wikimedia.org" && parsed.pathname.includes("/Special:FilePath/")) {
      parsed.searchParams.set("width", String(preferWidth));
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

async function fetchReferenceBlob(rawUrl, preferWidth = 768) {
  if (typeof rawUrl !== "string" || !/^https:\/\//i.test(rawUrl)) return null;
  try {
    let currentUrl = normalizeWikimediaUrl(rawUrl, preferWidth);
    for (let hop = 0; hop <= 3; hop += 1) {
      const parsed = new URL(currentUrl);
      if (parsed.protocol !== "https:" || (parsed.port && parsed.port !== "443") || parsed.username || parsed.password || !ALLOWED_REFERENCE_HOSTS.has(parsed.hostname)) {
        return null;
      }
      const res = await fetch(parsed.toString(), {
        headers: {
          "User-Agent": "BelarusTravelGuide/1.0 (https://alexandrpolish666-netizen.github.io/belarus-travel-site/)",
          Accept: "image/*"
        },
        redirect: "manual",
        signal: AbortSignal.timeout(5500)
      });
      if (res.status >= 300 && res.status < 400) {
        const location = res.headers.get("location");
        if (!location || hop === 3) return null;
        currentUrl = new URL(location, parsed.toString()).toString();
        continue;
      }
      if (!res.ok) return null;
      const ct = (res.headers.get("content-type") || "").toLowerCase();
      if (ct && !ct.startsWith("image/")) return null;
      const blob = await res.blob();
      return blob.size > 512 && blob.size < 4 * 1024 * 1024 ? blob : null;
    }
    return null;
  } catch {
    return null;
  }
}

async function blobToGeminiPart(blob) {
  if (!blob || blob.size < 64 || blob.size > 2.2 * 1024 * 1024) return null;
  try {
    const buffer = await blob.arrayBuffer();
    const base64 = bytesToBase64(new Uint8Array(buffer));
    const mimeType = typeof blob.type === "string" && blob.type.startsWith("image/") ? blob.type : "image/jpeg";
    return { inlineData: { mimeType, data: base64 } };
  } catch {
    return null;
  }
}

const GEMINI_CHAT_FALLBACKS = [
  "gemini-helium",
  "gemini-4-hydrogen",
  "gemini-3.5-flash-lite"
];
const HYDROGEN_STRESS_MODELS = [
  "gemini-helium",
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen"
];

function isNextGenGeminiModel(model) {
  return /^(?:gemini-helium|gemini-4-hydrogen|gemini-4-neon|gemini-4-argon|gemini-4-carbon|gemini-3\.5-flash-lite)$/i.test(String(model || ""));
}

function resolveGeminiThinkingLevel(model) {
  const m = String(model || "").toLowerCase();
  // gemini-helium and gemini-3.5-flash-lite support "minimal";
  // gemini-4-hydrogen rejects "minimal" (HTTP 400) so its lowest valid level is "low".
  if (m === "gemini-helium" || m === "gemini-3.5-flash-lite") return "minimal";
  if (m === "gemini-4-hydrogen") return "low";
  return "";
}

function extractGeminiInteractionText(data) {
  if (typeof data?.output_text === "string" && data.output_text.trim()) {
    return data.output_text.trim();
  }
  const steps = Array.isArray(data?.steps) ? data.steps : [];
  let out = "";
  for (const step of steps) {
    if (step?.type !== "model_output") continue;
    const contents = Array.isArray(step?.content) ? step.content : [];
    for (const c of contents) {
      if (c?.type === "text" && typeof c?.text === "string") out += c.text;
    }
  }
  return out.trim();
}

function userPartsToInteractionInput(userParts) {
  const parts = Array.isArray(userParts) ? userParts : [];
  const blocks = [];
  for (const p of parts) {
    if (typeof p?.text === "string" && p.text) {
      blocks.push({ type: "text", text: p.text });
    } else if (p?.inlineData?.data && p?.inlineData?.mimeType) {
      blocks.push({
        type: p.inlineData.mimeType.startsWith("audio/") ? "audio" : "image",
        mime_type: p.inlineData.mimeType,
        data: p.inlineData.data
      });
    }
  }
  if (blocks.length === 1 && blocks[0].type === "text") return blocks[0].text;
  return blocks;
}

async function callGeminiWithModels(apiKey, systemPrompt, userParts, models = GEMINI_CHAT_FALLBACKS, temperature = undefined, maxOutputTokens = undefined) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return { text: "", modelUsed: "", error: "GEMINI_API_KEY missing" };
  let firstError = "";
  let lastError = "Gemini unavailable";
  for (const model of models) {
    const nextGen = isNextGenGeminiModel(model);
    const thinkingLevel = resolveGeminiThinkingLevel(model);
    // 1) For gemini-helium / gemini-4-hydrogen / gemini-3.5-flash-lite prefer Interactions API v1beta
    let skipGenerateContentFallback = false;
    if (nextGen) {
      try {
        const interBody = {
          model,
          input: userPartsToInteractionInput(userParts),
          system_instruction: systemPrompt,
          store: false,
          ...(thinkingLevel ? { generation_config: { thinking_level: thinkingLevel } } : {})
        };
        const interRes = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            "x-goog-api-key": cleanKey
          },
          body: JSON.stringify(interBody),
          signal: AbortSignal.timeout(6000)
        });
        const interData = await interRes.json().catch(() => null);
        if (interRes.ok) {
          const text = extractGeminiInteractionText(interData);
          if (text) return { text, modelUsed: model, error: "" };
        } else {
          const apiMsg = typeof interData?.error?.message === "string" ? interData.error.message.slice(0, 90) : "";
          lastError = `Gemini Interactions HTTP ${interRes.status}${apiMsg ? `: ${apiMsg}` : ""}`;
          if (!firstError && interRes.status !== 404) firstError = lastError;
          if (interRes.status === 401 || interRes.status === 403 || /API_KEY_INVALID|key not valid/i.test(apiMsg)) {
            return { text: "", modelUsed: "", error: firstError || lastError };
          }
          // Skip slow duplicate generateContent on the same model when rate-limited or overloaded
          if (interRes.status === 429 || interRes.status === 503 || interRes.status === 504) {
            skipGenerateContentFallback = true;
          }
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : "Gemini interactions timeout";
        if (!firstError) firstError = lastError;
        skipGenerateContentFallback = true;
      }
    }
    if (skipGenerateContentFallback) continue;
    // 2) Fallback: generateContent REST (only when Interactions API returned 404/400/unsupported)
    try {
      const payload = {
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: "user", parts: userParts }]
      };
      const genCfg = {};
      if (!nextGen && temperature !== undefined) genCfg.temperature = temperature;
      if (maxOutputTokens !== undefined) genCfg.maxOutputTokens = maxOutputTokens;
      if (thinkingLevel) genCfg.thinkingConfig = { thinkingLevel: thinkingLevel.toUpperCase() };
      if (Object.keys(genCfg).length) payload.generationConfig = genCfg;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(6000)
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const apiMsg = typeof data?.error?.message === "string" ? data.error.message.slice(0, 90) : "";
        lastError = `Gemini HTTP ${res.status}${apiMsg ? `: ${apiMsg}` : ""}`;
        if (!firstError && res.status !== 404) firstError = lastError;
        if (res.status === 401 || res.status === 403 || /API_KEY_INVALID|key not valid/i.test(apiMsg)) {
          return { text: "", modelUsed: "", error: firstError || lastError };
        }
        continue;
      }
      const parts = data?.candidates?.[0]?.content?.parts;
      if (!Array.isArray(parts)) {
        lastError = "Gemini empty candidates";
        if (!firstError) firstError = lastError;
        continue;
      }
      const text = parts
        .filter((part) => !part?.thought && typeof part?.text === "string")
        .map((part) => part.text)
        .join("")
        .trim();
      if (text) return { text, modelUsed: model, error: "" };
      lastError = "Gemini empty text";
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Gemini timeout";
      if (!firstError) firstError = lastError;
    }
  }
  return { text: "", modelUsed: "", error: firstError || lastError };
}

async function callGeminiHydrogen(apiKey, systemPrompt, userParts) {
  return callGeminiWithModels(apiKey, systemPrompt, userParts, GEMINI_CHAT_FALLBACKS);
}

function parseJsonFromAiText(raw) {
  const clean = String(raw || "").trim().replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
  if (!clean) return null;
  try {
    return JSON.parse(clean);
  } catch {
    const m = clean.match(/\{[\s\S]*\}/);
    if (!m) return null;
    try { return JSON.parse(m[0]); } catch { return null; }
  }
}

async function verifyVisitWithAi(body, env) {
  const placeId = typeof body?.placeId === "string" ? body.placeId.trim() : "";
  const placeName = typeof body?.placeName === "string" ? body.placeName.trim().slice(0, 120) : "";
  const placeTown = typeof body?.placeTown === "string" ? body.placeTown.trim().slice(0, 80) : "";
  const catalogPlace = findWorkerCatalogPlace(placeName, placeId);
  const rawData = typeof body?.userImageBase64 === "string"
    ? body.userImageBase64.trim()
    : (typeof body?.imageBase64 === "string" ? body.imageBase64.trim() : "");
  const dataMatch = rawData.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  const cleanMime = dataMatch ? (dataMatch[1].toLowerCase() === "image/jpg" ? "image/jpeg" : dataMatch[1].toLowerCase()) : (typeof body?.mimeType === "string" && body.mimeType.startsWith("image/") ? body.mimeType : "image/jpeg");
  const cleanBase64 = (dataMatch ? dataMatch[2] : rawData).replace(/\s+/g, "");
  if (cleanBase64.length < 200 || cleanBase64.length > 4_800_000) {
    return { error: "Некорректный размер или формат фото для проверки.", status: 400 };
  }

  const refBlob = body?.referenceImageUrl ? await fetchReferenceBlob(body.referenceImageUrl, 480) : null;
  const refPart = refBlob ? await blobToGeminiPart(refBlob) : null;
  const landmarkDesc = [
    placeName || catalogPlace?.en || placeId,
    placeTown ? `(${placeTown}, Belarus)` : "",
    catalogPlace?.en ? `Reference features: ${catalogPlace.en}` : ""
  ].filter(Boolean).join(" ");

  const systemPrompt =
    "You are a strict architectural travel verification judge. Image 0 is the traveler's submitted photo." +
    (refPart ? " Image 1 is a known reference photo of the target landmark." : "") +
    " Decide carefully whether Image 0 is an authentic real-world camera photo depicting the target Belarusian landmark, OR if it is a photo of a computer/phone screen, a browser screenshot, an illustration/AI cartoon, a blank/unrelated photo, or a different landmark. " +
    "Respond ONLY with valid JSON: {\"matches\":boolean,\"isRealCameraPhoto\":boolean,\"isScreenOrIllustration\":boolean,\"confidence\":number,\"detectedPlace\":string,\"reason\":string} where confidence is 0..1 and reason is a short helpful Russian sentence (max 140 chars).";

  const userParts = [
    { text: `Target landmark: ${landmarkDesc}. Check Image 0 carefully.` },
    { inlineData: { mimeType: cleanMime, data: cleanBase64 } },
    ...(refPart ? [refPart] : [])
  ];

  if (env?.GEMINI_API_KEY) {
    const gem = await callGeminiHydrogen(env.GEMINI_API_KEY, systemPrompt, userParts);
    const parsed = parseJsonFromAiText(gem.text);
    if (parsed && typeof parsed.matches === "boolean") {
      const isScreenOrDrawing = Boolean(parsed.isScreenOrIllustration);
      const isRealCamera = parsed.isRealCameraPhoto !== false && !isScreenOrDrawing;
      const matches = Boolean(parsed.matches) && isRealCamera && !isScreenOrDrawing;
      return {
        status: 200,
        data: {
          available: true,
          matches,
          isRealCameraPhoto: isRealCamera,
          isScreenOrIllustration: isScreenOrDrawing,
          confidence: Number.isFinite(Number(parsed.confidence)) ? Math.max(0, Math.min(1, Number(parsed.confidence))) : (matches ? 0.88 : 0.2),
          detectedPlace: typeof parsed.detectedPlace === "string" ? parsed.detectedPlace.slice(0, 100) : "",
          reason: typeof parsed.reason === "string" && parsed.reason.trim()
            ? parsed.reason.trim().slice(0, 180)
            : (isScreenOrDrawing
              ? "Похоже на снимок экрана или иллюстрацию, а не на живое фото объекта."
              : (matches ? `На фото подтверждён объект «${placeName || placeId}».` : `На фото не найден объект «${placeName || placeId}».`)),
          provider: GEMINI_CHAT_MODEL,
          usedReferencePhoto: Boolean(refPart)
        }
      };
    }
  }

  if (env?.AI && typeof env.AI.run === "function") {
    try {
      const binary = atob(cleanBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      const visionOut = await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", {
        image: [...bytes],
        prompt: `${systemPrompt}\nTarget: ${landmarkDesc}`,
        max_tokens: 180
      });
      const parsed = parseJsonFromAiText(visionOut?.description || visionOut?.response || "");
      if (parsed && typeof parsed.matches === "boolean") {
        const isScreenOrDrawing = Boolean(parsed.isScreenOrIllustration);
        const matches = Boolean(parsed.matches) && !isScreenOrDrawing;
        return {
          status: 200,
          data: {
            available: true,
            matches,
            isRealCameraPhoto: !isScreenOrDrawing,
            isScreenOrIllustration: isScreenOrDrawing,
            confidence: Number.isFinite(Number(parsed.confidence)) ? Math.max(0, Math.min(1, Number(parsed.confidence))) : (matches ? 0.8 : 0.25),
            detectedPlace: typeof parsed.detectedPlace === "string" ? parsed.detectedPlace.slice(0, 100) : "",
            reason: typeof parsed.reason === "string" ? parsed.reason.trim().slice(0, 180) : (matches ? "Объект узнан на снимке." : "Объект на снимке не совпал."),
            provider: "Workers AI · Llama Vision",
            usedReferencePhoto: false
          }
        };
      }
    } catch {}
  }

  return {
    status: 200,
    data: {
      unavailable: true,
      reason: "Облачная проверка временно недоступна — переключаюсь на локальную модель."
    }
  };
}

async function verifyDetailWithAi(body, env) {
  const placeId = typeof body?.placeId === "string" ? body.placeId.trim() : "";
  const placeName = typeof body?.placeName === "string" ? body.placeName.trim().slice(0, 120) : "";
  const detailTitle = typeof body?.detailTitle === "string" ? body.detailTitle.trim().slice(0, 140) : "";
  const detailHint = typeof body?.detailHint === "string" ? body.detailHint.trim().slice(0, 220) : "";
  const rawData = typeof body?.userImageBase64 === "string"
    ? body.userImageBase64.trim()
    : (typeof body?.imageBase64 === "string" ? body.imageBase64.trim() : "");
  const dataMatch = rawData.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  const cleanMime = dataMatch ? (dataMatch[1].toLowerCase() === "image/jpg" ? "image/jpeg" : dataMatch[1].toLowerCase()) : (typeof body?.mimeType === "string" && body.mimeType.startsWith("image/") ? body.mimeType : "image/jpeg");
  const cleanBase64 = (dataMatch ? dataMatch[2] : rawData).replace(/\s+/g, "");
  if (!detailTitle || cleanBase64.length < 200 || cleanBase64.length > 4_800_000) {
    return { error: "Передайте деталь и корректное фото для фото-бинго.", status: 400 };
  }

  const systemPrompt =
    "You are a photo-bingo architectural judge in Belarus. Inspect Image 0 carefully. " +
    "Confirm whether Image 0 is a genuine real-world photo (NOT a phone/monitor screenshot or drawing) showing the requested architectural detail on/near the historic site. " +
    "Respond ONLY with valid JSON: {\"matches\":boolean,\"isScreenOrIllustration\":boolean,\"confidence\":number,\"reason\":string} with reason in brief friendly Russian (max 140 chars).";

  const targetLine = `Landmark: ${placeName || placeId}. Target architectural detail: ${detailTitle}${detailHint ? ` (${detailHint})` : ""}.`;

  if (env?.GEMINI_API_KEY) {
    const gem = await callGeminiHydrogen(env.GEMINI_API_KEY, systemPrompt, [
      { text: targetLine },
      { inlineData: { mimeType: cleanMime, data: cleanBase64 } }
    ]);
    const parsed = parseJsonFromAiText(gem.text);
    if (parsed && typeof parsed.matches === "boolean") {
      const isScreenOrDrawing = Boolean(parsed.isScreenOrIllustration);
      const matches = Boolean(parsed.matches) && !isScreenOrDrawing;
      return {
        status: 200,
        data: {
          available: true,
          matches,
          isScreenOrIllustration: isScreenOrDrawing,
          confidence: Number.isFinite(Number(parsed.confidence)) ? Math.max(0, Math.min(1, Number(parsed.confidence))) : (matches ? 0.85 : 0.25),
          reason: typeof parsed.reason === "string" && parsed.reason.trim()
            ? parsed.reason.trim().slice(0, 180)
            : (isScreenOrDrawing
              ? "Нужно живое фото детали, а не картинка с экрана."
              : (matches ? `Отлично! На снимке найдена деталь: ${detailTitle}.` : `На снимке пока не видно деталь «${detailTitle}».`)),
          provider: GEMINI_CHAT_MODEL
        }
      };
    }
  }

  if (env?.AI && typeof env.AI.run === "function") {
    try {
      const binary = atob(cleanBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      const visionOut = await env.AI.run("@cf/meta/llama-3.2-11b-vision-instruct", {
        image: [...bytes],
        prompt: `${systemPrompt}\n${targetLine}`,
        max_tokens: 180
      });
      const parsed = parseJsonFromAiText(visionOut?.description || visionOut?.response || "");
      if (parsed && typeof parsed.matches === "boolean") {
        const isScreenOrDrawing = Boolean(parsed.isScreenOrIllustration);
        const matches = Boolean(parsed.matches) && !isScreenOrDrawing;
        return {
          status: 200,
          data: {
            available: true,
            matches,
            isScreenOrIllustration: isScreenOrDrawing,
            confidence: Number.isFinite(Number(parsed.confidence)) ? Math.max(0, Math.min(1, Number(parsed.confidence))) : (matches ? 0.78 : 0.25),
            reason: typeof parsed.reason === "string" && parsed.reason.trim()
              ? parsed.reason.trim().slice(0, 180)
              : (matches ? `Деталь «${detailTitle}» найдена!` : `Деталь «${detailTitle}» не обнаружена.`),
            provider: "Workers AI · Llama Vision"
          }
        };
      }
    } catch {}
  }

  return {
    status: 200,
    data: {
      unavailable: true,
      reason: "Облачная проверка деталей временно недоступна."
    }
  };
}

async function transcribeSpeechWithAi(body, env) {
  const rawAudio = typeof body?.audioBase64 === "string" ? body.audioBase64.trim() : "";
  const dataMatch = rawAudio.match(/^data:(audio\/[a-z0-9.+-]+)(?:;[^,]*)?;base64,([A-Za-z0-9+/=\s]+)$/i);
  const rawMime = dataMatch ? dataMatch[1].toLowerCase() : (typeof body?.mimeType === "string" ? body.mimeType.split(";")[0].trim().toLowerCase() : "audio/webm");
  const cleanMime = /^audio\/[a-z0-9.+-]+$/i.test(rawMime) ? rawMime : "audio/webm";
  const cleanBase64 = (dataMatch ? dataMatch[2] : rawAudio).replace(/\s+/g, "");
  if (cleanBase64.length < 64 || cleanBase64.length > 8_000_000) {
    return { error: "Некорректный размер или формат аудиосообщения.", status: 400 };
  }

  if (env?.GEMINI_API_KEY) {
    const gem = await callGeminiHydrogen(
      env.GEMINI_API_KEY,
      "Transcribe the user's Russian speech accurately into plain Russian text. Return ONLY the recognized question or phrase without quotes, explanations, or timestamps. If no intelligible speech is present, return an empty string.",
      [
        { text: "Распознай русскую речь с аудиосообщения:" },
        { inlineData: { mimeType: cleanMime, data: cleanBase64 } }
      ]
    );
    const cleaned = String(gem.text || "").replace(/^["'«]+|["'»]+$/g, "").trim();
    if (cleaned) {
      return { status: 200, data: { text: cleaned, provider: GEMINI_CHAT_MODEL } };
    }
  }

  if (env?.AI && typeof env.AI.run === "function") {
    for (const whisperModel of ["@cf/openai/whisper-large-v3-turbo", "@cf/openai/whisper"]) {
      try {
        const res = await env.AI.run(whisperModel, { audio: cleanBase64, language: "ru" });
        const txt = typeof res?.text === "string" ? res.text.trim() : "";
        if (txt) {
          return { status: 200, data: { text: txt, provider: whisperModel } };
        }
      } catch {}
    }
  }

  return { error: "Не удалось распознать речь. Попробуйте говорить ближе к микрофону или написать текстом.", status: 502 };
}

async function runFlux2Multipart(aiBinding, modelId, prompt, width, height, refBlob = null) {
  const form = new FormData();
  form.append("prompt", prompt);
  form.append("width", String(width));
  form.append("height", String(height));
  if (refBlob) form.append("input_image_0", refBlob, "reference.jpg");
  const serialized = new Response(form);
  const raw = await aiBinding.run(modelId, {
    multipart: { body: serialized.body, contentType: serialized.headers.get("content-type") }
  });
  return resultToBase64(raw);
}

async function runChatModel(ai, messages, maxTokens, temperature) {
  if (!ai || typeof ai.run !== "function" || !isSelfAiHealthy()) return "";
  for (const model of [CHAT_MODEL_FAST, CHAT_MODEL_FALLBACK]) {
    try {
      const res = await ai.run(model, { messages, max_tokens: maxTokens, temperature });
      const text = typeof res?.response === "string" ? res.response.trim() : "";
      if (text) return text;
    } catch (err) {
      noteSelfAiLimitIfExhausted(err instanceof Error ? err.message : String(err || ""));
    }
  }
  return "";
}

const GEMINI_NANO_BANANA_MODELS = [
  "gemini-2.5-flash-image"
];

async function callGeminiImagePrimary(apiKey, prompt, refBlob = null) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  const refPart = refBlob ? await blobToGeminiPart(refBlob) : null;
  const parts = refPart
    ? [{ text: `Using the architecture and landmark structure from the attached reference photo, generate a high-detail 4:3 scene: ${prompt}` }, refPart]
    : [{ text: prompt }];

  let lastErr = "";
  for (const gModel of GEMINI_NANO_BANANA_MODELS) {
    try {
      const generationConfig = gModel === "gemini-2.5-flash-image"
        ? { responseModalities: ["IMAGE"] }
        : { imageConfig: { aspectRatio: "4:3" } };
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(gModel)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts }],
            generationConfig
          }),
          signal: AbortSignal.timeout(26000)
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const apiMsg = typeof data?.error?.message === "string" ? data.error.message.slice(0, 80) : "";
        lastErr = `Nano Banana HTTP ${res.status}${apiMsg ? `: ${apiMsg}` : ""}`;
        if (res.status === 401 || res.status === 403 || /API_KEY_INVALID|key not valid/i.test(apiMsg)) break;
        continue;
      }
      const outParts = data?.candidates?.[0]?.content?.parts || [];
      const imgPart = outParts.find((p) => p?.inlineData?.data);
      if (imgPart?.inlineData?.data) {
        return {
          base64: imgPart.inlineData.data,
          mimeType: imgPart.inlineData.mimeType || "image/png",
          modelUsed: `Nano Banana · ${gModel}`,
          usedReferencePhoto: Boolean(refPart)
        };
      }
      lastErr = `Nano Banana (${gModel}) empty image`;
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "Nano Banana timeout";
    }
  }
  return lastErr ? { error: lastErr } : null;
}

async function fetchImageUrlAsResult(imgUrl, modelUsed) {
  if (typeof imgUrl !== "string" || !/^https:\/\//i.test(imgUrl)) return null;
  const imgRes = await fetch(imgUrl, { signal: AbortSignal.timeout(12000) });
  if (!imgRes.ok) return null;
  const buf = new Uint8Array(await imgRes.arrayBuffer());
  if (buf.byteLength <= 512) return null;
  return {
    base64: bytesToBase64(buf),
    mimeType: (imgRes.headers.get("content-type") || "image/jpeg").split(";")[0].trim(),
    modelUsed
  };
}

function parseWorkerHfTokens(env) {
  const out = [];
  const pushVal = (v) => {
    if (typeof v === "string" && v.trim()) out.push(...v.split(/[\s,;]+/));
  };
  pushVal(env?.HF_TOKENS);
  pushVal(env?.HUGGINGFACE_TOKENS);
  for (let i = 1; i <= 10; i++) pushVal(env?.[`HF_TOKEN_${i}`]);
  pushVal(env?.HF_TOKEN);
  pushVal(env?.HUGGINGFACE_API_KEY);
  pushVal(env?.HF_API_KEY);
  return Array.from(new Set(out.map((t) => t.trim()).filter(Boolean)));
}

function parseGradioEvents(rawSse) {
  const events = [];
  let evName = "message";
  let lines = [];
  const flush = () => {
    if (!lines.length) return;
    const raw = lines.join("\n").trim();
    let data = raw;
    try { data = JSON.parse(raw); } catch {}
    events.push({ event: evName, data });
    lines = [];
  };
  for (const line of String(rawSse || "").split(/\r?\n/)) {
    if (!line.trim()) {
      flush();
      evName = "message";
      continue;
    }
    if (line.startsWith("event:")) evName = line.slice(6).trim() || "message";
    else if (line.startsWith("data:")) lines.push(line.slice(5).trim());
  }
  flush();
  return events;
}

const WORKER_HF_SPACES = [
  { host: "https://efficient-large-model-sanasprint.hf.space", ep: "/infer", label: "SanaSprint 0.6B", build: (p) => [p, "0.6B", 0, true, 768, 576, 4.5, 2] },
  { host: "https://black-forest-labs-flux-2-klein-4b.hf.space", ep: "/infer", label: "FLUX.2 Klein 4B", build: (p) => [p, [], "Distilled (4 steps)", 0, true, 768, 576, 4, 1, false] },
  { host: "https://black-forest-labs-flux-1-schnell.hf.space", ep: "/infer", label: "FLUX.1 Schnell", build: (p) => [p, 0, true, 768, 576, 4] },
  { host: "https://kingnish-sdxl-flash.hf.space", ep: "/run", label: "SDXL Flash", build: (p) => [p, "", false, 0, 768, 576, 3.0, 8, true] },
  { host: "https://stabilityai-stable-diffusion-3-5-large-turbo.hf.space", ep: "/infer", label: "SD 3.5 Large Turbo", build: (p) => [p, "", 0, true, 768, 576, 0, 4] },
  { host: "https://tongyi-mai-z-image-turbo.hf.space", ep: "/generate", label: "Tongyi Z-Image-Turbo", build: (p) => [p, "1152x864 ( 4:3 )", Math.floor(Math.random() * 2147483647), 8, 3, true, []] },
  { host: "https://mrfakename-z-image-turbo.hf.space", ep: "/generate_image", label: "Z-Image-Turbo", build: (p) => [p, 768, 1024, 8, Math.floor(Math.random() * 2147483647), true] },
  { host: "https://anycoderapps-z-image-turbo.hf.space", ep: "/generate_image", label: "Z-Image-Turbo Mirror", build: (p) => [p] },
  { host: "https://qwen-qwen-image.hf.space", ep: "/infer", label: "Qwen-Image", build: (p) => [p, 0, true, "4:3", 4, 28, true] },
  { host: "https://hidream-ai-hidream-i1-dev.hf.space", ep: "/generate_with_status", label: "HiDream-I1 Dev", build: (p) => [p, "4:3", Math.floor(Math.random() * 2147483647)] }
];

async function callHfKontextImage(env, refBlob, scenePrompt) {
  if (!refBlob || refBlob.size < 512) return null;
  const host = "https://black-forest-labs-flux-1-kontext-dev.hf.space";
  const tokens = parseWorkerHfTokens(env);
  const authHeaders = tokens.length ? { Authorization: `Bearer ${tokens[0]}` } : {};
  const lockPrompt = `Keep the exact real-world architecture, silhouette, tower count, roofs, facade windows and building proportions from the input photograph completely unchanged; apply only this atmosphere/season: ${scenePrompt}`.slice(0, 950);
  try {
    const fd = new FormData();
    fd.append("files", refBlob, "reference.jpg");
    const upRes = await fetch(`${host}/gradio_api/upload`, {
      method: "POST",
      headers: authHeaders,
      body: fd,
      signal: AbortSignal.timeout(7000)
    });
    if (!upRes.ok) return { error: `Kontext upload HTTP ${upRes.status}` };
    const paths = await upRes.json().catch(() => null);
    const upPath = Array.isArray(paths) && paths[0] ? paths[0] : "";
    if (!upPath) return { error: "Kontext empty upload path" };
    const fileData = {
      path: upPath,
      url: `${host}/gradio_api/file=${String(upPath).replace(/^\/+/, "")}`,
      orig_name: "reference.jpg",
      mime_type: refBlob.type || "image/jpeg",
      meta: { _type: "gradio.FileData" }
    };
    const postRes = await fetch(`${host}/gradio_api/call/infer`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", ...authHeaders },
      body: JSON.stringify({ data: [fileData, lockPrompt, 0, true, 2.5, 20] }),
      signal: AbortSignal.timeout(6500)
    });
    if (!postRes.ok) return { error: `Kontext HTTP ${postRes.status}` };
    const postJson = await postRes.json().catch(() => null);
    const eventId = postJson?.event_id;
    if (!eventId) return { error: "Kontext missing event_id" };
    const sseRes = await fetch(`${host}/gradio_api/call/infer/${encodeURIComponent(eventId)}`, {
      headers: { Accept: "text/event-stream", ...authHeaders },
      signal: AbortSignal.timeout(18000)
    });
    if (!sseRes.ok) return { error: `Kontext SSE HTTP ${sseRes.status}` };
    const events = parseGradioEvents(await sseRes.text());
    if (events.some((ev) => ev.event === "error")) return { error: "Kontext ZeroGPU queue/error" };
    const completeEv = [...events].reverse().find((ev) => ev.event === "complete");
    const first = Array.isArray(completeEv?.data) ? completeEv.data[0] : completeEv?.data;
    const imgObj = first && typeof first === "object" ? (Array.isArray(first) ? first[0] : first) : null;
    const outUrl = imgObj?.url || (imgObj?.path ? `${host}/gradio_api/file=${String(imgObj.path).replace(/^\/+/, "")}` : "");
    if (outUrl) {
      const fetched = await fetchImageUrlAsResult(outUrl, "Hugging Face · FLUX.1 Kontext (по фото)");
      if (fetched) return { ...fetched, usedReferencePhoto: true };
    }
    return { error: "Kontext empty result" };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Kontext error" };
  }
}

function base64ToUint8Array(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function wrapPcmL16ToWav(pcmBytes, rawMime = "") {
  const mimeLower = String(rawMime || "").toLowerCase();
  const isRiff =
    pcmBytes.length >= 4 &&
    pcmBytes[0] === 0x52 &&
    pcmBytes[1] === 0x49 &&
    pcmBytes[2] === 0x46 &&
    pcmBytes[3] === 0x46;
  if (isRiff || (!/pcm|l16/i.test(mimeLower) && mimeLower && !mimeLower.includes("octet-stream"))) {
    return { bytes: pcmBytes, mimeType: rawMime || "audio/wav" };
  }
  const rateMatch = mimeLower.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Math.max(8000, Math.min(48000, Number(rateMatch[1]) || 24000)) : 24000;
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeStr = (off, s) => {
    for (let i = 0; i < s.length; i += 1) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcmBytes.byteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, pcmBytes.byteLength, true);
  const wav = new Uint8Array(44 + pcmBytes.byteLength);
  wav.set(new Uint8Array(header), 0);
  wav.set(pcmBytes, 44);
  return { bytes: wav, mimeType: "audio/wav" };
}

function splitSpeechChunks(text, maxLen = 175) {
  const words = String(text || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  const chunks = [];
  let cur = "";
  for (const w of words) {
    if (w.length > maxLen) {
      if (cur) { chunks.push(cur); cur = ""; }
      chunks.push(w.slice(0, maxLen));
      continue;
    }
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > maxLen) {
      chunks.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) chunks.push(cur);
  return chunks.slice(0, 8);
}

function romanToIntTts(roman) {
  const str = String(roman || "").toUpperCase().trim();
  if (!/^[IVXL]{1,7}$/.test(str)) return 0;
  const map = { I: 1, V: 5, X: 10, L: 50 };
  let total = 0;
  for (let i = 0; i < str.length; i += 1) {
    const cur = map[str[i]] || 0;
    const next = map[str[i + 1]] || 0;
    total += cur < next ? -cur : cur;
  }
  return total >= 1 && total <= 30 ? total : 0;
}

const WK_RU_GEN = ["", "первого", "второго", "третьего", "четвёртого", "пятого", "шестого", "седьмого", "восьмого", "девятого", "десятого", "одиннадцатого", "двенадцатого", "тринадцатого", "четырнадцатого", "пятнадцатого", "шестнадцатого", "семнадцатого", "восемнадцатого", "девятнадцатого", "двадцатого", "двадцать первого"];
const WK_RU_PREP = ["", "первом", "втором", "третьем", "четвёртом", "пятом", "шестом", "седьмом", "восьмом", "девятом", "десятом", "одиннадцатом", "двенадцатом", "тринадцатом", "четырнадцатом", "пятнадцатом", "шестнадцатом", "семнадцатом", "восемнадцатом", "девятнадцатом", "двадцатом", "двадцать первом"];
const WK_BE_GEN = ["", "першага", "другога", "трэцяга", "чацвёртага", "пятага", "шостага", "сёмага", "восьмага", "дзявятага", "дзясятага", "адзінаццатага", "дванаццатага", "трынаццатага", "чатырнаццатага", "пятнаццатага", "шаснаццатага", "сямнаццатага", "васямнаццатага", "дзевятнаццатага", "дваццатага", "дваццаць першага"];
const WK_BE_LOC = ["", "пе́ршым", "другі́м", "трэ́цім", "чацвёртым", "пя́тым", "шо́стым", "сёмым", "во́сьмым", "дзявя́тым", "дзяся́тым", "адзіна́ццатым", "двана́ццатым", "трына́ццатым", "чатырна́ццатым", "пятна́ццатым", "шасна́ццатым", "сямна́ццатым", "васямна́ццатым", "дзевятна́ццатым", "два́ццатым", "два́ццаць пе́ршым"];
function workerPluralUnitWord(numStr, one, few, many) {
  const s = String(numStr || "").replace(",", ".");
  if (s.includes(".")) return few;
  const n = Math.abs(Math.floor(Number(s)));
  if (!Number.isFinite(n)) return many;
  const mod100 = n % 100;
  const mod10 = n % 10;
  if (mod100 >= 11 && mod100 <= 14) return many;
  if (mod10 === 1) return one;
  if (mod10 >= 2 && mod10 <= 4) return few;
  return many;
}
const WK_PL_GEN = ["", "pierwszego", "drugiego", "trzeciego", "czwartego", "piątego", "szóstego", "siódmego", "ósmego", "dziewiątego", "dziesiątego", "jedenastego", "dwunastego", "trzynastego", "czternastego", "piętnastego", "szesnastego", "siedemnastego", "osiemnastego", "dziewiętnastego", "dwudziestego", "dwudziestego pierwszego"];
const WK_PL_LOC = ["", "pierwszym", "drugim", "trzecim", "czwartym", "piątym", "szóstym", "siódmym", "ósmym", "dziewiątym", "dziesiątym", "jedenastym", "dwunastym", "trzynastym", "czternastym", "piętnastym", "szesnastym", "siedemnastym", "osiemnastym", "dziewiętnastym", "dwudziestym", "dwudziestym pierwszym"];
const WK_EN_ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth", "twenty-first"];
const WK_IT_ORD = ["", "primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo", "ottavo", "nono", "decimo", "undicesimo", "dodicesimo", "tredicesimo", "quattordicesimo", "quindicesimo", "sedicesimo", "diciassettesimo", "diciottesimo", "diciannovesimo", "ventesimo", "ventunesimo"];
const WK_FR_ORD = ["", "premier", "deuxième", "troisième", "quatrième", "cinquième", "sixième", "septième", "huitième", "neuvième", "dixième", "onzième", "douzième", "treizième", "quatorzième", "quinzième", "seizième", "dix-septième", "dix-huitième", "dix-neuvième", "vingtième", "vingt et unième"];
const WK_ES_ORD = ["", "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo", "undécimo", "duodécimo", "decimotercero", "decimocuarto", "decimoquinto", "decimosexto", "decimoséptimo", "decimoctavo", "decimonoveno", "vigésimo", "vigésimo primero"];

const WK_SMALL_CARDINALS = {
  ru: ["ноль", "оди́н", "два", "три", "четы́ре", "пять", "шесть", "семь", "во́семь", "де́вять", "де́сять", "оди́ннадцать", "двена́дцать", "трина́дцать", "четы́рнадцать", "пятна́дцать", "шестна́дцать", "семна́дцать", "восемна́дцать", "девятна́дцать", "два́дцать"],
  be: ["нуль", "адзі́н", "два", "тры", "чаты́ры", "пяць", "шэсць", "сем", "во́сем", "дзе́вяць", "дзе́сяць", "адзіна́ццаць", "двана́ццаць", "трына́ццаць", "чатырна́ццаць", "пятна́ццаць", "шасна́ццаць", "сямна́ццаць", "васямна́ццаць", "дзевятна́ццаць", "два́ццаць"],
  pl: ["zero", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć", "dziesięć", "jedenaście", "dwanaście", "trzynaście", "czternaście", "piętnaście", "szesnaście", "siedemnaście", "osiemnaście", "dziewiętnaście", "dwadzieścia"],
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"],
  de: ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn", "zwanzig"],
  fr: ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf", "vingt"],
  es: ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte"],
  it: ["zero", "uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici", "diciassette", "diciotto", "diciannove", "venti"],
  tr: ["sıfır", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on", "on bir", "on iki", "on üç", "on dört", "on beş", "on altı", "on yedi", "on sekiz", "on dokuz", "yirmi"]
};

function workerCardWord(lang, nStr) {
  const num = Number(nStr);
  const tbl = WK_SMALL_CARDINALS[lang];
  if (tbl && Number.isInteger(num) && num >= 0 && num < tbl.length) return tbl[num];
  return nStr;
}

function toWorkerBcp47Lang(code = "ru") {
  const clean = String(code || "ru").trim();
  if (!clean) return "ru-RU";
  const map = {
    be: "be-BY", ru: "ru-RU", en: "en-US", pl: "pl-PL", de: "de-DE",
    fr: "fr-FR", es: "es-ES", it: "it-IT", pt: "pt-PT", nl: "nl-NL",
    cs: "cs-CZ", sk: "sk-SK", lt: "lt-LT", lv: "lv-LV", et: "et-EE",
    ja: "ja-JP", ko: "ko-KR", ar: "ar-SA", he: "he-IL", hi: "hi-IN",
    tr: "tr-TR", sv: "sv-SE", no: "nb-NO", nb: "nb-NO", da: "da-DK",
    fi: "fi-FI", ro: "ro-RO", hu: "hu-HU", el: "el-GR", bg: "bg-BG",
    sr: "sr-RS", hr: "hr-HR", sl: "sl-SI", bs: "bs-BA", mk: "mk-MK",
    sq: "sq-AL", vi: "vi-VN", th: "th-TH", id: "id-ID", ms: "ms-MY",
    tl: "fil-PH", fil: "fil-PH", ka: "ka-GE", hy: "hy-AM", az: "az-AZ",
    kk: "kk-KZ", ky: "ky-KG", tg: "tg-TJ", uz: "uz-UZ", mn: "mn-MN",
    "zh-cn": "zh-CN", "zh-tw": "zh-TW", zh: "zh-CN"
  };
  return map[clean.toLowerCase()] || map[clean.toLowerCase().split("-")[0]] || clean;
}

function buildWorkerGeminiTtsStyle(langCode = "ru", langName = "") {
  const cleanLang = String(langCode || "ru").trim().toLowerCase() || "ru";
  const base = cleanLang.split("-")[0] || "ru";
  const display = String(langName || "").trim() || cleanLang;
  if (base === "be") {
    return "Warm, bright young female museum guide speaking authentic Minsk literary Belarusian with natural akanne, jakanne, dzekanne, tsekanne, and soft л. Strictly obey every written acute stress mark U+0301 and short unstressed vowels: pronounce 'прывіта́нне' strictly as 'pry-vi-TA-nnye' (stress ONLY on '-ta-', short unstressed 'vi', NEVER elongate 'і'!), 'Алі́са' as 'a-LI-sa', 'гімна́зія' as 'him-NA-ziya', 'вучані́ца' as 'vu-cha-NI-tsa', 'ну́мар два' as 'NU-mar dva', 'Белару́сь' as 'be-la-RUS', 'бу́ду ра́да дапамагчы́' with stresses on 'BU-du RA-da da-pa-mah-CHY', 'дзя́куй' on 'DZA-kuy', 'калі́ ла́ска' on 'ka-LI LA-ska'. Never substitute Russian or Ukrainian phonetics";
  }
  if (base === "pl") {
    return "Warm, bright young female museum guide speaking clear native Warsaw Polish with crisp penultimate lexical stress, natural nasal vowels ą/ę, and authentic sibilants ś/ź/ć/sz/cz/rz. Pronounce key names accurately: 'Alicja' strictly as 'a-LI-cja' (penultimate stress on '-li-', NEVER 'A-li-cja' or 'a-li-CJA'), 'gimnazjum' as 'gim-NA-zjum', 'uczennica' as 'u-czen-NI-ca', 'przewodniczka' as 'prze-wod-NICZ-ka', 'Białoruś' as 'bia-ŁO-ruś', 'Nieśwież' as 'NIE-śwież', 'Gierwiaty' as 'gier-WIA-ty', 'Kołoża' as 'ko-ŁO-ża', 'Różana' as 'ró-ŻA-na', 'Żylicze' as 'ży-LI-cze', 'Kamieniec' as 'ka-MIE-niec', 'Kossów' as 'KOS-sów', 'Nowogródek' as 'no-wo-GRÓ-dek', 'Radziwiłł' as 'ra-DZI-wiłł', 'Pusłowski' as 'pu-SŁOW-ski'";
  }
  if (base === "ru") {
    return "Warm, bright young female museum guide speaking natural literary Russian with crisp articulation, clear unstressed vowel reduction, and strict adherence to every written stress mark U+0301 and 'ё': 'приве́т' on '-vé-', 'Али́са' on '-lí-', 'гимна́зия' on '-ná-', 'учени́ца' on '-ní-', 'но́мер два' on 'nó-', 'Белару́сь' on '-rú-', 'за́мок' (fortress) on 'zá-', 'стои́т' (stands) on '-ít', 'бу́ду ра́да помо́чь'";
  }
  return `Warm, bright young female museum guide speaking authentic, fluent native ${display} (${cleanLang}) with accurate native lexical stress, natural vowel length, clear articulation, and unhurried pacing; pronounce 'Alice'/'Alisa'/'Alicia' and Belarusian heritage names (Nesvizh, Mir, Gervyaty, Kolozha, Radziwill, Novitsky) naturally in ${display}`;
}

function buildWorkerGeminiFallbackTtsPrompt(cleanText, langCode = "ru", langName = "") {
  const txt = String(cleanText || "").trim();
  if (!txt) return "";
  const style = buildWorkerGeminiTtsStyle(langCode, langName);
  return `Read aloud ONLY the text after the colon in the following style (${style}):\n${txt}`;
}

function needsWorkerProsodyPrep(text, lang = "ru") {
  const s = String(text || "");
  if (!s) return false;
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  if (base === "be" || WORKER_CYRILLIC_STRESS_LANGS.has(base)) return true;
  return /\d|№|\b(?:nr|im|ul|al|os|np|ok|tys|mln|godz|min|km|sv|st|Jh|No|m\.in|tzw|pkt|itd|itp|tj|tzn)\.?/i.test(s);
}

function ordWord(table, n) {
  return n >= 1 && n < table.length && table[n] ? table[n] : String(n);
}

function phonetizeBelarusianForTts(raw) {
  return String(raw || "")
    .replace(/([бвгджзклмнпрстфхцчш])['’ʼ]([еёюяі])/gi, "$1ь$2")
    .replace(/['’ʼ]/g, "")
    .replace(/ў/g, "у")
    .replace(/Ў/g, "У")
    .replace(/ці/g, "цьи")
    .replace(/Ці/g, "Цьи")
    .replace(/ЦІ/g, "ЦЬИ")
    .replace(/дз([еёюяі])/gi, (m, v) => (m[0] === "Д" ? "Дз" : "дз") + (v === "і" ? "и" : v === "І" ? "И" : v))
    .replace(/і/g, "и")
    .replace(/І/g, "И")
    .replace(/(^|\s)некалькі/gi, "$1некальки")
    .replace(/([чжш])ы/g, "$1и")
    .replace(/([ЧЖШ])Ы/g, "$1И")
    .replace(/нн([еюя])/g, "ньн$1")
    .replace(/Нн([еюя])/g, "Ньн$1")
    .replace(/НН([ЕЮЯ])/g, "НЬН$1")
    .replace(/\u0301{2,}/g, "\u0301");
}

function phonetizePolishForFishAudio(raw) {
  return String(raw || "")
    .replace(/(?<!\p{L})Alicja(?!\p{L})/gu, "Alitsya")
    .replace(/(?<!\p{L})alicja(?!\p{L})/gu, "alitsya")
    .replace(/(?<!\p{L})Alicji(?!\p{L})/gu, "Alitsyi")
    .replace(/(?<!\p{L})Alicję(?!\p{L})/gu, "Alitsye")
    .replace(/(?<!\p{L})Alicją(?!\p{L})/gu, "Alitsyom");
}

function applyWorkerCanonicalStemMap(text, rules) {
  return String(text || "").replace(/[\p{Script=Cyrillic}\u0301]+(?:-[\p{Script=Cyrillic}\u0301]+)*/gu, (token) => {
    const bare = token.replace(/\u0301/g, "");
    for (const [re, repl] of rules) {
      if (re.test(bare)) {
        return typeof repl === "function" ? bare.replace(re, repl) : bare.replace(re, repl);
      }
    }
    return token;
  });
}

function applyWorkerBaselineLexicalAccents(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "");
  if (!text) return "";
  if (base === "ru") {
    const ruWordRules = [
      [/^([Мм]и)рск(\p{L}*)$/u, "$1\u0301рск$2"],
      [/^([Нн]е)свиж(\p{L}*)$/u, "$1\u0301свиж$2"],
      [/^([Гг]ер)вят(\p{L}*)$/u, "$1вя\u0301т$2"],
      [/^([Рр]у)жан(\p{L}*)$/u, "$1жа\u0301н$2"],
      [/^([Кк]о)лож(\p{L}*)$/u, "$1\u0301лож$2"],
      [/^([Рр]адзи)вилл(\p{L}*)$/u, "$1ви\u0301лл$2"],
      [/^([Пп]у)словск(\p{L}*)$/u, "$1сло\u0301вск$2"],
      [/^([Кк]оз)елл-([Пп]ок)левск(\p{L}*)$/u, "$1е\u0301лл-$2ле\u0301вск$3"],
      [/^([Сс]а)пег(\p{L}*)$/u, "$1пе\u0301г$2"],
      [/^([Бб]ул)гак(\p{L}*)$/u, "$1га\u0301к$2"],
      [/^([Кк]а)мен(е?ц\p{L}*)$/u, "$1\u0301мен$2"],
      [/^([Кк]о)ссов(\p{L}*)$/u, "$1\u0301ссов$2"],
      [/^([Жж]и)лич(\p{L}*)$/u, "$1\u0301лич$2"],
      [/^([Нн]ово)груд(\p{L}*)$/u, "$1гру\u0301д$2"],
      [/^([Пп]о)лоцк(\p{L}*)$/u, "$1\u0301лоцк$2"],
      [/^([Гг]о)мел(\p{L}*)$/u, "$1\u0301мел$2"],
      [/^([Гг]ро)дн(\p{L}*)$/u, "$1\u0301дн$2"],
      [/^([Вв]и)тебск(\p{L}*)$/u, "$1\u0301тебск$2"],
      [/^([Мм]о)гил[её]в(\p{L}*)$/u, "$1гилёв$2"],
      [/^([Ее]вфро)син(\p{L}*)$/u, "$1си\u0301н$2"],
      [/^([Сс]па)со-([Ее]вфро)син(\p{L}*)$/u, "$1\u0301со-$2си\u0301н$3"],
      [/^([Тт]ро)ицк(\p{L}*)$/u, "$1\u0301ицк$2"],
      [/^([Пп]ред)месть(\p{L}*)$/u, "$1ме\u0301сть$2"],
      [/^([Бб]ело)вежск(\p{L}*)$/u, "$1ве\u0301жск$2"],
      [/^([Зз]а)славл(\p{L}*)$/u, "$1сла\u0301вл$2"],
      [/^([Кк]ре)вск(\p{L}*)$/u, "$1\u0301вск$2"],
      [/^([Гг]оль)шан(\p{L}*)$/u, "$1ша\u0301н$2"],
      [/^([Бб]ра)слав(\p{L}*)$/u, "$1\u0301слав$2"],
      [/^([Тт]у)ров(\p{L}*)$/u, "$1\u0301ров$2"],
      [/^([Сс]ви)слоч(\p{L}*)$/u, "$1\u0301слоч$2"],
      [/^([Пп]ри)пят(\p{L}*)$/u, "$1\u0301пят$2"],
      [/^([Мм]у)хавец(\p{L}*)$/u, "$1\u0301хавец$2"],
      [/^([Гг]еди)мин(\p{L}*)$/u, "$1ми\u0301н$2"],
      [/^([Бб]а)тори(\p{L}*)$/u, "$1то\u0301ри$2"],
      [/^([Кк]о)стюшк(\p{L}*)$/u, "$1стю\u0301шк$2"],
      [/^([Гг]ла)убиц(\p{L}*)$/u, "$1у\u0301биц$2"],
      [/^([Шш]ре)тер(\p{L}*)$/u, "$1\u0301тер$2"],
      [/^([Дд]он)жон(\p{L}*)$/u, "$1жо\u0301н$2"],
      [/^([Бб]ести)ари(\p{L}*)$/u, "$1а\u0301ри$2"],
      [/^([Нн]еого)тик(\p{L}*)$/u, "$1\u0301тик$2"],
      [/^([Бб]а)рокк(\p{L}*)$/u, "$1ро\u0301кк$2"],
      [/^([Кк]ласси)цизм(\p{L}*)$/u, "$1ци\u0301зм$2"],
      [/^([Рр]енес)санс(\p{L}*)$/u, "$1са\u0301нс$2"],
      [/^([Пп]о)ртик(\p{L}*)$/u, "$1\u0301ртик$2"],
      [/^([Ээ])ркер(\p{L}*)$/u, "$1\u0301ркер$2"],
      [/^([Зз]во)нниц(\p{L}*)$/u, "$1\u0301нниц$2"],
      [/^([Кк]оло)кольн(\p{L}*)$/u, "$1ко\u0301льн$2"],
      [/^([Уу])сыпальниц(\p{L}*)$/u, "$1сы\u0301пальниц$2"],
      [/^([Мм]а)йолик(\p{L}*)$/u, "$1йо\u0301лик$2"],
      [/^([Бб]ельве)дер(\p{L}*)$/u, "$1де\u0301р$2"],
      [/^([Рр]о)тонд(\p{L}*)$/u, "$1то\u0301нд$2"],
      [/^([Аа]н)самбл(\p{L}*)$/u, "$1са\u0301мбл$2"],
      [/^([Мм]у)зе([йяюеё]\p{L}*)$/u, "$1зе\u0301$2"],
      [/^([Пп]утево)дител(\p{L}*)$/u, "$1ди\u0301тел$2"],
      [/^([Ээ]к)скурси(\p{L}*)$/u, "$1ску\u0301рси$2"],
      [/^([Дд]остоприме)чательност(\p{L}*)$/u, "$1ча\u0301тельност$2"],
      [/^([Кк]ра)сиве(е|йш\p{L}*)$/u, "$1си\u0301ве$2"],
      [/^([Зз]вон)(я)(т)$/u, "$1$2\u0301$3"],
      [/^([Зз]вон)(и)(шь|т|м|те)$/u, "$1$2\u0301$3"],
      [/^([Зз]а)мок$/u, "$1\u0301мок"],
      [/^([Зз]а)мк(а|у|ом|е|и|ов|ам|ами|ах)$/u, "$1\u0301мк$2"],
      [/^([Кк]о)стел(\p{L}*)$/u, "$1стёл$2"],
      [/^([Кк]о)стельн(\p{L}*)$/u, "$1стёльн$2"],
      [/^([Ее])ще$/u, "$1щё"],
      [/^(тре|четыре)х(-\p{L}+|\p{L}+)$/iu, (_, pre, rest) => `${pre.replace(/е$/i, (e) => (e === "Е" ? "Ё" : "ё"))}х${rest}`],
      [/^(Не)ман(а|у|ом|е)?$/u, (_, _n, suf) => `Нёман${suf || ""}`],
      [/^([Вв]озве)ден$/u, "$1дён"],
      [/^([Вв]клю)чен$/u, "$1чён"],
      [/^([Пп]освя)щен$/u, "$1щён"],
      [/^([Оо]кру)жен$/u, "$1жён"],
      [/^(О)лег(а|у|ом|е)?$/u, "$1ле\u0301г$2"],
      [/^(Ви)кторович(\p{L}*)$/u, "$1\u0301кторович$2"],
      [/^(Но)вицк(\p{L}*)$/u, "$1ви\u0301цк$2"],
      [/^([Аа])лис(а|ы|е|у|ой|ою)?$/u, "$1ли\u0301с$2"],
      [/^([Пп])ривет(\p{L}*)$/u, "$1риве\u0301т$2"],
      [/^([Зз])дравствуй(\p{L}*)$/u, "$1дра\u0301вствуй$2"],
      [/^([Гг])имнази(\p{L}*)$/u, "$1имна\u0301зи$2"],
      [/^([Уу])чениц(\p{L}*)$/u, "$1чени\u0301ц$2"],
      [/^([Шш])кольниц(\p{L}*)$/u, "$1ко\u0301льниц$2"],
      [/^([Бб])еларус(\p{L}*)$/u, "$1елару\u0301с$2"],
      [/^([Бб])елорус(\p{L}*)$/u, "$1елору\u0301с$2"],
      [/^([Мм])инск(а|у|ом|е|ий|ого|ому|им|ой|ое|ую|ие|их|ими)$/u, "$1и\u0301нск$2"],
      [/^([Пп])утешестви(\p{L}*)$/u, "$1утеше\u0301стви$2"],
      [/^([Сс])пасиб(\p{L}*)$/u, "$1паси\u0301б$2"],
      [/^([Пп])ожалуйст(\p{L}*)$/u, "$1ожа\u0301луйст$2"],
      [/^([Ии])нтересн(\p{L}*)$/u, "$1нтере\u0301сн$2"],
      [/^([Сс])оставил(а|и|о)?$/u, "$1оста\u0301вил$2"],
      [/^([Пп])окажу$/u, "$1окажу\u0301"],
      [/^([Рр])асскажу$/u, "$1асскажу\u0301"],
      [/^([Рр])ад(а|ы)$/u, "$1а\u0301д$2"],
      [/^([Гг])отов(а|ы|о)?$/u, "$1ото\u0301в$2"],
      [/^([Пп])омоч(\p{L}*)$/u, "$1омо\u0301ч$2"],
      [/^([Дд])обр(ый|ая|ое|ые|ого|ому|ым|ом|а|о)$/u, "$1о\u0301бр$2"],
      [/^([Пп])ожаловать$/u, "$1ожа\u0301ловать"],
      [/^([Нн])омер(а|у|ом|е)?$/u, "$1о\u0301мер$2"],
      [/^([Гг])ород(а|у|ом|е)?$/u, "$1о\u0301род$2"],
      [/^([Ии])мен(и|ем|а|ам|ами|ах)$/u, "$1\u0301мен$2"],
      [/^([Бб])уд(у|ет|ем|ете|ут)$/u, "$1у\u0301д$2"],
      [/^([Юю])н(ый|ая|ое|ые|ого|ому|ым|ой|ую)$/u, "$1\u0301н$2"],
      [/^([Ии])зуча(ю|ем|ет|ете|ют)$/u, "$1зуча\u0301$2"],
      [/^([Кк])илометр(\p{L}*)$/u, "$1иломе\u0301тр$2"],
      [/^([Мм])етр(а|ов|у|ом|е|ы)?$/u, "$1е\u0301тр$2"],
      [/^([Мм])инут(\p{L}*)$/u, "$1ину\u0301т$2"],
      [/^([Сс])толети(\p{L}*)$/u, "$1толе\u0301ти$2"],
      [/^([Сс])егодня$/u, "$1его\u0301дня"],
      [/^([Зз])автра$/u, "$1а\u0301втра"],
      [/^([Сс])ейчас$/u, "$1ейча\u0301с"],
      [/^([Рр])ядом$/u, "$1я\u0301дом"],
      [/^([Пп])римерно$/u, "$1риме\u0301рно"],
      [/^([Дд])алее$/u, "$1а\u0301лее"],
      [/^([Вв])ысот(а|ы|е|у)$/u, "$1ысот$2\u0301"],
      [/^([Вв])ысотой$/u, "$1ысото\u0301й"],
      [/^([Кк])ажд(\p{L}*)$/u, "$1а\u0301жд$2"]
    ];
    text = applyWorkerCanonicalStemMap(text, ruWordRules)
      .replace(/(?<!\p{L})Красн(\p{L}*)\s+Берег(\p{L}*)/gu, "Кра́сн$1 Бе́рег$2")
      .replace(/(?<!\p{L})Бел(\p{L}*)\s+веж(\p{L}*)/gu, "Бе́л$1 ве́ж$2")
      .replace(/(?<!\p{L})Беловежск(\p{L}*)\s+пущ(\p{L}*)/giu, (_, a, b) => `Белове́жск${a} пу́щ${b}`);
  } else if (base === "be") {
    const beWordRules = [
      [/^([Нн])([ея])св([іеi])ж(\p{L}*)$/u, "$1$2сві\u0301ж$4"],
      [/^([Нн])([ея])сьв([іеi])ж(\p{L}*)$/u, "$1$2сьві\u0301ж$4"],
      [/^([Гг]ер)вят(\p{L}*)$/u, "$1вя\u0301т$2"],
      [/^([Рр]у)жан(\p{L}*)$/u, "$1жа\u0301н$2"],
      [/^([Кк]о)лаж(\p{L}*)$/u, "$1\u0301лаж$2"],
      [/^([Кк]о)лож(\p{L}*)$/u, "$1\u0301лож$2"],
      [/^([Кк]а)лож(\p{L}*)$/u, "$1ло\u0301ж$2"],
      [/^([Рр]адз)івіл(\p{L}*)$/u, "$1іві\u0301л$2"],
      [/^([Рр]адзи)вилл(\p{L}*)$/u, "$1ві\u0301л$2"],
      [/^([Пп]у)сло[ўу]ск(\p{L}*)$/u, "$1сло\u0301ўск$2"],
      [/^([Кк]аз)ел-([Пп]ак)леўск(\p{L}*)$/u, "$1е\u0301л-$2ле\u0301ўск$3"],
      [/^([Сс]а)пег(\p{L}*)$/u, "$1пе\u0301г$2"],
      [/^([Бб]ул)гак(\p{L}*)$/u, "$1га\u0301к$2"],
      [/^([Кк]амя)нец(к?\p{L}*)$/u, "$1не\u0301ц$2"],
      [/^([Кк]о)са(в|ў)(\p{L}*)$/u, "$1\u0301са$2$3"],
      [/^([Жж]ы)ліч(\p{L}*)$/u, "$1\u0301ліч$2"],
      [/^([Нн]ава)груд(\p{L}*)$/u, "$1гру\u0301д$2"],
      [/^([Пп]о)лацк(\p{L}*)$/u, "$1\u0301лацк$2"],
      [/^([Вв]і)цебск(\p{L}*)$/u, "$1\u0301цебск$2"],
      [/^([Мм]а)гіл[её]ў(\p{L}*)$/u, "$1гілёў$2"],
      [/^([Гг]ро)дн(\p{L}*)$/u, "$1\u0301дн$2"],
      [/^([Ее]ўфра)сін(\p{L}*)$/u, "$1сі\u0301н$2"],
      [/^([Сс]па)са-([Ее]ўфра)сін(\p{L}*)$/u, "$1\u0301са-$2сі\u0301н$3"],
      [/^([Бб]ела)вежск(\p{L}*)$/u, "$1ве\u0301жск$2"],
      [/^([Тт]ра)ецк(\p{L}*)$/u, "$1е\u0301цк$2"],
      [/^([Пп]рад)месц(\p{L}*)$/u, "$1ме\u0301сц$2"],
      [/^([Чч]ыр)вон(\p{L}*)$/u, "$1во\u0301н$2"],
      [/^([Кк]рэ)ўск(\p{L}*)$/u, "$1\u0301ўск$2"],
      [/^([Гг]аль)шан(\p{L}*)$/u, "$1ша\u0301н$2"],
      [/^([Бб]ра)слаў(\p{L}*)$/u, "$1\u0301слаў$2"],
      [/^([Тт]у)раў(\p{L}*)$/u, "$1\u0301раў$2"],
      [/^([Зз]ас)лаў(\p{L}*)$/u, "$1ла\u0301ў$2"],
      [/^([Бб]яр)эзін(\p{L}*)$/u, "$1э\u0301зін$2"],
      [/^([Мм]і)рск(\p{L}*)$/u, "$1\u0301рск$2"],
      [/^([Пп]ры)пяц(\p{L}*)$/u, "$1\u0301пяц$2"],
      [/^([Нн])[её]ман(\p{L}*)$/u, "$1ёман$2"],
      [/^([Кк]а)сц[её]л(\p{L}*)$/u, "$1сцёл$2"],
      [/^([Зз]а)мак$/u, "$1\u0301мак"],
      [/^([Зз]а)мк(а|у|ам|амi|амі|ах|і|i|аў)$/u, "$1\u0301мк$2"],
      [/^([Аа])лег(а|у|ам|е)?$/u, "$1ле\u0301г$2"],
      [/^([Вв]і)ктаравіч(\p{L}*)$/u, "$1\u0301ктаравіч$2"],
      [/^([Нн]а)віцк(\p{L}*)$/u, "$1ві\u0301цк$2"],
      [/^([Пп])рывіта(нн\p{L}*|ньн\p{L}*)$/u, "$1рывіта\u0301$2"],
      [/^([Вв])іта(ю|ем|еце|е|лі)$/u, "$1іта\u0301$2"],
      [/^([Дд])обр(ы|ая|ае|ыя|ага|аму|ым|ай|ую|а)$/u, "$1о\u0301бр$2"],
      [/^([Аа])ліс(а|ы|е|у|ай|аю)?$/u, "$1лі\u0301с$2"],
      [/^([Гг])імназі(\p{L}*)$/u, "$1імна\u0301зі$2"],
      [/^([Вв])учаніц(\p{L}*)$/u, "$1учані\u0301ц$2"],
      [/^([Шш])кольніц(\p{L}*)$/u, "$1ко\u0301льніц$2"],
      [/^([Бб])еларус(\p{L}*)$/u, "$1елару\u0301с$2"],
      [/^([Мм])інск(а|у|ам|і|ага|аму|ім|ая|ай|ую|ае|ія|іх)$/u, "$1і\u0301нск$2"],
      [/^([Пп])адарожж(\p{L}*)$/u, "$1адаро\u0301жж$2"],
      [/^([Сс])лавутасц(\p{L}*)$/u, "$1лаву\u0301тасц$2"],
      [/^([Ээ])кскурсі(\p{L}*)$/u, "$1кску\u0301рсі$2"],
      [/^([Аа])павяданн(\p{L}*)$/u, "$1павяда\u0301нн$2"],
      [/^([Аа])рхітэктур(\p{L}*)$/u, "$1рхітэкту\u0301р$2"],
      [/^([Пп])рыгажосц(\p{L}*)$/u, "$1рыгажо\u0301сц$2"],
      [/^([Сс])таражытн(\p{L}*)$/u, "$1таражы\u0301тн$2"],
      [/^([Гг])асцінн(\p{L}*)$/u, "$1асці\u0301нн$2"],
      [/^([Дд])зякуй(\p{L}*)$/u, "$1зя\u0301куй$2"],
      [/^([Кк])алі$/u, "$1алі\u0301"],
      [/^([Лл])аск(а|і|у|авы\p{L}*)$/u, "$1а\u0301ск$2"],
      [/^([Вв])ядома$/u, "$1ядо\u0301ма"],
      [/^([Нн])апрыклад$/u, "$1апры\u0301клад"],
      [/^([Вв])ыдатн(\p{L}*)$/u, "$1ыда\u0301тн$2"],
      [/^([Цц])удоўн(\p{L}*)$/u, "$1удо\u0301ўн$2"],
      [/^([Цц])ікав(\p{L}*)$/u, "$1іка\u0301в$2"],
      [/^([Вв])ялік(\p{L}*)$/u, "$1ялі\u0301к$2"],
      [/^([Сс])апраўдн(\p{L}*)$/u, "$1апра\u0301ўдн$2"],
      [/^([Гг])історы(\p{L}*)$/u, "$1істо\u0301ры$2"],
      [/^([Пп])алац(\p{L}*)$/u, "$1ала\u0301ц$2"],
      [/^([Кк])апліц(\p{L}*)$/u, "$1аплі\u0301ц$2"],
      [/^([Мм])анастыр(\p{L}*)$/u, "$1анасты\u0301р$2"],
      [/^([Вв])еж(а|ы|у|ай|аю|аў|ам|амі|ах)$/u, "$1е\u0301ж$2"],
      [/^([Мм])узе([йяюеі]\p{L}*)$/u, "$1узе\u0301$2"],
      [/^([Мм])аршрут(\p{L}*)$/u, "$1аршру\u0301т$2"],
      [/^([Мм])ясцов(\p{L}*)$/u, "$1ясцо\u0301в$2"],
      [/^([Вв])обласц(\p{L}*)$/u, "$1о\u0301бласц$2"],
      [/^([Пп])раверыл(а|і|о)?$/u, "$1раве\u0301рыл$2"],
      [/^([Зз])найшл(а|і|о)$/u, "$1найшл$2\u0301"],
      [/^([Пп])адрыхтавал(а|і|о)?$/u, "$1адрыхтава\u0301л$2"],
      [/^([Дд])апамагчы$/u, "$1апамагчы\u0301"],
      [/^([Рр])аскажу$/u, "$1аскажу\u0301"],
      [/^([Пп])акажу$/u, "$1акажу\u0301"],
      [/^([Бб])уд(у|зе|зем|зеце|уць)$/u, "$1у\u0301д$2"],
      [/^([Рр])ад(а|ы)$/u, "$1а\u0301д$2"],
      [/^([Гг])атов(а|ая|ы|ае|ыя)$/u, "$1ато\u0301в$2"],
      [/^([Нн])умар(\p{L}*)$/u, "$1у\u0301мар$2"],
      [/^([Гг])орад(а|у|ам|зе)?$/u, "$1о\u0301рад$2"],
      [/^([Гг])омел(я|ю|ем|і)?$/u, "$1о\u0301мел$2"],
      [/^([Іі])мя$/u, "$1мя\u0301"],
      [/^([Цц])аркв(а|ы|у|ай|аю|е)$/u, "$1а\u0301ркв$2"],
      [/^([Юю])н(ы|ая|ае|ыя|ага|аму|ым|ай|ую)$/u, "$1\u0301н$2"],
      [/^([Вв])ывуча(ю|ем|е|еце|юць)$/u, "$1ывуча\u0301$2"],
      [/^([Сс])тагоддз(\p{L}*)$/u, "$1таго\u0301ддз$2"],
      [/^([Кк])іламетр(\p{L}*)$/u, "$1іламе\u0301тр$2"],
      [/^([Мм])етр(а|ы|аў|ам|амі|ах)?$/u, "$1е\u0301тр$2"],
      [/^([Хх])вілін(\p{L}*)$/u, "$1вілі\u0301н$2"],
      [/^([Аа])дзінаццат(\p{L}*)$/u, "$1дзіна\u0301ццат$2"],
      [/^([Дд])ванаццат(\p{L}*)$/u, "$1вана\u0301ццат$2"],
      [/^([Тт])рынаццат(\p{L}*)$/u, "$1рына\u0301ццат$2"],
      [/^([Чч])атырнаццат(\p{L}*)$/u, "$1атырна\u0301ццат$2"],
      [/^([Пп])ятнаццат(\p{L}*)$/u, "$1ятна\u0301ццат$2"],
      [/^([Шш])аснаццат(\p{L}*)$/u, "$1асна\u0301ццат$2"],
      [/^([Сс])ямнаццат(\p{L}*)$/u, "$1ямна\u0301ццат$2"],
      [/^([Вв])асямнаццат(\p{L}*)$/u, "$1асямна\u0301ццат$2"],
      [/^([Дд])зевятнаццат(\p{L}*)$/u, "$1зевятна\u0301ццат$2"],
      [/^([Дд])ваццат(\p{L}*)$/u, "$1ва\u0301ццат$2"],
      [/^([Вв])ышын(я|і|ю)$/u, "$1ышын$2\u0301"],
      [/^([Вв])ышын(ёй|ёю)$/u, "$1ышын$2"],
      [/^([Дд])аўжын(я|і|ю)$/u, "$1аўжын$2\u0301"],
      [/^([Дд])аўжын(ёй|ёю)$/u, "$1аўжын$2"],
      [/^([Пп])абудавал(і|а|ася)?$/u, "$1абудава\u0301л$2"],
      [/^([Зз])ахавал(і|а|іся|ася)?$/u, "$1ахава\u0301л$2"],
      [/^([Зз])находз(іцца|яцца|іўся|ілася)$/u, "$1нахо\u0301дз$2"],
      [/^([Сс])устрака(юся|емся|ецца|юцца)$/u, "$1устрака\u0301$2"],
      [/^([Нн])асельніцтв(\p{L}*)$/u, "$1асе\u0301льніцтв$2"],
      [/^([Пп])амер(\p{L}*)$/u, "$1аме\u0301р$2"],
      [/^([Пп])рыкладна$/u, "$1рыкла\u0301дна"],
      [/^([Пп])обач$/u, "$1о\u0301бач"],
      [/^([Дд])алей$/u, "$1але\u0301й"],
      [/^([Зз])аўтра$/u, "$1а\u0301ўтра"],
      [/^([Зз])араз$/u, "$1а\u0301раз"],
      [/^([Цц])япер$/u, "$1япе\u0301р"],
      [/^([Кк])ожн(\p{L}*)$/u, "$1о\u0301жн$2"],
      [/^([Уу])бач(у|ым|ыце|ыць)$/u, "$1ба\u0301ч$2"],
      [/^([Сс])кажу$/u, "$1кажу\u0301"],
      [/^([Дд])абранач$/u, "$1абра\u0301нач"],
      [/^([Рр])аніц(ы|у|а)$/u, "$1а\u0301ніц$2"],
      [/^([Вв])ечар(а|ам)?$/u, "$1е\u0301чар$2"],
      [/^([Сс])[её]ння$/u, "$1ёння"]
    ];
    text = applyWorkerCanonicalStemMap(text, beWordRules)
      .replace(/(?<!\p{L})([Чч])ырво\u0301?н(\p{L}*)\s+([Бб])ераг(\p{L}*)/gu, "$1ырво́н$2 $3е́раг$4")
      .replace(/(?<!\p{L})([Бб])е\u0301?л(\p{L}*)\s+([Вв])е\u0301?ж(\p{L}*)/gu, "$1е́л$2 $3е́ж$4")
      .replace(/(?<!\p{L})([Бб])елаве\u0301?жск(\p{L}*)\s+([Пп])ушч(\p{L}*)/gu, "$1елаве́жск$2 $3у́шч$4");
  }
  return text.replace(/\u0301{2,}/g, "\u0301");
}

function expandWorkerNovitskyInitialsForTts(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  const text = String(rawText || "");
  if (!text) return "";
  if (base === "be") {
    return text
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ы|ый|ий)(?!\p{L})/giu, "Алег Віктаравіч Навіцкі")
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ага|ого)(?!\p{L})/giu, "Алега Віктаравіча Навіцкага")
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(аму|ому)(?!\p{L})/giu, "Алегу Віктаравічу Навіцкаму")
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ім|ым|им)(?!\p{L})/giu, "Алегам Віктаравічам Навіцкім")
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(\p{L}*)(?!\p{L})/giu, "Алега Віктаравіча Навіцкага")
      .replace(/((?<!\p{L})(?:імя|ім\.|имени|им\.|памяці|ад|для|пра|без|ля)\s+)(?:[Аа]\.\s*[УуВв]|[Оо]\.\s*[Вв])(?:\.|(?![\p{L}\d]))/giu, "$1Алега Віктаравіча Навіцкага")
      .replace(/(?<!\p{L})(?:[Аа]\.\s*[УуВв]|[Оо]\.\s*[Вв])(?:\.|(?![\p{L}\d]))/giu, "Алег Віктаравіч Навіцкі");
  }
  if (base === "pl") {
    return text
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowickiego|Novitskogo)(?!\p{L})/giu, "Olega Wiktorowicza Nowickiego")
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowicki\p{L}*|Novitsk\p{L}*)(?!\p{L})/giu, "Oleg Wiktorowicz Nowicki")
      .replace(/(\bim\.\s+)(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)(?!\p{L})/giu, "$1Olega Wiktorowicza Nowickiego")
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.)(?!\p{L})/giu, "Oleg Wiktorowicz Nowicki");
  }
  if (base === "de") {
    return text
      .replace(/(?<!\p{L})im\.\s*(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowitzki|Nowizki|Nowickiego|Nowicki|Novitsky)(?!\p{L})/giu, "benannt nach Oleg Wiktorowitsch Nowitzki")
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowitzki|Nowizki|Nowickiego|Nowicki|Novitsky)(?!\p{L})/giu, "Oleg Wiktorowitsch Nowitzki")
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.)(?!\p{L})/giu, "Oleg Wiktorowitsch Nowitzki");
  }
  if (base !== "ru") {
    return text
      .replace(/(?<!\p{L})(?:O\.\s*V\.|О\.\s*В\.)\s*(?:Novitsk\p{L}*|Новицк\p{L}*)(?!\p{L})/giu, "Oleg Viktorovich Novitsky")
      .replace(/(?<!\p{L})O\.\s*V\.(?!\p{L})/giu, "Oleg Viktorovich Novitsky");
  }
  return text
    .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(ий|ый)(?!\p{L})/giu, "Олег Викторович Новицкий")
    .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(ого)(?!\p{L})/giu, "Олега Викторовича Новицкого")
    .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(ому)(?!\p{L})/giu, "Олегу Викторовичу Новицкому")
    .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(им)(?!\p{L})/giu, "Олегом Викторовичем Новицким")
    .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(ом)(?!\p{L})/giu, "Олеге Викторовиче Новицком")
    .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(\p{L}*)(?!\p{L})/giu, "Олега Викторовича Новицкого")
    .replace(/((?<!\p{L})(?:имени|им\.|имя|памяти|от|для|у|про|без|кроме|вокруг|ради)\s+)О\.\s*В(?:\.|(?![\p{L}\d]))/giu, "$1Олега Викторовича Новицкого")
    .replace(/((?<!\p{L})(?:к|по|благодаря)\s+)О\.\s*В(?:\.|(?![\p{L}\d]))/giu, "$1Олегу Викторовичу Новицкому")
    .replace(/((?<!\p{L})(?:о|об)\s+)О\.\s*В(?:\.|(?![\p{L}\d]))/giu, "$1Олеге Викторовиче Новицком")
    .replace(/(?<!\p{L})О\.\s*В(?:\.|(?![\p{L}\d]))/giu, "Олег Викторович Новицкий");
}

function normalizeWorkerTtsText(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "")
    .normalize("NFC")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[*_`#>]+/g, " ")
    .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA\u25A0-\u25FF]/gu, " ")
    .replace(/[🔊🔇⏳▶■⏹⬇🔄⚙☁⚡📍🛠✓✦♥♡↗▾▴]/g, " ")
    .replace(/\s+\/\s+/g, ", ")
    .replace(/\s*[·•→]\s*/g, ", ")
    .replace(/\s+[—–]\s+/g, ", ");

  text = expandWorkerNovitskyInitialsForTts(text, base);

  if (base === "ru") {
    text = text
      .replace(/~/g, " около ")
      .replace(/№\s*(\d{1,2})(?!\d)/g, (_, n) => `но́мер ${workerCardWord("ru", n)}`)
      .replace(/№\s*/g, "но́мер ")
      .replace(/(?<!\p{L})ВКЛ(?!\p{L})/gu, "Великого Княжества Литовского")
      .replace(/(?<!\p{L})до\s+н\.\s*э\.(?!\p{L})/giu, "до нашей эры")
      .replace(/(?<!\p{L})н\.\s*э\.(?!\p{L})/giu, "нашей эры")
      .replace(/(?<!\p{L})св\.\s+(Евфросин\p{L}*|Софи\p{L}*|Троиц\p{L}*|Анн\p{L}*|Мари\p{L}*)/giu, "святой $1")
      .replace(/(?<!\p{L})св\.\s+/giu, "святого ")
      .replace(/(?<!\p{L})(?:в|во)\s+(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "с $1 по $2 годы")
      .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "$1 — $2 годов")
      .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})(?!\p{L})/giu, "$1 — $2")
      .replace(/(?<!\p{L})г\.\s+(?=\p{Lu})/gu, "города ")
      .replace(/(\d{3,4})\s*гг\./giu, "$1 годов")
      .replace(/(\d{3,4})\s*г\.(?!\p{L})/giu, "$1 года")
      .replace(/(?<!\p{L})г\.\s+/giu, "города ")
      .replace(/(?<!\p{L})ул\.\s+/giu, "улица ")
      .replace(/(?<!\p{L})д\.\s+/giu, "деревня ")
      .replace(/(?<!\p{L})р\.\s+/giu, "река ")
      .replace(/(?<!\p{L})ок\.\s+/giu, "около ")
      .replace(/(?<!\p{L})им\.\s+/giu, "имени ")
      .replace(/(?<!\p{L})бывш\.\s+/giu, "бывшая ")
      .replace(/(\d+(?:[.,]\d+)?)\s*тыс\.(?!\p{L})/giu, (_, n) => `${n} ${workerPluralUnitWord(n, "тысяча", "тысячи", "тысяч")}`)
      .replace(/(\d+(?:[.,]\d+)?)\s*млн(?!\p{L})/giu, (_, n) => `${n} ${workerPluralUnitWord(n, "миллион", "миллиона", "миллионов")}`)
      .replace(/(\d+(?:[.,]\d+)?)\s*км(?!\p{L})/giu, (_, n) => `${n} ${workerPluralUnitWord(n, "километр", "километра", "километров")}`)
      .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, (_, n) => `${n} ${workerPluralUnitWord(n, "метр", "метра", "метров")}`)
      .replace(/(\d+)\s*ч\s+(\d+)\s*мин(?!\p{L})/giu, (_, h, m) => `${h} ${workerPluralUnitWord(h, "час", "часа", "часов")} ${m} ${workerPluralUnitWord(m, "минута", "минуты", "минут")}`)
      .replace(/(\d+)\s*ч(?!\p{L})/giu, (_, h) => `${h} ${workerPluralUnitWord(h, "час", "часа", "часов")}`)
      .replace(/(\d+)\s*[–—-]\s*(\d+)\s*мин(?!\p{L})/giu, "$1 — $2 минут")
      .replace(/(\d+)\s*мин(?!\p{L})/giu, (_, m) => `${m} ${workerPluralUnitWord(m, "минута", "минуты", "минут")}`)
      .replace(/(\d+)\s*дн\.(?!\p{L})/giu, "$1 дней")
      .replace(/(\d+)\s*ост\.(?!\p{L})/giu, "$1 остановок")
      .replace(/(\d+)\s*эт\.(?!\p{L})/giu, "$1 этапов")
      .replace(/(?<!\p{L})(?:в|во)\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:вв\.|веках|веке)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `в ${ordWord(WK_RU_PREP, n1)} — ${ordWord(WK_RU_PREP, n2)} веках` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:вв\.|веков|века|век)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(WK_RU_GEN, n1)} — ${ordWord(WK_RU_GEN, n2)} веков` : _;
      })
      .replace(/(?<!\p{L})(?:в|во)\s+([IVXL]{1,6})\s*(?:в\.|веке)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `в ${ordWord(WK_RU_PREP, n1)} веке` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:в\.|века|век)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(WK_RU_GEN, n1)} века` : _;
      })
      // Фонетические ударения топонимов и архитектурных терминов
      .replace(/(?<!\p{L})Несвиж(\p{L}*)(?!\p{L})/gu, "Не́свиж$1")
      .replace(/(?<!\p{L})несвиж(\p{L}*)(?!\p{L})/gu, "не́свиж$1")
      .replace(/(?<!\p{L})Гервят(\p{L}*)(?!\p{L})/gu, "Гервя́т$1")
      .replace(/(?<!\p{L})гервят(\p{L}*)(?!\p{L})/gu, "гервя́т$1")
      .replace(/(?<!\p{L})Ружан(\p{L}*)(?!\p{L})/gu, "Ружа́н$1")
      .replace(/(?<!\p{L})ружан(\p{L}*)(?!\p{L})/gu, "ружа́н$1")
      .replace(/(?<!\p{L})Колож(\p{L}*)(?!\p{L})/gu, "Ко́лож$1")
      .replace(/(?<!\p{L})колож(\p{L}*)(?!\p{L})/gu, "ко́лож$1")
      .replace(/(?<!\p{L})Радзивилл(\p{L}*)(?!\p{L})/gu, "Радзиви́лл$1")
      .replace(/(?<!\p{L})радзивилл(\p{L}*)(?!\p{L})/gu, "радзиви́лл$1")
      .replace(/(?<!\p{L})Пусловск(\p{L}*)(?!\p{L})/gu, "Пусло́вск$1")
      .replace(/(?<!\p{L})пусловск(\p{L}*)(?!\p{L})/gu, "пусло́вск$1")
      .replace(/(?<!\p{L})Козелл-Поклевск(\p{L}*)(?!\p{L})/gu, "Козе́лл-Покле́вск$1")
      .replace(/(?<!\p{L})Сапег(\p{L}*)(?!\p{L})/gu, "Сапе́г$1")
      .replace(/(?<!\p{L})Булгак(\p{L}*)(?!\p{L})/gu, "Булга́к$1")
      .replace(/(?<!\p{L})Каменец(\p{L}*)(?!\p{L})/gu, "Ка́менец$1")
      .replace(/(?<!\p{L})Каменецк(\p{L}*)(?!\p{L})/gu, "Ка́менецк$1")
      .replace(/(?<!\p{L})Коссов(\p{L}*)(?!\p{L})/gu, "Ко́ссов$1")
      .replace(/(?<!\p{L})Жилич(\p{L}*)(?!\p{L})/gu, "Жи́лич$1")
      .replace(/(?<!\p{L})Новогруд(\p{L}*)(?!\p{L})/gu, "Новогру́д$1")
      .replace(/(?<!\p{L})Полоцк(\p{L}*)(?!\p{L})/gu, "По́лоцк$1")
      .replace(/(?<!\p{L})Гомел(\p{L}*)(?!\p{L})/gu, "Го́мел$1")
      .replace(/(?<!\p{L})Гродн(\p{L}*)(?!\p{L})/gu, "Гро́дн$1")
      .replace(/(?<!\p{L})Витебск(\p{L}*)(?!\p{L})/gu, "Ви́тебск$1")
      .replace(/(?<!\p{L})Евфросин(\p{L}*)(?!\p{L})/gu, "Евфроси́н$1")
      .replace(/(?<!\p{L})Олекс(\p{L}*)(?!\p{L})/gu, "Оле́кс$1")
      .replace(/(?<!\p{L})Владимир(\p{L}*)\s+Василькович(\p{L}*)/gu, "Влади́мир$1 Васи́лькович$2")
      .replace(/(?<!\p{L})донжон(\p{L}*)(?!\p{L})/gu, "донжо́н$1")
      .replace(/(?<!\p{L})бестиари(\p{L}*)(?!\p{L})/gu, "бестиа́ри$1")
      .replace(/(?<!\p{L})Троицк(\p{L}*)\s+предместь(\p{L}*)/gu, "Тро́ицк$1 предме́сть$2")
      .replace(/(?<!\p{L})Красн(\p{L}*)\s+Берег(\p{L}*)/gu, "Кра́сн$1 Бе́рег$2")
      .replace(/(?<!\p{L})Бел(\p{L}*)\s+веж(\p{L}*)/gu, "Бе́л$1 ве́ж$2")
      // за́мок / за́мки (чтобы синтезатор не говорил замо́к)
      .replace(/(?<!\p{L})замк(а|у|ом|е|и|ов|ам|ами|ах)?(?!\p{L})/giu, (m, suf) => (m[0] === "З" ? "За́мк" : "за́мк") + (suf || ""))
      .replace(/(?<!\p{L})замок(?!\p{L})/giu, (m) => (m[0] === "З" ? "За́мок" : "за́мок"))
      .replace(/(?<!\p{L})костел(\p{L}*)(?!\p{L})/giu, (m, suf) => (m[0] === "К" ? "Костёл" : "костёл") + suf)
      .replace(/(?<!\p{L})Костельн(\p{L}*)(?!\p{L})/gu, "Костёльн$1")
      .replace(/(?<!\p{L})еще(?!\p{L})/giu, (m) => (m[0] === "Е" ? "Ещё" : "ещё"))
      .replace(/(?<!\p{L})(трех|четырех)(?=[-\p{L}])(?!\p{L})/giu, (m) => m.replace(/ех/i, (x) => (x[0] === "Е" ? "Ёх" : "ёх")))
      .replace(/(?<!\p{L})Неман(а|у|ом|е)?(?!\p{L})/gu, "Нёман$1")
      .replace(/(?<!\p{L})Олег(а|у|ом|е)?(?!\p{L})/gu, "Оле́г$1")
      .replace(/(?<!\p{L})Викторович(\p{L}*)(?!\p{L})/gu, "Ви́кторович$1")
      .replace(/(?<!\p{L})Новицк(\p{L}*)(?!\p{L})/gu, "Нови́цк$1");
  } else if (base === "be") {
    text = text
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]*)`/g, "$1")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/^\s*[-*•+]\s+/gm, "")
      .replace(/^\s*\d+\.\s+/gm, "")
      .replace(/~/g, " каля ")
      .replace(/№\s*(\d{1,2})(?!\d)/g, (_, n) => `ну́мар ${workerCardWord("be", n)}`)
      .replace(/№\s*/g, "ну́мар ")
      .replace(/(?<!\p{L})ВКЛ(?!\p{L})/gu, "Вялікага Княства Літоўскага")
      .replace(/(?<!\p{L})св\.\s+(Еўфрасін\p{L}*|Сафі\p{L}*|Троіц\p{L}*)/giu, "святой $1")
      .replace(/(?<!\p{L})св\.\s+/giu, "святога ")
      .replace(/(?<!\p{L})[уў]\s+(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "з $1 па $2 гады")
      .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "$1 — $2 гады")
      .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})(?!\p{L})/giu, "$1 — $2")
      .replace(/(?<!\p{L})г\.\s+(?=\p{Lu})/gu, "горада ")
      .replace(/(\d{3,4})\s*гг\./giu, "$1 гады")
      .replace(/(\d{3,4})\s*г\.(?!\p{L})/giu, "$1 год")
      .replace(/(?<!\p{L})г\.\s+/giu, "горад ")
      .replace(/(?<!\p{L})ім\.\s+/giu, "імя ")
      .replace(/(?<!\p{L})вул\.\s+/giu, "вуліца ")
      .replace(/(?<!\p{L})р\.\s+/giu, "рака ")
      .replace(/(?<!\p{L})[уў]\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:стст\.|ст\.|вв\.|в\.|стагоддзяў|стагоддзя|стагоддзі|стагоддзях)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `у ${ordWord(WK_BE_LOC, n1)} — ${ordWord(WK_BE_LOC, n2)} стаго́ддзях` : _;
      })
      .replace(/(?<!\p{L})[уў]\s+([IVXL]{1,6})\s*(?:ст\.|в\.|стагоддзя|стагоддзі|стагоддзе)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `у ${ordWord(WK_BE_LOC, n1)} стаго́ддзі` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:стст\.|ст\.|вв\.|в\.|стагоддзяў|стагоддзя|стагоддзі)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(WK_BE_GEN, n1)} — ${ordWord(WK_BE_GEN, n2)} стаго́ддзяў` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:ст\.|в\.|стагоддзя|стагоддзі|стагоддзе)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(WK_BE_GEN, n1)} стаго́ддзя` : _;
      })
      .replace(/(?<!\p{L})(II|III|IV|VI|VII|VIII|IX|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXI|V|X)(?!\p{L})/g, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? ordWord(WK_BE_GEN, n1) : _;
      })
      .replace(/(?<!\p{L})стст\./giu, "стаго́ддзяў")
      .replace(/(?<!\p{L})ст\./giu, "стаго́ддзе")
      .replace(/(\d+)\s*в\.(?!\p{L})/giu, "$1 стаго́ддзе")
      .replace(/(?<!\p{L})в\.\s+/giu, "вёска ")
      .replace(/(?<!\p{L})в\.(?!\p{L})/giu, "вёска")
      .replace(/(\d+(?:[.,]\d+)?)\s*млн\.?(?!\p{L})/giu, (_, n) => `${n} ${workerPluralUnitWord(n, "мільён", "мільёны", "мільёнаў")}`)
      .replace(/(?<!\p{L})млн\.?(?!\p{L})/giu, "мільёнаў")
      .replace(/(\d+(?:[.,]\d+)?)\s*тыс\.?(?!\p{L})/giu, (_, n) => `${n} ${workerPluralUnitWord(n, "ты́сяча", "ты́сячы", "ты́сяч")}`)
      .replace(/(\d+(?:[.,]\d+)?)\s*км\.?(?!\p{L})/giu, (_, n) => `${n} ${workerPluralUnitWord(n, "кіламе́тр", "кіламе́тры", "кіламе́траў")}`)
      .replace(/(?<!\p{L})км\.?(?!\p{L})/giu, "кіламе́траў")
      .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, (_, n) => `${n} ${workerPluralUnitWord(n, "ме́тр", "ме́тры", "ме́траў")}`)
      .replace(/(\d+)\s*хв(?!\p{L})/giu, (_, n) => `${n} ${workerPluralUnitWord(n, "хвілі́на", "хвілі́ны", "хвілі́н")}`)
      .replace(/(\d+)\s*дн\.(?!\p{L})/giu, (_, n) => `${n} ${workerPluralUnitWord(n, "дзень", "дні", "дзён")}`)
      // Беларускія націскі і назвы (да замены «ў» на «у»)
      .replace(/(?<!\p{L})([Нн])([ея])св([іеi])ж(\p{L}*)(?!\p{L})/gu, (_, n, v1, v2, suf) => `${n}${v1}сві́ж${suf}`)
      .replace(/(?<!\p{L})([Нн])([ея])сьв([іеi])ж(\p{L}*)(?!\p{L})/gu, (_, n, v1, v2, suf) => `${n}${v1}сьві́ж${suf}`)
      .replace(/(?<!\p{L})([Гг])ервят(\p{L}*)(?!\p{L})/gu, "$1ервя́т$2")
      .replace(/(?<!\p{L})([Рр])ужан(\p{L}*)(?!\p{L})/gu, "$1ужа́н$2")
      .replace(/(?<!\p{L})([Кк])олаж(\p{L}*)(?!\p{L})/gu, "$1о́лаж$2")
      .replace(/(?<!\p{L})([Кк])олож(\p{L}*)(?!\p{L})/gu, "$1о́лож$2")
      .replace(/(?<!\p{L})([Кк])алож(\p{L}*)(?!\p{L})/gu, "$1ало́ж$2")
      .replace(/(?<!\p{L})([Рр])адзівіл(\p{L}*)(?!\p{L})/gu, "$1адзіві́л$2")
      .replace(/(?<!\p{L})([Рр])адзивилл(\p{L}*)(?!\p{L})/gu, "$1адзіві́л$2")
      .replace(/(?<!\p{L})([Пп])услоўск(\p{L}*)(?!\p{L})/gu, "$1усло́ўск$2")
      .replace(/(?<!\p{L})([Пп])услоуск(\p{L}*)(?!\p{L})/gu, "$1усло́уск$2")
      .replace(/(?<!\p{L})([Кк])азел-Паклеўск(\p{L}*)/gu, "$1азе́л-Пакле́ўск$2")
      .replace(/(?<!\p{L})([Сс])апег(\p{L}*)(?!\p{L})/gu, "$1апе́г$2")
      .replace(/(?<!\p{L})([Бб])улгак(\p{L}*)(?!\p{L})/gu, "$1улга́к$2")
      .replace(/(?<!\p{L})([Кк])амянец(\p{L}*)(?!\p{L})/gu, "$1амяне́ц$2")
      .replace(/(?<!\p{L})([Кк])амянецк(\p{L}*)(?!\p{L})/gu, "$1амяне́цк$2")
      .replace(/(?<!\p{L})([Кк])осав(\p{L}*)(?!\p{L})/gu, "$1о́сав$2")
      .replace(/(?<!\p{L})([Кк])осаў(\p{L}*)(?!\p{L})/gu, "$1о́саў$2")
      .replace(/(?<!\p{L})([Жж])ыліч(\p{L}*)(?!\p{L})/gu, "$1ы́ліч$2")
      .replace(/(?<!\p{L})([Нн])авагруд(\p{L}*)(?!\p{L})/gu, "$1авагру́д$2")
      .replace(/(?<!\p{L})([Пп])олацк(\p{L}*)(?!\p{L})/gu, "$1о́лацк$2")
      .replace(/(?<!\p{L})([Ее])ўфрасін(\p{L}*)(?!\p{L})/gu, "$1ўфрасі́н$2")
      .replace(/(?<!\p{L})([Бб])елавежск(\p{L}*)\s+([Пп])ушч(\p{L}*)(?!\p{L})/gu, "$1елаве́жск$2 $3у́шч$4")
      .replace(/(?<!\p{L})([Тт])раецк(\p{L}*)\s+([Пп])радмесц(\p{L}*)/gu, "$1рае́цк$2 $3радме́сц$4")
      .replace(/(?<!\p{L})([Чч])ырвон(\p{L}*)\s+([Бб])ераг(\p{L}*)/gu, "$1ырво́н$2 $3е́раг$4")
      .replace(/(?<!\p{L})([Бб])ел(\p{L}*)\s+([Вв])еж(\p{L}*)/gu, "$1е́л$2 $3е́ж$4")
      .replace(/(?<!\p{L})([Зз])амк(а|у|ам|амi|амі|ах|і|i|аў)?(?!\p{L})/gu, "$1а́мк$2")
      .replace(/(?<!\p{L})([Зз])амак(?!\p{L})/gu, "$1а́мак")
      .replace(/([бвгджзклмнпрстфхцчш])['’ʼ]([еёюяі])/gi, "$1ь$2")
      .replace(/['’ʼ]/g, "");
    text = applyWorkerBaselineLexicalAccents(text, "be");
  } else if (base === "pl") {
    text = text
      .replace(/~/g, " około ")
      .replace(/(?:№|(?<!\p{L})nr\.?)\s*(\d{1,2})(?!\d)/giu, (_, n) => `numer ${workerCardWord("pl", n)}`)
      .replace(/№\s*/g, "numer ")
      .replace(/(?<!\p{L})(?:WKL|WŁ)(?!\p{L})/gu, "Wielkiego Księstwa Litewskiego")
      .replace(/(?<!\p{L})św\.\s+(Zofii|Trójcy|Anny|Barbar\p{L}*|Elżbiet\p{L}*|Helen\p{L}*|Marii|Eufrozyn\p{L}*)/giu, "świętej $1")
      .replace(/(?<!\p{L})św\.\s+/giu, "świętego ")
      .replace(/(?<!\p{L})im\.\s+/giu, "imienia ")
      .replace(/(?<!\p{L})al\.\s+/giu, "aleja ")
      .replace(/(?<!\p{L})os\.\s+/giu, "osiedle ")
      .replace(/(?<!\p{L})pl\.\s+(?=\p{Lu})/gu, "plac ")
      .replace(/(?<!\p{L})m\.in\./giu, "między innymi")
      .replace(/(?<!\p{L})np\./giu, "na przykład")
      .replace(/(?<!\p{L})tzw\./giu, "tak zwany")
      .replace(/(?<!\p{L})itd\./giu, "i tak dalej")
      .replace(/(?<!\p{L})itp\./giu, "i tym podobne")
      .replace(/(?<!\p{L})tj\./giu, "to jest")
      .replace(/(?<!\p{L})tzn\./giu, "to znaczy")
      .replace(/(?<!\p{L})pkt\.?\s*(\d{1,2})(?!\d)/giu, (_, n) => `punkt ${workerCardWord("pl", n)}`)
      .replace(/(?<!\p{L})pkt\.?(?!\p{L})/giu, "punkt")
      .replace(/(?<!\p{L})ok\./giu, "około")
      .replace(/(?<!\p{L})tys\./giu, "tysięcy")
      .replace(/(?<!\p{L})ul\.\s+/giu, "ulica ")
      .replace(/(?<!\p{L})nr\.?\s+/giu, "numer ")
      .replace(/(\d{3,4})\s*r\./giu, "$1 roku")
      .replace(/(\d+)\s*w\./giu, "$1 wieku")
      .replace(/(\d+(?:[.,]\d+)?)\s*km(?!\p{L})/giu, "$1 kilometrów")
      .replace(/(\d+(?:[.,]\d+)?)\s*m(?!\p{L})/giu, "$1 metrów")
      .replace(/(\d+(?:[.,]\d+)?)\s*godz\./giu, "$1 godzin")
      .replace(/(\d+(?:[.,]\d+)?)\s*min(?!\p{L})/giu, "$1 minut")
      .replace(/(?<!\p{L})w\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `w ${ordWord(WK_PL_LOC, n1)} – ${ordWord(WK_PL_LOC, n2)} wieku` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(WK_PL_GEN, n1)} – ${ordWord(WK_PL_GEN, n2)} wieku` : _;
      })
      .replace(/(?<!\p{L})w\s+([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `w ${ordWord(WK_PL_LOC, n1)} wieku` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(WK_PL_GEN, n1)} wieku` : _;
      });
  } else if (base === "en") {
    text = text
      .replace(/~/g, " about ")
      .replace(/(?:№|\bNo\.)\s*(\d{1,2})(?!\d)/gi, (_, n) => `number ${workerCardWord("en", n)}`)
      .replace(/(?:№|\bNo\.)\s*/gi, "number ")
      .replace(/\b([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:centuries|century|c\.)/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(WK_EN_ORD, n1)} to ${ordWord(WK_EN_ORD, n2)} centuries` : _;
      })
      .replace(/\b([IVXL]{1,6})\s*(?:century|centuries|c\.)/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(WK_EN_ORD, n1)} century` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilometers")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 meters")
      .replace(/(\d+)\s*min\b/gi, "$1 minutes");
  } else if (base === "de") {
    text = text
      .replace(/~/g, " etwa ")
      .replace(/(?:№|\bNr\.?)\s*(\d{1,2})(?!\d)/gi, (_, n) => `Nummer ${workerCardWord("de", n)}`)
      .replace(/№\s*/g, "Nummer ")
      .replace(/\bNr\.\s*/gi, "Nummer ")
      .replace(/\b([IVXL]{1,6})\.?\s*[–—-]\s*([IVXL]{1,6})\.?\s*(?:Jh\.|Jahrhundert|Jahrhunderts)\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${n1}. bis ${n2}. Jahrhundert` : _;
      })
      .replace(/\b([IVXL]{1,6})\.?\s*(?:Jh\.|Jahrhundert|Jahrhunderts)\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${n1}. Jahrhundert` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 Kilometer")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 Meter")
      .replace(/(\d+)\s*Min\./gi, "$1 Minuten")
      .replace(/(\d+)\s*Std\./gi, "$1 Stunden");
  } else if (base === "fr") {
    text = text
      .replace(/~/g, " environ ")
      .replace(/(?:n°|№)\s*(\d{1,2})(?!\d)/gi, (_, n) => `numéro ${workerCardWord("fr", n)}`)
      .replace(/(?:n°|№)\s*/gi, "numéro ")
      .replace(/\b([IVXL]{1,6})e?\s*[–—-]\s*([IVXL]{1,6})e?\s*siècles?\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(WK_FR_ORD, n1)} et ${ordWord(WK_FR_ORD, n2)} siècles` : _;
      })
      .replace(/\b([IVXL]{1,6})e?\s*siècle\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(WK_FR_ORD, n1)} siècle` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilomètres")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 mètres")
      .replace(/(\d+)\s*min\b/gi, "$1 minutes");
  } else if (base === "es") {
    text = text
      .replace(/~/g, " aproximadamente ")
      .replace(/(?:n\.?º|№)\s*(\d{1,2})(?!\d)/gi, (_, n) => `número ${workerCardWord("es", n)}`)
      .replace(/(?:n\.?º|№)\s*/gi, "número ")
      .replace(/\bsiglos\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `siglos ${n1} a ${n2}` : _;
      })
      .replace(/\bsiglo\s+([IVXL]{1,6})\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `siglo ${n1 <= 10 ? ordWord(WK_ES_ORD, n1) : n1}` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilómetros")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 metros")
      .replace(/(\d+)\s*min\b/gi, "$1 minutos");
  } else if (base === "it") {
    text = text
      .replace(/~/g, " circa ")
      .replace(/(?:№|\bn\.)\s*(\d{1,2})(?!\d)/gi, (_, n) => `numero ${workerCardWord("it", n)}`)
      .replace(/№\s*/g, "numero ")
      .replace(/\bsecoli\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `secoli ${ordWord(WK_IT_ORD, n1)} e ${ordWord(WK_IT_ORD, n2)}` : _;
      })
      .replace(/\b([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*secol[io]\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `secoli ${ordWord(WK_IT_ORD, n1)} e ${ordWord(WK_IT_ORD, n2)}` : _;
      })
      .replace(/\b([IVXL]{1,6})\s*secolo\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(WK_IT_ORD, n1)} secolo` : _;
      })
      .replace(/(\d+)\s*km\b/gi, "$1 chilometri")
      .replace(/(\d+)\s*m\b/gi, "$1 metri");
  } else if (base === "tr") {
    text = text
      .replace(/~/g, " yaklaşık ")
      .replace(/(?:№|(?<!\p{L})No\.?)\s*(\d{1,2})(?!\d)/giu, (_, n) => `${workerCardWord("tr", n)} numaralı`)
      .replace(/(?<!\p{L})(\d{1,2})\s+numaralı(?!\p{L})/giu, (_, n) => `${workerCardWord("tr", n)} numaralı`)
      .replace(/(\d+)\s*km\b/gi, "$1 kilometre")
      .replace(/(\d+)\s*m\b/gi, "$1 metre")
      .replace(/(\d+)\s*dk\.?\b/gi, "$1 dakika");
  } else {
    text = text
      .replace(/~/g, " ")
      .replace(/№\s*/g, " ")
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:century|secolo|siècle|siglo|Jahrhundert|Jh\.|ст\.|в\.|w\.)/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? String(n1) : _;
      });
  }

  text = applyWorkerBaselineLexicalAccents(text, base);

  return text
    .replace(/[«»„“”"()[\]]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim()
    .slice(0, 2200);
}

const WORKER_CYRILLIC_STRESS_LANGS = new Set(["ru", "bg", "sr", "mk", "kk", "ky", "tg", "mn"]);
const workerHydrogenStressMemCache = new Map();
const workerHydrogenModelCooldowns = new Map();
let workerGeminiTtsCooldownUntil = 0;

function sanitizeWorkerStressMarks(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "");
  if (!text) return "";
  text = text.replace(/\u0301{2,}/g, "\u0301");
  text = text.replace(/(.)\u0301/gu, (m, prev) => (/[аеиіоуыэюяАЕИІОУЫЭЮЯ]/u.test(prev) ? m : prev));
  text = text.replace(/^\u0301+/gu, "");
  if (base === "ru" || base === "be" || WORKER_CYRILLIC_STRESS_LANGS.has(base)) {
    text = text.replace(/[\p{Script=Cyrillic}\u0301]+/gu, (word) => {
      if (!word.includes("\u0301")) return word;
      const bare = word.replace(/\u0301/g, "");
      const vowelCount = (bare.match(/[аеёиіоуыэюяєї]/giu) || []).length;
      if (vowelCount <= 1) return bare;
      return word;
    });
  }
  return text;
}

function buildWorkerHydrogenStressPrompt(lang = "ru", langName = "") {
  const cleanLang = String(lang || "ru").trim().toLowerCase() || "ru";
  const base = cleanLang.split("-")[0] || "ru";
  const displayLang = String(langName || "").trim() || cleanLang;
  if (base === "be") {
    return [
      "SKILL: orthoepy-stress (Мінская літаратурная норма беларускай мовы, TTS-падрыхтоўка).",
      "Ты прафесійны дыктар-арфаэпіст. Расстаў дакладныя націскі і падрыхтуй тэкст да агучкі:",
      "",
      "ПРАВІЛЫ НАЦІСКАЎ (U+0301):",
      "1. Стаў камбінаваны знак U+0301 адразу ПАСЛЯ націскной галоснай (а, е, і, о, у, ы, э, ю, я) у КОЖНЫМ шматскладовым слове (2+ галосныя).",
      "2. НІКОЛІ не стаў U+0301 пасля зычных, пасля «ў», «й», «ь» ці літары «ё» (літара «ё» заўсёды пад націскам, а «ў» — нескладовы зычны!). Не стаў націск на аднаскладовых словах (у, на, з, да, і, а, не, што).",
      "3. Узнаўляй абавязковую літару «ё» там, дзе яна патрэбна па правілах (вёска, сёння, Магілёў, Нёман, сваё, жыццё, азёры, звёзды), але НЕ стаў «ё» пасля цвёрдых шыпячых і «р» (чорны, жоўты, трэцяга).",
      "4. Выкарыстоўвай сапраўдную беларускую фанетыку: НЕ замяняй на рускія словы і НЕ ўстаўляй украінскіх «и», «ї», «є», «ґ».",
      "",
      "СЛОЎНІК БЕЛАРУСКАЙ СПАДЧЫНЫ І ГІСТАРЫЧНЫХ НАЗВАЎ:",
      "- Вітанне і самапрадстаўленне (СТРОГА!): прывіта́нне (націск ТОЛЬКІ на -та́-, кароткае ненаціскное -ві-, НІКОЛІ не цягнуць «і»!), Алі́са, гімна́зія, вучані́ца, ну́мар два, го́рада, імя́, Белару́сь, бу́ду ра́да дапамагчы́, дзя́куй, калі́ ла́ска, дабра́нач.",
      "- Месцы: Нясві́ж, Мі́рскі за́мак, Гервя́ты, Ружа́ны, Кало́жа (Кало́жская ца́рква), Гро́дна, Го́мель, По́лацк, Ві́цебск, Магілёў, Навагру́дак, Камяне́ц, Ко́сава, Жы́лічы, Чырво́ны Бе́раг, Трае́цкае прадме́сце, Спа́са-Еўфрасі́ннеўскі манасты́р, Сафі́йскі сабо́р, Белаве́жская пу́шча, Засла́ўе, Крэ́ўскі за́мак, Гальша́ны, Бра́слаў, Ту́раў, Бярэ́зіна, Пры́пяць, Сві́слач.",
      "- Постаці і роды: Радзіві́лы, Пусло́ўскія, Сапе́гі, Булга́кі, Казе́л-Пакле́ўскія, Гедзімі́н, Тадэ́вуш Касцю́шка, Але́г Ві́ктаравіч Наві́цкі («О. В.» / «А. В.» -> поўнае імя і прозвішча ў патрэбным склоне).",
      "- Амографы: за́мак (крэпасць) ≠ замо́к (дзвярны); стаі́ць (знаходзіцца) ≠ кашту́е; го́рада ≠ гарады́; стаго́ддзя ≠ стаго́ддзі; сце́ны ≠ сцяны́; во́зера ≠ азёры; рака́ ≠ рэ́кі; му́ка ≠ мука́.",
      "- Лікі, стагоддзі і скарачэнні («XIV–XVI стст.», «61 м», «г.», «в.») разгортвай у поўныя беларускія словы ў правільным склоне (напрыклад: «у чатырна́ццатым — шасна́ццатым стаго́ддзях», «61 ме́тр»).",
      "",
      "ПРЫКЛАДЫ:",
      "Уваход: Прывітанне! Я Аліса, вучаніца гімназіі № 2 г. Мінска імя А. В. Навіцкага.",
      "Выхад: Прывіта́нне! Я Алі́са, вучані́ца гімна́зіі ну́мар два го́рада Мі́нска імя́ Але́га Ві́ктаравіча Наві́цкага.",
      "Уваход: В XII ст. на высокім беразе Нёмана пабудавалі Каложскую царкву.",
      "Выхад: У двана́ццатым стаго́ддзі на высо́кім бе́разе Нёмана пабудава́лі Кало́жскую ца́ркву.",
      "Уваход: Замак у Нясвіжы належыў роду Радзівілаў.",
      "Выхад: За́мак у Нясві́жы нале́жаў ро́ду Радзіві́лаў.",
      "",
      "Вярні ТОЛЬКІ гатовы для чытання тэкст без двукоссяў, пазнак і тлумачэнняў."
    ].join("\n");
  }
  if (base === "ru") {
    return [
      "SKILL: orthoepy-stress (Русская литературная орфоэпия и ударения, подготовка текста для TTS).",
      "Ты эксперт-орфоэпист и редактор дикторской речи. Расставь точные ударения и подготовь текст к озвучке:",
      "",
      "СТРОГИЕ ПРАВИЛА ПОСТАНОВКИ УДАРЕНИЯ (U+0301):",
      "1. Ставь комбинированный знак ударения U+0301 строго ПОСЛЕ ударной гласной (а, е, и, о, у, ы, э, ю, я) в КАЖДОМ многосложном слове (2 и более гласных).",
      "2. НИКОГДА не ставь U+0301 после согласной, после «й», «ь», «ъ» или на букве «ё» («ё» всегда ударная сама по себе). НЕ ставь ударение на односложных предлогах, союзах и частицах (в, с, к, по, на, за, и, а, но, же, ли, бы).",
      "3. Обязательно восстанавливай букву «ё» вместо «е» в словах, где она произносится (костёл, ещё, Нёман, Могилёв, трёхъярусный, возведён, включён, посвящён, окружён, пришёл, ушёл, провёл, зелёный, берёза, озёра, звёзды, учёный).",
      "",
      "КОНТЕКСТНЫЕ ОМОГРАФЫ (выбирай по смыслу!):",
      "- за́мок / за́мка / за́мки (крепость, дворец) vs замо́к / замка́ (дверной механизм);",
      "- стои́т / стоя́т (находится, возвышается) vs сто́ит / сто́ят (цена, целесообразность);",
      "- ве́ка (род.п.: «четы́рнадцатого ве́ка») vs века́ (мн.ч.: «через века́»);",
      "- го́рода (центр го́рода) vs города́ (древние города́); до́ма (у до́ма) vs дома́ (старинные дома́);",
      "- сте́ны (сте́ны ба́шни) vs стены́ (у стены́); на бе́реге vs на берегу́ реки́; а́тлас vs атла́с.",
      "",
      "БЕЛОРУССКИЕ ТОПОНИМЫ, ИМЕНА И АРХИТЕКТУРНАЯ ЛЕКСИКА:",
      "- Города и памятники: Не́свиж, Ми́рский за́мок, Гервя́ты, Ружа́ны, Ко́ложа (Ко́ложская це́рковь), Гро́дно, Го́мель, По́лоцк, Ви́тебск, Могилёв, Новогру́док, Ка́менец (Ка́менецкая ба́шня), Ко́ссово, Жи́личи, Кра́сный Бе́рег, Тро́ицкое предме́стье, Спа́со-Евфроси́ниевский монасты́рь, Софи́йский собо́р, Белове́жская пу́ща, Засла́вль, Кре́вский за́мок, Гольша́ны, Бра́слав, Ту́ров, Сви́слочь, При́пять, Березина́, Му́хавец, За́падная Двина́.",
      "- Династии и имена: Радзиви́ллы, Пусло́вские, Сапе́ги, Булга́ки, Козе́лл-Покле́вские, Гедими́н, Бато́рий, Таде́уш Костю́шко, Ян Глау́биц, Евге́ний Шре́тер, Оле́г Ви́кторович Нови́цкий («О. В.» / «О. В. Новицкого» -> полное имя, отчество и фамилия в нужном падеже!).",
      "- Архитектура и сложные слова: неого́тика, неоготи́ческий, баро́кко, ви́ленское баро́кко, классици́зм, ренесса́нс, донжо́н, бестиа́рий, по́ртик, э́ркер, зво́нница, колоко́льня, усы́пальница, анса́мбль, фре́ски, майо́лика, бастио́н, арка́да, контрфо́рс, шпиль, фронто́н, рото́нда, бельведе́р, музе́й, экску́рсия, путеводи́тель, достопримеча́тельность, звоня́т, краси́вее.",
      "- Все цифры, даты, римские века и сокращения («XIV–XVI вв.», «61 м», «г.», «ул.») превращай в полные согласованные слова.",
      "",
      "ПРИМЕРЫ:",
      "Вход: Мирский замок стоит на берегу и еще хранит следы готики XIV века.",
      "Выход: Ми́рский за́мок стои́т на берегу́ и ещё храни́т следы́ го́тики четы́рнадцатого ве́ка.",
      "Вход: Коложская церковь в Гродно и костел в Гервятах построены в разные эпохи.",
      "Выход: Ко́ложская це́рковь в Гро́дно и костёл в Гервя́тах постро́ены в ра́зные эпо́хи.",
      "",
      "Верни ТОЛЬКО готовый озвучиваемый текст — без кавычек, Markdown и комментариев."
    ].join("\n");
  }
  if (WORKER_CYRILLIC_STRESS_LANGS.has(base)) {
    return [
      `SKILL: orthoepy-stress for ${displayLang} (language code "${cleanLang}").`,
      "Prepare the exact input text for natural text-to-speech playback:",
      "1. Insert Unicode combining acute accent U+0301 immediately AFTER the stressed vowel in every multisyllabic word (never after consonants, й, or ё; skip single-vowel monosyllables).",
      "2. Disambiguate homographs by sentence meaning and preserve Belarusian heritage names accurately (Не́свиж, Ко́ложа, Гервя́ты, Радзиви́лл, Пусло́вский, Ка́менец, Ко́ссово, Жи́личи, Оле́г Ви́кторович Нови́цкий).",
      "3. Expand all numerals, dates, ordinals, and abbreviations into full inflected spoken words in the exact same language.",
      "Output ONLY the final prepared spoken text — no quotes, no markdown, no commentary."
    ].join("\n");
  }
  if (base === "pl") {
    return [
      "SKILL: orthoepy-stress (Polish Warsaw standard, TTS prosody preparation).",
      "1. Preserve authentic Polish orthography and diacritics (ą, ć, ę, ł, ń, ó, ś, ź, ż). NEVER add Slavic combining acute marks (U+0301) to Polish words and NEVER translate.",
      "2. Expand all Polish abbreviations, numbers, Roman numerals, dates, and units into full inflected Polish words (nr 2 -> numer dwa, im. -> imienia, O. W. Nowickiego -> Olega Wiktorowicza Nowickiego, tzw. -> tak zwany, m.in. -> między innymi, np. -> na przykład, itd. -> i tak dalej, itp. -> i tym podobne, pkt -> punkt, pl. -> plac, ul. -> ulica, św. -> świętego/świętej, r. -> roku, w. -> wieku, km -> kilometrów, m -> metrów, godz. -> godzin, min -> minut).",
      "3. Keep natural punctuation for breath pauses and proper Polish spelling of Belarusian heritage names (Alicja, Nieśwież, Gierwiaty, Kołoża, Różana, Żylicze, Kamieniec, Kossów, Nowogródek, Mińsk, Białoruś, Radziwiłłowie, Pusłowscy).",
      "Output ONLY the clean Polish spoken text — no quotes, no markdown, no commentary."
    ].join("\n");
  }
  return [
    `You are a speech-prosody specialist preparing text for text-to-speech playback in ${displayLang} (language code "${cleanLang}").`,
    "1. Preserve the exact language and authentic native orthography and diacritics (never translate or convert scripts; keep native accents intact and do NOT add Slavic combining acute marks to Latin characters).",
    "2. Expand remaining numbers, years, Roman numerals, dates, measurements, and abbreviations into natural spoken words in this language. If 'O. V.' / 'О. В.' / 'O. W.' appears for Novitsky/Nowicki, expand it in full (Oleg Viktorovich Novitsky / Oleg Wiktorowicz Nowicki).",
    "3. Keep phrasing crisp, concise, and clear for spoken narration.",
    "Output ONLY the clean spoken text — no quotes, no markdown, no explanations."
  ].join("\n");
}

function validateWorkerStressedText(originalText, candidateText, lang = "ru") {
  const orig = String(originalText || "").trim();
  let cand = String(candidateText || "").trim().replace(/^```(?:\w+)?\s*/i, "").replace(/```\s*$/i, "").trim();
  if (!cand || !orig) return { ok: false, text: orig };
  if ((cand.startsWith('"') && cand.endsWith('"')) || (cand.startsWith("«") && cand.endsWith("»"))) {
    cand = cand.slice(1, -1).trim();
  }
  if (!cand) return { ok: false, text: orig };
  if (/^(?:here is|вот\s+(?:текст|вариант)|вось\s+(?:тэкст|варыянт)|prepared text|stressed text|output:|выхад:|выход:)/i.test(cand)) {
    return { ok: false, text: orig };
  }
  const origClean = orig.replace(/\u0301/g, "");
  const candClean = cand.replace(/\u0301/g, "");
  const origCleanLen = origClean.length;
  const candCleanLen = candClean.length;
  if (origCleanLen > 24 && candCleanLen < origCleanLen * 0.72) return { ok: false, text: orig };
  if (origCleanLen > 24 && candCleanLen < origCleanLen * 0.88 && /[.!?…]$/.test(origClean) && !/[.!?…»"')\]]$/.test(candClean)) {
    return { ok: false, text: orig };
  }
  if (candCleanLen > Math.max(origCleanLen * 2.6, origCleanLen + 200)) return { ok: false, text: orig };
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  const hasOrigCyr = /[а-яёіўєіїґ]/i.test(orig);
  const hasCandCyr = /[а-яёіўєіїґ]/i.test(cand);
  if ((base === "be" || base === "ru") && hasOrigCyr && !hasCandCyr) return { ok: false, text: orig };
  const hasOrigLat = /[a-z]/i.test(orig);
  const hasCandLat = /[a-z]/i.test(cand);
  if (["en", "pl", "de", "fr", "es", "it", "pt", "nl", "cs"].includes(base) && hasOrigLat && !hasCandLat) return { ok: false, text: orig };
  if (base === "be" && !/[єїґ]/i.test(orig) && /[єїґ]/i.test(cand)) return { ok: false, text: orig };

  cand = sanitizeWorkerStressMarks(cand, base);
  cand = applyWorkerBaselineLexicalAccents(cand, base);

  if (base === "be" || base === "ru") {
    const cyrWords = cand.match(/[\p{Script=Cyrillic}\u0301]+/gu) || [];
    const multiVowelWords = cyrWords.filter((w) => {
      const bare = w.replace(/\u0301/g, "");
      return (bare.match(/[аеёиіоуыэюяєї]/gi) || []).length >= 2 && !/ё/i.test(bare);
    });
    if (multiVowelWords.length >= 2) {
      const stressedCount = multiVowelWords.filter((w) => w.includes("\u0301")).length;
      if (stressedCount === 0) return { ok: false, text: orig };
      if (multiVowelWords.length >= 4 && stressedCount < Math.ceil(multiVowelWords.length * 0.45)) {
        return { ok: false, text: orig };
      }
    }
  }
  return {
    ok: true,
    text: cand.replace(/\s+/g, " ").replace(/\s+([,.;:!?])/g, "$1").trim().slice(0, 2200)
  };
}

async function prepareWorkerSpeechWithHydrogen(env, rawText, lang = "ru", langName = "", preStressed = false) {
  const cleanLang = String(lang || "ru").trim().toLowerCase() || "ru";
  const normalized = normalizeWorkerTtsText(rawText, cleanLang);
  if (!normalized) return { text: "", preStressed: false, hydrogenApplied: false, modelUsed: "" };
  if (preStressed) {
    return {
      text: normalized,
      preStressed: true,
      hydrogenApplied: normalized.includes("\u0301"),
      modelUsed: "pre-stressed"
    };
  }
  const baseLangOnly = cleanLang.split("-")[0] || "ru";
  if (baseLangOnly !== "be" && !WORKER_CYRILLIC_STRESS_LANGS.has(baseLangOnly) && !needsWorkerProsodyPrep(normalized, cleanLang)) {
    return {
      text: normalized,
      preStressed: false,
      hydrogenApplied: false,
      modelUsed: "native-rules"
    };
  }
  const memKey = `${cleanLang}|${normalized}`;
  const hit = workerHydrogenStressMemCache.get(memKey);
  if (hit && Date.now() - hit.at < 30 * 60 * 1000 && hit.value?.text) {
    return hit.value;
  }
  const cleanKey = typeof env?.GEMINI_API_KEY === "string" ? env.GEMINI_API_KEY.trim() : "";
  if (cleanKey) {
    const sysPrompt = buildWorkerHydrogenStressPrompt(cleanLang, langName);
    const nowHyd = Date.now();
    for (const model of HYDROGEN_STRESS_MODELS) {
      if (nowHyd < (workerHydrogenModelCooldowns.get(model) || 0)) continue;
      const nextGen = isNextGenGeminiModel(model);
      const thinkingLevel = resolveGeminiThinkingLevel(model);
      let textOut = "";
      let skipGenerateFallback = false;

      // 1) Prefer Interactions API v1beta for next-gen Gemini models (gemini-helium, gemini-3.5-flash-lite, gemini-4-hydrogen)
      if (nextGen) {
        try {
          const interRes = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              "x-goog-api-key": cleanKey
            },
            body: JSON.stringify({
              model,
              input: normalized,
              system_instruction: sysPrompt,
              store: false,
              ...(thinkingLevel ? { generation_config: { thinking_level: thinkingLevel } } : {})
            }),
            signal: AbortSignal.timeout(4000)
          });
          if (interRes.ok) {
            const interData = await interRes.json().catch(() => null);
            textOut = extractGeminiInteractionText(interData);
            if (textOut) workerHydrogenModelCooldowns.delete(model);
          } else if (interRes.status === 401 || interRes.status === 403) {
            break;
          } else if (interRes.status === 404 || interRes.status === 429 || interRes.status === 503 || interRes.status === 504) {
            workerHydrogenModelCooldowns.set(model, Date.now() + 10 * 60 * 1000);
            skipGenerateFallback = true;
          }
        } catch {
          workerHydrogenModelCooldowns.set(model, Date.now() + 5 * 60 * 1000);
          skipGenerateFallback = true;
        }
      }

      // 2) Fallback to generateContent REST only if Interactions did not produce text
      if (!textOut && !skipGenerateFallback) {
        try {
          const res = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json", Accept: "application/json" },
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: sysPrompt }] },
                contents: [{ role: "user", parts: [{ text: normalized }] }],
                generationConfig: {
                  ...(nextGen ? {} : { temperature: 0.1 }),
                  maxOutputTokens: 1600,
                  ...(thinkingLevel ? { thinkingConfig: { thinkingLevel: thinkingLevel.toUpperCase() } } : {})
                }
              }),
              signal: AbortSignal.timeout(4000)
            }
          );
          if (res.ok) {
            const data = await res.json().catch(() => null);
            textOut = (data?.candidates?.[0]?.content?.parts || [])
              .filter((p) => !p?.thought && typeof p?.text === "string")
              .map((p) => p.text)
              .join("")
              .trim();
          } else if (res.status === 401 || res.status === 403) {
            break;
          }
        } catch {}
      }

      if (textOut) {
        const checked = validateWorkerStressedText(normalized, textOut, cleanLang);
        if (checked.ok && checked.text) {
          const val = {
            text: checked.text,
            preStressed: true,
            hydrogenApplied: true,
            modelUsed: model
          };
          if (workerHydrogenStressMemCache.size > 400) workerHydrogenStressMemCache.clear();
          workerHydrogenStressMemCache.set(memKey, { at: Date.now(), value: val });
          return val;
        }
      }
    }
  }
  return { text: normalized, preStressed: false, hydrogenApplied: false, modelUsed: "baseline-rules" };
}

const GROK_TTS_LANG_MAP = {
  ru: "ru",
  en: "en",
  fr: "fr",
  de: "de",
  it: "it",
  es: "es-ES",
  "es-es": "es-ES",
  "es-mx": "es-MX",
  pt: "pt-PT",
  "pt-pt": "pt-PT",
  "pt-br": "pt-BR",
  zh: "zh",
  "zh-cn": "zh",
  "zh-tw": "zh",
  ja: "ja",
  ko: "ko",
  hi: "hi",
  id: "id",
  bn: "bn",
  tr: "tr",
  vi: "vi",
  ar: "ar-SA",
  "ar-sa": "ar-SA",
  "ar-eg": "ar-EG",
  "ar-ae": "ar-AE"
};

function resolveGrokTtsConfig(cleanText, rawLang = "ru") {
  const lower = String(rawLang || "ru").trim().toLowerCase() || "ru";
  const base = lower.split("-")[0];
  if (base === "be") {
    // Keep authentic Belarusian text without Russian letter mangling
    return {
      isNativeGrok: false,
      language: "auto",
      text: cleanText
    };
  }
  const exact = GROK_TTS_LANG_MAP[lower] || GROK_TTS_LANG_MAP[base];
  if (exact) {
    return { isNativeGrok: true, language: exact, text: cleanText };
  }
  return { isNativeGrok: false, language: "auto", text: cleanText };
}

function shapeGrokHumanSpeech(cleanText) {
  const clean = String(cleanText || "")
    .replace(/[<>[\]]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!clean) return "";

  const paused = clean
    .replace(/\s+[—–]\s+/g, ", [pause] ")
    .replace(/:\s+/g, ": [pause] ")
    .replace(/;\s+/g, ", [pause] ");

  const rawSentences = (paused.match(/[^.!?。！？]+[.!?。！？]*\s*/g) || [paused])
    .map((s) => s.trim())
    .filter(Boolean);

  if (!rawSentences.length) return `<soft>${paused.slice(0, 1340)}</soft>`;

  const useBreaths = rawSentences.length >= 3 && clean.length >= 160;
  const parts = [];
  for (let i = 0; i < rawSentences.length; i += 1) {
    parts.push(rawSentences[i]);
    if (i < rawSentences.length - 1) {
      if (useBreaths && (i + 1) % 3 === 0) {
        parts.push("[breath]");
      } else {
        parts.push("[pause]");
      }
    }
  }

  let body = parts.join(" ").replace(/\s+/g, " ").trim();
  if (body.length > 1340) {
    body = body.slice(0, 1340).replace(/\s*\[(?:pause|breath)?$/i, "").trim();
  }
  return `<soft>${body}</soft>`;
}

async function runCloudflareGrokTts(env, text, grokLang = "auto", baseLang = "ru") {
  if (!env?.AI || typeof env.AI.run !== "function") {
    return { audio: null, error: "Workers AI binding unavailable" };
  }
  const speakText = String(text || "").trim().slice(0, 1400);
  if (!speakText) return { audio: null, error: "Empty TTS text" };
  try {
    const result = await Promise.race([
      env.AI.run("xai/grok-tts", {
        text: speakText,
        language: grokLang || "auto",
        voice_id: "ara"
      }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("Cloudflare Grok TTS timeout")), 8500))
    ]);

    let bytes = null;
    let mimeType = "audio/mpeg";
    if (result instanceof Response || (typeof ReadableStream !== "undefined" && result instanceof ReadableStream) || result instanceof ArrayBuffer || ArrayBuffer.isView(result)) {
      const resp = result instanceof Response ? result : new Response(result);
      const ct = (resp.headers?.get?.("content-type") || "").toLowerCase();
      if (ct.startsWith("audio/")) mimeType = ct.split(";")[0];
      bytes = new Uint8Array(await resp.arrayBuffer());
    } else {
      const audioVal = result?.result?.audio ?? result?.audio ?? result?.data;
      if (typeof audioVal === "string" && isSafePublicHttpsUrl(audioVal)) {
        const audioRes = await fetch(audioVal, { redirect: "manual", signal: AbortSignal.timeout(5000) });
        if (!audioRes.ok || (audioRes.status >= 300 && audioRes.status < 400)) {
          return { audio: null, error: `Grok audio URL HTTP ${audioRes.status}` };
        }
        const ct = (audioRes.headers.get("content-type") || "").toLowerCase().split(";")[0].trim();
        if (!ct.startsWith("audio/")) {
          return { audio: null, error: "Grok audio response is not audio" };
        }
        mimeType = ct;
        const declaredLen = Number(audioRes.headers.get("content-length") || 0);
        if (Number.isFinite(declaredLen) && declaredLen > 10 * 1024 * 1024) {
          return { audio: null, error: "Grok audio response too large" };
        }
        const rawBytes = new Uint8Array(await audioRes.arrayBuffer());
        if (rawBytes.byteLength > 10 * 1024 * 1024) {
          return { audio: null, error: "Grok audio response too large" };
        }
        bytes = rawBytes;
      } else if (typeof audioVal === "string" && audioVal.length > 64) {
        const cleanB64 = audioVal.replace(/^data:audio\/[^;]+;base64,/i, "");
        bytes = base64ToUint8Array(cleanB64);
      } else if (audioVal instanceof ArrayBuffer || ArrayBuffer.isView(audioVal)) {
        bytes = audioVal instanceof ArrayBuffer ? new Uint8Array(audioVal) : new Uint8Array(audioVal.buffer, audioVal.byteOffset, audioVal.byteLength);
      }
    }

    if (bytes && bytes.byteLength > 256) {
      return {
        audio: {
          bytes,
          mimeType,
          provider: `Cloudflare Grok TTS · ara (${baseLang})`
        },
        error: ""
      };
    }
    return { audio: null, error: "Grok TTS returned empty audio" };
  } catch (err) {
    return {
      audio: null,
      error: String(err?.message || "Grok TTS error").slice(0, 140)
    };
  }
}

const GEMINI_TTS_MODELS = [
  "gemini-3.8-flash-lite-tts",
  "gemini-2.5-flash-preview-tts"
];

async function runGeminiKoreTts(env, cleanText, cleanLang, langName = "", nowMs = Date.now()) {
  const cleanKey = typeof env?.GEMINI_API_KEY === "string" ? env.GEMINI_API_KEY.trim() : "";
  if (!cleanKey || !cleanText || cleanText.length > 1400) return null;
  if (nowMs < workerGeminiTtsCooldownUntil) return null;
  const baseLang = String(cleanLang || "ru").toLowerCase().split("-")[0] || "ru";
  const bcp47Lang = toWorkerBcp47Lang(cleanLang);
  const ttsStyle = buildWorkerGeminiTtsStyle(cleanLang, langName);
  let lastStatus = 0;

  // 1) Primary unified Kore endpoint via Interactions API (gemini-3.8-flash-lite-tts) with BCP-47 language & speech_metadata
  try {
    const interRes = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "x-goog-api-key": cleanKey
      },
      body: JSON.stringify({
        model: "gemini-3.8-flash-lite-tts",
        input: [
          {
            type: "text",
            text: cleanText,
            annotations: [
              {
                type: "speech_metadata",
                style: ttsStyle
              }
            ]
          }
        ],
        response_format: { type: "audio" },
        generation_config: {
          speech_config: [
            {
              language: bcp47Lang,
              voice: "Kore"
            }
          ]
        },
        store: false
      }),
      signal: AbortSignal.timeout(4800)
    });
    if (interRes.ok) {
      const interData = await interRes.json().catch(() => null);
      const outAudio = interData?.output_audio;
      if (outAudio?.data) {
        const rawBytes = base64ToUint8Array(outAudio.data);
        if (rawBytes.byteLength > 256) {
          workerGeminiTtsCooldownUntil = 0;
          const wrapped = wrapPcmL16ToWav(rawBytes, outAudio.mime_type || "audio/L16;rate=24000");
          return {
            bytes: wrapped.bytes,
            mimeType: wrapped.mimeType,
            provider: `Gemini Human TTS - Kore (${baseLang})`
          };
        }
      }
    } else {
      lastStatus = interRes.status;
    }
  } catch {}

  // 2) Fallback: gemini-2.5-flash-preview-tts via generateContent with Kore voice + style prompt
  const fallbackPrompt = buildWorkerGeminiFallbackTtsPrompt(cleanText, cleanLang, langName);
  for (const model of ["gemini-2.5-flash-preview-tts"]) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text: fallbackPrompt }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } }
              }
            }
          }),
          signal: AbortSignal.timeout(3500)
        }
      );
      if (!res.ok) {
        lastStatus = res.status;
        continue;
      }
      const data = await res.json().catch(() => null);
      const parts = data?.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find((p) => p?.inlineData?.data);
      if (audioPart?.inlineData?.data) {
        const rawBytes = base64ToUint8Array(audioPart.inlineData.data);
        if (rawBytes.byteLength > 256) {
          workerGeminiTtsCooldownUntil = 0;
          const wrapped = wrapPcmL16ToWav(rawBytes, audioPart.inlineData.mimeType || "audio/L16;rate=24000");
          return {
            bytes: wrapped.bytes,
            mimeType: wrapped.mimeType,
            provider: `Gemini Human TTS - Kore (${baseLang})`
          };
        }
      }
    } catch {}
  }
  const coolMs = lastStatus === 401 || lastStatus === 403 || lastStatus === 404
    ? 30 * 60 * 1000
    : lastStatus === 429
      ? 15 * 60 * 1000
      : 10 * 60 * 1000;
  workerGeminiTtsCooldownUntil = nowMs + coolMs;
  return null;
}

async function runOpenAiTts(env, cleanText, voice = "nova") {
  const cleanKey = typeof env?.OPENAI_API_KEY === "string" ? env.OPENAI_API_KEY.trim() : "";
  if (!cleanKey || !cleanText) return null;
  try {
    const res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${cleanKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "tts-1",
        voice: voice || "nova",
        input: cleanText.slice(0, 4000),
        response_format: "mp3"
      }),
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > 256) {
      return {
        bytes,
        mimeType: "audio/mpeg",
        provider: `OpenAI TTS · ${voice}`
      };
    }
  } catch {}
  return null;
}

async function runElevenLabsTts(env, cleanText) {
  const cleanKey = typeof env?.ELEVENLABS_API_KEY === "string" ? env.ELEVENLABS_API_KEY.trim() : "";
  if (!cleanKey || !cleanText) return null;
  const rawVoiceId = String(env?.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM").trim();
  const voiceId = /^[A-Za-z0-9_-]{8,64}$/.test(rawVoiceId) ? rawVoiceId : "21m00Tcm4TlvDq8ikWAM";
  try {
    const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
      method: "POST",
      headers: {
        "xi-api-key": cleanKey,
        "Content-Type": "application/json",
        "Accept": "audio/mpeg"
      },
      body: JSON.stringify({
        text: cleanText.slice(0, 4000),
        model_id: "eleven_multilingual_v2",
        voice_settings: { stability: 0.5, similarity_boost: 0.75 }
      }),
      signal: AbortSignal.timeout(4000)
    });
    if (!res.ok) return null;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.byteLength > 256) {
      return {
        bytes,
        mimeType: "audio/mpeg",
        provider: "ElevenLabs · Multilingual V2"
      };
    }
  } catch {}
  return null;
}

const DEFAULT_FISH_VOICE_ID = "933563129e564b19a115bedd57b7406a";
const FISH_FREE_MODELS = ["s2.1-pro-free", "s3-pro-free"];
const FISH_FEMALE_VOICES_BY_LANG = {
  ru: "d567e990d9ad433892ed15ecfd70ce54", // Молодой Женский Голос (ru, young, narration, educational, calm, soft)
  be: "a2261075c1604e7195de7991dc1d7cee", // Спокойный Женский Голос (be/ru, no uk, narration, educational, calm)
  pl: "da65d85251554e2688e0f13ddf358b85", // Młody Głos Polski (pl, young, narration, educational, calm)
  en: "933563129e564b19a115bedd57b7406a", // Sarah (en, young, narration, soft)
  de: "88b18e0d81474a0ca08e2ea6f9df5ff4", // Christa deutsch (de, young, educational)
  fr: "5567200c7d8341738f0892bbacd3be3c", // Féminine (fr, calm, conversational)
  es: "bfed5c0810a347dbb62e8ccce7f59c48", // Voz Femenina Español (es, young, narration, calm)
  it: "6edde7ee3b284cce80f0c06d8b0014e9", // Giorgia (it, narration, educational)
  pt: "ca0326921a254a7295650b2cf85fe098", // Simple - mulher de 30 anos (pt, narration, educational, calm)
  zh: "faccba1a8ac54016bcfc02761285e67f", // 温柔动听女声 (zh, young, narration, soft, calm)
  ja: "5161d41404314212af1254556477c17d", // 元気な女性 (ja, young, conversational, narration)
  ko: "773c8796d726413bb9273821fdc1a5f9", // 女生001 (ko, conversational, narration)
  tr: "16e48a4339404751af93079974053936", // Canlı Türkçe Kadın (tr, young, narration)
  ar: "c85afa1d621345eeb3261195b640d4c5", // نورة (ar, young, narration, educational, soft)
  uk: "fe8ba2d4555d457ba5fec0e86430c7fe"  // рената (uk/ru, young, soft, narration, calm)
};
const MAX_FISH_KEY_SLOTS = 10;
const fishKeyCooldowns = new Map();

function resolveWorkerFishVoiceForLang(_baseLang = "ru", configuredVoiceId = "") {
  const cleanCfg = sanitizeFishVoiceId(configuredVoiceId, "");
  if (cleanCfg && cleanCfg !== DEFAULT_FISH_VOICE_ID) return cleanCfg;
  return FISH_FEMALE_VOICES_BY_LANG.ru || cleanCfg || DEFAULT_FISH_VOICE_ID;
}

function sanitizeFishVoiceId(raw, fallback = DEFAULT_FISH_VOICE_ID) {
  const s = typeof raw === "string" ? raw.trim() : "";
  return /^[A-Za-z0-9_-]{8,64}$/.test(s) ? s : fallback;
}

function nextFishUtcMidnightMs(fromMs = Date.now()) {
  const d = new Date(fromMs);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 1, 0);
}

function parseFishRetryAfterMs(headerVal, nowMs, fallbackMs) {
  if (!headerVal) return fallbackMs;
  const num = Number(String(headerVal).trim());
  if (Number.isFinite(num) && num > 0) {
    return Math.min(24 * 3600 * 1000, Math.max(10000, Math.round(num * 1000)));
  }
  const parsed = Date.parse(String(headerVal));
  if (Number.isFinite(parsed)) {
    const diff = parsed - nowMs;
    if (diff > 5000) return Math.min(24 * 3600 * 1000, Math.max(10000, diff));
  }
  return fallbackMs;
}

function collectFishAudioConfigs(env = {}) {
  const normalizedEnv = {};
  if (env && typeof env === "object") {
    for (const [k, v] of Object.entries(env)) {
      if (typeof v !== "string") continue;
      const normKey = String(k || "").trim().replace(/[\s-]+/g, "_").toUpperCase();
      if (normKey && !(normKey in normalizedEnv)) normalizedEnv[normKey] = v;
    }
  }
  const pickEnv = (...names) => {
    for (const name of names) {
      const val = env?.[name] ?? normalizedEnv[name];
      if (typeof val === "string" && val.trim()) return val.trim();
    }
    return "";
  };

  const defaultVoiceId = sanitizeFishVoiceId(
    pickEnv("FISH_VOICE_ID", "FISH_VOICE"),
    DEFAULT_FISH_VOICE_ID,
  );
  const configs = [];
  const seenKeys = new Set();
  const addSlot = (rawKey, rawVoice) => {
    if (configs.length >= MAX_FISH_KEY_SLOTS) return;
    const cleanKey = typeof rawKey === "string" ? rawKey.trim() : "";
    if (!cleanKey || seenKeys.has(cleanKey)) return;
    seenKeys.add(cleanKey);
    configs.push({
      slot: configs.length + 1,
      apiKey: cleanKey,
      voiceId: sanitizeFishVoiceId(rawVoice, defaultVoiceId)
    });
  };
  const pickSlotKey = (i) =>
    pickEnv(
      `FISH_API_KEY_${i}`,
      `FISH_API_KEY${i}`,
      `FISH_API_${i}`,
      `FISH_API${i}`,
      `FISH_KEY_${i}`,
      `FISH_KEY${i}`,
      `FISH_AUDIO_KEY_${i}`,
      `FISH_AUDIO_${i}`,
      `FISH_ALI_${i}`,
      `FISH_ALI${i}`
    );
  const pickSlotVoice = (i) =>
    pickEnv(
      `FISH_VOICE_ID_${i}`,
      `FISH_VOICE_ID${i}`,
      `FISH_VOICE_${i}`,
      `FISH_VOICE${i}`
    );

  addSlot(pickSlotKey(1), pickSlotVoice(1));
  addSlot(pickEnv("FISH_API_KEY", "FISH_API", "FISH_KEY", "FISH_AUDIO_KEY", "FISH_AUDIO"), defaultVoiceId);
  for (let i = 2; i <= MAX_FISH_KEY_SLOTS; i += 1) {
    addSlot(pickSlotKey(i), pickSlotVoice(i));
  }
  const rawList = pickEnv("FISH_API_KEYS", "FISH_APIS", "FISH_KEYS");
  if (rawList) {
    for (const item of rawList.split(/[\r\n,;]+/)) {
      addSlot(item, defaultVoiceId);
    }
  }
  return configs;
}

function resolveAvailableFishConfigs(env = {}, nowMs = Date.now()) {
  const all = collectFishAudioConfigs(env);
  for (const [k, until] of fishKeyCooldowns.entries()) {
    if (!Number.isFinite(until) || nowMs >= until) fishKeyCooldowns.delete(k);
  }
  return all.filter((cfg) => nowMs >= (fishKeyCooldowns.get(cfg.apiKey) || 0));
}

function resolveFishErrorCooldownUntil(status, retryAfterHeader, errText = "", nowMs = Date.now()) {
  const lowerErr = String(errText || "").toLowerCase();
  if (status === 402 || /insufficient|credit|balance|payment|wallet|deplet/i.test(lowerErr)) {
    return Math.max(nowMs + 6 * 3600 * 1000, nextFishUtcMidnightMs(nowMs));
  }
  if (status === 401 || status === 403 || /invalid.*key|unauthorized|forbidden/i.test(lowerErr)) {
    return nowMs + 30 * 60 * 1000;
  }
  if (status === 429) {
    if (/daily|day.*limit|monthly|quota.*exceed/i.test(lowerErr)) {
      return nextFishUtcMidnightMs(nowMs);
    }
    return nowMs + parseFishRetryAfterMs(retryAfterHeader, nowMs, 120 * 1000);
  }
  return nowMs + 60 * 1000;
}

async function runFishAudioTts(env, cleanText, baseLang = "ru", nowMs = Date.now()) {
  const fishSource = baseLang === "be"
    ? phonetizeBelarusianForTts(cleanText)
    : baseLang === "pl"
      ? phonetizePolishForFishAudio(cleanText)
      : cleanText;
  const plainText = String(fishSource || "").replace(/\u0301/g, "").replace(/\s+/g, " ").trim().slice(0, 2000);
  if (!plainText) return null;
  const availableConfigs = resolveAvailableFishConfigs(env, nowMs);
  if (!availableConfigs.length) return null;

  for (const cfg of availableConfigs) {
    let rotateToNextKey = false;
    for (const modelName of FISH_FREE_MODELS) {
      try {
        const res = await fetch("https://api.fish.audio/v1/tts", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${cfg.apiKey}`,
            "Content-Type": "application/json",
            "Accept": "audio/mpeg, audio/*",
            "model": modelName
          },
          body: JSON.stringify({
            text: plainText,
            reference_id: resolveWorkerFishVoiceForLang(baseLang, cfg.voiceId),
            format: "mp3"
          }),
          signal: AbortSignal.timeout(modelName === "s2.1-pro-free" ? 4500 : 2800)
        });
        if (!res.ok) {
          const retryHdr = res.headers?.get?.("retry-after") || "";
          const isKeyLevelLimit = res.status === 401 || res.status === 402 || res.status === 403 || res.status === 429;
          let errSnippet = "";
          if (isKeyLevelLimit || res.status >= 500) {
            try { errSnippet = (await res.text()).slice(0, 240); } catch {}
          }
          if (isKeyLevelLimit) {
            fishKeyCooldowns.set(cfg.apiKey, resolveFishErrorCooldownUntil(res.status, retryHdr, errSnippet, nowMs));
            rotateToNextKey = true;
            break;
          }
          continue;
        }
        const ct = (res.headers.get("content-type") || "").toLowerCase().split(";")[0].trim();
        if (ct && !ct.startsWith("audio/") && ct !== "application/octet-stream") continue;
        const declaredLen = Number(res.headers.get("content-length") || 0);
        if (Number.isFinite(declaredLen) && declaredLen > 10 * 1024 * 1024) continue;
        const bytes = new Uint8Array(await res.arrayBuffer());
        if (bytes.byteLength > 256 && bytes.byteLength <= 10 * 1024 * 1024) {
          fishKeyCooldowns.delete(cfg.apiKey);
          return {
            bytes,
            mimeType: ct && ct.startsWith("audio/") ? ct : "audio/mpeg",
            provider: `Fish Audio - ${modelName} (${baseLang})`
          };
        }
      } catch {
        // Network/timeout on this attempt
      }
    }
    if (!rotateToNextKey && !fishKeyCooldowns.has(cfg.apiKey)) {
      fishKeyCooldowns.set(cfg.apiKey, nowMs + 60 * 1000);
    }
  }
  return null;
}

async function synthesizeHumanTts(env, rawText, lang = "ru", langName = "", nowMs = Date.now()) {
  const cleanLang = String(lang || "ru").trim() || "ru";
  const lowerLang = cleanLang.toLowerCase();
  const baseLang = lowerLang.split("-")[0];
  const cleanText = normalizeWorkerTtsText(rawText, cleanLang);
  if (!cleanText) return null;

  let lastFailureReason = "";

  // 1. Unified single young female voice (Gemini Kore) FIRST across ALL languages when healthy
  if (env?.GEMINI_API_KEY && nowMs >= workerGeminiTtsCooldownUntil) {
    const koreAudio = await runGeminiKoreTts(env, cleanText, cleanLang, langName, nowMs);
    if (koreAudio) return koreAudio;
  }

  // 2. Fish Audio failover if Gemini Kore is absent or quota-limited
  const fishConfigs = collectFishAudioConfigs(env);
  if (fishConfigs.length) {
    const fishAudio = await runFishAudioTts(env, cleanText, baseLang, nowMs);
    if (fishAudio) return fishAudio;
  }

  const grokCfg = resolveGrokTtsConfig(cleanText, cleanLang);

  // 3. Cloudflare Workers AI voiceover (xai/grok-tts · voice_id: "ara") failover
  if (grokCfg.isNativeGrok) {
    const grokAttempts = [
      { text: grokCfg.text, language: grokCfg.language || "auto" },
      ...(grokCfg.language && grokCfg.language !== "auto" ? [{ text: grokCfg.text, language: "auto" }] : [])
    ];
    const seenPrimary = new Set();
    for (const att of grokAttempts) {
      const key = `${att.language}|${att.text}`;
      if (seenPrimary.has(key)) continue;
      seenPrimary.add(key);
      const res = await runCloudflareGrokTts(env, att.text, att.language, baseLang);
      if (res?.audio) return res.audio;
      if (res?.error && !lastFailureReason) lastFailureReason = res.error;
    }
  } else {
    const res = await runCloudflareGrokTts(env, grokCfg.text, grokCfg.language || "auto", baseLang);
    if (res?.audio) return res.audio;
    if (res?.error && !lastFailureReason) lastFailureReason = res.error;
  }

  // 4. Optional fallback: configured OpenAI TTS / ElevenLabs
  if (env?.OPENAI_API_KEY) {
    const openaiAudio = await runOpenAiTts(env, cleanText, env?.OPENAI_TTS_VOICE || "nova");
    if (openaiAudio) return openaiAudio;
  }

  if (env?.ELEVENLABS_API_KEY) {
    const elAudio = await runElevenLabsTts(env, cleanText);
    if (elAudio) return elAudio;
  }

  // 4. Fallback: Google Cloud TTS (for Belarusian, adapt stressed Minsk phonetics onto ru — NEVER uk)
  const cloudInput = cleanText;
  const chunks = splitSpeechChunks(cloudInput, 175);
  const tlCandidates = [];
  if (lowerLang === "zh-cn" || lowerLang === "zh") tlCandidates.push("zh-CN");
  else if (lowerLang === "zh-tw") tlCandidates.push("zh-TW");
  else if (lowerLang === "tl") tlCandidates.push("fil", "tl");
  else if (baseLang === "be") tlCandidates.push("ru");
  else tlCandidates.push(cleanLang, baseLang, "en");

  for (const tl of Array.from(new Set(tlCandidates.filter(Boolean)))) {
    try {
      const bufs = await Promise.all(
        chunks.map(async (part) => {
          const spokenPart = baseLang === "be" && tl === "ru" ? phonetizeBelarusianForTts(part) : part;
          const ttsRes = await fetch(
            `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(tl)}&client=gtx&q=${encodeURIComponent(spokenPart)}`,
            { headers: { "User-Agent": "Mozilla/5.0", Accept: "audio/mpeg,audio/*" }, signal: AbortSignal.timeout(3200) }
          );
          if (!ttsRes.ok) throw new Error("TTS HTTP " + ttsRes.status);
          const arr = new Uint8Array(await ttsRes.arrayBuffer());
          if (arr.byteLength <= 128) throw new Error("Empty chunk");
          return arr;
        })
      );
      if (bufs.length) {
        const total = bufs.reduce((s, b) => s + b.byteLength, 0);
        const merged = new Uint8Array(total);
        let off = 0;
        for (const b of bufs) { merged.set(b, off); off += b.byteLength; }
        const providerLabel = baseLang === "be" ? "Google Cloud TTS (be-BY - soft)" : `Google Cloud TTS (${tl})`;
        return { bytes: merged, mimeType: "audio/mpeg", provider: providerLabel, fallbackReason: lastFailureReason };
      }
    } catch {}
  }

  return null;
}

function buildWorkerHfSpaceList(env) {
  const customRaw = String(env?.HF_ZEROGPU_SPACE_URL || env?.HF_ZEROGPU_SPACE || "").trim();
  const customEntries = [];
  if (customRaw) {
    const cleanHost = customRaw.startsWith("http")
      ? customRaw.replace(/\/+$/, "")
      : `https://${customRaw.replace(/[^a-zA-Z0-9_-]+/g, "-")}.hf.space`;
    if (/^https:\/\/[a-z0-9.-]+\.hf\.space$/i.test(cleanHost)) {
      customEntries.push(
        { host: cleanHost, ep: String(env?.HF_ZEROGPU_ENDPOINT || "/infer"), label: "Own ZeroGPU Space", build: (p) => [p, 0, true, "4:3", 4, 4, true] },
        { host: cleanHost, ep: "/generate", label: "Own ZeroGPU Space", build: (p) => [p] }
      );
    }
  }
  return [...customEntries, ...WORKER_HF_SPACES.slice(0, 6)];
}

async function callHfSpacesPoolImage(env, prompt) {
  const tokens = parseWorkerHfTokens(env);
  const startIdx = tokens.length ? Math.floor(Math.random() * tokens.length) : 0;
  const rotated = tokens.map((_, idx) => tokens[(startIdx + idx) % tokens.length]);
  const authVariants = rotated.length
    ? rotated.slice(0, 2).map((t) => ({ Authorization: `Bearer ${t}` }))
    : [{}];
  const deadline = Date.now() + 14000;
  let lastErr = "";

  for (const sp of buildWorkerHfSpaceList(env)) {
    if (Date.now() >= deadline) break;
    for (const authHeaders of authVariants) {
      if (Date.now() >= deadline) break;
      try {
        const postRes = await fetch(`${sp.host}/gradio_api/call${sp.ep}`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json", ...authHeaders },
          body: JSON.stringify({ data: sp.build(prompt.slice(0, 950)) }),
          signal: AbortSignal.timeout(4500)
        });
        if (!postRes.ok) {
          lastErr = `HF ${sp.label} HTTP ${postRes.status}`;
          if (postRes.status === 401 || postRes.status === 403 || postRes.status === 429) continue;
          break;
        }
        const postJson = await postRes.json().catch(() => null);
        const eventId = postJson?.event_id;
        if (!eventId) break;
        const remaining = Math.max(3000, deadline - Date.now());
        const sseRes = await fetch(`${sp.host}/gradio_api/call${sp.ep}/${encodeURIComponent(eventId)}`, {
          headers: { Accept: "text/event-stream", ...authHeaders },
          signal: AbortSignal.timeout(Math.min(10000, remaining))
        });
        if (!sseRes.ok) {
          lastErr = `HF ${sp.label} SSE HTTP ${sseRes.status}`;
          continue;
        }
        const events = parseGradioEvents(await sseRes.text());
        if (events.some((ev) => ev.event === "error")) {
          lastErr = `HF ${sp.label} quota/queue`;
          continue;
        }
        const completeEv = [...events].reverse().find((ev) => ev.event === "complete");
        const first = Array.isArray(completeEv?.data) ? completeEv.data[0] : completeEv?.data;
        const imgObj = first && typeof first === "object" ? (Array.isArray(first) ? first[0] : first) : null;
        const fileObj = imgObj?.image && typeof imgObj.image === "object" ? imgObj.image : imgObj;
        const outUrl = fileObj?.url || (fileObj?.path ? `${sp.host}/gradio_api/file=${String(fileObj.path).replace(/^\/+/, "")}` : "");
        if (outUrl) {
          const fetched = await fetchImageUrlAsResult(outUrl, `Hugging Face · ${sp.label}`);
          if (fetched) return fetched;
        }
      } catch (err) {
        lastErr = err instanceof Error ? err.message : "HF Spaces timeout";
      }
    }
  }
  return lastErr ? { error: lastErr } : null;
}

async function callZhipuCogViewImage(apiKey, prompt) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  try {
    const res = await fetch("https://open.bigmodel.cn/api/paas/v4/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({
        model: "cogview-3-flash",
        prompt: prompt.slice(0, 1000),
        size: "1152x864"
      }),
      signal: AbortSignal.timeout(20000)
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { error: data?.error?.message || `Zhipu HTTP ${res.status}` };
    const outUrl = data?.data?.[0]?.url;
    if (typeof outUrl === "string") {
      const fetched = await fetchImageUrlAsResult(outUrl, "Zhipu AI · CogView-3-Flash");
      if (fetched) return fetched;
    }
    return { error: "Zhipu empty output" };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Zhipu error" };
  }
}

function isSafePublicHttpsUrl(rawUrl) {
  if (typeof rawUrl !== "string") return false;
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 1000) return false;
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) return false;
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host === "127.0.0.1" ||
    host === "::1" ||
    host === "0.0.0.0" ||
    host.startsWith("10.") ||
    host.startsWith("192.168.") ||
    host.startsWith("169.254.") ||
    /^172\.(?:1[6-9]|2\d|3[01])\./.test(host) ||
    /^\[?(?:fc|fd|fe80:)/i.test(host)
  ) {
    return false;
  }
  return true;
}

async function callG4fProxyImage(apiUrl, apiKey, prompt) {
  const cleanBase = typeof apiUrl === "string" ? apiUrl.trim().replace(/\/+$/, "") : "";
  if (!cleanBase || !isSafePublicHttpsUrl(cleanBase)) return null;
  let lastErr = "";
  for (const model of ["dall-e-3", "flux"]) {
    try {
      const headers = { "Content-Type": "application/json", Accept: "application/json" };
      if (apiKey) headers.Authorization = `Bearer ${String(apiKey).trim()}`;
      const res = await fetch(`${cleanBase}/v1/images/generations`, {
        method: "POST",
        headers,
        body: JSON.stringify({ model, prompt: prompt.slice(0, 1000), n: 1, size: "1024x768", response_format: "b64_json" }),
        signal: AbortSignal.timeout(22000)
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) {
        lastErr = data?.error?.message || `G4F HTTP ${res.status}`;
        continue;
      }
      const item = data?.data?.[0];
      if (typeof item?.b64_json === "string" && item.b64_json.length > 64) {
        return {
          base64: item.b64_json.replace(/^data:image\/[^;]+;base64,/i, ""),
          mimeType: "image/png",
          modelUsed: `G4F · ${model}`
        };
      }
      if (typeof item?.url === "string") {
        const fetched = await fetchImageUrlAsResult(item.url, `G4F · ${model}`);
        if (fetched) return fetched;
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "G4F error";
    }
  }
  return lastErr ? { error: lastErr } : null;
}

async function callModelScopeImage(apiKey, prompt) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  const models = [
    ["Qwen/Qwen-Image-2512", "ModelScope · Qwen-Image-2512"],
    ["Qwen/Qwen-Image", "ModelScope · Qwen-Image"],
    ["Tongyi-MAI/Z-Image-Turbo", "ModelScope · Z-Image-Turbo"]
  ];
  let lastErr = "";
  for (const [modelId, label] of models) {
    try {
      const submitRes = await fetch("https://api-inference.modelscope.cn/v1/images/generations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cleanKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-ModelScope-Async-Mode": "true"
        },
        body: JSON.stringify({
          model: modelId,
          prompt: prompt.slice(0, 1000)
        }),
        signal: AbortSignal.timeout(12000)
      });
      if (!submitRes.ok) {
        lastErr = `ModelScope HTTP ${submitRes.status}`;
        if (submitRes.status === 401 || submitRes.status === 403) break;
        continue;
      }
      const submitted = await submitRes.json().catch(() => null);
      const syncUrl = submitted?.images?.[0]?.url || submitted?.data?.[0]?.url;
      if (typeof syncUrl === "string") {
        const fetched = await fetchImageUrlAsResult(syncUrl, label);
        if (fetched) return fetched;
      }
      const taskId = submitted?.task_id;
      if (!taskId) {
        lastErr = "ModelScope empty task_id";
        continue;
      }
      for (let i = 0; i < 12; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const pollRes = await fetch(`https://api-inference.modelscope.cn/v1/tasks/${encodeURIComponent(taskId)}`, {
          headers: {
            Authorization: `Bearer ${cleanKey}`,
            Accept: "application/json",
            "X-ModelScope-Task-Type": "image_generation"
          },
          signal: AbortSignal.timeout(8000)
        });
        if (!pollRes.ok) continue;
        const pollData = await pollRes.json().catch(() => null);
        const st = String(pollData?.task_status || "").toUpperCase();
        if (st === "SUCCEED") {
          const outUrl = pollData?.output_images?.[0] || pollData?.outputs?.output_images?.[0];
          if (typeof outUrl === "string") {
            const fetched = await fetchImageUrlAsResult(outUrl, label);
            if (fetched) return fetched;
          }
          break;
        }
        if (st === "FAILED" || st === "CANCELED" || st === "UNKNOWN") {
          lastErr = `ModelScope (${modelId.split("/").pop()}) ${st}`;
          break;
        }
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "ModelScope error";
    }
  }
  return lastErr ? { error: lastErr } : null;
}

async function callSiliconFlowImage(apiKey, prompt) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  let lastErr = "";
  for (const host of ["https://api.siliconflow.com", "https://api.siliconflow.cn"]) {
    try {
      const res = await fetch(`${host}/v1/images/generations`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cleanKey}`,
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          model: "Kwai-Kolors/Kolors",
          prompt: prompt.slice(0, 1000),
          image_size: "1024x768",
          batch_size: 1,
          num_inference_steps: 20
        }),
        signal: AbortSignal.timeout(22000)
      });
      if (!res.ok) {
        lastErr = `SiliconFlow HTTP ${res.status}`;
        if (res.status === 401) continue;
        if (res.status === 403 || res.status === 429) break;
        continue;
      }
      const data = await res.json().catch(() => null);
      const outUrl = data?.images?.[0]?.url || data?.data?.[0]?.url;
      if (typeof outUrl === "string") {
        const fetched = await fetchImageUrlAsResult(outUrl, "SiliconFlow · Kolors");
        if (fetched) return fetched;
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "SiliconFlow error";
    }
  }
  return lastErr ? { error: lastErr } : null;
}

async function callTogetherImage(apiKey, prompt) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  let lastErr = "";
  for (const model of ["black-forest-labs/FLUX.1-schnell-Free", "black-forest-labs/FLUX.1-schnell"]) {
    try {
      const res = await fetch("https://api.together.xyz/v1/images/generations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cleanKey}`,
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          model,
          prompt: prompt.slice(0, 1000),
          width: 1024,
          height: 768,
          steps: 4,
          n: 1,
          response_format: "b64_json"
        }),
        signal: AbortSignal.timeout(22000)
      });
      if (!res.ok) {
        lastErr = `Together HTTP ${res.status}`;
        if (res.status === 401 || res.status === 403) break;
        continue;
      }
      const data = await res.json().catch(() => null);
      const item = data?.data?.[0];
      if (typeof item?.b64_json === "string" && item.b64_json.length > 64) {
        return {
          base64: item.b64_json,
          mimeType: "image/jpeg",
          modelUsed: `Together · ${model.split("/").pop()}`
        };
      }
      if (typeof item?.url === "string") {
        const fetched = await fetchImageUrlAsResult(item.url, `Together · ${model.split("/").pop()}`);
        if (fetched) return fetched;
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "Together error";
    }
  }
  return lastErr ? { error: lastErr } : null;
}

async function callDeApiImage(apiKey, prompt) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  let lastErr = "";
  for (const model of ["ZImageTurbo_INT8", "Flux1schnell"]) {
    try {
      const submitRes = await fetch("https://api.deapi.ai/api/v2/images/generations", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cleanKey}`,
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({
          model,
          prompt: prompt.slice(0, 1000),
          width: 1024,
          height: 768,
          steps: 4,
          seed: -1
        }),
        signal: AbortSignal.timeout(12000)
      });
      if (!submitRes.ok) {
        lastErr = `deAPI HTTP ${submitRes.status}`;
        if (submitRes.status === 401 || submitRes.status === 403) break;
        continue;
      }
      const queued = await submitRes.json().catch(() => null);
      const reqId = queued?.data?.request_id || queued?.request_id;
      if (!reqId) continue;

      for (let i = 0; i < 8; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const stRes = await fetch(`https://api.deapi.ai/api/v2/jobs/${encodeURIComponent(reqId)}`, {
          headers: { Authorization: `Bearer ${cleanKey}`, Accept: "application/json" },
          signal: AbortSignal.timeout(8000)
        });
        if (!stRes.ok) continue;
        const stData = await stRes.json().catch(() => null);
        const payload = stData?.data || stData;
        const st = String(payload?.status || "").toLowerCase();
        if (st === "failed" || st === "error") break;
        const outUrl = payload?.result_url || payload?.url;
        if ((st === "done" || st === "completed") && outUrl) {
          const fetched = await fetchImageUrlAsResult(outUrl, `deAPI · ${model}`);
          if (fetched) return fetched;
          break;
        }
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "deAPI error";
    }
  }
  return lastErr ? { error: lastErr } : null;
}

async function callFalImage(apiKey, prompt) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  let lastErr = "";
  for (const [slug, label, steps] of [
    ["fal-ai/flux/schnell", "fal.ai · FLUX.1 Schnell", 4],
    ["fal-ai/fast-sdxl", "fal.ai · Fast SDXL", 8]
  ]) {
    try {
      const res = await fetch(`https://fal.run/${slug}`, {
        method: "POST",
        headers: {
          Authorization: `Key ${cleanKey}`,
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({ prompt: prompt.slice(0, 1000), image_size: "landscape_4_3", num_inference_steps: steps }),
        signal: AbortSignal.timeout(22000)
      });
      if (!res.ok) {
        lastErr = `fal.ai HTTP ${res.status}`;
        if (res.status === 401 || res.status === 403) break;
        continue;
      }
      const data = await res.json().catch(() => null);
      const url = data?.images?.[0]?.url || data?.image?.url;
      if (url) {
        const fetched = await fetchImageUrlAsResult(url, label);
        if (fetched) return fetched;
      }
    } catch (err) {
      lastErr = err instanceof Error ? err.message : "fal.ai error";
    }
  }
  return lastErr ? { error: lastErr } : null;
}

async function callReplicateImage(apiKey, prompt) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  try {
    const res = await fetch("https://api.replicate.com/v1/models/black-forest-labs/flux-schnell/predictions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        "Content-Type": "application/json",
        Prefer: "wait=25"
      },
      body: JSON.stringify({ input: { prompt: prompt.slice(0, 1000), aspect_ratio: "4:3", output_format: "jpg" } }),
      signal: AbortSignal.timeout(26000)
    });
    if (!res.ok) return { error: `Replicate HTTP ${res.status}` };
    const data = await res.json().catch(() => null);
    const out = Array.isArray(data?.output) ? data.output[0] : data?.output;
    if (typeof out === "string") {
      const fetched = await fetchImageUrlAsResult(out, "Replicate · FLUX Schnell");
      if (fetched) return fetched;
    }
    return { error: "Replicate empty output" };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Replicate error" };
  }
}

async function callDeepInfraImage(apiKey, prompt) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  try {
    const res = await fetch("https://api.deepinfra.com/v1/inference/black-forest-labs/FLUX-1-schnell", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({ prompt: prompt.slice(0, 1000), width: 1024, height: 768, num_inference_steps: 4 }),
      signal: AbortSignal.timeout(22000)
    });
    if (!res.ok) return { error: `DeepInfra HTTP ${res.status}` };
    const data = await res.json().catch(() => null);
    const imgStr = data?.images?.[0] || data?.data?.[0]?.b64_json;
    if (typeof imgStr === "string" && imgStr.length > 64) {
      return {
        base64: imgStr.replace(/^data:image\/[^;]+;base64,/i, ""),
        mimeType: "image/png",
        modelUsed: "DeepInfra · FLUX.1 Schnell"
      };
    }
    return { error: "DeepInfra empty image" };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "DeepInfra error" };
  }
}

async function callNvidiaNimImage(apiKey, prompt) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  try {
    const res = await fetch("https://ai.api.nvidia.com/v1/genai/black-forest-labs/flux.1-schnell", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cleanKey}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify({ prompt: prompt.slice(0, 1000), width: 1024, height: 768, steps: 4, cfg_scale: 0, seed: 0 }),
      signal: AbortSignal.timeout(22000)
    });
    if (!res.ok) return { error: `NVIDIA NIM HTTP ${res.status}` };
    const data = await res.json().catch(() => null);
    const b64 = data?.artifacts?.[0]?.base64 || data?.image;
    if (typeof b64 === "string" && b64.length > 64) {
      return {
        base64: b64.replace(/^data:image\/[^;]+;base64,/i, ""),
        mimeType: "image/jpeg",
        modelUsed: "NVIDIA NIM · FLUX.1 Schnell"
      };
    }
    return { error: "NVIDIA NIM empty output" };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "NVIDIA NIM error" };
  }
}

const DEFAULT_ALLOWED_ORIGINS = "https://alexandrpolish666-netizen.github.io,http://localhost:3000,http://127.0.0.1:8765,https://web.telegram.org";
const workerReviewsMemCache = new Map();

async function readWorkerPlaceReviews(env, placeId) {
  const cleanId = String(placeId || "").replace(/[^a-z0-9_-]/gi, "").slice(0, 64);
  if (!cleanId) return [];
  const r2 = getR2Bucket(env);
  if (r2 && typeof r2.get === "function") {
    try {
      const obj = await r2.get(`reviews/${cleanId}.json`);
      if (obj) {
        const parsed = await obj.json().catch(() => null);
        if (Array.isArray(parsed)) {
          workerReviewsMemCache.set(cleanId, parsed);
          return parsed;
        }
      }
    } catch {}
  }
  return workerReviewsMemCache.get(cleanId) || [];
}

async function writeWorkerPlaceReview(env, ctx, placeId, review) {
  const cleanId = String(placeId || "").replace(/[^a-z0-9_-]/gi, "").slice(0, 64);
  if (!cleanId || !review) return [];
  const existing = await readWorkerPlaceReviews(env, cleanId);
  const next = [review, ...existing.filter((r) => !(r.name === review.name && r.text === review.text))].slice(0, 50);
  workerReviewsMemCache.set(cleanId, next);
  const r2 = getR2Bucket(env);
  if (r2 && typeof r2.put === "function") {
    const putPromise = r2.put(`reviews/${cleanId}.json`, JSON.stringify(next), {
      httpMetadata: { contentType: "application/json; charset=utf-8" }
    }).catch(() => {});
    if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(putPromise);
    else await putPromise;
  }
  return next;
}

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    const selfOrigin = (() => { try { return new URL(request.url).origin; } catch { return ""; } })();
    const isRelayHop = request.headers.get("X-Alice-Relay-Hop") === "1";
    const matchedOrigin = resolveAllowedOrigin(origin, env.ALLOWED_ORIGINS || DEFAULT_ALLOWED_ORIGINS);
    const isAllowed = !origin || Boolean(matchedOrigin);
    const allowedOrigin = matchedOrigin;
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return allowedOrigin
        ? new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": allowedOrigin, "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" } })
        : jsonResponse({ error: "Этот сайт не разрешён для Worker." }, 403);
    }
    if (!isAllowed) return jsonResponse({ error: "Этот сайт не разрешён для Worker." }, 403);
    if (request.method === "GET" && (url.pathname === "/maps-config" || url.pathname === "/api/maps-config")) {
      return jsonResponse({
        googleMapsApiKey: String(env?.GOOGLE_MAPS_API_KEY || "").trim(),
        mapId: String(env?.GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID").trim() || "DEMO_MAP_ID"
      }, 200, allowedOrigin);
    }
    if (request.method !== "POST") return jsonResponse({ error: "Метод не поддерживается." }, 405, allowedOrigin);

    let body;
    try {
      body = sanitizeJsonValue(await request.json());
    } catch {
      return jsonResponse({ error: "Некорректный JSON." }, 400, allowedOrigin);
    }

    const reqMode = typeof body?.mode === "string" ? body.mode.trim() : "";
    if (reqMode && !ALLOWED_WORKER_MODES.has(reqMode)) {
      return jsonResponse({ error: "Неподдерживаемый режим запроса." }, 400, allowedOrigin);
    }

    const isTtsRoute = url.pathname === "/tts" || url.pathname === "/api/tts" || reqMode === "tts";

    if (reqMode === "maps-config") {
      return jsonResponse({
        googleMapsApiKey: String(env?.GOOGLE_MAPS_API_KEY || "").trim(),
        mapId: String(env?.GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID").trim() || "DEMO_MAP_ID"
      }, 200, allowedOrigin);
    }

    if (reqMode === "hydrogen-stress") {
      const rawText = typeof body?.text === "string" ? body.text.trim() : "";
      if (!rawText || rawText.length > 4000) {
        return jsonResponse({ error: "Текст для расстановки ударений должен быть от 1 до 4000 символов." }, 400, allowedOrigin);
      }
      const reqLang = typeof body?.lang === "string" ? body.lang.trim().toLowerCase() : "ru";
      const reqLangName = typeof body?.langName === "string" ? body.langName.trim() : "";
      const prepared = await prepareWorkerSpeechWithHydrogen(env, rawText, reqLang, reqLangName, false);
      return jsonResponse({
        ok: true,
        text: prepared.text,
        preStressed: prepared.preStressed,
        hydrogenApplied: prepared.hydrogenApplied,
        modelUsed: prepared.modelUsed
      }, 200, allowedOrigin);
    }

    if (reqMode === "reviews-list") {
      const placeId = String(body?.placeId || "").trim().slice(0, 64);
      if (!VALID_SYNC_PLACE_IDS.has(placeId)) {
        return jsonResponse({ error: "Укажите корректный идентификатор места." }, 400, allowedOrigin);
      }
      const reviews = await readWorkerPlaceReviews(env, placeId);
      return jsonResponse({ ok: true, reviews }, 200, allowedOrigin);
    }

    if (reqMode === "reviews-add") {
      const placeId = String(body?.placeId || "").trim().slice(0, 64);
      const text = cleanPlainTextField(body?.text, 600);
      const name = cleanPlainTextField(body?.name || "Путешественник", 24) || "Путешественник";
      const rating = Math.max(1, Math.min(5, Math.round(Number(body?.rating) || 5)));
      if (!VALID_SYNC_PLACE_IDS.has(placeId) || !text) {
        return jsonResponse({ error: "Укажите корректное место и текст отзыва." }, 400, allowedOrigin);
      }
      const review = { placeId, name, rating, text, date: new Date().toISOString() };
      const reviews = await writeWorkerPlaceReview(env, ctx, placeId, review);
      return jsonResponse({ ok: true, reviews }, 200, allowedOrigin);
    }

    if (isTtsRoute) {
      const rawText = typeof body?.text === "string" ? body.text.trim() : "";
      if (!rawText || rawText.length > 4000) {
        return jsonResponse({ error: "Текст озвучки должен быть от 1 до 4000 символов." }, 400, allowedOrigin);
      }
      const rawLang = body?.lang === undefined || body?.lang === "" ? "ru" : String(body.lang).trim().toLowerCase();
      if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})?$/i.test(rawLang)) {
        return jsonResponse({ error: "Некорректный код языка." }, 400, allowedOrigin);
      }
      const lang = rawLang.split("-")[0] === "uk" ? "ru" : rawLang;
      const langName = typeof body?.langName === "string" ? cleanPlainTextField(body.langName, 64) : "";
      const nowTts = Date.now();
      const hasGeminiKey = typeof env?.GEMINI_API_KEY === "string" && env.GEMINI_API_KEY.trim().length > 0;
      const koreActive = hasGeminiKey && nowTts >= workerGeminiTtsCooldownUntil;
      const fishConfigs = collectFishAudioConfigs(env);
      const hasFishAudio = fishConfigs.length > 0;
      const voiceName = koreActive
        ? "Kore"
        : hasFishAudio
          ? "fish-s2.1-pro-free"
          : (lang.startsWith("be") ? "Kore" : "ara");

      // Fast path: skip slow Gemini Hydrogen wait when Fish Audio is serving (it strips U+0301 marks anyway)
      const skipHydrogenForFastFish = !koreActive && hasFishAudio;
      let prepared;
      if (skipHydrogenForFastFish) {
        prepared = { text: normalizeWorkerTtsText(rawText, lang), preStressed: true, hydrogenApplied: false, modelUsed: "baseline-rules" };
      } else {
        try {
          prepared = await prepareWorkerSpeechWithHydrogen(env, rawText, lang, langName, Boolean(body?.preStressed));
        } catch {
          const safeText = normalizeWorkerTtsText(rawText, lang);
          prepared = { text: safeText, preStressed: false, hydrogenApplied: false, modelUsed: "baseline-rules" };
        }
      }
      const preparedText = prepared.text;
      if (!preparedText) {
        return jsonResponse({ error: "Текст озвучки пустой после нормализации." }, 400, allowedOrigin);
      }
      const hydrogenHdr = prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "baseline-rules";

      // Deterministic SHA-256 cache key (ignores U+0301 for Fish Audio so warm cache hits return in ~74ms)
      const baseLangKey = lang.split("-")[0] || "ru";
      const activeFishId = hasFishAudio ? resolveWorkerFishVoiceForLang(baseLangKey, fishConfigs[0].voiceId) : "";
      const cacheKey = await sha256Hex(
        koreActive
          ? `tts:v23-kore:${lang}:Kore:${prepared.preStressed ? "1" : "0"}:${preparedText}`
          : hasFishAudio
            ? `tts:v23-fish-native:${lang}:${activeFishId}:${preparedText.replace(/\u0301/g, "")}`
            : `tts:v23-cloudflare-tts:${lang}:${voiceName}:${prepared.preStressed ? "1" : "0"}:${preparedText}`
      );

      // 1. Check Edge Cache (caches.default)
      const edgeHit = await readTtsEdgeCache(cacheKey);
      if (edgeHit?.bytes?.byteLength) {
        const hitVoice = edgeHit.voice || voiceName;
        const hitProvider = edgeHit.provider || `Cloudflare Edge Cache - ${hitVoice} (${lang})`;
        return new Response(edgeHit.bytes, {
          status: 200,
          headers: {
            "Content-Type": edgeHit.mimeType || "audio/mpeg",
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
            "X-TTS-Cache": "HIT-EDGE",
            "X-TTS-Voice": hitVoice,
            "X-TTS-Provider": hitProvider,
            "X-TTS-Hydrogen": hydrogenHdr,
            ...(allowedOrigin ? { "Access-Control-Allow-Origin": allowedOrigin } : {}),
            "Access-Control-Expose-Headers": "X-TTS-Cache, X-TTS-Voice, X-TTS-Provider, X-TTS-Hydrogen, X-TTS-Fallback-Reason",
            Vary: "Origin"
          }
        });
      }

      // 2. Check Cloudflare R2 Cache
      const r2Hit = await readTtsR2Cache(env, cacheKey);
      if (r2Hit?.bytes?.byteLength) {
        const hitVoice = r2Hit.voice || voiceName;
        const hitProvider = r2Hit.provider || `Cloudflare R2 Cache - ${hitVoice} (${lang})`;
        if (ctx && typeof ctx.waitUntil === "function") {
          ctx.waitUntil(writeTtsEdgeCache(cacheKey, r2Hit.bytes, r2Hit.mimeType || "audio/mpeg", hitVoice, hitProvider));
        }
        return new Response(r2Hit.bytes, {
          status: 200,
          headers: {
            "Content-Type": r2Hit.mimeType || "audio/mpeg",
            "Cache-Control": "public, max-age=31536000, immutable",
            "X-Content-Type-Options": "nosniff",
            "X-TTS-Cache": "HIT-R2",
            "X-TTS-Voice": hitVoice,
            "X-TTS-Provider": hitProvider,
            "X-TTS-Hydrogen": hydrogenHdr,
            ...(allowedOrigin ? { "Access-Control-Allow-Origin": allowedOrigin } : {}),
            "Access-Control-Expose-Headers": "X-TTS-Cache, X-TTS-Voice, X-TTS-Provider, X-TTS-Hydrogen, X-TTS-Fallback-Reason",
            Vary: "Origin"
          }
        });
      }

      // 3. Generate audio via Gemini Kore / Fish Audio / Cloudflare Grok / fallbacks
      try {
        const synthesized = await synthesizeHumanTts(env, preparedText, lang, langName, nowTts);
        if (!synthesized?.bytes?.byteLength) {
          return jsonResponse({ error: "Сервис озвучки временно недоступен." }, 502, allowedOrigin);
        }
        const mimeType = synthesized.mimeType || "audio/mpeg";
        const providerStr = String(synthesized.provider || "Cloudflare Worker TTS").replace(/·/g, "-");
        const isFishAudio = /fish\s*audio/i.test(providerStr);
        const isCloudflareGrok = /cloudflare.*grok/i.test(providerStr);
        const isKore = /gemini.*kore/i.test(providerStr);
        const isCacheable = isFishAudio || isCloudflareGrok || isKore;
        const resolvedVoice = isFishAudio ? (/s3-pro-free/i.test(providerStr) ? "fish-s3-pro-free" : "fish-s2.1-pro-free") : isCloudflareGrok ? "ara" : isKore ? "Kore" : /google cloud tts/i.test(providerStr) ? "google-cloud-tts" : "fallback";

        // 4. Save verified Fish Audio / Cloudflare Grok / Gemini Kore audio to R2 and Edge Cache with real voice metadata
        if (isCacheable) {
          const saveKey = (isFishAudio && koreActive)
            ? await sha256Hex(`tts:v23-fish-native:${lang}:${activeFishId}:${preparedText.replace(/\u0301/g, "")}`)
            : cacheKey;
          await writeTtsCache(env, ctx, saveKey, synthesized.bytes, mimeType, resolvedVoice, providerStr);
          if (saveKey !== cacheKey) {
            await writeTtsCache(env, ctx, cacheKey, synthesized.bytes, mimeType, resolvedVoice, providerStr);
          }
        }

        return new Response(synthesized.bytes, {
          status: 200,
          headers: {
            "Content-Type": mimeType,
            "Cache-Control": isCacheable ? "public, max-age=31536000, immutable" : "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-TTS-Cache": "MISS",
            "X-TTS-Voice": resolvedVoice,
            "X-TTS-Hydrogen": hydrogenHdr,
            "X-TTS-Provider": providerStr,
            ...(synthesized.fallbackReason ? { "X-TTS-Fallback-Reason": synthesized.fallbackReason.replace(/[^\x20-\x7e]/g, " ") } : {}),
            ...(allowedOrigin ? { "Access-Control-Allow-Origin": allowedOrigin } : {}),
            "Access-Control-Expose-Headers": "X-TTS-Cache, X-TTS-Voice, X-TTS-Provider, X-TTS-Hydrogen, X-TTS-Fallback-Reason",
            Vary: "Origin"
          }
        });
      } catch {
        return jsonResponse({ error: "Сервис озвучки временно недоступен." }, 502, allowedOrigin);
      }
    }

    if (body?.mode === "health") {
      const nowHealth = Date.now();
      return jsonResponse({
        ok: true,
        hasAi: Boolean(env?.AI && typeof env.AI.run === "function"),
        selfAiAvailable: isSelfAiHealthy(nowHealth),
        relayCount: collectRelayWorkerPool(env, selfOrigin).length,
        hasGemini: Boolean(env?.GEMINI_API_KEY),
        hasFishTts: collectFishAudioConfigs(env).length > 0,
        fishKeyCount: collectFishAudioConfigs(env).length,
        hasGoogleMapsKey: Boolean(env?.GOOGLE_MAPS_API_KEY),
        supportsVerifyVisit: Boolean(env?.GEMINI_API_KEY || (env?.AI && typeof env.AI.run === "function")),
        supportsCloudSync: Boolean(getR2Bucket(env) || (typeof caches !== "undefined" && caches.default))
      }, 200, allowedOrigin);
    }

    if (body?.mode === "verify-visit") {
      const verdict = await verifyVisitWithAi(body, env);
      return verdict?.error
        ? jsonResponse({ error: verdict.error }, verdict.status || 400, allowedOrigin)
        : jsonResponse(verdict.data, verdict.status || 200, allowedOrigin);
    }

    if (body?.mode === "verify-detail") {
      const verdict = await verifyDetailWithAi(body, env);
      return verdict?.error
        ? jsonResponse({ error: verdict.error }, verdict.status || 400, allowedOrigin)
        : jsonResponse(verdict.data, verdict.status || 200, allowedOrigin);
    }

    if (body?.mode === "stt") {
      const sttRes = await transcribeSpeechWithAi(body, env);
      return sttRes?.error
        ? jsonResponse({ error: sttRes.error }, sttRes.status || 400, allowedOrigin)
        : jsonResponse(sttRes.data, sttRes.status || 200, allowedOrigin);
    }

    if (body?.mode === "bot-info") {
      const botUsername = String(env?.TELEGRAM_BOT_USERNAME || "").replace(/^@/, "").trim();
      return jsonResponse({ ok: true, botUsername }, 200, allowedOrigin);
    }

    if (body?.mode === "telegram-login-verify") {
      const auth = body?.user && typeof body.user === "object" ? body.user : null;
      const uid = auth && /^\d{4,20}$/.test(String(auth.id || "")) ? String(auth.id) : "";
      const authDate = Number(auth?.auth_date || 0);
      const nowSec = Math.floor(Date.now() / 1000);
      if (!uid || !Number.isFinite(authDate) || Math.abs(nowSec - authDate) > 86400) {
        return jsonResponse({ error: "Некорректные или устаревшие данные входа Telegram." }, 400, allowedOrigin);
      }
      const userOut = {
        id: uid,
        first_name: String(auth.first_name || "").trim().slice(0, 64),
        username: String(auth.username || "").trim().slice(0, 64),
      };
      const botToken = String(env?.TELEGRAM_BOT_TOKEN || "").trim();
      if (!botToken) {
        return jsonResponse({
          ok: true,
          verified: false,
          reason: "missing_bot_token",
          user: userOut,
        }, 200, allowedOrigin);
      }
      const receivedHash = String(auth.hash || "").toLowerCase();
      if (!/^[0-9a-f]{64}$/.test(receivedHash)) {
        return jsonResponse({ error: "Отсутствует подпись Telegram." }, 403, allowedOrigin);
      }
      const checkLines = Object.keys(auth)
        .filter((k) => k !== "hash" && auth[k] !== undefined && auth[k] !== null && auth[k] !== "")
        .sort()
        .map((k) => `${k}=${auth[k]}`)
        .join("\n");
      const enc = new TextEncoder();
      const secretRaw = await crypto.subtle.digest("SHA-256", enc.encode(botToken));
      const hmacKey = await crypto.subtle.importKey(
        "raw",
        secretRaw,
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      );
      const sigBuf = new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, enc.encode(checkLines)));
      const expectedHash = Array.from(sigBuf, (b) => b.toString(16).padStart(2, "0")).join("");
      let diff = 0;
      for (let i = 0; i < 64; i++) {
        diff |= expectedHash.charCodeAt(i) ^ receivedHash.charCodeAt(i);
      }
      if (diff !== 0) {
        return jsonResponse({ error: "Подпись Telegram не прошла проверку." }, 403, allowedOrigin);
      }
      const syncKeyName = `tg_${uid}`;
      const keyHash = await sha256Hex(`sync:${syncKeyName}`);
      const syncToken = await signSyncToken(env, syncKeyName);
      const existing = await readCloudSyncState(env, keyHash);
      return jsonResponse({
        ok: true,
        verified: true,
        user: userOut,
        ...(syncToken ? { syncToken } : {}),
        found: Boolean(existing),
        state: existing || sanitizeSyncState({}),
      }, 200, allowedOrigin);
    }

    if (body?.mode === "sync-push" || body?.mode === "sync-pull") {
      const syncKey = normalizeSyncKey(body?.syncKey);
      if (!syncKey) return jsonResponse({ error: "Некорректный syncKey." }, 400, allowedOrigin);
      if (syncKey.startsWith("tg_")) {
        const tokenOk = await verifySyncToken(env, syncKey, body?.syncToken);
        if (!tokenOk) {
          return jsonResponse({ error: "Требуется подтверждённый вход Telegram для доступа к синхронизации." }, 403, allowedOrigin);
        }
      }
      const keyHash = await sha256Hex(`sync:${syncKey}`);
      const existing = await readCloudSyncState(env, keyHash);
      if (body.mode === "sync-pull") {
        return jsonResponse({
          ok: true,
          found: Boolean(existing),
          state: existing || sanitizeSyncState({})
        }, 200, allowedOrigin);
      }
      const merged = mergeCloudSyncPayloads(existing || {}, body?.payload || body?.state || {});
      const saved = await writeCloudSyncState(env, ctx, keyHash, merged);
      return jsonResponse({
        ok: true,
        state: saved
      }, 200, allowedOrigin);
    }

    if (body?.mode === "ref-photo") {
      const targetUrl = typeof body?.url === "string"
        ? body.url.trim()
        : typeof body?.referenceImageUrl === "string"
          ? body.referenceImageUrl.trim()
          : "";
      const refBlob = await fetchReferenceBlob(targetUrl, 768);
      if (!refBlob) return jsonResponse({ error: "Недопустимый или недоступный URL эталонного фото." }, 400, allowedOrigin);
      const buf = new Uint8Array(await refBlob.arrayBuffer());
      const mimeType = refBlob.type || "image/jpeg";
      return jsonResponse({ dataUrl: `data:${mimeType};base64,` + bytesToBase64(buf), mimeType }, 200, allowedOrigin);
    }


    const sanitizeWorkerChatReply = (rawText) => {
      let clean = String(rawText || "")
        .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, " ")
        .replace(/<\|im_end\|>[\s\S]*$/i, "")
        .replace(/<\/?(?:assistant|system|user)>/gi, " ")
        .trim();
      const promptEchoPatterns = [
        /^(?:Ты\s+Алиса[,\s—–-]+дружелюбн[^\n.!?]*[.!?]\s*(?:Отвечай\s+по-русски[^\n.!?]*[.!?]\s*)?)/i,
        /^(?:Ты\s+Аліса[,\s—–-]+прыязн[^\n.!?]*[.!?]\s*(?:Адказвай[^\n.!?]*[.!?]\s*)?(?:Каб\s+тэкст[^\n.!?]*[.!?]\s*)?)/i,
        /^(?:Ты\s+Алиса[,\s—–-]+(?:девочка|дружелюбн)[^\n.!?]*[.!?]\s*(?:Всегда\s+говори[^\n.!?]*[.!?]\s*)?(?:Отвечай\s+по-русски[^\n.!?]*[.!?]\s*)?)/i,
        /^(?:Ты\s+Аліса[,\s—–-]+(?:дзяўчынка|прыязн)[^\n.!?]*[.!?]\s*(?:Заўсёды\s+гавары[^\n.!?]*[.!?]\s*)?(?:Адказвай[^\n.!?]*[.!?]\s*)?(?:Каб\s+тэкст[^\n.!?]*[.!?]\s*)?)/i,
        /^(?:You\s+are\s+Alis[ae][,\s—–-]+a\s+friendly[^\n.!?]*[.!?]\s*(?:Always\s+refer[^\n.!?]*[.!?]\s*)?(?:Always\s+answer[^\n.!?]*[.!?]\s*)?)/i,
        /^(?:Jesteś\s+Alisa[,\s—–-]+[^\n.!?]*[.!?]\s*)/i,
        /^(?:Отвечай\s+по-русски\s+живо[^\n.!?]*[.!?]\s*)/i,
        /^(?:Адказвай\s+выключна\s+па-беларуску[^\n.!?]*[.!?]\s*)/i,
        /^(?:Reply\s+strictly\s+and\s+completely[^\n.!?]*[.!?]\s*)/i
      ];
      for (let i = 0; i < 3; i += 1) {
        const before = clean;
        for (const re of promptEchoPatterns) {
          clean = clean.replace(re, "").trim();
        }
        if (clean === before) break;
      }
      return ensureAliceFeminineRuBe(clean.replace(/\s{2,}/g, " ").trim());
    };

    const ensureAliceFeminineRuBe = (text) => {
      let s = String(text || "");
      const B = "(?<![а-яёіўА-ЯЁІЎ])";
      const E = "(?![а-яёіўА-ЯЁІЎ])";
      const rules = [
        [new RegExp(`${B}(я\\s+(?:буду|очень|всегда|тоже|так)\\s+)рад${E}`, "gi"), "$1рада"],
        [new RegExp(`${B}(я\\s+)рад${E}`, "gi"), "$1рада"],
        [new RegExp(`${B}(буду|очень|всегда|вельмі|заўсёды)\\s+рад${E}`, "gi"), "$1 рада"],
        [new RegExp(`${B}рад(\\s+(?:помочь|подсказать|рассказать|показать|видеть|приветствовать|дапамагчы|падказаць|расказаць|паказаць|бачыць))`, "gi"), "рада$1"],
        [new RegExp(`${B}(я\\s+(?:уже|всегда|очень|ужо|заўсёды)?\\s*)готов${E}`, "gi"), "$1готова"],
        [new RegExp(`${B}готов(\\s+(?:помочь|подсказать|рассказать|показать|провести))`, "gi"), "готова$1"],
        [new RegExp(`${B}(я\\s+)гатовы${E}`, "gi"), "$1гатовая"],
        [new RegExp(`${B}(я\\s+(?:не\\s+)?)наш[её]л${E}`, "gi"), "$1нашла"],
        [new RegExp(`${B}(я\\s+(?:не\\s+)?)знайшоў${E}`, "gi"), "$1знайшла"],
        [new RegExp(`${B}(я\\s+(?:не\\s+)?)смог${E}`, "gi"), "$1смогла"],
        [new RegExp(`${B}(я\\s+(?:не\\s+)?)змог${E}`, "gi"), "$1змагла"],
        [new RegExp(`${B}(я\\s+(?:не\\s+)?)понял${E}`, "gi"), "$1поняла"],
        [new RegExp(`${B}(я\\s+(?:не\\s+)?)зразумеў${E}`, "gi"), "$1зразумела"],
        [new RegExp(`${B}(я\\s+(?:уже\\s+)?)проверил${E}`, "gi"), "$1проверила"],
        [new RegExp(`${B}(я\\s+(?:ужо\\s+)?)праверыў${E}`, "gi"), "$1праверыла"],
        [new RegExp(`${B}(я\\s+)подобрал${E}`, "gi"), "$1подобрала"],
        [new RegExp(`${B}(я\\s+)подготовил${E}`, "gi"), "$1подготовила"],
        [new RegExp(`${B}(я\\s+)составил${E}`, "gi"), "$1составила"],
        [new RegExp(`${B}(я\\s+)сделал${E}`, "gi"), "$1сделала"],
        [new RegExp(`${B}(я\\s+)зрабіў${E}`, "gi"), "$1зрабіла"],
        [new RegExp(`${B}(я\\s+)собрал${E}`, "gi"), "$1собрала"],
        [new RegExp(`${B}(я\\s+)уверен${E}`, "gi"), "$1уверена"],
        [new RegExp(`${B}(я\\s+)сам${E}`, "gi"), "$1сама"]
      ];
      for (const [re, rep] of rules) {
        s = s.replace(re, rep);
      }
      return s;
    };

    const promptInput = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (body?.mode === "chat") {
      if (!promptInput || promptInput.length > 1400) return jsonResponse({ error: "Вопрос должен содержать от 1 до 1400 символов." }, 400, allowedOrigin);
      const reqLang = typeof body?.lang === "string" ? body.lang.trim() : "ru";
      const reqLangName = typeof body?.langName === "string" && body.langName.trim() ? body.langName.trim() : reqLang;
      const aliceSystemPrompt =
        reqLang === "be"
          ? "Ты Аліса — школьніца, вучаніца гімназіі № 2 горада Мінска імя А. В. Навіцкага і юны гід па Беларусі. Ты школьніца, а не дарослая (ніколі не кажы, што табе 20 гадоў). Заўсёды гавары пра сябе толькі ў жаночым родзе («я буду рада», «я гатовая», «я знайшла», «я праверыла», «я зразумела»). Адказвай выключна па-беларуску жыва і вельмі сцісла (1–3 сказы), без выдуманых фактаў і скарачэнняў (пішы цалкам: год, стагоддзе, горад, кіламетраў)."
          : reqLang && reqLang !== "ru"
            ? `You are Alice (Alisa), a schoolgirl and student of Minsk Gymnasium No. 2 named after O. V. Novitsky, young female guide to Belarus. You are a schoolgirl, NOT an adult (never claim to be 20 years old). Always refer to yourself in the feminine grammatical gender in ${reqLangName}. Answer ONLY in ${reqLangName} (code "${reqLang}"), warmly and concisely (1–3 short sentences), without inventing facts.`
            : "Ты Алиса — школьница, ученица гимназии № 2 города Минска имени О. В. Новицкого и юный гид по Беларуси. Ты школьница, а не взрослая (никогда не говори, что тебе 20 лет). Всегда говори о себе только в женском роде («я буду рада», «я готова», «я нашла», «я проверила», «я поняла», «я составила»). Отвечай по-русски живо, понятно и очень кратко (1–3 предложения), без выдуманных фактов.";
      const geminiResult = await callGeminiHydrogen(
        env.GEMINI_API_KEY,
        aliceSystemPrompt,
        [{ text: promptInput }]
      );
      const cleanGemini = sanitizeWorkerChatReply(geminiResult.text);
      if (cleanGemini) {
        return jsonResponse({ text: cleanGemini, modelUsed: geminiResult.modelUsed || GEMINI_CHAT_MODEL }, 200, allowedOrigin);
      }

      const nowChat = Date.now();
      let cleanLlama = "";
      if (isSelfAiHealthy(nowChat) && env?.AI && typeof env.AI.run === "function") {
        try {
          const llamaText = await runChatModel(env.AI, [
            { role: "system", content: aliceSystemPrompt },
            { role: "user", content: promptInput }
          ], 260, 0.35);
          cleanLlama = sanitizeWorkerChatReply(llamaText);
        } catch (err) {
          noteSelfAiLimitIfExhausted(err instanceof Error ? err.message : String(err || ""), nowChat);
        }
      }
      if (!cleanLlama && !isRelayHop) {
        const relayedChat = await relayAiRequestToPool(
          env,
          { mode: "chat", prompt: promptInput, systemPrompt: aliceSystemPrompt },
          selfOrigin,
          nowChat
        );
        if (relayedChat?.ok && relayedChat.data) {
          const relayReply = sanitizeWorkerChatReply(relayedChat.data.text || relayedChat.data.answer || "");
          if (relayReply) {
            return jsonResponse({
              text: relayReply,
              modelUsed: `${relayedChat.data.modelUsed || CHAT_MODEL_FAST} (#${relayedChat.slot})`,
            }, 200, allowedOrigin);
          }
        }
      }
      return cleanLlama
        ? jsonResponse({ text: cleanLlama, modelUsed: CHAT_MODEL_FAST }, 200, allowedOrigin)
        : jsonResponse({ error: "Сервис Алисы временно недоступен." }, 502, allowedOrigin);
    }

    if (body?.mode === "translate") {
      if (!Array.isArray(body?.texts) || body.texts.length > 120) {
        return jsonResponse({ error: "Некорректный пакет перевода (ожидается массив до 120 строк)." }, 400, allowedOrigin);
      }
      const totalChars = body.texts.reduce((sum, t) => sum + (typeof t === "string" ? Math.min(t.length, 1200) : 0), 0);
      if (totalChars > 24000) {
        return jsonResponse({ error: "Слишком большой объём текста для одного запроса." }, 400, allowedOrigin);
      }
      const texts = body.texts.slice(0, 120).map((t) => String(t ?? "").slice(0, 1200)).filter((t) => t.trim());
      if (!texts.length) return jsonResponse({ translations: [] }, 200, allowedOrigin);
      const rawLangInput = body?.targetLang === undefined || body?.targetLang === "" ? "ru" : String(body.targetLang).trim();
      if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/i.test(rawLangInput)) {
        return jsonResponse({ error: "Некорректный код целевого языка." }, 400, allowedOrigin);
      }
      const rawLang = rawLangInput;
      const targetLang = rawLang.split("-")[0].toLowerCase() === "uk" ? "ru" : (rawLang || "ru");
      const targetLangName = typeof body?.targetLangName === "string" ? cleanPlainTextField(body.targetLangName, 64) : targetLang;
      const sourceLang = typeof body?.sourceLang === "string" ? cleanPlainTextField(body.sourceLang, 16) : (targetLang === "ru" ? "auto" : "ru");
      const baseLang = targetLang.split("-")[0].toLowerCase();
      const isCyrTarget = ["ru", "be", "bg", "sr", "mk", "kk", "ky", "tg", "mn", "tt"].includes(baseLang);

      const acceptWorkerTx = (src, dst) => {
        const cleanSrc = String(src || "").trim();
        const cleanDst = String(dst || "").trim();
        if (!cleanDst || /\[\[\[|\]\]\]|###\s*\d+\s*###/.test(cleanDst)) return "";
        if (baseLang === "be" && /[їєґЇЄҐ]/.test(cleanDst)) return "";
        if (!isCyrTarget && /[\u0400-\u04FF]/.test(cleanDst) && /[а-яё]{3,}/i.test(cleanDst)) return "";
        if (!isCyrTarget && cleanDst.toLowerCase() === cleanSrc.toLowerCase() && /[\u0400-\u04FF]/.test(cleanSrc)) return "";
        if (baseLang === "ru" && !/[\u0400-\u04FF]/.test(cleanSrc) && !/[\u0400-\u04FF]/.test(cleanDst) && cleanDst.toLowerCase() === cleanSrc.toLowerCase()) return "";
        return cleanDst;
      };

      const resolvedMap = new Map();
      const uniqueList = Array.from(new Set(texts.map((t) => t.trim())));

      // 1) Cloudflare Edge Cache lookup per normalized item
      const missingAfterCache = [];
      if (typeof caches !== "undefined" && caches.default) {
        await Promise.all(
          uniqueList.map(async (src) => {
            try {
              const keyHash = await sha256Hex(`tx:v1|${targetLang}|${sourceLang}|${src}`);
              const hit = await caches.default.match(`https://belarus-cache.internal/v1/tx/${keyHash}.json`);
              if (hit?.ok) {
                const obj = await hit.json().catch(() => null);
                const acc = obj?.t ? acceptWorkerTx(src, obj.t) : "";
                if (acc) {
                  resolvedMap.set(src, acc);
                  return;
                }
              }
            } catch {}
            missingAfterCache.push(src);
          })
        );
      } else {
        missingAfterCache.push(...uniqueList);
      }

      const newlyResolved = new Map();
      const gtxTarget = targetLang === "tl" ? "fil" : targetLang;
      const gtxSource = sourceLang === "tl" ? "fil" : (sourceLang || "auto");

      // 2) Parallel Edge Google GTX batches (fast & supports all 132 languages)
      if (missingAfterCache.length > 0) {
        const SEP = "\n[[[S9]]]\n";
        const chunks = [];
        let cur = [];
        let chars = 0;
        for (const s of missingAfterCache) {
          if (cur.length && (chars + s.length > 1500 || cur.length >= 20)) {
            chunks.push(cur);
            cur = [];
            chars = 0;
          }
          cur.push(s);
          chars += s.length + SEP.length;
        }
        if (cur.length) chunks.push(cur);

        await Promise.all(
          chunks.map(async (chunk) => {
            try {
              const q = chunk.join(SEP);
              const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(gtxSource)}&tl=${encodeURIComponent(gtxTarget)}&q=${encodeURIComponent(q)}`;
              const r = await fetch(url, {
                headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
                signal: AbortSignal.timeout(5500),
              });
              if (r.ok && !(r.headers.get("content-type") || "").toLowerCase().includes("text/html")) {
                const j = await r.json().catch(() => null);
                const rawOut = Array.isArray(j) && typeof j[0] === "string" ? j[0] : "";
                const parts = chunk.length === 1 ? [rawOut] : rawOut.split(/\s*\[\[\[S\s*9\]\]\]\s*/i);
                if (parts.length === chunk.length) {
                  chunk.forEach((src, i) => {
                    const acc = acceptWorkerTx(src, parts[i]);
                    if (acc) {
                      resolvedMap.set(src, acc);
                      newlyResolved.set(src, acc);
                    }
                  });
                  return;
                }
              }
            } catch {}

            try {
              const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(gtxSource)}&tl=${encodeURIComponent(gtxTarget)}&dt=t&q=${encodeURIComponent(chunk.join("\n"))}`;
              const r2 = await fetch(url, {
                headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
                signal: AbortSignal.timeout(5500),
              });
              if (!r2.ok || (r2.headers.get("content-type") || "").toLowerCase().includes("text/html")) return;
              const d2 = await r2.json().catch(() => null);
              const segs = Array.isArray(d2?.[0]) ? d2[0] : [];
              const joined = segs.map((seg) => (Array.isArray(seg) ? seg[0] || "" : "")).join("");
              const lines = chunk.length === 1 ? [joined] : joined.split("\n");
              if (lines.length === chunk.length) {
                chunk.forEach((src, i) => {
                  const acc = acceptWorkerTx(src, lines[i]);
                  if (acc) {
                    resolvedMap.set(src, acc);
                    newlyResolved.set(src, acc);
                  }
                });
              }
            } catch {}
          })
        );
      }

      // 3) Gemini Hydrogen fallback for any remaining items
      let remaining = missingAfterCache.filter((s) => !resolvedMap.has(s));
      if (remaining.length > 0 && env.GEMINI_API_KEY) {
        const prompt = `You are a professional translator. Translate the array of strings into ${targetLangName || targetLang} (language code "${targetLang}").${baseLang === "be" ? " Use natural modern Belarusian without Ukrainianisms." : ""} Return ONLY a valid JSON array of strings in the exact same order and length, nothing else:\n\n${JSON.stringify(remaining)}`;
        const geminiResult = await callGeminiHydrogen(
          env.GEMINI_API_KEY,
          "You are an expert translator. Output ONLY a valid JSON array of translated strings with no markdown fences, explanations, or quotes around the array.",
          [{ text: prompt }]
        );
        if (geminiResult.text) {
          try {
            const m = geminiResult.text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim().match(/\[[\s\S]*\]/);
            const parsed = m ? JSON.parse(m[0]) : null;
            if (Array.isArray(parsed) && parsed.length === remaining.length) {
              remaining.forEach((src, idx) => {
                const acc = acceptWorkerTx(src, parsed[idx]);
                if (acc) {
                  resolvedMap.set(src, acc);
                  newlyResolved.set(src, acc);
                }
              });
            }
          } catch {}
        }
      }

      // 4) Cloudflare Workers AI fallback with ###N### tagged batches
      remaining = missingAfterCache.filter((s) => !resolvedMap.has(s));
      if (remaining.length > 0 && env?.AI && typeof env.AI.run === "function") {
        const aiBatches = [];
        let cur = [];
        let chars = 150;
        for (const s of remaining) {
          const lineLen = Math.min(s.length, 900) + 12;
          if (cur.length && (cur.length >= 8 || chars + lineLen > 1200)) {
            aiBatches.push(cur);
            cur = [];
            chars = 150;
          }
          cur.push(s);
          chars += lineLen;
        }
        if (cur.length) aiBatches.push(cur);

        await Promise.all(
          aiBatches.map(async (batch) => {
            const numbered = batch.map((s, idx) => `###${idx + 1}### ${s.slice(0, 900)}`).join("\n");
            const outText = await runChatModel(env.AI, [
              {
                role: "system",
                content: `Translate into ${targetLangName || targetLang} (${targetLang}).${baseLang === "be" ? " Natural modern Belarusian, no Ukrainian." : ""} Preserve ###N### tags and return ONLY translated lines.`,
              },
              { role: "user", content: numbered },
            ], 700, 0.1);
            if (!outText) return;
            const markerRe = /(?:^|\n)\s*###\s*(\d+)\s*###\s*/g;
            const hits = [];
            let m;
            while ((m = markerRe.exec(outText)) !== null) {
              hits.push({ idx: Number(m[1]) - 1, start: m.index + m[0].length, rawStart: m.index });
            }
            if (hits.length > 0) {
              for (let i = 0; i < hits.length; i += 1) {
                const h = hits[i];
                if (h.idx < 0 || h.idx >= batch.length) continue;
                const end = i + 1 < hits.length ? hits[i + 1].rawStart : outText.length;
                const val = outText.slice(h.start, end).replace(/^[\s"«»]+|[\s"«»]+$/g, "").trim();
                const acc = acceptWorkerTx(batch[h.idx], val);
                if (acc) {
                  resolvedMap.set(batch[h.idx], acc);
                  newlyResolved.set(batch[h.idx], acc);
                }
              }
            } else if (batch.length === 1) {
              const acc = acceptWorkerTx(batch[0], outText);
              if (acc) {
                resolvedMap.set(batch[0], acc);
                newlyResolved.set(batch[0], acc);
              }
            }
          })
        );
      }

      // 5) Populate Edge Cache in background
      if (newlyResolved.size > 0 && typeof caches !== "undefined" && caches.default) {
        const cacheTask = Promise.all(
          Array.from(newlyResolved.entries()).map(async ([src, tr]) => {
            try {
              const keyHash = await sha256Hex(`tx:v1|${targetLang}|${sourceLang}|${src}`);
              await caches.default.put(
                `https://belarus-cache.internal/v1/tx/${keyHash}.json`,
                new Response(JSON.stringify({ t: tr }), {
                  headers: {
                    "Content-Type": "application/json",
                    "Cache-Control": "public, max-age=2592000",
                  },
                })
              );
            } catch {}
          })
        );
        if (ctx && typeof ctx.waitUntil === "function") ctx.waitUntil(cacheTask);
      }

      const translations = texts.map((orig) => resolvedMap.get(orig.trim()) || orig);
      return jsonResponse({
        translations,
        cached: uniqueList.length - missingAfterCache.length,
        translated: newlyResolved.size,
      }, 200, allowedOrigin);
    }

    if (body?.mode === "prompt") {
      const promptOrRaw = promptInput || (typeof body?.rawRussian === "string" ? body.rawRussian.trim() : "");
      if (!promptOrRaw || promptOrRaw.length > 1400) return jsonResponse({ error: "Описание для промта должно содержать 1–1400 символов." }, 400, allowedOrigin);
      const rawRussian = typeof body?.rawRussian === "string" && body.rawRussian.trim() ? body.rawRussian.trim() : promptOrRaw;
      const catalogPlace = findWorkerCatalogPlace(rawRussian, typeof body?.placeId === "string" ? body.placeId : "");
      const factSummary = [
        catalogPlace ? `Verified landmark architecture: ${catalogPlace.en}` : "",
        typeof body?.factSummary === "string" ? body.factSummary.trim().slice(0, 320) : ""
      ].filter(Boolean).join(" ").slice(0, 520);
      const refBlob = body?.referenceImageUrl ? await fetchReferenceBlob(body.referenceImageUrl, 480) : null;
      const refPart = refBlob ? await blobToGeminiPart(refBlob) : null;
      const geminiUserText = [
        `User request: ${rawRussian}`,
        factSummary ? `Verified facts: ${factSummary}` : ""
      ].filter(Boolean).join("\n");
      const geminiSystemWithPhoto = "Inspect the reference photo carefully and write ONE crisp 35-60 word English image prompt. Preserve the exact authentic building silhouette, facade materials, tower count, roof color, and proportions of the real landmark without inventing towers or caricatures, while applying any season, lighting, weather, or artistic style requested by the user. End with 'no text, no watermark'. Return ONLY the English prompt.";
      const geminiSystemText = "Translate and enrich the user request into ONE crisp 35-60 word English image prompt with exact Belarusian architectural accuracy from Verified facts (never substitute any other castle or Russian monument), realistic lighting, rich textures, and balanced framing. End with 'no text, no watermark'. Return ONLY the English prompt.";

      if (env.GEMINI_API_KEY) {
        if (refPart) {
          const polishedPhotoRes = await callGeminiHydrogen(env.GEMINI_API_KEY, geminiSystemWithPhoto, [{ text: geminiUserText }, refPart]);
          const polished = polishedPhotoRes.text?.replace(/^["'«]+|["'»]+$/g, "").trim();
          if (polished && /[a-zA-Z]{6,}/.test(polished) && !/[\u0400-\u04FF]{4,}/.test(polished) && polished.length <= MAX_PROMPT_LENGTH) {
            return jsonResponse({ prompt: polished, modelUsed: GEMINI_CHAT_MODEL, usedReferencePhoto: true }, 200, allowedOrigin);
          }
        }
        const polishedTextRes = await callGeminiHydrogen(env.GEMINI_API_KEY, geminiSystemText, [{ text: geminiUserText }]);
        const polishedText = polishedTextRes.text?.replace(/^["'«]+|["'»]+$/g, "").trim();
        if (polishedText && /[a-zA-Z]{6,}/.test(polishedText) && !/[\u0400-\u04FF]{4,}/.test(polishedText) && polishedText.length <= MAX_PROMPT_LENGTH) {
          return jsonResponse({ prompt: polishedText, modelUsed: GEMINI_CHAT_MODEL, usedReferencePhoto: Boolean(catalogPlace) }, 200, allowedOrigin);
        }
      }

      if (catalogPlace) {
        const userWithFacts = `${rawRussian}\nExact building description (DO NOT change landmark name or add Russian/foreign names): ${catalogPlace.en}`;
        const translated = await runChatModel(env.AI, [
          { role: "system", content: "Combine the Exact building description with the requested weather/season/lighting from the Russian request in ONE accurate 30-50 word English prompt. Never alter the landmark name or architecture. End with 'no text, no watermark'. Return ONLY the English prompt." },
          { role: "user", content: userWithFacts }
        ], 180, 0.15);
        if (translated && /[a-zA-Z]{6,}/.test(translated) && translated.length <= MAX_PROMPT_LENGTH) {
          return jsonResponse({ prompt: translated.replace(/^["'«]+|["'»]+$/g, "").trim(), modelUsed: `${CHAT_MODEL_FAST}+catalog`, usedReferencePhoto: false }, 200, allowedOrigin);
        }
        return jsonResponse({ prompt: `${catalogPlace.en}, crisp architectural photography, realistic daylight, no text, no watermark`, modelUsed: "worker-catalog", usedReferencePhoto: false }, 200, allowedOrigin);
      }

      const userWithFacts = factSummary ? `${rawRussian}\nFacts: ${factSummary}` : rawRussian;
      const promptSys = "Translate and enrich the Russian image request into one accurate, photorealistic English prompt (25-45 words). Preserve exact landmarks, uniforms, animals, season, and style. End with 'no text, no watermark'. Return only the English prompt.";
      const translated = await runChatModel(env.AI, [
        { role: "system", content: promptSys },
        { role: "user", content: userWithFacts }
      ], 180, 0.2);
      if (translated && translated.length <= MAX_PROMPT_LENGTH) {
        return jsonResponse({ prompt: translated.replace(/^["'«]+|["'»]+$/g, "").trim(), modelUsed: CHAT_MODEL_FAST, usedReferencePhoto: false }, 200, allowedOrigin);
      }
      if (!isRelayHop) {
        const relayedPrompt = await relayAiRequestToPool(
          env,
          { mode: "chat", prompt: userWithFacts, systemPrompt: promptSys },
          selfOrigin,
          Date.now()
        );
        const relayText = typeof relayedPrompt?.data?.text === "string"
          ? relayedPrompt.data.text.replace(/^["'«]+|["'»]+$/g, "").trim()
          : "";
        if (relayedPrompt?.ok && relayText && relayText.length <= MAX_PROMPT_LENGTH) {
          return jsonResponse({ prompt: relayText, modelUsed: `${relayedPrompt.data.modelUsed || CHAT_MODEL_FAST} (#${relayedPrompt.slot})`, usedReferencePhoto: false }, 200, allowedOrigin);
        }
      }
      return jsonResponse({ error: "Не удалось сформировать английский промт." }, 502, allowedOrigin);
    }

    if (!promptInput || promptInput.length > 1400) return jsonResponse({ error: "Описание изображения должно содержать 1–1400 символов." }, 400, allowedOrigin);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (env.IMAGE_RATE_LIMIT) {
      const limitCheck = await env.IMAGE_RATE_LIMIT.limit({ key: ip });
      if (!limitCheck.success) return jsonResponse({ error: "Достигнут лимит генераций. Попробуйте через минуту." }, 429, allowedOrigin);
    }

    try {
      const rawRussian = typeof body?.rawRussian === "string" ? body.rawRussian.trim() : "";
      const cacheBypass = Boolean(body?.fresh || body?.noCache);
      const cacheKeySeed = `${body?.placeId || ""}|${rawRussian || promptInput}|${body?.referenceImageUrl || ""}`;
      const cacheKey = await sha256Hex(cacheKeySeed);
      if (!cacheBypass) {
        const cached = await readImageCache(env, cacheKey);
        if (cached?.imageUrl) {
          return jsonResponse({ ...cached, cached: true }, 200, allowedOrigin);
        }
      }

      const refBlob = body?.referenceImageUrl ? await fetchReferenceBlob(body.referenceImageUrl, 768) : null;
      const catalogPlace = findWorkerCatalogPlace(rawRussian || promptInput, typeof body?.placeId === "string" ? body.placeId : "");
      const factSummary = [
        catalogPlace ? `Verified landmark architecture: ${catalogPlace.en}` : "",
        typeof body?.factSummary === "string" ? body.factSummary.trim().slice(0, 320) : ""
      ].filter(Boolean).join(" ").slice(0, 520);

      let englishPrompt = promptInput;
      const alreadyEnglish = /[a-zA-Z]{6,}/.test(promptInput) && !/[\u0400-\u04FF]{2,}/.test(promptInput);

      if (env.GEMINI_API_KEY && !alreadyEnglish) {
        const smallRefBlob = body?.referenceImageUrl ? await fetchReferenceBlob(body.referenceImageUrl, 480) : null;
        const refPart = smallRefBlob ? await blobToGeminiPart(smallRefBlob) : null;
        const geminiUserText = [
          rawRussian ? `User request (Russian): ${rawRussian}` : `User request: ${promptInput}`,
          factSummary ? `Verified facts: ${factSummary}` : ""
        ].filter(Boolean).join("\n");
        const geminiParts = refPart
          ? [{ text: geminiUserText }, refPart]
          : [{ text: geminiUserText }];

        const geminiSystem = refPart
          ? "Inspect the reference photo carefully and write ONE crisp 35-60 word English image prompt for FLUX. Preserve the exact authentic silhouette, facade materials, tower count, roof color, and proportions of the real landmark without caricature, while applying any season, lighting, weather, or artistic style from the user request. End with 'no text, no watermark'. Return ONLY the English prompt."
          : "Write ONE crisp 35-60 word English image prompt for FLUX combining exact architectural/historical accuracy from the user request and Verified facts with realistic natural lighting, sharp textures, depth, and balanced full-bleed composition. End with 'no text, no watermark'. Return ONLY the English prompt.";

        const polishedRes = await callGeminiHydrogen(env.GEMINI_API_KEY, geminiSystem, geminiParts);
        const polished = polishedRes.text;
        if (polished && /[a-zA-Z]{6,}/.test(polished) && !/[\u0400-\u04FF]{4,}/.test(polished) && polished.length <= MAX_PROMPT_LENGTH) {
          englishPrompt = polished.replace(/^["'«]+|["'»]+$/g, "").trim();
        }
      }

      if (englishPrompt === promptInput && !alreadyEnglish) {
        if (catalogPlace) {
          englishPrompt = `${catalogPlace.en}, ${factSummary || ""}, realistic architectural photography, no text, no watermark`;
        } else {
          const userWithFacts = factSummary ? `${promptInput}\nFacts: ${factSummary}` : promptInput;
          const imgPromptSys = "Translate and enrich the Russian image request into one accurate, photorealistic English prompt (25-45 words) for FLUX. Preserve exact landmarks, uniforms, animals, season, and style. End with 'no text, no watermark'. Return only the English prompt.";
          let translated = await runChatModel(env.AI, [
            { role: "system", content: imgPromptSys },
            { role: "user", content: userWithFacts }
          ], 180, 0.2);
          if ((!translated || translated.length > MAX_PROMPT_LENGTH) && !isRelayHop) {
            const relayedTrans = await relayAiRequestToPool(
              env,
              { mode: "chat", prompt: userWithFacts, systemPrompt: imgPromptSys },
              selfOrigin,
              Date.now()
            );
            const rt = typeof relayedTrans?.data?.text === "string" ? relayedTrans.data.text.trim() : "";
            if (relayedTrans?.ok && rt && rt.length <= MAX_PROMPT_LENGTH) {
              translated = rt;
            }
          }
          if (!translated || translated.length > MAX_PROMPT_LENGTH) return jsonResponse({ error: "Не удалось перевести описание." }, 502, allowedOrigin);
          englishPrompt = translated;
        }
      }

      const finalPrompt = englishPrompt.slice(0, 1200);
      const refGroundedPrompt = refBlob
        ? `Keep the exact authentic landmark architecture, silhouette, tower count, roofs, facade windows and proportions shown in image 0 completely unchanged; apply only this atmosphere/season/style: ${finalPrompt}`.slice(0, 1200)
        : finalPrompt;

      let base64 = "";
      let imageMimeType = "image/jpeg";
      let modelUsed = "";
      let usedReferencePhoto = false;
      let lastAiError = "";

      const lightweightMode = Boolean(body?.lightweight || body?.economy);

      // 0. Optional direct Nano Banana priority when explicitly requested (with reference photo)
      if (!base64 && body?.preferNanoBanana && env.GEMINI_API_KEY) {
        const nbRes = await callGeminiImagePrimary(env.GEMINI_API_KEY, finalPrompt, refBlob);
        if (nbRes?.base64) {
          base64 = nbRes.base64;
          imageMimeType = nbRes.mimeType || "image/png";
          modelUsed = nbRes.modelUsed;
          usedReferencePhoto = Boolean(nbRes.usedReferencePhoto);
        } else if (nbRes?.error) {
          lastAiError = nbRes.error;
        }
      }

      // 1A. PHOTO-PRESERVING IMG2IMG PRIORITY when real reference photo exists (skipped in ultra-lightweight economy mode)
      if (!base64 && refBlob && !lightweightMode) {
        const kontextImg = await callHfKontextImage(env, refBlob, finalPrompt);
        if (kontextImg?.base64) {
          base64 = kontextImg.base64;
          imageMimeType = kontextImg.mimeType || "image/webp";
          modelUsed = kontextImg.modelUsed;
          usedReferencePhoto = true;
        } else if (kontextImg?.error) {
          lastAiError = kontextImg.error;
        }
      }

      const nowImgMs = Date.now();
      const canUseSelfAi = isSelfAiHealthy(nowImgMs);

      // 1B. Neuron-efficient Workers AI FLUX.2 Klein 4B (~75/day free!) -> fallback 9B when refBlob exists
      if (!base64 && refBlob && !lightweightMode && canUseSelfAi && isSelfAiHealthy(Date.now())) {
        for (const fluxModel of [MODEL_FLUX2_4B, MODEL_FLUX2_9B]) {
          try {
            base64 = await runFlux2Multipart(env.AI, fluxModel, refGroundedPrompt, 1024, 768, refBlob);
            if (base64) {
              modelUsed = fluxModel;
              usedReferencePhoto = true;
              break;
            }
          } catch (err) {
            lastAiError = err instanceof Error ? err.message : lastAiError;
            noteSelfAiLimitIfExhausted(lastAiError);
            base64 = "";
          }
        }
      }

      // 2. HF Spaces Pool + custom ZeroGPU Space with multi-token rotation (starts with SanaSprint 0.6B 2-step & Klein 4B)
      if (!base64) {
        const hfImg = await callHfSpacesPoolImage(env, finalPrompt);
        if (hfImg?.base64) {
          base64 = hfImg.base64;
          imageMimeType = hfImg.mimeType || "image/png";
          modelUsed = hfImg.modelUsed;
          usedReferencePhoto = false;
        } else if (hfImg?.error) {
          lastAiError = hfImg.error;
        }
      }

      // 2B. In lightweight/no-registration mode, prefer Dreamshaper 8 LCM (6-8 steps, ~10x fewer Neurons) & SDXL Lightning FIRST
      if (!base64 && lightweightMode && env?.AI && typeof env.AI.run === "function" && isSelfAiHealthy(Date.now())) {
        try {
          const lcm = await env.AI.run(MODEL_DREAMSHAPER_LCM, {
            prompt: finalPrompt,
            width: 768,
            height: 576,
            num_steps: 7,
            guidance: 2.0
          });
          base64 = await resultToBase64(lcm);
          if (base64) {
            modelUsed = MODEL_DREAMSHAPER_LCM;
            usedReferencePhoto = false;
          }
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          noteSelfAiLimitIfExhausted(lastAiError);
          base64 = "";
        }

        if (!base64 && isSelfAiHealthy(Date.now())) {
          try {
            const lightningEco = await env.AI.run(MODEL_SDXL_LIGHTNING, { prompt: finalPrompt, width: 768, height: 576 });
            base64 = await resultToBase64(lightningEco);
            if (base64) {
              modelUsed = MODEL_SDXL_LIGHTNING;
              usedReferencePhoto = false;
            }
          } catch (err) {
            lastAiError = err instanceof Error ? err.message : lastAiError;
            noteSelfAiLimitIfExhausted(lastAiError);
            base64 = "";
          }
        }
      }

      // 3. Fast free-tier APIs: Together AI FLUX.1-schnell-Free + NVIDIA NIM + Zhipu CogView + Optional G4F
      for (const [keyVal, runner] of [
        [env.TOGETHER_API_KEY, () => callTogetherImage(env.TOGETHER_API_KEY, finalPrompt)],
        [env.NVIDIA_API_KEY, () => callNvidiaNimImage(env.NVIDIA_API_KEY, finalPrompt)],
        [env.ZHIPU_API_KEY || env.BIGMODEL_API_KEY, () => callZhipuCogViewImage(env.ZHIPU_API_KEY || env.BIGMODEL_API_KEY, finalPrompt)],
        [env.G4F_API_URL, () => callG4fProxyImage(env.G4F_API_URL, env.G4F_API_KEY, finalPrompt)]
      ]) {
        if (!base64 && keyVal) {
          const res = await runner();
          if (res?.base64) {
            base64 = res.base64;
            imageMimeType = res.mimeType || "image/png";
            modelUsed = res.modelUsed;
            usedReferencePhoto = false;
            break;
          } else if (res?.error) {
            lastAiError = res.error;
          }
        }
      }

      // 4. Economical Workers AI text2img on Primary Worker (#1): FLUX.2 Klein 4B -> Schnell -> SDXL-Lightning -> Dreamshaper -> Klein 9B -> Phoenix
      if (!base64 && isSelfAiHealthy(Date.now())) {
        try {
          base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_4B, finalPrompt, 1024, 768, null);
          if (base64) {
            modelUsed = MODEL_FLUX2_4B;
            usedReferencePhoto = false;
          }
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          noteSelfAiLimitIfExhausted(lastAiError);
          base64 = "";
        }
      }

      if (!base64 && isSelfAiHealthy(Date.now())) {
        try {
          const schnell = await env.AI.run(MODEL_SCHNELL, { prompt: finalPrompt, steps: 4 });
          base64 = await resultToBase64(schnell);
          if (base64) modelUsed = MODEL_SCHNELL;
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          noteSelfAiLimitIfExhausted(lastAiError);
          base64 = "";
        }
      }

      if (!base64 && isSelfAiHealthy(Date.now())) {
        try {
          const lightning = await env.AI.run(MODEL_SDXL_LIGHTNING, { prompt: finalPrompt });
          base64 = await resultToBase64(lightning);
          if (base64) modelUsed = MODEL_SDXL_LIGHTNING;
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          noteSelfAiLimitIfExhausted(lastAiError);
          base64 = "";
        }
      }

      if (!base64 && isSelfAiHealthy(Date.now())) {
        try {
          const lcmFallback = await env.AI.run(MODEL_DREAMSHAPER_LCM, {
            prompt: finalPrompt,
            width: 768,
            height: 576,
            num_steps: 7,
            guidance: 2.0
          });
          base64 = await resultToBase64(lcmFallback);
          if (base64) modelUsed = MODEL_DREAMSHAPER_LCM;
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          noteSelfAiLimitIfExhausted(lastAiError);
          base64 = "";
        }
      }

      if (!base64 && !refBlob && isSelfAiHealthy(Date.now())) {
        try {
          base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_9B, finalPrompt, 1024, 768, null);
          if (base64) {
            modelUsed = MODEL_FLUX2_9B;
            usedReferencePhoto = false;
          }
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : String(err || "");
          noteSelfAiLimitIfExhausted(lastAiError);
          base64 = "";
        }
      }

      if (!base64 && isSelfAiHealthy(Date.now())) {
        try {
          const phoenix = await env.AI.run(MODEL_PHOENIX, { prompt: finalPrompt, width: 1024, height: 768, num_steps: 20 });
          base64 = await resultToBase64(phoenix);
          if (base64) modelUsed = MODEL_PHOENIX;
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          noteSelfAiLimitIfExhausted(lastAiError);
          base64 = "";
        }
      }

      // 4B. Server-to-Server Relay Pool (#2 ... #10 backup Cloudflare accounts) when #1 exhausted Neurons!
      if (!base64 && !isRelayHop) {
        const relayedImg = await relayAiRequestToPool(
          env,
          {
            mode: "image",
            prompt: finalPrompt,
            ...(body?.referenceImageUrl ? { referenceImageUrl: body.referenceImageUrl } : {}),
            ...(lightweightMode ? { lightweight: true } : {}),
          },
          selfOrigin,
          Date.now()
        );
        if (relayedImg?.ok && relayedImg.data?.imageUrl) {
          const m = relayedImg.data.imageUrl.match(/^data:(image\/[a-z0-9.+-]+);base64,(.+)$/i);
          if (m) {
            imageMimeType = m[1];
            base64 = m[2];
            modelUsed = `${relayedImg.data.modelUsed || "Cloudflare Relay AI"} (#${relayedImg.slot})`;
            usedReferencePhoto = Boolean(relayedImg.data.usedReferencePhoto);
          }
        } else if (relayedImg && !relayedImg.ok && relayedImg.error) {
          lastAiError = relayedImg.error;
        }
      }

      // 5. Fallback: ModelScope (Qwen-Image) + SiliconFlow + DeAPI + Fal + Replicate + DeepInfra + Gemini Image
      const msKey = env.MODELSCOPE_API_KEY || env.MODELSCOPE_API_TOKEN || env.MODELSCOPE_SDK_TOKEN;
      for (const [keyVal, runner] of [
        [msKey, () => callModelScopeImage(msKey, finalPrompt)],
        [env.SILICONFLOW_API_KEY, () => callSiliconFlowImage(env.SILICONFLOW_API_KEY, finalPrompt)],
        [env.DEAPI_API_KEY, () => callDeApiImage(env.DEAPI_API_KEY, finalPrompt)],
        [env.FAL_KEY, () => callFalImage(env.FAL_KEY, finalPrompt)],
        [env.REPLICATE_API_TOKEN, () => callReplicateImage(env.REPLICATE_API_TOKEN, finalPrompt)],
        [env.DEEPINFRA_API_KEY, () => callDeepInfraImage(env.DEEPINFRA_API_KEY, finalPrompt)],
        [env.GEMINI_API_KEY, () => callGeminiImagePrimary(env.GEMINI_API_KEY, finalPrompt, refBlob)]
      ]) {
        if (!base64 && keyVal) {
          const res = await runner();
          if (res?.base64) {
            base64 = res.base64;
            imageMimeType = res.mimeType || "image/jpeg";
            modelUsed = res.modelUsed;
            usedReferencePhoto = Boolean(res.usedReferencePhoto);
            break;
          } else if (res?.error) {
            lastAiError = res.error;
          }
        }
      }

      // 6. Edge Pollinations fallback (turbo -> flux)
      if (!base64) {
        for (const pModel of ["turbo", "flux"]) {
          try {
            const seed = Math.floor(Math.random() * 2147483647);
            const polRes = await fetch(
              `https://image.pollinations.ai/prompt/${encodeURIComponent(finalPrompt.slice(0, 800))}?width=1024&height=768&model=${pModel}&nologo=true&seed=${seed}`,
              { headers: { Accept: "image/*" }, signal: AbortSignal.timeout(12000) }
            );
            const ct = (polRes.headers.get("content-type") || "").split(";")[0].trim();
            if (polRes.ok && ct.startsWith("image/")) {
              const buf = new Uint8Array(await polRes.arrayBuffer());
              if (buf.byteLength > 1024) {
                base64 = bytesToBase64(buf);
                imageMimeType = ct;
                modelUsed = `Pollinations · ${pModel}`;
                usedReferencePhoto = false;
                break;
              }
            }
          } catch {}
        }
      }

      if (!base64) {
        const isDailyNeuronsLimit = isWorkersAiDailyLimitMessage(lastAiError) || !isSelfAiHealthy(Date.now());
        const detail = lastAiError ? ` (${lastAiError.slice(0, 90)})` : "";
        if (isDailyNeuronsLimit) {
          return jsonResponse(
            {
              error: `Дневной лимит Cloudflare Workers AI исчерпан${detail}.`,
              dailyLimitReached: true,
              errorCode: "cf_daily_limit"
            },
            429,
            allowedOrigin
          );
        }
        return jsonResponse({ error: `Модель не вернула изображение. Проверьте лимит Workers AI${detail}.` }, 502, allowedOrigin);
      }
      const responsePayload = { imageUrl: `data:${imageMimeType};base64,` + base64, modelUsed, usedReferencePhoto };
      await writeImageCache(env, ctx, cacheKey, responsePayload);
      return jsonResponse(responsePayload, 200, allowedOrigin);
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : String(err || "");
      if (/neurons|daily.*limit|allocation|limit reached|exceeded.*quota|4006|quota/i.test(errMsg)) {
        return jsonResponse(
          {
            error: "Дневной лимит Cloudflare Workers AI исчерпан.",
            dailyLimitReached: true,
            errorCode: "cf_daily_limit"
          },
          429,
          allowedOrigin
        );
      }
      return jsonResponse({ error: "Cloudflare не смог выполнить генерацию. Проверьте лимит Workers AI и попробуйте позже." }, 502, allowedOrigin);
    }
  }
};
