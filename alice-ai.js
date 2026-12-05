(() => {
  const DEFAULT_WORKER_URL = "https://belarus-guide-image.alexandrpolish666.workers.dev";
  const CHAT_TIMEOUT_MS = 28000;
  const IMAGE_TIMEOUT_MS = 45000;
  const HORDE_FAST_MODELS = ["Deliberate", "Realistic Vision", "ICBINP", "DreamShaper", "stable_diffusion"];

  function workerUrl() {
    const raw = typeof window.ALICE_IMAGE_WORKER_URL === "string" ? window.ALICE_IMAGE_WORKER_URL.trim() : "";
    return /^https:\/\//i.test(raw) ? raw : DEFAULT_WORKER_URL;
  }

  async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 25000) {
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

  async function callCloudflareWorker(payload, timeoutMs) {
    const { response, data } = await fetchJsonWithTimeout(
      workerUrl(),
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(payload),
      },
      timeoutMs,
    );
    if (!response.ok) {
      const err = new Error(data?.error || `Cloudflare Worker ответил ошибкой (HTTP ${response.status}).`);
      err.status = response.status;
      throw err;
    }
    if (!data) {
      const err = new Error("Сервис Алисы вернул пустой ответ.");
      err.status = 502;
      throw err;
    }
    return data;
  }

  const PLACE_PROMPT_HINTS = [
    { re: /мирск|в мире|зам(?:ок|ке|ка)\s+мир/i, en: "Mir Castle Complex in Belarus, 16th-century Belarusian Gothic red brick fortress with five towers reflecting in the lake" },
    { re: /несвиж/i, en: "Nesvizh Palace in Belarus, grand cream Baroque palace with clock tower, arched bridge over the moat and green park" },
    { re: /лидск|в лид[еу]/i, en: "Lida Castle in Belarus, 14th-century medieval stone boulder and red-brick trapezoidal fortress courtyard" },
    { re: /новогруд/i, en: "Novogrudok Castle ruins on high Castle Hill in Belarus, red-brick medieval Kostelnaya and Shchitovka towers" },
    { re: /колож|борисоглеб/i, en: "Kalozha Boris and Gleb Church in Grodno Belarus, 12th-century ancient brick church inlaid with polished boulders and ceramic crosses" },
    { re: /старый\s+замок.*гродн|гродн.*старый\s+замок/i, en: "Old Castle of Grodno perched high above the Neman River in Belarus, historic stone walls and slate roof" },
    { re: /новый\s+замок.*гродн|гродн.*новый\s+замок/i, en: "New Castle of Grodno in Belarus, royal neoclassical stone palace above the Neman River" },
    { re: /советск.*гродн|торгов.*гродн|косой\s+переулок/i, en: "Historic Sovetskaya cobblestone pedestrian street in Grodno Belarus with 19th-century merchant townhouses" },
    { re: /гервят/i, en: "Holy Trinity neo-Gothic red-brick church in Gervyaty Belarus with towering 61-meter spire and landscaped gardens" },
    { re: /коссов|пусловск/i, en: "Kossovo Puslovsky Palace in Belarus, fairytale white neo-Gothic castle with crenellated octagonal towers" },
    { re: /ружан|сапег/i, en: "Ruzhany Sapieha Palace in Belarus, grand neoclassical colonnade and monumental historic brick gatehouse" },
    { re: /каменец|белая\s+вежа/i, en: "Kamenets Tower Belaya Vezha in Belarus, 30-meter 13th-century round red-brick defensive keep" },
    { re: /брестск.*крепост|холмск.*ворот/i, en: "Brest Hero-Fortress Memorial in Belarus, historic red-brick Kholm Gatehouse and monumental stone Courage sculpture" },
    { re: /софийск.*полоцк|полоцк.*софийск/i, en: "Saint Sophia Cathedral in Polotsk Belarus, white Vilna Baroque twin-tower facade above the Western Dvina River" },
    { re: /евфросин|спасо-евфросин/i, en: "Saviour-Transfiguration Church at Saint Euphrosyne Monastery in Polotsk Belarus, 12th-century white-walled temple" },
    { re: /витебск.*вокзал|вокзал.*витебск/i, en: "Vitebsk Railway Station in Belarus, grand post-war neoclassical cream and white portico facade" },
    { re: /минск.*ратуш|ратуш.*минск/i, en: "Minsk City Hall in the Upper Town of Belarus, classic white columns with clock tower" },
    { re: /троицк.*предмест/i, en: "Trinity Suburb Troitskoye Predmestye in Minsk Belarus, pastel riverside houses with red-tiled roofs along the Svisloch river" },
    { re: /гомел|румянцев|паскевич/i, en: "Rumyantsev-Paskevich Palace in Gomel Belarus, yellow neoclassical rotunda palace above the Sozh river park" },
    { re: /красн.*берег|поклевск/i, en: "Kozell-Poklevsky Manor in Krasny Bereg Belarus, ornate eclectic red-brick estate with turrets" },
    { re: /жилич|булгак/i, en: "Zhilichi Bulgakov Palace in Belarus, cream neoclassical U-shaped palace with Corinthian colonnade" },
    { re: /зубр/i, en: "European wisent bison (Bison bonasus) in Belovezhskaya Pushcha old-growth oak forest in Belarus" },
    { re: /аист|бусел/i, en: "white stork flying over misty Belarusian meadows and wooden rooftops" },
  ];

  const STYLE_HINTS = [
    { re: /зимо|снег|мороз|сугроб|ине/i, en: "covered in fresh white snow, crisp winter daylight atmosphere" },
    { re: /ноч|зв[её]зд|лун/i, en: "starry night sky, warm glowing windows, moonlight reflection" },
    { re: /закат|вечер/i, en: "golden hour sunset warm sunlight, dramatic sky" },
    { re: /рассвет|утр|туман/i, en: "soft morning mist and early sunrise light" },
    { re: /осен|листв/i, en: "golden autumn foliage, warm seasonal colors" },
    { re: /весен|весн|цвет/i, en: "spring blossoms and fresh green leaves" },
    { re: /акварел/i, en: "fine-art watercolor and ink architectural illustration" },
    { re: /картин|масл|живопис/i, en: "classic oil painting style, rich brushstrokes" },
    { re: /открытк/i, en: "vintage travel postcard illustration, clean composition" },
  ];

  function buildFastEnglishPrompt(cleanRequest) {
    const hasCyrillic = /[\u0400-\u04FF]/.test(cleanRequest);
    if (!hasCyrillic) {
      return {
        prompt: `${cleanRequest}, crisp natural light, detailed realistic composition, no text, no watermark`,
        isEnglish: true,
      };
    }
    const lower = cleanRequest.toLocaleLowerCase("ru-RU");
    const matched = PLACE_PROMPT_HINTS.filter((item) => item.re.test(lower)).map((item) => item.en);
    if (!matched.length) return { prompt: cleanRequest, isEnglish: false };
    const styles = STYLE_HINTS.filter((s) => s.re.test(lower)).map((s) => s.en);
    if (!styles.length) styles.push("realistic travel photography, natural daylight, sharp architectural details");
    return {
      prompt: `${matched.join(", ")}, ${styles.join(", ")}, no text, no watermark`,
      isEnglish: true,
    };
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Не удалось прочитать изображение."));
      reader.readAsDataURL(blob);
    });
  }

  async function searchWikipediaFallback(query) {
    const url = new URL("https://ru.wikipedia.org/w/api.php");
    url.search = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: query.slice(0, 140),
      gsrlimit: "2",
      prop: "extracts",
      exintro: "1",
      explaintext: "1",
      exsentences: "3",
      format: "json",
      origin: "*",
    }).toString();
    const { response, data } = await fetchJsonWithTimeout(url.toString(), { headers: { Accept: "application/json" } }, 4500);
    if (!response.ok || !data?.query?.pages) return "";
    const pages = Object.values(data.query.pages).sort((a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99));
    const best = pages[0];
    return best?.extract ? `${best.title ? `${best.title}. ` : ""}${best.extract.trim()}` : "";
  }

  async function generateViaAiHordeFast(englishPrompt) {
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
          prompt: englishPrompt.slice(0, 800),
          models: HORDE_FAST_MODELS,
          params: { width: 640, height: 448, steps: 14, cfg_scale: 7, n: 1 },
          nsfw: false,
          censor_nsfw: true,
          trusted_workers: false,
          r2: true,
        }),
      },
      12000,
    );
    if (!submitRes.ok || !queued?.id) return null;

    for (let attempt = 0; attempt < 11; attempt += 1) {
      await new Promise((r) => setTimeout(r, 3500));
      const { response: statusRes, data: statusData } = await fetchJsonWithTimeout(
        `https://stablehorde.net/api/v2/generate/status/${encodeURIComponent(queued.id)}`,
        { headers: { Accept: "application/json", "Client-Agent": "BelarusTravelGuide:1.0:web" } },
        8000,
      );
      if (!statusRes.ok) continue;
      if (statusData?.faulted) break;
      const gen = statusData?.generations?.[0];
      if (statusData?.done && gen?.img) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 12000);
        try {
          const imgRes = await fetch(gen.img, { signal: ctrl.signal });
          if (imgRes.ok) {
            const blob = await imgRes.blob();
            if (blob.size > 512) {
              return { imageUrl: await blobToDataUrl(blob), mimeType: blob.type || "image/webp", modelUsed: gen.model || "AI Horde" };
            }
          }
        } finally {
          clearTimeout(timer);
        }
        break;
      }
    }
    return null;
  }

  window.askAliceWithGemini = async function (text) {
    const prompt = typeof text === "string" ? text.trim() : "";
    if (!prompt) throw new Error("Напиши вопрос Алисе.");

    try {
      const result = await callCloudflareWorker({ mode: "chat", prompt: prompt.slice(0, 1200) }, CHAT_TIMEOUT_MS);
      if (typeof result.text === "string" && result.text.trim()) return result.text.trim();
      throw new Error("Алиса не вернула ответ. Попробуй ещё раз.");
    } catch (cfError) {
      if (cfError?.status === 502 || cfError?.status === 429 || cfError?.name === "AbortError") {
        const wikiText = await searchWikipediaFallback(prompt).catch(() => "");
        if (wikiText) {
          return `${wikiText}\n\n(Примечание: сервер Cloudflare сейчас перегружен, показана краткая справка.)`;
        }
      }
      throw cfError;
    }
  };

  window.generateAliceImage = async function (request) {
    const prompt = typeof request === "string" ? request.trim() : "";
    if (!prompt) throw new Error("Опиши, какое изображение нужно создать.");

    const cleanRequest =
      prompt
        .replace(
          /^(?:алиса[,\s]+)?(?:сгенерируй|генерируй|сгенерировать|создай|нарисуй|изобрази|сделай|покажи)\s+(?:мне\s+)?(?:фото|картину|картинку|изображение|иллюстрацию|рисунок|открытку)?\s*/i,
          "",
        )
        .trim() || prompt;

    const prepared = buildFastEnglishPrompt(cleanRequest);
    let cfError = null;

    // 1. Основной быстрый канал — Cloudflare Worker (FLUX.2 Klein 4B -> FLUX.1 Schnell -> Phoenix -> Klein 9B)
    try {
      const result = await callCloudflareWorker(
        {
          mode: "image",
          prompt: prepared.prompt.slice(0, 1200),
          ...(prepared.isEnglish ? { rawPrompt: true } : {}),
        },
        IMAGE_TIMEOUT_MS,
      );
      if (typeof result.imageUrl === "string" && result.imageUrl.startsWith("data:image/")) {
        return {
          imageUrl: result.imageUrl,
          mimeType: "image/jpeg",
          modelUsed: result.modelUsed || "@cf/black-forest-labs/flux-2-klein-4b",
        };
      }
    } catch (err) {
      cfError = err;
    }

    // 2. Бесплатный резерв без ключа — быстрые модели AI Horde (ограничено ~38 сек)
    try {
      const horde = await generateViaAiHordeFast(prepared.prompt);
      if (horde?.imageUrl) return horde;
    } catch {}

    throw cfError || new Error("Дневной лимит генерации временно исчерпан. Попробуй повторить запрос чуть позже.");
  };
})();
