const GEMINI_CHAT_MODEL = "gemini-4-hydrogen";
const CHAT_MODEL_FAST = "@cf/meta/llama-3.1-8b-instruct-fast";
const CHAT_MODEL_FALLBACK = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MODEL_FLUX2_9B = "@cf/black-forest-labs/flux-2-klein-9b";
const MODEL_FLUX2_4B = "@cf/black-forest-labs/flux-2-klein-4b";
const MODEL_SCHNELL = "@cf/black-forest-labs/flux-1-schnell";
const MODEL_SDXL_LIGHTNING = "@cf/bytedance/stable-diffusion-xl-lightning";
const MODEL_DREAMSHAPER_LCM = "@cf/lykon/dreamshaper-8-lcm";
const MODEL_PHOENIX = "@cf/leonardo/phoenix-1.0";
const MAX_PROMPT_LENGTH = 2048;

const ALLOWED_REFERENCE_HOSTS = new Set([
  "commons.wikimedia.org",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "alexandrpolish666-netizen.github.io"
]);

function jsonResponse(payload, status, allowedOrigin = "") {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff"
  };
  if (allowedOrigin) {
    headers["Access-Control-Allow-Origin"] = allowedOrigin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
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
  return env?.IMAGE_CACHE || env?.POSTCARD_CACHE || null;
}

function getSyncKv(env) {
  return env?.SYNC_KV || env?.USER_SYNC || env?.BOT_SYNC_KV || env?.KV || null;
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
  { id: "grodno", re: /старый\s+замок.*гродн|гродн.*стар\w*\s+замок/i, en: "Old Grodno Castle in Belarus standing high on Castle Hill above the Neman River with stone and brick Renaissance fortifications and entrance bridge" },
  { id: "kolozha", re: /колож|борисоглебск/i, en: "Kalozha Church of Saints Boris and Gleb in Grodno, 12th-century Old Rus brick church with unique colorful polished boulders and majolica crosses inlaid in walls and steep wooden side wall" },
  { id: "torhovaya", re: /советск\w*\s+улиц|торгов\w*\s+улиц/i, en: "Sovetskaya pedestrian street in historic Grodno Belarus lined with warm pastel 19th-century townhouses, wrought-iron balconies and cobblestone pavement" },
  { id: "gervyaty", re: /гервят|троицк\w*\s+кост/i, en: "Church of the Holy Trinity in Gervyaty Belarus, soaring red-brick Neo-Gothic cathedral with a needle-sharp 61-meter bell spire, pointed lancet windows and manicured evergreen gardens" },
  { id: "kossovo", re: /коссов|пусловск|меречовщин/i, en: "Kossovo Palace (Puslovsky Palace) in Belarus, romantic white-and-cream Neo-Gothic fairytale palace with crenellated octagonal turrets, pointed arches and terraced green hillside" },
  { id: "ruzhany", re: /ружан|сапег/i, en: "Ruzhany Palace of the Sapieha family in Belarus, grand 18th-century classical palace complex featuring a restored arched triumphal entrance gate, red-tiled flank pavilions and historic colonnade ruins" },
  { id: "kamenets", re: /каменец|белая\s+вежа|kamyanets/i, en: "Tower of Kamenets in Belarus, solemn 13th-century 30-meter cylindrical red-brick defensive donjon tower crowned with rectangular battlements on a grassy riverbank mound" },
  { id: "brest", re: /брестск\w*\s+крепост|kholmsky|холмск/i, en: "Brest Fortress Citadel in Belarus, historic 19th-century red-brick Kholmsky Gate and monumental Courage war memorial complex beside the Bug River" },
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
  "brest", "polotsk", "euphrosyne", "minsk", "troitskoye",
  "gomel", "krasnybereg", "zhilichi", "vitebsk-station", "novogrudok"
]);
const VALID_SYNC_CREATURE_IDS = new Set([
  "stonewatch", "brickfox", "scrollwing", "towerbug",
  "ironowl", "riverbloom", "spirestag", "lightcat"
]);

function normalizeSyncKey(raw) {
  const clean = typeof raw === "string" ? raw.trim() : "";
  return /^[A-Za-z0-9:_-]{4,64}$/.test(clean) ? clean : "";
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

function sanitizeFavSyncMap(rawFavSync, legacyFavorites = [], fallbackTs = 0) {
  const out = {};
  if (rawFavSync && typeof rawFavSync === "object" && !Array.isArray(rawFavSync)) {
    for (const [pid, entry] of Object.entries(rawFavSync)) {
      if (!VALID_SYNC_PLACE_IDS.has(pid) || !entry || typeof entry !== "object") continue;
      const ts = Number(entry.ts);
      out[pid] = {
        on: Boolean(entry.on),
        ts: Number.isFinite(ts) && ts > 0 ? ts : (fallbackTs || 1)
      };
    }
  }
  const hasExplicitFavSync = Object.keys(out).length > 0;
  for (const pid of sanitizePlaceIdArray(legacyFavorites)) {
    if (!hasExplicitFavSync || !out[pid]) {
      out[pid] = { on: true, ts: fallbackTs || 1 };
    }
  }
  return out;
}

function deriveFavoritesFromFavSync(favSync = {}, favClearAt = 0) {
  const out = [];
  for (const [pid, entry] of Object.entries(favSync || {})) {
    if (!VALID_SYNC_PLACE_IDS.has(pid) || !entry || typeof entry !== "object") continue;
    const ts = Number(entry.ts) || 0;
    if (entry.on === true && ts > favClearAt) {
      out.push(pid);
    }
  }
  return out;
}

function sanitizeSyncReviews(rawReviews) {
  if (!Array.isArray(rawReviews)) return [];
  const dedup = new Map();
  for (const item of rawReviews) {
    if (!item || typeof item !== "object") continue;
    const placeId = typeof item.placeId === "string" ? item.placeId.trim() : "";
    const text = typeof item.text === "string" ? item.text.trim().slice(0, 500) : "";
    if (!VALID_SYNC_PLACE_IDS.has(placeId) || !text) continue;
    const name = typeof item.name === "string" && item.name.trim() ? item.name.trim().slice(0, 32) : "Путешественник";
    const ratingNum = Number(item.rating);
    const rating = Number.isFinite(ratingNum) ? Math.max(1, Math.min(5, Math.round(ratingNum))) : 5;
    const dateRaw = typeof item.date === "string" ? item.date.trim().slice(0, 40) : "";
    const parsedDateMs = dateRaw ? Date.parse(dateRaw) : NaN;
    const updatedAtNum = Number(item.updatedAt);
    const updatedAt = Number.isFinite(updatedAtNum) && updatedAtNum > 0
      ? updatedAtNum
      : (Number.isFinite(parsedDateMs) && parsedDateMs > 0 ? parsedDateMs : Date.now());
    const date = dateRaw || new Date(updatedAt).toISOString();
    const id = typeof item.id === "string" && item.id.trim()
      ? item.id.trim().slice(0, 64)
      : `${placeId}:${text.toLowerCase().slice(0, 48)}`;
    const key = `${placeId}:${text.toLowerCase()}`;
    const prev = dedup.get(key);
    if (!prev || updatedAt >= prev.updatedAt) {
      dedup.set(key, {
        id,
        placeId,
        name,
        rating,
        text,
        date,
        updatedAt,
        mine: Boolean(item.mine || prev?.mine)
      });
    }
  }
  return Array.from(dedup.values())
    .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0))
    .slice(0, 30);
}

function sanitizeRoutePlan(rawPlan) {
  if (!rawPlan || typeof rawPlan !== "object" || Array.isArray(rawPlan)) return null;
  const updatedAtNum = Number(rawPlan.updatedAt);
  const stops = sanitizePlaceIdArray(rawPlan.stops);
  const rawOrigin = typeof rawPlan.origin === "string" ? rawPlan.origin.trim() : "minsk";
  const origin = rawOrigin === "me" || VALID_SYNC_PLACE_IDS.has(rawOrigin) ? rawOrigin : "minsk";
  const mode = rawPlan.mode === "custom" ? "custom" : "preset";
  const presetId = typeof rawPlan.presetId === "string" ? rawPlan.presetId.trim().slice(0, 32) : "";
  if (!stops.length && mode !== "custom") return null;
  return {
    mode,
    ...(presetId ? { presetId } : {}),
    origin,
    stops,
    updatedAt: Number.isFinite(updatedAtNum) && updatedAtNum > 0 ? updatedAtNum : 0
  };
}

function sanitizeQuizStats(rawStats) {
  if (!rawStats || typeof rawStats !== "object" || Array.isArray(rawStats)) return null;
  const score = Math.max(0, Math.round(Number(rawStats.score) || 0));
  const answered = Math.max(0, Math.round(Number(rawStats.answered) || 0));
  const correct = Math.max(0, Math.round(Number(rawStats.correct) || 0));
  const streak = Math.max(0, Math.round(Number(rawStats.streak) || 0));
  const updatedAt = Number(rawStats.updatedAt);
  return {
    score,
    answered,
    correct,
    streak,
    updatedAt: Number.isFinite(updatedAt) && updatedAt > 0 ? updatedAt : 0
  };
}

function sanitizeSyncState(raw = {}) {
  const active = typeof raw?.activeCreatureId === "string" && VALID_SYNC_CREATURE_IDS.has(raw.activeCreatureId.trim())
    ? raw.activeCreatureId.trim()
    : "stonewatch";
  const travelerName = typeof raw?.travelerName === "string" ? raw.travelerName.trim().slice(0, 32) : "";
  const travelerNameUpdatedAtNum = Number(raw?.travelerNameUpdatedAt);
  const updatedAtNum = Number(raw?.updatedAt);
  const updatedAt = Number.isFinite(updatedAtNum) && updatedAtNum > 0 ? updatedAtNum : 0;
  const favClearAtNum = Number(raw?.favClearAt);
  const favClearAt = Number.isFinite(favClearAtNum) && favClearAtNum > 0 ? favClearAtNum : 0;
  const hasExplicitFavSync = Boolean(raw?.favSync && typeof raw.favSync === "object" && !Array.isArray(raw.favSync) && Object.keys(raw.favSync).length > 0);
  const favSync = sanitizeFavSyncMap(raw?.favSync, raw?.favorites, hasExplicitFavSync ? (updatedAt || 1) : 1);
  const favorites = deriveFavoritesFromFavSync(favSync, favClearAt);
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
  const eventReminders = typeof raw?.eventReminders === "boolean" ? raw.eventReminders : true;
  return {
    visited: sanitizePlaceIdArray(raw?.visited),
    verified: sanitizePlaceIdArray(raw?.verified),
    favorites,
    favSync,
    favClearAt,
    activeCreatureId: active,
    travelerName,
    travelerNameUpdatedAt: Number.isFinite(travelerNameUpdatedAtNum) && travelerNameUpdatedAtNum > 0 ? travelerNameUpdatedAtNum : 0,
    detailBingo: cleanBingo,
    activeAccessory,
    activeMood,
    eventReminders,
    reviews: sanitizeSyncReviews(raw?.reviews),
    routePlan: sanitizeRoutePlan(raw?.routePlan),
    quizStats: sanitizeQuizStats(raw?.quizStats),
    updatedAt
  };
}

function mergeCloudSyncPayloads(existing = {}, incoming = {}) {
  const prev = sanitizeSyncState(existing);
  const next = sanitizeSyncState(incoming);
  const union = (a, b) => [...new Set([...a, ...b])];
  const hasPrev = Boolean(
    prev.visited.length ||
    prev.verified.length ||
    prev.favorites.length ||
    Object.keys(prev.favSync).length ||
    Object.keys(prev.detailBingo).length ||
    prev.reviews.length ||
    prev.routePlan ||
    prev.updatedAt > 0
  );
  const pickNewer = !hasPrev || next.updatedAt === 0 || next.updatedAt >= prev.updatedAt;

  const mergedFavClearAt = Math.max(prev.favClearAt || 0, next.favClearAt || 0);
  const mergedFavSync = { ...prev.favSync };
  for (const [pid, nextEntry] of Object.entries(next.favSync)) {
    const prevEntry = mergedFavSync[pid];
    if (!prevEntry || nextEntry.ts >= prevEntry.ts) {
      mergedFavSync[pid] = { on: Boolean(nextEntry.on), ts: nextEntry.ts };
    }
  }
  for (const [pid, entry] of Object.entries(mergedFavSync)) {
    if (entry.ts <= mergedFavClearAt) {
      mergedFavSync[pid] = { on: false, ts: mergedFavClearAt };
    }
  }
  const mergedFavorites = deriveFavoritesFromFavSync(mergedFavSync, mergedFavClearAt);

  const mergedBingo = { ...prev.detailBingo };
  for (const [pid, arr] of Object.entries(next.detailBingo)) {
    mergedBingo[pid] = [...new Set([...(mergedBingo[pid] || []), ...arr])];
  }

  const mergedReviews = sanitizeSyncReviews([...prev.reviews, ...next.reviews]);

  let mergedRoutePlan = prev.routePlan || null;
  if (next.routePlan && (!mergedRoutePlan || (next.routePlan.updatedAt || 0) >= (mergedRoutePlan.updatedAt || 0))) {
    mergedRoutePlan = next.routePlan;
  }

  const prevNameTs = prev.travelerNameUpdatedAt || (prev.travelerName ? prev.updatedAt : 0);
  const nextNameTs = next.travelerNameUpdatedAt || (next.travelerName ? next.updatedAt : 0);
  const isDefaultName = (v) => !v || /^путешественник$/i.test(v.trim());
  let mergedName = prev.travelerName || next.travelerName || "";
  if (!isDefaultName(next.travelerName) && (isDefaultName(prev.travelerName) || nextNameTs >= prevNameTs)) {
    mergedName = next.travelerName;
  } else if (!isDefaultName(prev.travelerName)) {
    mergedName = prev.travelerName;
  }
  const mergedNameTs = Math.max(prevNameTs || 0, nextNameTs || 0);

  let mergedQuizStats = prev.quizStats || next.quizStats || null;
  if (prev.quizStats && next.quizStats) {
    mergedQuizStats = {
      score: Math.max(prev.quizStats.score, next.quizStats.score),
      answered: Math.max(prev.quizStats.answered, next.quizStats.answered),
      correct: Math.max(prev.quizStats.correct, next.quizStats.correct),
      streak: (next.quizStats.updatedAt >= prev.quizStats.updatedAt) ? next.quizStats.streak : prev.quizStats.streak,
      updatedAt: Math.max(prev.quizStats.updatedAt, next.quizStats.updatedAt)
    };
  }

  const hasAccField = incoming && typeof incoming === "object" && Object.prototype.hasOwnProperty.call(incoming, "activeAccessory");
  const hasMoodField = incoming && typeof incoming === "object" && Object.prototype.hasOwnProperty.call(incoming, "activeMood");

  return {
    visited: union(prev.visited, next.visited),
    verified: union(prev.verified, next.verified),
    favorites: mergedFavorites,
    favSync: mergedFavSync,
    favClearAt: mergedFavClearAt,
    activeCreatureId: pickNewer ? (next.activeCreatureId || prev.activeCreatureId) : (prev.activeCreatureId || next.activeCreatureId),
    travelerName: mergedName,
    travelerNameUpdatedAt: mergedNameTs,
    detailBingo: mergedBingo,
    activeAccessory: pickNewer ? (hasAccField ? next.activeAccessory : prev.activeAccessory) : prev.activeAccessory,
    activeMood: pickNewer ? (hasMoodField ? next.activeMood : prev.activeMood) : prev.activeMood,
    eventReminders: Boolean(pickNewer ? (incoming.eventReminders !== undefined ? next.eventReminders : prev.eventReminders) : (prev.eventReminders || next.eventReminders)),
    reviews: mergedReviews,
    routePlan: mergedRoutePlan,
    quizStats: mergedQuizStats,
    updatedAt: Math.max(prev.updatedAt || 0, next.updatedAt || 0, Date.now())
  };
}

async function readCloudSyncState(env, keyHash) {
  const kv = getSyncKv(env);
  if (kv && typeof kv.get === "function") {
    try {
      const parsed = await kv.get(`sync/${keyHash}`, "json").catch(async () => {
        const raw = await kv.get(`sync/${keyHash}`);
        return raw ? JSON.parse(raw) : null;
      });
      if (parsed && typeof parsed === "object") return sanitizeSyncState(parsed);
    } catch {}
  }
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
  const kv = getSyncKv(env);
  if (kv && typeof kv.put === "function") {
    tasks.push(
      kv.put(`sync/${keyHash}`, serialized, { expirationTtl: 15552000 }).catch(() => {})
    );
  }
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
    const normalizedUrl = normalizeWikimediaUrl(rawUrl, preferWidth);
    const parsed = new URL(normalizedUrl);
    if (!ALLOWED_REFERENCE_HOSTS.has(parsed.hostname)) return null;
    const res = await fetch(parsed.toString(), {
      headers: {
        "User-Agent": "BelarusTravelGuide/1.0 (https://alexandrpolish666-netizen.github.io/belarus-travel-site/)",
        Accept: "image/*"
      },
      redirect: "follow",
      signal: AbortSignal.timeout(6500)
    });
    if (!res.ok) return null;
    const ct = (res.headers.get("content-type") || "").toLowerCase();
    if (ct && !ct.startsWith("image/")) return null;
    const blob = await res.blob();
    return blob.size > 512 && blob.size < 4 * 1024 * 1024 ? blob : null;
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
  GEMINI_CHAT_MODEL,
  "gemini-3.8-flash",
  "gemini-3.1-flash-lite",
  "gemini-3.5-flash-lite",
  "gemini-2.5-flash"
];

async function callGeminiHydrogen(apiKey, systemPrompt, userParts) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return { text: "", error: "GEMINI_API_KEY missing" };
  let lastError = "Gemini unavailable";
  for (const model of GEMINI_CHAT_FALLBACKS) {
    try {
      const generationConfig = model === GEMINI_CHAT_MODEL
        ? { thinkingConfig: { thinkingLevel: "LOW" } }
        : undefined;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: userParts }],
            ...(generationConfig ? { generationConfig } : {})
          }),
          signal: AbortSignal.timeout(15000)
        }
      );
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const apiMsg = typeof data?.error?.message === "string" ? data.error.message.slice(0, 90) : "";
        lastError = `Gemini HTTP ${res.status}${apiMsg ? `: ${apiMsg}` : ""}`;
        if (res.status === 401 || res.status === 403 || /API_KEY_INVALID|key not valid/i.test(apiMsg)) {
          return { text: "", error: lastError };
        }
        continue;
      }
      const parts = data?.candidates?.[0]?.content?.parts;
      if (!Array.isArray(parts)) {
        lastError = "Gemini empty candidates";
        continue;
      }
      const text = parts
        .filter((part) => !part?.thought && typeof part?.text === "string")
        .map((part) => part.text)
        .join("")
        .trim();
      if (text) return { text, error: "" };
      lastError = "Gemini empty text";
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Gemini timeout";
    }
  }
  return { text: "", error: lastError };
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
  for (const model of [CHAT_MODEL_FAST, CHAT_MODEL_FALLBACK]) {
    try {
      const res = await ai.run(model, { messages, max_tokens: maxTokens, temperature });
      const text = typeof res?.response === "string" ? res.response.trim() : "";
      if (text) return text;
    } catch {}
  }
  return "";
}

const GEMINI_NANO_BANANA_MODELS = [
  "gemini-3.1-flash-lite-image",
  "gemini-nano-banana-2.1",
  "gemini-3-pro-image",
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

const CHATTERBOX_LANGS = new Set([
  "ar", "da", "de", "el", "en", "es", "fi", "fr", "he", "hi", "it", "ja", "ko",
  "ms", "nl", "no", "pl", "pt", "ru", "sv", "sw", "tr", "zh"
]);

async function synthesizeHumanTts(env, rawText, rawLang = "ru", rawLangName = "") {
  const rawClean = String(rawLang || "ru").trim();
  const targetLang = rawClean.split("-")[0].toLowerCase() || "ru";
  const gttsLang =
    targetLang === "zh"
      ? (/tw|hant/i.test(rawClean) ? "zh-TW" : "zh-CN")
      : targetLang === "tl"
        ? "fil"
        : targetLang;
  const langLabel = String(rawLangName || "").trim() || rawClean || targetLang;
  const cleanText = String(rawText || "")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[*_`#<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2200);
  if (!cleanText) return null;

  // 1. Google Gemini Native Human TTS (gemini-3.8-flash-lite-tts -> gemini-2.5-flash-preview-tts)
  const cleanKey = typeof env?.GEMINI_API_KEY === "string" ? env.GEMINI_API_KEY.trim() : "";
  if (cleanKey) {
    const langHint =
      targetLang === "ru"
        ? "in natural Russian"
        : targetLang === "be"
          ? "in natural literary Belarusian (на беларускай мове)"
          : `in natural ${langLabel} (${rawClean})`;
    const ttsCandidates = [
      {
        model: "gemini-3.8-flash-lite-tts",
        parts: [{
          text: cleanText,
          speechMetadata: { style: `Warm, natural female tour guide voice speaking ${langHint}` }
        }],
        voiceName: "Kore"
      },
      {
        model: "gemini-2.5-flash-preview-tts",
        parts: [{ text: `Read aloud warmly and naturally ${langHint}:\n${cleanText}` }],
        voiceName: "Aoede"
      }
    ];
    for (const candidate of ttsCandidates) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(candidate.model)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              contents: [{ role: "user", parts: candidate.parts }],
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: {
                  voiceConfig: { prebuiltVoiceConfig: { voiceName: candidate.voiceName } }
                }
              }
            }),
            signal: AbortSignal.timeout(14000)
          }
        );
        if (!res.ok) continue;
        const data = await res.json().catch(() => null);
        const parts = data?.candidates?.[0]?.content?.parts || [];
        const audioPart = parts.find((p) => p?.inlineData?.data);
        if (audioPart?.inlineData?.data) {
          const rawBytes = base64ToUint8Array(audioPart.inlineData.data);
          if (rawBytes.byteLength > 256) {
            const wrapped = wrapPcmL16ToWav(rawBytes, audioPart.inlineData.mimeType || "audio/L16;rate=24000");
            return {
              bytes: wrapped.bytes,
              mimeType: wrapped.mimeType,
              provider: `Gemini Human TTS · ${candidate.voiceName}`
            };
          }
        }
      } catch {}
    }
  }

  // 2. ResembleAI Chatterbox Multilingual Neural Voice Clone (only for supported 23 languages)
  if (CHATTERBOX_LANGS.has(targetLang)) {
    try {
      const shortSpeak = cleanText.slice(0, 420);
      const cbHost = "https://resembleai-chatterbox-multilingual-tts.hf.space";
      let audioRef = null;
      try {
        const refMp3Res = await fetch("https://alexandrpolish666-netizen.github.io/belarus-travel-site/audio/alisa-welcome.mp3", {
          signal: AbortSignal.timeout(4500)
        });
        if (refMp3Res.ok) {
          const fd = new FormData();
          fd.append("files", await refMp3Res.blob(), "alisa.mp3");
          const up = await fetch(`${cbHost}/gradio_api/upload`, { method: "POST", body: fd, signal: AbortSignal.timeout(5000) });
          const upPaths = up.ok ? await up.json().catch(() => null) : null;
          if (Array.isArray(upPaths) && upPaths[0]) {
            audioRef = {
              path: upPaths[0],
              url: `${cbHost}/gradio_api/file=${String(upPaths[0]).replace(/^\/+/, "")}`,
              orig_name: "alisa.mp3",
              mime_type: "audio/mpeg",
              meta: { _type: "gradio.FileData" }
            };
          }
        }
      } catch {}
      if (audioRef) {
        const postRes = await fetch(`${cbHost}/gradio_api/call/generate_tts_audio`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ data: [shortSpeak, targetLang, audioRef, 0.45, 0.75, 0, 0.5] }),
          signal: AbortSignal.timeout(5500)
        });
        if (postRes.ok) {
          const postJson = await postRes.json().catch(() => null);
          if (postJson?.event_id) {
            const sseRes = await fetch(`${cbHost}/gradio_api/call/generate_tts_audio/${encodeURIComponent(postJson.event_id)}`, {
              headers: { Accept: "text/event-stream" },
              signal: AbortSignal.timeout(15000)
            });
            if (sseRes.ok) {
              const events = parseGradioEvents(await sseRes.text());
              const completeEv = [...events].reverse().find((ev) => ev.event === "complete");
              const outObj = Array.isArray(completeEv?.data) ? completeEv.data[0] : completeEv?.data;
              const outUrl = outObj?.url || (outObj?.path ? `${cbHost}/gradio_api/file=${String(outObj.path).replace(/^\/+/, "")}` : "");
              if (outUrl) {
                const audioRes = await fetch(outUrl, { signal: AbortSignal.timeout(8000) });
                if (audioRes.ok) {
                  const wavBytes = new Uint8Array(await audioRes.arrayBuffer());
                  if (wavBytes.byteLength > 512) {
                    return { bytes: wavBytes, mimeType: "audio/wav", provider: "Chatterbox Neural Voice (Alice)" };
                  }
                }
              }
            }
          }
        }
      }
    } catch {}
  }

  // 3. Reliable Cloud MP3 fallback (Google Translate TTS)
  try {
    const chunks = splitSpeechChunks(cleanText, 175);
    const tryGttsLang = async (tlCode) => {
      const bufs = [];
      for (const part of chunks) {
        const ttsRes = await fetch(
          `https://translate.google.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(tlCode)}&client=tw-ob&q=${encodeURIComponent(part)}`,
          { headers: { "User-Agent": "Mozilla/5.0", Accept: "audio/mpeg,audio/*" }, signal: AbortSignal.timeout(5000) }
        );
        if (ttsRes.ok) {
          const arr = new Uint8Array(await ttsRes.arrayBuffer());
          if (arr.byteLength > 128) bufs.push(arr);
        }
      }
      if (!bufs.length) return null;
      const total = bufs.reduce((s, b) => s + b.byteLength, 0);
      const merged = new Uint8Array(total);
      let off = 0;
      for (const b of bufs) { merged.set(b, off); off += b.byteLength; }
      return { bytes: merged, mimeType: "audio/mpeg", provider: `Google Cloud TTS (${tlCode})` };
    };
    const primaryGtts = await tryGttsLang(gttsLang);
    if (primaryGtts) return primaryGtts;
    if (targetLang === "be") {
      const fallbackBe = await tryGttsLang("ru");
      if (fallbackBe) return fallbackBe;
    }
  } catch {}

  return null;
}

async function translateTextsWithWorker(env, texts, targetLang, targetLangName = "") {
  const list = Array.isArray(texts)
    ? texts.map((s) => String(s || "").trim()).filter(Boolean).slice(0, 40)
    : [];
  if (!list.length || !targetLang || targetLang === "ru") return {};
  const translations = {};
  const langDesc = targetLangName ? `${targetLangName} (${targetLang})` : targetLang;

  const parseJsonMap = (rawText, sourceList) => {
    try {
      const rawJson = String(rawText || "").replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
      const firstBrace = rawJson.indexOf("{");
      const lastBrace = rawJson.lastIndexOf("}");
      const slice = firstBrace >= 0 && lastBrace > firstBrace ? rawJson.slice(firstBrace, lastBrace + 1) : rawJson;
      const parsed = JSON.parse(slice);
      if (parsed && typeof parsed === "object") {
        sourceList.forEach((orig, idx) => {
          const val = parsed[orig] || parsed[String(idx + 1)];
          if (typeof val === "string" && val.trim()) translations[orig] = val.trim();
        });
      }
    } catch {}
  };

  if (env?.GEMINI_API_KEY) {
    const numbered = list.map((t, i) => `${i + 1}. ${t}`).join("\n");
    const sys = `Translate each numbered Russian UI phrase into ${langDesc}. Preserve emoji, punctuation, and meaning naturally. Return ONLY a JSON object mapping exact original strings (or 1-based index numbers) to translated strings.`;
    const gemRes = await callGeminiHydrogen(env.GEMINI_API_KEY, sys, [{ text: numbered }]);
    if (gemRes.text) {
      parseJsonMap(gemRes.text, list);
      if (Object.keys(translations).length >= list.length) return translations;
    }
  }

  const remainingForLlama = list.filter((s) => !translations[s]);
  if (remainingForLlama.length && env?.AI && typeof env.AI.run === "function") {
    const numbered = remainingForLlama.map((t, i) => `${i + 1}. ${t}`).join("\n");
    const sys = `Translate each numbered Russian UI phrase into ${langDesc}. Keep emoji and punctuation. Return ONLY valid JSON mapping 1-based index strings ("1", "2", ...) to translated strings.`;
    const llamaRaw = await runChatModel(env.AI, [
      { role: "system", content: sys },
      { role: "user", content: numbered }
    ], 1600, 0.15);
    if (llamaRaw) parseJsonMap(llamaRaw, remainingForLlama);
  }

  const remainingForM2M = list.filter((s) => !translations[s]);
  if (remainingForM2M.length && env?.AI && typeof env.AI.run === "function") {
    const rawLower = String(targetLang || "").toLowerCase();
    const shortLang =
      rawLower === "zh-cn" || rawLower === "zh-tw"
        ? "zh"
        : rawLower === "fil" || rawLower === "tl"
          ? "tl"
          : rawLower.split("-")[0];
    for (let i = 0; i < remainingForM2M.length; i += 8) {
      const batch = remainingForM2M.slice(i, i + 8);
      await Promise.all(
        batch.map(async (src) => {
          try {
            const m2m = await env.AI.run("@cf/meta/m2m100-1.2b", {
              text: src.slice(0, 400),
              source_lang: "russian",
              target_lang: shortLang,
            });
            const out = typeof m2m?.translated_text === "string" ? m2m.translated_text.trim() : "";
            if (out) translations[src] = out;
          } catch {}
        })
      );
    }
  }

  return translations;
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

async function callG4fProxyImage(apiUrl, apiKey, prompt) {
  const cleanBase = typeof apiUrl === "string" ? apiUrl.trim().replace(/\/+$/, "") : "";
  if (!cleanBase || !/^https?:\/\//i.test(cleanBase)) return null;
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

const DEFAULT_ALLOWED_ORIGINS = "https://alexandrpolish666-netizen.github.io,http://localhost:3000,http://127.0.0.1:8765,https://web.telegram.org,https://webk.telegram.org,https://webz.telegram.org";

export default {
  async fetch(request, env, ctx) {
    const origin = request.headers.get("Origin") || "";
    const allowedList = (env.ALLOWED_ORIGINS || DEFAULT_ALLOWED_ORIGINS).split(",").map((s) => s.trim()).filter(Boolean);
    const allowedOrigin = allowedList.includes(origin) ? origin : "";
    if (request.method === "OPTIONS") {
      return allowedOrigin
        ? new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": allowedOrigin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" } })
        : jsonResponse({ error: "Этот сайт не разрешён для Worker." }, 403);
    }
    if (request.method !== "POST") return jsonResponse({ error: "Метод не поддерживается." }, 405, allowedOrigin);
    if (!allowedOrigin) return jsonResponse({ error: "Этот сайт не разрешён для Worker." }, 403);

    let body;
    try { body = await request.json(); } catch { return jsonResponse({ error: "Некорректный JSON." }, 400, allowedOrigin); }

    if (body?.mode === "health") {
      const hasKv = Boolean(getSyncKv(env));
      const hasR2 = Boolean(getR2Bucket(env));
      return jsonResponse({
        ok: true,
        hasAi: Boolean(env?.AI && typeof env.AI.run === "function"),
        hasGemini: Boolean(env?.GEMINI_API_KEY),
        hasKv,
        hasR2,
        hasPersistentSyncStorage: hasKv || hasR2,
        supportsVerifyVisit: Boolean(env?.GEMINI_API_KEY || (env?.AI && typeof env.AI.run === "function")),
        supportsCloudSync: Boolean(hasKv || hasR2 || (typeof caches !== "undefined" && caches.default))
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

    if (body?.mode === "sync-push" || body?.mode === "sync-pull") {
      const syncKey = normalizeSyncKey(body?.syncKey);
      if (!syncKey) return jsonResponse({ error: "Некорректный syncKey." }, 400, allowedOrigin);
      const persisted = Boolean(getSyncKv(env) || getR2Bucket(env));
      const keyHash = await sha256Hex(`sync:${syncKey}`);
      const existing = await readCloudSyncState(env, keyHash);
      if (body.mode === "sync-pull") {
        return jsonResponse({
          ok: true,
          found: Boolean(existing),
          persisted,
          state: existing || sanitizeSyncState({})
        }, 200, allowedOrigin);
      }
      const merged = mergeCloudSyncPayloads(existing || {}, body?.payload || body?.state || {});
      const saved = await writeCloudSyncState(env, ctx, keyHash, merged);
      return jsonResponse({
        ok: true,
        persisted,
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

    if (body?.mode === "translate") {
      const targetLang = typeof body?.targetLang === "string" ? body.targetLang.trim().slice(0, 16) : "";
      if (!targetLang) return jsonResponse({ error: "Не указан targetLang." }, 400, allowedOrigin);
      const translations = await translateTextsWithWorker(env, body?.texts, targetLang, body?.targetLangName || "");
      return jsonResponse({ ok: true, targetLang, translations }, 200, allowedOrigin);
    }

    if (body?.mode === "tts") {
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (!text || text.length > 3000) return jsonResponse({ error: "Текст озвучки должен быть 1–3000 символов." }, 400, allowedOrigin);
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      if (env.IMAGE_RATE_LIMIT) {
        const limitCheck = await env.IMAGE_RATE_LIMIT.limit({ key: "tts:" + ip });
        if (!limitCheck.success) return jsonResponse({ error: "Лимит озвучки. Попробуйте через минуту." }, 429, allowedOrigin);
      }
      try {
        const synthesized = await synthesizeHumanTts(env, text, body?.lang || "ru", body?.langName || "");
        if (!synthesized?.bytes?.byteLength) {
          return jsonResponse({ error: "Сервис озвучки временно недоступен." }, 502, allowedOrigin);
        }
        return new Response(synthesized.bytes, {
          status: 200,
          headers: {
            "Content-Type": synthesized.mimeType || "audio/wav",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "X-TTS-Provider": synthesized.provider || "Human Neural TTS",
            "Access-Control-Expose-Headers": "X-TTS-Provider",
            "Access-Control-Allow-Origin": allowedOrigin,
            Vary: "Origin"
          }
        });
      } catch {
        return jsonResponse({ error: "Сервис озвучки временно недоступен." }, 502, allowedOrigin);
      }
    }

    const promptInput = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (body?.mode === "chat") {
      if (!promptInput || promptInput.length > 1400) return jsonResponse({ error: "Вопрос должен содержать от 1 до 1400 символов." }, 400, allowedOrigin);
      const chatLang = typeof body?.lang === "string" ? body.lang.trim() : "ru";
      const chatLangName = typeof body?.langName === "string" ? body.langName.trim() : "";
      const replyLangInstruction =
        chatLang === "be"
          ? "CRITICAL: Reply strictly in literary Belarusian language (адказвай выключна на беларускай мове), even if context notes are in Russian."
          : chatLang === "ru"
            ? "Отвечай по-русски."
            : `CRITICAL: Reply strictly and completely in ${chatLangName || chatLang} (${chatLang}). Even if background landmark notes are in Russian, translate everything and respond ONLY in ${chatLangName || chatLang}.`;
      const aliceSystemPrompt = `You are Alice (Алиса), a friendly young heritage guide to Belarus, its castles, churches, and nature. ${replyLangInstruction} Keep answers lively, clear, and concise (2-4 sentences) with zero invented facts.`;
      const geminiResult = await callGeminiHydrogen(
        env.GEMINI_API_KEY,
        aliceSystemPrompt,
        [{ text: promptInput }]
      );
      if (geminiResult.text) {
        return jsonResponse({ text: geminiResult.text, modelUsed: GEMINI_CHAT_MODEL }, 200, allowedOrigin);
      }

      const llamaText = await runChatModel(env.AI, [
        { role: "system", content: aliceSystemPrompt },
        { role: "user", content: promptInput }
      ], 260, 0.35);
      return llamaText
        ? jsonResponse({ text: llamaText, modelUsed: CHAT_MODEL_FAST }, 200, allowedOrigin)
        : jsonResponse({ error: geminiResult.error ? `Сервис Алисы временно недоступен (${geminiResult.error}).` : "Сервис Алисы временно недоступен." }, 502, allowedOrigin);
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
      const translated = await runChatModel(env.AI, [
        { role: "system", content: "Translate and enrich the Russian image request into one accurate, photorealistic English prompt (25-45 words). Preserve exact landmarks, uniforms, animals, season, and style. End with 'no text, no watermark'. Return only the English prompt." },
        { role: "user", content: userWithFacts }
      ], 180, 0.2);
      if (translated && translated.length <= MAX_PROMPT_LENGTH) {
        return jsonResponse({ prompt: translated.replace(/^["'«]+|["'»]+$/g, "").trim(), modelUsed: CHAT_MODEL_FAST, usedReferencePhoto: false }, 200, allowedOrigin);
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
          const translated = await runChatModel(env.AI, [
            { role: "system", content: "Translate and enrich the Russian image request into one accurate, photorealistic English prompt (25-45 words) for FLUX. Preserve exact landmarks, uniforms, animals, season, and style. End with 'no text, no watermark'. Return only the English prompt." },
            { role: "user", content: userWithFacts }
          ], 180, 0.2);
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

      // 1B. Neuron-efficient Workers AI FLUX.2 Klein 4B (~75/day free!) -> fallback 9B when refBlob exists
      if (!base64 && refBlob && !lightweightMode) {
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
      if (!base64 && lightweightMode && env?.AI && typeof env.AI.run === "function") {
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
          base64 = "";
        }

        if (!base64) {
          try {
            const lightningEco = await env.AI.run(MODEL_SDXL_LIGHTNING, { prompt: finalPrompt, width: 768, height: 576 });
            base64 = await resultToBase64(lightningEco);
            if (base64) {
              modelUsed = MODEL_SDXL_LIGHTNING;
              usedReferencePhoto = false;
            }
          } catch (err) {
            lastAiError = err instanceof Error ? err.message : lastAiError;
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

      // 4. Economical Workers AI text2img: FLUX.2 Klein 4B (~75/day) -> FLUX.1 Schnell (4 steps, ~55-130/day) -> SDXL-Lightning (~100+/day) -> Dreamshaper 8 LCM (~300+/day) -> FLUX.2 Klein 9B -> Phoenix
      if (!base64) {
        try {
          base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_4B, finalPrompt, 1024, 768, null);
          if (base64) {
            modelUsed = MODEL_FLUX2_4B;
            usedReferencePhoto = false;
          }
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          base64 = "";
        }
      }

      if (!base64) {
        try {
          const schnell = await env.AI.run(MODEL_SCHNELL, { prompt: finalPrompt, steps: 4 });
          base64 = await resultToBase64(schnell);
          if (base64) modelUsed = MODEL_SCHNELL;
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          base64 = "";
        }
      }

      if (!base64) {
        try {
          const lightning = await env.AI.run(MODEL_SDXL_LIGHTNING, { prompt: finalPrompt });
          base64 = await resultToBase64(lightning);
          if (base64) modelUsed = MODEL_SDXL_LIGHTNING;
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          base64 = "";
        }
      }

      if (!base64) {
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
          base64 = "";
        }
      }

      if (!base64 && !refBlob) {
        try {
          base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_9B, finalPrompt, 1024, 768, null);
          if (base64) {
            modelUsed = MODEL_FLUX2_9B;
            usedReferencePhoto = false;
          }
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : String(err || "");
          base64 = "";
        }
      }

      if (!base64) {
        try {
          const phoenix = await env.AI.run(MODEL_PHOENIX, { prompt: finalPrompt, width: 1024, height: 768, num_steps: 20 });
          base64 = await resultToBase64(phoenix);
          if (base64) modelUsed = MODEL_PHOENIX;
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          base64 = "";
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
        const isDailyNeuronsLimit = /neurons|daily.*limit|allocation|limit reached|exceeded.*quota|4006|quota/i.test(lastAiError);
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
