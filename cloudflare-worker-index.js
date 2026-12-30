const GEMINI_CHAT_MODEL = "gemini-2.5-flash";
const CHAT_MODEL_FAST = "@cf/meta/llama-3.1-8b-instruct-fast";
const CHAT_MODEL_FALLBACK = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MODEL_FLUX2_9B = "@cf/black-forest-labs/flux-2-klein-9b";
const MODEL_FLUX2_4B = "@cf/black-forest-labs/flux-2-klein-4b";
const MODEL_SCHNELL = "@cf/black-forest-labs/flux-1-schnell";
const MODEL_PHOENIX = "@cf/leonardo/phoenix-1.0";
const MAX_PROMPT_LENGTH = 2048;

const ALLOWED_REFERENCE_HOSTS = new Set([
  "commons.wikimedia.org",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "alexandrpolish666-netizen.github.io"
]);

const ALLOWED_COMPACT_MODES = new Set(["tts", "chat", "translate", "reviews-list", "maps-config", "image"]);
const DANGEROUS_PROTO_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function sanitizeCompactJson(value, depth = 0) {
  if (depth > 8 || value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return value.map((item) => sanitizeCompactJson(item, depth + 1));
  const out = {};
  for (const key of Object.keys(value)) {
    if (DANGEROUS_PROTO_KEYS.has(key)) continue;
    out[key] = sanitizeCompactJson(value[key], depth + 1);
  }
  return out;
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
    /^100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\./.test(host) ||
    /^\[?(?:fc|fd|fe80:)/i.test(host)
  ) {
    return false;
  }
  return true;
}

function resolveCompactAllowedOrigin(originHeader, envAllowedCsv = "") {
  const origin = String(originHeader || "").trim();
  if (!origin) return "";
  const explicit = String(envAllowedCsv || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (explicit.includes(origin)) return origin;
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

async function fetchReferenceBlob(rawUrl) {
  if (typeof rawUrl !== "string" || !/^https:\/\//i.test(rawUrl)) return null;
  try {
    let currentUrl = rawUrl;
    for (let hop = 0; hop <= 3; hop += 1) {
      const parsed = new URL(currentUrl);
      if (parsed.protocol !== "https:" || (parsed.port && parsed.port !== "443") || parsed.username || parsed.password || !ALLOWED_REFERENCE_HOSTS.has(parsed.hostname)) {
        return null;
      }
      const res = await fetch(parsed.toString(), {
        headers: { "User-Agent": "BelarusTravelGuideBot/1.0", Accept: "image/*" },
        redirect: "manual",
        signal: AbortSignal.timeout(4500)
      });
      if (res.status >= 300 && res.status < 400) {
        const loc = res.headers.get("location");
        if (!loc || hop === 3) return null;
        currentUrl = new URL(loc, parsed.toString()).toString();
        continue;
      }
      if (!res.ok) return null;
      const blob = await res.blob();
      return blob.size > 64 && blob.size < 4 * 1024 * 1024 ? blob : null;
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

async function callGeminiHydrogen(apiKey, systemPrompt, userParts, maxOutputTokens = 360) {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return "";
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_CHAT_MODEL)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: "user", parts: userParts }],
          generationConfig: {
            maxOutputTokens
          }
        }),
        signal: AbortSignal.timeout(14000)
      }
    );
    if (!res.ok) return "";
    const data = await res.json().catch(() => null);
    const parts = data?.candidates?.[0]?.content?.parts;
    if (!Array.isArray(parts)) return "";
    const text = parts
      .map((part) => (typeof part?.text === "string" ? part.text : ""))
      .join("")
      .trim();
    return text;
  } catch {
    return "";
  }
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

function expandCompactNovitskyInitials(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  const text = String(rawText || "");
  if (!text) return "";
  if (base === "be") {
    return text
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ы|ый|ий)(?!\p{L})/giu, "Алег Віктаравіч Навіцкі")
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ага|ого)(?!\p{L})/giu, "Алега Віктаравіча Навіцкага")
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(\p{L}*)(?!\p{L})/giu, "Алега Віктаравіча Навіцкага")
      .replace(/((?<!\p{L})(?:імя|ім\.|имени|им\.|ад|для|пра|без)\s+)(?:[Аа]\.\s*[УуВв]|[Оо]\.\s*[Вв])(?:\.|(?![\p{L}\d]))/giu, "$1Алега Віктаравіча Навіцкага")
      .replace(/(?<!\p{L})(?:[Аа]\.\s*[УуВв]|[Оо]\.\s*[Вв])(?:\.|(?![\p{L}\d]))/giu, "Алег Віктаравіч Навіцкі");
  }
  if (base === "pl") {
    return text
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowickiego|Novitskogo)(?!\p{L})/giu, "Olega Wiktorowicza Nowickiego")
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowicki\p{L}*|Novitsk\p{L}*)(?!\p{L})/giu, "Oleg Wiktorowicz Nowicki")
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.)(?!\p{L})/giu, "Oleg Wiktorowicz Nowicki");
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
    .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(\p{L}*)(?!\p{L})/giu, "Олега Викторовича Новицкого")
    .replace(/((?<!\p{L})(?:имени|им\.|имя|памяти|от|для|у|про|без)\s+)О\.\s*В(?:\.|(?![\p{L}\d]))/giu, "$1Олега Викторовича Новицкого")
    .replace(/(?<!\p{L})О\.\s*В(?:\.|(?![\p{L}\d]))/giu, "Олег Викторович Новицкий");
}

function normalizeCompactTtsText(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "")
    .normalize("NFC")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/[*_`#>]+/g, " ")
    .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA\u25A0-\u25FF]/gu, " ")
    .replace(/\s+\/\s+/g, ", ")
    .replace(/\s*[·•→]\s*/g, ", ");
  text = expandCompactNovitskyInitials(text, base);
  if (base === "ru") {
    text = text
      .replace(/№\s*2(?!\d)/g, "но́мер два")
      .replace(/№\s*/g, "но́мер ")
      .replace(/(?<!\p{L})([Аа])лис(а|ы|е|у|ой|ою)?(?!\p{L})/gu, "$1ли\u0301с$2")
      .replace(/(?<!\p{L})([Пп])ривет(\p{L}*)(?!\p{L})/gu, "$1риве\u0301т$2")
      .replace(/(?<!\p{L})([Гг])имнази(\p{L}*)(?!\p{L})/gu, "$1имна\u0301зи$2")
      .replace(/(?<!\p{L})([Уу])чениц(\p{L}*)(?!\p{L})/gu, "$1чени\u0301ц$2");
  } else if (base === "be") {
    text = text
      .replace(/№\s*2(?!\d)/g, "ну́мар два")
      .replace(/№\s*/g, "ну́мар ")
      .replace(/(?<!\p{L})([Пп])рывіта(нн\p{L}*|ньн\p{L}*)(?!\p{L})/gu, "$1рывіта\u0301$2")
      .replace(/(?<!\p{L})([Аа])ліс(а|ы|е|у|ай|аю)?(?!\p{L})/gu, "$1лі\u0301с$2")
      .replace(/(?<!\p{L})([Гг])імназі(\p{L}*)(?!\p{L})/gu, "$1імна\u0301зі$2")
      .replace(/(?<!\p{L})([Вв])учаніц(\p{L}*)(?!\p{L})/gu, "$1учані\u0301ц$2")
      .replace(/([бвгджзклмнпрстфхцчш])['’ʼ]([еёюяі])/gi, "$1ь$2")
      .replace(/['’ʼ]/g, "");
  } else if (base === "pl") {
    text = text
      .replace(/(?:№|(?<!\p{L})nr\.?)\s*2(?!\d)/giu, "numer dwa")
      .replace(/№\s*/g, "numer ")
      .replace(/(?<!\p{L})nr\.?\s+/giu, "numer ")
      .replace(/(?<!\p{L})im\.\s+/giu, "imienia ")
      .replace(/(?<!\p{L})ul\.\s+/giu, "ulica ")
      .replace(/(?<!\p{L})al\.\s+/giu, "aleja ")
      .replace(/(?<!\p{L})pl\.\s+(?=\p{Lu})/gu, "plac ")
      .replace(/(\d+(?:[.,]\d+)?)\s*m(?!\p{L})/giu, "$1 metrów");
  }
  return text.replace(/\s+/g, " ").trim().slice(0, 1400);
}

function phonetizeCompactBelarusianForTts(raw) {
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
    .replace(/([чжш]|шч|дж)ы/g, "$1и")
    .replace(/([ЧЖШ])Ы/g, "$1И")
    .replace(/\u0301{2,}/g, "\u0301");
}

const compactHydrogenCache = new Map();
const COMPACT_HYDROGEN_MODELS = ["gemini-2.5-flash-lite", "gemini-4-hydrogen", "gemini-flash-latest"];
const COMPACT_CYRILLIC_STRESS_LANGS = new Set(["be", "ru", "bg", "sr", "mk", "kk", "ky", "tg", "mn"]);

async function prepareCompactSpeechWithHydrogen(env, rawText, lang = "ru", langName = "", preStressed = false) {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  const clean = normalizeCompactTtsText(rawText, lang);
  if (!clean) return { text: "", preStressed: false, hydrogenApplied: false, modelUsed: "" };
  if (preStressed) return { text: clean, preStressed: true, hydrogenApplied: clean.includes("\u0301"), modelUsed: "pre-stressed" };
  if (!COMPACT_CYRILLIC_STRESS_LANGS.has(base)) {
    return { text: clean, preStressed: false, hydrogenApplied: false, modelUsed: "native-rules" };
  }
  const key = `${base}|${clean}`;
  const hit = compactHydrogenCache.get(key);
  if (hit && Date.now() - hit.at < 1800000) return hit.value;
  const cleanKey = typeof env?.GEMINI_API_KEY === "string" ? env.GEMINI_API_KEY.trim() : "";
  if (cleanKey) {
    const sys = base === "be"
      ? "Ты эксперт па арфаэпіі літаратурнай беларускай мовы (мінская норма). Расстаў камбінаваны націск U+0301 адразу пасля націскной галоснай у шматскладовых словах (не чапай літары «ў», «і», «дз», «ц», не дадавай украінскіх «и» або «ї»), разгарні скарачэнні і лікі ў словы. Калі сустракаецца «О. В.» / «А. В.» для Навіцкага — прамаўляй цалкам як Але́г Ві́ктаравіч Наві́цкі ў патрэбным склоне. Вярні ТОЛЬКІ тэкст без двукоссяў і тлумачэнняў."
      : `Prepare text in ${langName || lang} for speech playback: for Cyrillic insert U+0301 on stressed vowels of multisyllabic words (skip monosyllables and ё/ї), for Latin keep native orthography without adding combining marks, expand numbers/abbreviations into spoken words, and expand 'О. В.' / 'О. В. Новицк...' to full Оле́г Ви́кторович Нови́цкий in the matching grammatical case. Output ONLY the text.`;
    for (const model of COMPACT_HYDROGEN_MODELS) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: sys }] },
              contents: [{ role: "user", parts: [{ text: clean }] }],
              generationConfig: { temperature: 0.1, maxOutputTokens: 1400 }
            }),
            signal: AbortSignal.timeout(2200)
          }
        );
        if (!res.ok) continue;
        const data = await res.json().catch(() => null);
        const out = (data?.candidates?.[0]?.content?.parts || []).filter((p) => !p?.thought && typeof p?.text === "string").map((p) => p.text).join("").trim();
        const outCleanLen = out.replace(/\u0301/g, "").length;
        const cleanOrigLen = clean.replace(/\u0301/g, "").length;
        const needsStress = (base === "be" || base === "ru") && (clean.match(/\p{Script=Cyrillic}{3,}/gu) || []).length >= 2;
        if (out && outCleanLen >= cleanOrigLen * 0.72 && outCleanLen <= Math.max(cleanOrigLen * 2.5, cleanOrigLen + 180) && !(base === "be" && /[єїґ]/i.test(out)) && (!needsStress || out.includes("\u0301"))) {
          const val = { text: out.replace(/\s+/g, " ").trim().slice(0, 1400), preStressed: true, hydrogenApplied: true, modelUsed: model };
          if (compactHydrogenCache.size > 200) compactHydrogenCache.clear();
          compactHydrogenCache.set(key, { at: Date.now(), value: val });
          return val;
        }
      } catch {}
    }
  }
  return { text: clean, preStressed: false, hydrogenApplied: false, modelUsed: "baseline-rules" };
}

function sanitizeCompactChatReply(rawText) {
  let clean = String(rawText || "")
    .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, " ")
    .replace(/<\|im_end\|>[\s\S]*$/i, "")
    .replace(/<\/?(?:assistant|system|user)>/gi, " ")
    .trim();
  const res = [
    /^(?:Ты\s+Алиса[,\s—–-]+дружелюбн[^\n.!?]*[.!?]\s*(?:Отвечай\s+по-русски[^\n.!?]*[.!?]\s*)?)/i,
    /^(?:Ты\s+Аліса[,\s—–-]+прыязн[^\n.!?]*[.!?]\s*(?:Адказвай[^\n.!?]*[.!?]\s*)?(?:Каб\s+тэкст[^\n.!?]*[.!?]\s*)?)/i,
    /^(?:You\s+are\s+Alis[ae][,\s—–-]+a\s+friendly[^\n.!?]*[.!?]\s*(?:Always\s+answer[^\n.!?]*[.!?]\s*)?)/i,
    /^(?:Отвечай\s+по-русски\s+живо[^\n.!?]*[.!?]\s*)/i,
    /^(?:Адказвай\s+выключна\s+па-беларуску[^\n.!?]*[.!?]\s*)/i
  ];
  for (const re of res) clean = clean.replace(re, "").trim();
  return clean.replace(/\s{2,}/g, " ").trim();
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const matchedOrigin = resolveCompactAllowedOrigin(origin, env.ALLOWED_ORIGINS || "");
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
      body = sanitizeCompactJson(await request.json());
    } catch {
      return jsonResponse({ error: "Некорректный JSON." }, 400, allowedOrigin);
    }

    const reqMode = typeof body?.mode === "string" ? body.mode.trim() : "";
    if (reqMode && !ALLOWED_COMPACT_MODES.has(reqMode)) {
      return jsonResponse({ error: "Неподдерживаемый режим запроса." }, 400, allowedOrigin);
    }

    if (reqMode === "maps-config") {
      return jsonResponse({
        googleMapsApiKey: String(env?.GOOGLE_MAPS_API_KEY || "").trim(),
        mapId: String(env?.GOOGLE_MAPS_MAP_ID || "DEMO_MAP_ID").trim() || "DEMO_MAP_ID"
      }, 200, allowedOrigin);
    }
    if (body?.mode === "reviews-list") {
      return jsonResponse({ ok: true, reviews: [] }, 200, allowedOrigin);
    }
    if (body?.mode === "tts" || url.pathname === "/tts" || url.pathname === "/api/tts") {
      const rawLang = body?.lang === undefined || body?.lang === "" ? "ru" : String(body.lang).trim().toLowerCase();
      if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8})?$/i.test(rawLang)) {
        return jsonResponse({ error: "Некорректный код языка." }, 400, allowedOrigin);
      }
      const reqLang = rawLang.split("-")[0] === "uk" ? "ru" : rawLang;
      const reqLangName = typeof body?.langName === "string" ? body.langName.trim().slice(0, 64) : "";
      const baseLang = reqLang.split("-")[0] || "ru";
      const prepared = await prepareCompactSpeechWithHydrogen(env, typeof body?.text === "string" ? body.text : "", reqLang, reqLangName, Boolean(body?.preStressed));
      const text = prepared.text;
      if (!text || text.length > 3000) return jsonResponse({ error: "Текст озвучки должен быть 1–3000 символов." }, 400, allowedOrigin);
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      if (env.IMAGE_RATE_LIMIT) {
        const limitCheck = await env.IMAGE_RATE_LIMIT.limit({ key: "tts:" + ip });
        if (!limitCheck.success) return jsonResponse({ error: "Лимит озвучки. Попробуйте через минуту." }, 429, allowedOrigin);
      }
      let audioBytes = null;
      let mimeType = "audio/mpeg";
      let providerHeader = "";

      const toCompactBcp47 = (c) => {
        const m = { be: "be-BY", ru: "ru-RU", en: "en-US", pl: "pl-PL", de: "de-DE", fr: "fr-FR", es: "es-ES", it: "it-IT", pt: "pt-PT", zh: "zh-CN", "zh-cn": "zh-CN", "zh-tw": "zh-TW", ja: "ja-JP", ko: "ko-KR" };
        return m[c] || m[baseLang] || c || "ru-RU";
      };

      const runCompactGrok = async () => {
        if (!env?.AI || typeof env.AI.run !== "function") return false;
        try {
          const grokLang = (baseLang === "be" || baseLang === "pl") ? "auto" : (baseLang || "ru");
          const grokText = baseLang === "be" ? phonetizeCompactBelarusianForTts(text) : text;
          const result = await env.AI.run("xai/grok-tts", { text: grokText, language: grokLang, voice_id: "ara" });
          let bytes = null;
          let outMime = "audio/mpeg";
          if (result instanceof Response || (typeof ReadableStream !== "undefined" && result instanceof ReadableStream) || result instanceof ArrayBuffer || ArrayBuffer.isView(result)) {
            const resp = result instanceof Response ? result : new Response(result);
            const ct = (resp.headers?.get?.("content-type") || "").toLowerCase();
            if (ct.startsWith("audio/")) outMime = ct.split(";")[0];
            bytes = new Uint8Array(await resp.arrayBuffer());
          } else {
            const audioVal = result?.result?.audio ?? result?.audio ?? result?.data;
            if (typeof audioVal === "string" && isSafePublicHttpsUrl(audioVal)) {
              const audioResponse = await fetch(audioVal, { redirect: "manual", signal: AbortSignal.timeout(6000) });
              if (audioResponse.ok && !(audioResponse.status >= 300 && audioResponse.status < 400)) {
                const ct = (audioResponse.headers.get("content-type") || "").toLowerCase();
                const safeCt = ct.split(";")[0].trim();
                const declaredLen = Number(audioResponse.headers.get("content-length") || 0);
                if (safeCt.startsWith("audio/") && (!Number.isFinite(declaredLen) || declaredLen <= 10 * 1024 * 1024)) {
                  const rawArr = new Uint8Array(await audioResponse.arrayBuffer());
                  if (rawArr.byteLength <= 10 * 1024 * 1024) {
                    outMime = safeCt;
                    bytes = rawArr;
                  }
                }
              }
            } else if (typeof audioVal === "string" && audioVal.length > 64) {
              const bin = atob(audioVal.replace(/^data:audio\/[^;]+;base64,/i, ""));
              const out = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
              bytes = out;
            }
          }
          if (bytes && bytes.byteLength > 256) {
            audioBytes = bytes;
            mimeType = outMime;
            providerHeader = `Cloudflare Grok TTS - ara (${baseLang})`;
            return true;
          }
        } catch {}
        return false;
      };

      const wrapCompactAudio = (rawBytes, rawMimeIn) => {
        const isRiff = rawBytes.length >= 4 && rawBytes[0] === 82 && rawBytes[1] === 73 && rawBytes[2] === 70 && rawBytes[3] === 70;
        const rawMime = String(rawMimeIn || "audio/L16;rate=24000").toLowerCase();
        if (isRiff || (!/pcm|l16/i.test(rawMime) && !rawMime.includes("octet-stream"))) {
          return { bytes: rawBytes, mime: rawMime || "audio/wav" };
        }
        const rateMatch = rawMime.match(/rate=(\d+)/);
        const sr = rateMatch ? Math.max(8000, Math.min(48000, Number(rateMatch[1]) || 24000)) : 24000;
        const wav = new Uint8Array(44 + rawBytes.length);
        const dv = new DataView(wav.buffer);
        wav.set([82, 73, 70, 70], 0); dv.setUint32(4, 36 + rawBytes.length, true);
        wav.set([87, 65, 86, 69, 102, 109, 116, 32], 8); dv.setUint32(16, 16, true);
        dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, sr, true);
        dv.setUint32(28, sr * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
        wav.set([100, 97, 116, 97], 36); dv.setUint32(40, rawBytes.length, true);
        wav.set(rawBytes, 44);
        return { bytes: wav, mime: "audio/wav" };
      };

      // 1. Unified single young female Gemini Kore FIRST across ALL languages
      const gemKey = typeof env?.GEMINI_API_KEY === "string" ? env.GEMINI_API_KEY.trim() : "";
      if (gemKey) {
        const ttsStyle =
          baseLang === "be"
            ? "Warm, bright young female museum guide speaking authentic Minsk literary Belarusian with natural akanne, jakanne, dzekanne, tsekanne, and soft л. Strictly obey every written acute stress mark U+0301 and short unstressed vowels: pronounce 'прывіта́нне' strictly as 'pry-vi-TA-nnye' (stress ONLY on '-ta-', short unstressed 'vi', NEVER elongate 'і'!), 'Алі́са' as 'a-LI-sa', 'гімна́зія' as 'him-NA-ziya', 'вучані́ца' as 'vu-cha-NI-tsa', 'ну́мар два' as 'NU-mar dva', 'Белару́сь' as 'be-la-RUS', 'бу́ду ра́да дапамагчы́' with stresses on 'BU-du RA-da da-pa-mah-CHY', 'дзя́куй' on 'DZA-kuy', 'калі́ ла́ска' on 'ka-LI LA-ska'. Never substitute Russian or Ukrainian phonetics"
            : baseLang === "pl"
              ? "Warm, bright young female museum guide speaking clear native Warsaw Polish with crisp penultimate lexical stress, natural nasal vowels ą/ę, and authentic sibilants ś/ź/ć/sz/cz/rz. Pronounce key names accurately: 'Alicja' strictly as 'a-LI-cja' (penultimate stress on '-li-', NEVER 'A-li-cja' or 'a-li-CJA'), 'gimnazjum' as 'gim-NA-zjum', 'uczennica' as 'u-czen-NI-ca', 'przewodniczka' as 'prze-wod-NICZ-ka', 'Białoruś' as 'bia-ŁO-ruś', 'Nieśwież' as 'NIE-śwież', 'Gierwiaty' as 'gier-WIA-ty', 'Kołoża' as 'ko-ŁO-ża', 'Różana' as 'ró-ŻA-na', 'Żylicze' as 'ży-LI-cze', 'Kamieniec' as 'ka-MIE-niec', 'Kossów' as 'KOS-sów', 'Nowogródek' as 'no-wo-GRÓ-dek', 'Radziwiłł' as 'ra-DZI-wiłł', 'Pusłowski' as 'pu-SŁOW-ski'"
              : baseLang === "ru"
                ? "Warm, bright young female museum guide speaking natural literary Russian with crisp articulation, clear unstressed vowel reduction, and strict adherence to every written stress mark U+0301 and 'ё': 'приве́т' on '-vé-', 'Али́са' on '-lí-', 'гимна́зия' on '-ná-', 'учени́ца' on '-ní-', 'но́мер два' on 'nó-', 'Белару́сь' on '-rú-', 'за́мок' (fortress) on 'zá-', 'стои́т' (stands) on '-ít', 'бу́ду ра́да помо́чь'"
                : `Warm, bright young female museum guide speaking authentic, fluent native ${reqLangName || reqLang || baseLang} with accurate native lexical stress, natural vowel length, clear articulation, and unhurried pacing; pronounce 'Alice'/'Alisa'/'Alicia' and Belarusian heritage names (Nesvizh, Mir, Gervyaty, Kolozha, Radziwill, Novitsky) naturally`;
        try {
          const interRes = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json", "x-goog-api-key": gemKey },
            body: JSON.stringify({
              model: "gemini-3.8-flash-lite-tts",
              input: [{ type: "text", text, annotations: [{ type: "speech_metadata", style: ttsStyle }] }],
              response_format: { type: "audio" },
              generation_config: { speech_config: [{ language: toCompactBcp47(reqLang), voice: "Kore" }] },
              store: false
            }),
            signal: AbortSignal.timeout(5500)
          });
          if (interRes.ok) {
            const interData = await interRes.json().catch(() => null);
            const outAudio = interData?.output_audio;
            if (outAudio?.data) {
              const bin = atob(outAudio.data);
              const rawBytes = new Uint8Array(bin.length);
              for (let i = 0; i < bin.length; i += 1) rawBytes[i] = bin.charCodeAt(i);
              if (rawBytes.byteLength > 256) {
                const wrapped = wrapCompactAudio(rawBytes, outAudio.mime_type);
                audioBytes = wrapped.bytes;
                mimeType = wrapped.mime;
                providerHeader = `Gemini Human TTS - Kore (${baseLang})`;
              }
            }
          }
        } catch {}

        if (!audioBytes || audioBytes.byteLength <= 256) {
          const fallbackPrompt = `Read aloud ONLY the text after the colon in the following style (${ttsStyle}):\n${text}`;
          for (const ttsModel of ["gemini-2.5-flash-preview-tts"]) {
            try {
              const gRes = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(ttsModel)}:generateContent?key=${encodeURIComponent(gemKey)}`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json", Accept: "application/json" },
                  body: JSON.stringify({
                    contents: [{ role: "user", parts: [{ text: fallbackPrompt }] }],
                    generationConfig: {
                      responseModalities: ["AUDIO"],
                      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: "Kore" } } }
                    }
                  }),
                  signal: AbortSignal.timeout(3800)
                }
              );
              if (!gRes.ok) continue;
              const gData = await gRes.json().catch(() => null);
              const audioPart = (gData?.candidates?.[0]?.content?.parts || []).find((p) => p?.inlineData?.data);
              if (audioPart?.inlineData?.data) {
                const bin = atob(audioPart.inlineData.data);
                const rawBytes = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i += 1) rawBytes[i] = bin.charCodeAt(i);
                if (rawBytes.byteLength > 256) {
                  const wrapped = wrapCompactAudio(rawBytes, audioPart.inlineData.mimeType);
                  audioBytes = wrapped.bytes;
                  mimeType = wrapped.mime;
                  providerHeader = `Gemini Human TTS - Kore (${baseLang})`;
                  break;
                }
              }
            } catch {}
          }
        }
      }

      // 2. Fallback to Cloudflare Workers AI (xai/grok-tts · ara)
      if (!audioBytes || audioBytes.byteLength <= 256) {
        await runCompactGrok();
      }

      if (!audioBytes || audioBytes.byteLength <= 256) {
        try {
          const tl =
            reqLang === "zh-cn" || reqLang === "zh"
              ? "zh-CN"
              : reqLang === "zh-tw"
                ? "zh-TW"
                : baseLang === "tl"
                  ? "fil"
                  : baseLang === "be"
                    ? "ru"
                    : (baseLang || "ru");
          const spoken = baseLang === "be" ? phonetizeCompactBelarusianForTts(text).slice(0, 175) : text.slice(0, 175);
          const ttsRes = await fetch(
            `https://translate.googleapis.com/translate_tts?ie=UTF-8&tl=${encodeURIComponent(tl)}&client=gtx&q=${encodeURIComponent(spoken)}`,
            { headers: { "User-Agent": "Mozilla/5.0", Accept: "audio/mpeg,audio/*" }, signal: AbortSignal.timeout(3500) }
          );
          if (ttsRes.ok) {
            const arr = new Uint8Array(await ttsRes.arrayBuffer());
            if (arr.byteLength > 256) {
              audioBytes = arr;
              mimeType = "audio/mpeg";
              providerHeader = baseLang === "be" ? "Google Cloud TTS (be-BY - soft)" : `Google Cloud TTS (${tl})`;
            }
          }
        } catch {}
      }

      if (!audioBytes || audioBytes.byteLength <= 256) {
        return jsonResponse({ error: "Сервис озвучки временно недоступен." }, 502, allowedOrigin);
      }

      const compactVoice = /gemini.*kore/i.test(providerHeader)
        ? "Kore"
        : /cloudflare.*grok/i.test(providerHeader)
          ? "ara"
          : /google cloud tts/i.test(providerHeader)
            ? "google-cloud-tts"
            : "fallback";
      return new Response(audioBytes, {
        status: 200,
        headers: {
          "Content-Type": mimeType,
          "Cache-Control": "no-store",
          "X-Content-Type-Options": "nosniff",
          "X-TTS-Voice": compactVoice,
          "X-TTS-Hydrogen": prepared.hydrogenApplied ? `stressed:${prepared.modelUsed}` : "baseline-rules",
          "X-TTS-Provider": providerHeader,
          "Access-Control-Allow-Origin": allowedOrigin,
          "Access-Control-Expose-Headers": "X-TTS-Voice, X-TTS-Provider, X-TTS-Hydrogen",
          Vary: "Origin"
        }
      });
    }

    const promptInput = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (body?.mode === "chat") {
      if (!promptInput || promptInput.length > 1400) return jsonResponse({ error: "Вопрос должен содержать от 1 до 1400 символов." }, 400, allowedOrigin);
      const reqLang = typeof body?.lang === "string" ? body.lang.trim() : "ru";
      const reqLangName = typeof body?.langName === "string" && body.langName.trim() ? body.langName.trim() : reqLang;
      const aliceSystemPrompt =
        reqLang === "be"
          ? "Ты Аліса, прыязны юны гід па Беларусі, яе замках, храмах і прыродзе. Адказвай выключна па-беларуску жыва, плаўна і зразумела (2–4 сказы), без выдуманых фактаў. Каб тэкст натуральна і плаўна гучаў у агучцы, выкарыстоўвай простыя, мілагучныя фразы без складаных скарачэнняў (пішы цалкам: год, стагоддзе, горад, кіламетраў замест г., ст., км) і без рэдкіх архаізмаў."
          : reqLang && reqLang !== "ru"
            ? `You are Alisa, a friendly young guide to Belarus, its castles, churches, and nature. Always answer ONLY in ${reqLangName} (language code "${reqLang}"), warmly, clearly, and concisely (2–4 sentences), without inventing facts.`
            : "Ты Алиса, дружелюбный юный гид по Беларуси, её замкам, храмам и природе. Отвечай по-русски живо, понятно и кратко (2–4 предложения), без выдуманных фактов.";

      const geminiText = sanitizeCompactChatReply(await callGeminiHydrogen(
        env.GEMINI_API_KEY,
        aliceSystemPrompt,
        [{ text: promptInput }],
        380
      ));
      if (geminiText) {
        return jsonResponse({ text: geminiText, modelUsed: GEMINI_CHAT_MODEL }, 200, allowedOrigin);
      }

      const llamaText = sanitizeCompactChatReply(await runChatModel(env.AI, [
        { role: "system", content: aliceSystemPrompt },
        { role: "user", content: promptInput }
      ], 260, 0.35));
      return llamaText
        ? jsonResponse({ text: llamaText, modelUsed: CHAT_MODEL_FAST }, 200, allowedOrigin)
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
      const targetLangName = typeof body?.targetLangName === "string" ? body.targetLangName.trim().slice(0, 64) : targetLang;
      const sourceLang = typeof body?.sourceLang === "string" ? body.sourceLang.trim().slice(0, 16) : (targetLang === "ru" ? "auto" : "ru");
      const baseLang = targetLang.split("-")[0].toLowerCase();
      const isCyrTarget = ["ru", "be", "bg", "sr", "mk", "kk", "ky", "tg", "mn", "tt"].includes(baseLang);
      const acceptTx = (src, dst) => {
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
      const gtxTarget = targetLang === "tl" ? "fil" : targetLang;
      const gtxSource = sourceLang === "tl" ? "fil" : (sourceLang || "auto");
      const SEP = "\n[[[S9]]]\n";
      const chunks = [];
      let cur = [], chars = 0;
      for (const s of uniqueList) {
        if (cur.length && (chars + s.length > 1500 || cur.length >= 20)) {
          chunks.push(cur); cur = []; chars = 0;
        }
        cur.push(s);
        chars += s.length + SEP.length;
      }
      if (cur.length) chunks.push(cur);
      await Promise.all(chunks.map(async (chunk) => {
        try {
          const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(gtxSource)}&tl=${encodeURIComponent(gtxTarget)}&q=${encodeURIComponent(chunk.join(SEP))}`;
          const r = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5500) });
          if (r.ok && !(r.headers.get("content-type") || "").toLowerCase().includes("text/html")) {
            const j = await r.json().catch(() => null);
            const rawOut = Array.isArray(j) && typeof j[0] === "string" ? j[0] : "";
            const parts = chunk.length === 1 ? [rawOut] : rawOut.split(/\s*\[\[\[S\s*9\]\]\]\s*/i);
            if (parts.length === chunk.length) {
              chunk.forEach((src, i) => {
                const acc = acceptTx(src, parts[i]);
                if (acc) resolvedMap.set(src, acc);
              });
              return;
            }
          }
        } catch {}
        try {
          const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(gtxSource)}&tl=${encodeURIComponent(gtxTarget)}&dt=t&q=${encodeURIComponent(chunk.join("\n"))}`;
          const r2 = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5500) });
          if (!r2.ok || (r2.headers.get("content-type") || "").toLowerCase().includes("text/html")) return;
          const d2 = await r2.json().catch(() => null);
          const joined = (Array.isArray(d2?.[0]) ? d2[0] : []).map((seg) => (Array.isArray(seg) ? seg[0] || "" : "")).join("");
          const lines = chunk.length === 1 ? [joined] : joined.split("\n");
          if (lines.length === chunk.length) {
            chunk.forEach((src, i) => {
              const acc = acceptTx(src, lines[i]);
              if (acc) resolvedMap.set(src, acc);
            });
          }
        } catch {}
      }));
      let remaining = uniqueList.filter((s) => !resolvedMap.has(s));
      if (remaining.length > 0 && env.GEMINI_API_KEY) {
        const gemText = await callGeminiHydrogen(
          env.GEMINI_API_KEY,
          "Output ONLY a valid JSON array of translated strings.",
          [{ text: `Translate into ${targetLangName || targetLang} (${targetLang}):\n${JSON.stringify(remaining)}` }],
          1024
        );
        if (gemText) {
          try {
            const m = gemText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim().match(/\[[\s\S]*\]/);
            const parsed = m ? JSON.parse(m[0]) : null;
            if (Array.isArray(parsed) && parsed.length === remaining.length) {
              remaining.forEach((src, idx) => {
                const acc = acceptTx(src, parsed[idx]);
                if (acc) resolvedMap.set(src, acc);
              });
            }
          } catch {}
        }
      }
      remaining = uniqueList.filter((s) => !resolvedMap.has(s));
      if (remaining.length > 0 && env?.AI && typeof env.AI.run === "function") {
        const aiBatches = [];
        let b = [], bChars = 150;
        for (const s of remaining) {
          const lineLen = Math.min(s.length, 900) + 12;
          if (b.length && (b.length >= 8 || bChars + lineLen > 1200)) { aiBatches.push(b); b = []; bChars = 150; }
          b.push(s); bChars += lineLen;
        }
        if (b.length) aiBatches.push(b);
        await Promise.all(aiBatches.map(async (batch) => {
          const numbered = batch.map((s, idx) => `###${idx + 1}### ${s.slice(0, 900)}`).join("\n");
          const outText = await runChatModel(env.AI, [
            { role: "system", content: `Translate into ${targetLangName || targetLang} (${targetLang}). Keep ###N### tags, return ONLY translated lines.` },
            { role: "user", content: numbered },
          ], 700, 0.1);
          if (!outText) return;
          const markerRe = /(?:^|\n)\s*###\s*(\d+)\s*###\s*/g;
          const hits = [];
          let m;
          while ((m = markerRe.exec(outText)) !== null) hits.push({ idx: Number(m[1]) - 1, start: m.index + m[0].length, rawStart: m.index });
          if (hits.length > 0) {
            for (let i = 0; i < hits.length; i += 1) {
              const h = hits[i];
              if (h.idx < 0 || h.idx >= batch.length) continue;
              const end = i + 1 < hits.length ? hits[i + 1].rawStart : outText.length;
              const val = outText.slice(h.start, end).replace(/^[\s"«»]+|[\s"«»]+$/g, "").trim();
              const acc = acceptTx(batch[h.idx], val);
              if (acc) resolvedMap.set(batch[h.idx], acc);
            }
          } else if (batch.length === 1) {
            const acc = acceptTx(batch[0], outText);
            if (acc) resolvedMap.set(batch[0], acc);
          }
        }));
      }
      return jsonResponse({ translations: texts.map((orig) => resolvedMap.get(orig.trim()) || orig) }, 200, allowedOrigin);
    }

    if (!promptInput || promptInput.length > 1400) return jsonResponse({ error: "Описание изображения должно содержать 1–1400 символов." }, 400, allowedOrigin);
    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (env.IMAGE_RATE_LIMIT) {
      const limitCheck = await env.IMAGE_RATE_LIMIT.limit({ key: ip });
      if (!limitCheck.success) return jsonResponse({ error: "Достигнут лимит генераций. Попробуйте через минуту." }, 429, allowedOrigin);
    }

    try {
      const refBlob = body?.referenceImageUrl ? await fetchReferenceBlob(body.referenceImageUrl) : null;
      const rawRussian = typeof body?.rawRussian === "string" ? body.rawRussian.trim() : "";
      const factSummary = typeof body?.factSummary === "string" ? body.factSummary.trim().slice(0, 400) : "";

      let englishPrompt = promptInput;
      const alreadyEnglish = body?.rawPrompt === true && /[a-zA-Z]{6,}/.test(promptInput) && !/[\u0400-\u04FF]{3,}/.test(promptInput);

      if (env.GEMINI_API_KEY) {
        const refPart = refBlob ? await blobToGeminiPart(refBlob) : null;
        const geminiUserText = [
          rawRussian ? `User request (Russian): ${rawRussian}` : `User request: ${promptInput}`,
          alreadyEnglish && rawRussian ? `Landmark visual anchor: ${promptInput}` : "",
          factSummary ? `Historical facts: ${factSummary}` : ""
        ].filter(Boolean).join("\n");
        const geminiParts = refPart
          ? [{ text: geminiUserText }, refPart]
          : [{ text: geminiUserText }];

        const geminiSystem = refPart
          ? "Inspect the reference photo carefully and write ONE crisp 35-60 word English image prompt for FLUX. Preserve the exact authentic silhouette, facade materials, tower count, roof color, and proportions of the real landmark, while applying any season, lighting, weather, or artistic style from the user request. Include realistic architectural photography details, balanced framing, and end with 'no text, no watermark'. Return ONLY the English prompt."
          : "Write ONE crisp 35-60 word English image prompt for FLUX combining exact architectural/historical accuracy from the user request and facts with realistic natural lighting, sharp textures, depth, and balanced full-bleed composition. End with 'no text, no watermark'. Return ONLY the English prompt.";

        const polished = await callGeminiHydrogen(env.GEMINI_API_KEY, geminiSystem, geminiParts, 180);
        if (polished && /[a-zA-Z]{6,}/.test(polished) && !/[\u0400-\u04FF]{4,}/.test(polished) && polished.length <= MAX_PROMPT_LENGTH) {
          englishPrompt = polished.replace(/^["'«]+|["'»]+$/g, "").trim();
        }
      }

      if (englishPrompt === promptInput && !alreadyEnglish) {
        const userWithFacts = factSummary ? `${promptInput}\nFacts: ${factSummary}` : promptInput;
        const translated = await runChatModel(env.AI, [
          { role: "system", content: "Translate and enrich the Russian image request into one accurate, photorealistic English prompt (25-45 words) for FLUX. Preserve exact landmarks, uniforms, animals, season, and style. End with 'no text, no watermark'. Return only the English prompt." },
          { role: "user", content: userWithFacts }
        ], 180, 0.2);
        if (!translated || translated.length > MAX_PROMPT_LENGTH) return jsonResponse({ error: "Не удалось перевести описание." }, 502, allowedOrigin);
        englishPrompt = translated;
      }

      const finalPrompt = englishPrompt.slice(0, 1200);
      const refGroundedPrompt = refBlob
        ? `Based faithfully on the real landmark structure, silhouette, facade and proportions shown in image 0, render this high-detail scene: ${finalPrompt}`.slice(0, 1200)
        : finalPrompt;

      let base64 = "";
      let modelUsed = "";
      let usedReferencePhoto = false;

      // 1. High-detail FLUX.2 Klein 9B (strongest realism and reference photo adherence)
      try {
        base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_9B, refGroundedPrompt, 1024, 768, refBlob);
        if (base64) {
          modelUsed = MODEL_FLUX2_9B;
          usedReferencePhoto = Boolean(refBlob);
        }
      } catch { base64 = ""; }

      // 2. Fast FLUX.2 Klein 4B with reference photo (or clean text-to-image if ref failed)
      if (!base64) {
        try {
          base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_4B, refGroundedPrompt, 1024, 768, refBlob);
          if (base64) {
            modelUsed = MODEL_FLUX2_4B;
            usedReferencePhoto = Boolean(refBlob);
          }
        } catch { base64 = ""; }
      }

      if (!base64 && refBlob) {
        try {
          base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_4B, finalPrompt, 1024, 768, null);
          if (base64) {
            modelUsed = MODEL_FLUX2_4B;
            usedReferencePhoto = false;
          }
        } catch { base64 = ""; }
      }

      // 3. Fast FLUX.1 Schnell
      if (!base64) {
        try {
          const schnell = await env.AI.run(MODEL_SCHNELL, { prompt: finalPrompt, steps: 8 });
          base64 = await resultToBase64(schnell);
          if (base64) modelUsed = MODEL_SCHNELL;
        } catch { base64 = ""; }
      }

      // 4. Leonardo Phoenix 1.0 fallback
      if (!base64) {
        try {
          const phoenix = await env.AI.run(MODEL_PHOENIX, { prompt: finalPrompt, width: 1024, height: 768, num_steps: 20 });
          base64 = await resultToBase64(phoenix);
          if (base64) modelUsed = MODEL_PHOENIX;
        } catch { base64 = ""; }
      }

      if (!base64) return jsonResponse({ error: "Модель не вернула изображение. Проверьте лимит Workers AI." }, 502, allowedOrigin);
      return jsonResponse({ imageUrl: "data:image/jpeg;base64," + base64, modelUsed, usedReferencePhoto }, 200, allowedOrigin);
    } catch {
      return jsonResponse({ error: "Cloudflare не смог выполнить генерацию. Проверьте лимит Workers AI и попробуйте позже." }, 502, allowedOrigin);
    }
  }
};
