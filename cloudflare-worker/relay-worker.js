// ============================================================================
// РЕЗЕРВНЫЙ CLOUDFLARE WORKER (#2 ... #10) ДЛЯ ОРКЕСТРАЦИИ С ОСНОВНОГО ВОРКЕРА (#1)
// Секреты НЕ требуются! Достаточно подключить стандартный Workers AI binding:
//   Settings -> Bindings -> Add -> Workers AI -> Variable name: AI
// Вставьте этот код в 9 дополнительных аккаунтов Cloudflare, нажмите Deploy
// и пришлите их https://...workers.dev ссылки для добавления в основной воркер (#1).
// ============================================================================

const RELAY_MODEL_FLUX2_4B = "@cf/black-forest-labs/flux-2-klein-4b";
const RELAY_MODEL_FLUX2_9B = "@cf/black-forest-labs/flux-2-klein-9b";
const RELAY_MODEL_SCHNELL = "@cf/black-forest-labs/flux-1-schnell";
const RELAY_MODEL_SDXL = "@cf/bytedance/stable-diffusion-xl-lightning";
const RELAY_MODEL_LCM = "@cf/lykon/dreamshaper-8-lcm";
const RELAY_MODEL_PHOENIX = "@cf/leonardo/phoenix-1.0";
const RELAY_CHAT_FAST = "@cf/meta/llama-3.1-8b-instruct-fast";
const RELAY_CHAT_FALLBACK = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

const RELAY_ALLOWED_REF_HOSTS = new Set([
  "commons.wikimedia.org",
  "upload.wikimedia.org",
  "thumb.wikimedia.org",
  "alexandrpolish666-netizen.github.io",
]);

function relayJson(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, X-Alice-Relay-Hop",
    },
  });
}

function relayBytesToBase64(bytes) {
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

async function relayResultToBase64(res) {
  if (!res) return "";
  if (typeof res.image === "string") return res.image;
  if (res instanceof Uint8Array) return relayBytesToBase64(res);
  if (res instanceof ArrayBuffer) return relayBytesToBase64(new Uint8Array(res));
  if (res instanceof ReadableStream || (typeof res.getReader === "function" && typeof Response !== "undefined")) {
    const ab = await new Response(res).arrayBuffer();
    return ab.byteLength > 256 ? relayBytesToBase64(new Uint8Array(ab)) : "";
  }
  return "";
}

async function relayFetchSafeRefBlob(rawUrl) {
  if (typeof rawUrl !== "string") return null;
  let parsed;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password) return null;
  if (parsed.port && parsed.port !== "443") return null;
  if (!RELAY_ALLOWED_REF_HOSTS.has(parsed.hostname.toLowerCase())) return null;
  try {
    const res = await fetch(parsed.toString(), {
      headers: { Accept: "image/*" },
      redirect: "manual",
      signal: AbortSignal.timeout(7000),
    });
    if (!res.ok) return null;
    const ct = (res.headers.get("content-type") || "image/jpeg").split(";")[0].trim();
    if (!ct.startsWith("image/")) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength < 1024 || buf.byteLength > 6 * 1024 * 1024) return null;
    return new Blob([buf], { type: ct });
  } catch {
    return null;
  }
}

async function relayRunFlux2Multipart(ai, model, promptText, width, height, refBlob) {
  if (!ai || typeof ai.run !== "function") return "";
  const form = new FormData();
  form.append("prompt", promptText.slice(0, 1200));
  form.append("width", String(width || 1024));
  form.append("height", String(height || 768));
  form.append("steps", "4");
  if (refBlob) {
    form.append("input_image_0", refBlob, "reference.jpg");
  }
  const tmpReq = new Request("https://relay.internal/form", { method: "POST", body: form });
  const rawRes = await ai.run(model, {
    multipart: {
      body: tmpReq.body,
      contentType: tmpReq.headers.get("content-type") || "multipart/form-data",
    },
  });
  return relayResultToBase64(rawRes);
}

function isRelayNeuronsExhausted(msg = "") {
  return /neurons|daily.*limit|allocation|limit reached|exceeded.*quota|4006|quota/i.test(String(msg || ""));
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return relayJson({ ok: true }, 204);
    if (request.method === "GET") {
      return relayJson({
        ok: true,
        role: "alice-relay",
        hasAi: Boolean(env?.AI && typeof env.AI.run === "function"),
      });
    }
    if (request.method !== "POST") return relayJson({ error: "Method Not Allowed" }, 405);

    let body = null;
    try {
      body = await request.json();
    } catch {
      return relayJson({ error: "Invalid JSON" }, 400);
    }

    const mode = String(body?.mode || "image").trim().toLowerCase();
    if (mode === "health") {
      return relayJson({
        ok: true,
        role: "alice-relay",
        hasAi: Boolean(env?.AI && typeof env.AI.run === "function"),
      });
    }

    if (!env?.AI || typeof env.AI.run !== "function") {
      return relayJson({ error: "Workers AI binding (AI) не подключён к этому резервному воркеру." }, 503);
    }

    if (mode === "chat") {
      const prompt = typeof body?.prompt === "string" ? body.prompt.trim().slice(0, 1400) : "";
      if (!prompt) return relayJson({ error: "Пустой запрос." }, 400);
      const sys = typeof body?.systemPrompt === "string" && body.systemPrompt.trim()
        ? body.systemPrompt.trim().slice(0, 900)
        : "Ты Алиса, дружелюбный гид по архитектуре Беларуси. Отвечай живо, понятно и кратко (2–4 предложения).";
      let lastErr = "";
      for (const model of [RELAY_CHAT_FAST, RELAY_CHAT_FALLBACK]) {
        try {
          const out = await env.AI.run(model, {
            messages: [
              { role: "system", content: sys },
              { role: "user", content: prompt },
            ],
            max_tokens: 260,
            temperature: 0.35,
          });
          const text = typeof out?.response === "string" ? out.response.trim() : "";
          if (text) return relayJson({ text, modelUsed: model });
        } catch (err) {
          lastErr = err instanceof Error ? err.message : String(err || "");
        }
      }
      if (isRelayNeuronsExhausted(lastErr)) {
        return relayJson({ error: lastErr, dailyLimitReached: true, errorCode: "cf_daily_limit" }, 429);
      }
      return relayJson({ error: lastErr || "Ошибка чат-модели резервного воркера." }, 502);
    }

    if (mode === "tts") {
      const text = typeof body?.text === "string" ? body.text.trim().slice(0, 2200) : "";
      const lang = typeof body?.lang === "string" ? body.lang.trim().toLowerCase().slice(0, 8) : "ru";
      if (!text) return relayJson({ error: "Пустой текст для озвучки." }, 400);
      try {
        const res = await env.AI.run("xai/grok-tts", { text, language: lang || "ru", voice_id: "ara" });
        const b64 = typeof res?.audio === "string" ? res.audio : await relayResultToBase64(res);
        if (b64) {
          const bin = atob(b64);
          const bytes = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
          return new Response(bytes, {
            status: 200,
            headers: {
              "Content-Type": "audio/mpeg",
              "X-TTS-Provider": `Cloudflare Grok TTS - ara (${lang || "ru"})`,
              "Access-Control-Allow-Origin": "*",
            },
          });
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err || "");
        if (isRelayNeuronsExhausted(msg)) {
          return relayJson({ error: msg, dailyLimitReached: true, errorCode: "cf_daily_limit" }, 429);
        }
      }
      return relayJson({ error: "Grok TTS недоступен на резервном воркере." }, 502);
    }

    // Default: mode === "image"
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim().slice(0, 1200) : "";
    if (!prompt) return relayJson({ error: "Не указан prompt." }, 400);
    const lightweight = Boolean(body?.lightweight || body?.economy);
    const refBlob = body?.referenceImageUrl ? await relayFetchSafeRefBlob(body.referenceImageUrl) : null;
    const groundedPrompt = refBlob
      ? `Keep the exact authentic landmark architecture, silhouette, tower count, roofs, facade windows and proportions shown in image 0 completely unchanged; apply only this atmosphere/season/style: ${prompt}`.slice(0, 1200)
      : prompt;

    let base64 = "";
    let modelUsed = "";
    let usedReferencePhoto = false;
    let lastError = "";

    const tryRun = async (label, fn, isRef = false) => {
      if (base64) return;
      try {
        const out = await fn();
        const b64 = typeof out === "string" ? out : await relayResultToBase64(out);
        if (b64) {
          base64 = b64;
          modelUsed = label;
          usedReferencePhoto = isRef;
        }
      } catch (err) {
        lastError = err instanceof Error ? err.message : String(err || "");
      }
    };

    if (refBlob && !lightweight) {
      await tryRun(RELAY_MODEL_FLUX2_4B, () => relayRunFlux2Multipart(env.AI, RELAY_MODEL_FLUX2_4B, groundedPrompt, 1024, 768, refBlob), true);
      await tryRun(RELAY_MODEL_FLUX2_9B, () => relayRunFlux2Multipart(env.AI, RELAY_MODEL_FLUX2_9B, groundedPrompt, 1024, 768, refBlob), true);
    }
    if (lightweight) {
      await tryRun(RELAY_MODEL_LCM, () => env.AI.run(RELAY_MODEL_LCM, { prompt, width: 768, height: 576, num_steps: 7, guidance: 2.0 }));
      await tryRun(RELAY_MODEL_SDXL, () => env.AI.run(RELAY_MODEL_SDXL, { prompt, width: 768, height: 576 }));
    }
    await tryRun(RELAY_MODEL_FLUX2_4B, () => relayRunFlux2Multipart(env.AI, RELAY_MODEL_FLUX2_4B, prompt, 1024, 768, null));
    await tryRun(RELAY_MODEL_SCHNELL, () => env.AI.run(RELAY_MODEL_SCHNELL, { prompt, steps: 4 }));
    await tryRun(RELAY_MODEL_SDXL, () => env.AI.run(RELAY_MODEL_SDXL, { prompt }));
    await tryRun(RELAY_MODEL_LCM, () => env.AI.run(RELAY_MODEL_LCM, { prompt, width: 768, height: 576, num_steps: 7, guidance: 2.0 }));
    if (!refBlob) {
      await tryRun(RELAY_MODEL_FLUX2_9B, () => relayRunFlux2Multipart(env.AI, RELAY_MODEL_FLUX2_9B, prompt, 1024, 768, null));
    }
    await tryRun(RELAY_MODEL_PHOENIX, () => env.AI.run(RELAY_MODEL_PHOENIX, { prompt, width: 1024, height: 768, num_steps: 20 }));

    if (!base64) {
      if (isRelayNeuronsExhausted(lastError)) {
        return relayJson({ error: lastError, dailyLimitReached: true, errorCode: "cf_daily_limit" }, 429);
      }
      return relayJson({ error: lastError || "Резервный воркер не смог сгенерировать изображение." }, 502);
    }

    return relayJson({
      imageUrl: `data:image/jpeg;base64,${base64}`,
      modelUsed,
      usedReferencePhoto,
    });
  },
};
