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
  DEFAULT_CLOUDFLARE_WORKER_URL,
  normalizeTtsInput,
  phonetizeBelarusianForTts,
  prepareSpeechWithHydrogen,
  isSafeCloudflareWorkerUrl,
  isCacheableTtsProvider,
  resolveTtsVoiceLabel,
  shouldAcceptWorkerTtsResponse,
  nextUtcMidnightResetMs,
  collectFishAudioConfigs,
  resolveFishErrorCooldownUntil,
  collectCloudflareWorkerPool,
  pruneAndSelectAvailableSlots,
} from "./tts-hydrogen.js";

const require = createRequire(import.meta.url);

let _ttsAiClient = null;
let _ttsAiKey = "";
const hydrogenStressCache = new Map();
const HYDROGEN_STRESS_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
  "gemini-helium",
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
      const interaction = await Promise.race([
        ai.interactions.create({
          model,
          input: String(userText),
          system_instruction: String(systemPrompt),
          generation_config: model === "gemini-4-hydrogen" ? { thinking_level: "low" } : undefined,
          store: false,
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Hydrogen stress timeout")), 2600)),
      ]);
      const text = typeof interaction?.output_text === "string" ? interaction.output_text.trim() : "";
      if (text) return { text, modelUsed: model };
    } catch {}
  }
  return null;
}

async function callServerGeminiChat(prompt, lang = "ru", langName = "") {
  const gemKey = String(process.env.GEMINI_API_KEY || "").trim();
  const cleanPrompt = String(prompt || "").trim();
  if (!gemKey || !cleanPrompt) return null;
  const ai = getGeminiTtsClient();
  if (!ai) return null;
  const reqLang = String(lang || "ru").trim().toLowerCase();
  const reqLangName = typeof langName === "string" && langName.trim() ? langName.trim() : reqLang;
  const aliceSystemPrompt =
    reqLang === "be"
      ? "Ты Аліса, прыязны юны гід па Беларусі, яе замках, храмах і прыродзе. Адказвай выключна па-беларуску жыва, плаўна і зразумела (2–4 сказы), без выдуманых фактаў. Каб тэкст натуральна і плаўна гучаў у агучцы, выкарыстоўвай простыя, мілагучныя фразы без складаных скарачэнняў (пішы цалкам: год, стагоддзе, горад, кіламетраў замест г., ст., км) і без рэдкіх архаізмаў."
      : reqLang && reqLang !== "ru"
        ? `You are Alisa, a friendly young guide to Belarus, its castles, churches, and nature. Always answer ONLY in ${reqLangName} (language code "${reqLang}"), warmly, clearly, and concisely (2–4 sentences), without inventing facts.`
        : "Ты Алиса, дружелюбный юный гид по Беларуси, её замкам, храмам и природе. Отвечай по-русски живо, понятно и кратко (2–4 предложения), без выдуманных фактов.";

  for (const model of ["gemini-helium", "gemini-3.5-flash-lite"]) {
    try {
      const interaction = await Promise.race([
        ai.interactions.create({
          model,
          input: cleanPrompt.slice(0, 1400),
          system_instruction: aliceSystemPrompt,
          generation_config: { thinking_level: "low" },
          store: false,
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Gemini chat timeout")), 5500)),
      ]);
      const rawText = interaction?.output_text?.trim();
      const text = rawText ? sanitizeServerChatReply(rawText) : "";
      if (text) return { text, modelUsed: model };
    } catch {}
  }
  return null;
}

const SERVER_HF_CHAT_SPACES = [
  {
    label: "Gemma 4 31B",
    host: "https://mxderncultxre-gemma4-31b-uncensored-assistant.hf.space",
    endpoint: "/chat",
    buildData: (systemPrompt, userPrompt, maxTokens, temperature) => [
      userPrompt,
      [],
      [],
      false,
      maxTokens,
      560,
      systemPrompt,
      temperature,
      0.9,
      40,
      1,
    ],
    extractText: (payload) => {
      const first = Array.isArray(payload) ? payload[0] : payload;
      if (first && typeof first === "object") {
        if (first.error) return "";
        if (typeof first.content === "string") return first.content;
      }
      return typeof first === "string" ? first : "";
    },
  },
  {
    label: "Gemma 2 2B",
    host: "https://huggingface-projects-gemma-2-2b-it.hf.space",
    endpoint: "/generate",
    buildData: (systemPrompt, userPrompt, maxTokens, temperature) => [
      `${systemPrompt}\n\nВопрос: ${userPrompt}`,
      Math.min(360, maxTokens || 240),
      temperature || 0.55,
      0.9,
      50,
      1.15,
    ],
    extractText: (payload) => {
      const first = Array.isArray(payload) ? payload[0] : payload;
      return typeof first === "string" ? first : "";
    },
  },
  {
    label: "Llama 2 13B",
    host: "https://huggingface-projects-llama-2-13b-chat.hf.space",
    endpoint: "/generate",
    buildData: (systemPrompt, userPrompt, maxTokens, temperature) => [
      userPrompt,
      systemPrompt,
      maxTokens,
      temperature,
      0.9,
      50,
      1.15,
    ],
    extractText: (payload) => {
      const first = Array.isArray(payload) ? payload[0] : payload;
      return typeof first === "string" ? first : "";
    },
  },
];

function parseServerGradioSseEvents(rawSse) {
  const events = [];
  let currentEvent = "message";
  let dataLines = [];
  const flush = () => {
    if (!dataLines.length) return;
    const rawData = dataLines.join("\n").trim();
    let parsed = rawData;
    try {
      parsed = JSON.parse(rawData);
    } catch {}
    events.push({ event: currentEvent, data: parsed });
    dataLines = [];
  };
  for (const line of String(rawSse || "").split(/\r?\n/)) {
    if (!line.trim()) {
      flush();
      currentEvent = "message";
      continue;
    }
    if (line.startsWith("event:")) {
      currentEvent = line.slice(6).trim() || "message";
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice(5).trim());
    }
  }
  flush();
  return events;
}

async function callServerHfSpacesChat(prompt, lang = "ru", langName = "") {
  const cleanPrompt = String(prompt || "").trim().slice(0, 800);
  if (!cleanPrompt) return null;
  const reqLang = String(lang || "ru").trim().toLowerCase() || "ru";
  const reqLangName = typeof langName === "string" && langName.trim() ? langName.trim() : reqLang;
  const langDirective =
    reqLang === "be"
      ? "Адказвай выключна на жывой, мяккай і лаканічнай беларускай мове (нават калі пытанне ці кантэкст па-руску), без украінізмаў, канцылярытаў і лішніх слоў. Пішы простымі кароткімі сказамі і раскрывай скарачэнні словамі (год, стагоддзе, горад, кіламетраў), каб тэкст плаўна гучаў у агучцы"
      : reqLang === "ru"
        ? "Отвечай по-русски"
        : `Reply strictly and completely in ${reqLangName} (${reqLang}). Translate any Russian context completely into ${reqLangName}`;
  const sys = `You are Alice (Алиса), a friendly young guide to Belarus and its architecture. ${langDirective}. Keep answers lively, accurate, and brief (2-4 sentences).`;

  for (const space of SERVER_HF_CHAT_SPACES) {
    try {
      const submitRes = await fetch(`${space.host}/gradio_api/call${space.endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ data: space.buildData(sys, cleanPrompt, 220, 0.45) }),
        signal: AbortSignal.timeout(6000),
      });
      if (!submitRes.ok) continue;
      const postJson = await submitRes.json().catch(() => null);
      const eventId = typeof postJson?.event_id === "string" ? postJson.event_id.trim() : "";
      if (!eventId || !/^[A-Za-z0-9_-]{4,128}$/.test(eventId)) continue;

      const sseRes = await fetch(`${space.host}/gradio_api/call${space.endpoint}/${encodeURIComponent(eventId)}`, {
        headers: { Accept: "text/event-stream" },
        signal: AbortSignal.timeout(10000),
      });
      if (!sseRes.ok) continue;
      const rawSse = (await sseRes.text()).slice(0, 128 * 1024);
      const events = parseServerGradioSseEvents(rawSse);
      if (events.some((ev) => ev.event === "error")) continue;
      const completeEv =
        [...events].reverse().find((ev) => ev.event === "complete") ||
        [...events].reverse().find((ev) => ev.event === "generating");
      if (!completeEv) continue;
      const cleaned = sanitizeServerChatReply(space.extractText(completeEv.data));
      if (cleaned) return { text: cleaned, modelUsed: space.label };
    } catch {}
  }
  return null;
}

async function callServerWikipediaFallback(prompt, lang = "ru") {
  const markerMatch = String(prompt || "").match(/(?:Вопрос пользователя|User question|Question):\s*([\s\S]+)$/i);
  let cleanQuery = (markerMatch ? markerMatch[1] : String(prompt || ""))
    .replace(/^(?:алиса[,\s]+|alice[,\s]+|аліса[,\s]+)?(?:расскажи|подскажи|что такое|кто такой|где находится|покажи|найди|зачем|почему|как|когда|кем|чем|сколько|какой|какая|какие|какое|есть ли|можно ли|tell me about|what is|where is|who is|explain|describe)\s+(?:о|об|про|мне|в|у|на)?\s*/i, "")
    .replace(/^(?:сколько|какой|какая|какие|какое|когда|где|почему|зачем)\s+/i, "")
    .replace(/[?!.]+$/g, "")
    .trim();
  if (/^зубр(?:ов|ах|ам|ами|е|а|у|ы)?$/i.test(cleanQuery) || (/зубр/i.test(cleanQuery) && cleanQuery.split(/\s+/).length >= 2)) {
    cleanQuery = "Зубр";
  }
  const cleanWords = cleanQuery.toLowerCase().replace(/ё/g, "е").split(/\s+/).filter(Boolean);
  const genericWords = /^(?:башня|башни|башен|замок|замка|замков|дворец|дворца|храм|храма|костел|церковь|собор|высота|этаж|этажей|история|легенда|маршрут|место|здание|здания|castle|palace|church|fortress|tower|history)$/;
  if (
    cleanQuery.length < 4 ||
    /^(?:привет|здравствуй|здравствуйте|салют|хай|ку|как дела|кто ты|что ты умеешь|спасибо|пока|hello|hi|hey)$/i.test(cleanQuery) ||
    (cleanWords.length === 1 && genericWords.test(cleanWords[0]))
  ) {
    return null;
  }

  const rawCode = String(lang || "ru").trim().toLowerCase();
  const baseCode = rawCode === "zh-cn" || rawCode === "zh-tw" ? "zh" : rawCode.split("-")[0];
  const primaryWiki = /^[a-z]{2,3}$/.test(baseCode) && baseCode !== "uk" ? baseCode : "ru";
  const wikiHosts = primaryWiki === "ru" ? ["ru"] : [primaryWiki, "ru"];

  for (const wikiLang of wikiHosts) {
    try {
      const url = new URL(`https://${wikiLang}.wikipedia.org/w/api.php`);
      url.search = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: cleanQuery.slice(0, 140),
        gsrlimit: "2",
        prop: "extracts",
        exintro: "1",
        explaintext: "1",
        exsentences: "3",
        format: "json",
      }).toString();
      const r = await fetch(url.toString(), {
        headers: { Accept: "application/json", "User-Agent": "BelarusGuideRelay/1.0" },
        signal: AbortSignal.timeout(4000),
      });
      if (!r.ok) continue;
      const data = await r.json().catch(() => null);
      if (!data?.query?.pages) continue;
      const pages = Object.values(data.query.pages).sort((a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99));
      const best = pages[0];
      if (!best?.extract) continue;
      const hay = `${best.title || ""} ${best.extract}`.toLowerCase().replace(/ё/g, "е");
      const sigWords = cleanWords.filter((w) => w.length >= 4);
      if (sigWords.length && !sigWords.some((w) => hay.includes(w.slice(0, Math.min(w.length, 5))))) {
        continue;
      }
      let summary = `${best.title ? `${best.title}. ` : ""}${best.extract.trim()}`;
      if (primaryWiki !== "ru" && wikiLang !== primaryWiki) {
        const tx = await translateTextsFast([summary], rawCode, "", wikiLang).catch(() => null);
        const translated = tx?.translations?.[summary];
        if (translated) summary = translated;
      }
      return { text: sanitizeServerChatReply(summary), modelUsed: `wikipedia-${wikiLang}` };
    } catch {}
  }
  return null;
}

async function runServerChatFallbackChain(prompt, lang = "ru", langName = "") {
  if (process.env.GEMINI_API_KEY) {
    const gChat = await callServerGeminiChat(prompt, lang, langName);
    if (gChat?.text) return { ...gChat, viaRelay: true };
  }
  const hfChat = await callServerHfSpacesChat(prompt, lang, langName);
  if (hfChat?.text) return { ...hfChat, viaRelay: true };
  const wikiChat = await callServerWikipediaFallback(prompt, lang);
  if (wikiChat?.text) return { ...wikiChat, viaRelay: true };
  return null;
}

async function callServerGeminiPrompt(prompt, rawRussian, factSummary) {
  const gemKey = String(process.env.GEMINI_API_KEY || "").trim();
  const cleanInput = String(rawRussian || prompt || "").trim();
  if (!gemKey || !cleanInput) return null;
  const ai = getGeminiTtsClient();
  if (!ai) return null;
  const extraContext = factSummary ? ` Context: ${String(factSummary).slice(0, 300)}.` : "";
  const taskPrompt = `Translate and expand this Russian image request into ONE crisp 30-50 word English prompt for architectural photo rendering of Belarus, ending with 'no text, no watermark'.${extraContext}\n\nRequest: ${cleanInput.slice(0, 800)}`;
  for (const model of ["gemini-helium", "gemini-3.5-flash-lite"]) {
    try {
      const interaction = await Promise.race([
        ai.interactions.create({
          model,
          input: taskPrompt,
          generation_config: { thinking_level: "low" },
          store: false,
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Gemini prompt timeout")), 4500)),
      ]);
      const text = interaction?.output_text?.trim();
      if (text && /[a-zA-Z]{6,}/.test(text)) {
        return { prompt: text, modelUsed: model };
      }
    } catch {}
  }
  return null;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const WORKER_UPSTREAM_URL =
  isSafeCloudflareWorkerUrl(process.env.ALICE_WORKER_URL || "") ||
  isSafeCloudflareWorkerUrl(process.env.ALICE_WORKER_URL_1 || "") ||
  DEFAULT_CLOUDFLARE_WORKER_URL;

const serverWorkerCooldowns = new Map();
const serverFishCooldowns = new Map();

function extractClientWorkerUrls(body = {}) {
  const urls = [];
  if (typeof body?.workerUrl === "string") urls.push(body.workerUrl);
  if (Array.isArray(body?.workerUrls)) {
    for (const u of body.workerUrls.slice(0, 12)) {
      if (typeof u === "string") urls.push(u);
    }
  }
  return urls;
}

function getServerWorkerCandidates(body = {}) {
  const fullPool = collectCloudflareWorkerPool({
    envObj: process.env,
    clientWorkerUrls: extractClientWorkerUrls(body),
    defaultWorkerUrl: WORKER_UPSTREAM_URL,
  });
  const now = Date.now();
  const available = pruneAndSelectAvailableSlots(fullPool, serverWorkerCooldowns, (u) => u, now);
  return { fullPool, available, now };
}

function snapshotCooldownRecord(map, urls, now = Date.now()) {
  const out = {};
  for (const u of urls) {
    const until = Number(map.get(u) || 0);
    if (until > now) out[u] = until;
  }
  return out;
}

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
  "winter-vibe.css",
  "winter-vibe.js",
  "i18n.css",
  "travel-enhancements.js",
  "travel-enhancements.css",
  "back-to-top-utils.js",
  "travel-companion-ui.js",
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
  ...collectArchiveFiles(),
];

const PUBLIC_CORE_SITE_FILES = [
  "index.html",
  "travel-enhancements.js",
  "travel-enhancements.css",
  "back-to-top-utils.js",
  "travel-companion-ui.js",
  "travel-companion-ui.css",
  "site-polish.css",
  "winter-vibe.css",
  "winter-vibe.js",
  "real-road-routing.js",
  "route-geometries.js",
  "vendor/leaflet/leaflet.css",
  "vendor/leaflet/leaflet.js",
  "vendor/leaflet/images/layers.png",
  "vendor/leaflet/images/layers-2x.png",
  "vendor/leaflet/images/marker-icon.png",
  "vendor/leaflet/images/marker-icon-2x.png",
  "vendor/leaflet/images/marker-shadow.png",
  "vendor/maplibre/maplibre-gl.css",
  "vendor/maplibre/maplibre-gl.js",
  "vendor/maplibre/leaflet-maplibre-gl.js",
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

const PUBLIC_CLOUDFLARE_EXPORT_FILES = new Set([
  "cloudflare-worker/src/index.js",
  "cloudflare-worker/relay-worker.js",
  "cloudflare-worker/wrangler.toml",
]);

const DEV_BACKEND_DOWNLOAD_FILES = new Set([
  "server.js",
  "bot.mjs",
  "package.json",
  "Dockerfile",
  "cloudflare-worker/index.js",
  "cloudflare-worker-index.js",
  "cloudflare-worker/README.md",
]);
const DEV_BACKEND_DOWNLOAD_FILES_LOWER = new Set(
  Array.from(DEV_BACKEND_DOWNLOAD_FILES, (f) => f.toLowerCase()),
);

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
  } catch {}

  for (const rel of relPaths) {
    const cleanRel = String(rel || "").replace(/^\/+/, "").replace(/\\/g, "/");
    const abs = path.resolve(baseDir, cleanRel);
    if (!abs.startsWith(baseDir + path.sep) || !fs.existsSync(abs)) continue;
    let stat;
    let realTarget;
    try {
      const lstat = fs.lstatSync(abs);
      if (lstat.isSymbolicLink() || !lstat.isFile()) continue;
      realTarget = fs.realpathSync(abs);
      if (!realTarget.startsWith(realBase + path.sep)) continue;
      stat = fs.statSync(realTarget);
      if (!stat.isFile()) continue;
    } catch {
      continue;
    }

    const rawData = fs.readFileSync(realTarget);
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
  for (const dirName of ["archive", "audio", "models", "postcards"]) {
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
    for (const model of ["gemini-helium", "gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-2.5-flash"]) {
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
  "/cloudflare-worker-index.js",
  "/archive/pp",
]);

const BLOCKED_STATIC_EXT_RE = /\.(?:mjs|ts|tsx|md|toml|bat|lock|lockb|sh|env|ya?ml|pem|key)$/i;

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
  const explicitList = String(process.env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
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

const MAX_RATE_LIMIT_BUCKETS = 4000;

function createIpRateLimiter(maxHits, windowMs) {
  const buckets = new Map();
  return (req, res, next) => {
    const ip = String(req.ip || req.socket?.remoteAddress || "unknown");
    const now = Date.now();
    if (buckets.size > 2000) {
      for (const [k, entry] of buckets.entries()) {
        if (entry.resetAt <= now) buckets.delete(k);
      }
      if (buckets.size >= MAX_RATE_LIMIT_BUCKETS) {
        let drop = buckets.size - MAX_RATE_LIMIT_BUCKETS + 1;
        for (const k of buckets.keys()) {
          buckets.delete(k);
          drop -= 1;
          if (drop <= 0) break;
        }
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
  const method = String(req.method || "").toUpperCase();
  if (!ALLOWED_HTTP_METHODS.has(method)) {
    return res.status(405).json({ error: "Метод не поддерживается." });
  }
  if (method === "OPTIONS") {
    const allowedOrigin = resolveAllowedCorsOrigin(req.headers.origin);
    if (req.headers.origin && !allowedOrigin) {
      return res.status(403).json({ error: "Источник запроса не разрешён." });
    }
    if (allowedOrigin) {
      res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
      res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type");
      res.setHeader("Access-Control-Max-Age", "86400");
      res.setHeader("Vary", "Origin");
    }
    return res.status(204).end();
  }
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
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://maps.googleapis.com https://*.googleapis.com https://maps.gstatic.com https://*.gstatic.com https://unpkg.com https://cdn.jsdelivr.net https://yastatic.net https://*.yastatic.net https://api-maps.yandex.ru https://*.yandex.ru",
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
  const normalized = decoded.replace(/\\/g, "/");
  const lower = normalized.toLowerCase();
  const segments = normalized.split("/").filter(Boolean);
  if (
    segments.some((seg) => seg === ".." || seg.startsWith(".")) ||
    lower === "/cloudflare-worker" ||
    lower.startsWith("/cloudflare-worker/") ||
    lower.includes("запустить сайт.bat") ||
    BLOCKED_STATIC_EXACT.has(lower) ||
    BLOCKED_STATIC_EXT_RE.test(lower)
  ) {
    return res.status(403).json({ error: "Доступ запрещён." });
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

app.post("/api/translate", translateRateLimit, async (req, res) => {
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

const serverLastEngineState = {
  chatModel: "",
  chatViaRelay: false,
  chatAt: "",
  ttsProvider: "",
  ttsVoice: "",
  ttsViaRelay: false,
  ttsAt: "",
};

function recordServerChatEngine(modelUsed, viaRelay = true) {
  const cleanModel = String(modelUsed || "").trim().slice(0, 80);
  if (!cleanModel) return;
  serverLastEngineState.chatModel = cleanModel;
  serverLastEngineState.chatViaRelay = Boolean(viaRelay);
  serverLastEngineState.chatAt = new Date().toISOString();
}

function recordServerTtsEngine(provider, voice = "", viaRelay = true) {
  const cleanProv = sanitizeTtsProviderHeader(provider || "").slice(0, 96);
  if (!cleanProv) return;
  serverLastEngineState.ttsProvider = cleanProv;
  serverLastEngineState.ttsVoice = String(voice || resolveTtsVoiceLabel(cleanProv) || "").trim().slice(0, 64);
  serverLastEngineState.ttsViaRelay = Boolean(viaRelay);
  serverLastEngineState.ttsAt = new Date().toISOString();
}

app.get("/api/health", (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({
    ok: true,
    relay: true,
    devExport: isAuthorizedDevExportReq(req),
  });
});

app.get("/api/model-status", (req, res) => {
  const allowedOrigin = resolveAllowedCorsOrigin(req.headers.origin);
  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Cache-Control", "no-store");
  const hasGemini = Boolean(String(process.env.GEMINI_API_KEY || "").trim());
  const hasFish = collectFishAudioConfigs(process.env).length > 0;
  const hasOpenAi = Boolean(String(process.env.OPENAI_API_KEY || "").trim());
  const hasElevenLabs = Boolean(String(process.env.ELEVENLABS_API_KEY || "").trim());
  const hasWorkers = getServerWorkerCandidates({}).fullPool.length > 0;
  return res.status(200).json({
    ok: true,
    relay: true,
    preferred: {
      chat: "gemini",
      tts: "fish-audio",
    },
    configured: {
      gemini: hasGemini,
      fishAudio: hasFish,
      openai: hasOpenAi,
      elevenlabs: hasElevenLabs,
      cloudflareWorkers: hasWorkers,
    },
    lastUsed: {
      chatModel: serverLastEngineState.chatModel || null,
      chatViaRelay: serverLastEngineState.chatViaRelay,
      chatAt: serverLastEngineState.chatAt || null,
      ttsProvider: serverLastEngineState.ttsProvider || null,
      ttsVoice: serverLastEngineState.ttsVoice || null,
      ttsViaRelay: serverLastEngineState.ttsViaRelay,
      ttsAt: serverLastEngineState.ttsAt || null,
    },
  });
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

function toBcp47TtsLang(code = "ru") {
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
    "zh-cn": "zh-CN", "zh-tw": "zh-TW", zh: "zh-CN",
  };
  return map[clean.toLowerCase()] || map[clean.toLowerCase().split("-")[0]] || clean;
}

function sanitizeTtsProviderHeader(raw) {
  return String(raw || "")
    .replace(/Â·|·/g, "-")
    .replace(/[^\x20-\x7e]/g, "-")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function isKoreProvider(raw) {
  return /gemini.*kore/i.test(String(raw || ""));
}

async function synthesizeFishAudioTts(normalizedText, langCode = "ru") {
  const cleanText = String(normalizedText || "").trim().slice(0, 1400);
  if (!cleanText) return null;
  const baseLang = String(langCode || "ru").trim().toLowerCase().split("-")[0] || "ru";
  const plainText = cleanText.replace(/\u0301/g, "").replace(/\s+/g, " ").trim();
  const fishNow = Date.now();
  const fishConfigs = pruneAndSelectAvailableSlots(
    collectFishAudioConfigs(process.env),
    serverFishCooldowns,
    (cfg) => cfg.apiKey,
    fishNow,
  );
  if (!plainText || !fishConfigs.length) return null;

  let s3FailureReason = "";
  for (const cfg of fishConfigs.slice(0, 2)) {
    try {
      const r = await fetch("https://api.fish.audio/v1/tts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          "Content-Type": "application/json",
          Accept: "audio/mpeg, audio/*",
          model: "s3-pro-free",
        },
        body: JSON.stringify({ text: plainText, reference_id: cfg.voiceId, format: "mp3" }),
        signal: AbortSignal.timeout(14000),
      });
      if (!r.ok) {
        const retryHdr = r.headers?.get?.("retry-after") || "";
        const isKeyLimit = r.status === 401 || r.status === 402 || r.status === 403 || r.status === 429;
        let errSnippet = "";
        if (isKeyLimit || r.status >= 400) {
          try { errSnippet = (await r.text()).slice(0, 180); } catch {}
        }
        if (!s3FailureReason) s3FailureReason = `s3-pro-free HTTP ${r.status}${errSnippet ? `: ${errSnippet.replace(/\s+/g, " ").slice(0, 80)}` : ""}`;
        if (isKeyLimit) {
          serverFishCooldowns.set(cfg.apiKey, resolveFishErrorCooldownUntil(r.status, retryHdr, errSnippet, fishNow));
        }
        continue;
      }
      const ct = (r.headers.get("content-type") || "").toLowerCase().split(";")[0].trim();
      if (ct && !ct.startsWith("audio/") && ct !== "application/octet-stream") continue;
      const declaredLen = Number(r.headers.get("content-length") || 0);
      if (Number.isFinite(declaredLen) && declaredLen > 10 * 1024 * 1024) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 256 && buf.length <= 10 * 1024 * 1024) {
        serverFishCooldowns.delete(cfg.apiKey);
        return {
          buf,
          mimeType: ct && ct.startsWith("audio/") ? ct : "audio/mpeg",
          provider: `Fish Audio - s3-pro-free (${baseLang})`,
        };
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err || "error");
      if (!s3FailureReason) s3FailureReason = `s3-pro-free ${/abort|timeout/i.test(msg) ? "timeout 14000ms" : msg.slice(0, 80)}`;
    }
  }

  const fallbackConfigs = pruneAndSelectAvailableSlots(
    collectFishAudioConfigs(process.env),
    serverFishCooldowns,
    (cfg) => cfg.apiKey,
    fishNow,
  );
  for (const cfg of fallbackConfigs.slice(0, 2)) {
    try {
      const r = await fetch("https://api.fish.audio/v1/tts", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${cfg.apiKey}`,
          "Content-Type": "application/json",
          Accept: "audio/mpeg, audio/*",
          model: "s2.1-pro-free",
        },
        body: JSON.stringify({ text: plainText, reference_id: cfg.voiceId, format: "mp3" }),
        signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) {
        const retryHdr = r.headers?.get?.("retry-after") || "";
        const isKeyLimit = r.status === 401 || r.status === 402 || r.status === 403 || r.status === 429;
        let errSnippet = "";
        if (isKeyLimit || r.status >= 500) {
          try { errSnippet = (await r.text()).slice(0, 240); } catch {}
        }
        if (isKeyLimit) {
          serverFishCooldowns.set(cfg.apiKey, resolveFishErrorCooldownUntil(r.status, retryHdr, errSnippet, fishNow));
        }
        continue;
      }
      const ct = (r.headers.get("content-type") || "").toLowerCase().split(";")[0].trim();
      if (ct && !ct.startsWith("audio/") && ct !== "application/octet-stream") continue;
      const declaredLen = Number(r.headers.get("content-length") || 0);
      if (Number.isFinite(declaredLen) && declaredLen > 10 * 1024 * 1024) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > 256 && buf.length <= 10 * 1024 * 1024) {
        serverFishCooldowns.delete(cfg.apiKey);
        return {
          buf,
          mimeType: ct && ct.startsWith("audio/") ? ct : "audio/mpeg",
          provider: `Fish Audio - s2.1-pro-free (${baseLang})`,
          ...(s3FailureReason ? { fallbackReason: s3FailureReason } : {}),
        };
      }
    } catch {}
  }
  return null;
}

async function synthesizeDirectApiTts(normalizedText, langCode = "ru", langName = "", options = {}) {
  const cleanText = String(normalizedText || "").trim().slice(0, 1400);
  if (!cleanText) return null;
  const baseLang = String(langCode || "ru").trim().toLowerCase().split("-")[0] || "ru";
  const bcp47Lang = toBcp47TtsLang(langCode);

  // 0. Optional free no-card single multilingual female voice (Fish Audio s3-pro-free, up to 10 keys with auto-return)
  if (!options?.skipFish) {
    const fishAudio = await synthesizeFishAudioTts(cleanText, langCode);
    if (fishAudio?.buf?.length) return fishAudio;
  }

  // 1. Unified single voice (Gemini Kore) FIRST across ALL languages
  //    Preserves Belarusian (be) gold-standard style and phonology 100% unchanged.
  const ttsAi = getGeminiTtsClient();
  if (ttsAi) {
    const ttsStyle =
      baseLang === "be"
        ? "Native Minsk female speaker of standard literary Belarusian. Calm, laconic, crisp museum-guide cadence—concise and natural, never theatrical or sing-song. Authentic Belarusian phonology strictly distinct from Ukrainian and Russian: clear akanne and yakanne on unstressed vowels, soft dzekanne (dz') and tsekanne (ts') before soft vowels, strictly hard ch and r, gentle voiced fricative h (ɣ), smooth bilabial short u (ў as [w])."
        : `Native ${langName || langCode || baseLang} speaker with calm, laconic, articulate female museum-guide cadence—concise and natural, never theatrical or sing-song.`;

    try {
      const interaction = await Promise.race([
        ttsAi.interactions.create({
          model: "gemini-3.8-flash-lite-tts",
          input: [
            {
              type: "text",
              text: cleanText,
              annotations: [
                {
                  type: "speech_metadata",
                  style: ttsStyle,
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: {
            speech_config: [
              {
                language: bcp47Lang,
                voice: "Kore",
              },
            ],
          },
          store: false,
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Gemini 3.8 TTS timeout")), 6500)),
      ]);
      const outAudio = interaction?.output_audio;
      if (outAudio?.data) {
        const rawBuf = Buffer.from(outAudio.data, "base64");
        if (rawBuf.length > 256) {
          const wrapped = wrapServerPcmL16ToWav(rawBuf, outAudio.mime_type || "audio/wav");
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
        // Always send preStressed:true to the external worker because server already
        // normalized/stressed the text via tts-hydrogen.js, avoiding the worker's HTTP 500
        // bug on non-Belarusian languages when preStressed is false.
        preStressed: true,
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
    const rawSyncToken = typeof body?.syncToken === "string" ? body.syncToken.trim() : "";
    const safeSyncToken = /^\d{10,16}:[0-9a-f]{64}$/i.test(rawSyncToken) ? rawSyncToken : "";
    if (effectiveMode === "sync-pull") {
      return {
        ok: true,
        payload: { mode: "sync-pull", syncKey, ...(safeSyncToken ? { syncToken: safeSyncToken } : {}) },
      };
    }
    const rawState = body?.payload ?? body?.state;
    if (!rawState || typeof rawState !== "object" || Array.isArray(rawState)) {
      return { error: "Некорректные данные синхронизации." };
    }
    const serializedLen = JSON.stringify(rawState).length;
    if (serializedLen > 65536) {
      return { error: "Слишком большой объём состояния синхронизации." };
    }
    return {
      ok: true,
      payload: {
        mode: "sync-push",
        syncKey,
        ...(safeSyncToken ? { syncToken: safeSyncToken } : {}),
        payload: sanitizeJsonObject(rawState),
      },
    };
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
  const allowedOrigin = resolveAllowedCorsOrigin(req.headers.origin);
  if (allowedOrigin) {
    res.setHeader("Access-Control-Allow-Origin", allowedOrigin);
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader(
      "Access-Control-Expose-Headers",
      "X-Alice-Chat-Model, X-Alice-Via-Relay, X-TTS-Cache, X-TTS-Voice, X-TTS-Provider, X-TTS-Hydrogen, X-TTS-Fallback-Reason",
    );
    res.setHeader("Vary", "Origin");
  }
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

    // 0. Prioritize Gemini FIRST for chat when GEMINI_API_KEY is configured on the server
    if (mode === "chat" && process.env.GEMINI_API_KEY) {
      const gChat = await callServerGeminiChat(req.body?.prompt, req.body?.lang, req.body?.langName);
      if (gChat?.text) {
        recordServerChatEngine(gChat.modelUsed || "gemini-helium", true);
        res.setHeader("X-Alice-Chat-Model", sanitizeTtsProviderHeader(gChat.modelUsed || "gemini-helium"));
        res.setHeader("X-Alice-Via-Relay", "1");
        return res.status(200).json({
          ok: true,
          text: gChat.text,
          modelUsed: gChat.modelUsed || "gemini-helium",
          viaRelay: true,
        });
      }
    }

    // 0. Prioritize Fish Audio FIRST for TTS when FISH_API_KEY* is configured on the server
    if (isTts) {
      const fishAudioFirst = await synthesizeFishAudioTts(normalizedTtsText, ttsLang);
      if (fishAudioFirst?.buf?.length) {
        const fishVoice = resolveTtsVoiceLabel(fishAudioFirst.provider);
        const safeFishProv = sanitizeTtsProviderHeader(fishAudioFirst.provider);
        recordServerTtsEngine(safeFishProv, fishVoice, true);
        res.setHeader(
          "X-TTS-Hydrogen",
          String(preparedTts?.hydrogenApplied ? `stressed:${preparedTts.modelUsed}` : "baseline-rules").replace(/[^\x20-\x7e]/g, "-")
        );
        res.setHeader("X-TTS-Voice", fishVoice);
        res.setHeader("X-TTS-Provider", safeFishProv);
        res.setHeader("Content-Type", fishAudioFirst.mimeType);
        return res.status(200).send(fishAudioFirst.buf);
      }
    }

    const { fullPool: workerPool, available: availableWorkers } = getServerWorkerCandidates(req.body);
    const skipUpstreamNow = isTts && (Date.now() < skipLegacyChatterboxUntil || (ttsLang.startsWith("be") && Date.now() < skipUpstreamBeRawRuUntil));

    const workersToTry = skipUpstreamNow
      ? []
      : isTts || !mode || mode === "image" || mode === "prompt" || mode === "chat"
        ? availableWorkers
        : [workerPool[0] || WORKER_UPSTREAM_URL];

    let upstream = null;
    let upstreamTextBody = "";
    let upstreamParsedJson = null;
    let lastDailyLimitStatus = 0;
    let lastDailyLimitPayload = null;

    // 1. Rotate through up to 10 healthy Cloudflare Workers (#1 -> #2 -> ... -> #10)
    for (const targetWorker of workersToTry) {
      const candidateRes = await fetch(isTts ? `${targetWorker}/tts` : targetWorker, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: req.headers.accept || "application/json, audio/*",
          Origin: "https://alexandrpolish666-netizen.github.io",
        },
        body: JSON.stringify(forwardBody),
        signal: AbortSignal.timeout(isTts ? 28000 : mode === "chat" ? 14000 : 22000),
      }).catch(() => null);

      if (!candidateRes) {
        serverWorkerCooldowns.set(targetWorker, Date.now() + (isTts ? 10 * 1000 : 45 * 1000));
        continue;
      }

      if (isTts) {
        const candCt = (candidateRes.headers.get("content-type") || "").toLowerCase();
        const candProv = sanitizeTtsProviderHeader(candidateRes.headers.get("x-tts-provider") || "");
        const check = shouldAcceptWorkerTtsResponse({
          ok: candidateRes.ok,
          contentType: candCt.split(";")[0].trim(),
          provider: candProv,
          lang: ttsLang,
        });
        if (check.accepted) {
          serverWorkerCooldowns.delete(targetWorker);
          upstream = candidateRes;
          break;
        }
        if (check.reason === "legacy_provider") {
          skipLegacyChatterboxUntil = Date.now() + 60000;
          break;
        }
        if (check.reason === "ukrainian_for_be" || check.reason === "raw_ru_for_be") {
          skipUpstreamBeRawRuUntil = Date.now() + 180000;
          break;
        }
        serverWorkerCooldowns.set(targetWorker, Date.now() + 65 * 1000);
        upstream = candidateRes;
        continue;
      }

      const candCt = (candidateRes.headers.get("content-type") || "").toLowerCase();
      const bodyStr = await candidateRes.text().catch(() => "");
      let parsedCand = null;
      if (candCt.includes("application/json")) {
        try { parsedCand = JSON.parse(bodyStr); } catch {}
      }
      const isDailyQuota = Boolean(
        parsedCand?.dailyLimitReached ||
        parsedCand?.errorCode === "cf_daily_limit" ||
        /daily.*limit|daily.*neurons|neurons.*exhausted|allocation.*exceeded/i.test(String(parsedCand?.error || ""))
      );
      if (candidateRes.ok && parsedCand) {
        serverWorkerCooldowns.delete(targetWorker);
        upstream = candidateRes;
        upstreamTextBody = bodyStr;
        upstreamParsedJson = parsedCand;
        break;
      }
      if (isDailyQuota) {
        serverWorkerCooldowns.set(targetWorker, nextUtcMidnightResetMs(Date.now()));
        lastDailyLimitStatus = 429;
        lastDailyLimitPayload = parsedCand;
        continue;
      }
      if (candidateRes.status === 429 || candidateRes.status >= 500 || !candCt.includes("application/json")) {
        serverWorkerCooldowns.set(targetWorker, Date.now() + 65 * 1000);
        upstream = candidateRes;
        upstreamTextBody = bodyStr;
        upstreamParsedJson = parsedCand;
        continue;
      }
      // 400 validation errors from Worker shouldn't penalize or rotate across all accounts
      upstream = candidateRes;
      upstreamTextBody = bodyStr;
      upstreamParsedJson = parsedCand;
      break;
    }

    const ct = (upstream?.headers.get("content-type") || "application/json").toLowerCase();
    const ttsProvider = sanitizeTtsProviderHeader(upstream?.headers.get("x-tts-provider") || "");
    const ttsFallbackReason = upstream?.headers.get("x-tts-fallback-reason") || "";
    const ttsWorkerHydrogen = upstream?.headers.get("x-tts-hydrogen") || "";
    const safeAudioCt = /^audio\/[a-z0-9.+-]+$/i.test(ct.split(";")[0].trim()) ? ct.split(";")[0].trim() : "";
    const workerCheck = isTts
      ? shouldAcceptWorkerTtsResponse({ ok: Boolean(upstream?.ok), contentType: safeAudioCt, provider: ttsProvider, lang: ttsLang })
      : { accepted: false };

    if (upstream?.ok && safeAudioCt && (!isTts || workerCheck.accepted)) {
      const hydrogenHdr = preparedTts?.hydrogenApplied
        ? `stressed:${preparedTts.modelUsed}`
        : (ttsWorkerHydrogen || "worker");
      const resolvedWorkerVoice = resolveTtsVoiceLabel(ttsProvider);
      recordServerTtsEngine(ttsProvider || "Cloudflare Worker TTS", resolvedWorkerVoice, true);
      res.setHeader("X-TTS-Hydrogen", String(hydrogenHdr).replace(/[^\x20-\x7e]/g, "-"));
      if (ttsProvider) res.setHeader("X-TTS-Provider", ttsProvider);
      res.setHeader("X-TTS-Voice", resolvedWorkerVoice);
      if (ttsFallbackReason) res.setHeader("X-TTS-Fallback-Reason", String(ttsFallbackReason).replace(/[^\x20-\x7e]/g, " "));
      const MAX_PROXY_AUDIO_BYTES = 15 * 1024 * 1024;
      const declaredAudioLen = Number(upstream.headers.get("content-length") || 0);
      if (Number.isFinite(declaredAudioLen) && declaredAudioLen > MAX_PROXY_AUDIO_BYTES) {
        return res.status(502).json({ error: "Ответ аудиосервиса превышает допустимый размер." });
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length > MAX_PROXY_AUDIO_BYTES) {
        return res.status(502).json({ error: "Ответ аудиосервиса превышает допустимый размер." });
      }
      res.setHeader("Content-Type", safeAudioCt);
      return res.status(upstream.status).send(buf);
    }

    if (isTts) {
      res.setHeader(
        "X-TTS-Hydrogen",
        String(preparedTts?.hydrogenApplied ? `stressed:${preparedTts.modelUsed}` : "baseline-rules").replace(/[^\x20-\x7e]/g, "-")
      );
      const directAudio = await synthesizeDirectApiTts(normalizedTtsText, ttsLang, ttsLangName, { skipFish: true });
      if (directAudio?.buf?.length) {
        const directVoice = resolveTtsVoiceLabel(directAudio.provider);
        const safeDirectProv = sanitizeTtsProviderHeader(directAudio.provider);
        recordServerTtsEngine(safeDirectProv, directVoice, true);
        res.setHeader("X-TTS-Voice", directVoice);
        res.setHeader("X-TTS-Provider", safeDirectProv);
        res.setHeader("Content-Type", directAudio.mimeType);
        return res.status(200).send(directAudio.buf);
      }
      const fastCloudAudio = await synthesizeGoogleTranslateTtsFallback(normalizedTtsText, ttsLang);
      if (fastCloudAudio?.buf?.length) {
        const safeCloudProv = sanitizeTtsProviderHeader(fastCloudAudio.provider);
        recordServerTtsEngine(safeCloudProv, "google-cloud-tts", true);
        res.setHeader("X-TTS-Voice", "google-cloud-tts");
        res.setHeader("X-TTS-Provider", safeCloudProv);
        res.setHeader("Content-Type", fastCloudAudio.mimeType);
        return res.status(200).send(fastCloudAudio.buf);
      }
      return res.status(502).json({ error: "TTS service temporarily unavailable" });
    }

    const cooldownSnapshot = snapshotCooldownRecord(serverWorkerCooldowns, workerPool);

    if (!upstream || !upstream.ok || upstream.status === 429 || upstream.status >= 500) {
      if (mode === "chat") {
        const relayChat = await runServerChatFallbackChain(req.body?.prompt, req.body?.lang, req.body?.langName);
        if (relayChat?.text) {
          recordServerChatEngine(relayChat.modelUsed || "relay-fallback", true);
          res.setHeader("X-Alice-Chat-Model", sanitizeTtsProviderHeader(relayChat.modelUsed || "relay-fallback"));
          res.setHeader("X-Alice-Via-Relay", "1");
          return res.status(200).json({
            ok: true,
            text: relayChat.text,
            modelUsed: relayChat.modelUsed,
            viaRelay: true,
            workerCooldowns: cooldownSnapshot,
          });
        }
      }
      if (mode === "prompt" && process.env.GEMINI_API_KEY) {
        const gPrompt = await callServerGeminiPrompt(req.body?.prompt, req.body?.rawRussian, req.body?.factSummary);
        if (gPrompt?.prompt) return res.status(200).json({ ok: true, prompt: gPrompt.prompt, modelUsed: gPrompt.modelUsed });
      }
    }

    if (!upstream) {
      if (mode === "reviews-list") {
        return res.status(200).json({ ok: true, reviews: [] });
      }
      if (mode === "bot-info") {
        const botUsername = String(process.env.TELEGRAM_BOT_USERNAME || "").replace(/^@/, "").trim();
        return res.status(200).json({ ok: true, botUsername });
      }
      if (lastDailyLimitStatus === 429 || (availableWorkers.length === 0 && workerPool.length > 0)) {
        return res.status(429).json({
          ...(lastDailyLimitPayload || {}),
          error: lastDailyLimitPayload?.error || "Дневной лимит всех подключённых Cloudflare аккаунтов исчерпан.",
          dailyLimitReached: true,
          errorCode: "cf_daily_limit",
          workerCooldowns: cooldownSnapshot,
        });
      }
      return res.status(502).json({ error: "Worker proxy error", workerCooldowns: cooldownSnapshot });
    }
    if (!upstream.ok && mode === "reviews-list") {
      return res.status(200).json({ ok: true, reviews: [] });
    }
    if (!upstream.ok && mode === "bot-info") {
      const botUsername = String(process.env.TELEGRAM_BOT_USERNAME || "").replace(/^@/, "").trim();
      return res.status(200).json({ ok: true, botUsername });
    }
    if (ttsProvider) res.setHeader("X-TTS-Provider", String(ttsProvider).replace(/[^\x20-\x7e]/g, "-"));
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    if (!ct.includes("application/json")) {
      return res.status(upstream.ok ? 502 : upstream.status).json({ error: "Сервис вернул некорректный формат ответа." });
    }
    if (upstreamParsedJson && typeof upstreamParsedJson === "object") {
      const parsed = upstreamParsedJson;
      if (mode === "chat" && typeof parsed?.text === "string") {
        parsed.text = sanitizeServerChatReply(parsed.text);
        if (!parsed.text) {
          const relayChat = await runServerChatFallbackChain(req.body?.prompt, req.body?.lang, req.body?.langName);
          if (relayChat?.text) {
            recordServerChatEngine(relayChat.modelUsed || "relay-fallback", true);
            res.setHeader("X-Alice-Chat-Model", sanitizeTtsProviderHeader(relayChat.modelUsed || "relay-fallback"));
            res.setHeader("X-Alice-Via-Relay", "1");
            return res.status(200).json({
              ok: true,
              text: relayChat.text,
              modelUsed: relayChat.modelUsed,
              viaRelay: true,
              workerCooldowns: cooldownSnapshot,
            });
          }
        } else {
          const workerModel = String(parsed.modelUsed || parsed.model || parsed.provider || "Cloudflare Worker").trim();
          parsed.modelUsed = workerModel;
          parsed.viaRelay = true;
          recordServerChatEngine(workerModel, true);
          res.setHeader("X-Alice-Chat-Model", sanitizeTtsProviderHeader(workerModel));
          res.setHeader("X-Alice-Via-Relay", "1");
        }
      }
      if (Object.keys(cooldownSnapshot).length > 0 && !Array.isArray(parsed)) {
        parsed.workerCooldowns = cooldownSnapshot;
      }
      return res.status(upstream.status).json(parsed);
    }
    return res.status(502).json({ error: "Сервис вернул некорректный JSON." });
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

const VALID_TTS_CACHE_KEY_RE = /^[a-f0-9]{64}$/;

function getLocalCachedTts(key) {
  if (!VALID_TTS_CACHE_KEY_RE.test(String(key || ""))) return null;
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
  if (!VALID_TTS_CACHE_KEY_RE.test(String(key || ""))) return;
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

  const { available: ttsWorkerPool } = getServerWorkerCandidates(req.body);
  const targetWorkerUrl = ttsWorkerPool[0] || WORKER_UPSTREAM_URL;

  const hasLocalFish = collectFishAudioConfigs(process.env).length > 0;
  const hash = crypto
    .createHash("sha256")
    .update(
      hasLocalFish
        ? `tts:v18-fish-s3-only:${lang}:${normalizedText.replace(/\u0301/g, "")}`
        : `tts:v18-relay:${lang}:${targetWorkerUrl}:${prepared.preStressed ? "1" : "0"}:${normalizedText}`,
    )
    .digest("hex");
  const cached = getLocalCachedTts(hash);
  if (cached?.buf && isCacheableTtsProvider(cached.meta?.provider || "")) {
    const isCachedWav = cached.buf.length >= 4 && cached.buf.subarray(0, 4).toString("ascii") === "RIFF";
    res.setHeader("Content-Type", cached.meta?.mimeType || (isCachedWav ? "audio/wav" : "audio/mpeg"));
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-TTS-Cache", "HIT-LOCAL");
    res.setHeader("X-TTS-Voice", resolveTtsVoiceLabel(cached.meta?.provider || ""));
    res.setHeader("X-TTS-Provider", sanitizeTtsProviderHeader(cached.meta?.provider));
    if (cached.meta?.hydrogen) res.setHeader("X-TTS-Hydrogen", String(cached.meta.hydrogen).replace(/[^\x20-\x7e]/g, "-"));
    return res.status(200).send(cached.buf);
  }

  let upstreamAudio = null;
  let upstreamProvider = "";
  let upstreamVoice = "";
  let upstreamMime = "audio/mpeg";
  let upstreamFallbackReason = "";
  let hydrogenHeader = prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "baseline-rules";

  // 1. Fish Audio FIRST whenever FISH_API_KEY* is configured on the server
  if (!upstreamAudio) {
    const fishFirst = await synthesizeFishAudioTts(normalizedText, lang);
    if (fishFirst?.buf?.length) {
      upstreamAudio = fishFirst.buf;
      upstreamMime = fishFirst.mimeType || "audio/mpeg";
      upstreamProvider = sanitizeTtsProviderHeader(fishFirst.provider);
      upstreamVoice = resolveTtsVoiceLabel(upstreamProvider);
      if (fishFirst.fallbackReason) upstreamFallbackReason = String(fishFirst.fallbackReason).replace(/[^\x20-\x7e]/g, " ");
    }
  }

  // 2. Cloudflare Worker TTS pool (#1 -> #2 -> ... -> #10)
  const skipBeUpstream = lang.startsWith("be") && Date.now() < skipUpstreamBeRawRuUntil;
  if (!upstreamAudio && Date.now() >= skipLegacyChatterboxUntil && !skipBeUpstream) {
    for (const workerBase of ttsWorkerPool) {
      try {
        const upstream = await fetch(workerBase + "/tts", {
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
            preStressed: true,
          }),
          signal: AbortSignal.timeout(28000),
        });
        const upCt = (upstream.headers.get("content-type") || "").toLowerCase();
        const upProv = sanitizeTtsProviderHeader(upstream.headers.get("x-tts-provider") || "");
        const upHyd = upstream.headers.get("x-tts-hydrogen") || "";
        const upReason = upstream.headers.get("x-tts-fallback-reason") || "";
        const check = shouldAcceptWorkerTtsResponse({ ok: upstream.ok, contentType: upCt, provider: upProv, lang });
        if (check.reason === "legacy_provider") {
          skipLegacyChatterboxUntil = Date.now() + 60000;
          break;
        } else if (check.reason === "ukrainian_for_be" || check.reason === "raw_ru_for_be") {
          skipUpstreamBeRawRuUntil = Date.now() + 180000;
          break;
        }
        if (check.accepted) {
          const arr = Buffer.from(await upstream.arrayBuffer());
          if (arr.length > 256) {
            serverWorkerCooldowns.delete(workerBase);
            upstreamAudio = arr;
            upstreamMime = upCt.split(";")[0];
            upstreamProvider = upProv || "Cloudflare Worker TTS";
            upstreamVoice = resolveTtsVoiceLabel(upstreamProvider);
            if (upReason) upstreamFallbackReason = upReason;
            if (!prepared.hydrogenApplied && upHyd) hydrogenHeader = upHyd;
            break;
          }
        }
        if (upstream.status === 429 || upstream.status >= 500) {
          serverWorkerCooldowns.set(workerBase, Date.now() + 30 * 1000);
        }
      } catch {
        serverWorkerCooldowns.set(workerBase, Date.now() + 10 * 1000);
      }
    }
  }

  // 3. Fallback: direct Gemini Kore / OpenAI / ElevenLabs (Fish Audio already tried first)
  if (!upstreamAudio) {
    hydrogenHeader = prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "baseline-rules";
    const directAudio = await synthesizeDirectApiTts(normalizedText, lang, langName, { skipFish: true });
    if (directAudio?.buf?.length) {
      upstreamAudio = directAudio.buf;
      upstreamMime = directAudio.mimeType || "audio/mpeg";
      upstreamProvider = sanitizeTtsProviderHeader(directAudio.provider);
      upstreamVoice = resolveTtsVoiceLabel(upstreamProvider);
    }
  }

  // 4. Fallback: Google Cloud TTS (for be, phonetizes stressed Minsk Belarusian onto ru — never uk)
  if (!upstreamAudio) {
    hydrogenHeader = prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "baseline-rules";
    const fallback = await synthesizeGoogleTranslateTtsFallback(normalizedText, lang);
    if (fallback?.buf?.length) {
      upstreamAudio = fallback.buf;
      upstreamMime = fallback.mimeType || "audio/mpeg";
      upstreamProvider = sanitizeTtsProviderHeader(fallback.provider);
      upstreamVoice = "google-cloud-tts";
    }
  }

  if (upstreamAudio && upstreamAudio.length > 256) {
    const cacheable = isCacheableTtsProvider(upstreamProvider);
    const resolvedVoice = resolveTtsVoiceLabel(upstreamProvider);
    recordServerTtsEngine(upstreamProvider || "Cloudflare Worker TTS", resolvedVoice, true);
    if (cacheable) {
      saveLocalCachedTts(hash, upstreamAudio, {
        mimeType: upstreamMime,
        provider: upstreamProvider,
        voice: resolvedVoice,
        hydrogen: hydrogenHeader,
      });
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    } else {
      res.setHeader("Cache-Control", "no-store");
    }
    res.setHeader("Content-Type", upstreamMime);
    res.setHeader("X-TTS-Cache", "MISS");
    res.setHeader("X-TTS-Voice", String(resolvedVoice).replace(/[^\x20-\x7e]/g, "-"));
    res.setHeader("X-TTS-Hydrogen", String(hydrogenHeader).replace(/[^\x20-\x7e]/g, "-"));
    if (upstreamProvider) res.setHeader("X-TTS-Provider", sanitizeTtsProviderHeader(upstreamProvider));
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
  const isPublicWorkerExport = PUBLIC_CLOUDFLARE_EXPORT_FILES.has(rel);
  const isBackendFile =
    !isPublicWorkerExport &&
    (DEV_BACKEND_DOWNLOAD_FILES.has(rel) ||
      DEV_BACKEND_DOWNLOAD_FILES_LOWER.has(lowerRel) ||
      lowerRel === "cloudflare-worker" ||
      lowerRel.startsWith("cloudflare-worker/") ||
      BLOCKED_STATIC_EXT_RE.test(lowerRel) ||
      lowerRel === "metadata.json" ||
      lowerRel === "package.json" ||
      lowerRel === "package-lock.json" ||
      lowerRel === "dockerfile");
  if (isBackendFile && !isAuthorizedDevExportReq(req)) {
    return res.status(403).json({ error: "Доступ к системным файлам сервера запрещён." });
  }
  const isSafeArchiveImg = /^(?:archive\/[A-Za-z0-9_-]+|postcards\/[a-z0-9-]+\/[a-z]+-[1-3])\.(?:jpg|jpeg|png|webp)$/i.test(rel);
  const isAllowedDev = isBackendFile && isAuthorizedDevExportReq(req);
  if (!isPublicWorkerExport && !isAllowedDev && !ALLOWED_DOWNLOAD_FILES.has(rel) && !isSafeArchiveImg) {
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
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  return res.download(realTarget, path.basename(rel));
});

app.get("/api/download-zip", zipDownloadRateLimit, (req, res) => {
  const scope = String(req.query.scope || "updated").toLowerCase();
  const workerExport = Array.from(PUBLIC_CLOUDFLARE_EXPORT_FILES);
  const devExtra = isAuthorizedDevExportReq(req) ? Array.from(DEV_BACKEND_DOWNLOAD_FILES) : [];
  const files =
    scope === "all"
      ? Array.from(new Set([...PUBLIC_CORE_SITE_FILES, ...workerExport, ...devExtra, ...collectMediaAssets()]))
      : scope === "site"
        ? Array.from(new Set([...PUBLIC_CORE_SITE_FILES, ...workerExport, ...devExtra]))
        : Array.from(new Set([...PUBLIC_UPDATED_FILES, ...workerExport, ...devExtra, ...collectArchiveFiles()]));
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

const MODEL_PROXY_CACHE = new Map();
const MODEL_PROXY_INFLIGHT = new Map();
const MODEL_CACHE_DIR = path.join(__dirname, ".cache", "models");
if (!fs.existsSync(MODEL_CACHE_DIR)) {
  try { fs.mkdirSync(MODEL_CACHE_DIR, { recursive: true }); } catch {}
}
const MAX_MODEL_PROXY_BYTES = 25 * 1024 * 1024;
const MAX_MODEL_CACHE_TOTAL_BYTES = 48 * 1024 * 1024;
const MODEL_CACHE_TTL_MS = 24 * 60 * 60 * 1000;

function readDiskModelCache(safeName) {
  const diskBin = path.join(MODEL_CACHE_DIR, safeName);
  const diskMeta = path.join(MODEL_CACHE_DIR, `${safeName}.json`);
  try {
    if (!fs.existsSync(diskBin) || !fs.existsSync(diskMeta)) return null;
    const meta = JSON.parse(fs.readFileSync(diskMeta, "utf8"));
    const ct = String(meta?.contentType || "model/gltf-binary").toLowerCase();
    if (!["model/gltf-binary", "model/gltf+json", "application/octet-stream", "text/plain", "application/json"].includes(ct)) {
      return null;
    }
    const stat = fs.statSync(diskBin);
    if (!stat.isFile() || stat.size < 128 || stat.size > MAX_MODEL_PROXY_BYTES) return null;
    return { buf: fs.readFileSync(diskBin), contentType: ct, savedAt: stat.mtimeMs };
  } catch {
    return null;
  }
}

function sendModelBuffer(req, res, entry, cacheStatus = "HIT-MEM") {
  const total = entry.buf.length;
  res.setHeader("Content-Type", entry.contentType);
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Model-Cache", cacheStatus);
  res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.setHeader("Accept-Ranges", "bytes");
  const range = req.headers.range;
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(range).trim());
    if (m) {
      const start = m[1] ? Number(m[1]) : 0;
      const end = m[2] ? Math.min(total - 1, Number(m[2])) : total - 1;
      if (Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start <= end && end < total) {
        res.status(206);
        res.setHeader("Content-Range", `bytes ${start}-${end}/${total}`);
        res.setHeader("Content-Length", String(end - start + 1));
        return res.end(req.method === "HEAD" ? undefined : entry.buf.subarray(start, end + 1));
      }
    }
  }
  res.setHeader("Content-Length", String(total));
  return res.status(200).end(req.method === "HEAD" ? undefined : entry.buf);
}

async function fetchAndCacheRemoteModel(safeName) {
  const cached = MODEL_PROXY_CACHE.get(safeName);
  if (cached && Date.now() - cached.savedAt < MODEL_CACHE_TTL_MS) {
    return { entry: cached, hit: "HIT-MEM" };
  }

  const diskEntry = readDiskModelCache(safeName);
  if (diskEntry) {
    MODEL_PROXY_CACHE.set(safeName, diskEntry);
    return { entry: diskEntry, hit: "HIT-DISK" };
  }

  let fetchPromise = MODEL_PROXY_INFLIGHT.get(safeName);
  if (!fetchPromise) {
    fetchPromise = (async () => {
      const upstream = await fetch(
        `https://alexandrpolish666-netizen.github.io/belarus-travel-site/models/${encodeURIComponent(safeName)}`,
        { signal: AbortSignal.timeout(25000) },
      );
      if (!upstream.ok) return null;
      const rawCt = String(upstream.headers.get("content-type") || "model/gltf-binary").split(";")[0].trim().toLowerCase();
      const allowedModelCt = new Set(["model/gltf-binary", "model/gltf+json", "application/octet-stream", "text/plain", "application/json"]);
      if (!allowedModelCt.has(rawCt)) {
        const err = new Error("BAD_MODEL_CT");
        err.statusCode = 502;
        throw err;
      }
      const declaredLen = Number(upstream.headers.get("content-length") || 0);
      if (Number.isFinite(declaredLen) && declaredLen > MAX_MODEL_PROXY_BYTES) {
        const err = new Error("MODEL_TOO_LARGE");
        err.statusCode = 502;
        throw err;
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length > MAX_MODEL_PROXY_BYTES) {
        const err = new Error("MODEL_TOO_LARGE");
        err.statusCode = 502;
        throw err;
      }
      const entry = { buf, contentType: rawCt, savedAt: Date.now() };
      let totalBytes = buf.length;
      for (const [k, v] of MODEL_PROXY_CACHE.entries()) {
        if (k === safeName) continue;
        totalBytes += v.buf.length;
      }
      if (totalBytes > MAX_MODEL_CACHE_TOTAL_BYTES) {
        MODEL_PROXY_CACHE.clear();
      }
      MODEL_PROXY_CACHE.set(safeName, entry);
      try {
        fs.writeFileSync(path.join(MODEL_CACHE_DIR, safeName), buf);
        fs.writeFileSync(path.join(MODEL_CACHE_DIR, `${safeName}.json`), JSON.stringify({ contentType: rawCt }));
      } catch {}
      return entry;
    })().finally(() => {
      MODEL_PROXY_INFLIGHT.delete(safeName);
    });
    MODEL_PROXY_INFLIGHT.set(safeName, fetchPromise);
  }
  const entry = await fetchPromise;
  return entry ? { entry, hit: "MISS" } : null;
}

app.get("/models/:name", async (req, res, next) => {
  const safeName = path.basename(String(req.params.name || ""));
  if (!safeName || safeName !== req.params.name || safeName.includes("..") || !/^[A-Za-z0-9._-]+\.(?:glb|gltf|txt)$/i.test(safeName)) {
    return res.status(400).json({ error: "Некорректное имя модели." });
  }
  const localPath = path.join(__dirname, "models", safeName);
  if (fs.existsSync(localPath)) return next();

  try {
    const result = await fetchAndCacheRemoteModel(safeName);
    if (!result) return next();
    return sendModelBuffer(req, res, result.entry, result.hit);
  } catch (err) {
    if (err && err.statusCode === 502) {
      return res.status(502).json({ error: "Некорректный файл модели." });
    }
    return next();
  }
});

// Whitelisted place photo cache proxy: eliminates Wikimedia 302 round-trips & caches in RAM + disk
const PLACE_PHOTO_FILES = Object.freeze({
  mir: "Mir-Castle.jpg",
  nesvizh: "Nesvizh Castle 2011.JPG",
  lida: "The Lida castle.JPG",
  grodno: "Grodno Old Castle 11166 2150.jpg",
  kolozha: "Horadnia (Hrodna), Kaloža. Горадня, Каложа (2021) 02.jpg",
  torhovaya: "Гродно ул.Советская 05.jpg",
  gervyaty: "Church of the Holy Trinity in Gierviaty.jpg",
  kossovo: "Дворец Пусловских 2020.jpg",
  ruzhany: "Палац Сапегаў, Ружаны.jpg",
  kamenets: "Tower of Kamyanets 2011 1.JPG",
  polotsk: "Belarus-Polatsk-Cathedral of Sophia-12.jpg",
  euphrosyne: "Полацак, Спаса-Еўфрасіньнеўскі манастыр.jpg",
  minsk: "Miensk - Ratuša.jpg",
  troitskoye: "Троицкое предместье. Historical quarter of Minsk - Trayetskaye - panoramio.jpg",
  gomel: "Палацава-паркавы комплекс ў Гомелі. Фасад палаца.jpg",
  krasnybereg: "Дворец в Красном Береге.jpg",
  zhilichi: "Palace of Zhilichi, yard.jpg",
  "vitebsk-station": "Вокзал Витебск.jpg",
  novogrudok: "Novogrudok ruin.jpg",
});
const ALLOWED_PHOTO_WIDTHS = new Set([480, 640, 800, 960]);
const PLACE_PHOTO_CACHE_DIR = path.join(__dirname, ".cache", "photos");
if (!fs.existsSync(PLACE_PHOTO_CACHE_DIR)) {
  try { fs.mkdirSync(PLACE_PHOTO_CACHE_DIR, { recursive: true }); } catch {}
}
const PHOTO_MEM_CACHE = new Map();
const PHOTO_INFLIGHT = new Map();
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;
const MAX_PHOTO_MEM_BYTES = 32 * 1024 * 1024;
let photoMemTotalBytes = 0;

function setPhotoMemEntry(key, entry) {
  const prev = PHOTO_MEM_CACHE.get(key);
  if (prev) {
    photoMemTotalBytes -= prev.buf.length;
    PHOTO_MEM_CACHE.delete(key);
  }
  while (photoMemTotalBytes + entry.buf.length > MAX_PHOTO_MEM_BYTES && PHOTO_MEM_CACHE.size) {
    const oldestKey = PHOTO_MEM_CACHE.keys().next().value;
    const oldest = PHOTO_MEM_CACHE.get(oldestKey);
    photoMemTotalBytes -= oldest ? oldest.buf.length : 0;
    PHOTO_MEM_CACHE.delete(oldestKey);
  }
  PHOTO_MEM_CACHE.set(key, entry);
  photoMemTotalBytes += entry.buf.length;
}

function readDiskPhotoEntry(cacheKey) {
  const diskImg = path.join(PLACE_PHOTO_CACHE_DIR, `${cacheKey}.bin`);
  const diskMeta = path.join(PLACE_PHOTO_CACHE_DIR, `${cacheKey}.json`);
  try {
    if (fs.existsSync(diskImg) && fs.existsSync(diskMeta)) {
      const buf = fs.readFileSync(diskImg);
      const meta = JSON.parse(fs.readFileSync(diskMeta, "utf8"));
      if (buf.length > 512 && /^image\/(jpeg|png|webp|avif)$/i.test(meta?.contentType || "")) {
        const entry = { buf, contentType: meta.contentType };
        setPhotoMemEntry(cacheKey, entry);
        return entry;
      }
    }
  } catch {}
  return null;
}

async function fetchAndCachePlacePhoto(id, width) {
  const file = PLACE_PHOTO_FILES[id];
  if (!file) return null;
  const cacheKey = `${id}-${width}`;
  const mem = PHOTO_MEM_CACHE.get(cacheKey);
  if (mem) return { ...mem, hit: "HIT-MEM" };

  const diskEntry = readDiskPhotoEntry(cacheKey);
  if (diskEntry) return { ...diskEntry, hit: "HIT-DISK" };

  // Zero-miss fallback: immediately serve already-cached 800px from RAM/disk (<0.5ms)
  if (width !== 800) {
    const key800 = `${id}-800`;
    const mem800 = PHOTO_MEM_CACHE.get(key800);
    if (mem800) return { ...mem800, hit: "HIT-MEM-800" };
    const disk800 = readDiskPhotoEntry(key800);
    if (disk800) return { ...disk800, hit: "HIT-DISK-800" };
  }

  const diskImg = path.join(PLACE_PHOTO_CACHE_DIR, `${cacheKey}.bin`);
  const diskMeta = path.join(PLACE_PHOTO_CACHE_DIR, `${cacheKey}.json`);

  let inflight = PHOTO_INFLIGHT.get(cacheKey);
  if (!inflight) {
    inflight = (async () => {
      const remoteUrl = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
      const upstream = await fetch(remoteUrl, {
        redirect: "follow",
        headers: {
          "User-Agent": "BelarusTravelGuide/1.0 (https://github.com/alexandrpolish666-netizen/belarus-travel-site)",
          Accept: "image/webp,image/avif,image/jpeg,image/png,*/*",
        },
        signal: AbortSignal.timeout(10000),
      });
      if (!upstream.ok) return null;
      const rawCt = String(upstream.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (!/^image\/(jpeg|png|webp|avif)$/i.test(rawCt)) return null;
      const declaredLen = Number(upstream.headers.get("content-length") || 0);
      if (Number.isFinite(declaredLen) && declaredLen > MAX_PHOTO_BYTES) return null;
      const buf = Buffer.from(await upstream.arrayBuffer());
      if (buf.length < 512 || buf.length > MAX_PHOTO_BYTES) return null;
      const entry = { buf, contentType: rawCt };
      setPhotoMemEntry(cacheKey, entry);
      try {
        fs.writeFileSync(diskImg, buf);
        fs.writeFileSync(diskMeta, JSON.stringify({ contentType: rawCt }));
      } catch {}
      return entry;
    })().finally(() => {
      PHOTO_INFLIGHT.delete(cacheKey);
    });
    PHOTO_INFLIGHT.set(cacheKey, inflight);
  }
  const fetched = await inflight;
  return fetched ? { ...fetched, hit: "MISS" } : null;
}

app.get("/photos/:id", async (req, res) => {
  const id = String(req.params.id || "").trim().toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(PLACE_PHOTO_FILES, id)) {
    return res.status(404).end();
  }
  const rawW = Number(req.query.w) || 800;
  const width = ALLOWED_PHOTO_WIDTHS.has(rawW) ? rawW : rawW <= 640 ? 640 : 800;
  try {
    const entry = await fetchAndCachePlacePhoto(id, width);
    if (!entry) {
      return res.redirect(
        302,
        `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(PLACE_PHOTO_FILES[id])}?width=${width}`
      );
    }
    res.setHeader("Content-Type", entry.contentType);
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Photo-Cache", entry.hit);
    res.setHeader("Content-Length", String(entry.buf.length));
    return res.status(200).end(req.method === "HEAD" ? undefined : entry.buf);
  } catch {
    return res.redirect(
      302,
      `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(PLACE_PHOTO_FILES[id])}?width=${width}`
    );
  }
});

// Zero-dependency cached Brotli/Gzip compression for static text assets
const STATIC_COMPRESS_RE = /\.(?:html|css|js|mjs|svg|json|webmanifest|txt)$/i;
const STATIC_COMPRESS_CACHE = new Map();
const MAX_COMPRESS_CACHE_ENTRIES = 160;
const STATIC_MIME_MAP = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function applyStaticCacheHeaders(req, res, filePath) {
  const norm = filePath.replace(/\\/g, "/").toLowerCase();
  const base = path.basename(norm);
  if (/\.(?:glb|gltf)$/i.test(norm)) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    res.setHeader("Accept-Ranges", "bytes");
  } else if (base === "alisa-avatar.png" || base === "alisa-avatar.jpg" || base === "alisa-avatar.webp") {
    res.setHeader("Cache-Control", "public, max-age=300, must-revalidate");
  } else if (
    norm.includes("/vendor/") ||
    norm.includes("/archive/") ||
    norm.includes("/postcards/") ||
    /\.(?:png|jpg|jpeg|webp|avif|gif|ico|mp3|woff2|woff)$/i.test(norm)
  ) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  } else if (base === "sw.js" || /\.(?:html|webmanifest)$/i.test(norm)) {
    res.setHeader("Cache-Control", "no-cache, must-revalidate");
  } else if (req.query && req.query.v) {
    res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  } else if (/\.(?:css|js|svg)$/i.test(norm)) {
    res.setHeader("Cache-Control", "public, max-age=3600, stale-while-revalidate=86400");
  }
}

app.use((req, res, next) => {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  if (req.headers.range) return next();
  const reqPath = req.path === "/" ? "/index.html" : req.path;
  if (reqPath.startsWith("/api/") || reqPath.startsWith("/models/") || reqPath.startsWith("/photos/")) return next();
  if (!STATIC_COMPRESS_RE.test(reqPath)) return next();

  const acceptEnc = String(req.headers["accept-encoding"] || "");
  const enc = /\bbr\b/.test(acceptEnc) ? "br" : /\bgzip\b/.test(acceptEnc) ? "gzip" : "";
  if (!enc) return next();

  const rel = reqPath.replace(/^\/+/, "");
  const abs = path.resolve(__dirname, rel);
  if (!abs.startsWith(__dirname + path.sep)) return next();

  let stat;
  let realTarget = abs;
  try {
    const lstat = fs.lstatSync(abs);
    if (lstat.isSymbolicLink() || !lstat.isFile()) return next();
    const realBase = fs.realpathSync(__dirname);
    realTarget = fs.realpathSync(abs);
    if (!realTarget.startsWith(realBase + path.sep)) return next();
    stat = fs.statSync(realTarget);
    if (!stat.isFile() || stat.size < 1024 || stat.size > 4 * 1024 * 1024) return next();
  } catch {
    return next();
  }

  const ext = path.extname(realTarget).toLowerCase();
  const mime = STATIC_MIME_MAP[ext];
  if (!mime) return next();

  const etag = `W/"${stat.size.toString(16)}-${Math.trunc(stat.mtimeMs).toString(16)}-${enc}"`;
  res.setHeader("Vary", "Accept-Encoding");
  applyStaticCacheHeaders(req, res, abs);
  res.setHeader("ETag", etag);
  if (req.headers["if-none-match"] === etag) {
    return res.status(304).end();
  }

  const cacheKey = `${abs}:${stat.mtimeMs}:${stat.size}:${enc}`;
  let compressed = STATIC_COMPRESS_CACHE.get(cacheKey);
  if (!compressed) {
    try {
      const raw = fs.readFileSync(abs);
      compressed =
        enc === "br"
          ? zlib.brotliCompressSync(raw, {
              params: {
                [zlib.constants.BROTLI_PARAM_QUALITY]: 4,
              },
            })
          : zlib.gzipSync(raw, { level: 6 });
      if (STATIC_COMPRESS_CACHE.size >= MAX_COMPRESS_CACHE_ENTRIES) {
        const oldestKey = STATIC_COMPRESS_CACHE.keys().next().value;
        STATIC_COMPRESS_CACHE.delete(oldestKey);
      }
      STATIC_COMPRESS_CACHE.set(cacheKey, compressed);
    } catch {
      return next();
    }
  }

  res.setHeader("Content-Type", mime);
  res.setHeader("Content-Encoding", enc);
  res.setHeader("Content-Length", String(compressed.length));
  return res.status(200).end(req.method === "HEAD" ? undefined : compressed);
});

app.use(
  express.static(__dirname, {
    dotfiles: "deny",
    extensions: ["html"],
    index: "index.html",
    setHeaders(res, filePath) {
      applyStaticCacheHeaders(res.req || {}, res, filePath);
    },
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

const PREWARM_STATIC_ASSETS = [
  "index.html",
  "site-polish.css",
  "winter-vibe.css",
  "winter-vibe.js",
  "motion-craft.js",
  "real-road-routing.js",
  "route-geometries.js",
  "travel-enhancements.js",
  "travel-enhancements.css",
  "travel-companion-ui.js",
  "travel-companion-ui.css",
  "alice-ai.js",
  "guide.js",
  "guide.css",
  "bison-guide.js",
  "bison-guide.css",
  "voice-tts.js",
  "tts-hydrogen.js",
  "i18n-dicts.js",
  "i18n.js",
  "i18n.css",
  "export-drawer.js",
  "telegram-miniapp.js",
  "telegram-miniapp.css",
  "back-to-top-utils.js",
  "vendor/leaflet/leaflet.js",
  "vendor/leaflet/leaflet.css",
  "vendor/maplibre/maplibre-gl.js",
  "vendor/maplibre/maplibre-gl.css",
  "vendor/maplibre/leaflet-maplibre-gl.js",
  "belarus-fallback.svg",
];

function prewarmCriticalStaticAssets() {
  for (const rel of PREWARM_STATIC_ASSETS) {
    try {
      const abs = path.resolve(__dirname, rel);
      if (!abs.startsWith(__dirname + path.sep) || !fs.existsSync(abs)) continue;
      const stat = fs.statSync(abs);
      if (!stat.isFile() || stat.size < 1024 || stat.size > 4 * 1024 * 1024) continue;
      const cacheKey = `${abs}:${stat.mtimeMs}:${stat.size}:br`;
      if (STATIC_COMPRESS_CACHE.has(cacheKey)) continue;
      const raw = fs.readFileSync(abs);
      const compressed = zlib.brotliCompressSync(raw, {
        params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
      });
      if (STATIC_COMPRESS_CACHE.size >= MAX_COMPRESS_CACHE_ENTRIES) {
        const oldestKey = STATIC_COMPRESS_CACHE.keys().next().value;
        STATIC_COMPRESS_CACHE.delete(oldestKey);
      }
      STATIC_COMPRESS_CACHE.set(cacheKey, compressed);
    } catch {}
  }
}

function warmPlacePhotosBackground() {
  const ids = Object.keys(PLACE_PHOTO_FILES);
  // Immediately hydrate existing disk-cached 800px photos into RAM (~5ms)
  for (const id of ids) {
    readDiskPhotoEntry(`${id}-800`);
  }
  const missing = ids.filter((id) => !PHOTO_MEM_CACHE.has(`${id}-800`));
  let idx = 0;
  const nextBatch = async () => {
    const slice = missing.slice(idx, idx + 4);
    idx += 4;
    if (!slice.length) return;
    await Promise.allSettled(slice.map((id) => fetchAndCachePlacePhoto(id, 800)));
    if (idx < missing.length) {
      setTimeout(nextBatch, 200).unref?.();
    }
  };
  if (missing.length) {
    setTimeout(nextBatch, 400).unref?.();
  }
  // Pre-warm remote bison 3D model into .cache/models/ + RAM so subsequent loads are ~2ms
  setTimeout(() => {
    fetchAndCacheRemoteModel("european-bison-nhmw.glb").catch(() => {});
  }, 600).unref?.();
}

app.post("/api/gemini/generate", apiGlobalRateLimit, async (req, res) => {
  const gemKey = String(process.env.GEMINI_API_KEY || "").trim();
  if (!gemKey) {
    return res.status(503).json({ error: "Ключ Gemini API не настроен на сервере." });
  }
  const prompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
  if (!prompt) {
    return res.status(400).json({ error: "Параметр prompt обязателен." });
  }
  const ai = getGeminiTtsClient();
  if (!ai) {
    return res.status(503).json({ error: "Клиент Gemini API недоступен." });
  }
  try {
    const interaction = await ai.interactions.create({
      model: typeof req.body?.model === "string" && req.body.model.trim() ? req.body.model.trim() : "gemini-helium",
      input: prompt.slice(0, 4000),
      system_instruction: typeof req.body?.systemInstruction === "string" ? req.body.systemInstruction : undefined,
      generation_config: { thinking_level: "low" },
      store: false,
    });
    res.setHeader("Cache-Control", "no-store");
    return res.status(200).json({
      ok: true,
      text: interaction?.output_text || "",
      modelUsed: interaction?.model || "gemini-helium",
    });
  } catch (err) {
    return res.status(502).json({ error: err instanceof Error ? err.message : "Ошибка обращения к Gemini API." });
  }
});

app.use((err, _req, res, _next) => {
  if (res.headersSent) return;
  const status = err && Number.isInteger(err.statusCode) ? err.statusCode : 500;
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.status(status).json({ error: "Внутренняя ошибка сервера." });
});

if (isMainModule) {
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Belarus Guide preview + downloader ready on http://0.0.0.0:${PORT}`);
    prewarmCriticalStaticAssets();
    warmPlacePhotosBackground();
  });
}
