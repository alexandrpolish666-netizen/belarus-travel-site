import express from "express";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import {
  normalizeTtsInput,
  phonetizeBelarusianForTts,
  prepareSpeechWithHydrogen,
} from "./tts-hydrogen.js";

let _ttsAiClient = null;
let _ttsAiKey = "";
const hydrogenStressCache = new Map();
const HYDROGEN_STRESS_MODELS = ["gemini-2.5-flash"];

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

async function callServerGeminiHydrogen(systemPrompt, userText) {
  const gemKey = String(process.env.GEMINI_API_KEY || "").trim();
  if (!gemKey || !userText) return null;
  const ai = getGeminiTtsClient();
  if (!ai) return null;
  for (const model of HYDROGEN_STRESS_MODELS) {
    try {
      const response = await Promise.race([
        ai.models.generateContent({
          model,
          contents: String(userText),
          config: {
            systemInstruction: String(systemPrompt),
            temperature: 0.1,
            maxOutputTokens: 1600,
          },
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Hydrogen stress timeout")), 2200)),
      ]);
      const text = typeof response?.text === "string" ? response.text.trim() : "";
      if (text) return { text, modelUsed: model };
    } catch {}
  }
  return null;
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
  "tts-hydrogen.js",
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
  "tts-hydrogen.js",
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
  return ["ru", "be", "bg", "sr", "mk", "kk", "ky", "tg", "mn", "tt"].includes(base);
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

async function translateBatchesViaWorker(items, cleanLang, targetLangName, translatedByNorm, batchSize = 12, concurrency = 4, timeoutMs = 10000) {
  if (!items.length) return;
  const workerBatches = [];
  for (let i = 0; i < items.length; i += batchSize) {
    workerBatches.push(items.slice(i, i + batchSize));
  }
  const ai = getGeminiTtsClient();
  const targetLabel = targetLangName || cleanLang;
  await runConcurrentPool(workerBatches, concurrency, async (batch) => {
    try {
      const beStyleNote =
        cleanLang === "be"
          ? " Use concise, natural, soft modern Belarusian phrasing without Ukrainianisms, Russianisms, or heavy bureaucratic style."
          : "";
      let text = "";
      if (ai) {
        const gemPrompt = `You are a professional translator. Translate the array of strings into ${targetLabel}.${beStyleNote} Return ONLY a valid JSON array of strings in the exact same order and length, nothing else:\n\n${JSON.stringify(batch)}`;
        try {
          const resp = await Promise.race([
            ai.models.generateContent({
              model: "gemini-2.5-flash",
              contents: gemPrompt,
              config: { temperature: 0.1, maxOutputTokens: 2200 },
            }),
            new Promise((_, reject) => setTimeout(() => reject(new Error("Translate timeout")), 6500)),
          ]);
          text = typeof resp?.text === "string" ? resp.text : "";
        } catch {}
      }
      if (!text && WORKER_UPSTREAM_URL) {
        const numbered = batch.map((s, idx) => `${idx + 1}. ${String(s).replace(/\r?\n/g, " ")}`).join("\n");
        const workerPrompt = `Translate literally (not roleplay) each numbered UI string into ${targetLabel} (${cleanLang}) using its native script (for Japanese use Kanji/Kana, not romaji; preserve middle dots ·)${beStyleNote ? `.${beStyleNote}` : ""}. Reply ONLY with the numbered list 1..${batch.length}:\n${numbered}`;
        const upstream = await fetch(WORKER_UPSTREAM_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Origin: "https://alexandrpolish666-netizen.github.io",
          },
          body: JSON.stringify({
            mode: "chat",
            prompt: workerPrompt,
            lang: cleanLang,
            langName: String(targetLabel),
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (upstream.ok) {
          const json = await upstream.json().catch(() => null);
          text = json?.text || "";
        }
      }
      if (!text) return;
      const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();
      const match = cleaned.match(/\[[\s\S]*\]/);
      let parsed = null;
      if (match) {
        try { parsed = JSON.parse(match[0]); } catch {}
      }
      if (Array.isArray(parsed) && parsed.length === batch.length) {
        batch.forEach((src, i) => {
          const acc = acceptServerTranslation(src, parsed[i], cleanLang);
          if (acc) translatedByNorm.set(src, acc);
        });
        return;
      }
      const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const byIndex = new Map();
      const sequential = [];
      for (const line of lines) {
        const m = line.match(/^(\d{1,3})\s*[.):\-]\s+(.+)$/);
        if (m) {
          const idx = Number(m[1]) - 1;
          if (idx >= 0 && idx < batch.length) byIndex.set(idx, m[2].trim());
        } else {
          sequential.push(line);
        }
      }
      batch.forEach((src, i) => {
        const candidate = byIndex.get(i) || (byIndex.size === 0 ? sequential[i] : "");
        if (candidate) {
          const acc = acceptServerTranslation(src, candidate, cleanLang);
          if (acc) translatedByNorm.set(src, acc);
        }
      });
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
            signal: AbortSignal.timeout(2500),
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
      await translateBatchesViaWorker(retrySingles, cleanLang, targetLangName, translatedByNorm, 12, 4, 10000);
      const stillMissing = retrySingles.filter((s) => !translatedByNorm.has(s));
      if (stillMissing.length > 0 && stillMissing.length <= 16) {
        await translateBatchesViaWorker(stillMissing, cleanLang, targetLangName, translatedByNorm, 4, 3, 10000);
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

function normalizeServerTtsText(rawText, lang = "ru") {
  return normalizeTtsInput(rawText, lang);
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
        const providerLabel = baseLang === "be" ? "Google Cloud TTS (be-BY - soft)" : `Google Cloud TTS (${tl})`;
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
          signal: AbortSignal.timeout(4500),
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

  const edgeVoices = {
    ru: "ru-RU-SvetlanaNeural - ru-RU (Female)",
    be: "en-US-AvaMultilingualNeural - en-US (Female)",
    pl: "pl-PL-ZofiaNeural - pl-PL (Female)",
    en: "en-US-JennyNeural - en-US (Female)",
    de: "de-DE-TanjaNeural - de-DE (Female)",
    fr: "fr-FR-YvetteNeural - fr-FR (Female)",
    es: "es-ES-XimenaNeural - es-ES (Female)",
    it: "it-IT-ElsaNeural - it-IT (Female)",
    pt: "pt-BR-ThalitaMultilingualNeural - pt-BR (Female)",
    zh: "zh-CN-XiaoxiaoNeural - zh-CN (Female)",
    ja: "ja-JP-NanamiNeural - ja-JP (Female)",
  };
  const edgeVoice = edgeVoices[baseLang] || edgeVoices.en;
  if (edgeVoice) {
    try {
      const edgeHost = "https://innoai-edge-tts-text-to-speech.hf.space";
      const p = await fetch(`${edgeHost}/gradio_api/call/tts_interface`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: [cleanText.slice(0, 480), edgeVoice, 0, 0] }),
        signal: AbortSignal.timeout(6000),
      });
      if (p.ok) {
        const pj = await p.json().catch(() => null);
        if (pj?.event_id) {
          const sse = await fetch(`${edgeHost}/gradio_api/call/tts_interface/${encodeURIComponent(pj.event_id)}`, {
            headers: { Accept: "text/event-stream" },
            signal: AbortSignal.timeout(12000),
          });
          if (sse.ok) {
            const sseTxt = await sse.text();
            const m = sseTxt.match(/https:\/\/[^"\s]+gradio_api\/file=[^"\s]+/);
            if (m) {
              const audioRes = await fetch(m[0], { signal: AbortSignal.timeout(6000) });
              if (audioRes.ok) {
                const buf = Buffer.from(await audioRes.arrayBuffer());
                if (buf.length > 256) {
                  return { buf, mimeType: "audio/mpeg", provider: `Microsoft Edge Neural · ${edgeVoice.split(" ")[0]} (${baseLang})` };
                }
              }
            }
          }
        }
      }
    } catch {}
  }

  // Chatterbox Multilingual Neural voice clone
  if (baseLang === "pl" || baseLang === "ru" || baseLang === "en") {
    try {
      const cbHost = "https://resembleai-chatterbox-multilingual-tts.hf.space";
      const localRefPath = path.join(__dirname, "audio", "alisa-welcome.mp3");
      if (fs.existsSync(localRefPath)) {
        const refBuf = fs.readFileSync(localRefPath);
        const fd = new FormData();
        fd.append("files", new Blob([refBuf], { type: "audio/mpeg" }), "alisa.mp3");
        const upRes = await fetch(`${cbHost}/gradio_api/upload`, {
          method: "POST",
          body: fd,
          signal: AbortSignal.timeout(5000),
        });
        const upPaths = upRes.ok ? await upRes.json().catch(() => null) : null;
        if (Array.isArray(upPaths) && upPaths[0]) {
          const audioRef = {
            path: upPaths[0],
            url: `${cbHost}/gradio_api/file=${String(upPaths[0]).replace(/^\/+/, "")}`,
            orig_name: "alisa.mp3",
            mime_type: "audio/mpeg",
            meta: { _type: "gradio.FileData" },
          };
          const postRes = await fetch(`${cbHost}/gradio_api/call/generate_tts_audio`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ data: [cleanText.slice(0, 420), baseLang, audioRef, 0.45, 0.75, 0, 0.5] }),
            signal: AbortSignal.timeout(6000),
          });
          const postJson = postRes.ok ? await postRes.json().catch(() => null) : null;
          if (postJson?.event_id) {
            const sseRes = await fetch(`${cbHost}/gradio_api/call/generate_tts_audio/${encodeURIComponent(postJson.event_id)}`, {
              headers: { Accept: "text/event-stream" },
              signal: AbortSignal.timeout(16000),
            });
            if (sseRes.ok) {
              const sseTxt = await sseRes.text();
              const m = sseTxt.match(/https:\/\/[^"\s]+gradio_api\/file=[^"\s]+/);
              if (m) {
                const wavRes = await fetch(m[0], { signal: AbortSignal.timeout(8000) });
                if (wavRes.ok) {
                  const buf = Buffer.from(await wavRes.arrayBuffer());
                  if (buf.length > 512) {
                    return { buf, mimeType: "audio/wav", provider: `Chatterbox Neural · alisa (${baseLang})` };
                  }
                }
              }
            }
          }
        }
      }
    } catch {}
  }

  return null;
}

app.post("/api/alice-worker", async (req, res) => {
  try {
    if (req.body?.mode === "maps-config") {
      const googleMapsApiKey = String(
        process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || ""
      ).trim();
      const mapId = String(process.env.GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID").trim() || "DEMO_MAP_ID";
      res.setHeader("Cache-Control", "no-store");
      if (googleMapsApiKey) {
        return res.status(200).json({ googleMapsApiKey, mapId });
      }
    }
    if (req.body?.mode === "translate") {
      const result = await translateTextsFast(req.body?.texts, req.body?.targetLang, req.body?.targetLangName, req.body?.sourceLang);
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).json(result);
    }
    const isTts = req.body?.mode === "tts" && typeof req.body?.text === "string" && req.body.text.trim();
    const ttsLang = String(req.body?.lang || "ru").trim().toLowerCase() || "ru";
    const ttsLangName = typeof req.body?.langName === "string" ? req.body.langName.trim() : "";
    const preparedTts = isTts
      ? await prepareSpeechWithHydrogen({
          text: req.body.text,
          lang: ttsLang,
          langName: ttsLangName,
          preStressed: Boolean(req.body?.preStressed),
          callHydrogenFn: callServerGeminiHydrogen,
          cache: hydrogenStressCache,
        })
      : null;
    const normalizedTtsText = preparedTts?.text || "";

    if (isTts && !normalizedTtsText) {
      return res.status(400).json({ error: "Empty speech text" });
    }

    if (req.body?.mode === "chat" && typeof req.body?.prompt === "string" && req.body.prompt.trim()) {
      const chatAi = getGeminiTtsClient();
      if (chatAi) {
        const reqLang = String(req.body?.lang || "ru").trim() || "ru";
        const reqLangName = String(req.body?.langName || reqLang).trim();
        const chatSystem = String(req.body?.system || "").trim() ||
          `You are Alice, a 10-year-old student at Gymnasium No. 2 of Minsk named after O. V. Novitsky and a friendly young guide to Belarus. Reply naturally, concisely, and strictly in ${reqLangName} (code "${reqLang}").`;
        for (const model of ["gemini-2.5-flash"]) {
          try {
            const r = await Promise.race([
              chatAi.models.generateContent({
                model,
                contents: String(req.body.prompt),
                config: {
                  systemInstruction: chatSystem,
                  temperature: 0.5,
                  maxOutputTokens: 900,
                },
              }),
              new Promise((_, reject) => setTimeout(() => reject(new Error("Fast chat timeout")), 7500)),
            ]);
            const raw = typeof r?.text === "string" ? sanitizeServerChatReply(r.text) : "";
            if (raw) {
              res.setHeader("Cache-Control", "no-store");
              return res.status(200).json({ ok: true, text: raw, modelUsed: model });
            }
          } catch {}
        }
      }
    }

    let forwardBody = req.body || {};
    if (isTts) {
      forwardBody = {
        ...(req.body || {}),
        text: normalizedTtsText,
        lang: ttsLang,
        ...(ttsLangName ? { langName: ttsLangName } : {}),
        preStressed: Boolean(preparedTts?.preStressed),
      };
    } else if (req.body?.mode === "chat" && typeof req.body?.prompt === "string" && req.body.prompt.trim()) {
      const reqLang = String(req.body?.lang || "ru").trim() || "ru";
      const reqLangBase = reqLang.split("-")[0].toLowerCase();
      const reqLangName = String(req.body?.langName || reqLang).trim();
      const origPrompt = req.body.prompt.trim();
      if (reqLangBase && reqLangBase !== "ru" && reqLangBase !== "be" && !/strictly in|на языке|only in/i.test(origPrompt)) {
        forwardBody = {
          ...(req.body || {}),
          prompt: `[Reply ONLY in ${reqLangName} (${reqLang}) native script, NOT Russian!]\nQuestion: ${origPrompt}`,
        };
      }
    }
    const upstream = await fetch(WORKER_UPSTREAM_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: req.headers.accept || "application/json, audio/*",
        Origin: "https://alexandrpolish666-netizen.github.io",
      },
      body: JSON.stringify(forwardBody),
      signal: AbortSignal.timeout(isTts ? 16000 : 12000),
    }).catch(() => null);

    const ct = (upstream?.headers.get("content-type") || "application/json").toLowerCase();
    const ttsProvider = upstream?.headers.get("x-tts-provider") || "";
    const ttsFallbackReason = upstream?.headers.get("x-tts-fallback-reason") || "";
    const ttsWorkerHydrogen = upstream?.headers.get("x-tts-hydrogen") || "";
    const isUkrainianForBe = isTts && ttsLang.startsWith("be") && /(?:\(uk\)|\buk\b)/i.test(ttsProvider);

    res.setHeader("Cache-Control", "no-store");

    if (upstream?.ok && ct.startsWith("audio/") && !isUkrainianForBe) {
      const hydrogenHdr = preparedTts?.hydrogenApplied
        ? `stressed:${preparedTts.modelUsed}`
        : (ttsWorkerHydrogen || "worker");
      res.setHeader("X-TTS-Hydrogen", String(hydrogenHdr).replace(/[^\x20-\x7e]/g, "-"));
      if (ttsProvider) res.setHeader("X-TTS-Provider", String(ttsProvider).replace(/[^\x20-\x7e]/g, "-"));
      if (ttsFallbackReason) res.setHeader("X-TTS-Fallback-Reason", ttsFallbackReason);
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader("Content-Type", ct);
      return res.status(upstream.status).send(buf);
    }

    if (isTts) {
      res.setHeader(
        "X-TTS-Hydrogen",
        preparedTts?.hydrogenApplied ? `stressed:${preparedTts.modelUsed}` : "baseline-rules"
      );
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
      if (req.body?.mode === "reviews-list") {
        return res.status(200).json({ ok: true, reviews: [] });
      }
      if (req.body?.mode === "bot-info") {
        const botUsername = String(process.env.TELEGRAM_BOT_USERNAME || "").replace(/^@/, "").trim();
        return res.status(200).json({ ok: true, botUsername });
      }
      return res.status(502).json({ error: "Worker proxy error" });
    }
    if (!upstream.ok && req.body?.mode === "reviews-list") {
      return res.status(200).json({ ok: true, reviews: [] });
    }
    if (!upstream.ok && req.body?.mode === "bot-info") {
      const botUsername = String(process.env.TELEGRAM_BOT_USERNAME || "").replace(/^@/, "").trim();
      return res.status(200).json({ ok: true, botUsername });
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
      const buf = fs.readFileSync(file);
      if (buf.length > 256) {
        let meta = null;
        const metaFile = path.join(LOCAL_TTS_CACHE_DIR, `${key}.meta.json`);
        if (fs.existsSync(metaFile)) {
          try { meta = JSON.parse(fs.readFileSync(metaFile, "utf8")); } catch {}
        }
        return { buf, meta };
      }
    }
  } catch {}
  return null;
}

function saveLocalCachedTts(key, buf, meta = {}) {
  try {
    const file = path.join(LOCAL_TTS_CACHE_DIR, `${key}.mp3`);
    fs.writeFileSync(file, buf);
    const metaFile = path.join(LOCAL_TTS_CACHE_DIR, `${key}.meta.json`);
    fs.writeFileSync(metaFile, JSON.stringify(meta));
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
  res.setHeader("Access-Control-Expose-Headers", "X-TTS-Cache, X-TTS-Voice, X-TTS-Provider, X-TTS-Hydrogen, X-TTS-Fallback-Reason");

  const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!rawText || rawText.length > 4000) {
    return res.status(400).json({ error: "Текст озвучки должен быть от 1 до 4000 символов." });
  }

  const lang = String(req.body?.lang || "ru").trim().toLowerCase() || "ru";
  const langName = typeof req.body?.langName === "string" ? req.body.langName.trim() : "";
  const voiceName = String(process.env.TTS_VOICE || "nova").trim();

  // Always run Hydrogen stress placement first for Belarusian and all languages before sending to Cloudflare TTS
  const prepared = await prepareSpeechWithHydrogen({
    text: rawText,
    lang,
    langName,
    preStressed: Boolean(req.body?.preStressed),
    callHydrogenFn: callServerGeminiHydrogen,
    cache: hydrogenStressCache,
  });
  const normalizedText = prepared.text;

  if (!normalizedText) {
    return res.status(400).json({ error: "Пустой текст после нормализации." });
  }

  const hash = crypto
    .createHash("sha256")
    .update(`tts:v10-hydrogen:${lang}:${voiceName}:${prepared.preStressed ? "1" : "0"}:${normalizedText}`)
    .digest("hex");
  const cached = getLocalCachedTts(hash);
  if (cached?.buf) {
    const isCachedWav = cached.buf.length >= 4 && cached.buf.subarray(0, 4).toString("ascii") === "RIFF";
    res.setHeader("Content-Type", cached.meta?.mimeType || (isCachedWav ? "audio/wav" : "audio/mpeg"));
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-TTS-Cache", "HIT-LOCAL");
    res.setHeader("X-TTS-Voice", voiceName);
    if (cached.meta?.provider) res.setHeader("X-TTS-Provider", cached.meta.provider);
    if (cached.meta?.hydrogen) res.setHeader("X-TTS-Hydrogen", cached.meta.hydrogen);
    return res.status(200).send(cached.buf);
  }

  let upstreamAudio = null;
  let upstreamProvider = "";
  let upstreamMime = "audio/mpeg";
  let upstreamFallbackReason = "";
  let hydrogenHeader = prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "worker";

  // Forward Hydrogen-stressed text to Cloudflare Worker TTS for ALL languages (including Belarusian)
  try {
    const upstream = await fetch(WORKER_UPSTREAM_URL + "/tts", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "audio/mpeg, audio/*",
        Origin: "https://alexandrpolish666-netizen.github.io",
      },
      body: JSON.stringify({
        mode: "tts",
        text: normalizedText,
        lang,
        ...(langName ? { langName } : {}),
        preStressed: prepared.preStressed,
      }),
      signal: AbortSignal.timeout(16000),
    });
    const upCt = (upstream.headers.get("content-type") || "").toLowerCase();
    const upProv = upstream.headers.get("x-tts-provider") || "";
    const upHyd = upstream.headers.get("x-tts-hydrogen") || "";
    const upReason = upstream.headers.get("x-tts-fallback-reason") || "";
    const rejectUkForBe = lang.startsWith("be") && /(?:\(uk\)|\buk\b)/i.test(upProv);
    if (upstream.ok && upCt.startsWith("audio/") && !rejectUkForBe) {
      const arr = Buffer.from(await upstream.arrayBuffer());
      if (arr.length > 256) {
        upstreamAudio = arr;
        upstreamMime = upCt.split(";")[0];
        upstreamProvider = upProv || "Cloudflare Worker TTS";
        if (upReason) upstreamFallbackReason = upReason;
        if (!prepared.hydrogenApplied && upHyd) hydrogenHeader = upHyd;
      }
    }
  } catch {}

  if (!upstreamAudio) {
    hydrogenHeader = prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "baseline-rules";
    const directAudio = await synthesizeDirectApiTts(normalizedText, lang);
    if (directAudio?.buf?.length) {
      upstreamAudio = directAudio.buf;
      upstreamMime = directAudio.mimeType || "audio/mpeg";
      upstreamProvider = directAudio.provider;
    }
  }

  // Fallback: Google Cloud TTS (for be, phonetizes stressed Minsk Belarusian onto ru — never uk; skips Polish)
  if (!upstreamAudio) {
    hydrogenHeader = prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "baseline-rules";
    const fallback = await synthesizeGoogleTranslateTtsFallback(normalizedText, lang);
    if (fallback?.buf?.length) {
      upstreamAudio = fallback.buf;
      upstreamMime = fallback.mimeType || "audio/mpeg";
      upstreamProvider = fallback.provider;
    }
  }

  if (upstreamAudio && upstreamAudio.length > 256) {
    saveLocalCachedTts(hash, upstreamAudio, {
      mimeType: upstreamMime,
      provider: upstreamProvider,
      hydrogen: hydrogenHeader,
    });
    res.setHeader("Content-Type", upstreamMime);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-TTS-Cache", "MISS");
    res.setHeader("X-TTS-Voice", voiceName);
    res.setHeader("X-TTS-Hydrogen", String(hydrogenHeader).replace(/[^\x20-\x7e]/g, "-"));
    if (upstreamProvider) res.setHeader("X-TTS-Provider", String(upstreamProvider).replace(/[^\x20-\x7e]/g, "-"));
    if (upstreamFallbackReason) res.setHeader("X-TTS-Fallback-Reason", String(upstreamFallbackReason).replace(/[^\x20-\x7e]/g, " "));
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
