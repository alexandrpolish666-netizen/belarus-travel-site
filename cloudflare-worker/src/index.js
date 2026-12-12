const GEMINI_CHAT_MODEL = "gemini-4-hydrogen";
const CHAT_MODEL_FAST = "@cf/meta/llama-3.1-8b-instruct-fast";
const CHAT_MODEL_FALLBACK = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MODEL_FLUX2_9B = "@cf/black-forest-labs/flux-2-klein-9b";
const MODEL_FLUX2_4B = "@cf/black-forest-labs/flux-2-klein-4b";
const MODEL_SCHNELL = "@cf/black-forest-labs/flux-1-schnell";
const MODEL_SDXL_LIGHTNING = "@cf/bytedance/stable-diffusion-xl-lightning";
const MODEL_PHOENIX = "@cf/leonardo/phoenix-1.0";
const MAX_PROMPT_LENGTH = 2048;

const ALLOWED_REFERENCE_HOSTS = new Set([
  "commons.wikimedia.org",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "alexandrpolish666-netizen.github.io"
]);

const GEMINI_TTS_PRIMARY = "gemini-3.8-flash-lite-tts";
const GEMINI_TTS_FALLBACK = "gemini-2.5-flash-preview-tts";

export function wrapPcmAsWavIfNeeded(rawBytes, mimeType = "") {
  const bytes = rawBytes instanceof Uint8Array ? rawBytes : new Uint8Array(rawBytes || 0);
  if (bytes.byteLength >= 4 && bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
    return bytes;
  }
  const rateMatch = String(mimeType || "").match(/rate=(\d{4,6})/i);
  const sampleRate = rateMatch ? Math.max(8000, Math.min(96000, Number(rateMatch[1]) || 24000)) : 24000;
  const numChannels = 1;
  const bitsPerSample = 16;
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const header = new ArrayBuffer(44);
  const view = new DataView(header);
  const writeStr = (offset, str) => {
    for (let i = 0; i < str.length; i += 1) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + bytes.byteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitsPerSample, true);
  writeStr(36, "data");
  view.setUint32(40, bytes.byteLength, true);

  const out = new Uint8Array(44 + bytes.byteLength);
  out.set(new Uint8Array(header), 0);
  out.set(bytes, 44);
  return out;
}

export function splitTtsChunks(text, maxLen = 175) {
  const clean = String(text || "").replace(/https?:\/\/\S+/gi, "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  const limit = Math.max(40, Math.min(200, Number(maxLen) || 175));
  const sentences = clean.split(/(?<=[.!?…;:])\s+/);
  const chunks = [];
  let current = "";
  const pushPiece = (piece) => {
    const words = piece.split(/\s+/).filter(Boolean);
    let buf = "";
    for (const w of words) {
      if (w.length > limit) {
        if (buf) {
          chunks.push(buf);
          buf = "";
        }
        for (let i = 0; i < w.length; i += limit) chunks.push(w.slice(i, i + limit));
      } else if (!buf) {
        buf = w;
      } else if (buf.length + 1 + w.length <= limit) {
        buf += " " + w;
      } else {
        chunks.push(buf);
        buf = w;
      }
    }
    if (buf) chunks.push(buf);
  };
  for (const s of sentences) {
    if (!s) continue;
    if (s.length > limit) {
      if (current) {
        chunks.push(current);
        current = "";
      }
      pushPiece(s);
    } else if (!current) {
      current = s;
    } else if (current.length + 1 + s.length <= limit) {
      current += " " + s;
    } else {
      chunks.push(current);
      current = s;
    }
  }
  if (current) chunks.push(current);
  return chunks;
}

function base64ToUint8Array(base64) {
  const bin = atob(String(base64 || "").replace(/^data:[^;]+;base64,/i, ""));
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i += 1) out[i] = bin.charCodeAt(i);
  return out;
}

function concatUint8Arrays(arrays) {
  const total = arrays.reduce((acc, arr) => acc + arr.byteLength, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const arr of arrays) {
    out.set(arr, offset);
    offset += arr.byteLength;
  }
  return out;
}

const LANG_DISPLAY_NAMES = {
  ru: "Russian",
  be: "Belarusian",
  en: "English",
  pl: "Polish",
  uk: "Ukrainian",
  de: "German",
  fr: "French",
  es: "Spanish",
  it: "Italian",
  pt: "Portuguese",
  "pt-BR": "Brazilian Portuguese",
  "zh-CN": "Simplified Chinese",
  "zh-TW": "Traditional Chinese",
  zh: "Chinese",
  ja: "Japanese",
  ko: "Korean",
  tr: "Turkish",
  ar: "Arabic",
  lt: "Lithuanian",
  lv: "Latvian",
  cs: "Czech",
  nl: "Dutch",
  sv: "Swedish",
  hi: "Hindi",
  ka: "Georgian",
  kk: "Kazakh",
  he: "Hebrew",
  vi: "Vietnamese",
  th: "Thai",
  el: "Greek",
  ro: "Romanian",
  hu: "Hungarian",
  bg: "Bulgarian",
  sr: "Serbian",
  hr: "Croatian",
  sk: "Slovak",
  fi: "Finnish",
  no: "Norwegian",
  da: "Danish",
  et: "Estonian",
  uz: "Uzbek",
  az: "Azerbaijani",
  hy: "Armenian",
  id: "Indonesian",
  ms: "Malay",
  fa: "Persian"
};

export function sanitizeLangCode(raw = "ru") {
  const clean = String(raw || "").trim().replace(/_/g, "-");
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{2,8}){0,2}$/i.test(clean)) return "ru";
  const parts = clean.split("-");
  return parts
    .map((p, idx) => (idx === 0 ? p.toLowerCase() : p.length === 2 ? p.toUpperCase() : p))
    .join("-");
}

export function resolveLangDisplayName(code = "ru", customName = "") {
  const safe = sanitizeLangCode(code);
  if (LANG_DISPLAY_NAMES[safe]) return LANG_DISPLAY_NAMES[safe];
  const base = safe.split("-")[0];
  if (LANG_DISPLAY_NAMES[base]) return LANG_DISPLAY_NAMES[base];
  try {
    if (typeof Intl !== "undefined" && typeof Intl.DisplayNames === "function") {
      const dn = new Intl.DisplayNames(["en"], { type: "language" });
      const resolved = dn.of(safe) || dn.of(base);
      if (resolved && resolved !== safe) return resolved;
    }
  } catch {
    // ignore
  }
  const customClean = typeof customName === "string" ? customName.trim().slice(0, 48) : "";
  return customClean || safe;
}

async function callGeminiNeuralTts(apiKey, text, lang = "ru", langName = "") {
  const cleanKey = typeof apiKey === "string" ? apiKey.trim() : "";
  if (!cleanKey) return null;
  const safeLang = sanitizeLangCode(lang);
  const baseLang = safeLang.split("-")[0];
  const langLabel = resolveLangDisplayName(safeLang, langName);
  const styles = {
    be: "Speak warmly, expressively, and clearly in natural Belarusian like a friendly young female tour guide.",
    ru: "Speak warmly, expressively, and clearly in natural Russian like a friendly young female tour guide.",
    en: "Speak warmly, expressively, and clearly in natural English like a friendly young female tour guide.",
    pl: "Speak warmly, expressively, and clearly in natural Polish like a friendly young female tour guide."
  };
  const dynamicStyle = styles[baseLang] || `Speak warmly, expressively, and clearly in natural ${langLabel} like a friendly young female tour guide.`;
  const voiceName = baseLang === "en" ? "Aoede" : "Kore";
  for (const model of [GEMINI_TTS_PRIMARY, GEMINI_TTS_FALLBACK]) {
    try {
      const part =
        model === GEMINI_TTS_PRIMARY
          ? {
              text,
              speechMetadata: {
                style: dynamicStyle
              }
            }
          : {
              text: baseLang === "be"
                ? `Прачытай услых цёплым, натуральным і выразным голасам прыязнага гіда на чыстай беларускай мове:\n${text}`
                : baseLang === "en"
                ? `Read aloud with a warm, natural, and expressive female tour guide voice in clear English:\n${text}`
                : baseLang === "pl"
                ? `Przeczytaj na głos ciepłym, naturalnym i wyrazistym głosem młodej przewodniczki po polsku:\n${text}`
                : baseLang === "ru"
                ? `Прочитай вслух тёплым, естественным и выразительным голосом дружелюбного гида на чистом русском языке:\n${text}`
                : `Read aloud with a warm, natural, and expressive female tour guide voice in clear ${langLabel}:\n${text}`
            };
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cleanKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [part] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName }
                }
              }
            }
          }),
          signal: AbortSignal.timeout(18000)
        }
      );
      if (!res.ok) continue;
      const data = await res.json().catch(() => null);
      const inline = data?.candidates?.[0]?.content?.parts?.find((p) => p?.inlineData?.data)?.inlineData;
      if (!inline?.data) continue;
      const rawBytes = base64ToUint8Array(inline.data);
      if (rawBytes.byteLength < 64) continue;
      const wavBytes = wrapPcmAsWavIfNeeded(rawBytes, inline.mimeType || "");
      return { bytes: wavBytes, contentType: "audio/wav", provider: model };
    } catch {
      // fall through
    }
  }
  return null;
}

async function callGoogleTranslateTtsFallback(text, lang = "ru") {
  const safeLang = sanitizeLangCode(lang);
  const baseLang = safeLang.split("-")[0];
  const chunks = splitTtsChunks(text, 175).slice(0, 14);
  if (!chunks.length) return null;
  const fetchWithTag = async (tlCode) => {
    const buffers = [];
    for (const chunk of chunks) {
      const url = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(tlCode)}&q=${encodeURIComponent(chunk)}`;
      const res = await fetch(url, {
        headers: {
          "User-Agent": "Mozilla/5.0",
          Accept: "audio/mpeg, audio/*;q=0.9"
        },
        signal: AbortSignal.timeout(8000)
      });
      if (!res.ok) return null;
      const buf = new Uint8Array(await res.arrayBuffer());
      if (buf.byteLength < 128) return null;
      buffers.push(buf);
    }
    const merged = concatUint8Arrays(buffers);
    return merged.byteLength > 256 ? { bytes: merged, contentType: "audio/mpeg", provider: `google-neural-${tlCode}` } : null;
  };
  try {
    const primary = await fetchWithTag(safeLang);
    if (primary) return primary;
    if (baseLang && baseLang !== safeLang) return await fetchWithTag(baseLang);
    return null;
  } catch {
    return null;
  }
}

export function buildAntiCaricaturePromptSuffix(hasReference = false) {
  return hasReference
    ? "strict documentary architectural fidelity to the real landmark and reference photo, exact real-life proportions, tower count, spire height, facade colors and surroundings, no caricature, no exaggeration, no invented fortress walls or extra towers, no text, no watermark"
    : "accurate authentic architectural and historical realism, true-to-life proportions, no caricature, no distortion, no text, no watermark";
}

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
    const parsed = new URL(rawUrl);
    if (!ALLOWED_REFERENCE_HOSTS.has(parsed.hostname)) return null;
    const res = await fetch(parsed.toString(), {
      headers: { "User-Agent": "BelarusTravelGuideBot/1.0", Accept: "image/*" },
      signal: AbortSignal.timeout(4500)
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    return blob.size > 64 && blob.size < 4 * 1024 * 1024 ? blob : null;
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
    ? [{
        text: `Using the EXACT real-world architecture, silhouette, tower count, roof shape, facade color and proportions from the attached reference photo without distortion, exaggeration or caricature, generate a faithful 4:3 documentary scene: ${prompt}`
      }, refPart]
    : [{ text: `${prompt}, accurate realistic proportions, no caricature` }];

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
  { host: "https://qwen-qwen-image.hf.space", ep: "/infer", label: "Qwen-Image", build: (p) => [p, 0, true, "4:3", 4, 28, true] },
  { host: "https://tongyi-mai-z-image-turbo.hf.space", ep: "/generate", label: "Tongyi Z-Image-Turbo", build: (p) => [p, "1152x864 ( 4:3 )", Math.floor(Math.random() * 2147483647), 8, 3, true, []] },
  { host: "https://mrfakename-z-image-turbo.hf.space", ep: "/generate_image", label: "Z-Image-Turbo", build: (p) => [p, 768, 1024, 8, Math.floor(Math.random() * 2147483647), true] },
  { host: "https://hidream-ai-hidream-i1-dev.hf.space", ep: "/generate_with_status", label: "HiDream-I1 Dev", build: (p) => [p, "4:3", Math.floor(Math.random() * 2147483647)] },
  { host: "https://anycoderapps-z-image-turbo.hf.space", ep: "/generate_image", label: "Z-Image-Turbo Mirror", build: (p) => [p] },
  { host: "https://black-forest-labs-flux-1-schnell.hf.space", ep: "/infer", label: "FLUX.1 Schnell", build: (p) => [p, 0, true, 1024, 768, 4] }
];

async function callHfSpacesPoolImage(env, prompt) {
  const tokens = parseWorkerHfTokens(env);
  const startIdx = tokens.length ? Math.floor(Math.random() * tokens.length) : 0;
  const rotated = tokens.map((_, idx) => tokens[(startIdx + idx) % tokens.length]);
  const authVariants = rotated.length
    ? rotated.slice(0, 2).map((t) => ({ Authorization: `Bearer ${t}` }))
    : [{}];
  const deadline = Date.now() + 14000;
  let lastErr = "";

  for (const sp of WORKER_HF_SPACES.slice(0, 4)) {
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

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean).includes(origin) ? origin : "";
    if (request.method === "OPTIONS") {
      return allowedOrigin
        ? new Response(null, { status: 204, headers: { "Access-Control-Allow-Origin": allowedOrigin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" } })
        : jsonResponse({ error: "Этот сайт не разрешён для Worker." }, 403);
    }
    if (request.method !== "POST") return jsonResponse({ error: "Метод не поддерживается." }, 405, allowedOrigin);
    if (!allowedOrigin) return jsonResponse({ error: "Этот сайт не разрешён для Worker." }, 403);

    let body;
    try { body = await request.json(); } catch { return jsonResponse({ error: "Некорректный JSON." }, 400, allowedOrigin); }

    if (body?.mode === "tts") {
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (!text || text.length > 3000) return jsonResponse({ error: "Текст озвучки должен быть 1–3000 символов." }, 400, allowedOrigin);
      const lang = sanitizeLangCode(body.lang || "ru");
      const langName = typeof body.langName === "string" ? body.langName.trim().slice(0, 48) : "";
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      if (env.IMAGE_RATE_LIMIT) {
        const limitCheck = await env.IMAGE_RATE_LIMIT.limit({ key: "tts:" + ip });
        if (!limitCheck.success) return jsonResponse({ error: "Лимит озвучки. Попробуйте через минуту." }, 429, allowedOrigin);
      }
      const audioHeaders = (contentType, provider) => ({
        "Content-Type": contentType,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "X-TTS-Provider": provider,
        "X-TTS-Language": lang,
        "Access-Control-Allow-Origin": allowedOrigin,
        "Access-Control-Expose-Headers": "X-TTS-Provider, X-TTS-Language",
        Vary: "Origin"
      });
      try {
        if (env.GEMINI_API_KEY) {
          const gemAudio = await callGeminiNeuralTts(env.GEMINI_API_KEY, text, lang, langName);
          if (gemAudio?.bytes) {
            return new Response(gemAudio.bytes, { status: 200, headers: audioHeaders(gemAudio.contentType, gemAudio.provider) });
          }
        }
        if (lang === "ru") {
          try {
            const result = await env.AI.run("xai/grok-tts", { text, language: "ru", voice_id: "ara", output_format: { codec: "mp3", sample_rate: 24000, bit_rate: 128000 } });
            const audioUrl = result?.result?.audio || result?.audio;
            if (typeof audioUrl === "string" && /^https:\/\//i.test(audioUrl)) {
              const audioResponse = await fetch(audioUrl, { signal: AbortSignal.timeout(10000) });
              if (audioResponse.ok) {
                return new Response(audioResponse.body, { status: 200, headers: audioHeaders("audio/mpeg", "xai-grok-tts") });
              }
            }
          } catch {}
        }
        const fallbackAudio = await callGoogleTranslateTtsFallback(text, lang);
        if (fallbackAudio?.bytes) {
          return new Response(fallbackAudio.bytes, { status: 200, headers: audioHeaders(fallbackAudio.contentType, fallbackAudio.provider) });
        }
        return jsonResponse({ error: "Сервис озвучки временно недоступен." }, 502, allowedOrigin);
      } catch {
        return jsonResponse({ error: "Сервис озвучки временно недоступен." }, 502, allowedOrigin);
      }
    }

    if (body?.mode === "translate") {
      const texts = Array.isArray(body?.texts) ? body.texts : [];
      if (!texts.length || texts.length > 140) {
        return jsonResponse({ error: "Перевод принимает от 1 до 140 строк." }, 400, allowedOrigin);
      }
      const cleanTexts = texts.map((item) => String(item ?? "").slice(0, 600));
      const totalChars = cleanTexts.reduce((acc, s) => acc + s.length, 0);
      if (!totalChars || totalChars > 16000) {
        return jsonResponse({ error: "Слишком большой объём текста для перевода." }, 400, allowedOrigin);
      }
      const targetLang = sanitizeLangCode(body?.targetLang || "en");
      const targetLangName = resolveLangDisplayName(targetLang, body?.targetLangName || "");
      const systemPrompt =
        `Translate each string in the JSON array from English into natural, idiomatic ${targetLangName} (${targetLang}) for a Belarus architecture travel guide web app. ` +
        `Preserve any HTML tags such as <em>...</em>, punctuation/arrows like '→', icons/emojis, and authentic historic place clarity. ` +
        `Return ONLY a valid JSON array of translated strings with the exact same length (${cleanTexts.length}) and order as the input array.`;
      const userJson = JSON.stringify(cleanTexts);
      const tryParseArray = (raw) => {
        if (!raw || typeof raw !== "string") return null;
        const stripped = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
        const match = stripped.match(/\[[\s\S]*\]/);
        if (!match) return null;
        try {
          const arr = JSON.parse(match[0]);
          if (Array.isArray(arr) && arr.length === cleanTexts.length) {
            return arr.map((x, idx) => (typeof x === "string" && x.trim() ? x : cleanTexts[idx]));
          }
        } catch {
          // ignore parse error
        }
        return null;
      };

      if (env.GEMINI_API_KEY) {
        const gemRes = await callGeminiHydrogen(env.GEMINI_API_KEY, systemPrompt, [{ text: userJson }]);
        const parsed = tryParseArray(gemRes.text);
        if (parsed) {
          return jsonResponse({ translations: parsed, targetLang, targetLangName, modelUsed: GEMINI_CHAT_MODEL }, 200, allowedOrigin);
        }
      }
      const llamaOut = await runChatModel(env.AI, [
        { role: "system", content: systemPrompt },
        { role: "user", content: userJson }
      ], 2200, 0.15);
      const parsedLlama = tryParseArray(llamaOut);
      if (parsedLlama) {
        return jsonResponse({ translations: parsedLlama, targetLang, targetLangName, modelUsed: CHAT_MODEL_FAST }, 200, allowedOrigin);
      }
      return jsonResponse({ error: "Сервис перевода временно недоступен." }, 502, allowedOrigin);
    }

    const promptInput = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (body?.mode === "chat") {
      if (!promptInput || promptInput.length > 1400) return jsonResponse({ error: "Вопрос должен содержать от 1 до 1400 символов." }, 400, allowedOrigin);
      const lang = sanitizeLangCode(body?.lang || "ru");
      const baseLang = lang.split("-")[0];
      const langName = resolveLangDisplayName(lang, body?.langName || "");
      const aliceSystemPrompts = {
        be: "Ты Аліса, прыяцельскі юны гід па Беларусі, яе замках, святынях і прыродзе. Адказвай па-беларуску жыва, зразумела і коратка (2–4 сказы), без выдуманых фактаў.",
        en: "You are Alice, a friendly young tour guide to Belarus, its castles, architectural monuments, and nature. Answer in lively, clear, and concise English (2–4 sentences), strictly based on real historical facts.",
        pl: "Jesteś Alicją, przyjazną młodą przewodniczką po Białorusi, jej zamkach, zabytkach architektury i przyrodzie. Odpowiadaj po polsku żywo, przystępnie i zwięźle (2–4 zdania), bez zmyślonych faktów.",
        ru: "Ты Алиса, дружелюбный юный гид по Беларуси, её замкам, храмам и природе. Отвечай по-русски живо, понятно и кратко (2–4 предложения), без выдуманных фактов."
      };
      const aliceSystemPrompt =
        aliceSystemPrompts[baseLang] ||
        `You are Alice, a friendly young tour guide to Belarus, its castles, architectural monuments, and nature. Answer strictly in natural, lively, concise ${langName} (2–4 sentences), based on real historical facts without inventing information.`;
      const geminiResult = await callGeminiHydrogen(
        env.GEMINI_API_KEY,
        aliceSystemPrompt,
        [{ text: promptInput }]
      );
      if (geminiResult.text) {
        return jsonResponse({ text: geminiResult.text, modelUsed: GEMINI_CHAT_MODEL, lang }, 200, allowedOrigin);
      }

      const llamaText = await runChatModel(env.AI, [
        { role: "system", content: aliceSystemPrompt },
        { role: "user", content: promptInput }
      ], 260, 0.35);
      return llamaText
        ? jsonResponse({ text: llamaText, modelUsed: CHAT_MODEL_FAST, lang }, 200, allowedOrigin)
        : jsonResponse({ error: geminiResult.error ? `Сервис Алисы временно недоступен (${geminiResult.error}).` : "Сервис Алисы временно недоступен." }, 502, allowedOrigin);
    }

    if (body?.mode === "prompt") {
      if (!promptInput || promptInput.length > 1400) return jsonResponse({ error: "Описание для промта должно содержать 1–1400 символов." }, 400, allowedOrigin);
      const rawRussian = typeof body?.rawRussian === "string" && body.rawRussian.trim() ? body.rawRussian.trim() : promptInput;
      const factSummary = typeof body?.factSummary === "string" ? body.factSummary.trim().slice(0, 400) : "";
      const catalogPrompt = typeof body?.catalogPrompt === "string" ? body.catalogPrompt.trim().slice(0, 500) : "";
      const refBlob = body?.referenceImageUrl ? await fetchReferenceBlob(body.referenceImageUrl) : null;
      const refPart = refBlob ? await blobToGeminiPart(refBlob) : null;
      const geminiUserText = [
        `User request: ${rawRussian}`,
        catalogPrompt ? `Mandatory architectural baseline: ${catalogPrompt}` : "",
        factSummary ? `Historical facts: ${factSummary}` : ""
      ].filter(Boolean).join("\n");
      const geminiParts = refPart ? [{ text: geminiUserText }, refPart] : [{ text: geminiUserText }];
      const geminiSystem = refPart
        ? "Inspect the attached reference photo and the mandatory architectural baseline carefully. Write ONE crisp 40-65 word English image prompt preserving the EXACT authentic real-world silhouette, exact tower count, spire height, facade colors, window layout, and surroundings without distorting or stylizing the building. Apply ONLY the lighting, weather, or season requested. Strictly documentary architectural realism — NO caricature, NO exaggeration, NO invented fortress walls, NO extra towers. End with 'accurate documentary proportions, no caricature, no text, no watermark'. Return ONLY the English prompt."
        : "Translate and enrich the user request into ONE crisp 35-60 word English image prompt preserving exact architectural and historical accuracy from the baseline and facts with realistic natural lighting and balanced framing. Strictly NO caricature, NO exaggeration, NO invented buildings. End with 'accurate proportions, no caricature, no text, no watermark'. Return ONLY the English prompt.";

      if (env.GEMINI_API_KEY) {
        const polishedRes = await callGeminiHydrogen(env.GEMINI_API_KEY, geminiSystem, geminiParts);
        const polished = polishedRes.text?.replace(/^["'«]+|["'»]+$/g, "").trim();
        if (polished && /[a-zA-Z]{6,}/.test(polished) && !/[\u0400-\u04FF]{4,}/.test(polished) && polished.length <= MAX_PROMPT_LENGTH) {
          return jsonResponse({ prompt: polished, modelUsed: GEMINI_CHAT_MODEL, usedReferencePhoto: Boolean(refPart) }, 200, allowedOrigin);
        }
      }

      const userWithFacts = [rawRussian, catalogPrompt ? `Baseline: ${catalogPrompt}` : "", factSummary ? `Facts: ${factSummary}` : ""].filter(Boolean).join("\n");
      const translated = await runChatModel(env.AI, [
        { role: "system", content: "Translate and enrich the Russian image request into one accurate, documentary photorealistic English prompt (30-50 words). Preserve the exact real landmark geometry from the baseline without distortion, no caricature, no invented fortress walls or towers. End with 'no caricature, no text, no watermark'. Return only the English prompt." },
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
      const refBlob = body?.referenceImageUrl ? await fetchReferenceBlob(body.referenceImageUrl) : null;
      const rawRussian = typeof body?.rawRussian === "string" ? body.rawRussian.trim() : "";
      const factSummary = typeof body?.factSummary === "string" ? body.factSummary.trim().slice(0, 400) : "";

      let englishPrompt = promptInput;
      const alreadyEnglish = /[a-zA-Z]{6,}/.test(promptInput) && !/[\u0400-\u04FF]{2,}/.test(promptInput);

      if (env.GEMINI_API_KEY && !alreadyEnglish) {
        const refPart = refBlob ? await blobToGeminiPart(refBlob) : null;
        const geminiUserText = [
          rawRussian ? `User request (Russian): ${rawRussian}` : `User request: ${promptInput}`,
          factSummary ? `Historical facts: ${factSummary}` : ""
        ].filter(Boolean).join("\n");
        const geminiParts = refPart
          ? [{ text: geminiUserText }, refPart]
          : [{ text: geminiUserText }];

        const geminiSystem = refPart
          ? "Inspect the reference photo carefully and write ONE crisp 35-60 word English image prompt for FLUX. Preserve the exact authentic silhouette, facade materials, tower count, roof color, and proportions of the real landmark, while applying any season, lighting, weather, or artistic style from the user request. Include realistic architectural photography details, balanced framing, and end with 'no text, no watermark'. Return ONLY the English prompt."
          : "Write ONE crisp 35-60 word English image prompt for FLUX combining exact architectural/historical accuracy from the user request and facts with realistic natural lighting, sharp textures, depth, and balanced full-bleed composition. End with 'no text, no watermark'. Return ONLY the English prompt.";

        const polishedRes = await callGeminiHydrogen(env.GEMINI_API_KEY, geminiSystem, geminiParts);
        const polished = polishedRes.text;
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
      const antiCaricature = buildAntiCaricaturePromptSuffix(Boolean(refBlob));
      const groundedCore = /no caricature/i.test(finalPrompt) ? finalPrompt : `${finalPrompt}, ${antiCaricature}`.slice(0, 1200);
      const refGroundedPrompt = refBlob
        ? `Recreate the EXACT real-world architecture, silhouette, tower count, facade colors and surroundings shown in reference image 0 with strict 1:1 documentary fidelity (NO caricature, NO distortion, NO invented walls or extra towers): ${groundedCore}`.slice(0, 1200)
        : groundedCore;

      let base64 = "";
      let imageMimeType = "image/jpeg";
      let modelUsed = "";
      let usedReferencePhoto = false;
      let lastAiError = "";
      const preferReferenceOnly = Boolean(body?.preferReferenceOnly);

      // 0. When a real landmark reference photo exists, run photo-conditioned models FIRST so buildings stay faithful to real life
      if (refBlob) {
        if (!base64) {
          try {
            base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_9B, refGroundedPrompt, 1024, 768, refBlob);
            if (base64) {
              modelUsed = MODEL_FLUX2_9B;
              usedReferencePhoto = true;
            }
          } catch (err) {
            lastAiError = err instanceof Error ? err.message : String(err || "");
            base64 = "";
          }
        }
        if (!base64) {
          try {
            base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_4B, refGroundedPrompt, 1024, 768, refBlob);
            if (base64) {
              modelUsed = MODEL_FLUX2_4B;
              usedReferencePhoto = true;
            }
          } catch (err) {
            lastAiError = err instanceof Error ? err.message : lastAiError;
            base64 = "";
          }
        }
        if (!base64 && env.GEMINI_API_KEY) {
          const nanoRef = await callGeminiImagePrimary(env.GEMINI_API_KEY, groundedCore, refBlob);
          if (nanoRef?.base64) {
            base64 = nanoRef.base64;
            imageMimeType = nanoRef.mimeType || "image/png";
            modelUsed = nanoRef.modelUsed;
            usedReferencePhoto = Boolean(nanoRef.usedReferencePhoto);
          } else if (nanoRef?.error) {
            lastAiError = nanoRef.error;
          }
        }
        if (!base64 && preferReferenceOnly) {
          return jsonResponse({ error: lastAiError || "Фото-кондиционирование временно недоступно." }, 502, allowedOrigin);
        }
      }

      // 1. Primary HF Spaces Pool with multi-token rotation (Qwen-Image -> Tongyi Z-Image-Turbo -> Z-Image-Turbo -> HiDream-I1)
      if (!base64) {
        const hfImg = await callHfSpacesPoolImage(env, groundedCore);
        if (hfImg?.base64) {
          base64 = hfImg.base64;
          imageMimeType = hfImg.mimeType || "image/png";
          modelUsed = hfImg.modelUsed;
          usedReferencePhoto = false;
        } else if (hfImg?.error) {
          lastAiError = hfImg.error;
        }
      }

      // 2. Instant Reserve: Zhipu AI CogView-3-Flash (if ZHIPU_API_KEY configured)
      if (!base64 && (env.ZHIPU_API_KEY || env.BIGMODEL_API_KEY)) {
        const zhipuImg = await callZhipuCogViewImage(env.ZHIPU_API_KEY || env.BIGMODEL_API_KEY, groundedCore);
        if (zhipuImg?.base64) {
          base64 = zhipuImg.base64;
          imageMimeType = zhipuImg.mimeType || "image/png";
          modelUsed = zhipuImg.modelUsed;
          usedReferencePhoto = false;
        } else if (zhipuImg?.error) {
          lastAiError = zhipuImg.error;
        }
      }

      // 3. Optional G4F Hybrid proxy (DALL-E 3 + Flux)
      if (!base64 && env.G4F_API_URL) {
        const g4fImg = await callG4fProxyImage(env.G4F_API_URL, env.G4F_API_KEY, groundedCore);
        if (g4fImg?.base64) {
          base64 = g4fImg.base64;
          imageMimeType = g4fImg.mimeType || "image/png";
          modelUsed = g4fImg.modelUsed;
          usedReferencePhoto = false;
        } else if (g4fImg?.error) {
          lastAiError = g4fImg.error;
        }
      }

      // 4. High-detail FLUX.2 Klein 9B / 4B without ref (Workers AI fallback)
      if (!base64 && !refBlob) {
        try {
          base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_9B, groundedCore, 1024, 768, null);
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
          base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_4B, groundedCore, 1024, 768, null);
          if (base64) {
            modelUsed = MODEL_FLUX2_4B;
            usedReferencePhoto = false;
          }
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          base64 = "";
        }
      }

      // 6. Fast FLUX.1 Schnell (Workers AI)
      if (!base64) {
        try {
          const schnell = await env.AI.run(MODEL_SCHNELL, { prompt: groundedCore, steps: 6 });
          base64 = await resultToBase64(schnell);
          if (base64) modelUsed = MODEL_SCHNELL;
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          base64 = "";
        }
      }

      // 7. ByteDance SDXL-Lightning (Workers AI)
      if (!base64) {
        try {
          const lightning = await env.AI.run(MODEL_SDXL_LIGHTNING, { prompt: groundedCore });
          base64 = await resultToBase64(lightning);
          if (base64) modelUsed = MODEL_SDXL_LIGHTNING;
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          base64 = "";
        }
      }

      // 8. Leonardo Phoenix 1.0 (Workers AI)
      if (!base64) {
        try {
          const phoenix = await env.AI.run(MODEL_PHOENIX, { prompt: groundedCore, width: 1024, height: 768, num_steps: 20 });
          base64 = await resultToBase64(phoenix);
          if (base64) modelUsed = MODEL_PHOENIX;
        } catch (err) {
          lastAiError = err instanceof Error ? err.message : lastAiError;
          base64 = "";
        }
      }

      // 9. Fallback: ModelScope (Qwen-Image-2512 -> Qwen-Image -> Z-Image-Turbo) + SiliconFlow + Optional Email/GitHub no-SMS providers + Optional paid Nano Banana
      const msKey = env.MODELSCOPE_API_KEY || env.MODELSCOPE_API_TOKEN || env.MODELSCOPE_SDK_TOKEN;
      for (const [keyVal, runner] of [
        [msKey, () => callModelScopeImage(msKey, groundedCore)],
        [env.SILICONFLOW_API_KEY, () => callSiliconFlowImage(env.SILICONFLOW_API_KEY, groundedCore)],
        [env.TOGETHER_API_KEY, () => callTogetherImage(env.TOGETHER_API_KEY, groundedCore)],
        [env.DEAPI_API_KEY, () => callDeApiImage(env.DEAPI_API_KEY, groundedCore)],
        [env.FAL_KEY, () => callFalImage(env.FAL_KEY, groundedCore)],
        [env.REPLICATE_API_TOKEN, () => callReplicateImage(env.REPLICATE_API_TOKEN, groundedCore)],
        [env.DEEPINFRA_API_KEY, () => callDeepInfraImage(env.DEEPINFRA_API_KEY, groundedCore)],
        [env.GEMINI_API_KEY, () => callGeminiImagePrimary(env.GEMINI_API_KEY, groundedCore, refBlob)]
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

      // 10. Edge Pollinations fallback (turbo -> flux)
      if (!base64) {
        for (const pModel of ["turbo", "flux"]) {
          try {
            const seed = Math.floor(Math.random() * 2147483647);
            const polRes = await fetch(
              `https://image.pollinations.ai/prompt/${encodeURIComponent(groundedCore.slice(0, 800))}?width=1024&height=768&model=${pModel}&nologo=true&seed=${seed}`,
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
        const detail = lastAiError ? ` (${lastAiError.slice(0, 90)})` : "";
        return jsonResponse({ error: `Модель не вернула изображение. Проверьте лимит Workers AI${detail}.` }, 502, allowedOrigin);
      }
      return jsonResponse({ imageUrl: `data:${imageMimeType};base64,` + base64, modelUsed, usedReferencePhoto }, 200, allowedOrigin);
    } catch {
      return jsonResponse({ error: "Cloudflare не смог выполнить генерацию. Проверьте лимит Workers AI и попробуйте позже." }, 502, allowedOrigin);
    }
  }
};
