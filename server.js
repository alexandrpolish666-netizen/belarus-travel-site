import express from "express";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

let _ttsAiClient = null;
let _ttsAiKey = "";
function getGeminiTtsClient() {
  const gemKey = String(process.env.GEMINI_API_KEY || "").trim();
  if (!gemKey) return null;
  if (!_ttsAiClient || _ttsAiKey !== gemKey) {
    _ttsAiKey = gemKey;
    _ttsAiClient = new GoogleGenAI({
      apiKey: gemKey,
      apiVersion: "v1beta",
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return _ttsAiClient;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const WORKER_UPSTREAM_URL =
  (process.env.ALICE_WORKER_URL || "").trim() ||
  "https://belarus-guide-image.alexandrpolish666.workers.dev";

function collectArchiveFiles() {
  const dir = path.join(__dirname, "archive");
  if (!fs.existsSync(dir)) return [];
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".jpg") || f.endsWith(".png") || f.endsWith(".webp"))
      .map((f) => `archive/${f}`);
  } catch {
    return [];
  }
}

const UPDATED_FILES = [
  "index.html",
  "site-polish.css",
  "i18n.css",
  "travel-enhancements.js",
  "travel-enhancements.css",
  "travel-companion-ui.css",
  "real-road-routing.js",
  "voice-tts.js",
  "alice-ai.js",
  "guide.js",
  "bison-guide.js",
  "i18n-dicts.js",
  "i18n-data.js",
  "i18n.js",
  "export-drawer.js",
  "sw.js",
  "server.js",
  "bot.mjs",
  "cloudflare-worker/src/index.js",
  "cloudflare-worker/index.js",
  "cloudflare-worker-index.js",
  ...collectArchiveFiles(),
];

const CORE_SITE_FILES = [
  "index.html",
  "travel-enhancements.js",
  "travel-enhancements.css",
  "travel-companion-ui.js",
  "travel-companion-ui.css",
  "site-polish.css",
  "real-road-routing.js",
  "route-geometries.js",
  "i18n-dicts.js",
  "i18n.js",
  "i18n.css",
  "alice-ai.js",
  "export-drawer.js",
  "guide.js",
  "guide.css",
  "bison-guide.js",
  "bison-guide.css",
  "voice-tts.js",
  "image-config.js",
  "telegram-miniapp.js",
  "telegram-miniapp.css",
  "firebase-config.js",
  "belarus-fallback.svg",
  "alisa-avatar.jpg",
  "alisa-avatar.png",
  "manifest.webmanifest",
  "sw.js",
  "icon.svg",
  "apple-touch-icon.png",
  "pwa-192x192.png",
  "pwa-512x512.png",
  "pwa-maskable-512x512.png",
  "bot.mjs",
  "server.js",
  "package.json",
  "Dockerfile",
  "cloudflare-worker/src/index.js",
  "cloudflare-worker/wrangler.toml",
  "cloudflare-worker/README.md",
];

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC32_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function toDosTimeDate(date) {
  const yr = Math.max(1980, date.getFullYear());
  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((date.getSeconds() >> 1) & 0x1f);
  const dosDate =
    (((yr - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  return { dosTime, dosDate };
}

export function buildZipBuffer(relPaths, baseDir = __dirname) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;
  let entryCount = 0;

  for (const rel of relPaths) {
    const cleanRel = String(rel || "").replace(/^\/+/, "").replace(/\\/g, "/");
    const abs = path.resolve(baseDir, cleanRel);
    if (!abs.startsWith(baseDir + path.sep) || !fs.existsSync(abs)) continue;
    const stat = fs.statSync(abs);
    if (!stat.isFile()) continue;

    const rawData = fs.readFileSync(abs);
    const compressedData = rawData.length > 0 ? zlib.deflateRawSync(rawData, { level: 6 }) : rawData;
    const useDeflate = compressedData.length > 0 && compressedData.length < rawData.length;
    const payload = useDeflate ? compressedData : rawData;
    const method = useDeflate ? 8 : 0;

    const nameBuf = Buffer.from(cleanRel, "utf8");
    const hasNonAscii = /[^\x00-\x7f]/.test(cleanRel);
    const flags = hasNonAscii ? 0x0800 : 0;
    const crc = crc32(rawData);
    const { dosTime, dosDate } = toDosTimeDate(stat.mtime || new Date());

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(flags, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt16LE(dosTime >>> 0, 10);
    localHeader.writeUInt16LE(dosDate >>> 0, 12);
    localHeader.writeUInt32LE(crc >>> 0, 14);
    localHeader.writeUInt32LE(payload.length >>> 0, 18);
    localHeader.writeUInt32LE(rawData.length >>> 0, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, payload);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(flags, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt16LE(dosTime >>> 0, 12);
    centralHeader.writeUInt16LE(dosDate >>> 0, 14);
    centralHeader.writeUInt32LE(crc >>> 0, 16);
    centralHeader.writeUInt32LE(payload.length >>> 0, 20);
    centralHeader.writeUInt32LE(rawData.length >>> 0, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0x20, 38); // DOS archive bit
    centralHeader.writeUInt32LE(offset >>> 0, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length;
    entryCount += 1;
  }

  const centralDir = Buffer.concat(centralChunks);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entryCount, 8);
  endRecord.writeUInt16LE(entryCount, 10);
  endRecord.writeUInt32LE(centralDir.length >>> 0, 12);
  endRecord.writeUInt32LE(offset >>> 0, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, centralDir, endRecord]);
}

function collectMediaAssets() {
  const results = [];
  for (const dirName of ["archive", "audio", "models"]) {
    const rootDir = path.join(__dirname, dirName);
    if (!fs.existsSync(rootDir)) continue;
    const walk = (curDir) => {
      for (const entry of fs.readdirSync(curDir, { withFileTypes: true })) {
        const full = path.join(curDir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (entry.isFile() && !entry.name.startsWith(".")) {
          results.push(path.relative(__dirname, full).replace(/\\/g, "/"));
        }
      }
    };
    walk(rootDir);
  }
  return results;
}

const ALLOWED_DOWNLOAD_FILES = new Set([
  ...UPDATED_FILES,
  ...CORE_SITE_FILES,
  ...collectArchiveFiles(),
]);

const I18N_CACHE_FILE = path.join(__dirname, ".cache", "i18n-translations.json");
const SERVER_I18N_CACHE = new Map();
const MAX_SERVER_CACHE_PER_LANG = 2500;
let i18nSaveTimer = null;

function loadBundledI18nDicts() {
  const dicts = {};
  try {
    const raw = fs.readFileSync(path.join(__dirname, "i18n-dicts.js"), "utf8");
    const marker = "__BELARUS_BUILTIN_I18N = ";
    const start = raw.indexOf(marker);
    const end = raw.lastIndexOf("};");
    if (start !== -1 && end > start) {
      const jsonStr = raw.slice(start + marker.length, end + 1);
      const parsed = JSON.parse(jsonStr);
      if (parsed && typeof parsed === "object") {
        for (const [lang, entries] of Object.entries(parsed)) {
          if (entries && typeof entries === "object") dicts[lang] = entries;
        }
      }
    }
  } catch {}
  return dicts;
}

const BUNDLED_I18N_DICTS = loadBundledI18nDicts();

function loadDiskI18nCache() {
  try {
    if (!fs.existsSync(I18N_CACHE_FILE)) return;
    const parsed = JSON.parse(fs.readFileSync(I18N_CACHE_FILE, "utf8"));
    if (!parsed || typeof parsed !== "object") return;
    for (const [lang, entries] of Object.entries(parsed)) {
      if (!entries || typeof entries !== "object") continue;
      const m = new Map();
      for (const [k, v] of Object.entries(entries)) {
        if (typeof v === "string" && v.trim()) m.set(k, v.trim());
      }
      if (m.size) SERVER_I18N_CACHE.set(lang, m);
    }
  } catch {}
}

loadDiskI18nCache();

function scheduleSaveDiskI18nCache() {
  if (i18nSaveTimer) return;
  i18nSaveTimer = setTimeout(() => {
    i18nSaveTimer = null;
    try {
      fs.mkdirSync(path.dirname(I18N_CACHE_FILE), { recursive: true });
      const out = {};
      for (const [lang, m] of SERVER_I18N_CACHE.entries()) {
        out[lang] = Object.fromEntries(Array.from(m.entries()).slice(-MAX_SERVER_CACHE_PER_LANG));
      }
      fs.writeFileSync(I18N_CACHE_FILE, JSON.stringify(out));
    } catch {}
  }, 1500);
}

function getLangCacheMap(lang) {
  if (!SERVER_I18N_CACHE.has(lang)) SERVER_I18N_CACHE.set(lang, new Map());
  return SERVER_I18N_CACHE.get(lang);
}

function isCyrillicLangCode(lang) {
  const base = String(lang || "ru").split("-")[0].toLowerCase();
  return ["ru", "be", "uk", "bg", "sr", "mk", "kk", "ky", "tg", "mn", "tt"].includes(base);
}

function acceptServerTranslation(src, dst, targetLang) {
  const cleanDst = String(dst || "").trim();
  const cleanSrc = String(src || "").trim();
  if (!cleanDst || /\[\[\[S\s*9\]\]\]/i.test(cleanDst)) return "";
  if (!isCyrillicLangCode(targetLang) && cleanDst.toLowerCase() === cleanSrc.toLowerCase() && /[\u0400-\u04FF]/.test(cleanSrc)) {
    return "";
  }
  const base = String(targetLang || "ru").split("-")[0].toLowerCase();
  if (base === "ru" && !/[\u0400-\u04FF]/.test(cleanSrc) && !/[\u0400-\u04FF]/.test(cleanDst) && cleanDst.toLowerCase() === cleanSrc.toLowerCase()) {
    return "";
  }
  return cleanDst;
}

async function runConcurrentPool(items, concurrency, fn) {
  let cursor = 0;
  const count = Math.min(concurrency, Math.max(1, items.length));
  await Promise.all(
    Array.from({ length: count }, async () => {
      while (cursor < items.length) {
        const i = cursor++;
        await fn(items[i], i);
      }
    }),
  );
}

let googleTranslateBlockedUntil = 0;

async function translateBatchesViaWorker(items, cleanLang, targetLangName, translatedByNorm, batchSize = 10, concurrency = 3, timeoutMs = 24000) {
  if (!items.length) return;
  const workerBatches = [];
  for (let i = 0; i < items.length; i += batchSize) {
    workerBatches.push(items.slice(i, i + batchSize));
  }
  await runConcurrentPool(workerBatches, concurrency, async (batch) => {
    try {
      const beStyleNote =
        cleanLang === "be"
          ? " Use concise, natural, soft modern Belarusian phrasing without Ukrainianisms, Russianisms, or heavy bureaucratic style."
          : "";
      const prompt = `You are a professional translator. Translate the array of strings into ${targetLangName || cleanLang}.${beStyleNote} Return ONLY a valid JSON array of strings in the exact same order and length, nothing else:\n\n${JSON.stringify(batch)}`;
      const upstream = await fetch(WORKER_UPSTREAM_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Origin: "https://alexandrpolish666-netizen.github.io",
        },
        body: JSON.stringify({
          mode: "chat",
          prompt,
          lang: cleanLang,
          langName: String(targetLangName || cleanLang),
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!upstream.ok) return;
      const json = await upstream.json().catch(() => null);
      const text = json?.text || "";
      const match = text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim().match(/\[[\s\S]*\]/);
      const payload = match ? JSON.parse(match[0]) : null;
      if (Array.isArray(payload) && payload.length === batch.length) {
        batch.forEach((src, i) => {
          const acc = acceptServerTranslation(src, payload[i], cleanLang);
          if (acc) translatedByNorm.set(src, acc);
        });
      }
    } catch {}
  });
}

async function translateTextsFast(rawTexts, targetLang, targetLangName = "", sourceLang = "") {
  const list = Array.isArray(rawTexts)
    ? rawTexts.map((t) => String(t ?? "")).filter((t) => t.trim().length > 0)
    : [];
  const cleanLang = String(targetLang || "ru").trim() || "ru";
  const cleanSourceLang = String(sourceLang || "").trim();
  const translations = {};
  const hasForeignLetters = (str) => /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0402-\u040F\u0452-\u045F\u0490-\u0491\u0530-\u05FF\u0600-\u06FF\u0900-\u097F\u0E00-\u0E7F\u10A0-\u10FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(str);
  if (!list.length || (cleanLang === "ru" && (!cleanSourceLang || cleanSourceLang === "ru" || cleanSourceLang === "auto") && !list.some(hasForeignLetters))) {
    for (const t of list) translations[t] = t;
    return { ok: true, targetLang: cleanLang, translations, cached: list.length, translated: 0 };
  }

  const bundled = BUNDLED_I18N_DICTS[cleanLang] || BUNDLED_I18N_DICTS[cleanLang.split("-")[0]] || null;
  const cache = getLangCacheMap(cleanLang);
  const missingNorms = [];
  const missingSet = new Set();
  const inputToNorm = new Map();

  for (const orig of list) {
    const trimmed = orig.trim();
    const normalized = trimmed.replace(/\s+/g, " ");
    inputToNorm.set(orig, normalized);
    const hit = (bundled && (bundled[trimmed] || bundled[normalized])) || cache.get(trimmed) || cache.get(normalized);
    if (hit) {
      translations[orig] = hit;
    } else if (!missingSet.has(normalized)) {
      missingSet.add(normalized);
      missingNorms.push(normalized);
    }
  }

  const cachedCount = list.length - missingNorms.length;
  let newlyTranslated = 0;

  if (missingNorms.length > 0) {
    const gtxTarget = cleanLang === "tl" ? "fil" : cleanLang;
    const gtxSourceRaw = cleanSourceLang || (cleanLang.split("-")[0].toLowerCase() === "ru" ? "auto" : "ru");
    const gtxSource = gtxSourceRaw === "tl" ? "fil" : gtxSourceRaw;
    const translatedByNorm = new Map();
    const retrySingles = [];

    if (Date.now() >= googleTranslateBlockedUntil) {
      const SEP = "\n[[[S9]]]\n";
      const chunks = [];
      let cur = [];
      let chars = 0;
      for (const s of missingNorms) {
        if (cur.length && (chars + s.length > 1600 || cur.length >= 18)) {
          chunks.push(cur);
          cur = [];
          chars = 0;
        }
        cur.push(s);
        chars += s.length + SEP.length;
      }
      if (cur.length) chunks.push(cur);

      await runConcurrentPool(chunks, 5, async (chunk) => {
        if (Date.now() < googleTranslateBlockedUntil) {
          retrySingles.push(...chunk);
          return;
        }
        try {
          const q = chunk.join(SEP);
          const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(gtxSource)}&tl=${encodeURIComponent(gtxTarget)}&q=${encodeURIComponent(q)}`;
          const r = await fetch(url, {
            headers: { Accept: "application/json", "User-Agent": "Mozilla/5.0" },
            signal: AbortSignal.timeout(6000),
          });
          if (r.status === 429 || r.status === 403) {
            googleTranslateBlockedUntil = Date.now() + 5 * 60_000;
            retrySingles.push(...chunk);
            return;
          }
          if (!r.ok) {
            retrySingles.push(...chunk);
            return;
          }
          const ct = (r.headers.get("content-type") || "").toLowerCase();
          if (ct.includes("text/html")) {
            googleTranslateBlockedUntil = Date.now() + 5 * 60_000;
            retrySingles.push(...chunk);
            return;
          }
          const j = await r.json().catch(() => null);
          if (!j) {
            googleTranslateBlockedUntil = Date.now() + 5 * 60_000;
            retrySingles.push(...chunk);
            return;
          }
          const rawOut = Array.isArray(j) && typeof j[0] === "string" ? j[0] : "";
          const parts = chunk.length === 1 ? [rawOut] : rawOut.split(/\s*\[\[\[S\s*9\]\]\]\s*/i);
          if (parts.length === chunk.length) {
            chunk.forEach((src, i) => {
              const acc = acceptServerTranslation(src, parts[i], cleanLang);
              if (acc) translatedByNorm.set(src, acc);
              else retrySingles.push(src);
            });
          } else {
            retrySingles.push(...chunk);
          }
        } catch {
          retrySingles.push(...chunk);
        }
      });
    } else {
      retrySingles.push(...missingNorms);
    }

    if (retrySingles.length > 0) {
      await translateBatchesViaWorker(retrySingles, cleanLang, targetLangName, translatedByNorm, 10, 3, 24000);
      const stillMissing = retrySingles.filter((s) => !translatedByNorm.has(s));
      if (stillMissing.length > 0) {
        await translateBatchesViaWorker(stillMissing, cleanLang, targetLangName, translatedByNorm, 4, 2, 24000);
      }
    }

    if (translatedByNorm.size > 0) {
      for (const [k, v] of translatedByNorm.entries()) {
        cache.set(k, v);
      }
      newlyTranslated = translatedByNorm.size;
      scheduleSaveDiskI18nCache();
    }

    for (const orig of list) {
      if (translations[orig]) continue;
      const norm = inputToNorm.get(orig);
      const val = translatedByNorm.get(norm) || cache.get(norm);
      if (val) translations[orig] = val;
    }
  }

  return {
    ok: true,
    targetLang: cleanLang,
    cached: Math.max(0, cachedCount),
    translated: newlyTranslated,
    translations,
  };
}

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "2mb" }));

app.post("/api/translate", async (req, res) => {
  try {
    const result = await translateTextsFast(req.body?.texts, req.body?.targetLang, req.body?.targetLangName, req.body?.sourceLang);
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(result);
  } catch (err) {
    return res.status(502).json({ error: err instanceof Error ? err.message : "Translation error" });
  }
});

app.get("/api/maps-config", (_req, res) => {
  const googleMapsApiKey = String(
    process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || ""
  ).trim();
  const mapId = String(process.env.GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID").trim() || "DEMO_MAP_ID";
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({ googleMapsApiKey, mapId });
});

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

const SRV_RU_GEN = ["", "первого", "второго", "третьего", "четвёртого", "пятого", "шестого", "седьмого", "восьмого", "девятого", "десятого", "одиннадцатого", "двенадцатого", "тринадцатого", "четырнадцатого", "пятнадцатого", "шестнадцатого", "семнадцатого", "восемнадцатого", "девятнадцатого", "двадцатого", "двадцать первого"];
const SRV_RU_PREP = ["", "первом", "втором", "третьем", "четвёртом", "пятом", "шестом", "седьмом", "восьмом", "девятом", "десятом", "одиннадцатом", "двенадцатом", "тринадцатом", "четырнадцатом", "пятнадцатом", "шестнадцатом", "семнадцатом", "восемнадцатом", "девятнадцатом", "двадцатом", "двадцать первом"];
const SRV_BE_GEN = ["", "першага", "другога", "трэцяга", "чацвёртага", "пятага", "шостага", "сёмага", "восьмага", "дзявятага", "дзясятага", "адзінаццатага", "дванаццатага", "трынаццатага", "чатырнаццатага", "пятнаццатага", "шаснаццатага", "сямнаццатага", "васямнаццатага", "дзевятнаццатага", "дваццатага", "дваццаць першага"];
const SRV_UK_GEN = ["", "першого", "другого", "третього", "четвертого", "п'ятого", "шостого", "сьомого", "восьмого", "дев'ятого", "десятого", "одинадцятого", "дванадцятого", "тринадцятого", "чотирнадцятого", "п'ятнадцятого", "шістнадцятого", "сімнадцятого", "вісімнадцятого", "дев'ятнадцятого", "двадцятого", "двадцять першого"];
const SRV_PL_GEN = ["", "pierwszego", "drugiego", "trzeciego", "czwartego", "piątego", "szóstego", "siódmego", "ósmego", "dziewiątego", "dziesiątego", "jedenastego", "dwunastego", "trzynastego", "czternastego", "piętnastego", "szesnastego", "siedemnastego", "osiemnastego", "dziewiętnastego", "dwudziestego", "dwudziestego pierwszego"];
const SRV_PL_LOC = ["", "pierwszym", "drugim", "trzecim", "czwartym", "piątym", "szóstym", "siódmym", "ósmym", "dziewiątym", "dziesiątym", "jedenastym", "dwunastym", "trzynastym", "czternastym", "piętnastym", "szesnastym", "siedemnastym", "osiemnastym", "dziewiętnastym", "dwudziestym", "dwudziestym pierwszym"];
const SRV_EN_ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth", "twenty-first"];
const SRV_IT_ORD = ["", "primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo", "ottavo", "nono", "decimo", "undicesimo", "dodicesimo", "tredicesimo", "quattordicesimo", "quindicesimo", "sedicesimo", "diciassettesimo", "diciottesimo", "diciannovesimo", "ventesimo", "ventunesimo"];
const SRV_FR_ORD = ["", "premier", "deuxième", "troisième", "quatrième", "cinquième", "sixième", "septième", "huitième", "neuvième", "dixième", "onzième", "douzième", "treizième", "quatorzième", "quinzième", "seizième", "dix-septième", "dix-huitième", "dix-neuvième", "vingtième", "vingt et unième"];
const SRV_ES_ORD = ["", "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo", "undécimo", "duodécimo", "decimotercero", "decimocuarto", "decimoquinto", "decimosexto", "decimoséptimo", "decimoctavo", "decimonoveno", "vigésimo", "vigésimo primero"];

function ordWord(table, n) {
  return n >= 1 && n < table.length && table[n] ? table[n] : String(n);
}

function phonetizeBelarusianForTts(raw) {
  return String(raw || "")
    .replace(/\u0301/g, "")
    .replace(/([бвгджзклмнпрстфхцчш])['’ʼ]([еёюяі])/gi, "$1ь$2")
    .replace(/['’ʼ]/g, "")
    .replace(/ў/g, "у")
    .replace(/Ў/g, "У")
    .replace(/ці/g, "цьи")
    .replace(/Ці/g, "Цьи")
    .replace(/ЦІ/g, "ЦЬИ")
    .replace(/і/g, "и")
    .replace(/І/g, "И")
    .replace(/(^|\s)некалькі/gi, "$1некальки")
    .replace(/([жш])ы/g, "$1и")
    .replace(/([ЖШ])Ы/g, "$1И");
}

function normalizeServerTtsText(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[*_`#>]+/g, " ")
    .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA\u25A0-\u25FF]/gu, " ")
    .replace(/[🔊🔇⏳▶■⏹⬇🔄⚙☁⚡📍🛠✓✦♥♡↗▾▴]/g, " ")
    .replace(/\s+\/\s+/g, ", ")
    .replace(/\s*[·•→]\s*/g, ", ")
    .replace(/\s+[—–]\s+/g, ", ");

  if (base === "ru") {
    text = text
      .replace(/~/g, " около ")
      .replace(/№\s*/g, "номер ")
      .replace(/(?<!\p{L})О\.\s*В\.\s*Новицк(\p{L}*)(?!\p{L})/gu, "Олега Викторовича Новицк$1")
      .replace(/(?<!\p{L})ВКЛ(?!\p{L})/gu, "Великого Княжества Литовского")
      .replace(/(?<!\p{L})до\s+н\.\s*э\.(?!\p{L})/giu, "до нашей эры")
      .replace(/(?<!\p{L})н\.\s*э\.(?!\p{L})/giu, "нашей эры")
      .replace(/(?<!\p{L})св\.\s+(Евфросин\p{L}*|Софи\p{L}*|Троиц\p{L}*|Анн\p{L}*|Мари\p{L}*)/giu, "святой $1")
      .replace(/(?<!\p{L})св\.\s+/giu, "святого ")
      .replace(/(?<!\p{L})(?:в|во)\s+(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "с $1 по $2 годы")
      .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "$1 — $2 годов")
      .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})(?!\p{L})/giu, "$1 — $2")
      .replace(/(\d+)\s*гг\./giu, "$1 годов")
      .replace(/(\d+)\s*г\./giu, "$1 года")
      .replace(/(?<!\p{L})г\.\s+/giu, "города ")
      .replace(/(?<!\p{L})ок\.\s+/giu, "около ")
      .replace(/(?<!\p{L})им\.\s+/giu, "имени ")
      .replace(/(?<!\p{L})ул\.\s+/giu, "улица ")
      .replace(/(?<!\p{L})бывш\.\s+/giu, "бывшая ")
      .replace(/(\d+(?:[.,]\d+)?)\s*тыс\.(?!\p{L})/giu, "$1 тысяч")
      .replace(/(\d+(?:[.,]\d+)?)\s*млн(?!\p{L})/giu, "$1 миллионов")
      .replace(/(\d+(?:[.,]\d+)?)\s*км(?!\p{L})/giu, "$1 километров")
      .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, "$1 метров")
      .replace(/(\d+)\s*ч\s+(\d+)\s*мин(?!\p{L})/giu, "$1 часов $2 минут")
      .replace(/(\d+)\s*ч(?!\p{L})/giu, "$1 часов")
      .replace(/(\d+)\s*[–—-]\s*(\d+)\s*мин(?!\p{L})/giu, "$1 — $2 минут")
      .replace(/(\d+)\s*мин(?!\p{L})/giu, "$1 минут")
      .replace(/(\d+)\s*дн\.(?!\p{L})/giu, "$1 дней")
      .replace(/(\d+)\s*ост\.(?!\p{L})/giu, "$1 остановок")
      .replace(/(\d+)\s*эт\.(?!\p{L})/giu, "$1 этапов")
      .replace(/(?<!\p{L})(?:в|во)\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:вв\.|веках|веке)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `в ${ordWord(SRV_RU_PREP, n1)} — ${ordWord(SRV_RU_PREP, n2)} веках` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:вв\.|веков|века|век)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(SRV_RU_GEN, n1)} — ${ordWord(SRV_RU_GEN, n2)} веков` : _;
      })
      .replace(/(?<!\p{L})(?:в|во)\s+([IVXL]{1,6})\s*(?:в\.|веке)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `в ${ordWord(SRV_RU_PREP, n1)} веке` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:в\.|века|век)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(SRV_RU_GEN, n1)} века` : _;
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
      .replace(/(?<!\p{L})донжон(\p{L}*)(?!\p{L})/gu, "донжо́н$1")
      .replace(/(?<!\p{L})бестиари(\p{L}*)(?!\p{L})/gu, "бестиа́ри$1")
      .replace(/(?<!\p{L})Троицк(\p{L}*)\s+предместь(\p{L}*)/gu, "Тро́ицк$1 предме́сть$2")
      .replace(/(?<!\p{L})Красн(\p{L}*)\s+Берег(\p{L}*)/gu, "Кра́сн$1 Бе́рег$2")
      .replace(/(?<!\p{L})Бел(\p{L}*)\s+веж(\p{L}*)/gu, "Бе́л$1 ве́ж$2")
      .replace(/(?<!\p{L})замк(а|у|ом|е|и|ов|ам|ами|ах)?(?!\p{L})/giu, (m, suf) => (m[0] === "З" ? "За́мк" : "за́мк") + (suf || ""))
      .replace(/(?<!\p{L})замок(?!\p{L})/giu, (m) => (m[0] === "З" ? "За́мок" : "за́мок"))
      .replace(/(?<!\p{L})костел(\p{L}*)(?!\p{L})/giu, (m, suf) => (m[0] === "К" ? "Костёл" : "костёл") + suf)
      .replace(/(?<!\p{L})Костельн(\p{L}*)(?!\p{L})/gu, "Костёльн$1")
      .replace(/(?<!\p{L})еще(?!\p{L})/giu, (m) => (m[0] === "Е" ? "Ещё" : "ещё"))
      .replace(/(?<!\p{L})(трех|четырех)(?=[-\p{L}])(?!\p{L})/giu, (m) => m.replace(/ех/i, (x) => (x[0] === "Е" ? "Ёх" : "ёх")))
      .replace(/(?<!\p{L})Неман(а|у|ом|е)?(?!\p{L})/gu, "Нёман$1");
  } else if (base === "be") {
    text = text
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]*)`/g, "$1")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/^\s*[-*•+]\s+/gm, "")
      .replace(/^\s*\d+\.\s+/gm, "")
      .replace(/~/g, " каля ")
      .replace(/№\s*/g, "нумар ")
      .replace(/(?<!\p{L})[АаОо]\.\s*[Вв]\.\s*Навіцк(\p{L}*)(?!\p{L})/gu, "Алега Віктаравіча Навіцк$1")
      .replace(/(?<!\p{L})ВКЛ(?!\p{L})/gu, "Вялікага Княства Літоўскага")
      .replace(/(?<!\p{L})св\.\s+(Еўфрасін\p{L}*|Сафі\p{L}*|Троіц\p{L}*)/giu, "святой $1")
      .replace(/(?<!\p{L})св\.\s+/giu, "святога ")
      .replace(/(?<!\p{L})[уў]\s+(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "з $1 па $2 гады")
      .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "$1 — $2 гады")
      .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})(?!\p{L})/giu, "$1 — $2")
      .replace(/(\d+)\s*гг\./giu, "$1 гады")
      .replace(/(\d+)\s*г\./giu, "$1 год")
      .replace(/(?<!\p{L})г\.\s+/giu, "горад ")
      .replace(/(?<!\p{L})ім\.\s+/giu, "імя ")
      .replace(/(?<!\p{L})вул\.\s+/giu, "вуліца ")
      .replace(/(?<!\p{L})р\.\s+/giu, "рака ")
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:стст\.|ст\.|вв\.|в\.|стагоддзяў|стагоддзя|стагоддзі)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(SRV_BE_GEN, n1)} — ${ordWord(SRV_BE_GEN, n2)} стагоддзяў` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:ст\.|в\.|стагоддзя|стагоддзі|стагоддзе)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(SRV_BE_GEN, n1)} стагоддзя` : _;
      })
      .replace(/(?<!\p{L})(II|III|IV|VI|VII|VIII|IX|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXI|V|X)(?!\p{L})/g, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? ordWord(SRV_BE_GEN, n1) : _;
      })
      .replace(/(?<!\p{L})стст\./giu, "стагоддзяў")
      .replace(/(?<!\p{L})ст\./giu, "стагоддзе")
      .replace(/(\d+)\s*в\.(?!\p{L})/giu, "$1 век")
      .replace(/(?<!\p{L})в\.\s+/giu, "вёска ")
      .replace(/(?<!\p{L})в\.(?!\p{L})/giu, "вёска")
      .replace(/(\d+(?:[.,]\d+)?)\s*млн\.?(?!\p{L})/giu, "$1 мільёнаў")
      .replace(/(?<!\p{L})млн\.?(?!\p{L})/giu, "мільёнаў")
      .replace(/(\d+(?:[.,]\d+)?)\s*тыс\.?(?!\p{L})/giu, "$1 тысяч")
      .replace(/(\d+(?:[.,]\d+)?)\s*км\.?(?!\p{L})/giu, "$1 кіламетраў")
      .replace(/(?<!\p{L})км\.?(?!\p{L})/giu, "кіламетраў")
      .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, "$1 метраў")
      .replace(/(\d+)\s*хв(?!\p{L})/giu, "$1 хвілін")
      .replace(/(\d+)\s*дн\.(?!\p{L})/giu, "$1 дзён")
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
  } else if (base === "uk") {
    text = text
      .replace(/~/g, " близько ")
      .replace(/№\s*/g, "номер ")
      .replace(/(?<!\p{L})ВКЛ(?!\p{L})/gu, "Великого Князівства Литовського")
      .replace(/(\d+)\s*рр\./giu, "$1 років")
      .replace(/(\d+)\s*р\./giu, "$1 року")
      .replace(/(?<!\p{L})м\.\s+/giu, "міста ")
      .replace(/(?<!\p{L})вул\.\s+/giu, "вулиця ")
      .replace(/(\d+(?:[.,]\d+)?)\s*км(?!\p{L})/giu, "$1 кілометрів")
      .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, "$1 метрів")
      .replace(/(\d+)\s*хв(?!\p{L})/giu, "$1 хвилин")
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:ст\.|століття|століть)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(SRV_UK_GEN, n1)} — ${ordWord(SRV_UK_GEN, n2)} століть` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:ст\.|століття)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(SRV_UK_GEN, n1)} століття` : _;
      });
  } else if (base === "pl") {
    text = text
      .replace(/~/g, " około ")
      .replace(/№\s*/g, "numer ")
      .replace(/(?<!\p{L})(?:WKL|WŁ)(?!\p{L})/gu, "Wielkiego Księstwa Litewskiego")
      .replace(/(?<!\p{L})św\.\s+(Zofii|Trójcy|Anny|Barbar\p{L}*|Elżbiet\p{L}*|Helen\p{L}*|Marii|Eufrozyn\p{L}*)/giu, "świętej $1")
      .replace(/(?<!\p{L})św\.\s+/giu, "świętego ")
      .replace(/(?<!\p{L})ok\.\s+/giu, "około ")
      .replace(/(?<!\p{L})tys\.\s+/giu, "tysięcy ")
      .replace(/(?<!\p{L})ul\.\s+/giu, "ulica ")
      .replace(/(?<!\p{L})nr\s+/giu, "numer ")
      .replace(/(\d{3,4})\s*r\./giu, "$1 roku")
      .replace(/(\d+)\s*w\./giu, "$1 wieku")
      .replace(/(\d+(?:[.,]\d+)?)\s*km(?!\p{L})/giu, "$1 kilometrów")
      .replace(/(\d+(?:[.,]\d+)?)\s*godz\./giu, "$1 godzin")
      .replace(/(\d+(?:[.,]\d+)?)\s*min(?!\p{L})/giu, "$1 minut")
      .replace(/(?<!\p{L})w\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `w ${ordWord(SRV_PL_LOC, n1)} – ${ordWord(SRV_PL_LOC, n2)} wieku` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(SRV_PL_GEN, n1)} – ${ordWord(SRV_PL_GEN, n2)} wieku` : _;
      })
      .replace(/(?<!\p{L})w\s+([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `w ${ordWord(SRV_PL_LOC, n1)} wieku` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(SRV_PL_GEN, n1)} wieku` : _;
      });
  } else if (base === "en") {
    text = text
      .replace(/~/g, " about ")
      .replace(/№\s*/g, "number ")
      .replace(/\b([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:centuries|century|c\.)/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(SRV_EN_ORD, n1)} to ${ordWord(SRV_EN_ORD, n2)} centuries` : _;
      })
      .replace(/\b([IVXL]{1,6})\s*(?:century|centuries|c\.)/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(SRV_EN_ORD, n1)} century` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilometers")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 meters")
      .replace(/(\d+)\s*min\b/gi, "$1 minutes");
  } else if (base === "de") {
    text = text
      .replace(/~/g, " etwa ")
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
      .replace(/(?:n°|№)\s*/gi, "numéro ")
      .replace(/\b([IVXL]{1,6})e?\s*[–—-]\s*([IVXL]{1,6})e?\s*siècles?\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(SRV_FR_ORD, n1)} et ${ordWord(SRV_FR_ORD, n2)} siècles` : _;
      })
      .replace(/\b([IVXL]{1,6})e?\s*siècle\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(SRV_FR_ORD, n1)} siècle` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilomètres")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 mètres")
      .replace(/(\d+)\s*min\b/gi, "$1 minutes");
  } else if (base === "es") {
    text = text
      .replace(/~/g, " aproximadamente ")
      .replace(/(?:n\.?º|№)\s*/gi, "número ")
      .replace(/\bsiglos\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `siglos ${n1} a ${n2}` : _;
      })
      .replace(/\bsiglo\s+([IVXL]{1,6})\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `siglo ${n1 <= 10 ? ordWord(SRV_ES_ORD, n1) : n1}` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilómetros")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 metros")
      .replace(/(\d+)\s*min\b/gi, "$1 minutos");
  } else if (base === "it") {
    text = text
      .replace(/~/g, " circa ")
      .replace(/№\s*/g, "numero ")
      .replace(/\bsecoli\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `secoli ${ordWord(SRV_IT_ORD, n1)} e ${ordWord(SRV_IT_ORD, n2)}` : _;
      })
      .replace(/\b([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*secol[io]\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `secoli ${ordWord(SRV_IT_ORD, n1)} e ${ordWord(SRV_IT_ORD, n2)}` : _;
      })
      .replace(/\b([IVXL]{1,6})\s*secolo\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(SRV_IT_ORD, n1)} secolo` : _;
      })
      .replace(/(\d+)\s*km\b/gi, "$1 chilometri")
      .replace(/(\d+)\s*m\b/gi, "$1 metri");
  } else {
    text = text
      .replace(/~/g, " ")
      .replace(/№\s*/g, " ")
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:century|secolo|siècle|siglo|Jahrhundert|Jh\.|ст\.|в\.|w\.)/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? String(n1) : _;
      });
  }

  return text
    .replace(/[«»„“”"()[\]]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim()
    .slice(0, 2200);
}

function splitServerTtsChunks(rawText, maxLen = 175) {
  const words = String(rawText || "")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[*_`#<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 2200)
    .split(" ")
    .filter(Boolean);
  const chunks = [];
  let cur = "";
  for (const w of words) {
    if (w.length > maxLen) {
      if (cur) {
        chunks.push(cur);
        cur = "";
      }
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
  return chunks.slice(0, 12);
}

async function synthesizeGoogleTranslateTtsFallback(rawText, langCode = "ru") {
  const cleanLang = String(langCode || "ru").trim() || "ru";
  const lowerLang = cleanLang.toLowerCase();
  const baseLang = lowerLang.split("-")[0];
  const normalized = normalizeServerTtsText(rawText, cleanLang);
  if (!normalized) return null;

  const chunks = splitServerTtsChunks(normalized, 175);
  if (!chunks.length) return null;

  if (baseLang === "pl") return null;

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
          const ttsUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(spokenPart)}`;
          const r = await fetch(ttsUrl, {
            headers: { "User-Agent": "Mozilla/5.0", Accept: "audio/mpeg,audio/*" },
            signal: AbortSignal.timeout(3200),
          });
          if (!r.ok) throw new Error("TTS chunk HTTP " + r.status);
          const arr = Buffer.from(await r.arrayBuffer());
          if (arr.length <= 128) throw new Error("Empty TTS audio chunk");
          return arr;
        })
      );
      if (bufs.length) {
        const providerLabel = baseLang === "be" ? "Google Cloud TTS (be-BY · soft)" : `Google Cloud TTS (${tl})`;
        return { buf: Buffer.concat(bufs), mimeType: "audio/mpeg", provider: providerLabel };
      }
    } catch {}
  }
  return null;
}

function sanitizeServerChatReply(rawText) {
  let clean = String(rawText || "")
    .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, " ")
    .replace(/<\|im_end\|>[\s\S]*$/i, "")
    .replace(/<\/?(?:assistant|system|user)>/gi, " ")
    .trim();
  const promptEchoPatterns = [
    /^(?:Ты\s+Алиса[,\s—–-]+дружелюбн[^\n.!?]*[.!?]\s*(?:Отвечай\s+по-русски[^\n.!?]*[.!?]\s*)?)/i,
    /^(?:Ты\s+Аліса[,\s—–-]+прыязн[^\n.!?]*[.!?]\s*(?:Адказвай[^\n.!?]*[.!?]\s*)?(?:Каб\s+тэкст[^\n.!?]*[.!?]\s*)?)/i,
    /^(?:You\s+are\s+Alis[ae][,\s—–-]+a\s+friendly[^\n.!?]*[.!?]\s*(?:Always\s+answer[^\n.!?]*[.!?]\s*)?)/i,
    /^(?:Jesteś\s+Alisa[,\s—–-]+[^\n.!?]*[.!?]\s*)/i,
    /^(?:Отвечай\s+по-русски\s+живо[^\n.!?]*[.!?]\s*)/i,
    /^(?:Адказвай\s+выключна\s+па-беларуску[^\n.!?]*[.!?]\s*)/i,
    /^(?:Reply\s+strictly\s+and\s+completely[^\n.!?]*[.!?]\s*)/i,
  ];
  for (let i = 0; i < 3; i += 1) {
    const before = clean;
    for (const re of promptEchoPatterns) {
      clean = clean.replace(re, "").trim();
    }
    if (clean === before) break;
  }
  return clean.replace(/\s{2,}/g, " ").trim();
}

function wrapServerPcmL16ToWav(pcmBuf, rawMime = "") {
  const mimeLower = String(rawMime || "").toLowerCase();
  const isRiff = pcmBuf.length >= 4 && pcmBuf.subarray(0, 4).toString("ascii") === "RIFF";
  if (isRiff || (!/pcm|l16/i.test(mimeLower) && mimeLower && !mimeLower.includes("octet-stream"))) {
    return { buf: pcmBuf, mimeType: rawMime || "audio/wav" };
  }
  const rateMatch = mimeLower.match(/rate=(\d+)/);
  const sampleRate = rateMatch ? Math.max(8000, Math.min(48000, Number(rateMatch[1]) || 24000)) : 24000;
  const hdr = Buffer.alloc(44);
  hdr.write("RIFF", 0, "ascii");
  hdr.writeUInt32LE(36 + pcmBuf.length, 4);
  hdr.write("WAVEfmt ", 8, "ascii");
  hdr.writeUInt32LE(16, 16);
  hdr.writeUInt16LE(1, 20);
  hdr.writeUInt16LE(1, 22);
  hdr.writeUInt32LE(sampleRate, 24);
  hdr.writeUInt32LE(sampleRate * 2, 28);
  hdr.writeUInt16LE(2, 32);
  hdr.writeUInt16LE(16, 34);
  hdr.write("data", 36, "ascii");
  hdr.writeUInt32LE(pcmBuf.length, 40);
  return { buf: Buffer.concat([hdr, pcmBuf]), mimeType: "audio/wav" };
}

async function synthesizeDirectApiTts(normalizedText, langCode = "ru") {
  const cleanText = String(normalizedText || "").trim().slice(0, 1400);
  if (!cleanText) return null;
  const baseLang = String(langCode || "ru").trim().toLowerCase().split("-")[0] || "ru";

  const openaiKey = String(process.env.OPENAI_API_KEY || "").trim();
  if (openaiKey) {
    try {
      const r = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: { Authorization: `Bearer ${openaiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "tts-1", voice: process.env.OPENAI_TTS_VOICE || "nova", input: cleanText, response_format: "mp3" }),
        signal: AbortSignal.timeout(10000),
      });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 256) return { buf, mimeType: "audio/mpeg", provider: "OpenAI TTS · nova" };
      }
    } catch {}
  }

  const elKey = String(process.env.ELEVENLABS_API_KEY || "").trim();
  if (elKey) {
    try {
      const voiceId = String(process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM").trim();
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
        method: "POST",
        headers: { "xi-api-key": elKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify({ text: cleanText, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
        signal: AbortSignal.timeout(10000),
      });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 256) return { buf, mimeType: "audio/mpeg", provider: "ElevenLabs · Multilingual V2" };
      }
    } catch {}
  }

  const ttsAi = getGeminiTtsClient();
  if (ttsAi) {
    const ttsStyle =
      baseLang === "be"
        ? "Native Minsk female speaker of standard literary Belarusian. Calm, laconic, crisp museum-guide cadence—concise and natural, never theatrical or sing-song. Authentic Belarusian phonology strictly distinct from Ukrainian and Russian: clear akanne and yakanne on unstressed vowels, soft dzekanne (dz') and tsekanne (ts') before soft vowels, strictly hard ch and r, gentle voiced fricative h (ɣ), smooth bilabial short u (ў as [w])."
        : `Warm, articulate, concise female architecture guide speaking naturally in ${langCode || baseLang}.`;

    try {
      const response = await Promise.race([
        ttsAi.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style: ttsStyle,
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: "Kore" },
              },
            },
          },
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Gemini 3.8 TTS timeout")), 8000)),
      ]);
      const audioPart = (response?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (audioPart?.inlineData?.data) {
        const rawBuf = Buffer.from(audioPart.inlineData.data, "base64");
        if (rawBuf.length > 256) {
          const wrapped = wrapServerPcmL16ToWav(rawBuf, audioPart.inlineData.mimeType || "audio/wav");
          return { ...wrapped, provider: `Gemini Human TTS · 3.8 Kore (${baseLang})` };
        }
      }
    } catch {}

    const gemKey = String(process.env.GEMINI_API_KEY || "").trim();
    if (gemKey) {
      try {
        const r = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(gemKey)}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              "User-Agent": "aistudio-build",
            },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: cleanText }] }],
              generationConfig: {
                responseModalities: ["AUDIO"],
                speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } },
              },
            }),
            signal: AbortSignal.timeout(6000),
          }
        );
        if (r.ok) {
          const data = await r.json().catch(() => null);
          const audioPart = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
          if (audioPart?.inlineData?.data) {
            const rawBuf = Buffer.from(audioPart.inlineData.data, "base64");
            if (rawBuf.length > 256) {
              const wrapped = wrapServerPcmL16ToWav(rawBuf, audioPart.inlineData.mimeType || "audio/L16;rate=24000");
              return { ...wrapped, provider: `Gemini Human TTS · 2.5 Kore (${baseLang})` };
            }
          }
        }
      } catch {}
    }
  }

  return null;
}

let skipLegacyChatterboxUntil = 0;

app.post("/api/alice-worker", async (req, res) => {
  try {
    if (req.body?.mode === "translate") {
      const result = await translateTextsFast(req.body?.texts, req.body?.targetLang, req.body?.targetLangName, req.body?.sourceLang);
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).json(result);
    }
    const isTts = req.body?.mode === "tts" && typeof req.body?.text === "string" && req.body.text.trim();
    const ttsLang = String(req.body?.lang || "ru").trim().toLowerCase() || "ru";
    const normalizedTtsText = isTts ? normalizeServerTtsText(req.body.text, ttsLang) : "";

    if (isTts && !normalizedTtsText) {
      return res.status(400).json({ error: "Empty speech text" });
    }

    const isBeTts = isTts && ttsLang.startsWith("be");
    if (isBeTts) {
      const directBe = await synthesizeDirectApiTts(normalizedTtsText, ttsLang);
      if (directBe?.buf?.length) {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-TTS-Provider", directBe.provider);
        res.setHeader("Content-Type", directBe.mimeType);
        return res.status(200).send(directBe.buf);
      }
    }

    const forwardBody = isTts ? { ...(req.body || {}), text: normalizedTtsText } : (req.body || {});
    const skipUpstreamNow = isTts && (isBeTts || Date.now() < skipLegacyChatterboxUntil);

    const upstream = skipUpstreamNow
      ? null
      : await fetch(WORKER_UPSTREAM_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: req.headers.accept || "application/json, audio/*",
            Origin: "https://alexandrpolish666-netizen.github.io",
          },
        body: JSON.stringify(forwardBody),
        signal: AbortSignal.timeout(isTts ? 11500 : 34000),
      }).catch(() => null);

    const ct = (upstream?.headers.get("content-type") || "application/json").toLowerCase();
    const ttsProvider = upstream?.headers.get("x-tts-provider") || "";
    const ttsFallbackReason = upstream?.headers.get("x-tts-fallback-reason") || "";
    const isLegacyChatterbox = isTts && /chatterbox/i.test(ttsProvider);
    const isUkrainianForBe = isTts && ttsLang.startsWith("be") && /(?:\(uk\)|\buk\b)/i.test(ttsProvider);

    res.setHeader("Cache-Control", "no-store");

    if (upstream?.ok && ct.startsWith("audio/") && !isLegacyChatterbox && !isUkrainianForBe) {
      if (ttsProvider) res.setHeader("X-TTS-Provider", ttsProvider);
      if (ttsFallbackReason) res.setHeader("X-TTS-Fallback-Reason", ttsFallbackReason);
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader("Content-Type", ct);
      return res.status(upstream.status).send(buf);
    }

    if (isTts) {
      if (isLegacyChatterbox) {
        skipLegacyChatterboxUntil = Date.now() + 60000;
      }
      const directAudio = await synthesizeDirectApiTts(normalizedTtsText, ttsLang);
      if (directAudio?.buf?.length) {
        res.setHeader("X-TTS-Provider", directAudio.provider);
        res.setHeader("Content-Type", directAudio.mimeType);
        return res.status(200).send(directAudio.buf);
      }
      const fastCloudAudio = await synthesizeGoogleTranslateTtsFallback(normalizedTtsText, ttsLang);
      if (fastCloudAudio?.buf?.length) {
        res.setHeader("X-TTS-Provider", fastCloudAudio.provider);
        res.setHeader("Content-Type", fastCloudAudio.mimeType);
        return res.status(200).send(fastCloudAudio.buf);
      }
      return res.status(502).json({ error: "TTS service temporarily unavailable" });
    }

    if (!upstream) {
      return res.status(502).json({ error: "Worker proxy error" });
    }
    if (ttsProvider) res.setHeader("X-TTS-Provider", ttsProvider);
    const textBody = await upstream.text();
    if (req.body?.mode === "chat" && ct.includes("application/json")) {
      try {
        const parsed = JSON.parse(textBody);
        if (typeof parsed?.text === "string") {
          parsed.text = sanitizeServerChatReply(parsed.text);
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          return res.status(upstream.status).json(parsed);
        }
      } catch {}
    }
    res.setHeader("Content-Type", ct || "application/json; charset=utf-8");
    return res.status(upstream.status).send(textBody);
  } catch (err) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : "Worker proxy error",
    });
  }
});

const LOCAL_TTS_CACHE_DIR = path.join(__dirname, ".cache", "tts");
if (!fs.existsSync(LOCAL_TTS_CACHE_DIR)) {
  try { fs.mkdirSync(LOCAL_TTS_CACHE_DIR, { recursive: true }); } catch {}
}

function getLocalCachedTts(key) {
  try {
    const file = path.join(LOCAL_TTS_CACHE_DIR, `${key}.mp3`);
    if (fs.existsSync(file)) {
      const b = fs.readFileSync(file);
      if (b.length > 256) return b;
    }
  } catch {}
  return null;
}

function saveLocalCachedTts(key, buf) {
  try {
    const file = path.join(LOCAL_TTS_CACHE_DIR, `${key}.mp3`);
    fs.writeFileSync(file, buf);
  } catch {}
}

app.options(["/tts", "/api/tts"], (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Max-Age", "86400");
  return res.sendStatus(204);
});

app.post(["/tts", "/api/tts"], async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!rawText || rawText.length > 4000) {
    return res.status(400).json({ error: "Текст озвучки должен быть от 1 до 4000 символов." });
  }

  const lang = String(req.body?.lang || "ru").trim().toLowerCase() || "ru";
  const voiceName = String(process.env.TTS_VOICE || "nova").trim();
  const normalizedText = normalizeServerTtsText(rawText, lang);

  if (!normalizedText) {
    return res.status(400).json({ error: "Пустой текст после нормализации." });
  }

  const hash = crypto.createHash("sha256").update(`tts:v7:${lang}:${voiceName}:${normalizedText}`).digest("hex");
  const cached = getLocalCachedTts(hash);
  if (cached) {
    const isCachedWav = cached.length >= 4 && cached.subarray(0, 4).toString("ascii") === "RIFF";
    res.setHeader("Content-Type", isCachedWav ? "audio/wav" : "audio/mpeg");
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-TTS-Cache", "HIT-LOCAL");
    res.setHeader("X-TTS-Voice", voiceName);
    return res.status(200).send(cached);
  }

  let upstreamAudio = null;
  let upstreamProvider = "";
  let upstreamMime = "audio/mpeg";
  const isBeTts = lang.startsWith("be");

  // Always synthesize Belarusian through local pipeline (Gemini 3.8 speechMetadata -> clean Belarusian phonetized Google Cloud TTS)
  // so legacy Cloudflare Worker edge cache / Ukrainian (uk) or Grok (auto) accent never leaks through.
  if (isBeTts) {
    const directAudio = await synthesizeDirectApiTts(normalizedText, lang);
    if (directAudio?.buf?.length) {
      upstreamAudio = directAudio.buf;
      upstreamMime = directAudio.mimeType || "audio/wav";
      upstreamProvider = directAudio.provider;
    }
  }

  // Forward non-Belarusian TTS to upstream Cloudflare Worker endpoint
  if (!upstreamAudio && !isBeTts && Date.now() >= skipLegacyChatterboxUntil) {
    try {
      const upstream = await fetch(WORKER_UPSTREAM_URL + "/tts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "audio/mpeg, audio/*",
          Origin: "https://alexandrpolish666-netizen.github.io",
        },
        body: JSON.stringify({ mode: "tts", text: normalizedText, lang }),
        signal: AbortSignal.timeout(12000),
      });
      const upCt = (upstream.headers.get("content-type") || "").toLowerCase();
      const upProv = upstream.headers.get("x-tts-provider") || "";
      const rejectUkForBe = lang.startsWith("be") && /(?:\(uk\)|\buk\b)/i.test(upProv);
      if (upstream.ok && upCt.startsWith("audio/") && !/chatterbox/i.test(upProv) && !rejectUkForBe) {
        const arr = Buffer.from(await upstream.arrayBuffer());
        if (arr.length > 256) {
          upstreamAudio = arr;
          upstreamMime = upCt.split(";")[0];
          upstreamProvider = upProv || "Cloudflare Worker TTS";
        }
      }
    } catch {}
  }

  if (!upstreamAudio && !isBeTts) {
    const directAudio = await synthesizeDirectApiTts(normalizedText, lang);
    if (directAudio?.buf?.length) {
      upstreamAudio = directAudio.buf;
      upstreamMime = directAudio.mimeType || "audio/mpeg";
      upstreamProvider = directAudio.provider;
    }
  }

  // Fallback: Google Cloud TTS fallback (skips Polish)
  if (!upstreamAudio) {
    const fallback = await synthesizeGoogleTranslateTtsFallback(normalizedText, lang);
    if (fallback?.buf?.length) {
      upstreamAudio = fallback.buf;
      upstreamMime = fallback.mimeType || "audio/mpeg";
      upstreamProvider = fallback.provider;
    }
  }

  if (upstreamAudio && upstreamAudio.length > 256) {
    saveLocalCachedTts(hash, upstreamAudio);
    res.setHeader("Content-Type", upstreamMime);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-TTS-Cache", "MISS");
    res.setHeader("X-TTS-Voice", voiceName);
    if (upstreamProvider) res.setHeader("X-TTS-Provider", upstreamProvider);
    return res.status(200).send(upstreamAudio);
  }

  return res.status(502).json({ error: "Сервис озвучки временно недоступен." });
});

app.get("/api/download", (req, res) => {
  const rel = String(req.query.file || "").replace(/^\/+/, "").replace(/\\/g, "/");
  if (!ALLOWED_DOWNLOAD_FILES.has(rel) && !rel.startsWith("archive/")) {
    return res.status(404).json({ error: "Файл не найден" });
  }
  const abs = path.resolve(__dirname, rel);
  if (!abs.startsWith(__dirname + path.sep) || !fs.existsSync(abs)) {
    return res.status(404).json({ error: "Файл отсутствует на диске" });
  }
  return res.download(abs, path.basename(rel));
});

app.get("/api/download-zip", (req, res) => {
  const scope = String(req.query.scope || "updated").toLowerCase();
  const files =
    scope === "all"
      ? Array.from(new Set([...CORE_SITE_FILES, ...collectMediaAssets()]))
      : scope === "site"
        ? CORE_SITE_FILES
        : Array.from(new Set([...UPDATED_FILES, ...collectArchiveFiles()]));
  const archiveName =
    scope === "all"
      ? "belarus-guide-full.zip"
      : scope === "site"
        ? "belarus-guide-site.zip"
        : "belarus-guide-updated.zip";

  const zipBuf = buildZipBuffer(files);
  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", `attachment; filename="${archiveName}"`);
  res.setHeader("Content-Length", String(zipBuf.length));
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).send(zipBuf);
});

app.get("/models/:name", async (req, res, next) => {
  const safeName = path.basename(String(req.params.name || ""));
  if (!safeName || safeName !== req.params.name) return next();
  const localPath = path.join(__dirname, "models", safeName);
  if (fs.existsSync(localPath)) return next();
  try {
    const upstream = await fetch(
      `https://alexandrpolish666-netizen.github.io/belarus-travel-site/models/${encodeURIComponent(safeName)}`,
      { signal: AbortSignal.timeout(15000) },
    );
    if (!upstream.ok) return next();
    res.setHeader("Content-Type", upstream.headers.get("content-type") || "model/gltf-binary");
    res.setHeader("Cache-Control", "public, max-age=3600");
    return res.status(200).send(Buffer.from(await upstream.arrayBuffer()));
  } catch {
    return next();
  }
});

app.use(
  express.static(__dirname, {
    extensions: ["html"],
    index: "index.html",
  }),
);

app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

const isMainModule = (() => {
  try {
    if (!process.argv[1]) return true;
    const arg1 = path.resolve(process.argv[1]);
    const file = path.resolve(__filename);
    return arg1 === file || fs.realpathSync(arg1) === fs.realpathSync(file) || process.argv[1].endsWith("server.js");
  } catch {
    return true;
  }
})();

if (isMainModule) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Belarus Guide preview + downloader ready on http://0.0.0.0:${PORT}`);
  });
}
