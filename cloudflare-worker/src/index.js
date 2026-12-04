const CHAT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const MODEL_LUCID_ORIGIN = "@cf/leonardo/lucid-origin";
const MODEL_FLUX2_DEV = "@cf/black-forest-labs/flux-2-dev";
const MODEL_FLUX2_9B = "@cf/black-forest-labs/flux-2-klein-9b";
const MODEL_FLUX2_4B = "@cf/black-forest-labs/flux-2-klein-4b";
const MODEL_PHOENIX = "@cf/leonardo/phoenix-1.0";
const MODEL_SCHNELL = "@cf/black-forest-labs/flux-1-schnell";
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
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

async function resultToBase64(result) {
  for (const image of [result?.image, result?.result?.image, result]) {
    const base64 = await imageToBase64(image);
    if (base64) return base64;
  }
  return "";
}

function parseAllowedHttpsUrl(rawUrl) {
  if (typeof rawUrl !== "string" || !/^https:\/\//i.test(rawUrl)) return null;
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol !== "https:" ||
      parsed.username ||
      parsed.password ||
      !ALLOWED_REFERENCE_HOSTS.has(parsed.hostname)
    ) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function fetchReferenceBlob(rawUrl) {
  let current = parseAllowedHttpsUrl(rawUrl);
  if (!current) return null;

  const headers = {
    "User-Agent": "BelarusTravelGuideBot/1.0 (https://alexandrpolish666-netizen.github.io/belarus-travel-site/)",
    Accept: "image/*"
  };

  for (let hop = 0; hop <= 3; hop += 1) {
    const response = await fetch(current.toString(), {
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(4500)
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get("location");
      if (!location || hop === 3) return null;
      try {
        const nextUrl = new URL(location, current);
        if (
          nextUrl.protocol !== "https:" ||
          nextUrl.username ||
          nextUrl.password ||
          !ALLOWED_REFERENCE_HOSTS.has(nextUrl.hostname)
        ) return null;
        current = nextUrl;
        continue;
      } catch {
        return null;
      }
    }

    if (!response.ok) return null;
    const mime = (response.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
    if (!mime.startsWith("image/")) return null;
    if (Number(response.headers.get("content-length") || 0) > 4 * 1024 * 1024) return null;
    const reader = response.body?.getReader();
    if (!reader) return null;
    const chunks = [];
    let size = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > 4 * 1024 * 1024) {
          await reader.cancel();
          return null;
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    if (!size) return null;
    return new Blob(chunks, { type: mime });
  }
  return null;
}

async function runFlux2Multipart(aiBinding, modelId, prompt, width, height, refBlob = null, steps = null) {
  const form = new FormData();
  form.append("prompt", prompt);
  form.append("width", String(width));
  form.append("height", String(height));
  if (Number.isFinite(steps) && steps > 0) {
    form.append("steps", String(Math.round(steps)));
  }
  if (refBlob) {
    form.append("input_image_0", refBlob, "reference.jpg");
  }
  const serialized = new Response(form);
  const raw = await aiBinding.run(modelId, {
    multipart: {
      body: serialized.body,
      contentType: serialized.headers.get("content-type")
    }
  });
  return resultToBase64(raw);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowedOrigin = (env.ALLOWED_ORIGINS || "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean)
      .includes(origin)
      ? origin
      : "";

    if (request.method === "OPTIONS") {
      return allowedOrigin
        ? new Response(null, {
            status: 204,
            headers: {
              "Access-Control-Allow-Origin": allowedOrigin,
              "Access-Control-Allow-Methods": "POST, OPTIONS",
              "Access-Control-Allow-Headers": "Content-Type",
              "Access-Control-Max-Age": "86400",
              Vary: "Origin"
            }
          })
        : jsonResponse({ error: "Этот сайт не разрешён для Worker." }, 403);
    }

    if (request.method !== "POST") {
      return jsonResponse({ error: "Метод не поддерживается." }, 405, allowedOrigin);
    }
    if (!allowedOrigin) {
      return jsonResponse({ error: "Этот сайт не разрешён для Worker." }, 403);
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "Некорректный JSON." }, 400, allowedOrigin);
    }

    // 1. TTS mode. Restored from the earlier Grok TTS implementation in git history.
    if (body?.mode === "tts") {
      const text = typeof body.text === "string" ? body.text.trim() : "";
      if (!text || text.length > 3000) {
        return jsonResponse({ error: "Speech text must contain 1 to 3000 characters." }, 400, allowedOrigin);
      }
      const ip = request.headers.get("CF-Connecting-IP") || "unknown";
      if (env.IMAGE_RATE_LIMIT) {
        const limitCheck = await env.IMAGE_RATE_LIMIT.limit({ key: "tts:" + ip });
        if (!limitCheck.success) {
          return jsonResponse({ error: "Speech rate limit reached. Try again in a minute." }, 429, allowedOrigin);
        }
      }
      try {
        const result = await env.AI.run("xai/grok-tts", {
          text,
          language: "ru",
          voice_id: "ara",
          output_format: { codec: "mp3", sample_rate: 24000, bit_rate: 128000 }
        });
        const audioUrl = result?.result?.audio || result?.audio;
        if (typeof audioUrl !== "string" || !/^https:\/\//i.test(audioUrl)) {
          console.error("Grok TTS returned no audio URL");
          return jsonResponse({ error: "The speech model returned no audio. Try again later." }, 502, allowedOrigin);
        }
        const audioResponse = await fetch(audioUrl);
        if (!audioResponse.ok) {
          console.error("Grok TTS audio fetch failed", audioResponse.status);
          return jsonResponse({ error: "Could not retrieve generated audio. Try again later." }, 502, allowedOrigin);
        }
        return new Response(audioResponse.body, {
          status: 200,
          headers: {
            "Content-Type": "audio/mpeg",
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
            "Access-Control-Allow-Origin": allowedOrigin,
            Vary: "Origin"
          }
        });
      } catch (error) {
        console.error("Grok TTS request failed", error);
        return jsonResponse({ error: "Speech service is temporarily unavailable. Try again later." }, 502, allowedOrigin);
      }
    }

    const promptInput = typeof body?.prompt === "string" ? body.prompt.trim() : "";

    // 2. Chat mode
    if (body?.mode === "chat") {
      if (!promptInput || promptInput.length > 1400) {
        return jsonResponse({ error: "Вопрос должен содержать от 1 до 1400 символов." }, 400, allowedOrigin);
      }
      try {
        const result = await env.AI.run(CHAT_MODEL, {
          messages: [
            {
              role: "system",
              content: "Ты Алиса, дружелюбный юный гид по Беларуси. Всегда отвечай по-русски, кратко и понятными словами. Отвечай на обычные вопросы и помогай узнавать о Беларуси. Не выдумывай факты, точные числа и ссылки. Если не уверена, так и скажи. Не утверждай, что построила маршрут или создала картинку: эти действия выполняются отдельными функциями сайта."
            },
            { role: "user", content: promptInput }
          ],
          max_tokens: 240,
          temperature: 0.35
        });
        const text = typeof result?.response === "string" ? result.response.trim() : "";
        return text
          ? jsonResponse({ text }, 200, allowedOrigin)
          : jsonResponse({ error: "Алиса не смогла подготовить ответ. Попробуйте ещё раз." }, 502, allowedOrigin);
      } catch (error) {
        console.error("Workers AI chat failed", error);
        return jsonResponse({ error: "Сервис Алисы временно недоступен. Попробуйте ещё раз." }, 502, allowedOrigin);
      }
    }

    // 3. Image mode:
    //    - With a reference photo: Klein 9B -> FLUX.2 Dev -> Klein 4B
    //    - Without a reference photo: Lucid Origin -> FLUX.2 Dev -> Klein 9B -> Phoenix -> Schnell
    if (!promptInput || promptInput.length > 1400) {
      return jsonResponse({ error: "Описание изображения должно содержать от 1 до 1400 символов." }, 400, allowedOrigin);
    }

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (env.IMAGE_RATE_LIMIT) {
      const limitCheck = await env.IMAGE_RATE_LIMIT.limit({ key: ip });
      if (!limitCheck.success) {
        return jsonResponse({ error: "Generation rate limit reached. Try again in a minute." }, 429, allowedOrigin);
      }
    }

    try {
      let englishPrompt = promptInput;
      const alreadyEnglish =
        body?.rawPrompt === true &&
        /[a-zA-Z]{6,}/.test(promptInput) &&
        !/[\u0400-\u04FF]{3,}/.test(promptInput);

      if (!alreadyEnglish) {
        const translated = await env.AI.run(CHAT_MODEL, {
          messages: [
            {
              role: "system",
              content: "Translate the Russian image request into one accurate, concise English visual prompt (20-45 words). Preserve every exact subject, vehicle model, uniform, character, landmark, animal, and style literally without inventing unrelated buildings or extra scenes. Return only the English prompt without quotes."
            },
            { role: "user", content: promptInput }
          ],
          max_tokens: 220,
          temperature: 0.2
        });
        const cleanEnglish = typeof translated?.response === "string" ? translated.response.trim() : "";
        if (!cleanEnglish || cleanEnglish.length > MAX_PROMPT_LENGTH) {
          return jsonResponse({ error: "Не удалось подготовить точное описание изображения." }, 502, allowedOrigin);
        }
        englishPrompt = cleanEnglish;
      }

      const refBlob = body?.referenceImageUrl
        ? await fetchReferenceBlob(body.referenceImageUrl).catch(() => null)
        : null;
      let base64 = "";
      let modelUsed = "";
      let usedReferencePhoto = false;

      if (refBlob) {
        const referencePrompt = (
          body?.placeId
            ? "Keep the exact architectural shape, proportions and historic landmark identity from image 0, transforming atmosphere and lighting into: " + englishPrompt
            : "Use the exact real-world subject, authentic form, details and proportions shown in image 0 while composing: " + englishPrompt
        ).slice(0, 1200);

        try {
          base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_9B, referencePrompt, 1024, 768, refBlob);
          if (base64) {
            modelUsed = MODEL_FLUX2_9B;
            usedReferencePhoto = true;
          }
        } catch {
          base64 = "";
        }

        if (!base64) {
          try {
            base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_DEV, referencePrompt, 1024, 768, refBlob, 18);
            if (base64) {
              modelUsed = MODEL_FLUX2_DEV;
              usedReferencePhoto = true;
            }
          } catch {
            base64 = "";
          }
        }

        if (!base64) {
          try {
            base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_4B, englishPrompt.slice(0, 1200), 1024, 768, refBlob);
            if (base64) {
              modelUsed = MODEL_FLUX2_4B;
              usedReferencePhoto = true;
            }
          } catch {
            base64 = "";
          }
        }
      } else {
        try {
          const lucid = await env.AI.run(MODEL_LUCID_ORIGIN, {
            prompt: englishPrompt.slice(0, 1200),
            width: 1024,
            height: 768,
            steps: 24,
            guidance: 5.5
          });
          base64 = await resultToBase64(lucid);
          if (base64) modelUsed = MODEL_LUCID_ORIGIN;
        } catch {
          base64 = "";
        }

        if (!base64) {
          try {
            base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_DEV, englishPrompt.slice(0, 1200), 1024, 768, null, 18);
            if (base64) modelUsed = MODEL_FLUX2_DEV;
          } catch {
            base64 = "";
          }
        }

        if (!base64) {
          try {
            base64 = await runFlux2Multipart(env.AI, MODEL_FLUX2_9B, englishPrompt.slice(0, 1200), 1024, 768, null);
            if (base64) modelUsed = MODEL_FLUX2_9B;
          } catch {
            base64 = "";
          }
        }
      }

      if (!base64 && refBlob) {
        try {
          const lucid = await env.AI.run(MODEL_LUCID_ORIGIN, {
            prompt: englishPrompt.slice(0, 1200),
            width: 1024,
            height: 768,
            steps: 24,
            guidance: 5.5
          });
          base64 = await resultToBase64(lucid);
          if (base64) modelUsed = MODEL_LUCID_ORIGIN;
        } catch {
          base64 = "";
        }
      }

      if (!base64) {
        try {
          const phoenix = await env.AI.run(MODEL_PHOENIX, {
            prompt: englishPrompt.slice(0, 1200),
            width: 1024,
            height: 768,
            num_steps: 20
          });
          base64 = await resultToBase64(phoenix);
          if (base64) modelUsed = MODEL_PHOENIX;
        } catch {
          base64 = "";
        }
      }

      if (!base64) {
        const schnell = await env.AI.run(MODEL_SCHNELL, {
          prompt: englishPrompt.slice(0, 1200),
          steps: 8
        });
        base64 = await resultToBase64(schnell);
        if (base64) modelUsed = MODEL_SCHNELL;
      }

      if (!base64) {
        return jsonResponse({ error: "Модель не вернула изображение." }, 502, allowedOrigin);
      }

      return jsonResponse(
        { imageUrl: "data:image/jpeg;base64," + base64, modelUsed, usedReferencePhoto },
        200,
        allowedOrigin
      );
    } catch (error) {
      console.error("Workers AI image generation failed", error);
      return jsonResponse(
        { error: "Cloudflare не смог выполнить генерацию. Проверьте лимит Workers AI и попробуйте позже." },
        502,
        allowedOrigin
      );
    }
  }
};
