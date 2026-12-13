(() => {
  const DEFAULT_WORKER_URL = "https://belarus-guide-image.alexandrpolish666.workers.dev";
  const CHAT_TIMEOUT_MS = 26000;
  const WORKER_IMAGE_TIMEOUT_MS = 32000;
  const HORDE_FAST_MODELS = [
    "Anything Diffusion",
    "Anima-Turbo-v1.1",
    "Dreamshaper",
    "Deliberate",
    "ICBINP - I Can't Believe It's Not Photography",
    "stable_diffusion",
  ];

  const PUTER_SDK_URL = "https://js.puter.com/v2/";
  const PUTER_IMAGE_WIDTH = 768;
  const PUTER_IMAGE_HEIGHT = 576;
  const PUTER_MODELS = [
    { id: "qwen/qwen-image", label: "Qwen-Image" },
    { id: "luma/photon-flash", label: "Luma Photon Flash" },
    { id: "black-forest-labs/flux-schnell", label: "FLUX.1 Schnell" },
    { id: "minimax/image-01", label: "MiniMax Image-01" },
    { id: "black-forest-labs/flux-2-klein-4b", label: "FLUX.2 Klein 4B" },
    { id: "prunaai/z-image-turbo", label: "Z-Image-Turbo" },
    { id: "prunaai/p-image", label: "Pruna P-Image" },
  ];
  let exhaustedPuterToken = "";
  let puterQuotaExhaustedUntil = 0;

  const BROWSER_HF_SPACES = [
    {
      label: "SanaSprint 0.6B (2 шага)",
      host: "https://efficient-large-model-sanasprint.hf.space",
      endpoint: "/infer",
      lightweight: true,
      buildData: (prompt) => [prompt, "0.6B", 0, true, 768, 576, 4.5, 2],
    },
    {
      label: "FLUX.2 Klein 4B",
      host: "https://black-forest-labs-flux-2-klein-4b.hf.space",
      endpoint: "/infer",
      lightweight: true,
      buildData: (prompt) => [prompt, [], "Distilled (4 steps)", 0, true, 768, 576, 4, 1, false],
    },
    {
      label: "FLUX.1 Schnell",
      host: "https://black-forest-labs-flux-1-schnell.hf.space",
      endpoint: "/infer",
      lightweight: true,
      buildData: (prompt) => [prompt, 0, true, 768, 576, 4],
    },
    {
      label: "SDXL Flash",
      host: "https://kingnish-sdxl-flash.hf.space",
      endpoint: "/run",
      lightweight: true,
      buildData: (prompt) => [prompt, "", false, 0, 768, 576, 3.0, 8, true],
    },
    {
      label: "SD 3.5 Large Turbo",
      host: "https://stabilityai-stable-diffusion-3-5-large-turbo.hf.space",
      endpoint: "/infer",
      lightweight: true,
      buildData: (prompt) => [prompt, "", 0, true, 768, 576, 0, 4],
    },
    {
      label: "FLUX.1 Merged",
      host: "https://multimodalart-flux-1-merged.hf.space",
      endpoint: "/infer",
      lightweight: true,
      buildData: (prompt) => [prompt, 0, true, 768, 576, 3.5, 8],
    },
    {
      label: "Tongyi Z-Image-Turbo",
      host: "https://tongyi-mai-z-image-turbo.hf.space",
      endpoint: "/generate",
      lightweight: true,
      buildData: (prompt) => [prompt, "1152x864 ( 4:3 )", Math.floor(Math.random() * 2147483647), 8, 3, true, []],
    },
    {
      label: "Z-Image-Turbo",
      host: "https://mrfakename-z-image-turbo.hf.space",
      endpoint: "/generate_image",
      lightweight: true,
      buildData: (prompt) => [prompt, 576, 768, 8, Math.floor(Math.random() * 2147483647), true],
    },
    {
      label: "Z-Image-Turbo Mirror",
      host: "https://anycoderapps-z-image-turbo.hf.space",
      endpoint: "/generate_image",
      lightweight: true,
      buildData: (prompt) => [prompt],
    },
    {
      label: "Qwen-Image",
      host: "https://qwen-qwen-image.hf.space",
      endpoint: "/infer",
      lightweight: false,
      buildData: (prompt) => [prompt, 0, true, "4:3", 4, 28, true],
    },
    {
      label: "HiDream-I1 Dev",
      host: "https://hidream-ai-hidream-i1-dev.hf.space",
      endpoint: "/generate_with_status",
      lightweight: false,
      buildData: (prompt) => [prompt, "4:3", Math.floor(Math.random() * 2147483647)],
    },
    {
      label: "HiDream-O1 Image",
      host: "https://hidream-ai-hidream-o1-image.hf.space",
      endpoint: "/_generate_wrapped",
      lightweight: false,
      buildData: (prompt) => [prompt, "4:3", "", false, -1, 5],
    },
    {
      label: "FLUX.3 Image Klein",
      host: "https://black-forest-labs-flux-3-image-klein.hf.space",
      endpoint: "/generate",
      lightweight: false,
      buildData: (prompt) => [prompt, [], "Distilled (16 steps)", 0, true, 1024, 768, 12, 1, false],
    },
    {
      label: "FLUX.1 Krea Dev",
      host: "https://mcp-tools-flux-1-krea-dev.hf.space",
      endpoint: "/infer",
      lightweight: false,
      buildData: (prompt) => [prompt, 0, true, 1024, 768, 4.5, 20],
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

  const USER_WORKER_STORAGE_KEY = "alice_user_cf_worker_url";
  const CF_GATE_DISMISSED_KEY = "alice_cf_gate_dismissed_v1";
  const LIGHTWEIGHT_MODE_STORAGE_KEY = "alice_lightweight_open_mode_v1";
  const DEPLOY_TO_CF_URL =
    "https://deploy.workers.cloudflare.com/?url=https%3A%2F%2Fgithub.com%2Falexandrpolish666-netizen%2Fbelarus-travel-site%2Ftree%2Fmain%2Fcloudflare-worker";
  const CF_SIGNUP_GOOGLE_URL = "https://dash.cloudflare.com/sign-up/workers-and-pages";

  function normalizeUserWorkerUrl(raw) {
    const clean = typeof raw === "string" ? raw.trim() : "";
    if (!clean) return "";
    let parsed;
    try {
      parsed = new URL(clean);
    } catch {
      return "";
    }
    if (parsed.protocol !== "https:" || !parsed.hostname || parsed.username || parsed.password) {
      return "";
    }
    return parsed.origin;
  }

  const DRAW_ENGINE_MODE_KEY = "alice_draw_engine_mode_v1";
  const PUTER_COOLDOWN_KEY = "alice_puter_cooldown_until_v1";
  const CF_COOLDOWNS_KEY = "alice_cf_cooldowns_v1";
  const USER_CF_WORKERS_LIST_KEY = "alice_user_cf_workers_list_v1";

  function nextUtcMidnightMs(fromMs = Date.now()) {
    const d = new Date(fromMs);
    return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 0, 0);
  }

  function getDrawEngineMode() {
    try {
      const raw = window.localStorage?.getItem?.(DRAW_ENGINE_MODE_KEY) || "puter";
      if (raw === "cf" || raw === "weak_free" || raw === "puter") return raw;
    } catch {}
    return "puter";
  }

  function setDrawEngineMode(mode) {
    const next = mode === "cf" || mode === "weak_free" ? mode : "puter";
    try {
      window.localStorage?.setItem?.(DRAW_ENGINE_MODE_KEY, next);
      window.dispatchEvent?.(new CustomEvent("alice-draw-engine-changed", { detail: { mode: next } }));
    } catch {}
    return next;
  }

  function getPuterCooldownUntil() {
    try {
      return Number(window.localStorage?.getItem?.(PUTER_COOLDOWN_KEY) || 0) || 0;
    } catch {
      return 0;
    }
  }

  function setPuterCooldownUntil(ts) {
    try {
      if (ts > 0) window.localStorage?.setItem?.(PUTER_COOLDOWN_KEY, String(ts));
      else window.localStorage?.removeItem?.(PUTER_COOLDOWN_KEY);
    } catch {}
  }

  function getCfCooldownMap() {
    try {
      const parsed = JSON.parse(window.localStorage?.getItem?.(CF_COOLDOWNS_KEY) || "{}");
      return parsed && typeof parsed === "object" ? parsed : {};
    } catch {
      return {};
    }
  }

  function setCfWorkerCooldown(url, untilMs) {
    if (!url) return;
    try {
      const map = getCfCooldownMap();
      if (untilMs > 0) map[url] = untilMs;
      else delete map[url];
      window.localStorage?.setItem?.(CF_COOLDOWNS_KEY, JSON.stringify(map));
    } catch {}
  }

  function showEngineRecoveryNotice(message) {
    if (!message || typeof document === "undefined" || !document.body) return;
    try {
      window.dispatchEvent?.(new CustomEvent("alice-engine-recovered", { detail: { message } }));
      ensurePuterGateStyles();
      document.getElementById("alice-engine-notice")?.remove();
      const box = document.createElement("div");
      box.id = "alice-engine-notice";
      box.setAttribute("role", "status");
      box.style.cssText =
        "position:fixed;bottom:18px;right:18px;z-index:10050;max-width:340px;padding:12px 16px;border-radius:14px;border:1.5px solid #c27117;background:linear-gradient(180deg,#f9e8c5,#ecc585);color:#402311;font:600 13px/1.4 system-ui,-apple-system,sans-serif;box-shadow:0 12px 32px rgba(32,16,6,.28);";
      box.textContent = message;
      document.body.appendChild(box);
      setTimeout(() => box.remove(), 5500);
    } catch {}
  }

  function checkAndRecoverBrowserEngine() {
    const now = Date.now();
    const mode = getDrawEngineMode();
    const puterUntil = getPuterCooldownUntil();
    if (puterUntil > 0 && puterUntil <= now) {
      setPuterCooldownUntil(0);
      exhaustedPuterToken = "";
      puterQuotaExhaustedUntil = 0;
      setDrawEngineMode("puter");
      setAliceLightweightMode(false);
      showEngineRecoveryNotice("✅ Лимит Puter восстановился — возвращаюсь к Puter.");
      return { recovered: "puter" };
    }
    if (mode === "weak_free") {
      const cfMap = getCfCooldownMap();
      const expiredEntry = Object.entries(cfMap).find(([, until]) => Number(until) > 0 && Number(until) <= now);
      if (expiredEntry) {
        const [recoveredUrl] = expiredEntry;
        setCfWorkerCooldown(recoveredUrl, 0);
        if (recoveredUrl && normalizeUserWorkerUrl(recoveredUrl)) {
          setUserCloudflareWorkerUrl(recoveredUrl);
        }
        setDrawEngineMode("cf");
        setAliceLightweightMode(false);
        showEngineRecoveryNotice("✅ Дневной лимит Cloudflare обновился — возвращаюсь к Cloudflare.");
        return { recovered: "cloudflare", url: recoveredUrl };
      }
    }
    return null;
  }

  function getUserCloudflareWorkerUrl() {
    try {
      if (typeof window === "undefined" || !window.localStorage) return "";
      return normalizeUserWorkerUrl(window.localStorage.getItem(USER_WORKER_STORAGE_KEY) || "");
    } catch {
      return "";
    }
  }

  function getAliceLightweightMode() {
    try {
      if (getDrawEngineMode() === "weak_free") return true;
      if (typeof window === "undefined" || !window.localStorage) return false;
      const raw = window.localStorage.getItem(LIGHTWEIGHT_MODE_STORAGE_KEY);
      if (raw === "1") return true;
      if (raw === "0") return false;
      const dismissedCf = window.localStorage.getItem(CF_GATE_DISMISSED_KEY) === "1";
      return dismissedCf && !getUserCloudflareWorkerUrl();
    } catch {
      return false;
    }
  }

  function setAliceLightweightMode(enabled) {
    const next = Boolean(enabled);
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        window.localStorage.setItem(LIGHTWEIGHT_MODE_STORAGE_KEY, next ? "1" : "0");
      }
      if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
        window.dispatchEvent(new CustomEvent("alice-lightweight-mode-changed", { detail: { enabled: next } }));
      }
    } catch {}
    return next;
  }

  function setUserCloudflareWorkerUrl(raw) {
    const normalized = normalizeUserWorkerUrl(raw);
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        if (normalized) {
          window.localStorage.setItem(USER_WORKER_STORAGE_KEY, normalized);
          window.localStorage.setItem(CF_GATE_DISMISSED_KEY, "1");
          window.localStorage.setItem(LIGHTWEIGHT_MODE_STORAGE_KEY, "0");
          try {
            const list = JSON.parse(window.localStorage.getItem(USER_CF_WORKERS_LIST_KEY) || "[]");
            const nextList = Array.isArray(list) ? list : [];
            if (!nextList.includes(normalized)) nextList.push(normalized);
            window.localStorage.setItem(USER_CF_WORKERS_LIST_KEY, JSON.stringify(nextList));
          } catch {}
        } else {
          window.localStorage.removeItem(USER_WORKER_STORAGE_KEY);
        }
      }
      if (typeof window !== "undefined" && typeof window.dispatchEvent === "function" && typeof CustomEvent === "function") {
        window.dispatchEvent(new CustomEvent("alice-cf-worker-changed", { detail: { url: normalized } }));
        if (normalized) {
          window.dispatchEvent(new CustomEvent("alice-lightweight-mode-changed", { detail: { enabled: false } }));
        }
      }
    } catch {}
    return normalized;
  }

  function defaultWorkerUrl() {
    const raw = typeof window.ALICE_IMAGE_WORKER_URL === "string" ? window.ALICE_IMAGE_WORKER_URL.trim() : "";
    return /^https:\/\//i.test(raw) ? raw.replace(/\/+$/, "") : DEFAULT_WORKER_URL;
  }

  function workerUrl() {
    return getUserCloudflareWorkerUrl() || defaultWorkerUrl();
  }

  function isGitHubPages() {
    return typeof window !== "undefined" && window.location?.hostname === "alexandrpolish666-netizen.github.io";
  }

  function commonsPhotoUrl(file, width = 768) {
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
  }

  function stripModelThought(rawText) {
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

  async function callPrimaryEndpoint(payload, timeoutMs) {
    if (payload?.skipCloudflare || getDrawEngineMode() === "weak_free") {
      throw new Error("Cloudflare временно отключён в режиме слабых бесплатных моделей.");
    }
    // When running locally / on Node server (e.g., localhost:3000/preview/), prefer local /api/alice-worker first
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
        // Fall through to Cloudflare Worker
      }
    }

    const candidates = [workerUrl(), defaultWorkerUrl()].filter(
      (u, idx, arr) => u && /^https:\/\//i.test(u) && arr.indexOf(u) === idx,
    );

    let lastError = null;
    for (const targetUrl of candidates) {
      try {
        const { response, data } = await fetchJsonWithTimeout(
          targetUrl,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
          },
          timeoutMs,
        );
        const isCfDailyQuota = Boolean(
          data?.dailyLimitReached ||
            data?.errorCode === "cf_daily_limit" ||
            /daily.*limit|daily.*neurons|neurons.*exhausted|allocation.*exceeded/i.test(String(data?.error || "")),
        );
        if ((response.status === 429 && isCfDailyQuota) || isCfDailyQuota) {
          const cfErr = new Error(data?.error || "Дневной лимит Cloudflare (10 000 Neurons) исчерпан.");
          cfErr.status = 429;
          cfErr.isCfDailyLimit = true;
          cfErr.workerUrl = targetUrl;
          throw cfErr;
        }
        if (!response.ok) {
          const err = new Error(data?.error || `Cloudflare Worker ответил ошибкой (HTTP ${response.status}).`);
          err.status = response.status;
          lastError = err;
          continue;
        }
        if (!data) {
          const err = new Error("Сервис Алисы вернул пустой ответ.");
          err.status = 502;
          lastError = err;
          continue;
        }
        return data;
      } catch (err) {
        if (err?.isCfDailyLimit) throw err;
        lastError = err;
      }
    }
    throw lastError || new Error("Cloudflare Worker временно недоступен.");
  }

  const PLACE_CATALOG = [
    {
      id: "mir",
      name: "Мирский замок",
      town: "посёлок Мир",
      re: /мирск|в мире|зам(?:ок|ке|ка)\s+мир/i,
      photoFile: "Mir-Castle.jpg",
      en: "Mir Castle Complex in Belarus, iconic 16th-century Belarusian Gothic red brick fortress with five tall corner towers decorated with white plastered arched niches, steep dark emerald roofs, calm mirror lake reflection, lush park trees",
      fact: "Мирский замок XVI века: кирпичная готика, ренессанс и барокко, пять башен, объект ЮНЕСКО.",
    },
    {
      id: "nesvizh",
      name: "Несвижский замок",
      town: "Несвиж",
      re: /несвиж/i,
      photoFile: "Nesvizh Castle 2011.JPG",
      en: "Nesvizh Palace in Belarus, grand 16th-century pale cream and ochre baroque palace ensemble with high central clock tower, dark domed roofs, stone bridge over moat, landscaped gardens",
      fact: "Несвижский дворцово-парковый комплекс XVI века, главная резиденция Радзивиллов, объект ЮНЕСКО.",
    },
    {
      id: "lida",
      name: "Лидский замок",
      town: "Лида",
      re: /лидск|в лид[еу]/i,
      photoFile: "The Lida castle.JPG",
      en: "Lida Castle in Belarus, monumental 14th-century medieval castle with massive rough boulder and red brick defensive walls, two tall corner towers with steep tiled roofs, green courtyard",
      fact: "Лидский замок XIV века (князь Гедимин): стены из бутового камня и красного кирпича, две башни.",
    },
    {
      id: "novogrudok",
      name: "Новогрудский замок",
      town: "Новогрудок",
      re: /новогруд/i,
      photoFile: "Novogrudok ruin.jpg",
      en: "Novogrudok Castle ruins atop dramatic Castle Hill in Belarus, surviving weathered red brick Shchitovka and Kostelnaya watchtowers overlooking sweeping hills and distant church spires",
      fact: "Руины Новогрудского замка на Замковой горе: башни Щитовка и Костёльная.",
    },
    {
      id: "kolozha",
      name: "Коложская церковь",
      town: "Гродно",
      re: /колож|борисоглеб/i,
      photoFile: "Kalozha.jpg",
      en: "Kalozha Boris and Gleb Church in Grodno Belarus, unique 12th-century ancient red-brick church on high Neman river bank inlaid with polished boulders and colorful glazed ceramic cross inlays",
      fact: "Коложская (Борисоглебская) церковь XII века в Гродно на берегу Немана со вставками валунов и майолики.",
    },
    {
      id: "grodno",
      name: "Старый и Новый замки",
      town: "Гродно",
      re: /(?:старый|новый)\s+замок.*гродн|гродн.*(?:старый|новый)\s+замок|замок.*гродн/i,
      photoFile: "Гродно Старый замок 01.jpg",
      en: "Old and New Castles perched on high steep green hillside above the Neman River in Grodno Belarus, stone retaining walls and historic white palace facades overlooking the river",
      fact: "Старый и Новый замки Гродно на высоком берегу Немана.",
    },
    {
      id: "torhovaya",
      name: "Улица Торговая",
      town: "Гродно",
      re: /советск.*гродн|торгов.*гродн|улиц.*гродн/i,
      photoFile: "On the pedestrian street in Grodno.jpg",
      en: "Historic Sovetskaya pedestrian cobblestone street in old Grodno Belarus, charming 19th-century two-story pastel merchant townhouses, wrought iron street lanterns, serene old town perspective",
      fact: "Пешеходная Советская улица в историческом центре Гродно с купеческими домами XIX века.",
    },
    {
      id: "gervyaty",
      name: "Троицкий костёл",
      town: "Гервяты",
      re: /гервят/i,
      photoFile: "Church of the Holy Trinity in Gierviaty.jpg",
      en: "Holy Trinity Neo-Gothic Roman Catholic Church in Gervyaty Belarus, soaring 61-meter slender red brick spire piercing the sky, pointed lancet arches, buttresses, surrounded by manicured ornamental evergreen park",
      fact: "Троицкий костёл в Гервятах: неоготика из красного кирпича, шпиль 61 метр и декоративный парк.",
    },
    {
      id: "kossovo",
      name: "Дворец Пусловских",
      town: "Коссово",
      re: /коссов|пусловск/i,
      photoFile: "Палац Пуслоўскіх - panoramio.jpg",
      en: "Kossovo Puslovsky Palace in Belarus, romantic 19th-century cream-white Neo-Gothic castle with twelve crenellated octagonal turrets and pointed arched windows overlooking wide terraced green lawns",
      fact: "Дворец Пусловских в Коссово: белоснежный неоготический дворец XIX века с двенадцатью башнями.",
    },
    {
      id: "ruzhany",
      name: "Дворец Сапег",
      town: "Ружаны",
      re: /ружан|сапег/i,
      photoFile: "Палац Сапегаў, Ружаны.jpg",
      en: "Ruzhany Palace of the Sapieha family in Belarus, monumental 18th-century white classical triumphal gatehouse flanked by curved columned arcades and majestic historic red brick palace ruins",
      fact: "Ружанский дворцовый комплекс Сапег XVIII века: парадная брама, колоннады и руины главного корпуса.",
    },
    {
      id: "kamenets",
      name: "Каменецкая башня",
      town: "Каменец",
      re: /каменец|белая\s+вежа/i,
      photoFile: "Tower of Kamyanets.jpg",
      en: "Kamenets Tower Belaya Vezha in Belarus, solitary monumental 30-meter round 13th-century red-brick defensive keep with crenellated battlements rising on a grassy hill beside a river",
      fact: "Каменецкая башня (Белая вежа) XIII века: круглая кирпичная башня-донжон высотой 30 метров.",
    },
    {
      id: "brest",
      name: "Брестская крепость",
      town: "Брест",
      re: /брестск.*крепост|холмск.*ворот|крепост.*брест/i,
      photoFile: "Brest fortress citadel.jpg",
      en: "Brest Hero-Fortress Memorial Complex in Belarus, monumental giant carved concrete sculpture Courage alongside soaring 100-meter silver bayonet obelisk, and historic red-brick Kholm Gatehouse walls by the river",
      fact: "Брестская крепость-герой: Холмские ворота из красного кирпича, монумент «Мужество» и штык-обелиск.",
    },
    {
      id: "polotsk",
      name: "Софийский собор",
      town: "Полоцк",
      re: /софийск.*полоцк|полоцк.*софийск/i,
      photoFile: "Belarus-Polatsk-Cathedral of Sophia-12.jpg",
      en: "Saint Sophia Cathedral in Polotsk Belarus, gleaming white 18th-century Baroque cathedral with two soaring symmetrical bell towers standing high above the Western Dvina River",
      fact: "Софийский собор в Полоцке на высоком берегу Западной Двины в стиле виленского барокко.",
    },
    {
      id: "euphrosyne",
      name: "Спасо-Евфросиниевский монастырь",
      town: "Полоцк",
      re: /евфросин|спасо-евфросин|монастыр.*полоцк/i,
      photoFile: "Полацак, Спаса-Еўфрасіньнеўскі манастыр.jpg",
      en: "Spaso-Preobrazhenskaya Church of St. Euphrosyne Monastery in Polotsk Belarus, serene white 12th-century ancient Rus cross-domed temple with golden cupola among green monastery trees",
      fact: "Спасо-Преображенская церковь XII века в Спасо-Евфросиниевском монастыре в Полоцке.",
    },
    {
      id: "vitebsk-station",
      name: "Вокзал в Витебске",
      town: "Витебск",
      re: /витебск.*вокзал|вокзал.*витебск/i,
      photoFile: "Budynek dworca kolejowego w Witebsku.jpg",
      en: "Vitebsk Railway Station facade in Belarus, grand neoclassical building with tall arched windows, Corinthian columns and clock pediment",
      fact: "Железнодорожный вокзал Витебска: монументальный классицизм с колоннами и башенкой с часами.",
    },
    {
      id: "minsk",
      name: "Минская ратуша",
      town: "Минск",
      re: /минск.*ратуш|ратуш.*минск/i,
      photoFile: "Belarus-Minsk-City Hall-1.jpg",
      en: "Minsk City Hall on Freedom Square in Belarus, elegant white neoclassical building with columned portico, clock tower spire, and historic cobblestone square",
      fact: "Минская городская ратуша на площади Свободы: белый классический фасад с портиком и часовой башней.",
    },
    {
      id: "troitskoye",
      name: "Троицкое предместье",
      town: "Минск",
      re: /троицк.*предмест/i,
      photoFile: "Minsk. View to Trinity Suburb in rain.jpg",
      en: "Trinity Suburb in Minsk Belarus, picturesque row of 19th-century pastel ochre, mint and cream townhouses with red tiled gable roofs reflected calmly in the Svisloch River",
      fact: "Троицкое предместье в Минске на берегу Свислочи с черепичными крышами и фасадами XIX века.",
    },
    {
      id: "gomel",
      name: "Дворец Румянцевых и Паскевичей",
      town: "Гомель",
      re: /гомел.*дворец|румянцев|паскевич/i,
      photoFile: "Гомельский дворцово-парковый ансамбль.jpg",
      en: "Rumyantsev-Paskevich Palace in Gomel Belarus, stately yellow-and-white neoclassical palace with columned portico and central dome nestled in lush riverbank park overlooking the Sozh River",
      fact: "Дворец Румянцевых и Паскевичей в Гомеле над рекой Сож, классицизм с ротондой и парком.",
    },
    {
      id: "krasnybereg",
      name: "Усадьба Козелл-Поклевских",
      town: "Красный Берег",
      re: /красн.*берег|поклевск/i,
      photoFile: "Дворец в Красном Береге.jpg",
      en: "Kozell-Poklevsky Manor in Krasny Bereg Belarus, romantic late-19th-century red-brick eclectic mansion with steep dark roofs, decorative turrets, arched windows and ancient manor park",
      fact: "Усадьба Козелл-Поклевских в Красном Береге XIX века: краснокирпичная эклектика с башенками.",
    },
    {
      id: "zhilichi",
      name: "Дворец в Жиличах",
      town: "Жиличи",
      re: /жилич|булгак/i,
      photoFile: "Palace of Zhilichi, yard.jpg",
      en: "Bulgak Palace in Zhilichi Belarus, grand 19th-century yellow-and-white classical palace courtyard with sweeping curved colonnade wings and Corinthian portico",
      fact: "Дворец Булгаков в Жиличах XIX века: классицизм с курдонёром и коринфским портиком.",
    },
  ];

  const EXTRA_SUBJECT_HINTS = [
    { re: /зубр/i, en: "shaggy brown European wisent bison (Bison bonasus) in Belovezhskaya Pushcha old-growth oak forest in Belarus, wildlife photography" },
    { re: /аист|бусел/i, en: "white stork flying over misty Belarusian meadows and traditional wooden rooftops" },
    { re: /беловежск/i, en: "ancient primeval Belovezhskaya Pushcha oak and pine forest in Belarus with soft sunbeams" },
    { re: /браслав/i, en: "scenic Braslav Lakes panorama in Belarus with glacial blue lakes, green pine islands and wooden boat" },
    { re: /т-?34|танк/i, en: "authentic Soviet T-34 World War II medium tank with sloped green armor plates, turret, gun barrel and detailed metal tracks" },
  ];

  const STYLE_HINTS = [
    { re: /зимо|снег|мороз|сугроб|ине/i, en: "covered in fresh snow, crisp winter atmospheric light" },
    { re: /ноч|зв[её]зд|лун/i, en: "deep starry night sky, warm glowing windows, soft moonlight reflection" },
    { re: /закат|вечер/i, en: "warm golden hour sunset light, long soft shadows, luminous sky" },
    { re: /рассвет|утр|туман/i, en: "soft morning mist at golden dawn, serene tranquil light" },
    { re: /осен|листв/i, en: "rich golden and amber autumn foliage, crisp seasonal atmosphere" },
    { re: /весен|весн|цвет/i, en: "spring blossoms and fresh vivid greenery" },
    { re: /акварел/i, en: "fine-art watercolor and delicate ink architectural illustration" },
    { re: /картин|масл|живопис/i, en: "classic oil painting style, textured painterly brushstrokes" },
    { re: /открытк/i, en: "editorial vintage travel postcard illustration, crisp full-bleed composition" },
  ];

  function resolvePlaceCatalogMatch(cleanRequest) {
    const lower = cleanRequest.toLocaleLowerCase("ru-RU");
    return PLACE_CATALOG.find((item) => item.re.test(lower)) || null;
  }

  async function lookupWikipediaReference(query) {
    try {
      const searchUrl = new URL("https://ru.wikipedia.org/w/api.php");
      searchUrl.search = new URLSearchParams({
        action: "query",
        generator: "search",
        gsrsearch: query.slice(0, 120),
        gsrlimit: "2",
        prop: "pageimages|extracts",
        pithumbsize: "768",
        exintro: "1",
        explaintext: "1",
        exsentences: "2",
        format: "json",
        origin: "*",
      }).toString();
      const { response, data } = await fetchJsonWithTimeout(
        searchUrl.toString(),
        { headers: { Accept: "application/json" } },
        2800,
      );
      if (!response.ok || !data?.query?.pages) return null;
      const pages = Object.values(data.query.pages).sort((a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99));
      const best = pages[0];
      if (!best) return null;
      const photoUrl = typeof best?.thumbnail?.source === "string" && /^https:\/\//i.test(best.thumbnail.source)
        ? best.thumbnail.source
        : "";
      const summary = best?.extract ? `${best.title ? `${best.title}. ` : ""}${best.extract.trim()}` : "";
      return photoUrl || summary ? { photoUrl, summary } : null;
    } catch {
      return null;
    }
  }

  function buildFastEnglishPrompt(cleanRequest, matchedPlace) {
    const hasCyrillic = /[\u0400-\u04FF]/.test(cleanRequest);
    if (!hasCyrillic) {
      return {
        prompt: `${cleanRequest}, crisp natural light, realistic architectural details, full-bleed composition, no text, no watermark`,
        isEnglish: true,
      };
    }
    const lower = cleanRequest.toLocaleLowerCase("ru-RU");
    const parts = [];
    if (matchedPlace) parts.push(matchedPlace.en);
    EXTRA_SUBJECT_HINTS.forEach((hint) => {
      if (hint.re.test(lower)) parts.push(hint.en);
    });
    if (!parts.length) return { prompt: cleanRequest, isEnglish: false };

    const styles = STYLE_HINTS.filter((s) => s.re.test(lower)).map((s) => s.en);
    if (!styles.length) {
      styles.push("editorial National Geographic architectural photography, crisp historic stonework and textures, natural daylight, full-bleed edge-to-edge frame");
    }
    return {
      prompt: `${parts.join(", ")}, ${styles.join(", ")}, no text, no watermark`,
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
    const markerMatch = String(query || "").match(/(?:Вопрос пользователя|User question|Question):\s*([\s\S]+)$/i);
    let cleanQuery = (markerMatch ? markerMatch[1] : String(query || ""))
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
      return "";
    }
    const langInfo = getActiveSiteLanguageInfo();
    const rawCode = String(langInfo.code || "ru").trim();
    const primaryWiki =
      rawCode === "zh-CN" || rawCode === "zh-TW"
        ? "zh"
        : /^[a-z]{2,3}$/i.test(rawCode.split("-")[0])
          ? rawCode.split("-")[0].toLowerCase()
          : "ru";
    const wikiHosts = primaryWiki === "ru" ? ["ru"] : [primaryWiki, "ru"];

    for (const wikiLang of wikiHosts) {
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
        origin: "*",
      }).toString();
      const { response, data } = await fetchJsonWithTimeout(url.toString(), { headers: { Accept: "application/json" } }, 4500).catch(() => ({ response: { ok: false } }));
      if (!response?.ok || !data?.query?.pages) continue;
      const pages = Object.values(data.query.pages).sort((a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99));
      const best = pages[0];
      if (!best?.extract) continue;
      const hay = `${best.title || ""} ${best.extract}`.toLowerCase().replace(/ё/g, "е");
      const sigWords = cleanWords.filter(w => w.length >= 4);
      if (sigWords.length && !sigWords.some(w => hay.includes(w.slice(0, Math.min(w.length, 5))))) {
        continue;
      }
      return `${best.title ? `${best.title}. ` : ""}${best.extract.trim()}`;
    }
    return "";
  }

  function getActiveSiteLanguageInfo() {
    try {
      const meta = typeof window !== "undefined" ? window.__belarusI18n?.getLanguageMeta?.() : null;
      if (meta?.code) return meta;
    } catch {}
    const docLang = typeof document !== "undefined" ? String(document.documentElement?.lang || "ru").trim() : "ru";
    return { code: docLang || "ru", enName: docLang === "be" ? "Belarusian" : docLang === "en" ? "English" : docLang || "Russian" };
  }

  async function askViaHfSpacesBrowser(userPrompt) {
    const langInfo = getActiveSiteLanguageInfo();
    const langDirective =
      langInfo.code === "be"
        ? "Адказвай выключна на беларускай мове (нават калі кантэкст на рускай мове). Каб тэкст натуральна гучаў у агучцы, выкарыстоўвай простыя, плаўныя фразы без складаных скарачэнняў (пішы цалкам год, стагоддзе, горад, кіламетраў замест г., ст., км) і без рэдкіх архаізмаў"
        : langInfo.code === "ru"
          ? "Отвечай по-русски"
          : `Reply strictly and completely in ${langInfo.enName || langInfo.code} (${langInfo.code}). Translate any Russian context completely into ${langInfo.enName || langInfo.code}`;
    const sys = `You are Alice (Алиса), a friendly young guide to Belarus and its architecture. ${langDirective}. Keep answers lively, accurate, and brief (2-4 sentences).`;
    for (const space of HF_CHAT_SPACES) {
      try {
        const { response: submitRes, data: postJson } = await fetchJsonWithTimeout(
          `${space.host}/gradio_api/call${space.endpoint}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ data: space.buildData(sys, userPrompt, 220, 0.45) }),
          },
          7500,
        );
        const eventId = postJson?.event_id;
        if (!submitRes.ok || !eventId) continue;

        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 16000);
        let rawSse = "";
        try {
          const sseRes = await fetch(`${space.host}/gradio_api/call${space.endpoint}/${encodeURIComponent(eventId)}`, {
            headers: { Accept: "text/event-stream" },
            signal: ctrl.signal,
          });
          if (!sseRes.ok) continue;
          rawSse = await sseRes.text();
        } finally {
          clearTimeout(timer);
        }

        const events = parseGradioSseEvents(rawSse);
        if (events.some((ev) => ev.event === "error")) continue;
        const completeEv = [...events].reverse().find((ev) => ev.event === "complete") || [...events].reverse().find((ev) => ev.event === "generating");
        if (!completeEv) continue;
        const cleaned = stripModelThought(space.extractText(completeEv.data));
        if (cleaned) return cleaned;
      } catch {
        // fast fallthrough
      }
    }
    return "";
  }

  let puterSdkPromise = null;
  function loadPuterSdk() {
    if (typeof window === "undefined" || typeof document === "undefined") return Promise.resolve(null);
    if (window.puter?.ai?.txt2img) return Promise.resolve(window.puter);
    if (!puterSdkPromise) {
      puterSdkPromise = new Promise((resolve) => {
        const existing = document.querySelector(`script[src="${PUTER_SDK_URL}"]`);
        if (existing && window.puter?.ai?.txt2img) {
          resolve(window.puter);
          return;
        }
        const script = document.createElement("script");
        script.src = PUTER_SDK_URL;
        script.async = true;
        const timer = setTimeout(() => resolve(window.puter || null), 7000);
        script.onload = () => {
          clearTimeout(timer);
          resolve(window.puter || null);
        };
        script.onerror = () => {
          clearTimeout(timer);
          resolve(null);
        };
        document.head.appendChild(script);
      });
    }
    return puterSdkPromise;
  }

  async function imageElementToDataUrl(imgEl) {
    const src = typeof imgEl?.src === "string" ? imgEl.src : "";
    if (!src) return "";
    if (src.startsWith("data:image/")) return src;
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 10000);
      try {
        const res = await fetch(src, { signal: ctrl.signal });
        if (res.ok) {
          const blob = await res.blob();
          if (blob.size > 512) return await blobToDataUrl(blob);
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // fall back to direct src or canvas
    }
    if (typeof document !== "undefined" && imgEl?.naturalWidth > 0) {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = imgEl.naturalWidth;
        canvas.height = imgEl.naturalHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(imgEl, 0, 0);
          return canvas.toDataURL("image/png");
        }
      } catch {
        // tainted canvas — return original URL
      }
    }
    return src;
  }

  function ensurePuterGateStyles() {
    if (typeof document === "undefined" || !document.head) return;
    if (document.getElementById("alice-puter-gate-style")) return;
    const style = document.createElement("style");
    style.id = "alice-puter-gate-style";
    style.textContent = `
      .alice-puter-gate-overlay {
        position: fixed;
        inset: 0;
        z-index: 10050;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(24, 12, 5, 0.74);
        backdrop-filter: blur(7px);
        -webkit-backdrop-filter: blur(7px);
      }
      .alice-puter-gate-card {
        position: relative;
        width: min(460px, 100%);
        max-height: calc(100dvh - 24px);
        overflow-y: auto;
        padding: 26px 22px 22px;
        border-radius: 20px;
        border: 1.5px solid #c27117;
        background: linear-gradient(180deg, #f8e5bf 0%, #ecc585 100%);
        color: #402311;
        box-shadow: 0 24px 64px rgba(18, 8, 3, 0.52);
        text-align: center;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
        box-sizing: border-box;
      }
      .alice-puter-gate-close {
        position: absolute;
        top: 12px;
        right: 12px;
        width: 34px;
        height: 34px;
        border: 1px solid rgba(113, 55, 19, 0.28);
        border-radius: 10px;
        background: rgba(255, 250, 240, 0.72);
        color: #5c2b10;
        font-size: 20px;
        line-height: 1;
        cursor: pointer;
      }
      .alice-puter-gate-badge {
        display: inline-block;
        max-width: calc(100% - 42px);
        margin-bottom: 10px;
        padding: 4px 10px;
        border-radius: 8px;
        background: rgba(113, 55, 19, 0.12);
        color: #713713;
        font-size: 11.5px;
        line-height: 1.35;
        font-weight: 700;
        letter-spacing: 0.03em;
      }
      .alice-puter-gate-title {
        margin: 0 0 10px;
        font: 700 22px/1.25 Georgia, "Times New Roman", serif;
        color: #402311;
      }
      .alice-puter-gate-text {
        margin: 0 0 14px;
        font-size: 14px;
        line-height: 1.5;
        color: #533018;
      }
      .alice-cf-box {
        margin: 0 0 12px;
        padding: 12px;
        border-radius: 12px;
        border: 1px solid rgba(113, 55, 19, 0.24);
        background: rgba(255, 249, 236, 0.65);
        text-align: left;
      }
      .alice-cf-step-label {
        display: block;
        margin: 0 0 6px;
        font-size: 13px;
        font-weight: 700;
        color: #402311;
      }
      .alice-cf-hint {
        margin: 6px 0 0;
        font-size: 12px;
        line-height: 1.45;
        color: #5c371c;
      }
      .alice-cf-subactions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        margin-top: 8px;
      }
      .alice-cf-mini-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        min-height: 32px;
        padding: 6px 10px;
        border-radius: 9px;
        border: 1px solid rgba(113, 55, 19, 0.34);
        background: #fff7e6;
        color: #402311;
        font-size: 12px;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
      }
      .alice-cf-mini-btn:hover {
        background: #f5dfb4;
      }
      .alice-cf-input {
        width: 100%;
        box-sizing: border-box;
        height: 40px;
        padding: 0 11px;
        border-radius: 10px;
        border: 1px solid rgba(113, 55, 19, 0.42);
        background: #fffdf7;
        color: #361d0c;
        font-size: 13px;
      }
      .alice-puter-gate-status {
        min-height: 18px;
        margin: 0 0 10px;
        font-size: 13px;
        font-weight: 600;
        color: #8b2e1f;
      }
      .alice-puter-gate-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        justify-content: center;
      }
      .alice-puter-gate-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: 1 1 170px;
        padding: 11px 14px;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 700;
        text-decoration: none;
        box-sizing: border-box;
        cursor: pointer;
        transition: transform 0.15s ease, filter 0.15s ease;
      }
      .alice-puter-gate-btn[hidden],
      .alice-cf-mini-btn[hidden] {
        display: none !important;
      }
      .alice-puter-gate-btn:hover:not(:disabled) {
        filter: brightness(1.05);
        transform: translateY(-1px);
      }
      .alice-puter-gate-btn:disabled {
        opacity: 0.65;
        cursor: wait;
      }
      .alice-puter-gate-btn.primary {
        border: 1px solid #5c2b10;
        background: linear-gradient(135deg, #713713, #9e4f1e);
        color: #fff6e5;
      }
      .alice-puter-gate-btn.secondary {
        border: 1px solid rgba(113, 55, 19, 0.36);
        background: rgba(255, 249, 237, 0.85);
        color: #402311;
      }
      @media (max-width: 480px) {
        .alice-puter-gate-overlay {
          padding: 10px;
        }
        .alice-puter-gate-card {
          max-height: calc(100dvh - 16px);
          padding: 16px 14px 14px;
          border-radius: 16px;
        }
        .alice-puter-gate-close {
          top: 9px;
          right: 9px;
          width: 30px;
          height: 30px;
          font-size: 18px;
        }
        .alice-puter-gate-badge {
          max-width: calc(100% - 64px);
          margin: 0 32px 6px;
          padding: 3px 8px;
          font-size: 10.5px;
        }
        .alice-puter-gate-title {
          margin-bottom: 6px;
          font-size: 18px;
        }
        .alice-puter-gate-text {
          margin-bottom: 10px;
          font-size: 12.5px;
          line-height: 1.38;
        }
        .alice-cf-box {
          margin-bottom: 8px;
          padding: 9px 10px;
        }
        .alice-cf-step-label {
          margin-bottom: 5px;
          font-size: 12.5px;
        }
        .alice-cf-hint {
          margin-top: 5px;
          font-size: 11px;
          line-height: 1.32;
        }
        .alice-cf-subactions {
          gap: 6px;
          margin-top: 6px;
        }
        .alice-cf-mini-btn {
          min-height: 30px;
          padding: 5px 8px;
          font-size: 11.5px;
        }
        .alice-cf-input {
          height: 36px;
          font-size: 12.5px;
        }
        .alice-puter-gate-status {
          min-height: 15px;
          margin-bottom: 8px;
          font-size: 12px;
        }
        .alice-puter-gate-actions {
          gap: 7px;
        }
        .alice-puter-gate-btn {
          flex: 1 1 100%;
          padding: 9px 12px;
          font-size: 13px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  async function verifyUserCloudflareWorker(rawUrl) {
    const cleanUrl = normalizeUserWorkerUrl(rawUrl);
    if (!cleanUrl) {
      throw new Error("Укажи корректный адрес HTTPS вида https://...workers.dev");
    }
    let res;
    try {
      const { response, data } = await fetchJsonWithTimeout(
        cleanUrl,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ mode: "health" }),
        },
        10000,
      );
      res = { response, data };
    } catch {
      throw new Error("Не удалось подключиться к Worker. Проверь адрес и что он опубликован.");
    }
    if (res.response.status === 403) {
      throw new Error("Worker отклонил этот сайт (CORS ALLOWED_ORIGINS). Возьми свежий код Worker кнопкой выше.");
    }
    if (res.response.ok && res.data?.ok) {
      if (res.data.hasAi === false) {
        throw new Error("Worker работает, но не подключён Workers AI (binding AI) в настройках Worker.");
      }
      return cleanUrl;
    }
    // Compatibility fallback for older Worker builds without mode: "health"
    const fallbackRes = await fetchJsonWithTimeout(
      cleanUrl,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ mode: "prompt", rawRussian: "Мирский замок" }),
      },
      10000,
    ).catch(() => null);
    if (fallbackRes?.response?.ok) {
      return cleanUrl;
    }
    throw new Error(res.data?.error || `Worker ответил ошибкой (HTTP ${res.response.status}).`);
  }

  async function loadWorkerSourceForClipboard() {
    const urls = [
      "./cloudflare-worker/src/index.js",
      "https://raw.githubusercontent.com/alexandrpolish666-netizen/belarus-travel-site/main/cloudflare-worker/src/index.js",
    ];
    for (const u of urls) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 7000);
        try {
          const r = await fetch(u, { signal: ctrl.signal });
          if (r.ok) {
            const txt = await r.text();
            if (txt && txt.length > 5000 && txt.includes("export default")) return txt;
          }
        } finally {
          clearTimeout(timer);
        }
      } catch {}
    }
    return "";
  }

  async function copyTextToClipboard(text) {
    if (!text) return false;
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {}
    if (typeof document === "undefined" || !document.body) return false;
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-1000px";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const copied = Boolean(document.execCommand?.("copy"));
      ta.remove();
      return copied;
    } catch {
      return false;
    }
  }

  function openCloudflareConnectModal(options = {}) {
    if (typeof document === "undefined" || !document.body || typeof document.createElement !== "function") {
      return Promise.resolve({ connected: false, action: "skip" });
    }
    ensurePuterGateStyles();
    document.getElementById("alice-cf-gate-overlay")?.remove();

    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.id = "alice-cf-gate-overlay";
      overlay.className = "alice-puter-gate-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-labelledby", "alice-cf-gate-title");

      const card = document.createElement("div");
      card.className = "alice-puter-gate-card";

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "alice-puter-gate-close";
      closeBtn.setAttribute("aria-label", "Закрыть");
      closeBtn.textContent = "×";

      const badge = document.createElement("div");
      badge.className = "alice-puter-gate-badge";
      badge.textContent = "ЛИЧНЫЙ CLOUDFLARE · 10 000 NEURONS/ДЕНЬ";

      const title = document.createElement("h3");
      title.id = "alice-cf-gate-title";
      title.className = "alice-puter-gate-title";
      title.textContent = "Подключи свой Cloudflare (бесплатно)";

      const text = document.createElement("p");
      text.className = "alice-puter-gate-text";
      text.textContent =
        options?.reason ||
        "У каждого пользователя свой бесплатный лимит Cloudflare (10 000 Neurons в сутки ≈ 50–100 открыток и голос Алисы). Аккаунт создаётся в 1 клик через Google даже если его раньше не было.";

      // Step 1: Google sign-in + deploy
      const step1 = document.createElement("div");
      step1.className = "alice-cf-box";
      const s1Label = document.createElement("span");
      s1Label.className = "alice-cf-step-label";
      s1Label.textContent = "Шаг 1. Войти через Google и развернуть Worker";

      const deployLink = document.createElement("a");
      deployLink.className = "alice-puter-gate-btn primary";
      deployLink.href = DEPLOY_TO_CF_URL;
      deployLink.target = "_blank";
      deployLink.rel = "noopener noreferrer";
      deployLink.textContent = "🚀 Войти через Google и развернуть";
      deployLink.style.width = "100%";

      const s1Hint = document.createElement("p");
      s1Hint.className = "alice-cf-hint";
      s1Hint.textContent =
        "На странице Cloudflare нажми «Continue with Google» и подтверди клонирование (понадобится GitHub). Либо разверни за 30 сек вручную без GitHub:";

      const subActions = document.createElement("div");
      subActions.className = "alice-cf-subactions";

      const cfDashLink = document.createElement("a");
      cfDashLink.className = "alice-cf-mini-btn";
      cfDashLink.href = CF_SIGNUP_GOOGLE_URL;
      cfDashLink.target = "_blank";
      cfDashLink.rel = "noopener noreferrer";
      cfDashLink.textContent = "🌐 Cloudflare (вход Google)";

      const copyCodeBtn = document.createElement("button");
      copyCodeBtn.type = "button";
      copyCodeBtn.className = "alice-cf-mini-btn";
      copyCodeBtn.textContent = "📋 Скопировать код Worker";

      subActions.append(cfDashLink, copyCodeBtn);
      step1.append(s1Label, deployLink, s1Hint, subActions);

      // Step 2: Public Worker URL input (no secrets!)
      const step2 = document.createElement("div");
      step2.className = "alice-cf-box";
      const s2Label = document.createElement("label");
      s2Label.className = "alice-cf-step-label";
      s2Label.setAttribute("for", "alice-cf-worker-input");
      s2Label.textContent = "Шаг 2. Вставь свой адрес Worker (без ключей)";

      const urlInput = document.createElement("input");
      urlInput.id = "alice-cf-worker-input";
      urlInput.type = "url";
      urlInput.className = "alice-cf-input";
      urlInput.placeholder = "https://belarus-guide-image.твой-ник.workers.dev";
      urlInput.value = getUserCloudflareWorkerUrl();

      const s2Hint = document.createElement("p");
      s2Hint.className = "alice-cf-hint";
      s2Hint.textContent = "Если в ручном Worker создал с нуля — подключи в настройках binding AI (Workers AI).";
      step2.append(s2Label, urlInput, s2Hint);

      const status = document.createElement("div");
      status.className = "alice-puter-gate-status";

      const actions = document.createElement("div");
      actions.className = "alice-puter-gate-actions";

      const connectBtn = document.createElement("button");
      connectBtn.type = "button";
      connectBtn.className = "alice-puter-gate-btn primary";
      connectBtn.textContent = "✅ Проверить и подключить";

      const resetBtn = document.createElement("button");
      resetBtn.type = "button";
      resetBtn.className = "alice-puter-gate-btn secondary";
      resetBtn.textContent = "Отключить свой";
      resetBtn.hidden = !getUserCloudflareWorkerUrl();

      const skipBtn = document.createElement("button");
      skipBtn.type = "button";
      skipBtn.className = "alice-puter-gate-btn secondary";
      skipBtn.textContent = options?.fromPuterLimit
        ? "⚡ Временно на слабые бесплатные (не Cloudflare)"
        : "⚡ Слабые бесплатные модели (не Cloudflare)";
      if (options?.hideSkip) {
        skipBtn.hidden = true;
      }

      let settled = false;
      const finish = (result) => {
        if (settled) return;
        settled = true;
        document.removeEventListener("keydown", onKey);
        overlay.remove();
        resolve(result);
      };

      const cancelModal = () => {
        finish({ connected: false, action: "cancel" });
      };

      const dismissAndSkip = () => {
        try {
          window.localStorage?.setItem?.(CF_GATE_DISMISSED_KEY, "1");
          setAliceLightweightMode(true);
          setDrawEngineMode("weak_free");
        } catch {}
        finish({ connected: false, action: "skip", lightweight: true });
      };

      const onKey = (ev) => {
        if (ev.key === "Escape") cancelModal();
      };
      document.addEventListener("keydown", onKey);

      closeBtn.addEventListener("click", cancelModal);
      skipBtn.addEventListener("click", dismissAndSkip);
      overlay.addEventListener("click", (ev) => {
        if (ev.target === overlay) cancelModal();
      });

      copyCodeBtn.addEventListener("click", async () => {
        copyCodeBtn.disabled = true;
        copyCodeBtn.textContent = "Загружаю код…";
        try {
          const code = await loadWorkerSourceForClipboard();
          if (!code) throw new Error("Не удалось загрузить код Worker.");
          const copied = await copyTextToClipboard(code);
          if (!copied) throw new Error("Не удалось скопировать в буфер обмена.");
          copyCodeBtn.textContent = "✅ Код скопирован!";
          status.style.color = "#35613a";
          status.textContent = "Код Worker в буфере обмена — вставь его в новый Worker и нажми Deploy.";
        } catch {
          copyCodeBtn.textContent = "📋 Скопировать код Worker";
          status.style.color = "#8b2e1f";
          status.textContent = "Не удалось скопировать автоматически — скачай файл cloudflare-worker/src/index.js из репозитория.";
        } finally {
          copyCodeBtn.disabled = false;
        }
      });

      connectBtn.addEventListener("click", async () => {
        connectBtn.disabled = true;
        skipBtn.disabled = true;
        status.style.color = "#533018";
        status.textContent = "Проверяю Worker…";
        try {
          const verifiedUrl = await verifyUserCloudflareWorker(urlInput.value);
          setUserCloudflareWorkerUrl(verifiedUrl);
          setCfWorkerCooldown(verifiedUrl, 0);
          status.style.color = "#35613a";
          status.textContent = "Готово! Личный Cloudflare подключён.";
          setTimeout(() => finish({ connected: true, url: verifiedUrl }), 450);
        } catch (err) {
          status.style.color = "#8b2e1f";
          status.textContent = err instanceof Error ? err.message : "Не удалось проверить Worker.";
          connectBtn.disabled = false;
          skipBtn.disabled = false;
        }
      });

      resetBtn.addEventListener("click", () => {
        setUserCloudflareWorkerUrl("");
        urlInput.value = "";
        resetBtn.hidden = true;
        status.style.color = "#35613a";
        status.textContent = "Личный Cloudflare отключён.";
      });

      actions.append(connectBtn, resetBtn, skipBtn);
      card.append(closeBtn, badge, title, text, step1, step2, status, actions);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
    });
  }

  async function callSyncCloudEndpoint(payload, timeoutMs = 4500) {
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
        // Fall through to Cloudflare Worker
      }
    }
    const candidates = [workerUrl(), defaultWorkerUrl()].filter(
      (u, idx, arr) => u && /^https:\/\//i.test(u) && arr.indexOf(u) === idx,
    );
    for (const targetUrl of candidates) {
      try {
        const { response, data } = await fetchJsonWithTimeout(
          targetUrl,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify(payload),
          },
          timeoutMs,
        );
        if (response.ok && data) return data;
      } catch {
        // Try next candidate
      }
    }
    return null;
  }

  window.getActiveAliceWorkerUrl = workerUrl;
  window.callSyncCloudEndpoint = callSyncCloudEndpoint;
  window.getUserCloudflareWorkerUrl = getUserCloudflareWorkerUrl;
  window.setUserCloudflareWorkerUrl = setUserCloudflareWorkerUrl;
  window.openCloudflareConnectModal = openCloudflareConnectModal;
  window.getAliceLightweightMode = getAliceLightweightMode;
  window.setAliceLightweightMode = setAliceLightweightMode;
  window.getAliceDrawEngineMode = getDrawEngineMode;
  window.checkAndRecoverBrowserEngine = checkAndRecoverBrowserEngine;

  function showPuterLimitChoiceModal() {
    if (typeof document === "undefined" || !document.body || typeof document.createElement !== "function") {
      return Promise.resolve({ action: "cancel" });
    }
    ensurePuterGateStyles();
    document.getElementById("alice-puter-gate-overlay")?.remove();
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.id = "alice-puter-gate-overlay";
      overlay.className = "alice-puter-gate-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-labelledby", "alice-puter-limit-title");

      const card = document.createElement("div");
      card.className = "alice-puter-gate-card";

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "alice-puter-gate-close";
      closeBtn.setAttribute("aria-label", "Закрыть");
      closeBtn.textContent = "×";

      const badge = document.createElement("div");
      badge.className = "alice-puter-gate-badge";
      badge.textContent = "ЛИМИТ PUTER ИСЧЕРПАН";

      const title = document.createElement("h3");
      title.id = "alice-puter-limit-title";
      title.className = "alice-puter-gate-title";
      title.textContent = "На аккаунте Puter закончился лимит";

      const text = document.createElement("p");
      text.className = "alice-puter-gate-text";
      text.textContent =
        "Бесплатная квота на текущем аккаунте Puter закончилась. Перейди на другой аккаунт Puter или подключи Cloudflare (10 000 Neurons/день). Когда лимит Puter восстановится, я автоматически верну основной аккаунт.";

      const status = document.createElement("div");
      status.className = "alice-puter-gate-status";

      const actions = document.createElement("div");
      actions.className = "alice-puter-gate-actions";

      const switchBtn = document.createElement("button");
      switchBtn.type = "button";
      switchBtn.className = "alice-puter-gate-btn primary";
      switchBtn.textContent = "🔄 Перейти на другой аккаунт Puter";

      const cfBtn = document.createElement("button");
      cfBtn.type = "button";
      cfBtn.className = "alice-puter-gate-btn secondary";
      cfBtn.textContent = "☁ Подключить Cloudflare";

      let settled = false;
      const finish = (res) => {
        if (settled) return;
        settled = true;
        document.removeEventListener("keydown", onKey);
        overlay.remove();
        resolve(res);
      };
      const onKey = (ev) => {
        if (ev.key === "Escape") finish({ action: "cancel" });
      };
      document.addEventListener("keydown", onKey);
      closeBtn.addEventListener("click", () => finish({ action: "cancel" }));
      overlay.addEventListener("click", (ev) => {
        if (ev.target === overlay) finish({ action: "cancel" });
      });

      switchBtn.addEventListener("click", async () => {
        switchBtn.disabled = true;
        cfBtn.disabled = true;
        status.textContent = "Открываю вход в другой аккаунт Puter…";
        try {
          const switched = await window.switchPuterAccountForBrowser();
          if (switched?.signedIn) {
            setPuterCooldownUntil(0);
            setDrawEngineMode("puter");
            finish({ action: "switch_puter", signedIn: true });
            return;
          }
          status.textContent = "Вход в новый аккаунт не завершён.";
        } catch (err) {
          status.textContent = err instanceof Error ? err.message : "Не удалось сменить аккаунт Puter.";
        }
        switchBtn.disabled = false;
        cfBtn.disabled = false;
      });

      cfBtn.addEventListener("click", () => finish({ action: "connect_cf" }));

      actions.append(switchBtn, cfBtn);
      card.append(closeBtn, badge, title, text, status, actions);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      switchBtn.focus();
    });
  }

  function showCloudflareLimitChoiceModal() {
    if (typeof document === "undefined" || !document.body || typeof document.createElement !== "function") {
      return Promise.resolve({ action: "cancel" });
    }
    ensurePuterGateStyles();
    document.getElementById("alice-cf-limit-overlay")?.remove();
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.id = "alice-cf-limit-overlay";
      overlay.className = "alice-puter-gate-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-labelledby", "alice-cf-limit-title");

      const card = document.createElement("div");
      card.className = "alice-puter-gate-card";

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "alice-puter-gate-close";
      closeBtn.setAttribute("aria-label", "Закрыть");
      closeBtn.textContent = "×";

      const badge = document.createElement("div");
      badge.className = "alice-puter-gate-badge";
      badge.textContent = "ДНЕВНОЙ ЛИМИТ CLOUDFLARE";

      const title = document.createElement("h3");
      title.id = "alice-cf-limit-title";
      title.className = "alice-puter-gate-title";
      title.textContent = "Дневной лимит Cloudflare исчерпан";

      const text = document.createElement("p");
      text.className = "alice-puter-gate-text";
      text.textContent =
        "Дневная квота (10 000 Neurons) исчерпана и обновится в 00:00 UTC. Смени аккаунт Cloudflare или временно переключись на слабые бесплатные модели (не Cloudflare) — при сбросе лимита вернёмся обратно.";

      const actions = document.createElement("div");
      actions.className = "alice-puter-gate-actions";

      const switchCfBtn = document.createElement("button");
      switchCfBtn.type = "button";
      switchCfBtn.className = "alice-puter-gate-btn primary";
      switchCfBtn.textContent = "🔄 Сменить аккаунт Cloudflare";

      const weakBtn = document.createElement("button");
      weakBtn.type = "button";
      weakBtn.className = "alice-puter-gate-btn secondary";
      weakBtn.textContent = "⚡ Временно на слабые бесплатные (не Cloudflare)";

      let settled = false;
      const finish = (res) => {
        if (settled) return;
        settled = true;
        document.removeEventListener("keydown", onKey);
        overlay.remove();
        resolve(res);
      };
      const onKey = (ev) => {
        if (ev.key === "Escape") finish({ action: "cancel" });
      };
      document.addEventListener("keydown", onKey);
      closeBtn.addEventListener("click", () => finish({ action: "cancel" }));
      overlay.addEventListener("click", (ev) => {
        if (ev.target === overlay) finish({ action: "cancel" });
      });

      switchCfBtn.addEventListener("click", () => finish({ action: "switch_cf" }));
      weakBtn.addEventListener("click", () => finish({ action: "weak_free" }));

      actions.append(switchCfBtn, weakBtn);
      card.append(closeBtn, badge, title, text, actions);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      switchCfBtn.focus();
    });
  }

  function showPuterRegistrationGateModal(puter) {
    if (typeof document === "undefined" || !document.body || typeof document.createElement !== "function") {
      return Promise.resolve(false);
    }
    ensurePuterGateStyles();
    document.getElementById("alice-puter-gate-overlay")?.remove();

    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.id = "alice-puter-gate-overlay";
      overlay.className = "alice-puter-gate-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");
      overlay.setAttribute("aria-labelledby", "alice-puter-gate-title");

      const card = document.createElement("div");
      card.className = "alice-puter-gate-card";

      const closeBtn = document.createElement("button");
      closeBtn.type = "button";
      closeBtn.className = "alice-puter-gate-close";
      closeBtn.setAttribute("aria-label", "Закрыть");
      closeBtn.textContent = "×";

      const badge = document.createElement("div");
      badge.className = "alice-puter-gate-badge";
      badge.textContent = "БЕСПЛАТНАЯ ГЕНЕРАЦИЯ · PUTER";

      const title = document.createElement("h3");
      title.id = "alice-puter-gate-title";
      title.className = "alice-puter-gate-title";
      title.textContent = "Нужна регистрация для генерации фото";

      const text = document.createElement("p");
      text.className = "alice-puter-gate-text";
      text.textContent =
        "Чтобы Алиса могла создавать изображения (Z-Image-Turbo, FLUX.2 Klein 4B, Qwen-Image), нужно один раз войти или зарегистрировать бесплатный аккаунт Puter. Без входа генерация не запустится.";

      const status = document.createElement("div");
      status.className = "alice-puter-gate-status";

      const actions = document.createElement("div");
      actions.className = "alice-puter-gate-actions";

      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "alice-puter-gate-btn primary";
      confirmBtn.textContent = "Зарегистрироваться / Войти";

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "alice-puter-gate-btn secondary";
      cancelBtn.textContent = "Нет, не сейчас";

      let settled = false;
      const finish = (ok) => {
        if (settled) return;
        settled = true;
        document.removeEventListener("keydown", onKey);
        overlay.remove();
        resolve(Boolean(ok));
      };

      const onKey = (ev) => {
        if (ev.key === "Escape") finish(false);
      };
      document.addEventListener("keydown", onKey);

      closeBtn.addEventListener("click", () => finish(false));
      cancelBtn.addEventListener("click", () => finish(false));
      overlay.addEventListener("click", (ev) => {
        if (ev.target === overlay) finish(false);
      });

      confirmBtn.addEventListener("click", async () => {
        confirmBtn.disabled = true;
        cancelBtn.disabled = true;
        status.textContent = "Открываю окно входа Puter…";
        try {
          if (typeof puter?.auth?.signIn === "function") {
            await puter.auth.signIn();
          }
          const signedInNow = Boolean(puter?.auth?.isSignedIn?.());
          if (signedInNow) {
            finish(true);
            return;
          }
          status.textContent = "Вход не завершён. Без регистрации генерация недоступна.";
          confirmBtn.disabled = false;
          cancelBtn.disabled = false;
        } catch {
          status.textContent = "Окно входа закрыто или отменено. Без регистрации генерация не запустится.";
          confirmBtn.disabled = false;
          cancelBtn.disabled = false;
        }
      });

      actions.append(confirmBtn, cancelBtn);
      card.append(closeBtn, badge, title, text, status, actions);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
      confirmBtn.focus();
    });
  }

  async function ensurePuterAuthorizedForBrowser() {
    const puter = await loadPuterSdk();
    if (!puter?.auth?.isSignedIn) return { puter, checked: false, authorized: false };
    return { puter, checked: true, authorized: Boolean(puter.auth.isSignedIn()) };
  }

  function getPuterAuthToken(puter) {
    try {
      const tok =
        puter?.authToken ||
        (typeof window !== "undefined" ? window.localStorage?.getItem?.("puter.auth.token") : "") ||
        "";
      return String(tok).trim();
    } catch {
      return String(puter?.authToken || "").trim();
    }
  }

  function removePuterUsageLimitDialogs() {
    if (typeof document === "undefined" || !document.body) return;
    document.querySelectorAll("usage-limit-dialog").forEach((el) => el.remove());
  }

  async function callPuterDriverDirect(token, cleanPrompt, modelId, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      const res = await fetch("https://api.puter.com/drivers/call", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "image/*, application/json",
        },
        body: JSON.stringify({
          auth_token: token,
          interface: "puter-image-generation",
          driver: "ai-image",
          test_mode: false,
          method: "generate",
          args: {
            prompt: cleanPrompt,
            model: modelId,
            width: PUTER_IMAGE_WIDTH,
            height: PUTER_IMAGE_HEIGHT,
          },
        }),
        signal: ctrl.signal,
      });

      const ct = (res.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
      if (res.ok && ct.startsWith("image/")) {
        const blob = await res.blob();
        if (blob.size > 512) {
          const dataUrl = await blobToDataUrl(blob);
          return { imageUrl: dataUrl, mimeType: ct };
        }
      }

      const data = await res.json().catch(() => null);
      const errCode = String(data?.error?.code || data?.code || "").toLowerCase();
      const errMsg = String(data?.error?.message || data?.message || data?.error || "");
      const isFunds =
        res.status === 402 ||
        errCode.includes("insufficient_funds") ||
        errCode.includes("subscription_required") ||
        Boolean(data?.metadata?.usage_limited) ||
        /insufficient|low balance|funding|upgrade/i.test(errMsg);
      const isAuth =
        res.status === 401 ||
        errCode.includes("token_auth_failed") ||
        errCode.includes("auth");

      if (!res.ok || data?.success === false || data?.error) {
        return { error: errMsg || `HTTP ${res.status}`, isFunds, isAuth };
      }

      const outUrl =
        data?.result?.asset_url ||
        data?.result?.url ||
        data?.result?.href ||
        data?.asset_url ||
        data?.url ||
        "";
      if (typeof outUrl === "string" && outUrl) {
        if (outUrl.startsWith("data:image/")) {
          const mimeMatch = outUrl.match(/^data:(image\/[^;]+);/i);
          return { imageUrl: outUrl, mimeType: (mimeMatch && mimeMatch[1]) || "image/png" };
        }
        const imgCtrl = new AbortController();
        const imgTimer = setTimeout(() => imgCtrl.abort(), 12000);
        try {
          const imgRes = await fetch(outUrl, { signal: imgCtrl.signal });
          const imgCt = (imgRes.headers.get("content-type") || "image/png").split(";")[0].trim();
          if (imgRes.ok && imgCt.startsWith("image/")) {
            const blob = await imgRes.blob();
            if (blob.size > 512) {
              return { imageUrl: await blobToDataUrl(blob), mimeType: imgCt };
            }
          }
        } catch {
          // fallback below
        } finally {
          clearTimeout(imgTimer);
        }
        return { imageUrl: outUrl, mimeType: "image/png" };
      }

      const rawB64 = data?.result?.b64_json || data?.result?.image || data?.b64_json || data?.image;
      if (typeof rawB64 === "string" && rawB64.length > 128) {
        const finalUrl = rawB64.startsWith("data:image/") ? rawB64 : `data:image/png;base64,${rawB64}`;
        const mimeMatch = finalUrl.match(/^data:(image\/[^;]+);/i);
        return { imageUrl: finalUrl, mimeType: (mimeMatch && mimeMatch[1]) || "image/png" };
      }

      return { error: "Puter empty response" };
    } finally {
      clearTimeout(timer);
    }
  }

  async function generateViaPuterBrowser(englishPrompt, onSubStage, preloadedPuter = null) {
    const cleanPrompt = String(englishPrompt || "").trim().slice(0, 900);
    if (!cleanPrompt) return null;
    const puter = preloadedPuter || (await loadPuterSdk());
    if (!puter?.ai?.txt2img) return null;

    const isSignedIn = puter.auth?.isSignedIn ? Boolean(puter.auth.isSignedIn()) : false;
    if (!isSignedIn) {
      return null;
    }

    const authToken = getPuterAuthToken(puter);
    if (authToken && authToken === exhaustedPuterToken && Date.now() < puterQuotaExhaustedUntil) {
      return null;
    }

    onSubStage?.(18, "Генерирую через Puter.js…", "Использую твой аккаунт Puter (Qwen-Image / Luma / FLUX)…");
    const attempts = PUTER_MODELS;
    const perModelTimeout = 18000;

    let obs = null;
    if (!authToken && typeof MutationObserver === "function" && typeof document !== "undefined" && document.body) {
      removePuterUsageLimitDialogs();
      obs = new MutationObserver(() => removePuterUsageLimitDialogs());
      obs.observe(document.body, { childList: true });
    }

    let fundsErrors = 0;
    try {
      for (let i = 0; i < attempts.length; i += 1) {
        const m = attempts[i];
        onSubStage?.(20 + Math.min(12, i * 2), "Генерация (Puter.js)…", `Модель: ${m.label}…`);
        try {
          if (authToken) {
            const directRes = await callPuterDriverDirect(authToken, cleanPrompt, m.id, perModelTimeout);
            if (directRes?.imageUrl) {
              exhaustedPuterToken = "";
              puterQuotaExhaustedUntil = 0;
              return {
                imageUrl: directRes.imageUrl,
                mimeType: directRes.mimeType || "image/png",
                modelUsed: `Puter.js · ${m.label}`,
                usedReferencePhoto: false,
              };
            }
            if (directRes?.isAuth) {
              break;
            }
            if (directRes?.isFunds) {
              fundsErrors += 1;
            }
            continue;
          }

          const imgEl = await Promise.race([
            puter.ai.txt2img(cleanPrompt, { model: m.id, width: PUTER_IMAGE_WIDTH, height: PUTER_IMAGE_HEIGHT }),
            new Promise((_, reject) => setTimeout(() => reject(new Error("Puter timeout")), perModelTimeout)),
          ]);
          removePuterUsageLimitDialogs();
          if (imgEl && typeof imgEl.src === "string" && imgEl.src) {
            if (!imgEl.complete) {
              await new Promise((resolve) => {
                imgEl.onload = resolve;
                imgEl.onerror = resolve;
                setTimeout(resolve, 6000);
              });
            }
            const finalUrl = await imageElementToDataUrl(imgEl);
            if (finalUrl) {
              const mimeMatch = finalUrl.match(/^data:(image\/[^;]+);/i);
              return {
                imageUrl: finalUrl,
                mimeType: (mimeMatch && mimeMatch[1]) || "image/png",
                modelUsed: `Puter.js · ${m.label}`,
                usedReferencePhoto: false,
              };
            }
          }
        } catch (err) {
          removePuterUsageLimitDialogs();
          const msg = err instanceof Error ? err.message : String(err || "");
          if (/insufficient|low balance|funding|limit|usage|402/i.test(msg)) {
            fundsErrors += 1;
          }
          if (/timeout|auth|sign|popup|cancel/i.test(msg) && !puter.auth?.isSignedIn?.()) {
            break;
          }
          // fast fallthrough to next Puter model or next provider
        }
      }
      if (fundsErrors > 0) {
        if (authToken) {
          exhaustedPuterToken = authToken;
        }
        puterQuotaExhaustedUntil = Date.now() + 10 * 60 * 1000;
        setPuterCooldownUntil(puterQuotaExhaustedUntil);
        const limitErr = new Error("PUTER_USER_FUNDS_EXHAUSTED");
        limitErr.isPuterLimit = true;
        throw limitErr;
      }
      return null;
    } finally {
      if (obs) obs.disconnect();
      removePuterUsageLimitDialogs();
    }
  }

  async function generateViaG4fEndpointBrowser(englishPrompt, onSubStage) {
    const rawBase = typeof window !== "undefined" && typeof window.G4F_API_URL === "string"
      ? window.G4F_API_URL.trim().replace(/\/+$/, "")
      : "";
    if (!rawBase || !/^https?:\/\//i.test(rawBase)) return null;
    const cleanPrompt = String(englishPrompt || "").trim().slice(0, 900);
    if (!cleanPrompt) return null;

    for (const model of ["dall-e-3", "flux"]) {
      onSubStage?.(72, "Генерация (G4F)…", `Провайдер G4F · ${model}…`);
      try {
        const { response, data } = await fetchJsonWithTimeout(
          `${rawBase}/v1/images/generations`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ model, prompt: cleanPrompt, n: 1, size: "1024x768", response_format: "b64_json" }),
          },
          18000,
        );
        if (!response.ok || !data) continue;
        const item = data?.data?.[0];
        if (typeof item?.b64_json === "string" && item.b64_json.length > 64) {
          return {
            imageUrl: item.b64_json.startsWith("data:image/") ? item.b64_json : `data:image/png;base64,${item.b64_json}`,
            mimeType: "image/png",
            modelUsed: `G4F · ${model}`,
            usedReferencePhoto: false,
          };
        }
        if (typeof item?.url === "string" && /^https?:\/\//i.test(item.url)) {
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 12000);
          try {
            const imgRes = await fetch(item.url, { signal: ctrl.signal });
            const ct = (imgRes.headers.get("content-type") || "image/png").split(";")[0].trim();
            if (imgRes.ok && ct.startsWith("image/")) {
              const blob = await imgRes.blob();
              if (blob.size > 1024) {
                return {
                  imageUrl: await blobToDataUrl(blob),
                  mimeType: ct,
                  modelUsed: `G4F · ${model}`,
                  usedReferencePhoto: false,
                };
              }
            }
          } finally {
            clearTimeout(timer);
          }
        }
      } catch {
        // fast fallthrough
      }
    }
    return null;
  }

  function getCombinedHfSpaces(lightweightOnly = false) {
    const cfg = (typeof window !== "undefined" && window.BELARUS_IMAGE_CONFIG) || {};
    const customSpace = String(cfg.hfZeroGpuSpace || "").trim();
    const baseSpaces = lightweightOnly
      ? BROWSER_HF_SPACES.filter((s) => s.lightweight !== false)
      : BROWSER_HF_SPACES;
    if (!customSpace) return baseSpaces;
    const host = customSpace.startsWith("http")
      ? customSpace.replace(/\/+$/, "")
      : `https://${customSpace.replace(/[^a-zA-Z0-9_-]+/g, "-")}.hf.space`;
    return [
      {
        label: "Свой ZeroGPU Space",
        host,
        endpoint: String(cfg.hfZeroGpuEndpoint || "/infer"),
        buildData: (prompt) => [prompt, 0, true, "4:3", 4, 4, true],
      },
      ...baseSpaces,
    ];
  }

  async function generateViaHfSpacesBrowser(englishPrompt, onSubStage, { lightweightOnly = false } = {}) {
    const cleanPrompt = String(englishPrompt || "").trim().slice(0, 900);
    if (!cleanPrompt) return null;
    const spacesList = getCombinedHfSpaces(lightweightOnly);
    const deadline = Date.now() + 20000;
    for (let i = 0; i < spacesList.length; i += 1) {
      if (Date.now() >= deadline) break;
      const sp = spacesList[i];
      onSubStage?.(34 + Math.round((i / spacesList.length) * 26), "Генерация (Hugging Face)…", `Модель: ${sp.label}…`);
      try {
        const { response: submitRes, data: postJson } = await fetchJsonWithTimeout(
          `${sp.host}/gradio_api/call${sp.endpoint}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ data: sp.buildData(cleanPrompt) }),
          },
          4000,
        );
        const eventId = postJson?.event_id;
        if (!submitRes.ok || !eventId) continue;

        const remaining = Math.max(2500, deadline - Date.now());
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), Math.min(8500, remaining));
        let rawSse = "";
        try {
          const sseRes = await fetch(`${sp.host}/gradio_api/call${sp.endpoint}/${encodeURIComponent(eventId)}`, {
            headers: { Accept: "text/event-stream" },
            signal: ctrl.signal,
          });
          if (!sseRes.ok) continue;
          rawSse = await sseRes.text();
        } finally {
          clearTimeout(timer);
        }

        const events = parseGradioSseEvents(rawSse);
        if (events.some((ev) => ev.event === "error")) continue;
        const completeEv = [...events].reverse().find((ev) => ev.event === "complete");
        const first = Array.isArray(completeEv?.data) ? completeEv.data[0] : completeEv?.data;
        const imgObj = first && typeof first === "object" ? (Array.isArray(first) ? first[0] : first) : null;
        const fileObj = imgObj?.image && typeof imgObj.image === "object" ? imgObj.image : imgObj;
        const imgUrl = fileObj?.url || (fileObj?.path ? `${sp.host}/gradio_api/file=${String(fileObj.path).replace(/^\/+/, "")}` : "");
        if (!imgUrl) continue;

        const imgCtrl = new AbortController();
        const imgTimer = setTimeout(() => imgCtrl.abort(), 10000);
        try {
          const imgRes = await fetch(imgUrl, { signal: imgCtrl.signal });
          const ct = (imgRes.headers.get("content-type") || "image/png").split(";")[0].trim();
          if (imgRes.ok && ct.startsWith("image/")) {
            const blob = await imgRes.blob();
            if (blob.size > 1024) {
              return {
                imageUrl: await blobToDataUrl(blob),
                mimeType: ct,
                modelUsed: `Hugging Face · ${sp.label}`,
                usedReferencePhoto: false,
              };
            }
          }
        } finally {
          clearTimeout(imgTimer);
        }
      } catch {
        // fast fallthrough to next Space
      }
    }
    return null;
  }

  async function generateViaPollinationsFast(englishPrompt, onSubStage, { lightweightMode = false } = {}) {
    const cleanPrompt = String(englishPrompt || "").trim().slice(0, 900);
    if (!cleanPrompt) return null;
    const w = lightweightMode ? 768 : 1024;
    const h = lightweightMode ? 576 : 768;
    for (const model of ["turbo", "flux", "sana"]) {
      onSubStage?.(76, "Прорисовываю сцену…", `Генератор Pollinations · ${model}…`);
      const seed = Math.floor(Math.random() * 2147483647);
      const url =
        `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}` +
        `?width=${w}&height=${h}&model=${encodeURIComponent(model)}&nologo=true&seed=${seed}`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      try {
        const res = await fetch(url, { headers: { Accept: "image/*" }, signal: ctrl.signal });
        const ct = (res.headers.get("content-type") || "").split(";")[0].trim();
        if (res.ok && ct.startsWith("image/")) {
          const blob = await res.blob();
          if (blob.size > 1024) {
            return {
              imageUrl: await blobToDataUrl(blob),
              mimeType: ct,
              modelUsed: `Pollinations · ${model}`,
              usedReferencePhoto: false,
            };
          }
        }
      } catch {
        // fast fallthrough on 402/503/network error
      } finally {
        clearTimeout(timer);
      }
    }
    return null;
  }

  async function blobToRawBase64(blob) {
    const dataUrl = await blobToDataUrl(blob);
    const idx = dataUrl.indexOf(",");
    return idx >= 0 ? dataUrl.slice(idx + 1) : "";
  }

  async function generateViaHfKontextBrowser(englishPrompt, referenceImageUrl, onSubStage) {
    const refUrl = String(referenceImageUrl || "").trim();
    const cleanPrompt = String(englishPrompt || "").trim().slice(0, 700);
    if (!refUrl || !cleanPrompt) return null;
    const host = "https://black-forest-labs-flux-1-kontext-dev.hf.space";
    onSubStage?.(18, "Сохраняю архитектуру по фото…", "Загружаю эталонное фото в FLUX.1 Kontext…");

    let refBlob = null;
    try {
      const resolvedRefUrl = await resolveDirectReferenceUrl(refUrl);
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 8000);
      try {
        const refRes = await fetch(resolvedRefUrl, { signal: ctrl.signal });
        const ct = (refRes.headers.get("content-type") || "").toLowerCase();
        if (refRes.ok && ct.startsWith("image/")) {
          const b = await refRes.blob();
          if (b.size > 512) refBlob = b;
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      return null;
    }
    if (!refBlob || typeof FormData === "undefined") return null;

    let uploadedPath = "";
    try {
      const form = new FormData();
      form.append("files", refBlob, "reference.jpg");
      const { response: upRes, data: upJson } = await fetchJsonWithTimeout(
        `${host}/gradio_api/upload`,
        { method: "POST", body: form },
        9000,
      );
      if (upRes.ok && Array.isArray(upJson) && typeof upJson[0] === "string" && upJson[0]) {
        uploadedPath = upJson[0];
      }
    } catch {
      return null;
    }
    if (!uploadedPath) return null;

    onSubStage?.(28, "Рисую по реальному фото…", "Модель: FLUX.1 Kontext (архитектура без искажений)…");
    const fileData = {
      path: uploadedPath,
      url: `${host}/gradio_api/file=${uploadedPath.replace(/^\/+/, "")}`,
      orig_name: "reference.jpg",
      mime_type: refBlob.type || "image/jpeg",
      meta: { _type: "gradio.FileData" },
    };
    const editInstruction =
      `Keep the exact real-world Belarusian building, facade proportions, towers, arches, roof shapes and architectural details from this photo without distorting or inventing fantasy architecture; only transform atmosphere/lighting/weather/artistic finish: ${cleanPrompt}`;

    try {
      const { response: submitRes, data: postJson } = await fetchJsonWithTimeout(
        `${host}/gradio_api/call/infer`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify({ data: [fileData, editInstruction.slice(0, 900), 0, true, 2.5, 20] }),
        },
        6000,
      );
      const eventId = postJson?.event_id;
      if (!submitRes.ok || !eventId) return null;

      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 16000);
      let rawSse = "";
      try {
        const sseRes = await fetch(`${host}/gradio_api/call/infer/${encodeURIComponent(eventId)}`, {
          headers: { Accept: "text/event-stream" },
          signal: ctrl.signal,
        });
        if (!sseRes.ok) return null;
        rawSse = await sseRes.text();
      } finally {
        clearTimeout(timer);
      }

      const events = parseGradioSseEvents(rawSse);
      if (events.some((ev) => ev.event === "error")) return null;
      const completeEv = [...events].reverse().find((ev) => ev.event === "complete");
      const first = Array.isArray(completeEv?.data) ? completeEv.data[0] : completeEv?.data;
      const imgObj = first && typeof first === "object" ? (Array.isArray(first) ? first[0] : first) : null;
      const fileObj = imgObj?.image && typeof imgObj.image === "object" ? imgObj.image : imgObj;
      const imgUrl = fileObj?.url || (fileObj?.path ? `${host}/gradio_api/file=${String(fileObj.path).replace(/^\/+/, "")}` : "");
      if (!imgUrl) return null;

      const imgCtrl = new AbortController();
      const imgTimer = setTimeout(() => imgCtrl.abort(), 10000);
      try {
        const imgRes = await fetch(imgUrl, { signal: imgCtrl.signal });
        const ct = (imgRes.headers.get("content-type") || "image/png").split(";")[0].trim();
        if (imgRes.ok && ct.startsWith("image/")) {
          const outBlob = await imgRes.blob();
          if (outBlob.size > 1024) {
            return {
              imageUrl: await blobToDataUrl(outBlob),
              mimeType: ct,
              modelUsed: "FLUX.1 Kontext · по фото",
              usedReferencePhoto: true,
            };
          }
        }
      } finally {
        clearTimeout(imgTimer);
      }
    } catch {
      return null;
    }
    return null;
  }

  async function generateViaAiHordeFast(englishPrompt, onSubStage, referenceImageUrl = "", { lightweightMode = false } = {}) {
    let sourceImageBase64 = "";
    if (referenceImageUrl) {
      try {
        const resolvedRefUrl = await resolveDirectReferenceUrl(referenceImageUrl);
        const refCtrl = new AbortController();
        const refTimer = setTimeout(() => refCtrl.abort(), 6000);
        try {
          const refRes = await fetch(resolvedRefUrl, { signal: refCtrl.signal });
          const ct = (refRes.headers.get("content-type") || "").toLowerCase();
          if (refRes.ok && ct.startsWith("image/")) {
            const refBlob = await refRes.blob();
            if (refBlob.size > 512 && refBlob.size <= 3 * 1024 * 1024) {
              sourceImageBase64 = await blobToRawBase64(refBlob);
            }
          }
        } finally {
          clearTimeout(refTimer);
        }
      } catch {
        sourceImageBase64 = "";
      }
    }

    onSubStage?.(
      84,
      "Резервный рендер AI Horde…",
      sourceImageBase64
        ? "Перерисовываю по эталонному фото на GPU AI Horde…"
        : "Отправляю задачу свободным GPU-воркерам…",
    );
    const bodyPayload = {
      prompt: englishPrompt.slice(0, 800),
      models: HORDE_FAST_MODELS,
      params: {
        sampler_name: "k_euler_a",
        width: 512,
        height: 384,
        steps: lightweightMode ? 8 : 14,
        cfg_scale: 7,
        n: 1,
        ...(sourceImageBase64 ? { denoising_strength: 0.42 } : {}),
      },
      ...(sourceImageBase64 ? { source_image: sourceImageBase64, source_processing: "img2img" } : {}),
      nsfw: false,
      censor_nsfw: true,
      trusted_workers: false,
      r2: true,
    };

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
        body: JSON.stringify(bodyPayload),
      },
      10000,
    );
    if (!submitRes.ok || !queued?.id) return null;

    for (let attempt = 0; attempt < 9; attempt += 1) {
      await new Promise((r) => setTimeout(r, 3500));
      const { response: statusRes, data: statusData } = await fetchJsonWithTimeout(
        `https://stablehorde.net/api/v2/generate/status/${encodeURIComponent(queued.id)}`,
        { headers: { Accept: "application/json", "Client-Agent": "BelarusTravelGuide:1.0:web" } },
        8000,
      );
      if (!statusRes.ok) continue;
      if (statusData?.faulted) break;
      const qPos = Number(statusData?.queue_position);
      const waitTime = Number(statusData?.wait_time);
      if (!statusData?.done) {
        const waitSec = Number.isFinite(waitTime) && waitTime > 0 ? Math.round(waitTime) : null;
        const qMsg = Number.isFinite(qPos) && qPos > 0
          ? `Очередь AI Horde: #${qPos}${waitSec ? ` (~${waitSec} с)` : ""}…`
          : "AI Horde: рендер кадра на GPU…";
        onSubStage?.(Math.min(95, 86 + attempt), "Финальная проявка…", qMsg, waitSec ? Math.max(6000, waitSec * 1000 + 3000) : 13000, waitSec);
      }
      const gen = statusData?.generations?.[0];
      if (statusData?.done && gen?.img) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 12000);
        try {
          const imgRes = await fetch(gen.img, { signal: ctrl.signal });
          if (imgRes.ok) {
            const blob = await imgRes.blob();
            if (blob.size > 512) {
              const labelBase = gen.model || "AI Horde";
              return {
                imageUrl: await blobToDataUrl(blob),
                mimeType: blob.type || "image/webp",
                modelUsed: sourceImageBase64 ? `${labelBase} · по фото` : labelBase,
                usedReferencePhoto: Boolean(sourceImageBase64),
              };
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

  function ensureGptVisualStyles() {
    if (typeof document === "undefined" || typeof document.createElement !== "function" || !document.head) return;
    if (document.getElementById("alice-gpt-ux-style")) return;
    const style = document.createElement("style");
    style.id = "alice-gpt-ux-style";
    style.textContent = `
      @keyframes gptAuroraDriftA {
        0%, 100% { transform: translate(-8%, -6%) scale(1); }
        50% { transform: translate(12%, 10%) scale(1.16); }
      }
      @keyframes gptAuroraDriftB {
        0%, 100% { transform: translate(10%, 8%) scale(1.06); }
        50% { transform: translate(-12%, -10%) scale(0.92); }
      }
      @keyframes gptShimmerSweep {
        0% { transform: translateX(-110%); }
        100% { transform: translateX(120%); }
      }
      @keyframes gptPulseOrb {
        0%, 100% { transform: scale(0.88); opacity: 0.65; }
        50% { transform: scale(1.14); opacity: 1; }
      }
      @keyframes gptBounceDot {
        0%, 80%, 100% { transform: translateY(0); opacity: 0.45; }
        40% { transform: translateY(-4px); opacity: 1; }
      }
      @keyframes gptFocusReveal {
        0% { filter: blur(22px) saturate(1.15); transform: scale(1.035); opacity: 0.72; }
        55% { filter: blur(6px) saturate(1.05); transform: scale(1.008); opacity: 0.96; }
        100% { filter: blur(0px) saturate(1); transform: scale(1); opacity: 1; }
      }
      .gpt-img-stage {
        position: relative;
        width: 100%;
        aspect-ratio: 4 / 3;
        min-height: 176px;
        border-radius: 12px;
        overflow: hidden;
        background: linear-gradient(135deg, #f3ebdd 0%, #e8dcc8 50%, #dfd2bc 100%);
        border: 1px solid rgba(113, 55, 19, 0.16);
        box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.55);
        display: flex;
        flex-direction: column;
        justify-content: flex-end;
        margin-top: 6px;
      }
      #bison-artwork.gpt-artwork-generating {
        position: relative;
        min-height: 220px;
      }
      #bison-artwork .gpt-artwork-overlay {
        position: absolute;
        inset: 0;
        z-index: 4;
        margin-top: 0;
        aspect-ratio: auto;
        min-height: 100%;
        border-radius: inherit;
      }
      .gpt-stage-aurora-a,
      .gpt-stage-aurora-b {
        position: absolute;
        inset: -25%;
        border-radius: 50%;
        filter: blur(34px);
        pointer-events: none;
      }
      .gpt-stage-aurora-a {
        background: radial-gradient(circle at 35% 35%, rgba(217, 138, 60, 0.52), rgba(168, 78, 36, 0.24) 55%, transparent 72%);
        animation: gptAuroraDriftA 6.5s ease-in-out infinite;
      }
      .gpt-stage-aurora-b {
        background: radial-gradient(circle at 68% 65%, rgba(72, 132, 98, 0.44), rgba(196, 152, 86, 0.28) 55%, transparent 74%);
        animation: gptAuroraDriftB 7.8s ease-in-out infinite;
      }
      .gpt-stage-frost {
        position: absolute;
        inset: 0;
        backdrop-filter: blur(18px);
        -webkit-backdrop-filter: blur(18px);
        background: rgba(252, 248, 240, 0.22);
        pointer-events: none;
      }
      .gpt-stage-shimmer {
        position: absolute;
        inset: 0;
        background: linear-gradient(108deg, transparent 30%, rgba(255, 255, 255, 0.45) 50%, transparent 70%);
        animation: gptShimmerSweep 2.4s cubic-bezier(0.4, 0, 0.2, 1) infinite;
        pointer-events: none;
      }
      .gpt-stage-hud {
        position: relative;
        z-index: 2;
        margin: 10px;
        padding: 9px 11px;
        border-radius: 10px;
        background: rgba(28, 24, 20, 0.78);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: #fcf8f0;
        font-size: 12px;
        line-height: 1.35;
        text-align: left;
        overflow-wrap: break-word;
        word-break: normal;
        box-sizing: border-box;
      }
      .gpt-stage-row {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        gap: 3px;
        min-width: 0;
      }
      .gpt-stage-title {
        display: flex;
        align-items: flex-start;
        gap: 7px;
        width: 100%;
        min-width: 0;
        font-weight: 600;
        overflow-wrap: break-word;
        word-break: normal;
      }
      .gpt-stage-orb {
        width: 8px;
        height: 8px;
        margin-top: 4px;
        border-radius: 999px;
        background: #f5b971;
        box-shadow: 0 0 8px rgba(245, 185, 113, 0.8);
        animation: gptPulseOrb 1.35s ease-in-out infinite;
        flex-shrink: 0;
      }
      .gpt-stage-pct {
        font-variant-numeric: tabular-nums;
        opacity: 0.92;
        font-size: 11px;
        white-space: nowrap;
      }
      .gpt-stage-sub {
        margin-top: 4px;
        font-size: 11px;
        line-height: 1.35;
        opacity: 0.88;
        overflow-wrap: break-word;
        word-break: normal;
      }
      .gpt-stage-track {
        margin-top: 6px;
        height: 3px;
        width: 100%;
        border-radius: 999px;
        background: rgba(255, 255, 255, 0.18);
        overflow: hidden;
      }
      .gpt-stage-fill {
        height: 100%;
        width: 8%;
        border-radius: 999px;
        background: linear-gradient(90deg, #f3b868, #ffe5b8);
        transition: width 0.45s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .gpt-img-reveal {
        animation: gptFocusReveal 0.85s cubic-bezier(0.22, 1, 0.36, 1) both;
      }
      .gpt-thinking-wrap {
        display: inline-flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 7px;
        padding: 4px 0;
        color: inherit;
      }
      .gpt-thinking-orb {
        width: 9px;
        height: 9px;
        border-radius: 999px;
        background: #8b2e1f;
        animation: gptPulseOrb 1.15s ease-in-out infinite;
        flex-shrink: 0;
      }
      .gpt-thinking-dots {
        display: inline-flex;
        align-items: center;
        gap: 3px;
      }
      .gpt-thinking-dots span {
        width: 4px;
        height: 4px;
        border-radius: 999px;
        background: currentColor;
        opacity: 0.65;
        animation: gptBounceDot 1.1s infinite ease-in-out;
      }
      .gpt-thinking-dots span:nth-child(2) { animation-delay: 0.16s; }
      .gpt-thinking-dots span:nth-child(3) { animation-delay: 0.32s; }
      .gpt-thinking-step {
        font-size: 0.86em;
        opacity: 0.82;
        font-variant-numeric: tabular-nums;
      }
      .gpt-stream-cursor {
        display: inline-block;
        width: 7px;
        height: 7px;
        margin-left: 4px;
        border-radius: 999px;
        background: #8b2e1f;
        vertical-align: middle;
        animation: gptPulseOrb 0.8s ease-in-out infinite;
      }
    `;
    document.head.appendChild(style);
  }

  function createStageCardElement(overlayClass = "") {
    const stage = document.createElement("div");
    stage.className = overlayClass ? `gpt-img-stage ${overlayClass}` : "gpt-img-stage";

    const auroraA = document.createElement("div");
    auroraA.className = "gpt-stage-aurora-a";
    const auroraB = document.createElement("div");
    auroraB.className = "gpt-stage-aurora-b";
    const frost = document.createElement("div");
    frost.className = "gpt-stage-frost";
    const shimmer = document.createElement("div");
    shimmer.className = "gpt-stage-shimmer";

    const hud = document.createElement("div");
    hud.className = "gpt-stage-hud";
    const row = document.createElement("div");
    row.className = "gpt-stage-row";

    const titleWrap = document.createElement("span");
    titleWrap.className = "gpt-stage-title";
    const orb = document.createElement("span");
    orb.className = "gpt-stage-orb";
    const titleText = document.createElement("span");
    titleText.textContent = "Создаю изображение…";
    titleWrap.append(orb, titleText);

    const pct = document.createElement("span");
    pct.className = "gpt-stage-pct";
    pct.textContent = "8% · 0 с";
    row.append(titleWrap, pct);

    const sub = document.createElement("div");
    sub.className = "gpt-stage-sub";
    sub.textContent = "Подбираю сцену и эталонное фото…";

    const track = document.createElement("div");
    track.className = "gpt-stage-track";
    const fill = document.createElement("div");
    fill.className = "gpt-stage-fill";
    track.append(fill);

    hud.append(row, sub, track);
    stage.append(auroraA, auroraB, frost, shimmer, hud);
    return { stage, titleText, pct, sub, fill };
  }

  function startBrowserImageStageUi() {
    if (typeof document === "undefined" || typeof document.querySelector !== "function") {
      return { setRange: () => {}, setStage: () => {}, finish: () => {} };
    }
    ensureGptVisualStyles();
    const views = [];

    const pendingChatBubble = document.querySelector(".guide-chat-log .guide-chat-message.alice:last-child");
    if (pendingChatBubble && /созда[её]т|подбирает сцену/i.test(pendingChatBubble.textContent || "")) {
      pendingChatBubble.classList.add("gpt-stage-bubble");
      const p = pendingChatBubble.querySelector("p");
      if (p) p.textContent = "";
      const card = createStageCardElement("");
      pendingChatBubble.appendChild(card.stage);
      views.push(card);
      const chatLog = typeof pendingChatBubble.closest === "function" ? pendingChatBubble.closest(".guide-chat-log") : null;
      if (chatLog) {
        chatLog.scrollTop = chatLog.scrollHeight;
        if (typeof requestAnimationFrame === "function") {
          requestAnimationFrame(() => {
            chatLog.scrollTop = chatLog.scrollHeight;
          });
        }
      }
    }

    const artwork = document.getElementById("bison-artwork");
    if (artwork) {
      artwork.querySelectorAll(".gpt-artwork-overlay").forEach((n) => n.remove());
      artwork.classList.add("gpt-artwork-generating");
      const card = createStageCardElement("gpt-artwork-overlay");
      artwork.appendChild(card.stage);
      views.push(card);
    }

    const bisonAnswer = document.getElementById("bison-answer");
    const hasBisonPending = Boolean(bisonAnswer && /созда[её]т|рису/i.test(bisonAnswer.textContent || ""));
    if (hasBisonPending && bisonAnswer) {
      bisonAnswer.textContent = "Алиса проявляет изображение…";
    }

    const startedAt = Date.now();
    let stageStartedAt = startedAt;
    let minPct = 8;
    let capPct = 38;
    let stageEtaMs = 8500;
    let queueWaitSec = null;
    let shownPct = 8;
    let currentTitle = "Создаю изображение…";
    let currentSub = "Подбираю сцену и эталонное фото…";

    const renderTick = (forcePct = null) => {
      const now = Date.now();
      const totalSec = Math.max(0, Math.floor((now - startedAt) / 1000));
      const stageMs = Math.max(0, now - stageStartedAt);
      const tauSec = Math.max(1.2, stageEtaMs / 1720);
      const curvePct = Math.round(minPct + (capPct - minPct) * (1 - Math.exp(-(stageMs / 1000) / tauSec)));
      const targetPct = forcePct !== null ? forcePct : Math.max(shownPct, Math.min(capPct, curvePct));
      shownPct = targetPct;
      let etaLabel = "";
      if (shownPct < 100) {
        if (queueWaitSec !== null && queueWaitSec > 0) {
          etaLabel = ` · ~${queueWaitSec} с`;
        } else {
          const remMs = stageEtaMs - stageMs;
          etaLabel = remMs > 800 ? ` · ~${Math.ceil(remMs / 1000)} с` : " · почти готово";
        }
      }
      views.forEach((v) => {
        v.titleText.textContent = currentTitle;
        v.pct.textContent = `${shownPct}% · ${totalSec} с${etaLabel}`;
        v.sub.textContent = currentSub;
        v.fill.style.width = `${shownPct}%`;
      });
    };

    const timer = views.length ? setInterval(() => renderTick(), 500) : null;
    renderTick();

    return {
      setRange: (nextMin, nextCap, titleVal, subVal, etaMsVal = null, waitSecVal = null) => {
        const nextTitle = titleVal || currentTitle;
        const stageChanged = nextTitle !== currentTitle || (etaMsVal && etaMsVal !== stageEtaMs);
        minPct = Math.max(shownPct, nextMin);
        capPct = Math.max(minPct, nextCap);
        if (stageChanged || Number(nextMin) > minPct) stageStartedAt = Date.now();
        if (etaMsVal && Number.isFinite(Number(etaMsVal))) stageEtaMs = Math.max(1500, Number(etaMsVal));
        queueWaitSec = waitSecVal !== undefined ? waitSecVal : null;
        if (titleVal) currentTitle = titleVal;
        if (subVal) currentSub = subVal;
        renderTick();
      },
      setStage: (pctVal, titleVal, subVal) => {
        minPct = Math.max(shownPct, pctVal);
        capPct = Math.max(minPct, pctVal);
        queueWaitSec = null;
        if (titleVal) currentTitle = titleVal;
        if (subVal) currentSub = subVal;
        renderTick(pctVal);
      },
      finish: (success) => {
        if (timer) clearInterval(timer);
        if (artwork) {
          artwork.classList.remove("gpt-artwork-generating");
          artwork.querySelectorAll(".gpt-artwork-overlay").forEach((n) => n.remove());
        }
        if (success) {
          const artImg = document.getElementById("bison-artwork-image");
          if (artImg) {
            artImg.classList.remove("gpt-img-reveal");
            void artImg.offsetWidth;
            artImg.classList.add("gpt-img-reveal");
          }
          const chatLog = document.querySelector(".guide-chat-log");
          if (chatLog && typeof MutationObserver === "function") {
            const obs = new MutationObserver((muts) => {
              for (const m of muts) {
                for (const node of m.addedNodes) {
                  if (node && node.nodeType === 1) {
                    const img = node.matches?.("img") ? node : node.querySelector?.("img");
                    if (img) {
                      img.classList.add("gpt-img-reveal");
                      obs.disconnect();
                      return;
                    }
                  }
                }
              }
            });
            obs.observe(chatLog, { childList: true, subtree: true });
            setTimeout(() => obs.disconnect(), 1600);
          }
        }
      },
    };
  }

  function startBrowserThinkingUi() {
    if (typeof document === "undefined" || typeof document.querySelector !== "function") {
      return { finish: () => {} };
    }
    ensureGptVisualStyles();

    const makeThinkingNode = (stepText) => {
      const wrap = document.createElement("span");
      wrap.className = "gpt-thinking-wrap";
      const orb = document.createElement("span");
      orb.className = "gpt-thinking-orb";
      const label = document.createElement("strong");
      label.textContent = "Алиса думает";
      const dots = document.createElement("span");
      dots.className = "gpt-thinking-dots";
      dots.append(document.createElement("span"), document.createElement("span"), document.createElement("span"));
      const step = document.createElement("span");
      step.className = "gpt-thinking-step";
      step.textContent = stepText;
      wrap.append(orb, label, dots, step);
      return { wrap, step };
    };

    const stepNodes = [];
    const pendingChatBubble = document.querySelector(".guide-chat-log .guide-chat-message.alice:last-child p");
    if (pendingChatBubble && /думаю/i.test(pendingChatBubble.textContent || "")) {
      const node = makeThinkingNode("Изучаю вопрос… · 0 с");
      pendingChatBubble.replaceChildren(node.wrap);
      stepNodes.push(node.step);
    }

    const bisonAnswer = document.getElementById("bison-answer");
    if (bisonAnswer && /ищет ответ/i.test(bisonAnswer.textContent || "")) {
      const node = makeThinkingNode("Изучаю вопрос… · 0 с");
      bisonAnswer.replaceChildren(node.wrap);
      stepNodes.push(node.step);
    }

    const startedAt = Date.now();
    const stepLabels = ["Изучаю вопрос…", "Сверяюсь с картой и фактами…", "Формулирую ответ…"];
    const timer = stepNodes.length
      ? setInterval(() => {
          const sec = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
          const label = stepLabels[Math.floor(sec / 2) % stepLabels.length];
          stepNodes.forEach((s) => {
            s.textContent = `${label} · ${sec} с`;
          });
        }, 1000)
      : null;

    const streamRevealElement = (el, fullText, scrollBox = null) => {
      if (!el || !fullText || fullText.length < 16) return;
      const words = fullText.split(/(\s+)/);
      const total = words.length;
      if (total < 6) return;
      const stepWords = Math.max(2, Math.ceil(total / 22));
      let cursorIdx = Math.min(total, Math.max(3, stepWords));

      const renderFrame = () => {
        const chunk = words.slice(0, cursorIdx).join("");
        el.textContent = chunk;
        if (cursorIdx < total) {
          const cursor = document.createElement("span");
          cursor.className = "gpt-stream-cursor";
          cursor.setAttribute("aria-hidden", "true");
          el.appendChild(cursor);
        }
        if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;
      };

      renderFrame();
      const sTimer = setInterval(() => {
        cursorIdx = Math.min(total, cursorIdx + stepWords);
        if (cursorIdx >= total) {
          clearInterval(sTimer);
          el.textContent = fullText;
          if (scrollBox) scrollBox.scrollTop = scrollBox.scrollHeight;
        } else {
          renderFrame();
        }
      }, 28);
    };

    return {
      finish: (replyText) => {
        if (timer) clearInterval(timer);
        if (!replyText || typeof MutationObserver !== "function") return;
        const chatLog = document.querySelector(".guide-chat-log");
        if (chatLog) {
          const chatObs = new MutationObserver((muts) => {
            for (const m of muts) {
              for (const node of m.addedNodes) {
                if (node && node.nodeType === 1 && node.classList?.contains("alice")) {
                  const p = node.querySelector?.("p");
                  if (p && p.textContent === replyText) {
                    chatObs.disconnect();
                    streamRevealElement(p, replyText, chatLog);
                    return;
                  }
                }
              }
            }
          });
          chatObs.observe(chatLog, { childList: true });
          setTimeout(() => chatObs.disconnect(), 900);
        }
        if (bisonAnswer) {
          const bisonObs = new MutationObserver(() => {
            if (bisonAnswer.textContent === replyText) {
              bisonObs.disconnect();
              streamRevealElement(bisonAnswer, replyText, null);
            }
          });
          bisonObs.observe(bisonAnswer, { childList: true, characterData: true, subtree: true });
          setTimeout(() => bisonObs.disconnect(), 900);
        }
      },
    };
  }

  window.askAliceWithGemini = async function (text) {
    const prompt = typeof text === "string" ? text.trim() : "";
    if (!prompt) throw new Error("Напиши вопрос Алисе.");
    const langInfo = getActiveSiteLanguageInfo();
    const langCode = String(langInfo.code || "ru").trim() || "ru";
    const langPrefix =
      langCode === "ru"
        ? ""
        : langCode === "be"
          ? "Адказвай выключна на беларускай мове, плаўнымі і натуральнымі фразамі без складаных скарачэнняў і рэдкіх архаізмаў, каб тэкст добра гучаў у агучцы (нават калі кантэкст на рускай мове). "
          : `Reply strictly and completely in ${langInfo.enName || langCode} (${langCode}), translating any Russian context. `;
    const hfPrompt = (langPrefix && !prompt.startsWith("Answer in ") && !prompt.startsWith("Reply strictly") && !prompt.startsWith("Адказвай"))
      ? `${langPrefix}${prompt}`.slice(0, 1380)
      : prompt.slice(0, 1380);
    const thinkingUi = startBrowserThinkingUi();
    try {
      const result = await callPrimaryEndpoint(
        { mode: "chat", prompt: prompt.slice(0, 1380), lang: langCode, langName: langInfo.enName },
        CHAT_TIMEOUT_MS,
      );
      const cleanedText = stripModelThought(result?.text);
      if (cleanedText) {
        thinkingUi.finish(cleanedText);
        return cleanedText;
      }
      throw new Error("Алиса не вернула ответ.");
    } catch (cfError) {
      const hfText = await askViaHfSpacesBrowser(hfPrompt.slice(0, 800)).catch(() => "");
      const cleanedHf = stripModelThought(hfText);
      if (cleanedHf) {
        thinkingUi.finish(cleanedHf);
        return cleanedHf;
      }
      const wikiText = await searchWikipediaFallback(prompt).catch(() => "");
      if (wikiText) {
        let finalWiki = wikiText;
        if (langCode !== "ru" && typeof window.__belarusI18n?.translateTextAsync === "function") {
          finalWiki = await window.__belarusI18n.translateTextAsync(wikiText, langCode).catch(() => wikiText);
        }
        thinkingUi.finish(finalWiki);
        return finalWiki;
      }
      thinkingUi.finish("");
      throw cfError;
    }
  };

  window.getLastAliceImageMeta = function () {
    return typeof window !== "undefined" ? window.LAST_ALICE_IMAGE_META || null : null;
  };

  window.switchPuterAccountForBrowser = async function () {
    const puter = await loadPuterSdk();
    if (!puter?.auth) {
      throw new Error("Сервис Puter сейчас недоступен.");
    }
    if (typeof puter.auth.signOut === "function") {
      await puter.auth.signOut().catch(() => {});
    }
    exhaustedPuterToken = "";
    puterQuotaExhaustedUntil = 0;
    if (typeof puter.auth.signIn === "function") {
      await puter.auth.signIn();
    }
    const signedIn = Boolean(puter.auth.isSignedIn?.());
    if (signedIn) {
      setPuterCooldownUntil(0);
      setDrawEngineMode("puter");
      setAliceLightweightMode(false);
    }
    const userInfo =
      signedIn && typeof puter.auth.getUser === "function"
        ? await puter.auth.getUser().catch(() => null)
        : null;
    return {
      signedIn,
      username: String(userInfo?.username || "").trim(),
    };
  };

  const PUTER_TTS_LOCALE_VOICE = {
    ru: { language: "ru-RU", voice: "Tatyana", engine: "neural" },
    en: { language: "en-US", voice: "Joanna", engine: "neural" },
    pl: { language: "pl-PL", voice: "Ewa", engine: "neural" },
    de: { language: "de-DE", voice: "Vicki", engine: "neural" },
    fr: { language: "fr-FR", voice: "Celine", engine: "neural" },
    es: { language: "es-ES", voice: "Lucia", engine: "neural" },
    it: { language: "it-IT", voice: "Carla", engine: "neural" },
    pt: { language: "pt-PT", voice: "Ines", engine: "neural" },
    nl: { language: "nl-NL", voice: "Lotte", engine: "neural" },
    tr: { language: "tr-TR", voice: "Filiz", engine: "standard" },
    ar: { language: "arb", voice: "Zeina", engine: "standard" },
    "zh-cn": { language: "cmn-CN", voice: "Zhiyu", engine: "neural" },
    "zh-tw": { language: "cmn-CN", voice: "Zhiyu", engine: "neural" },
    zh: { language: "cmn-CN", voice: "Zhiyu", engine: "neural" },
    ja: { language: "ja-JP", voice: "Mizuki", engine: "neural" },
    ko: { language: "ko-KR", voice: "Seoyeon", engine: "neural" },
    sv: { language: "sv-SE", voice: "Astrid", engine: "neural" },
    da: { language: "da-DK", voice: "Naja", engine: "neural" },
    no: { language: "nb-NO", voice: "Liv", engine: "neural" },
    ro: { language: "ro-RO", voice: "Carmen", engine: "standard" },
    hi: { language: "hi-IN", voice: "Aditi", engine: "standard" },
    cy: { language: "cy-GB", voice: "Gwyneth", engine: "standard" },
    is: { language: "is-IS", voice: "Dora", engine: "standard" },
    ca: { language: "ca-ES", voice: "Arlet", engine: "neural" },
    fi: { language: "fi-FI", voice: "Suvi", engine: "neural" },
  };

  window.puterSpeakRussian = async function (text, langOverride = "") {
    const clean = String(text || "").trim().slice(0, 1200);
    if (!clean) return null;
    const puter = await loadPuterSdk();
    if (!puter?.auth?.isSignedIn?.() || typeof puter?.ai?.txt2speech !== "function") {
      return null;
    }
    const rawCode = String(langOverride || getActiveSiteLanguageInfo().code || "ru").trim().toLowerCase();
    const baseCode = rawCode.split("-")[0];
    const spec = PUTER_TTS_LOCALE_VOICE[rawCode] || PUTER_TTS_LOCALE_VOICE[baseCode] || null;
    if (!spec) {
      // Allow browser system voice / Worker TTS to handle languages without a matching Puter voice (e.g. be, uk, ka)
      return null;
    }
    return await puter.ai.txt2speech(clean, {
      voice: spec.voice,
      engine: spec.engine || "neural",
      language: spec.language,
    });
  };

  const RESOLVED_WIKIMEDIA_URL_CACHE = new Map();

  async function resolveDirectReferenceUrl(rawUrl) {
    const cleanUrl = String(rawUrl || "").trim();
    if (!cleanUrl) return "";
    if (RESOLVED_WIKIMEDIA_URL_CACHE.has(cleanUrl)) return RESOLVED_WIKIMEDIA_URL_CACHE.get(cleanUrl);
    const match = cleanUrl.match(/^https:\/\/commons\.wikimedia\.org\/wiki\/Special:FilePath\/([^?#]+)/i);
    if (!match) return cleanUrl;
    let fileName = match[1];
    try {
      fileName = decodeURIComponent(fileName);
    } catch {}
    try {
      const apiUrl =
        `https://commons.wikimedia.org/w/api.php?action=query&titles=${encodeURIComponent(`File:${fileName}`)}` +
        `&prop=imageinfo&iiprop=url&iiurlwidth=768&format=json&origin=*`;
      const { response, data } = await fetchJsonWithTimeout(apiUrl, { headers: { Accept: "application/json" } }, 5500);
      if (response.ok && data?.query?.pages) {
        const firstPage = Object.values(data.query.pages)[0];
        const info = Array.isArray(firstPage?.imageinfo) ? firstPage.imageinfo[0] : null;
        const resolved = info?.thumburl || info?.url || "";
        if (resolved && /^https:\/\//i.test(resolved)) {
          RESOLVED_WIKIMEDIA_URL_CACHE.set(cleanUrl, resolved);
          return resolved;
        }
      }
    } catch {}
    return cleanUrl;
  }

  async function loadCorsSafePhotoDataUrl(referenceImageUrl) {
    const cleanUrl = String(referenceImageUrl || "").trim();
    if (!cleanUrl) return "";
    const directUrl = await resolveDirectReferenceUrl(cleanUrl);
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 7500);
      try {
        const res = await fetch(directUrl, { mode: "cors", signal: ctrl.signal });
        if (res.ok) {
          const blob = await res.blob();
          if (blob.size > 512) return await blobToDataUrl(blob);
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {}
    try {
      const workerRef = await callPrimaryEndpoint({ mode: "ref-photo", url: cleanUrl }, 8000);
      if (typeof workerRef?.dataUrl === "string" && workerRef.dataUrl.startsWith("data:image/")) {
        return workerRef.dataUrl;
      }
    } catch {}
    return directUrl || cleanUrl;
  }

  async function generateInstantPhotoPostcard(cleanRequest, matchedPlace, referenceImageUrl, styleHint = "") {
    if (typeof document === "undefined" || typeof Image === "undefined") return null;
    const src = await loadCorsSafePhotoDataUrl(referenceImageUrl);
    if (!src) return null;

    const imgEl = await new Promise((resolve) => {
      const im = new Image();
      if (!src.startsWith("data:")) im.crossOrigin = "anonymous";
      const timer = setTimeout(() => resolve(null), 9000);
      im.onload = () => {
        clearTimeout(timer);
        resolve(im.naturalWidth > 0 ? im : null);
      };
      im.onerror = () => {
        clearTimeout(timer);
        resolve(null);
      };
      im.src = src;
    });
    if (!imgEl) return null;

    const width = 1024;
    const height = 768;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const hint = `${styleHint} ${cleanRequest}`.toLocaleLowerCase("ru-RU");
    const isWinter = /зим|снег|snow|winter|ине|frost/.test(hint);
    const isGolden = /золот|закат|рассвет|солн|golden|sunset/.test(hint);
    const isEngraving = /гравюр|старин|vintage|engraving|сепи|sepia/.test(hint);
    const isRain = /дожд|ноч|сумер|rain|twilight|вечер/.test(hint);
    const isWatercolor = /акварел|живопис|watercolor/.test(hint);

    ctx.fillStyle = "#1d120a";
    ctx.fillRect(0, 0, width, height);

    const scale = Math.max(width / imgEl.naturalWidth, height / imgEl.naturalHeight);
    const drawW = imgEl.naturalWidth * scale;
    const drawH = imgEl.naturalHeight * scale;
    const drawX = (width - drawW) / 2;
    const drawY = (height - drawH) / 2;

    if (isEngraving) {
      ctx.filter = "sepia(78%) contrast(122%) brightness(96%)";
    } else if (isWinter) {
      ctx.filter = "saturate(72%) brightness(106%) contrast(106%) hue-rotate(-8deg)";
    } else if (isGolden) {
      ctx.filter = "saturate(118%) contrast(108%) sepia(18%) brightness(103%)";
    } else if (isRain) {
      ctx.filter = "saturate(85%) contrast(112%) brightness(88%)";
    } else if (isWatercolor) {
      ctx.filter = "saturate(124%) contrast(94%) brightness(106%)";
    } else {
      ctx.filter = "saturate(108%) contrast(105%) brightness(102%)";
    }
    ctx.drawImage(imgEl, drawX, drawY, drawW, drawH);
    ctx.filter = "none";

    // Atmospheric tint & lighting wash
    if (isGolden) {
      const sun = ctx.createRadialGradient(width * 0.82, height * 0.16, 20, width * 0.72, height * 0.25, 580);
      sun.addColorStop(0, "rgba(255, 210, 120, 0.42)");
      sun.addColorStop(0.55, "rgba(232, 134, 48, 0.16)");
      sun.addColorStop(1, "rgba(64, 28, 8, 0.08)");
      ctx.fillStyle = sun;
      ctx.fillRect(0, 0, width, height);
    } else if (isWinter) {
      const frost = ctx.createLinearGradient(0, 0, 0, height);
      frost.addColorStop(0, "rgba(218, 238, 255, 0.24)");
      frost.addColorStop(1, "rgba(180, 215, 245, 0.16)");
      ctx.fillStyle = frost;
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
      for (let i = 0; i < 85; i += 1) {
        const x = ((i * 193) % width);
        const y = ((i * 131 + 29) % (height - 40));
        const r = (i % 3) + 1.2;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (isRain) {
      const dusk = ctx.createLinearGradient(0, 0, 0, height);
      dusk.addColorStop(0, "rgba(18, 32, 58, 0.34)");
      dusk.addColorStop(1, "rgba(44, 28, 18, 0.26)");
      ctx.fillStyle = dusk;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(220, 236, 255, 0.28)";
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 90; i += 1) {
        const x = (i * 179) % width;
        const y = (i * 97) % height;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - 6, y + 22);
        ctx.stroke();
      }
    } else if (isEngraving) {
      ctx.strokeStyle = "rgba(56, 32, 14, 0.10)";
      ctx.lineWidth = 1;
      for (let y = 0; y < height; y += 6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y + 3);
        ctx.stroke();
      }
    }

    // Soft vignette + crisp archival postcard border
    const vig = ctx.createRadialGradient(width / 2, height / 2, height * 0.28, width / 2, height / 2, width * 0.65);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, "rgba(24,13,5,0.42)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = "rgba(255, 244, 217, 0.85)";
    ctx.lineWidth = 12;
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.strokeStyle = "rgba(113, 55, 19, 0.55)";
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, width - 48, height - 48);

    // Architectural landmark badge
    const titleLabel = matchedPlace?.name || "Архитектура Беларуси";
    const subLabel = matchedPlace?.town ? `${matchedPlace.town} · Беларусь` : "Путеводитель по Беларуси";
    ctx.fillStyle = "rgba(38, 20, 8, 0.78)";
    ctx.fillRect(40, height - 102, 460, 62);
    ctx.strokeStyle = "rgba(248, 229, 191, 0.55)";
    ctx.lineWidth = 1;
    ctx.strokeRect(40, height - 102, 460, 62);

    ctx.fillStyle = "#fff4d9";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText(titleLabel.slice(0, 34), 56, height - 72);
    ctx.fillStyle = "#e6c387";
    ctx.font = "14px Georgia, serif";
    ctx.fillText(subLabel.slice(0, 48), 56, height - 50);

    try {
      const dataUrl = canvas.toDataURL("image/jpeg", 0.91);
      if (dataUrl && dataUrl.length > 2000) {
        return {
          imageUrl: dataUrl,
          mimeType: "image/jpeg",
          modelUsed: "Живая открытка (по фото · без лимита)",
          usedReferencePhoto: true,
        };
      }
    } catch {
      return null;
    }
    return null;
  }

  const LOCAL_IMAGE_CACHE_NAME = "alice-open-img-cache-v1";
  const MEMORY_IMAGE_CACHE = new Map();

  function buildLocalImageCacheKey(cleanRequest, matchedPlaceId, lightweightMode) {
    const normReq = String(cleanRequest || "")
      .toLocaleLowerCase("ru-RU")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 240);
    return `https://alice-local-cache.internal/v1/${lightweightMode ? "eco" : "std"}/${encodeURIComponent(matchedPlaceId || "free")}/${encodeURIComponent(normReq)}`;
  }

  async function readLocalImageCache(cacheUrlKey) {
    if (MEMORY_IMAGE_CACHE.has(cacheUrlKey)) {
      return { ...MEMORY_IMAGE_CACHE.get(cacheUrlKey) };
    }
    try {
      if (typeof caches !== "undefined" && typeof caches.open === "function") {
        const box = await caches.open(LOCAL_IMAGE_CACHE_NAME);
        const match = await box.match(cacheUrlKey);
        if (match?.ok) {
          const parsed = await match.json().catch(() => null);
          if (parsed?.imageUrl) {
            MEMORY_IMAGE_CACHE.set(cacheUrlKey, parsed);
            return { ...parsed };
          }
        }
      }
    } catch {}
    return null;
  }

  async function writeLocalImageCache(cacheUrlKey, payload) {
    if (!payload?.imageUrl || !String(payload.imageUrl).startsWith("data:image/")) return;
    const entry = {
      imageUrl: payload.imageUrl,
      mimeType: payload.mimeType || "image/png",
      modelUsed: String(payload.modelUsed || "Открытая модель"),
      usedReferencePhoto: Boolean(payload.usedReferencePhoto),
    };
    if (MEMORY_IMAGE_CACHE.size > 40) {
      const oldestKey = MEMORY_IMAGE_CACHE.keys().next().value;
      if (oldestKey) MEMORY_IMAGE_CACHE.delete(oldestKey);
    }
    MEMORY_IMAGE_CACHE.set(cacheUrlKey, entry);
    try {
      if (typeof caches !== "undefined" && typeof caches.open === "function" && typeof Response === "function") {
        const box = await caches.open(LOCAL_IMAGE_CACHE_NAME);
        await box.put(
          cacheUrlKey,
          new Response(JSON.stringify(entry), {
            headers: { "Content-Type": "application/json; charset=utf-8" },
          }),
        );
      }
    } catch {}
  }

  window.generateAliceImage = async function (request, options = {}) {
    const prompt = typeof request === "string" ? request.trim() : "";
    if (!prompt) throw new Error("Опиши, какое изображение нужно создать.");

    const cleanForMatch =
      prompt
        .replace(
          /^(?:алиса[,\s]+)?(?:сгенерируй|генерируй|сгенерировать|создай|нарисуй|изобрази|сделай|покажи)\s+(?:мне\s+)?(?:фото|картину|картинку|изображение|иллюстрацию|рисунок|открытку)?\s*/i,
          "",
        )
        .trim() || prompt;

    if (options?.mode === "instant-photo") {
      const stageUiInstant = startBrowserImageStageUi();
      const started = Date.now();
      let instantOk = false;
      try {
        stageUiInstant.setRange(25, 85, "Создаю открытку…", "Оформляю эталонное фото памятника без расхода квоты…", 2500);
        const mp = resolvePlaceCatalogMatch(cleanForMatch);
        let refUrl = mp ? commonsPhotoUrl(mp.photoFile, 768) : "";
        if (!mp) {
          const wikiRef = await lookupWikipediaReference(cleanForMatch);
          if (wikiRef?.photoUrl) refUrl = wikiRef.photoUrl;
        }
        const instantRes = refUrl ? await generateInstantPhotoPostcard(cleanForMatch, mp, refUrl, options?.styleLabel || "") : null;
        if (instantRes?.imageUrl) {
          stageUiInstant.setStage(100, "Готово!", "Открытка готова.");
          instantOk = true;
          const elapsedSec = Math.max(1, Math.round((Date.now() - started) / 1000));
          instantRes.elapsedSec = elapsedSec;
          if (typeof window !== "undefined") {
            window.LAST_ALICE_IMAGE_MODEL = instantRes.modelUsed;
            window.LAST_ALICE_IMAGE_META = {
              modelUsed: instantRes.modelUsed,
              promptModelUsed: "instant-photo",
              promptUsed: cleanForMatch,
              usedReferencePhoto: true,
              elapsedSec,
              at: new Date().toISOString(),
            };
          }
          return instantRes;
        }
      } finally {
        stageUiInstant.finish(instantOk);
      }
    }

    checkAndRecoverBrowserEngine();

    let engineMode = getDrawEngineMode();
    let preloadedPuter = null;

    if (!options?.lightweight && engineMode === "puter") {
      let authGate = { puter: null, checked: false, authorized: false };
      try {
        authGate = await ensurePuterAuthorizedForBrowser();
        preloadedPuter = authGate.puter || null;
      } catch {
        preloadedPuter = null;
      }
      if (!authGate.authorized) {
        const registeredNow = await showPuterRegistrationGateModal(preloadedPuter);
        if (!registeredNow) {
          throw new Error("Для первой генерации нужна регистрация в Puter.");
        }
        preloadedPuter = window.puter || preloadedPuter;
      }
      if (getPuterCooldownUntil() > Date.now()) {
        const cfActive = getUserCloudflareWorkerUrl();
        const cfCooldowns = getCfCooldownMap();
        if (cfActive && (!cfCooldowns[cfActive] || Number(cfCooldowns[cfActive]) <= Date.now())) {
          engineMode = "cf";
        } else {
          const pChoice = await showPuterLimitChoiceModal();
          if (pChoice.action === "switch_puter" && pChoice.signedIn) {
            preloadedPuter = window.puter || preloadedPuter;
            engineMode = "puter";
          } else if (pChoice.action === "connect_cf") {
            const cfConn = await openCloudflareConnectModal({
              reason: "Лимит Puter исчерпан. Подключи Cloudflare Worker (10 000 Neurons/день) — как только Puter восстановится, вернёмся автоматически.",
            });
            if (cfConn?.connected) {
              setDrawEngineMode("cf");
              engineMode = "cf";
            } else if (cfConn?.lightweight) {
              setDrawEngineMode("weak_free");
              engineMode = "weak_free";
            } else {
              throw new Error("Лимит Puter исчерпан. Переключи аккаунт Puter или подключи Cloudflare.");
            }
          } else {
            throw new Error("Лимит Puter исчерпан. Переключи аккаунт Puter или подключи Cloudflare.");
          }
        }
      }
    }

    const lightweightPref = Boolean(options?.lightweight || engineMode === "weak_free" || getAliceLightweightMode());
    const lightweightMode = Boolean(options?.lightweight ?? (engineMode === "weak_free" || (lightweightPref && engineMode !== "puter" && engineMode !== "cf")));

    const matchedPlace = resolvePlaceCatalogMatch(cleanForMatch);
    const localCacheKey = buildLocalImageCacheKey(cleanForMatch, matchedPlace?.id || "", lightweightMode);

    const genStartedAt = Date.now();
    const stageUi = startBrowserImageStageUi();
    let succeeded = false;
    try {
      const cleanRequest = cleanForMatch;

      if (!options?.fresh) {
        const localHit = await readLocalImageCache(localCacheKey);
        if (localHit?.imageUrl) {
          stageUi.setStage(100, "Готово!", "Открыто из локального кэша (0 квоты)…");
          succeeded = true;
          const outCached = {
            ...localHit,
            modelUsed: `${localHit.modelUsed || "Кэш"} (кэш)`,
            elapsedSec: 1,
          };
          if (typeof window !== "undefined") {
            window.LAST_ALICE_IMAGE_MODEL = outCached.modelUsed;
            window.LAST_ALICE_IMAGE_META = {
              modelUsed: outCached.modelUsed,
              promptModelUsed: "local-cache",
              promptUsed: cleanRequest,
              usedReferencePhoto: Boolean(outCached.usedReferencePhoto),
              elapsedSec: 1,
              at: new Date().toISOString(),
            };
          }
          return outCached;
        }
      }

      stageUi.setRange(8, 16, "Алиса + Gemini…", "Ищу эталонное фото и составляю точный английский промт…");
      let referenceImageUrl = matchedPlace ? commonsPhotoUrl(matchedPlace.photoFile, 768) : "";
      let factSummary = matchedPlace ? matchedPlace.fact : "";

      if (!matchedPlace) {
        const wikiRef = await lookupWikipediaReference(cleanRequest);
        if (wikiRef?.photoUrl) referenceImageUrl = wikiRef.photoUrl;
        if (wikiRef?.summary) factSummary = wikiRef.summary;
      }

      let prepared = buildFastEnglishPrompt(cleanRequest, matchedPlace);
      let promptModelUsed = prepared.isEnglish ? "catalog-en" : "raw";

      // 0. Route through Gemini prompt proxy only when NOT in weak_free mode (strictly skip CF in weak_free)
      if (engineMode !== "weak_free") {
        try {
          const geminiPromptRes = await callPrimaryEndpoint(
            {
              mode: "prompt",
              prompt: cleanRequest.slice(0, 1200),
              rawRussian: cleanRequest.slice(0, 800),
              ...(referenceImageUrl ? { referenceImageUrl } : {}),
              ...(factSummary ? { factSummary: factSummary.slice(0, 400) } : {}),
            },
            8000,
          );
          const gPrompt = typeof geminiPromptRes?.prompt === "string" ? geminiPromptRes.prompt.trim() : "";
          if (gPrompt && /[a-zA-Z]{6,}/.test(gPrompt) && !/[\u0400-\u04FF]{4,}/.test(gPrompt)) {
            prepared = { prompt: gPrompt, isEnglish: true };
            promptModelUsed = geminiPromptRes.modelUsed || "gemini-2.5-flash";
          }
        } catch {
          // Worker unavailable / localhost CORS — fall through to browser LLM / fast dictionary
        }
      }

      if (!prepared.isEnglish) {
        try {
          const translated = await askViaHfSpacesBrowser(
            `Translate and expand this Russian image request into ONE crisp 30-50 word English prompt for image generation, ending with 'no text, no watermark'. Return ONLY the English prompt:\n${cleanRequest}`,
          );
          if (translated && /[a-zA-Z]{6,}/.test(translated) && !/[\u0400-\u04FF]{4,}/.test(translated)) {
            prepared = { prompt: translated.replace(/^["'«]+|["'»]+$/g, "").trim(), isEnglish: true };
            promptModelUsed = "hf-chat-translator";
          }
        } catch {}
      }

      if (typeof window !== "undefined") {
        window.LAST_ALICE_PROMPT = prepared.prompt;
        window.LAST_ALICE_PROMPT_MODEL = promptModelUsed;
      }

      let cfError = null;

      const recordResult = (res) => {
        const elapsedSec = Math.max(1, Math.round((Date.now() - genStartedAt) / 1000));
        if (res && typeof res === "object") {
          res.elapsedSec = elapsedSec;
          writeLocalImageCache(localCacheKey, res).catch(() => {});
        }
        if (res && typeof window !== "undefined") {
          window.LAST_ALICE_IMAGE_MODEL = res.modelUsed || "";
          window.LAST_ALICE_IMAGE_META = {
            modelUsed: res.modelUsed || "",
            promptModelUsed,
            promptUsed: prepared.prompt,
            usedReferencePhoto: Boolean(res.usedReferencePhoto),
            elapsedSec,
            at: new Date().toISOString(),
          };
        }
        return res;
      };

      const callWorkerStep = async (startPct, endPct, forceLightweight = lightweightMode) => {
        if (engineMode === "weak_free") return null;
        stageUi.setRange(
          startPct,
          endPct,
          forceLightweight
            ? "Лёгкий открытый режим…"
            : referenceImageUrl
              ? "Сохраняю архитектуру через облако…"
              : "Подключаю облачный резерв…",
          forceLightweight
            ? "Канал: SanaSprint 0.6B / Dreamshaper LCM / SDXL Lightning…"
            : referenceImageUrl
              ? "Канал: FLUX.1 Kontext / FLUX.2 Klein 4B (по эталонному фото)…"
              : "Канал: Cloudflare Worker (R2 кэш / FLUX 4B / Schnell / Together)…",
          11500,
        );
        try {
          const result = await callPrimaryEndpoint(
            {
              mode: "image",
              prompt: prepared.prompt.slice(0, 1200),
              rawRussian: cleanRequest.slice(0, 800),
              ...(forceLightweight ? { lightweight: true } : {}),
              ...(options?.fresh ? { fresh: true } : {}),
              ...(prepared.isEnglish ? { rawPrompt: true } : {}),
              ...(matchedPlace ? { placeId: matchedPlace.id } : {}),
              ...(referenceImageUrl ? { referenceImageUrl } : {}),
              ...(factSummary ? { factSummary: factSummary.slice(0, 400) } : {}),
            },
            WORKER_IMAGE_TIMEOUT_MS,
          );
          if (typeof result?.imageUrl === "string" && result.imageUrl.startsWith("data:image/")) {
            const mimeMatch = result.imageUrl.match(/^data:(image\/[^;]+);base64,/i);
            stageUi.setStage(100, "Готово!", result?.cached ? "Открыто из кэша за долю секунды…" : "Проявляю изображение…");
            succeeded = true;
            return recordResult({
              imageUrl: result.imageUrl,
              mimeType: (mimeMatch && mimeMatch[1]) || "image/png",
              modelUsed: `${result.modelUsed || "Cloudflare Workers AI"}${result?.cached ? " (кэш)" : ""}`,
              usedReferencePhoto: Boolean(result.usedReferencePhoto),
            });
          }
        } catch (err) {
          cfError = err;
          if (err?.isCfDailyLimit) {
            throw err;
          }
        }
        return null;
      };

      const runStrictWeakFreeNonCfPipeline = async () => {
        stageUi.setRange(24, 72, "Слабые бесплатные модели…", "Канал: SanaSprint 0.6B / FLUX Klein 4B (без Cloudflare)…", 9500);
        try {
          const hfEco = await generateViaHfSpacesBrowser(
            prepared.prompt,
            (pct, title, sub) => {
              stageUi.setRange(Math.max(24, pct - 8), 76, title, sub, 9500);
            },
            { lightweightOnly: true },
          );
          if (hfEco?.imageUrl) {
            stageUi.setStage(100, "Готово!", "Проявляю изображение…");
            succeeded = true;
            return recordResult(hfEco);
          }
        } catch {}

        stageUi.setRange(74, 90, "Прорисовываю сцену…", "Открытый поток Pollinations (без Cloudflare)…", 10000);
        try {
          const polEco = await generateViaPollinationsFast(
            prepared.prompt,
            (pct, title, sub) => stageUi.setRange(pct, 90, title, sub, 10000),
            { lightweightMode: true },
          );
          if (polEco?.imageUrl) {
            stageUi.setStage(100, "Готово!", "Проявляю изображение…");
            succeeded = true;
            return recordResult(polEco);
          }
        } catch {}

        stageUi.setRange(84, 96, "Открытый резерв AI Horde…", "Экономный 8-шаговый рендер (без Cloudflare)…", 11000);
        try {
          const hordeEco = await generateViaAiHordeFast(
            prepared.prompt,
            (pct, title, sub, etaMsVal, waitSecVal) => {
              stageUi.setRange(pct, 96, title, sub, etaMsVal || 11000, waitSecVal ?? null);
            },
            referenceImageUrl,
            { lightweightMode: true },
          );
          if (hordeEco?.imageUrl) {
            stageUi.setStage(100, "Готово!", "Проявляю изображение…");
            succeeded = true;
            return recordResult(hordeEco);
          }
        } catch {}

        if (referenceImageUrl) {
          stageUi.setRange(92, 99, "Живая открытка…", "Оформляю по реальному фото без лимита…", 2000);
          try {
            const instantEco = await generateInstantPhotoPostcard(cleanRequest, matchedPlace, referenceImageUrl, options?.styleLabel || "");
            if (instantEco?.imageUrl) {
              stageUi.setStage(100, "Готово!", "Создана живая открытка по реальному фото.");
              succeeded = true;
              return recordResult(instantEco);
            }
          } catch {}
        }

        throw new Error("Слабые бесплатные GPU временно заняты. Попробуй через несколько секунд.");
      };

      if (engineMode === "weak_free" || lightweightMode) {
        return await runStrictWeakFreeNonCfPipeline();
      }

      // 1. Puter.js PRIMARY (even when referenceImageUrl exists when user selected Puter primary!)
      if (engineMode === "puter") {
        const runPuterPrimary = async (puterSdkInstance) => {
          return await generateViaPuterBrowser(
            prepared.prompt,
            (pct, title, sub) => {
              stageUi.setRange(
                Math.max(22, pct),
                Math.min(86, Math.max(pct + 18, 42)),
                title,
                sub,
                8500,
              );
            },
            puterSdkInstance,
          );
        };
        try {
          const puterRes = await runPuterPrimary(preloadedPuter);
          if (puterRes?.imageUrl) {
            stageUi.setStage(100, "Готово!", "Проявляю изображение…");
            succeeded = true;
            return recordResult(puterRes);
          }
        } catch (err) {
          if (err?.isPuterLimit) {
            const choice = await showPuterLimitChoiceModal();
            if (choice.action === "switch_puter" && choice.signedIn) {
              const retryPuter = await runPuterPrimary(window.puter || preloadedPuter);
              if (retryPuter?.imageUrl) {
                stageUi.setStage(100, "Готово!", "Проявляю изображение…");
                succeeded = true;
                return recordResult(retryPuter);
              }
            } else if (choice.action === "connect_cf") {
              const cfConn = await openCloudflareConnectModal({
                reason: "Лимит Puter исчерпан. Подключи Cloudflare Worker (10 000 Neurons/день).",
              });
              if (cfConn?.connected) {
                setDrawEngineMode("cf");
                engineMode = "cf";
              } else if (cfConn?.lightweight) {
                setDrawEngineMode("weak_free");
                engineMode = "weak_free";
                return await runStrictWeakFreeNonCfPipeline();
              } else {
                throw new Error("Лимит Puter исчерпан. Подключи другой аккаунт Puter или Cloudflare.");
              }
            } else {
              throw new Error("Лимит Puter исчерпан. Подключи другой аккаунт Puter или Cloudflare.");
            }
          }
        }
      }

      // 2. Cloudflare Worker execution & daily 429 limit choice modal
      const tryCloudflareWithChoiceModal = async (startPct, endPct) => {
        try {
          const cfRes = await callWorkerStep(startPct, endPct, false);
          if (cfRes) return cfRes;
        } catch (err) {
          if (err?.isCfDailyLimit) {
            const failedWorkerUrl = err.workerUrl || workerUrl();
            setCfWorkerCooldown(failedWorkerUrl, nextUtcMidnightMs());
            const cfChoice = await showCloudflareLimitChoiceModal();
            if (cfChoice.action === "switch_cf") {
              const cfConn = await openCloudflareConnectModal({
                reason: "Дневной лимит Cloudflare (10 000 Neurons) исчерпан. Вставь Worker другого аккаунта Cloudflare.",
              });
              if (cfConn?.connected && cfConn.url) {
                setCfWorkerCooldown(cfConn.url, 0);
                setDrawEngineMode("cf");
                engineMode = "cf";
                const retryCf = await callWorkerStep(startPct, endPct, false);
                if (retryCf) return retryCf;
              } else if (cfConn?.lightweight) {
                setDrawEngineMode("weak_free");
                engineMode = "weak_free";
                return await runStrictWeakFreeNonCfPipeline();
              } else {
                throw err;
              }
            } else if (cfChoice.action === "weak_free") {
              setDrawEngineMode("weak_free");
              setAliceLightweightMode(true);
              engineMode = "weak_free";
              return await runStrictWeakFreeNonCfPipeline();
            } else {
              throw err;
            }
          }
        }
        return null;
      };

      if (engineMode === "cf") {
        const cfDirect = await tryCloudflareWithChoiceModal(32, 78);
        if (cfDirect) return cfDirect;
      }

      if (referenceImageUrl && engineMode !== "weak_free") {
        try {
          const kontextRes = await generateViaHfKontextBrowser(
            prepared.prompt,
            referenceImageUrl,
            (pct, title, sub) => {
              stageUi.setRange(pct, Math.max(pct + 18, 56), title, sub, 12500);
            },
          );
          if (kontextRes?.imageUrl) {
            stageUi.setStage(100, "Готово!", "Проявляю изображение…");
            succeeded = true;
            return recordResult(kontextRes);
          }
        } catch {}

        if (engineMode !== "cf") {
          const workerAnchored = await tryCloudflareWithChoiceModal(32, 68);
          if (workerAnchored) return workerAnchored;
        }
      }

      // Hugging Face Spaces (Own ZeroGPU -> SanaSprint 0.6B -> Klein 4B -> Schnell -> SDXL Flash -> Qwen-Image)
      stageUi.setRange(50, 88, "Переключаюсь на Hugging Face…", "Пробую открытые модели генерации…", 13000);
      try {
        const hfBrowser = await generateViaHfSpacesBrowser(prepared.prompt, (pct, title, sub) => {
          stageUi.setRange(Math.max(50, pct), 88, title, sub, 13000);
        });
        if (hfBrowser?.imageUrl) {
          stageUi.setStage(100, "Готово!", "Проявляю изображение…");
          succeeded = true;
          return recordResult(hfBrowser);
        }
      } catch {}

      if (!referenceImageUrl && engineMode !== "cf" && engineMode !== "weak_free") {
        const workerFree = await tryCloudflareWithChoiceModal(58, 90);
        if (workerFree) return workerFree;
      }

      // Optional G4F (DALL-E 3 / Flux) + Pollinations.ai (turbo / FLUX / Sana)
      try {
        const g4fRes = await generateViaG4fEndpointBrowser(prepared.prompt, (pct, title, sub) => {
          stageUi.setRange(pct, 90, title, sub, 8500);
        });
        if (g4fRes?.imageUrl) {
          stageUi.setStage(100, "Готово!", "Проявляю изображение…");
          succeeded = true;
          return recordResult(g4fRes);
        }
      } catch {}

      stageUi.setRange(76, 92, "Прорисовываю сцену…", "Подключаю быстрый поток Pollinations…", 11000);
      try {
        const pol = await generateViaPollinationsFast(prepared.prompt, (pct, title, sub) => {
          stageUi.setRange(pct, 92, title, sub, 11000);
        });
        if (pol?.imageUrl) {
          stageUi.setStage(100, "Готово!", "Проявляю изображение…");
          succeeded = true;
          return recordResult(pol);
        }
      } catch {}

      // Reserve zero-key GPU network: AI Horde (uses img2img when referenceImageUrl is present)
      stageUi.setRange(86, 96, "Финальная проявка…", "Подключаю резерв AI Horde…", 13000);
      try {
        const horde = await generateViaAiHordeFast(
          prepared.prompt,
          (pct, title, sub, etaMsVal, waitSecVal) => {
            stageUi.setRange(pct, 96, title, sub, etaMsVal || 13000, waitSecVal ?? null);
          },
          referenceImageUrl,
        );
        if (horde?.imageUrl) {
          stageUi.setStage(100, "Готово!", "Проявляю изображение…");
          succeeded = true;
          return recordResult(horde);
        }
      } catch {}

      // Zero-limit graceful fallback when cloud AI quotas hit 429/502 and a real reference photo exists
      if (referenceImageUrl) {
        stageUi.setRange(92, 99, "Живая открытка…", "Облачные ИИ заняты — оформляю по эталонному фото…", 2500);
        try {
          const instantFallback = await generateInstantPhotoPostcard(cleanRequest, matchedPlace, referenceImageUrl, options?.styleLabel || "");
          if (instantFallback?.imageUrl) {
            stageUi.setStage(100, "Готово!", "Создана живая открытка по реальному фото.");
            succeeded = true;
            return recordResult(instantFallback);
          }
        } catch {}
      }

      throw cfError || new Error("Дневной лимит генерации временно исчерпан. Попробуй повторить запрос чуть позже.");
    } finally {
      stageUi.finish(succeeded);
    }
  };

  function launchTelegramPuterBotBridge() {
    if (typeof window === "undefined" || typeof document === "undefined") return;
    let params = null;
    try {
      params = new URLSearchParams(window.location.search || "");
    } catch {
      return;
    }
    if (params.get("puter_bot") !== "1") return;

    const uid = params.get("uid") || "";
    const cid = params.get("cid") || uid;
    const exp = params.get("exp") || "";
    const sig = params.get("sig") || "";
    const apiBase = (params.get("api") || "").replace(/\/+$/, "");
    const forceSwitch = params.get("force") === "1";

    const renderBridge = () => {
      if (!document.body) return;
      ensurePuterGateStyles();
      document.getElementById("alice-puter-gate-overlay")?.remove();

      const overlay = document.createElement("div");
      overlay.id = "alice-puter-gate-overlay";
      overlay.className = "alice-puter-gate-overlay";
      overlay.setAttribute("role", "dialog");
      overlay.setAttribute("aria-modal", "true");

      const card = document.createElement("div");
      card.className = "alice-puter-gate-card";

      const badge = document.createElement("div");
      badge.className = "alice-puter-gate-badge";
      badge.textContent = "ПОДКЛЮЧЕНИЕ PUTER · TELEGRAM БОТ";

      const title = document.createElement("h3");
      title.className = "alice-puter-gate-title";
      title.textContent = "Войди в Puter для генерации фото";

      const text = document.createElement("p");
      text.className = "alice-puter-gate-text";
      text.textContent =
        "Создай бесплатный аккаунт Puter или войди (Google, Apple, Microsoft или почта) — затем вернись в Telegram, и бот сразу нарисует твою открытку.";

      const status = document.createElement("div");
      status.className = "alice-puter-gate-status";

      const actions = document.createElement("div");
      actions.className = "alice-puter-gate-actions";

      const confirmBtn = document.createElement("button");
      confirmBtn.type = "button";
      confirmBtn.className = "alice-puter-gate-btn primary";
      confirmBtn.textContent = "Зарегистрироваться / Войти";

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "alice-puter-gate-btn secondary";
      cancelBtn.textContent = "Нет, не сейчас";

      const tg = window.Telegram?.WebApp || null;
      tg?.ready?.();

      const postToBotServer = async (payload) => {
        if (!apiBase || !/^https?:\/\//i.test(apiBase) || !uid || !exp || !sig) return null;
        const res = await fetch(`${apiBase}/api/puter-link`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uid, cid, exp, sig, ...payload }),
        });
        const data = await res.json().catch(() => null);
        if (!res.ok || !data?.ok) {
          throw new Error(data?.error || "Не удалось связать аккаунт с ботом.");
        }
        return data;
      };

      confirmBtn.addEventListener("click", async () => {
        confirmBtn.disabled = true;
        cancelBtn.disabled = true;
        status.textContent = "Загружаю Puter…";
        try {
          const puter = await loadPuterSdk();
          if (!puter?.auth?.signIn) {
            throw new Error("Не удалось загрузить окно входа Puter.");
          }
          if (forceSwitch && typeof puter.auth.signOut === "function") {
            await puter.auth.signOut().catch(() => {});
          }
          status.textContent = "Открываю окно регистрации / входа…";
          const authRes = await puter.auth.signIn();
          const token = String(
            authRes?.token || puter.authToken || window.localStorage?.getItem?.("puter.auth.token") || "",
          ).trim();
          if (!token || !puter.auth.isSignedIn?.()) {
            status.textContent = "Вход не завершён. Без регистрации генерация не запустится.";
            confirmBtn.disabled = false;
            cancelBtn.disabled = false;
            return;
          }
          const userInfo = typeof puter.auth.getUser === "function"
            ? await puter.auth.getUser().catch(() => null)
            : null;
          const username = String(userInfo?.username || "").trim();

          let delivered = false;
          if (apiBase && uid && exp && sig) {
            status.textContent = "Передаю подключение боту…";
            const linked = await postToBotServer({ token, username });
            delivered = Boolean(linked?.ok);
          } else if (typeof tg?.sendData === "function") {
            tg.sendData(JSON.stringify({ type: "puter_auth", token, username }));
            delivered = true;
          }

          if (delivered) {
            status.style.color = "#35613a";
            status.textContent = "Готово! Можно вернуться в чат — бот запускает генерацию.";
            actions.replaceChildren();
            const backLink = document.createElement("a");
            backLink.className = "alice-puter-gate-btn primary";
            backLink.href = "tg://resolve";
            backLink.textContent = "Вернуться в Telegram";
            backLink.style.textDecoration = "none";
            actions.appendChild(backLink);
            if (typeof tg?.close === "function") {
              setTimeout(() => tg.close(), 900);
            }
          } else {
            status.style.color = "#35613a";
            status.textContent = "Аккаунт создан! Нажми «Скопировать команду» и отправь её боту:";
            const cmdText = `/puter ${token}`;
            actions.replaceChildren();
            const copyBtn = document.createElement("button");
            copyBtn.type = "button";
            copyBtn.className = "alice-puter-gate-btn primary";
            copyBtn.textContent = "Скопировать /puter …";
            copyBtn.addEventListener("click", async () => {
              try {
                await navigator.clipboard.writeText(cmdText);
                copyBtn.textContent = "Скопировано! Вставь в чат бота";
              } catch {
                copyBtn.textContent = cmdText.slice(0, 28) + "…";
              }
            });
            actions.appendChild(copyBtn);
          }
        } catch (err) {
          status.style.color = "#8b2e1f";
          status.textContent = err instanceof Error ? err.message : "Вход отменён.";
          confirmBtn.disabled = false;
          cancelBtn.disabled = false;
        }
      });

      cancelBtn.addEventListener("click", async () => {
        confirmBtn.disabled = true;
        cancelBtn.disabled = true;
        try {
          if (apiBase && uid && exp && sig) {
            await postToBotServer({ declined: true });
          } else if (typeof tg?.sendData === "function") {
            tg.sendData(JSON.stringify({ type: "puter_decline" }));
          }
        } catch {
          // ignore
        }
        status.textContent = "Генерация отменена. Можно вернуться в Telegram.";
        actions.replaceChildren();
        const closeLink = document.createElement("a");
        closeLink.className = "alice-puter-gate-btn secondary";
        closeLink.href = "tg://resolve";
        closeLink.textContent = "Вернуться в Telegram";
        closeLink.style.textDecoration = "none";
        actions.appendChild(closeLink);
        if (typeof tg?.close === "function") {
          setTimeout(() => tg.close(), 600);
        }
      });

      actions.append(confirmBtn, cancelBtn);
      card.append(badge, title, text, status, actions);
      overlay.appendChild(card);
      document.body.appendChild(overlay);
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", renderBridge, { once: true });
    } else {
      renderBridge();
    }
  }

  launchTelegramPuterBotBridge();

  if (typeof window !== "undefined" && typeof document !== "undefined") {
    const runRecovery = () => {
      try {
        checkAndRecoverBrowserEngine();
      } catch {}
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", runRecovery, { once: true });
    } else {
      runRecovery();
    }
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") runRecovery();
    });
    const recTimer = setInterval(runRecovery, 30000);
    if (typeof recTimer?.unref === "function") recTimer.unref();
  }
})();
