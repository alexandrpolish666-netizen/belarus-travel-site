import express from "express";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import crypto from "node:crypto";
import vm from "node:vm";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import {
  normalizeTtsInput,
  phonetizeBelarusianForTts,
  prepareSpeechWithHydrogen,
} from "./tts-hydrogen.js";

const require = createRequire(import.meta.url);

let _ttsAiClient = null;
let _ttsAiKey = "";
const hydrogenStressCache = new Map();
const HYDROGEN_STRESS_MODELS = [
  "gemini-2.5-flash-lite",
  "gemini-4-hydrogen",
  "gemini-flash-latest",
];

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
        new Promise((_, reject) => setTimeout(() => reject(new Error("Hydrogen stress timeout")), 2000)),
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

const PUBLIC_UPDATED_FILES = [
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
  "app-enhancements.js",
  "app-enhancements.css",
  "pwa-install.js",
  "sw.js",
  "tts-hydrogen.js",
  ...collectArchiveFiles(),
];

const PUBLIC_CORE_SITE_FILES = [
  "index.html",
  "travel-enhancements.js",
  "travel-enhancements.css",
  "travel-companion-ui.js",
  "travel-companion-ui.css",
  "app-enhancements.js",
  "app-enhancements.css",
  "pwa-install.js",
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
];

const DEV_BACKEND_DOWNLOAD_FILES = new Set([
  "server.js",
  "bot.mjs",
  "package.json",
  "Dockerfile",
  "cloudflare-worker/src/index.js",
  "cloudflare-worker/index.js",
  "cloudflare-worker-index.js",
  "cloudflare-worker/wrangler.toml",
  "cloudflare-worker/README.md",
]);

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

  let realBase = baseDir;
  try {
    realBase = fs.realpathSync(baseDir);
  } catch {
    realBase = baseDir;
  }

  for (const rel of relPaths) {
    const cleanRel = String(rel || "").replace(/^\/+/, "").replace(/\\/g, "/");
    if (!cleanRel || cleanRel.includes("..") || cleanRel.includes("\0")) continue;
    const abs = path.resolve(baseDir, cleanRel);
    if (!abs.startsWith(baseDir + path.sep) || !fs.existsSync(abs)) continue;
    let realAbs;
    try {
      realAbs = fs.realpathSync(abs);
    } catch {
      continue;
    }
    if (!realAbs.startsWith(realBase + path.sep)) continue;
    const stat = fs.statSync(realAbs);
    if (!stat.isFile()) continue;

    const rawData = fs.readFileSync(realAbs);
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
  for (const dirName of ["archive", "postcards", "audio", "models"]) {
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
  ...PUBLIC_UPDATED_FILES,
  ...PUBLIC_CORE_SITE_FILES,
  ...collectArchiveFiles(),
]);

function isAuthorizedDevExportReq(req) {
  if (process.env.ALLOW_DEV_EXPORT !== "true") return false;
  if (req.headers["x-forwarded-for"]) return false;
  const remote = String(req.socket?.remoteAddress || "");
  return remote === "127.0.0.1" || remote === "::1" || remote === "::ffff:127.0.0.1";
}

const I18N_CACHE_FILE = path.join(__dirname, ".cache", "i18n-translations.json");
const SERVER_I18N_CACHE = new Map();
const MAX_SERVER_CACHE_PER_LANG = 3500;
let i18nSaveTimer = null;

const WORLD_LANG_NAMES_BY_CODE = {};

function loadBundledI18nDicts() {
  const dicts = {};
  const mergeDict = (lang, entries) => {
    if (!entries || typeof entries !== "object") return;
    if (!dicts[lang]) dicts[lang] = {};
    for (const [k, v] of Object.entries(entries)) {
      if (typeof v === "string" && v.trim()) {
        dicts[lang][k] = v.trim();
      }
    }
  };
  try {
    const sandbox = {
      console,
      Date,
      Math,
      Set,
      Map,
      Array,
      Object,
      String,
      Number,
      Boolean,
      RegExp,
      JSON,
      Error,
      Promise,
    };
    sandbox.globalThis = sandbox;
    sandbox.window = sandbox;
    vm.createContext(sandbox);
    const dictsPath = path.join(__dirname, "i18n-dicts.js");
    if (fs.existsSync(dictsPath)) {
      vm.runInContext(fs.readFileSync(dictsPath, "utf8"), sandbox, { timeout: 1000 });
    }
    const i18nPath = path.join(__dirname, "i18n.js");
    if (fs.existsSync(i18nPath)) {
      vm.runInContext(fs.readFileSync(i18nPath, "utf8"), sandbox, { timeout: 1500 });
    }
    const api = sandbox.__belarusI18n;
    const builtin = api?.BUILTIN_TRANSLATIONS || sandbox.__BELARUS_BUILTIN_I18N;
    if (builtin && typeof builtin === "object") {
      for (const [lang, entries] of Object.entries(builtin)) {
        mergeDict(lang, entries);
      }
    }
    const worldLangs = Array.isArray(api?.WORLD_LANGUAGES) ? api.WORLD_LANGUAGES : [];
    for (const meta of worldLangs) {
      if (meta?.code && meta?.enName) {
        const code = String(meta.code).trim();
        WORLD_LANG_NAMES_BY_CODE[code] = String(meta.enName).trim();
        const base = code.split("-")[0].toLowerCase();
        if (!WORLD_LANG_NAMES_BY_CODE[base]) {
          WORLD_LANG_NAMES_BY_CODE[base] = String(meta.enName).trim();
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
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return;
    for (const [lang, entries] of Object.entries(parsed)) {
      if (
        !entries ||
        typeof entries !== "object" ||
        Array.isArray(entries) ||
        lang === "__proto__" ||
        lang === "constructor" ||
        lang === "prototype" ||
        !/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/i.test(lang)
      ) {
        continue;
      }
      const m = new Map();
      for (const [k, v] of Object.entries(entries)) {
        if (
          k !== "__proto__" &&
          k !== "constructor" &&
          k !== "prototype" &&
          typeof v === "string" &&
          v.trim()
        ) {
          m.set(k, v.trim());
        }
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
  if (
    !cleanDst ||
    /\[\[\[S\s*9\]\]\]/i.test(cleanDst) ||
    /\[\[\[|\]\]\]|###\s*\d+\s*###/.test(cleanDst)
  ) {
    return "";
  }
  const base = String(targetLang || "ru").split("-")[0].toLowerCase();
  if (base === "be" && /[їєґЇЄҐ]/.test(cleanDst)) {
    return "";
  }
  const isCyr = isCyrillicLangCode(targetLang);
  if (!isCyr && /[\u0400-\u04FF]/.test(cleanDst) && /[а-яё]{3,}/i.test(cleanDst)) {
    return "";
  }
  if (!isCyr && cleanDst.toLowerCase() === cleanSrc.toLowerCase() && /[\u0400-\u04FF]/.test(cleanSrc)) {
    return "";
  }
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
let workerTranslateModeUnsupportedUntil = 0;

async function translateBatchesDirectGemini(items, cleanLang, targetLangName, translatedByNorm, batchSize = 24, concurrency = 4) {
  const ai = getGeminiTtsClient();
  if (!ai || !items.length) return;
  const batches = [];
  for (let i = 0; i < items.length; i += batchSize) {
    batches.push(items.slice(i, i + batchSize));
  }
  const beStyleNote =
    cleanLang === "be"
      ? " Use concise, natural, soft modern Belarusian phrasing without Ukrainianisms, Russianisms, or heavy bureaucratic style."
      : "";
  await runConcurrentPool(batches, concurrency, async (batch) => {
    const prompt = `Translate every string in the JSON array below into ${targetLangName || cleanLang} (language code "${cleanLang}").${beStyleNote} Return ONLY a valid JSON array of translated strings in the exact same order and exact length ${batch.length}, with no markdown fences or commentary:\n\n${JSON.stringify(batch)}`;
    for (const model of ["gemini-2.5-flash-lite", "gemini-2.5-flash"]) {
      try {
        const response = await Promise.race([
          ai.models.generateContent({
            model,
            contents: prompt,
            config: { temperature: 0.1, maxOutputTokens: 2048 },
          }),
          new Promise((_, reject) => setTimeout(() => reject(new Error("Gemini translate timeout")), 9000)),
        ]);
        const text = typeof response?.text === "string" ? response.text.trim() : "";
        const match = text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim().match(/\[[\s\S]*\]/);
        const payload = match ? JSON.parse(match[0]) : null;
        if (Array.isArray(payload) && payload.length === batch.length) {
          let added = 0;
          batch.forEach((src, idx) => {
            const acc = acceptServerTranslation(src, payload[idx], cleanLang);
            if (acc) {
              translatedByNorm.set(src, acc);
              added += 1;
            }
          });
          if (added > 0) return;
        }
      } catch {}
    }
  });
}

function parseWorkerTaggedTranslations(rawText, count) {
  const out = new Array(count).fill("");
  const str = String(rawText || "").replace(/\r\n/g, "\n").trim();
  if (!str) return out;
  const markerRe = /###\s*(\d+)\s*###\s*/g;
  const hits = [];
  let match;
  while ((match = markerRe.exec(str)) !== null) {
    hits.push({
      idx: Number(match[1]) - 1,
      contentStart: match.index + match[0].length,
      markerStart: match.index,
    });
  }
  if (hits.length > 0) {
    for (let i = 0; i < hits.length; i += 1) {
      const h = hits[i];
      if (h.idx < 0 || h.idx >= count) continue;
      const nextStart = i + 1 < hits.length ? hits[i + 1].markerStart : str.length;
      const val = str.slice(h.contentStart, nextStart).replace(/^[\s"«»]+|[\s"«»]+$/g, "").trim();
      if (val && !out[h.idx]) out[h.idx] = val;
    }
    return out;
  }
  if (count === 1) {
    out[0] = str.replace(/^###\s*1\s*###\s*/i, "").trim();
  }
  return out;
}

async function translateBatchesViaWorker(items, cleanLang, targetLangName, translatedByNorm, maxItemsPerBatch = 12, concurrency = 8, timeoutMs = 12000) {
  if (!items.length) return;
  let remaining = items.filter((s) => !translatedByNorm.has(s));
  if (!remaining.length) return;

  // 1) Fast Worker native mode:"translate" (Edge GTX + Gemini + Workers AI when updated worker is active)
  if (Date.now() >= workerTranslateModeUnsupportedUntil) {
    const txBatches = [];
    for (let i = 0; i < remaining.length; i += 24) {
      txBatches.push(remaining.slice(i, i + 24));
    }
    let gotAnyTx = false;
    await runConcurrentPool(txBatches, 4, async (batch) => {
      try {
        const upstream = await fetch(WORKER_UPSTREAM_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Origin: "https://alexandrpolish666-netizen.github.io",
          },
          body: JSON.stringify({
            mode: "translate",
            targetLang: cleanLang,
            targetLangName: String(targetLangName || cleanLang),
            texts: batch,
          }),
          signal: AbortSignal.timeout(10000),
        });
        if (!upstream.ok) return;
        const json = await upstream.json().catch(() => null);
        const arr = Array.isArray(json?.translations) ? json.translations : null;
        if (!arr || arr.length !== batch.length) return;
        batch.forEach((src, i) => {
          const acc = acceptServerTranslation(src, arr[i], cleanLang);
          if (acc && acc.toLowerCase() !== src.toLowerCase()) {
            translatedByNorm.set(src, acc);
            gotAnyTx = true;
          }
        });
      } catch {}
    });
    if (!gotAnyTx && remaining.length >= 2) {
      workerTranslateModeUnsupportedUntil = Date.now() + 3 * 60_000;
    }
    remaining = items.filter((s) => !translatedByNorm.has(s));
    if (!remaining.length) return;
  }

  // 2) Compact tagged batches for Worker mode:"chat" (<= 1250 chars so Worker 1400-char limit never triggers 400)
  const beStyleNote =
    cleanLang === "be"
      ? " Natural modern Belarusian (no Ukrainian)."
      : "";
  const buildChatBatches = (list, itemCap) => {
    const batches = [];
    let cur = [];
    let chars = 165;
    for (const raw of list) {
      const s = String(raw || "").trim().slice(0, 950);
      if (!s) continue;
      const lineLen = s.length + 12;
      if (cur.length && (cur.length >= itemCap || chars + lineLen > 1250)) {
        batches.push(cur);
        cur = [];
        chars = 165;
      }
      cur.push(raw);
      chars += lineLen;
    }
    if (cur.length) batches.push(cur);
    return batches;
  };

  const runChatBatches = async (batches) => {
    await runConcurrentPool(batches, concurrency, async (batch) => {
      try {
        const numbered = batch.map((s, idx) => `###${idx + 1}### ${String(s).trim().slice(0, 950)}`).join("\n");
        const prompt = `Translate into ${targetLangName || cleanLang} (${cleanLang}).${beStyleNote} Keep ###N### tags, output only translated lines:\n${numbered}`;
        if (prompt.length > 1390) return;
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
        const parsed = parseWorkerTaggedTranslations(text, batch.length);
        batch.forEach((src, i) => {
          const acc = acceptServerTranslation(src, parsed[i], cleanLang);
          if (acc) translatedByNorm.set(src, acc);
        });
      } catch {}
    });
  };

  await runChatBatches(buildChatBatches(remaining, maxItemsPerBatch));
  const retryList = remaining.filter((s) => !translatedByNorm.has(s));
  if (retryList.length > 0) {
    await runChatBatches(buildChatBatches(retryList, retryList.length > 2 ? 2 : 1));
  }
}

async function translateBatchesViaMyMemory(items, cleanLang, translatedByNorm, sourceLang = "") {
  if (!items.length) return;
  const mmTarget = cleanLang === "zh-CN" || cleanLang === "zh-TW" ? cleanLang : cleanLang.split("-")[0];
  const explicitSrc = String(sourceLang || (mmTarget === "ru" ? "auto" : "ru")).trim();
  const mmSrc = explicitSrc === "zh-CN" || explicitSrc === "zh-TW" ? explicitSrc : explicitSrc.split("-")[0];
  if (!mmSrc || mmSrc === "auto" || mmSrc === mmTarget) return;
  await runConcurrentPool(items.slice(0, 32), 4, async (src) => {
    const clean = String(src || "").trim().slice(0, 480);
    if (!clean) return;
    try {
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${encodeURIComponent(`${mmSrc}|${mmTarget}`)}`;
      const r = await fetch(url, {
        headers: { Accept: "application/json" },
        signal: AbortSignal.timeout(4500),
      });
      if (!r.ok) return;
      const json = await r.json().catch(() => null);
      const tr = json?.responseData?.translatedText || "";
      if (!tr || /MYMEMORY WARNING/i.test(tr)) return;
      const acc = acceptServerTranslation(src, tr, cleanLang);
      if (acc) translatedByNorm.set(src, acc);
    } catch {}
  });
}

async function translateTextsFast(rawTexts, targetLang, targetLangName = "", sourceLang = "") {
  const list = Array.isArray(rawTexts)
    ? rawTexts.slice(0, 120).map((t) => String(t ?? "").slice(0, 1200)).filter((t) => t.trim().length > 0)
    : [];
  const rawLangInput = String(targetLang || "ru").trim() || "ru";
  const rawLang = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/i.test(rawLangInput) ? rawLangInput : "ru";
  const cleanLang = rawLang.split("-")[0].toLowerCase() === "uk" ? "ru" : rawLang;
  const resolvedLangName =
    String(targetLangName || "").trim() ||
    WORLD_LANG_NAMES_BY_CODE[cleanLang] ||
    WORLD_LANG_NAMES_BY_CODE[cleanLang.split("-")[0].toLowerCase()] ||
    cleanLang;
  const cleanSourceLang = String(sourceLang || "").trim();
  const translations = {};
  const hasForeignLetters = (str) => /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0402-\u040F\u0452-\u045F\u0490-\u0491\u0530-\u05FF\u0600-\u06FF\u0750-\u07FF\u0900-\u0DFF\u0E00-\u10FF\u1200-\u137F\u1780-\u17FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/.test(str);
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
      await translateBatchesDirectGemini(retrySingles, cleanLang, resolvedLangName, translatedByNorm, 24, 4);
      const stillAfterGem = retrySingles.filter((s) => !translatedByNorm.has(s));
      if (stillAfterGem.length > 0) {
        await translateBatchesViaWorker(stillAfterGem, cleanLang, resolvedLangName, translatedByNorm, 12, 8, 12000);
      }
      const stillAfterWorker = retrySingles.filter((s) => !translatedByNorm.has(s));
      if (stillAfterWorker.length > 0) {
        await translateBatchesViaMyMemory(stillAfterWorker, cleanLang, translatedByNorm, gtxSource);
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

const BLOCKED_STATIC_EXACT = new Set([
  "/server.js",
  "/bot.mjs",
  "/package.json",
  "/package-lock.json",
  "/bun.lock",
  "/bun.lockb",
  "/dockerfile",
  "/walkthrough.md",
  "/metadata.json",
  "/firebase-blueprint.json",
  "/firebase-applet-config.json",
  "/tsconfig.json",
  "/cloudflare-worker-index.js",
  "/archive/pp",
]);

const BLOCKED_STATIC_PREFIXES = [
  "/android/",
  "/scripts/",
  "/src/",
  "/cloudflare-worker/",
  "/.git/",
  "/.github/",
  "/.cache/",
  "/.aistudio/",
  "/.playwright-cli/",
];

const BLOCKED_STATIC_EXT_RE = /\.(?:mjs|ts|tsx|md|toml|bat|lock|lockb|sh|env|ya?ml|pem|key|kt|kts|gradle|pro|properties|jks|keystore|p12|apk|aab|db|sqlite|rules|xml|map)$/i;

const ALLOWED_REFERENCE_HOSTS = new Set([
  "commons.wikimedia.org",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "alexandrpolish666-netizen.github.io",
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
  "image",
]);

const VALID_SYNC_PLACE_IDS = new Set([
  "vitebsk-station",
  "novogrudok",
  "mir",
  "nesvizh",
  "lida",
  "grodno",
  "kolozha",
  "torhovaya",
  "gervyaty",
  "kossovo",
  "ruzhany",
  "kamenets",
  "polotsk",
  "euphrosyne",
  "minsk",
  "troitskoye",
  "gomel",
  "krasnybereg",
  "zhilichi",
]);

const DANGEROUS_PROTO_KEYS = new Set(["__proto__", "constructor", "prototype"]);
const VALID_LANG_TAG_RE = /^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})?$/i;
const VALID_SYNC_KEY_RE = /^(?:tg_\d{4,20}|room_[A-Za-z0-9_-]{3,48})$/;
const ALLOWED_HTTP_METHODS = new Set(["GET", "HEAD", "POST", "OPTIONS"]);

function sanitizeJsonObject(value, depth = 0) {
  if (depth > 8 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => sanitizeJsonObject(item, depth + 1));
  const out = {};
  for (const key of Object.keys(value)) {
    if (DANGEROUS_PROTO_KEYS.has(key)) continue;
    out[key] = sanitizeJsonObject(value[key], depth + 1);
  }
  return out;
}

function isSafeReferenceUrl(rawUrl) {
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
  return ALLOWED_REFERENCE_HOSTS.has(parsed.hostname.toLowerCase());
}

function cleanPlainTextField(raw, maxLen = 600) {
  return String(raw || "")
    .replace(/[\u0000-\u001F\u007F<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}

function resolveAllowedCorsOrigin(originHeader) {
  const origin = String(originHeader || "").trim();
  if (!origin) return "";
  if (
    origin === "https://alexandrpolish666-netizen.github.io" ||
    origin === "https://appassets.androidplatform.net" ||
    origin === "https://web.telegram.org" ||
    /^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/i.test(origin) ||
    /^https:\/\/[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:run\.app|aistudio\.google\.com|googleusercontent\.com)$/i.test(origin)
  ) {
    return origin;
  }
  return "";
}

function applyApiCors(req, res, exposeHeaders = "") {
  const allowedOrigin = resolveAllowedCorsOrigin(req.headers.origin);
  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (exposeHeaders) res.setHeader("Access-Control-Expose-Headers", exposeHeaders);
    res.setHeader("Access-Control-Max-Age", "86400");
    res.setHeader("Vary", "Origin");
  }
  return allowedOrigin;
}

function createIpRateLimiter(maxHits, windowMs) {
  const buckets = new Map();
  return (req, res, next) => {
    const ip = String(req.ip || req.socket?.remoteAddress || "unknown");
    const now = Date.now();
    if (buckets.size > 2000) {
      for (const [k, entry] of buckets.entries()) {
        if (entry.resetAt <= now) buckets.delete(k);
      }
      if (buckets.size >= 5000) {
        const oldestKey = buckets.keys().next().value;
        if (oldestKey !== undefined) buckets.delete(oldestKey);
      }
    }
    let bucket = buckets.get(ip);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(ip, bucket);
    }
    bucket.count += 1;
    if (bucket.count > maxHits) {
      res.setHeader("Retry-After", String(Math.max(1, Math.ceil((bucket.resetAt - now) / 1000))));
      return res.status(429).json({ error: "Слишком много запросов. Попробуйте через минуту." });
    }
    return next();
  };
}

const apiGlobalRateLimit = createIpRateLimiter(240, 60_000);
const translateRateLimit = createIpRateLimiter(90, 60_000);
const workerRateLimit = createIpRateLimiter(45, 60_000);
const ttsRateLimit = createIpRateLimiter(60, 60_000);
const downloadRateLimit = createIpRateLimiter(45, 60_000);
const zipDownloadRateLimit = createIpRateLimiter(12, 60_000);

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

app.use((req, res, next) => {
  if (!ALLOWED_HTTP_METHODS.has(String(req.method || "").toUpperCase())) {
    return res.status(405).json({ error: "Метод не поддерживается." });
  }
  return next();
});

app.use((req, res, next) => {
  if (req.method !== "GET" || req.headers.range) return next();
  if (req.path.startsWith("/api/download")) return next();
  const ae = String(req.headers["accept-encoding"] || "").toLowerCase();
  if (!/\bgzip\b/.test(ae)) return next();

  const origWriteHead = res.writeHead.bind(res);
  const origWrite = res.write.bind(res);
  const origEnd = res.end.bind(res);
  let decided = false;
  let needGzDrain = false;
  let gz = null;

  const ensureDecision = () => {
    if (decided) return;
    decided = true;
    if (res.statusCode < 200 || res.statusCode >= 300 || res.statusCode === 204) return;
    if (res.getHeader("content-encoding")) return;
    const ct = String(res.getHeader("content-type") || "").toLowerCase();
    if (!/(?:^text\/|javascript|json|manifest\+json|svg\+xml|xml|wasm)/i.test(ct)) return;
    const len = Number(res.getHeader("content-length") || 0);
    if (len > 0 && len < 1024) return;

    res.removeHeader("content-length");
    res.setHeader("Content-Encoding", "gzip");
    const prevVary = String(res.getHeader("vary") || "").trim();
    res.setHeader("Vary", prevVary ? (/\baccept-encoding\b/i.test(prevVary) ? prevVary : `${prevVary}, Accept-Encoding`) : "Accept-Encoding");

    gz = zlib.createGzip({ level: 6 });
    gz.on("data", (chunk) => {
      if (!res.writableEnded && origWrite(chunk) === false) {
        gz.pause();
      }
    });
    gz.on("drain", () => {
      if (needGzDrain && !res.writableEnded) {
        needGzDrain = false;
        res.emit("drain");
      }
    });
    res.on("drain", () => {
      try { gz?.resume(); } catch {}
    });
    gz.on("end", () => {
      if (!res.writableEnded) origEnd();
    });
    gz.on("error", () => {
      if (!res.writableEnded) origEnd();
    });
    res.on("close", () => {
      try { gz?.destroy(); } catch {}
    });
  };

  res.writeHead = function patchedWriteHead(statusCode, reasonPhrase, headers) {
    if (typeof reasonPhrase === "object" && reasonPhrase !== null) {
      for (const [k, v] of Object.entries(reasonPhrase)) res.setHeader(k, v);
      ensureDecision();
      return origWriteHead(statusCode);
    }
    if (typeof headers === "object" && headers !== null) {
      for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
    }
    ensureDecision();
    return reasonPhrase ? origWriteHead(statusCode, reasonPhrase) : origWriteHead(statusCode);
  };

  res.write = function patchedWrite(chunk, encoding, cb) {
    ensureDecision();
    if (gz) {
      const ok = gz.write(chunk, encoding, cb);
      if (!ok) needGzDrain = true;
      return ok;
    }
    return origWrite(chunk, encoding, cb);
  };

  res.end = function patchedEnd(chunk, encoding, cb) {
    ensureDecision();
    if (gz) {
      if (typeof chunk === "function") return gz.end(chunk);
      if (chunk !== undefined && chunk !== null) {
        return gz.end(chunk, encoding, cb);
      }
      return gz.end(cb);
    }
    return origEnd(chunk, encoding, cb);
  };

  return next();
});

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(self), microphone=(self), geolocation=(self)");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  res.setHeader("X-Permitted-Cross-Domain-Policies", "none");
  res.setHeader("X-DNS-Prefetch-Control", "off");
  res.setHeader("Origin-Agent-Cluster", "?1");
  if (req.secure || String(req.headers["x-forwarded-proto"] || "").toLowerCase() === "https") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  if (req.path.startsWith("/api/")) {
    res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
  }
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://unpkg.com https://cdn.jsdelivr.net https://ajax.googleapis.com https://telegram.org https://api-maps.yandex.ru https://yastatic.net https://*.yastatic.net https://yandex.ru https://yandex.by https://*.yandex.ru https://*.yandex.net https://maps.googleapis.com https://*.googleapis.com https://www.gstatic.com https://*.gstatic.com https://apis.google.com https://huggingface.co https://*.huggingface.co https://cdnjs.cloudflare.com",
      "worker-src 'self' blob: https:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://unpkg.com https://cdn.jsdelivr.net https://yastatic.net https://*.yastatic.net https://api-maps.yandex.ru https://*.yandex.ru",
      "font-src 'self' data: blob: https:",
      "img-src 'self' data: blob: https:",
      "media-src 'self' data: blob: https:",
      "connect-src 'self' data: blob: https:",
      "frame-src 'self' https://oauth.telegram.org https://telegram.org",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com https://*.run.app https://web.telegram.org https://*.telegram.org",
    ].join("; "),
  );
  next();
});

app.use((req, res, next) => {
  const rawOriginal = String(req.originalUrl || req.url || "/");
  if (rawOriginal.length > 2048) {
    return res.status(414).json({ error: "Слишком длинный URI запроса." });
  }
  if (
    rawOriginal.includes("\0") ||
    /%00|%252e|%c0%ae/i.test(rawOriginal) ||
    rawOriginal.includes("\\")
  ) {
    return res.status(403).json({ error: "Доступ запрещён." });
  }
  let decoded = req.path || "/";
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    return res.status(400).json({ error: "Некорректный путь запроса." });
  }
  if (decoded.includes("\0") || decoded.includes("\\")) {
    return res.status(403).json({ error: "Доступ запрещён." });
  }
  const normalized = decoded.replace(/\/+/g, "/").replace(/\\/g, "/");
  const lower = normalized.toLowerCase();
  const segments = normalized.split("/").filter(Boolean);
  if (
    segments.some((seg) => seg === ".." || seg.startsWith(".")) ||
    BLOCKED_STATIC_PREFIXES.some((prefix) => lower === prefix.slice(0, -1) || lower.startsWith(prefix)) ||
    lower.includes("запустить сайт.bat") ||
    BLOCKED_STATIC_EXACT.has(lower) ||
    BLOCKED_STATIC_EXT_RE.test(lower)
  ) {
    return res.status(403).json({ error: "Доступ запрещён." });
  }
  return next();
});

app.use((req, res, next) => {
  const isPostApi = req.method === "POST" && (req.path.startsWith("/api/") || req.path === "/tts");
  if (!isPostApi) return next();

  const originHeader = String(req.headers.origin || "").trim();
  if (originHeader) {
    const reqHost = String(req.headers["x-forwarded-host"] || req.headers.host || "")
      .split(",")[0]
      .trim()
      .toLowerCase();
    let originHost = "";
    try {
      originHost = new URL(originHeader).host.toLowerCase();
    } catch {}
    const isAllowed = Boolean(resolveAllowedCorsOrigin(originHeader)) || (reqHost && originHost === reqHost);
    if (!isAllowed) {
      return res.status(403).json({ error: "Недопустимый источник запроса." });
    }
  }

  const ct = String(req.headers["content-type"] || "").toLowerCase();
  if (!ct.includes("application/json")) {
    return res.status(415).json({ error: "Ожидается Content-Type: application/json." });
  }
  return next();
});

app.use("/api/", apiGlobalRateLimit);

app.use(express.json({ limit: "2mb" }));
app.use((err, _req, res, next) => {
  if (err && (err.type === "entity.parse.failed" || err.status === 400)) {
    return res.status(400).json({ error: "Некорректный JSON." });
  }
  if (err && err.type === "entity.too.large") {
    return res.status(413).json({ error: "Слишком большой размер запроса." });
  }
  return next(err);
});
app.use((req, _res, next) => {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeJsonObject(req.body);
  }
  next();
});

function validateTranslatePayload(body) {
  if (!Array.isArray(body?.texts)) {
    return { error: "Поле texts должно быть массивом строк." };
  }
  if (body.texts.length > 120) {
    return { error: "Слишком много строк в одном пакете перевода (макс. 120)." };
  }
  const totalChars = body.texts.reduce(
    (sum, item) => sum + (typeof item === "string" ? Math.min(item.length, 1200) : 0),
    0,
  );
  if (totalChars > 24000) {
    return { error: "Слишком большой суммарный объём текста для перевода." };
  }
  const rawTarget = body?.targetLang === undefined || body?.targetLang === "" ? "ru" : String(body.targetLang).trim();
  if (!VALID_LANG_TAG_RE.test(rawTarget)) {
    return { error: "Некорректный код целевого языка." };
  }
  const rawSource = body?.sourceLang === undefined || body?.sourceLang === "" ? "" : String(body.sourceLang).trim();
  if (rawSource && rawSource !== "auto" && !VALID_LANG_TAG_RE.test(rawSource)) {
    return { error: "Некорректный код исходного языка." };
  }
  return {
    texts: body.texts,
    targetLang: rawTarget,
    targetLangName: typeof body?.targetLangName === "string" ? cleanPlainTextField(body.targetLangName, 64) : "",
    sourceLang: rawSource,
  };
}

app.options(["/api/translate", "/api/alice-worker"], (req, res) => {
  applyApiCors(req, res);
  return res.sendStatus(204);
});

app.post("/api/translate", translateRateLimit, async (req, res) => {
  applyApiCors(req, res);
  try {
    const validated = validateTranslatePayload(req.body);
    if (validated.error) {
      return res.status(400).json({ error: validated.error });
    }
    const result = await translateTextsFast(
      validated.texts,
      validated.targetLang,
      validated.targetLangName,
      validated.sourceLang,
    );
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(result);
  } catch {
    return res.status(502).json({ error: "Ошибка перевода." });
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

async function synthesizeDirectApiTts(normalizedText, langCode = "ru", langName = "") {
  const cleanText = String(normalizedText || "").trim().slice(0, 1400);
  if (!cleanText) return null;
  const baseLang = String(langCode || "ru").trim().toLowerCase().split("-")[0] || "ru";

  // 1. Unified single voice (Gemini Kore) FIRST across ALL languages
  //    Preserves Belarusian (be) gold-standard style and phonology 100% unchanged.
  const ttsAi = getGeminiTtsClient();
  if (ttsAi) {
    const ttsStyle =
      baseLang === "be"
        ? "Native Minsk female speaker of standard literary Belarusian. Calm, laconic, crisp museum-guide cadence—concise and natural, never theatrical or sing-song. Authentic Belarusian phonology strictly distinct from Ukrainian and Russian: clear akanne and yakanne on unstressed vowels, soft dzekanne (dz') and tsekanne (ts') before soft vowels, strictly hard ch and r, gentle voiced fricative h (ɣ), smooth bilabial short u (ў as [w])."
        : `Native ${langName || langCode || baseLang} speaker with calm, laconic, articulate female museum-guide cadence—concise and natural, never theatrical or sing-song.`;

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
        new Promise((_, reject) => setTimeout(() => reject(new Error("Gemini 3.8 TTS timeout")), 3800)),
      ]);
      const audioPart = (response?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
      if (audioPart?.inlineData?.data) {
        const rawBuf = Buffer.from(audioPart.inlineData.data, "base64");
        if (rawBuf.length > 256) {
          const wrapped = wrapServerPcmL16ToWav(rawBuf, audioPart.inlineData.mimeType || "audio/wav");
          return { ...wrapped, provider: `Gemini Human TTS - Kore (${baseLang})` };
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
            signal: AbortSignal.timeout(3200),
          }
        );
        if (r.ok) {
          const data = await r.json().catch(() => null);
          const audioPart = (data?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
          if (audioPart?.inlineData?.data) {
            const rawBuf = Buffer.from(audioPart.inlineData.data, "base64");
            if (rawBuf.length > 256) {
              const wrapped = wrapServerPcmL16ToWav(rawBuf, audioPart.inlineData.mimeType || "audio/L16;rate=24000");
              return { ...wrapped, provider: `Gemini Human TTS - 2.5 Kore (${baseLang})` };
            }
          }
        }
      } catch {}
    }
  }

  // 2. Optional secondary fallbacks if Gemini Kore is unavailable
  const openaiKey = String(process.env.OPENAI_API_KEY || "").trim();
  if (openaiKey) {
    try {
      const r = await fetch("https://api.openai.com/v1/audio/speech", {
        method: "POST",
        headers: { Authorization: `Bearer ${openaiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: "tts-1", voice: process.env.OPENAI_TTS_VOICE || "nova", input: cleanText, response_format: "mp3" }),
        signal: AbortSignal.timeout(3800),
      });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 256) return { buf, mimeType: "audio/mpeg", provider: "OpenAI TTS - nova" };
      }
    } catch {}
  }

  const elKey = String(process.env.ELEVENLABS_API_KEY || "").trim();
  if (elKey) {
    try {
      const rawVoiceId = String(process.env.ELEVENLABS_VOICE_ID || "21m00Tcm4TlvDq8ikWAM").trim();
      const voiceId = /^[A-Za-z0-9_-]{8,64}$/.test(rawVoiceId) ? rawVoiceId : "21m00Tcm4TlvDq8ikWAM";
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
        method: "POST",
        headers: { "xi-api-key": elKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
        body: JSON.stringify({ text: cleanText, model_id: "eleven_multilingual_v2", voice_settings: { stability: 0.5, similarity_boost: 0.75 } }),
        signal: AbortSignal.timeout(3800),
      });
      if (r.ok) {
        const buf = Buffer.from(await r.arrayBuffer());
        if (buf.length > 256) return { buf, mimeType: "audio/mpeg", provider: "ElevenLabs - Multilingual V2" };
      }
    } catch {}
  }

  return null;
}

let skipLegacyChatterboxUntil = 0;
let skipUpstreamBeRawRuUntil = 0;

function isSafeBase64Payload(raw, maxLen) {
  if (typeof raw !== "string") return false;
  const trimmed = raw.trim();
  if (trimmed.length < 32 || trimmed.length > maxLen) return false;
  return /^[A-Za-z0-9+/=_-]+$/.test(trimmed);
}

function buildSafeWorkerPayload(mode, body, preparedTts = null, ttsLang = "ru", ttsLangName = "") {
  const effectiveMode = mode || "image";
  if (effectiveMode === "tts") {
    return {
      ok: true,
      payload: {
        mode: "tts",
        text: preparedTts?.text || "",
        lang: ttsLang,
        ...(ttsLangName ? { langName: ttsLangName } : {}),
        preStressed: Boolean(preparedTts?.preStressed),
      },
    };
  }
  if (effectiveMode === "hydrogen-stress") {
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    if (!text || text.length > 4000) return { error: "Текст для ударений должен быть от 1 до 4000 символов." };
    const lang = body?.lang === undefined || body?.lang === "" ? "ru" : String(body.lang).trim().toLowerCase();
    if (!VALID_LANG_TAG_RE.test(lang)) return { error: "Некорректный код языка." };
    return {
      ok: true,
      payload: {
        mode: "hydrogen-stress",
        text,
        lang: lang.split("-")[0] === "uk" ? "ru" : lang,
        ...(typeof body?.langName === "string" ? { langName: cleanPlainTextField(body.langName, 64) } : {}),
      },
    };
  }
  if (effectiveMode === "chat") {
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 1800) return { error: "Вопрос должен содержать от 1 до 1800 символов." };
    const rawLang = body?.lang === undefined || body?.lang === "" ? "ru" : String(body.lang).trim().toLowerCase();
    if (!VALID_LANG_TAG_RE.test(rawLang)) return { error: "Некорректный код языка." };
    const lang = rawLang.split("-")[0] === "uk" ? "ru" : rawLang;
    const placeId = typeof body?.placeId === "string" ? body.placeId.trim() : "";
    if (placeId && !VALID_SYNC_PLACE_IDS.has(placeId)) return { error: "Некорректный идентификатор места." };
    let history;
    if (Array.isArray(body?.history)) {
      history = body.history
        .slice(-12)
        .filter((h) => h && typeof h === "object" && typeof h.text === "string" && h.text.trim())
        .map((h) => ({
          role: h.role === "assistant" || h.role === "model" ? h.role : "user",
          text: String(h.text).trim().slice(0, 800),
        }));
    }
    return {
      ok: true,
      payload: {
        mode: "chat",
        prompt,
        lang,
        ...(typeof body?.langName === "string" ? { langName: cleanPlainTextField(body.langName, 64) } : {}),
        ...(placeId ? { placeId } : {}),
        ...(history?.length ? { history } : {}),
      },
    };
  }
  if (effectiveMode === "image" || !mode) {
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt || prompt.length > 1400) return { error: "Описание изображения должно содержать от 1 до 1400 символов." };
    const placeId = typeof body?.placeId === "string" ? body.placeId.trim() : "";
    if (placeId && !VALID_SYNC_PLACE_IDS.has(placeId)) return { error: "Некорректный идентификатор места." };
    const referenceImageUrl = typeof body?.referenceImageUrl === "string" ? body.referenceImageUrl.trim() : "";
    if (referenceImageUrl && !isSafeReferenceUrl(referenceImageUrl)) {
      return { error: "Недопустимый источник эталонного изображения." };
    }
    return {
      ok: true,
      payload: {
        ...(mode ? { mode: "image" } : {}),
        prompt,
        ...(placeId ? { placeId } : {}),
        ...(referenceImageUrl ? { referenceImageUrl } : {}),
        ...(typeof body?.rawRussian === "string" ? { rawRussian: body.rawRussian.trim().slice(0, 1200) } : {}),
        ...(typeof body?.factSummary === "string" ? { factSummary: cleanPlainTextField(body.factSummary, 500) } : {}),
        rawPrompt: Boolean(body?.rawPrompt),
        fresh: Boolean(body?.fresh || body?.noCache),
        lightweight: Boolean(body?.lightweight || body?.economy),
        preferNanoBanana: Boolean(body?.preferNanoBanana),
      },
    };
  }
  if (effectiveMode === "verify-visit" || effectiveMode === "verify-detail") {
    const placeId = typeof body?.placeId === "string" ? body.placeId.trim() : "";
    if (!VALID_SYNC_PLACE_IDS.has(placeId)) return { error: "Укажите корректное место." };
    if (!isSafeBase64Payload(body?.imageBase64, 1_800_000)) {
      return { error: "Некорректные данные изображения." };
    }
    const mimeType = String(body?.mimeType || "image/jpeg").trim().toLowerCase();
    if (!["image/jpeg", "image/png", "image/webp"].includes(mimeType)) {
      return { error: "Неподдерживаемый формат изображения." };
    }
    return {
      ok: true,
      payload: {
        mode: effectiveMode,
        placeId,
        imageBase64: body.imageBase64.trim(),
        mimeType,
        ...(typeof body?.detailPrompt === "string" ? { detailPrompt: cleanPlainTextField(body.detailPrompt, 240) } : {}),
        ...(body?.detailIndex !== undefined ? { detailIndex: Math.max(0, Math.min(8, Math.round(Number(body.detailIndex) || 0))) } : {}),
      },
    };
  }
  if (effectiveMode === "stt") {
    if (!isSafeBase64Payload(body?.audioBase64, 2_000_000)) {
      return { error: "Некорректные аудиоданные." };
    }
    const mimeType = String(body?.mimeType || "audio/webm").trim().toLowerCase();
    if (!/^audio\/[a-z0-9.+-]{2,24}$/i.test(mimeType)) {
      return { error: "Неподдерживаемый аудиоформат." };
    }
    const lang = body?.lang === undefined || body?.lang === "" ? "ru" : String(body.lang).trim().toLowerCase();
    if (!VALID_LANG_TAG_RE.test(lang)) return { error: "Некорректный код языка." };
    return {
      ok: true,
      payload: {
        mode: "stt",
        audioBase64: body.audioBase64.trim(),
        mimeType,
        lang: lang.split("-")[0] === "uk" ? "ru" : lang,
      },
    };
  }
  if (effectiveMode === "sync-pull" || effectiveMode === "sync-push") {
    const syncKey = typeof body?.syncKey === "string" ? body.syncKey.trim() : "";
    if (!VALID_SYNC_KEY_RE.test(syncKey)) {
      return { error: "Некорректный ключ синхронизации." };
    }
    if (effectiveMode === "sync-pull") {
      return { ok: true, payload: { mode: "sync-pull", syncKey } };
    }
    const rawState = body?.payload ?? body?.state;
    if (!rawState || typeof rawState !== "object" || Array.isArray(rawState)) {
      return { error: "Некорректные данные синхронизации." };
    }
    const serializedLen = JSON.stringify(rawState).length;
    if (serializedLen > 65536) {
      return { error: "Слишком большой объём состояния синхронизации." };
    }
    return { ok: true, payload: { mode: "sync-push", syncKey, payload: sanitizeJsonObject(rawState) } };
  }
  if (effectiveMode === "reviews-list") {
    const placeId = typeof body?.placeId === "string" ? body.placeId.trim() : "";
    if (!VALID_SYNC_PLACE_IDS.has(placeId)) {
      return { error: "Укажите корректный идентификатор места." };
    }
    return { ok: true, payload: { mode: "reviews-list", placeId } };
  }
  if (effectiveMode === "reviews-add") {
    const placeId = String(body?.placeId || "").trim();
    const cleanText = cleanPlainTextField(body?.text, 600);
    if (!VALID_SYNC_PLACE_IDS.has(placeId) || !cleanText) {
      return { error: "Укажите корректное место и текст отзыва." };
    }
    return {
      ok: true,
      payload: {
        mode: "reviews-add",
        placeId,
        text: cleanText,
        name: cleanPlainTextField(body?.name || "Путешественник", 24) || "Путешественник",
        rating: Math.max(1, Math.min(5, Math.round(Number(body?.rating) || 5))),
      },
    };
  }
  if (effectiveMode === "telegram-login-verify") {
    const user = body?.user && typeof body.user === "object" && !Array.isArray(body.user) ? body.user : null;
    const uid = user ? String(user.id || "").trim() : "";
    const hash = user ? String(user.hash || "").trim().toLowerCase() : "";
    const authDate = Number(user?.auth_date || 0);
    if (!/^\d{4,20}$/.test(uid) || !/^[0-9a-f]{64}$/.test(hash) || !Number.isFinite(authDate) || authDate <= 0) {
      return { error: "Некорректные данные входа Telegram." };
    }
    const cleanUser = {
      id: uid,
      auth_date: Math.trunc(authDate),
      hash,
      ...(typeof user.first_name === "string" ? { first_name: cleanPlainTextField(user.first_name, 64) } : {}),
      ...(typeof user.last_name === "string" ? { last_name: cleanPlainTextField(user.last_name, 64) } : {}),
      ...(typeof user.username === "string" ? { username: cleanPlainTextField(user.username, 64) } : {}),
      ...(typeof user.photo_url === "string" && /^https:\/\/t\.me\//i.test(user.photo_url) ? { photo_url: user.photo_url.slice(0, 300) } : {}),
    };
    return { ok: true, payload: { mode: "telegram-login-verify", user: cleanUser } };
  }
  if (effectiveMode === "ref-photo") {
    const targetUrl = String(body?.url || body?.referenceImageUrl || "").trim();
    if (!isSafeReferenceUrl(targetUrl)) {
      return { error: "Недопустимый источник эталонного изображения." };
    }
    return { ok: true, payload: { mode: "ref-photo", url: targetUrl } };
  }
  if (effectiveMode === "health" || effectiveMode === "bot-info" || effectiveMode === "maps-config") {
    return { ok: true, payload: { mode: effectiveMode } };
  }
  return { error: "Неподдерживаемый режим запроса." };
}

app.post("/api/alice-worker", workerRateLimit, async (req, res) => {
  applyApiCors(req, res, "X-TTS-Provider, X-TTS-Hydrogen");
  try {
    const mode = typeof req.body?.mode === "string" ? req.body.mode.trim() : "";
    if (mode && !ALLOWED_WORKER_MODES.has(mode)) {
      return res.status(400).json({ error: "Неподдерживаемый режим запроса." });
    }
    if (!mode && (typeof req.body?.prompt !== "string" || !req.body.prompt.trim())) {
      return res.status(400).json({ error: "Укажите корректный режим запроса." });
    }
    if (mode === "maps-config") {
      const googleMapsApiKey = String(
        process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || ""
      ).trim();
      const mapId = String(process.env.GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID").trim() || "DEMO_MAP_ID";
      res.setHeader("Cache-Control", "no-store");
      if (googleMapsApiKey) {
        return res.status(200).json({ googleMapsApiKey, mapId });
      }
    }
    if (mode === "translate") {
      const validated = validateTranslatePayload(req.body);
      if (validated.error) {
        return res.status(400).json({ error: validated.error });
      }
      const result = await translateTextsFast(
        validated.texts,
        validated.targetLang,
        validated.targetLangName,
        validated.sourceLang,
      );
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).json(result);
    }

    const isTts = mode === "tts" && typeof req.body?.text === "string" && req.body.text.trim();
    if (mode === "tts" && !isTts) {
      return res.status(400).json({ error: "Empty speech text" });
    }
    const rawTtsLangInput = req.body?.lang === undefined || req.body?.lang === "" ? "ru" : String(req.body.lang).trim().toLowerCase();
    if (isTts && !VALID_LANG_TAG_RE.test(rawTtsLangInput)) {
      return res.status(400).json({ error: "Некорректный код языка." });
    }
    const ttsLang = rawTtsLangInput.split("-")[0] === "uk" ? "ru" : rawTtsLangInput;
    const ttsLangName = typeof req.body?.langName === "string" ? cleanPlainTextField(req.body.langName, 64) : "";
    const preparedTts = isTts
      ? await prepareSpeechWithHydrogen({
          text: req.body.text,
          lang: ttsLang,
          langName: ttsLangName,
          preStressed: Boolean(req.body?.preStressed),
          callHydrogenFn: process.env.GEMINI_API_KEY ? callServerGeminiHydrogen : null,
          cache: hydrogenStressCache,
        })
      : null;
    const normalizedTtsText = preparedTts?.text || "";

    if (isTts && !normalizedTtsText) {
      return res.status(400).json({ error: "Empty speech text" });
    }

    const builtPayload = buildSafeWorkerPayload(mode, req.body, preparedTts, ttsLang, ttsLangName);
    if (!builtPayload.ok) {
      return res.status(400).json({ error: builtPayload.error || "Некорректные параметры запроса." });
    }
    const forwardBody = builtPayload.payload;

    res.setHeader("Cache-Control", "no-store");

    // Unified single voice (Gemini Kore) FIRST whenever GEMINI_API_KEY is available
    if (isTts && process.env.GEMINI_API_KEY) {
      const koreDirect = await synthesizeDirectApiTts(normalizedTtsText, ttsLang, ttsLangName);
      if (koreDirect?.buf?.length) {
        res.setHeader(
          "X-TTS-Hydrogen",
          String(preparedTts?.hydrogenApplied ? `stressed:${preparedTts.modelUsed}` : "baseline-rules").replace(/[^\x20-\x7e]/g, "-")
        );
        res.setHeader("X-TTS-Voice", /kore/i.test(koreDirect.provider) ? "Kore" : "fallback");
        res.setHeader("X-TTS-Provider", String(koreDirect.provider).replace(/[^\x20-\x7e]/g, "-"));
        res.setHeader("Content-Type", koreDirect.mimeType);
        return res.status(200).send(koreDirect.buf);
      }
    }

    const skipUpstreamNow = isTts && (Date.now() < skipLegacyChatterboxUntil || (ttsLang.startsWith("be") && Date.now() < skipUpstreamBeRawRuUntil));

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
          signal: AbortSignal.timeout(isTts ? 4150 : 34000),
        }).catch(() => null);

    const ct = (upstream?.headers.get("content-type") || "application/json").toLowerCase();
    const ttsProvider = upstream?.headers.get("x-tts-provider") || "";
    const ttsVoiceHdr = upstream?.headers.get("x-tts-voice") || "";
    const ttsFallbackReason = upstream?.headers.get("x-tts-fallback-reason") || "";
    const ttsWorkerHydrogen = upstream?.headers.get("x-tts-hydrogen") || "";
    const isLegacyChatterbox = isTts && /chatterbox|edge\s+neural|avaml|ava\s*multilingual/i.test(ttsProvider);
    const isUkrainianForBe = isTts && ttsLang.startsWith("be") && /(?:\(uk\)|\buk\b)/i.test(ttsProvider);
    const isRawRuForBe = isTts && ttsLang.startsWith("be") && /google cloud tts/i.test(ttsProvider) && !/be-by\s*-\s*soft/i.test(ttsProvider);

    if (upstream?.ok && ct.startsWith("audio/") && !isLegacyChatterbox && !isUkrainianForBe && !isRawRuForBe) {
      const hydrogenHdr = preparedTts?.hydrogenApplied
        ? `stressed:${preparedTts.modelUsed}`
        : (ttsWorkerHydrogen || "worker");
      res.setHeader("X-TTS-Hydrogen", String(hydrogenHdr).replace(/[^\x20-\x7e]/g, "-"));
      if (ttsProvider) res.setHeader("X-TTS-Provider", String(ttsProvider).replace(/[^\x20-\x7e]/g, "-"));
      const resolvedVoice = /kore/i.test(ttsProvider) ? "Kore" : ttsVoiceHdr;
      if (resolvedVoice) res.setHeader("X-TTS-Voice", String(resolvedVoice).replace(/[^\x20-\x7e]/g, "-"));
      if (ttsFallbackReason) res.setHeader("X-TTS-Fallback-Reason", String(ttsFallbackReason).replace(/[^\x20-\x7e]/g, " "));
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length > 15 * 1024 * 1024) {
        return res.status(502).json({ error: "Слишком большой аудиоответ сервиса." });
      }
      res.setHeader("Content-Type", ct);
      return res.status(upstream.status).send(buf);
    }

    if (isTts) {
      if (isLegacyChatterbox) {
        skipLegacyChatterboxUntil = Date.now() + 60000;
      }
      if (isRawRuForBe || isUkrainianForBe) {
        skipUpstreamBeRawRuUntil = Date.now() + 180000;
      }
      res.setHeader(
        "X-TTS-Hydrogen",
        String(preparedTts?.hydrogenApplied ? `stressed:${preparedTts.modelUsed}` : "baseline-rules").replace(/[^\x20-\x7e]/g, "-")
      );
      const directAudio = await synthesizeDirectApiTts(normalizedTtsText, ttsLang, ttsLangName);
      if (directAudio?.buf?.length) {
        res.setHeader("X-TTS-Provider", String(directAudio.provider).replace(/[^\x20-\x7e]/g, "-"));
        res.setHeader("Content-Type", directAudio.mimeType);
        return res.status(200).send(directAudio.buf);
      }
      const fastCloudAudio = await synthesizeGoogleTranslateTtsFallback(normalizedTtsText, ttsLang);
      if (fastCloudAudio?.buf?.length) {
        res.setHeader("X-TTS-Provider", String(fastCloudAudio.provider).replace(/[^\x20-\x7e]/g, "-"));
        res.setHeader("Content-Type", fastCloudAudio.mimeType);
        return res.status(200).send(fastCloudAudio.buf);
      }
      return res.status(502).json({ error: "TTS service temporarily unavailable" });
    }

    if (!upstream) {
      if (mode === "reviews-list") {
        return res.status(200).json({ ok: true, reviews: [] });
      }
      if (mode === "bot-info") {
        const botUsername = String(process.env.TELEGRAM_BOT_USERNAME || "").replace(/^@/, "").trim();
        return res.status(200).json({ ok: true, botUsername });
      }
      return res.status(502).json({ error: "Worker proxy error" });
    }
    if (!upstream.ok && mode === "reviews-list") {
      return res.status(200).json({ ok: true, reviews: [] });
    }
    if (!upstream.ok && mode === "bot-info") {
      const botUsername = String(process.env.TELEGRAM_BOT_USERNAME || "").replace(/^@/, "").trim();
      return res.status(200).json({ ok: true, botUsername });
    }
    if (ttsProvider) res.setHeader("X-TTS-Provider", String(ttsProvider).replace(/[^\x20-\x7e]/g, "-"));
    const textBody = await upstream.text();
    if (mode === "chat" && ct.includes("application/json")) {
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
  } catch {
    return res.status(502).json({
      error: "Ошибка обращения к сервису.",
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
  const allowedOrigin = resolveAllowedCorsOrigin(req.headers.origin);
  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "86400");
    res.setHeader("Vary", "Origin");
  }
  return res.sendStatus(204);
});

app.post(["/tts", "/api/tts"], ttsRateLimit, async (req, res) => {
  const allowedOrigin = resolveAllowedCorsOrigin(req.headers.origin);
  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Expose-Headers", "X-TTS-Cache, X-TTS-Voice, X-TTS-Provider, X-TTS-Hydrogen, X-TTS-Fallback-Reason");
    res.setHeader("Vary", "Origin");
  }

  const rawText = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!rawText || rawText.length > 4000) {
    return res.status(400).json({ error: "Текст озвучки должен быть от 1 до 4000 символов." });
  }

  const rawLang = req.body?.lang === undefined || req.body?.lang === "" ? "ru" : String(req.body.lang).trim().toLowerCase();
  if (!VALID_LANG_TAG_RE.test(rawLang)) {
    return res.status(400).json({ error: "Некорректный код языка." });
  }
  const lang = rawLang.split("-")[0] === "uk" ? "ru" : rawLang;
  const langName = typeof req.body?.langName === "string" ? cleanPlainTextField(req.body.langName, 64) : "";
  const voiceName = "Kore";

  // Run Hydrogen stress placement first for Cyrillic (and native rules for all world languages)
  const prepared = await prepareSpeechWithHydrogen({
    text: rawText,
    lang,
    langName,
    preStressed: Boolean(req.body?.preStressed),
    callHydrogenFn: process.env.GEMINI_API_KEY ? callServerGeminiHydrogen : null,
    cache: hydrogenStressCache,
  });
  const normalizedText = prepared.text;

  if (!normalizedText) {
    return res.status(400).json({ error: "Пустой текст после нормализации." });
  }

  const hash = crypto
    .createHash("sha256")
    .update(`tts:v13-kore-unified:${lang}:${voiceName}:${prepared.preStressed ? "1" : "0"}:${normalizedText}`)
    .digest("hex");
  const cached = getLocalCachedTts(hash);
  if (cached?.buf) {
    const isCachedWav = cached.buf.length >= 4 && cached.buf.subarray(0, 4).toString("ascii") === "RIFF";
    res.setHeader("Content-Type", cached.meta?.mimeType || (isCachedWav ? "audio/wav" : "audio/mpeg"));
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-TTS-Cache", "HIT-LOCAL");
    res.setHeader("X-TTS-Voice", cached.meta?.voice || (/kore/i.test(cached.meta?.provider || "") ? "Kore" : "fallback"));
    if (cached.meta?.provider) res.setHeader("X-TTS-Provider", String(cached.meta.provider).replace(/[^\x20-\x7e]/g, "-"));
    if (cached.meta?.hydrogen) res.setHeader("X-TTS-Hydrogen", String(cached.meta.hydrogen).replace(/[^\x20-\x7e]/g, "-"));
    return res.status(200).send(cached.buf);
  }

  let upstreamAudio = null;
  let upstreamProvider = "";
  let upstreamVoice = "";
  let upstreamMime = "audio/mpeg";
  let upstreamFallbackReason = "";
  let hydrogenHeader = prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "baseline-rules";

  // 1. Unified single voice (Gemini Kore) FIRST across ALL languages
  if (process.env.GEMINI_API_KEY) {
    const koreAudio = await synthesizeDirectApiTts(normalizedText, lang, langName);
    if (koreAudio?.buf?.length) {
      upstreamAudio = koreAudio.buf;
      upstreamMime = koreAudio.mimeType || "audio/wav";
      upstreamProvider = koreAudio.provider;
      upstreamVoice = "Kore";
    }
  }

  // 2. Fallback to Cloudflare Worker TTS if direct Gemini Kore is unavailable (strict <=3.3s budget)
  const skipBeUpstream = lang.startsWith("be") && Date.now() < skipUpstreamBeRawRuUntil;
  if (!upstreamAudio && Date.now() >= skipLegacyChatterboxUntil && !skipBeUpstream) {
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
        signal: AbortSignal.timeout(4150),
      });
      const upCt = (upstream.headers.get("content-type") || "").toLowerCase();
      const upProv = upstream.headers.get("x-tts-provider") || "";
      const upVoice = upstream.headers.get("x-tts-voice") || "";
      const upHyd = upstream.headers.get("x-tts-hydrogen") || "";
      const upReason = upstream.headers.get("x-tts-fallback-reason") || "";
      const rejectUkForBe = lang.startsWith("be") && /(?:\(uk\)|\buk\b)/i.test(upProv);
      const rejectRawRuForBe = lang.startsWith("be") && /google cloud tts/i.test(upProv) && !/be-by\s*-\s*soft/i.test(upProv);
      const rejectLegacyProvider = /chatterbox|edge\s+neural|avaml|ava\s*multilingual/i.test(upProv);
      if (rejectRawRuForBe || rejectUkForBe) {
        skipUpstreamBeRawRuUntil = Date.now() + 180000;
      }
      if (upstream.ok && upCt.startsWith("audio/") && !rejectLegacyProvider && !rejectUkForBe && !rejectRawRuForBe) {
        const lenHdr = Number(upstream.headers.get("content-length") || 0);
        if (lenHdr <= 15 * 1024 * 1024) {
          const arr = Buffer.from(await upstream.arrayBuffer());
          if (arr.length > 256 && arr.length <= 15 * 1024 * 1024) {
            upstreamAudio = arr;
            upstreamMime = upCt.split(";")[0];
            upstreamProvider = upProv || "Cloudflare Worker TTS";
            upstreamVoice = /kore/i.test(upstreamProvider) ? "Kore" : (upVoice || "fallback");
            if (upReason) upstreamFallbackReason = upReason;
            if (!prepared.hydrogenApplied && upHyd) hydrogenHeader = upHyd;
          }
        }
      }
    } catch {}
  }

  if (!upstreamAudio) {
    hydrogenHeader = prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "baseline-rules";
    const directAudio = await synthesizeDirectApiTts(normalizedText, lang, langName);
    if (directAudio?.buf?.length) {
      upstreamAudio = directAudio.buf;
      upstreamMime = directAudio.mimeType || "audio/mpeg";
      upstreamProvider = directAudio.provider;
      upstreamVoice = /kore/i.test(directAudio.provider) ? "Kore" : "fallback";
    }
  }

  // Fallback: Google Cloud TTS (for be, phonetizes stressed Minsk Belarusian onto ru — never uk)
  if (!upstreamAudio) {
    hydrogenHeader = prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "baseline-rules";
    const fallback = await synthesizeGoogleTranslateTtsFallback(normalizedText, lang);
    if (fallback?.buf?.length) {
      upstreamAudio = fallback.buf;
      upstreamMime = fallback.mimeType || "audio/mpeg";
      upstreamProvider = fallback.provider;
      upstreamVoice = "google-cloud-tts";
    }
  }

  if (upstreamAudio && upstreamAudio.length > 256) {
    const resolvedVoice = upstreamVoice || (/kore/i.test(upstreamProvider) ? "Kore" : voiceName);
    saveLocalCachedTts(hash, upstreamAudio, {
      mimeType: upstreamMime,
      provider: upstreamProvider,
      voice: resolvedVoice,
      hydrogen: hydrogenHeader,
    });
    res.setHeader("Content-Type", upstreamMime);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-TTS-Cache", "MISS");
    res.setHeader("X-TTS-Voice", String(resolvedVoice).replace(/[^\x20-\x7e]/g, "-"));
    res.setHeader("X-TTS-Hydrogen", String(hydrogenHeader).replace(/[^\x20-\x7e]/g, "-"));
    if (upstreamProvider) res.setHeader("X-TTS-Provider", String(upstreamProvider).replace(/[^\x20-\x7e]/g, "-"));
    if (upstreamFallbackReason) res.setHeader("X-TTS-Fallback-Reason", String(upstreamFallbackReason).replace(/[^\x20-\x7e]/g, " "));
    return res.status(200).send(upstreamAudio);
  }

  return res.status(502).json({ error: "Сервис озвучки временно недоступен." });
});

app.get("/api/download", downloadRateLimit, (req, res) => {
  const rel = String(req.query.file || "").replace(/^\/+/, "").replace(/\\/g, "/");
  if (!rel || rel.includes("..") || rel.includes("\0")) {
    return res.status(404).json({ error: "Файл не найден" });
  }
  const lowerRel = rel.toLowerCase();
  const isBackendFile =
    DEV_BACKEND_DOWNLOAD_FILES.has(rel) ||
    lowerRel.startsWith("cloudflare-worker/") ||
    BLOCKED_STATIC_EXT_RE.test(lowerRel) ||
    lowerRel === "metadata.json" ||
    lowerRel === "package-lock.json";
  if (isBackendFile && !isAuthorizedDevExportReq(req)) {
    return res.status(403).json({ error: "Доступ к системным файлам сервера запрещён." });
  }
  const isSafeArchiveImg = /^archive\/[A-Za-z0-9_-]+\.(?:jpg|jpeg|png|webp)$/i.test(rel);
  const isAllowedDev = isBackendFile && isAuthorizedDevExportReq(req);
  if (!isAllowedDev && !ALLOWED_DOWNLOAD_FILES.has(rel) && !isSafeArchiveImg) {
    return res.status(404).json({ error: "Файл не найден" });
  }
  const abs = path.resolve(__dirname, rel);
  let realBase = __dirname;
  let realTarget = abs;
  try {
    realBase = fs.realpathSync(__dirname);
    if (!abs.startsWith(__dirname + path.sep) || !fs.existsSync(abs)) {
      return res.status(404).json({ error: "Файл отсутствует на диске" });
    }
    realTarget = fs.realpathSync(abs);
  } catch {
    return res.status(404).json({ error: "Файл отсутствует на диске" });
  }
  if (!realTarget.startsWith(realBase + path.sep)) {
    return res.status(403).json({ error: "Доступ запрещён" });
  }
  return res.download(realTarget, path.basename(rel));
});

app.get("/api/download-zip", zipDownloadRateLimit, (req, res) => {
  const scope = String(req.query.scope || "updated").toLowerCase();
  const devExtra = isAuthorizedDevExportReq(req) ? Array.from(DEV_BACKEND_DOWNLOAD_FILES) : [];
  const files =
    scope === "all"
      ? Array.from(new Set([...PUBLIC_CORE_SITE_FILES, ...devExtra, ...collectMediaAssets()]))
      : scope === "site"
        ? Array.from(new Set([...PUBLIC_CORE_SITE_FILES, ...devExtra]))
        : Array.from(new Set([...PUBLIC_UPDATED_FILES, ...devExtra, ...collectArchiveFiles()]));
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

function collectAndroidProjectFiles() {
  const results = [];
  const androidRoot = path.join(__dirname, "android");
  const ignoredDirs = new Set([".gradle", "build", ".idea", ".cxx"]);
  const ignoredFiles = new Set(["local.properties", "keystore.properties", "google-services.json"]);
  const blockedExtRe = /\.(?:jks|keystore|p12|pem|key|apk|aab|ap_|dex)$/i;
  if (fs.existsSync(androidRoot)) {
    const walk = (curDir) => {
      for (const entry of fs.readdirSync(curDir, { withFileTypes: true })) {
        if (entry.name.startsWith(".")) continue;
        if (entry.isDirectory()) {
          if (!ignoredDirs.has(entry.name)) walk(path.join(curDir, entry.name));
        } else if (entry.isFile()) {
          if (ignoredFiles.has(entry.name.toLowerCase()) || blockedExtRe.test(entry.name)) continue;
          const full = path.join(curDir, entry.name);
          results.push(path.relative(__dirname, full).replace(/\\/g, "/"));
        }
      }
    };
    walk(androidRoot);
  }
  const syncScript = path.join(__dirname, "scripts", "sync-android-assets.mjs");
  if (fs.existsSync(syncScript)) results.push("scripts/sync-android-assets.mjs");
  const ciWorkflow = path.join(__dirname, ".github", "workflows", "build-android-apk.yml");
  if (fs.existsSync(ciWorkflow)) results.push(".github/workflows/build-android-apk.yml");
  return results;
}

app.get("/api/download-android-zip", zipDownloadRateLimit, (_req, res) => {
  const files = collectAndroidProjectFiles();
  if (!files.length) {
    return res.status(404).json({ error: "Android project not found." });
  }
  const zipBuf = buildZipBuffer(files);
  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", 'attachment; filename="belarus-guide-android.zip"');
  res.setHeader("Content-Length", String(zipBuf.length));
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).send(zipBuf);
});

const LOCAL_MODEL_CACHE_DIR = path.join(__dirname, ".cache", "models");
if (!fs.existsSync(LOCAL_MODEL_CACHE_DIR)) {
  try { fs.mkdirSync(LOCAL_MODEL_CACHE_DIR, { recursive: true }); } catch {}
}

function getModelContentType(fileName) {
  const lower = String(fileName || "").toLowerCase();
  if (lower.endsWith(".gltf")) return "model/gltf+json";
  if (lower.endsWith(".txt")) return "text/plain; charset=utf-8";
  return "model/gltf-binary";
}

app.get("/models/:name", async (req, res, next) => {
  const safeName = path.basename(String(req.params.name || ""));
  if (!safeName || safeName !== req.params.name || !/^[A-Za-z0-9._-]+\.(?:glb|gltf|txt)$/i.test(safeName)) {
    return res.status(400).json({ error: "Некорректное имя модели." });
  }
  const localPath = path.join(__dirname, "models", safeName);
  if (fs.existsSync(localPath)) return next();

  const cachedPath = path.join(LOCAL_MODEL_CACHE_DIR, safeName);
  try {
    if (fs.existsSync(cachedPath)) {
      const st = fs.statSync(cachedPath);
      if (st.isFile() && st.size > 0) {
        res.setHeader("Content-Type", getModelContentType(safeName));
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cache-Control", "public, max-age=86400");
        return res.sendFile(cachedPath);
      }
    }
  } catch {}

  try {
    const upstream = await fetch(
      `https://alexandrpolish666-netizen.github.io/belarus-travel-site/models/${encodeURIComponent(safeName)}`,
      { redirect: "manual", signal: AbortSignal.timeout(20000) },
    );
    if (upstream.status >= 300 && upstream.status < 400) {
      return res.status(502).json({ error: "Недопустимое перенаправление файла модели." });
    }
    if (!upstream.ok) return next();
    const rawCt = String(upstream.headers.get("content-type") || "model/gltf-binary").split(";")[0].trim().toLowerCase();
    const allowedModelCt = new Set(["model/gltf-binary", "model/gltf+json", "application/octet-stream", "text/plain", "application/json"]);
    if (!allowedModelCt.has(rawCt)) {
      return res.status(502).json({ error: "Некорректный тип файла модели." });
    }
    const lenHdr = Number(upstream.headers.get("content-length") || 0);
    if (lenHdr > 25 * 1024 * 1024) {
      return res.status(502).json({ error: "Файл модели превышает допустимый лимит." });
    }
    const modelBuf = Buffer.from(await upstream.arrayBuffer());
    if (modelBuf.length > 25 * 1024 * 1024) {
      return res.status(502).json({ error: "Файл модели превышает допустимый лимит." });
    }
    try {
      const tmpPath = `${cachedPath}.${process.pid}.tmp`;
      fs.writeFileSync(tmpPath, modelBuf);
      fs.renameSync(tmpPath, cachedPath);
    } catch {}
    res.setHeader("Content-Type", rawCt);
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.status(200).send(modelBuf);
  } catch {
    return next();
  }
});

app.use(
  express.static(__dirname, {
    dotfiles: "deny",
    extensions: ["html"],
    index: "index.html",
    etag: true,
    lastModified: true,
    setHeaders: (res, filePath) => {
      const base = path.basename(filePath).toLowerCase();
      const ext = path.extname(filePath).toLowerCase();
      if (base === "sw.js") {
        res.setHeader("Cache-Control", "no-cache, must-revalidate");
      } else if (base === "manifest.webmanifest") {
        res.setHeader("Content-Type", "application/manifest+json; charset=utf-8");
        res.setHeader("Cache-Control", "public, max-age=300");
      } else if (ext === ".html") {
        res.setHeader("Cache-Control", "no-cache");
      } else if (ext === ".js" || ext === ".css") {
        res.setHeader("Cache-Control", "public, max-age=3600");
      } else if (/\.(?:png|jpe?g|webp|svg|ico|mp3|glb|gltf)$/i.test(ext)) {
        res.setHeader("Cache-Control", "public, max-age=86400");
      }
    },
  }),
);

app.get("/", (_req, res) => {
  res.setHeader("Cache-Control", "no-cache");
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
