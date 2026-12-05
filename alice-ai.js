(() => {
  function workerUrl() {
    const url = window.ALICE_IMAGE_WORKER_URL;
    return url && /^https:\/\//i.test(url) ? url : "";
  }

  function isGitHubPages() {
    return window.location.hostname === "alexandrpolish666-netizen.github.io";
  }

  async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 15000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { ...options, signal: controller.signal });
      const data = await response.json().catch(() => null);
      return { response, data };
    } finally {
      clearTimeout(timer);
    }
  }

  async function tryWorkerOrProxy(payload, timeoutMs = 42000) {
    if (!isGitHubPages()) {
      try {
        const { response, data } = await fetchJsonWithTimeout(
          "/api/alice-worker",
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
          },
          timeoutMs,
        );
        if (response.ok && data) return data;
      } catch {
        // Fall through to browser free providers
      }
      return null;
    }

    const url = workerUrl();
    if (url) {
      try {
        const { response, data } = await fetchJsonWithTimeout(
          url,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
          },
          Math.min(timeoutMs, 18000),
        );
        if (response.ok && data) return data;
      } catch {
        // Fall through to browser free providers
      }
    }
    return null;
  }

  function stripModelThought(rawText) {
    return String(rawText || "")
      .replace(/<think>[\s\S]*?(?:<\/think>|$)/gi, " ")
      .replace(/<\|im_end\|>[\s\S]*$/i, "")
      .replace(/<\/?(?:assistant|system|user)>/gi, " ")
      .replace(/\s{2,}/g, " ")
      .trim();
  }

  function parseGradioSseEvents(rawSse) {
    const events = [];
    let currentEvent = "message";
    let dataLines = [];
    const flush = () => {
      if (!dataLines.length) return;
      const rawData = dataLines.join("\n").trim();
      let parsed = rawData;
      try {
        parsed = JSON.parse(rawData);
      } catch {
        // keep raw text
      }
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

  const HF_FLUX_SPACES = [
    {
      label: "FLUX.3 Image Klein",
      host: "https://black-forest-labs-flux-3-image-klein.hf.space",
      endpoint: "/generate",
      buildData: (prompt, width, height) => [prompt, [], "Distilled (16 steps)", 0, true, width, height, 16, 1, false],
    },
    {
      label: "FLUX.3 Image Klein (Mirror)",
      host: "https://diskfo-flux-3-image-klein.hf.space",
      endpoint: "/generate",
      buildData: (prompt, width, height) => [prompt, [], "Distilled (16 steps)", 0, true, width, height, 16, 1, false],
    },
    {
      label: "FLUX.2 Klein 9B",
      host: "https://black-forest-labs-flux-2-klein-9b.hf.space",
      endpoint: "/generate",
      buildData: (prompt, width, height) => [prompt, [], "Distilled (4 steps)", 0, true, width, height, 4, 1, false],
    },
    {
      label: "FLUX.2 Dev",
      host: "https://black-forest-labs-flux-2-dev.hf.space",
      endpoint: "/infer",
      buildData: (prompt, width, height) => [prompt, [], 0, true, width, height, 24, 4, true],
    },
    {
      label: "FLUX.2 Klein 4B",
      host: "https://black-forest-labs-flux-2-klein-4b.hf.space",
      endpoint: "/infer",
      buildData: (prompt, width, height) => [prompt, [], "Distilled (4 steps)", 0, true, width, height, 4, 1, false],
    },
    {
      label: "FLUX.1 Dev",
      host: "https://black-forest-labs-flux-1-dev.hf.space",
      endpoint: "/infer",
      buildData: (prompt, width, height) => [prompt, 0, true, width, height, 3.5, 24],
    },
    {
      label: "FLUX.1 Krea Dev",
      host: "https://black-forest-labs-flux-1-krea-dev.hf.space",
      endpoint: "/infer",
      buildData: (prompt, width, height) => [prompt, 0, true, width, height, 4.5, 24],
    },
    {
      label: "FLUX.1 Schnell",
      host: "https://black-forest-labs-flux-1-schnell.hf.space",
      endpoint: "/infer",
      buildData: (prompt, width, height) => [prompt, 0, true, width, height, 4],
    },
  ];

  const HF_CHAT_SPACES = [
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
    {
      label: "Llama 2 7B",
      host: "https://huggingface-projects-llama-2-7b-chat.hf.space",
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

  async function askViaHfSpaces(systemPrompt, userPrompt, maxTokens = 220, temperature = 0.45) {
    for (const space of HF_CHAT_SPACES) {
      try {
        const { response: postRes, data: postJson } = await fetchJsonWithTimeout(
          `${space.host}/gradio_api/call${space.endpoint}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ data: space.buildData(systemPrompt, userPrompt, maxTokens, temperature) }),
          },
          10000,
        );
        if (!postRes.ok || !postJson?.event_id) continue;

        const sseCtrl = new AbortController();
        const sseTimer = setTimeout(() => sseCtrl.abort(), 20000);
        let rawSse = "";
        try {
          const sseRes = await fetch(`${space.host}/gradio_api/call${space.endpoint}/${encodeURIComponent(postJson.event_id)}`, {
            headers: { Accept: "text/event-stream" },
            signal: sseCtrl.signal,
          });
          if (!sseRes.ok) continue;
          rawSse = await sseRes.text();
        } finally {
          clearTimeout(sseTimer);
        }

        const events = parseGradioSseEvents(rawSse);
        if (events.some((ev) => ev.event === "error")) continue;
        const completeEv =
          [...events].reverse().find((ev) => ev.event === "complete") ||
          [...events].reverse().find((ev) => ev.event === "generating");
        if (!completeEv) continue;
        const cleaned = stripModelThought(space.extractText(completeEv.data));
        if (cleaned) return cleaned;
      } catch {
        // Fall through to younger chat space
      }
    }
    return "";
  }

  async function askAiHordeText(systemPrompt, userPrompt, maxLength = 220, temperature = 0.45) {
    const prompt =
      `<|im_start|>system\n${systemPrompt}<|im_end|>\n` +
      `<|im_start|>user\n${userPrompt}<|im_end|>\n<|im_start|>assistant\n`;
    const modelBatches = [
      ["koboldcpp/gemma-4-31B-it-heretic", "Qwen/Qwen3.8-Flash-Next", "Qwen/Qwen4-35B-A3B", "aphrodite/TheDrummer/Skyfall-31B-v4.2"],
      null,
    ];

    for (const models of modelBatches) {
      const { response: submitRes, data: queued } = await fetchJsonWithTimeout(
        "https://stablehorde.net/api/v2/generate/text/async",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            apikey: "0000000000",
            "Client-Agent": "BelarusTravelGuide:1.0:web",
          },
          body: JSON.stringify({
            prompt,
            ...(models ? { models } : {}),
            params: { max_context_length: 2048, max_length: maxLength, temperature },
          }),
        },
        12000,
      );
      if (!submitRes.ok || !queued?.id) continue;
      for (let attempt = 0; attempt < 15; attempt += 1) {
        await new Promise((r) => setTimeout(r, 1500));
        const { response: statusRes, data: statusData } = await fetchJsonWithTimeout(
          `https://stablehorde.net/api/v2/generate/text/status/${encodeURIComponent(queued.id)}`,
          { headers: { Accept: "application/json", "Client-Agent": "BelarusTravelGuide:1.0:web" } },
          8000,
        );
        if (!statusRes.ok) continue;
        if (statusData?.faulted) break;
        const reply = statusData?.generations?.[0]?.text;
        if (statusData?.done && typeof reply === "string") {
          const cleaned = stripModelThought(reply);
          if (cleaned) return cleaned;
          break;
        }
      }
    }
    throw new Error("AI Horde text unavailable");
  }

  async function searchWikipediaSummary(query) {
    try {
      const searchUrl = new URL("https://ru.wikipedia.org/w/api.php");
      searchUrl.search = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: query.slice(0, 140),
        gsrlimit: "4",
        prop: "pageimages|extracts",
        piprop: "thumbnail",
        pithumbsize: "768",
        exintro: "1",
        explaintext: "1",
        exsentences: "3",
        format: "json",
        origin: "*",
      }).toString();

      const { response, data } = await fetchJsonWithTimeout(
        searchUrl.toString(),
        { headers: { Accept: "application/json" } },
        5000,
      );
      if (!response.ok || !data?.query?.pages) return null;

      const pages = Object.values(data.query.pages).sort(
        (a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99),
      );
      const best = pages[0];
      const withImg = pages.find((p) => {
        const src = p?.thumbnail?.source || "";
        return /^https:\/\//i.test(src) && !/\.(?:svg|ogg|ogv|webm)(?:\?|$)/i.test(src);
      });
      return {
        title: best?.title || "",
        summary: (best?.extract || "").trim(),
        photoUrl: withImg?.thumbnail?.source || "",
      };
    } catch {
      return null;
    }
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Не удалось прочитать изображение."));
      reader.readAsDataURL(blob);
    });
  }

  async function normalizeBlobToImageDataUrl(blob) {
    const rawDataUrl = await blobToDataUrl(blob);
    if (!blob.type.includes("webp") && rawDataUrl.startsWith("data:image/jpeg")) {
      return { imageUrl: rawDataUrl, mimeType: "image/jpeg" };
    }
    if (blob.type.includes("png") || blob.type.includes("jpeg")) {
      return { imageUrl: rawDataUrl, mimeType: blob.type };
    }
    try {
      const img = new Image();
      img.decoding = "async";
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = rawDataUrl;
      });
      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || 768;
      canvas.height = img.naturalHeight || 576;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.drawImage(img, 0, 0);
        return { imageUrl: canvas.toDataURL("image/jpeg", 0.92), mimeType: "image/jpeg" };
      }
    } catch {
      // Keep original data URL (browsers render WebP natively)
    }
    return { imageUrl: rawDataUrl, mimeType: blob.type || "image/webp" };
  }

  async function buildEnglishImagePrompt(cleanRequest, wikiInfo) {
    const hasCyrillic = /[\u0400-\u04FF]/.test(cleanRequest);
    if (!hasCyrillic && cleanRequest.split(/\s+/).length >= 6) {
      return `${cleanRequest}, rich natural lighting, crisp fine details, no text, no watermark`;
    }

    const factLine = wikiInfo?.summary ? `\nFacts for accuracy: ${wikiInfo.summary.slice(0, 320)}` : "";
    const transSys =
      "Translate the Russian image request into one concise English image-generation prompt (25-45 words). Preserve the exact subject, landmarks, vehicles, animals, clothing, season, and style faithfully. Add crisp lighting and photography or illustration quality terms, no text, no watermark. Return ONLY the English prompt.";
    const transUsr = `${cleanRequest}${factLine}`;

    try {
      const viaHf = await askViaHfSpaces(transSys, transUsr, 120, 0.2);
      const cleaned = viaHf.replace(/^["'«]+|["'»]+$/g, "").trim();
      if (/[a-zA-Z]{6,}/.test(cleaned) && !/[\u0400-\u04FF]{4,}/.test(cleaned)) {
        return cleaned;
      }
    } catch {
      // Fall through to deterministic dictionary / AI Horde
    }

    const lower = cleanRequest.toLocaleLowerCase("ru-RU");
    const hints = [];
    if (/мирск|в мире|зам(ок|ке|ка)\s+мир/i.test(lower)) {
      hints.push("Mir Castle Complex in Belarus, 16th-century Belarusian Gothic red brick fortress with five towers and lake reflection");
    } else if (/несвиж/i.test(lower)) {
      hints.push("Nesvizh Palace in Belarus, historic cream baroque palace with clock tower, bridge over moat and gardens");
    } else if (/лидск|лиде/i.test(lower)) {
      hints.push("Lida Castle in Belarus, 14th-century medieval boulder and red brick fortress courtyard");
    } else if (/новогруд/i.test(lower)) {
      hints.push("Novogrudok Castle ruins on Castle Hill in Belarus, medieval red-brick Kostelnaya and Shchitovka towers");
    } else if (/колож/i.test(lower)) {
      hints.push("Kalozha Boris and Gleb Church in Grodno Belarus, 12th-century brick church inlaid with boulders and glazed ceramic crosses");
    } else if (/гродн|старый замок|новый замок/i.test(lower)) {
      hints.push("Old Castle of Grodno perched high above the Neman River in Belarus, historic stone walls and slate roof");
    } else if (/торгов/i.test(lower)) {
      hints.push("Historic Torgovaya pedestrian cobblestone street in Grodno Belarus with 19th-century merchant townhouses");
    } else if (/гервят/i.test(lower)) {
      hints.push("Holy Trinity neo-Gothic red-brick church in Gervyaty Belarus with towering 61-meter spire and manicured garden");
    } else if (/коссов/i.test(lower)) {
      hints.push("Kossovo Puslovsky Palace in Belarus, fairytale white neo-Gothic castle with crenellated octagonal towers");
    } else if (/ружан/i.test(lower)) {
      hints.push("Ruzhany Sapieha Palace in Belarus, grand neoclassical colonnade and monumental brick gatehouse");
    } else if (/каменец|белая вежа/i.test(lower)) {
      hints.push("Kamenets Tower Belaya Vezha in Belarus, 30-meter 13th-century round red-brick defensive keep");
    } else if (/брестск.*крепост/i.test(lower)) {
      hints.push("Brest Hero-Fortress Memorial in Belarus, red-brick Kholm Gatehouse and monumental Courage sculpture");
    } else if (/софийск|полоцк/i.test(lower)) {
      hints.push("Saint Sophia Cathedral in Polotsk Belarus, luminous white Vilna Baroque twin-tower facade above the Western Dvina river");
    } else if (/евфросин/i.test(lower)) {
      hints.push("Saint Euphrosyne Saviour-Transfiguration Church in Polotsk Belarus, ancient 12th-century white-walled frescoed temple");
    } else if (/витебск.*вокзал|вокзал.*витебск/i.test(lower)) {
      hints.push("Vitebsk Railway Station in Belarus, grand post-war neoclassical cream and white portico building");
    } else if (/ратуш|минск/i.test(lower)) {
      hints.push("Minsk City Hall in the Upper Town of Belarus, classic white columns with clock tower");
    } else if (/троицк/i.test(lower)) {
      hints.push("Trinity Suburb Troitskoye Predmestye in Minsk Belarus, pastel riverside houses with red-tiled roofs along the Svisloch river");
    } else if (/гомел|паскевич/i.test(lower)) {
      hints.push("Rumyantsev-Paskevich Palace in Gomel Belarus, yellow neoclassical rotunda palace above the Sozh river park");
    } else if (/красн.*берег/i.test(lower)) {
      hints.push("Kozell-Poklevsky Manor in Krasny Bereg Belarus, ornate eclectic red-brick estate with turrets and gargoyles");
    } else if (/жилич/i.test(lower)) {
      hints.push("Zhilichi Bulgakov Palace in Belarus, cream neoclassical U-shaped palace with grand Corinthian columns");
    } else if (/эйфелев/i.test(lower)) {
      hints.push("Eiffel Tower wrought-iron lattice monument in Paris");
    }

    if (/зубр/.test(lower)) hints.push("European wisent bison (Bison bonasus) in Belovezhskaya Pushcha oak forest");
    if (/аист|бусел/.test(lower)) hints.push("white stork flying over Belarusian meadows");
    if (/т-?34|танк/.test(lower)) hints.push("Soviet T-34 World War II medium tank");
    if (/солдат|военн/.test(lower)) hints.push("World War II Red Army soldier");
    if (/зимо|снег|мороз/.test(lower)) hints.push("fresh snow, crisp winter daylight atmosphere");
    if (/ноч|зв[её]зд/.test(lower)) hints.push("starry twilight night sky, warm glowing windows");
    if (/закат|вечер/.test(lower)) hints.push("golden hour sunset lighting");
    if (/весен|весн/.test(lower)) hints.push("spring blossom and fresh greenery");
    if (/осен/.test(lower)) hints.push("golden autumn leaves");
    if (/акварел/.test(lower)) hints.push("fine-art watercolor and ink illustration");
    if (hints.length) return `${hints.join(", ")}, detailed realistic composition, no text, no watermark`;

    try {
      const viaHorde = await askAiHordeText(transSys, transUsr, 100, 0.2);
      const cleaned = viaHorde.replace(/^["'«]+|["'»]+$/g, "").trim();
      if (/[a-zA-Z]{6,}/.test(cleaned) && !/[\u0400-\u04FF]{4,}/.test(cleaned)) {
        return cleaned;
      }
    } catch {
      // Fall through to raw request
    }

    return cleanRequest;
  }

  async function generateViaHfSpaces(englishPrompt) {
    const cleanPrompt = englishPrompt.slice(0, 900);
    for (const space of HF_FLUX_SPACES) {
      try {
        const { response: postRes, data: postJson } = await fetchJsonWithTimeout(
          `${space.host}/gradio_api/call${space.endpoint}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ data: space.buildData(cleanPrompt, 1024, 768) }),
          },
          12000,
        );
        if (!postRes.ok || !postJson?.event_id) continue;

        const sseCtrl = new AbortController();
        const sseTimer = setTimeout(() => sseCtrl.abort(), 35000);
        let rawSse = "";
        try {
          const sseRes = await fetch(`${space.host}/gradio_api/call${space.endpoint}/${encodeURIComponent(postJson.event_id)}`, {
            headers: { Accept: "text/event-stream" },
            signal: sseCtrl.signal,
          });
          if (!sseRes.ok) continue;
          rawSse = await sseRes.text();
        } finally {
          clearTimeout(sseTimer);
        }

        const events = parseGradioSseEvents(rawSse);
        if (events.some((ev) => ev.event === "error")) continue;
        const completeEv = [...events].reverse().find((ev) => ev.event === "complete");
        const payload = completeEv?.data;
        const first = Array.isArray(payload) ? payload[0] : payload;
        const imgObj = first && typeof first === "object" ? (Array.isArray(first) ? first[0] : first) : null;
        const rawUrl =
          imgObj?.url ||
          (imgObj?.path ? `${space.host}/gradio_api/file=${String(imgObj.path).replace(/^\/+/, "")}` : "");
        if (!rawUrl) continue;

        const fileCtrl = new AbortController();
        const fileTimer = setTimeout(() => fileCtrl.abort(), 20000);
        try {
          const imgRes = await fetch(rawUrl, { headers: { Accept: "image/*" }, signal: fileCtrl.signal });
          if (imgRes.ok) {
            const blob = await imgRes.blob();
            if (blob.size > 512) {
              const normalized = await normalizeBlobToImageDataUrl(blob);
              return { ...normalized, modelUsed: space.label };
            }
          }
        } finally {
          clearTimeout(fileTimer);
        }
      } catch {
        // Downgrade automatically to younger FLUX Space on quota or timeout
      }
    }
    return null;
  }

  async function generateViaAiHorde(englishPrompt) {
    const cleanPrompt = englishPrompt.slice(0, 800);
    const attempts = [
      { width: 640, height: 448, steps: 14, cfg_scale: 7 },
      { width: 512, height: 384, steps: 12, cfg_scale: 7 },
    ];

    for (const params of attempts) {
      const { response: submitRes, data: queued } = await fetchJsonWithTimeout(
        "https://stablehorde.net/api/v2/generate/async",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            apikey: "0000000000",
            "Client-Agent": "BelarusTravelGuide:1.0:web",
          },
          body: JSON.stringify({
            prompt: cleanPrompt,
            params: { ...params, n: 1 },
            nsfw: false,
            censor_nsfw: true,
            trusted_workers: false,
            r2: true,
          }),
        },
        15000,
      );
      if (!submitRes.ok || !queued?.id) continue;

      for (let attempt = 0; attempt < 28; attempt += 1) {
        await new Promise((r) => setTimeout(r, 2000));
        const { response: statusRes, data: statusData } = await fetchJsonWithTimeout(
          `https://stablehorde.net/api/v2/generate/status/${encodeURIComponent(queued.id)}`,
          {
            headers: { Accept: "application/json", "Client-Agent": "BelarusTravelGuide:1.0:web" },
          },
          10000,
        );
        if (!statusRes.ok) continue;
        if (statusData?.faulted) break;
        const gen = statusData?.generations?.[0];
        if (statusData?.done && gen?.img) {
          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 15000);
          try {
            const imgRes = await fetch(gen.img, { signal: controller.signal });
            if (imgRes.ok) {
              const blob = await imgRes.blob();
              if (blob.size > 512) {
                const normalized = await normalizeBlobToImageDataUrl(blob);
                return { ...normalized, modelUsed: gen.model || "AI Horde" };
              }
            }
          } finally {
            clearTimeout(timer);
          }
          break;
        }
      }
    }
    return null;
  }

  window.askAliceWithGemini = async function (text) {
    const prompt = typeof text === "string" ? text.trim() : "";
    if (!prompt) throw new Error("Напиши вопрос Алисе.");

    // 1. Try local Express server proxy (NVIDIA NIM -> HF Router -> HF Chat Spaces -> AI Horde) or Worker
    const workerResult = await tryWorkerOrProxy({ mode: "chat", prompt: prompt.slice(0, 1200) }, 32000);
    if (typeof workerResult?.text === "string" && workerResult.text.trim()) {
      return stripModelThought(workerResult.text);
    }

    const systemPrompt =
      "Ты Алиса — дружелюбный юный гид по архитектуре, истории и природе Беларуси (Беловежская пуща — главный дом зубра в Беларуси). Отвечай на русском языке тепло, грамотно и кратко (2–4 предложения). Опирайся на факты и не выдумывай даты или географию.";

    // 2. Direct browser Hugging Face Chat Spaces (Gemma 4 31B -> Llama 2 13B -> Llama 2 7B)
    try {
      const hfReply = await askViaHfSpaces(systemPrompt, prompt.slice(0, 1200), 220, 0.45);
      if (hfReply) return hfReply;
    } catch {
      // Fall through to AI Horde
    }

    // 3. Direct browser AI Horde text LLM fallback
    try {
      const hordeReply = await askAiHordeText(systemPrompt, prompt.slice(0, 1200));
      if (hordeReply) return hordeReply;
    } catch {
      // Fall through to Wikipedia summary fallback
    }

    // 4. Wikipedia online encyclopedia fallback
    const wiki = await searchWikipediaSummary(prompt);
    if (wiki?.summary) {
      return `${wiki.title ? `${wiki.title}. ` : ""}${wiki.summary}`;
    }

    throw new Error("Сервис Алисы временно перегружен. Попробуй повторить вопрос через минуту.");
  };

  window.generateAliceImage = async function (request) {
    const prompt = typeof request === "string" ? request.trim() : "";
    if (!prompt) throw new Error("Опиши, какое изображение нужно создать.");
    const cleanRequest =
      prompt
        .replace(
          /^(?:алиса[,\s]+)?(?:сгенерируй|генерируй|создай|нарисуй|изобрази|сделай|покажи)\s+(?:мне\s+)?(?:фото|картину|картинку|изображение|иллюстрацию|рисунок|открытку)?\s*/i,
          "",
        )
        .trim() || prompt;

    const wikiInfo = await searchWikipediaSummary(cleanRequest);
    const englishPrompt = await buildEnglishImagePrompt(cleanRequest, wikiInfo);

    // 1. Try local Express proxy (runs HF FLUX 3->2->1 Spaces + HF Router + AI Horde) or Worker
    const workerResult = await tryWorkerOrProxy(
      {
        mode: "image",
        prompt: englishPrompt.slice(0, 1100),
        rawPrompt: true,
        ...(wikiInfo?.photoUrl ? { referenceImageUrl: wikiInfo.photoUrl } : {}),
      },
      95000,
    );
    if (typeof workerResult?.imageUrl === "string" && workerResult.imageUrl.startsWith("data:image/")) {
      return {
        imageUrl: workerResult.imageUrl,
        mimeType: "image/jpeg",
        modelUsed: workerResult.modelUsed || "",
      };
    }

    // 2. Direct browser Hugging Face FLUX 3 -> FLUX 2 -> FLUX 1 Cascade (auto-downgrades on daily quota limits)
    try {
      const hfImg = await generateViaHfSpaces(englishPrompt);
      if (hfImg?.imageUrl) return hfImg;
    } catch {
      // Fall through to AI Horde
    }

    // 3. Free zero-key AI Horde community GPU fallback (640x448 stays within free 0-kudos limit)
    try {
      const hordeImg = await generateViaAiHorde(englishPrompt);
      if (hordeImg?.imageUrl) return hordeImg;
    } catch {
      // Fall through to friendly error
    }

    throw new Error("Не удалось создать изображение прямо сейчас. Попробуй повторить запрос через 30 секунд.");
  };
})();
