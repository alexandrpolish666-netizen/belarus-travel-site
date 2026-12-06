const GEMINI_CHAT_MODEL = "gemini-4-hydrogen";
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
          signal: AbortSignal.timeout(16000)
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
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      if (env.IMAGE_RATE_LIMIT) {
        const limitCheck = await env.IMAGE_RATE_LIMIT.limit({ key: "tts:" + ip });
        if (!limitCheck.success) return jsonResponse({ error: "Лимит озвучки. Попробуйте через минуту." }, 429, allowedOrigin);
      }
      try {
        const result = await env.AI.run("xai/grok-tts", { text, language: "ru", voice_id: "ara", output_format: { codec: "mp3", sample_rate: 24000, bit_rate: 128000 } });
        const audioUrl = result?.result?.audio || result?.audio;
        if (typeof audioUrl !== "string" || !/^https:\/\//i.test(audioUrl)) return jsonResponse({ error: "Модель озвучки не вернула аудио." }, 502, allowedOrigin);
        const audioResponse = await fetch(audioUrl);
        if (!audioResponse.ok) return jsonResponse({ error: "Не удалось скачать аудио." }, 502, allowedOrigin);
        return new Response(audioResponse.body, { status: 200, headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Access-Control-Allow-Origin": allowedOrigin, Vary: "Origin" } });
      } catch {
        return jsonResponse({ error: "Сервис озвучки временно недоступен." }, 502, allowedOrigin);
      }
    }

    const promptInput = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (body?.mode === "chat") {
      if (!promptInput || promptInput.length > 1400) return jsonResponse({ error: "Вопрос должен содержать от 1 до 1400 символов." }, 400, allowedOrigin);
      const aliceSystemPrompt = "Ты Алиса, дружелюбный юный гид по Беларуси, её замкам, храмам и природе. Отвечай по-русски живо, понятно и кратко (2–4 предложения), без выдуманных фактов.";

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
