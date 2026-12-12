import express from "express";
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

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
  "travel-enhancements.js",
  "travel-enhancements.css",
  "travel-companion-ui.css",
  "real-road-routing.js",
  "voice-tts.js",
  "guide.js",
  "bison-guide.js",
  "i18n.js",
  "export-drawer.js",
  "sw.js",
  "server.js",
  "cloudflare-worker/src/index.js",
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

async function translateBatchesViaWorker(items, cleanLang, targetLangName, translatedByNorm, batchSize = 14, concurrency = 4, timeoutMs = 24000) {
  if (!items.length) return;
  const workerBatches = [];
  for (let i = 0; i < items.length; i += batchSize) {
    workerBatches.push(items.slice(i, i + batchSize));
  }
  await runConcurrentPool(workerBatches, concurrency, async (batch) => {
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
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!upstream.ok) return;
      const json = await upstream.json().catch(() => null);
      const payload = json?.translations;
      if (Array.isArray(payload) && payload.length === batch.length) {
        batch.forEach((src, i) => {
          const acc = acceptServerTranslation(src, payload[i], cleanLang);
          if (acc) translatedByNorm.set(src, acc);
        });
      } else if (payload && typeof payload === "object") {
        batch.forEach((src) => {
          const acc = acceptServerTranslation(src, payload[src], cleanLang);
          if (acc) translatedByNorm.set(src, acc);
        });
      }
    } catch {}
  });
}

async function translateTextsFast(rawTexts, targetLang, targetLangName = "") {
  const list = Array.isArray(rawTexts)
    ? rawTexts.map((t) => String(t ?? "")).filter((t) => t.trim().length > 0)
    : [];
  const cleanLang = String(targetLang || "ru").trim() || "ru";
  const translations = {};
  if (!list.length || cleanLang === "ru") {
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
          const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=ru&tl=${encodeURIComponent(gtxTarget)}&q=${encodeURIComponent(q)}`;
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
      await translateBatchesViaWorker(retrySingles, cleanLang, targetLangName, translatedByNorm, 14, 4, 24000);
      const stillMissing = retrySingles.filter((s) => !translatedByNorm.has(s));
      if (stillMissing.length > 0) {
        await translateBatchesViaWorker(stillMissing, cleanLang, targetLangName, translatedByNorm, 5, 3, 24000);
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
    const result = await translateTextsFast(req.body?.texts, req.body?.targetLang, req.body?.targetLangName);
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json(result);
  } catch (err) {
    return res.status(502).json({ error: err instanceof Error ? err.message : "Translation error" });
  }
});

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

async function synthesizeGoogleTranslateTtsFallback(text, langCode = "ru") {
  const chunks = splitServerTtsChunks(text, 175);
  if (!chunks.length) return null;
  const cleanLang = String(langCode || "ru").trim();
  const baseLang = cleanLang.toLowerCase();
  const tlCandidates = [];
  if (baseLang === "zh-cn" || baseLang === "zh") tlCandidates.push("zh-CN");
  else if (baseLang === "zh-tw") tlCandidates.push("zh-TW");
  else if (baseLang === "tl") tlCandidates.push("fil", "tl");
  else if (baseLang === "be") tlCandidates.push("be", "uk", "ru");
  else tlCandidates.push(cleanLang, cleanLang.split("-")[0], "en");

  for (const tl of Array.from(new Set(tlCandidates.filter(Boolean)))) {
    const bufs = [];
    for (const part of chunks) {
      try {
        const ttsUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(tl)}&q=${encodeURIComponent(part)}`;
        const r = await fetch(ttsUrl, {
          headers: { "User-Agent": "Mozilla/5.0", Accept: "audio/mpeg,audio/*" },
          signal: AbortSignal.timeout(5500),
        });
        if (!r.ok) {
          bufs.length = 0;
          break;
        }
        const arr = Buffer.from(await r.arrayBuffer());
        if (arr.length > 128) bufs.push(arr);
      } catch {
        bufs.length = 0;
        break;
      }
    }
    if (bufs.length) {
      return { buf: Buffer.concat(bufs), mimeType: "audio/mpeg", provider: `Google Cloud TTS (${tl})` };
    }
  }
  return null;
}

app.post("/api/alice-worker", async (req, res) => {
  try {
    if (req.body?.mode === "translate") {
      const result = await translateTextsFast(req.body?.texts, req.body?.targetLang, req.body?.targetLangName);
      res.setHeader("Cache-Control", "no-store");
      return res.status(200).json(result);
    }
    const isTts = req.body?.mode === "tts" && typeof req.body?.text === "string" && req.body.text.trim();
    const ttsLang = String(req.body?.lang || "ru").trim().toLowerCase() || "ru";
    if (isTts && ttsLang !== "ru") {
      const localizedAudio = await synthesizeGoogleTranslateTtsFallback(req.body.text, ttsLang);
      if (localizedAudio?.buf?.length) {
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-TTS-Provider", localizedAudio.provider);
        res.setHeader("Content-Type", localizedAudio.mimeType);
        return res.status(200).send(localizedAudio.buf);
      }
    }
    const upstream = await fetch(WORKER_UPSTREAM_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: req.headers.accept || "application/json, audio/*",
        Origin: "https://alexandrpolish666-netizen.github.io",
      },
      body: JSON.stringify(req.body || {}),
      signal: AbortSignal.timeout(34000),
    }).catch(() => null);

    const ct = (upstream?.headers.get("content-type") || "application/json").toLowerCase();
    const ttsProvider = upstream?.headers.get("x-tts-provider");
    if (ttsProvider) res.setHeader("X-TTS-Provider", ttsProvider);
    res.setHeader("Cache-Control", "no-store");

    if (upstream?.ok && ct.startsWith("audio/")) {
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader("Content-Type", ct);
      return res.status(upstream.status).send(buf);
    }

    if (isTts) {
      const fallbackAudio = await synthesizeGoogleTranslateTtsFallback(req.body.text, ttsLang);
      if (fallbackAudio?.buf?.length) {
        res.setHeader("X-TTS-Provider", fallbackAudio.provider);
        res.setHeader("Content-Type", fallbackAudio.mimeType);
        return res.status(200).send(fallbackAudio.buf);
      }
    }

    if (!upstream) {
      return res.status(502).json({ error: "Worker proxy error" });
    }
    const textBody = await upstream.text();
    res.setHeader("Content-Type", ct || "application/json; charset=utf-8");
    return res.status(upstream.status).send(textBody);
  } catch (err) {
    return res.status(502).json({
      error: err instanceof Error ? err.message : "Worker proxy error",
    });
  }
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
    return Boolean(process.argv[1]) && fs.realpathSync(process.argv[1]) === fs.realpathSync(__filename);
  } catch {
    return false;
  }
})();

if (isMainModule) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Belarus Guide preview + downloader ready on http://0.0.0.0:${PORT}`);
  });
}
