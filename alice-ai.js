(() => {
  const DEFAULT_WORKER_URL = "https://belarus-guide-image.alexandrpolish666.workers.dev";
  const CHAT_TIMEOUT_MS = 26000;
  const WORKER_IMAGE_TIMEOUT_MS = 32000;
  const HORDE_FAST_MODELS = [
    "ICBINP - I Can't Believe It's Not Photography",
    "Deliberate",
    "Dreamshaper",
    "stable_diffusion",
  ];

  const PUTER_SDK_URL = "https://js.puter.com/v2/";
  const PUTER_IMAGE_WIDTH = 768;
  const PUTER_IMAGE_HEIGHT = 576;
  const PUTER_MODELS = [
    { id: "prunaai/z-image-turbo", label: "Z-Image-Turbo" },
    { id: "black-forest-labs/flux-2-klein-4b", label: "FLUX.2 Klein 4B" },
    { id: "prunaai/p-image", label: "Pruna P-Image" },
    { id: "black-forest-labs/flux-schnell", label: "FLUX.1 Schnell" },
    { id: "luma/photon-flash", label: "Luma Photon Flash" },
    { id: "minimax/image-01", label: "MiniMax Image-01" },
    { id: "qwen/qwen-image", label: "Qwen-Image" },
  ];
  let exhaustedPuterToken = "";
  let puterQuotaExhaustedUntil = 0;

  const BROWSER_HF_SPACES = [
    {
      label: "Qwen-Image",
      host: "https://qwen-qwen-image.hf.space",
      endpoint: "/infer",
      buildData: (prompt) => [prompt, 0, true, "4:3", 4, 28, true],
    },
    {
      label: "Tongyi Z-Image-Turbo",
      host: "https://tongyi-mai-z-image-turbo.hf.space",
      endpoint: "/generate",
      buildData: (prompt) => [prompt, "1152x864 ( 4:3 )", Math.floor(Math.random() * 2147483647), 8, 3, true, []],
    },
    {
      label: "Z-Image-Turbo",
      host: "https://mrfakename-z-image-turbo.hf.space",
      endpoint: "/generate_image",
      buildData: (prompt) => [prompt, 768, 1024, 8, Math.floor(Math.random() * 2147483647), true],
    },
    {
      label: "Z-Image-Turbo Mirror",
      host: "https://anycoderapps-z-image-turbo.hf.space",
      endpoint: "/generate_image",
      buildData: (prompt) => [prompt],
    },
    {
      label: "HiDream-I1 Dev",
      host: "https://hidream-ai-hidream-i1-dev.hf.space",
      endpoint: "/generate_with_status",
      buildData: (prompt) => [prompt, "4:3", Math.floor(Math.random() * 2147483647)],
    },
    {
      label: "HiDream-O1 Image",
      host: "https://hidream-ai-hidream-o1-image.hf.space",
      endpoint: "/_generate_wrapped",
      buildData: (prompt) => [prompt, "4:3", "", false, -1, 5],
    },
    {
      label: "FLUX.2 Klein 4B",
      host: "https://black-forest-labs-flux-2-klein-4b.hf.space",
      endpoint: "/infer",
      buildData: (prompt) => [prompt, [], "Distilled (4 steps)", 0, true, 1024, 768, 4, 1, false],
    },
    {
      label: "FLUX.1 Schnell",
      host: "https://black-forest-labs-flux-1-schnell.hf.space",
      endpoint: "/infer",
      buildData: (prompt) => [prompt, 0, true, 1024, 768, 4],
    },
    {
      label: "SDXL Flash",
      host: "https://kingnish-sdxl-flash.hf.space",
      endpoint: "/run",
      buildData: (prompt) => [prompt, "", false, 0, 1024, 768, 3.0, 8, true],
    },
    {
      label: "FLUX.3 Image Klein",
      host: "https://black-forest-labs-flux-3-image-klein.hf.space",
      endpoint: "/generate",
      buildData: (prompt) => [prompt, [], "Distilled (16 steps)", 0, true, 1024, 768, 12, 1, false],
    },
    {
      label: "FLUX.1 Krea Dev",
      host: "https://mcp-tools-flux-1-krea-dev.hf.space",
      endpoint: "/infer",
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

  function workerUrl() {
    const raw = typeof window.ALICE_IMAGE_WORKER_URL === "string" ? window.ALICE_IMAGE_WORKER_URL.trim() : "";
    return /^https:\/\//i.test(raw) ? raw : DEFAULT_WORKER_URL;
  }

  function isGitHubPages() {
    return typeof window !== "undefined" && window.location?.hostname === "alexandrpolish666-netizen.github.io";
  }

  function commonsPhotoUrl(file, width = 768) {
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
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

  const PLACE_CATALOG = [
    {
      id: "mir",
      re: /мирск|в мире|зам(?:ок|ке|ка)\s+мир/i,
      photoFile: "Mir-Castle.jpg",
      en: "Mir Castle Complex in Belarus, iconic 16th-century Belarusian Gothic red brick fortress with five tall corner towers decorated with white plastered arched niches, steep dark emerald roofs, calm mirror lake reflection, lush park trees",
      fact: "Мирский замок XVI века: кирпичная готика, ренессанс и барокко, пять башен, объект ЮНЕСКО.",
    },
    {
      id: "nesvizh",
      re: /несвиж/i,
      photoFile: "Nesvizh Castle 2011.JPG",
      en: "Nesvizh Palace in Belarus, grand 16th-century pale cream and ochre baroque palace ensemble with high central clock tower, dark domed roofs, stone bridge over moat, landscaped gardens",
      fact: "Несвижский дворцово-парковый комплекс XVI века, главная резиденция Радзивиллов, объект ЮНЕСКО.",
    },
    {
      id: "lida",
      re: /лидск|в лид[еу]/i,
      photoFile: "The Lida castle.JPG",
      en: "Lida Castle in Belarus, monumental 14th-century medieval castle with massive rough boulder and red brick defensive walls, two tall corner towers with steep tiled roofs, green courtyard",
      fact: "Лидский замок XIV века (князь Гедимин): стены из бутового камня и красного кирпича, две башни.",
    },
    {
      id: "novogrudok",
      re: /новогруд/i,
      photoFile: "Novogrudok ruin.jpg",
      en: "Novogrudok Castle ruins atop dramatic Castle Hill in Belarus, surviving weathered red brick Shchitovka and Kostelnaya watchtowers overlooking sweeping hills and distant church spires",
      fact: "Руины Новогрудского замка на Замковой горе: башни Щитовка и Костёльная.",
    },
    {
      id: "kolozha",
      re: /колож|борисоглеб/i,
      photoFile: "Kalozha.jpg",
      en: "Kalozha Boris and Gleb Church in Grodno Belarus, unique 12th-century ancient red-brick church on high Neman river bank inlaid with polished boulders and colorful glazed ceramic cross inlays",
      fact: "Коложская (Борисоглебская) церковь XII века в Гродно на берегу Немана со вставками валунов и майолики.",
    },
    {
      id: "grodno",
      re: /(?:старый|новый)\s+замок.*гродн|гродн.*(?:старый|новый)\s+замок|замок.*гродн/i,
      photoFile: "Гродно Старый замок 01.jpg",
      en: "Old and New Castles perched on high steep green hillside above the Neman River in Grodno Belarus, stone retaining walls and historic white palace facades overlooking the river",
      fact: "Старый и Новый замки Гродно на высоком берегу Немана.",
    },
    {
      id: "torhovaya",
      re: /советск.*гродн|торгов.*гродн|улиц.*гродн/i,
      photoFile: "On the pedestrian street in Grodno.jpg",
      en: "Historic Sovetskaya pedestrian cobblestone street in old Grodno Belarus, charming 19th-century two-story pastel merchant townhouses, wrought iron street lanterns, serene old town perspective",
      fact: "Пешеходная Советская улица в историческом центре Гродно с купеческими домами XIX века.",
    },
    {
      id: "gervyaty",
      re: /гервят/i,
      photoFile: "Church of the Holy Trinity in Gierviaty.jpg",
      en: "Holy Trinity Neo-Gothic Roman Catholic Church in Gervyaty Belarus, soaring 61-meter slender red brick spire piercing the sky, pointed lancet arches, buttresses, surrounded by manicured ornamental evergreen park",
      fact: "Троицкий костёл в Гервятах: неоготика из красного кирпича, шпиль 61 метр и декоративный парк.",
    },
    {
      id: "kossovo",
      re: /коссов|пусловск/i,
      photoFile: "Палац Пуслоўскіх - panoramio.jpg",
      en: "Kossovo Puslovsky Palace in Belarus, romantic 19th-century cream-white Neo-Gothic castle with twelve crenellated octagonal turrets and pointed arched windows overlooking wide terraced green lawns",
      fact: "Дворец Пусловских в Коссово: белоснежный неоготический дворец XIX века с двенадцатью башнями.",
    },
    {
      id: "ruzhany",
      re: /ружан|сапег/i,
      photoFile: "Палац Сапегаў, Ружаны.jpg",
      en: "Ruzhany Palace of the Sapieha family in Belarus, monumental 18th-century white classical triumphal gatehouse flanked by curved columned arcades and majestic historic red brick palace ruins",
      fact: "Ружанский дворцовый комплекс Сапег XVIII века: парадная брама, колоннады и руины главного корпуса.",
    },
    {
      id: "kamenets",
      re: /каменец|белая\s+вежа/i,
      photoFile: "Tower of Kamyanets.jpg",
      en: "Kamenets Tower Belaya Vezha in Belarus, solitary monumental 30-meter round 13th-century red-brick defensive keep with crenellated battlements rising on a grassy hill beside a river",
      fact: "Каменецкая башня (Белая вежа) XIII века: круглая кирпичная башня-донжон высотой 30 метров.",
    },
    {
      id: "brest",
      re: /брестск.*крепост|холмск.*ворот|крепост.*брест/i,
      photoFile: "Brest fortress citadel.jpg",
      en: "Brest Hero-Fortress Memorial Complex in Belarus, monumental giant carved concrete sculpture Courage alongside soaring 100-meter silver bayonet obelisk, and historic red-brick Kholm Gatehouse walls by the river",
      fact: "Брестская крепость-герой: Холмские ворота из красного кирпича, монумент «Мужество» и штык-обелиск.",
    },
    {
      id: "polotsk",
      re: /софийск.*полоцк|полоцк.*софийск/i,
      photoFile: "Belarus-Polatsk-Cathedral of Sophia-12.jpg",
      en: "Saint Sophia Cathedral in Polotsk Belarus, gleaming white 18th-century Baroque cathedral with two soaring symmetrical bell towers standing high above the Western Dvina River",
      fact: "Софийский собор в Полоцке на высоком берегу Западной Двины в стиле виленского барокко.",
    },
    {
      id: "euphrosyne",
      re: /евфросин|спасо-евфросин|монастыр.*полоцк/i,
      photoFile: "Полацак, Спаса-Еўфрасіньнеўскі манастыр.jpg",
      en: "Spaso-Preobrazhenskaya Church of St. Euphrosyne Monastery in Polotsk Belarus, serene white 12th-century ancient Rus cross-domed temple with golden cupola among green monastery trees",
      fact: "Спасо-Преображенская церковь XII века в Спасо-Евфросиниевском монастыре в Полоцке.",
    },
    {
      id: "vitebsk-station",
      re: /витебск.*вокзал|вокзал.*витебск/i,
      photoFile: "Budynek dworca kolejowego w Witebsku.jpg",
      en: "Vitebsk Railway Station facade in Belarus, grand neoclassical building with tall arched windows, Corinthian columns and clock pediment",
      fact: "Железнодорожный вокзал Витебска: монументальный классицизм с колоннами и башенкой с часами.",
    },
    {
      id: "minsk",
      re: /минск.*ратуш|ратуш.*минск/i,
      photoFile: "Belarus-Minsk-City Hall-1.jpg",
      en: "Minsk City Hall on Freedom Square in Belarus, elegant white neoclassical building with columned portico, clock tower spire, and historic cobblestone square",
      fact: "Минская городская ратуша на площади Свободы: белый классический фасад с портиком и часовой башней.",
    },
    {
      id: "troitskoye",
      re: /троицк.*предмест/i,
      photoFile: "Minsk. View to Trinity Suburb in rain.jpg",
      en: "Trinity Suburb in Minsk Belarus, picturesque row of 19th-century pastel ochre, mint and cream townhouses with red tiled gable roofs reflected calmly in the Svisloch River",
      fact: "Троицкое предместье в Минске на берегу Свислочи с черепичными крышами и фасадами XIX века.",
    },
    {
      id: "gomel",
      re: /гомел.*дворец|румянцев|паскевич/i,
      photoFile: "Гомельский дворцово-парковый ансамбль.jpg",
      en: "Rumyantsev-Paskevich Palace in Gomel Belarus, stately yellow-and-white neoclassical palace with columned portico and central dome nestled in lush riverbank park overlooking the Sozh River",
      fact: "Дворец Румянцевых и Паскевичей в Гомеле над рекой Сож, классицизм с ротондой и парком.",
    },
    {
      id: "krasnybereg",
      re: /красн.*берег|поклевск/i,
      photoFile: "Дворец в Красном Береге.jpg",
      en: "Kozell-Poklevsky Manor in Krasny Bereg Belarus, romantic late-19th-century red-brick eclectic mansion with steep dark roofs, decorative turrets, arched windows and ancient manor park",
      fact: "Усадьба Козелл-Поклевских в Красном Береге XIX века: краснокирпичная эклектика с башенками.",
    },
    {
      id: "zhilichi",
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
    const antiCaricature = matchedPlace
      ? "exact authentic real-world architecture, preserve exact tower count, spire height, roof shape and facade details, documentary architectural photography, no caricature, no exaggeration, no invented fortress walls, no text, no watermark"
      : "authentic realistic proportions, crisp natural light, no caricature, no distortion, no text, no watermark";
    const hasCyrillic = /[\u0400-\u04FF]/.test(cleanRequest);
    if (!hasCyrillic) {
      const base = matchedPlace ? `${matchedPlace.en}, ${cleanRequest}` : cleanRequest;
      return {
        prompt: `${base}, full-bleed composition, ${antiCaricature}`,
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
      styles.push("documentary National Geographic architectural photography, crisp historic stonework and textures, natural daylight, full-bleed edge-to-edge frame");
    }
    return {
      prompt: `${parts.join(", ")}, ${styles.join(", ")}, ${antiCaricature}`,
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

  function resolveAliceLangName(lang = "ru") {
    try {
      if (typeof window !== "undefined" && typeof window.getLanguageEnglishName === "function") {
        return window.getLanguageEnglishName(lang);
      }
    } catch {
      // ignore
    }
    const clean = String(lang || "ru").split(/[-_]/)[0].toLowerCase();
    return { ru: "Russian", be: "Belarusian", en: "English", pl: "Polish" }[clean] || clean;
  }

  async function searchWikipediaFallback(query, lang = "ru") {
    const markerMatch = String(query || "").match(/(?:Вопрос пользователя|Question|User question):\s*([\s\S]+)$/i);
    let cleanQuery = (markerMatch ? markerMatch[1] : String(query || ""))
      .replace(/^(?:алиса[,\s]+|alice[,\s]+)?(?:расскажи|подскажи|что такое|кто такой|где находится|покажи|найди|зачем|почему|как|какой|какая|какие|tell me about|what is|who is|where is|find)\s+(?:о|об|про|мне|в|у|на|about)?\s*/i, "")
      .replace(/[?!.]+$/g, "")
      .trim();
    if (/^(?:зубр(?:ов|ах|ам|ами|е|а|у|ы)?|bison|żubr|wisent)$/i.test(cleanQuery) || (/зубр|bison|żubr|wisent/i.test(cleanQuery) && cleanQuery.split(/\s+/).length >= 2)) {
      cleanQuery = String(lang).startsWith("ru") || String(lang).startsWith("be") ? "Зубр" : "European bison";
    }
    if (
      cleanQuery.length < 4 ||
      /^(?:привет|здравствуй|здравствуйте|салют|хай|ку|как дела|кто ты|что ты умеешь|спасибо|пока|hello|hi|hey|thanks|bye)$/i.test(cleanQuery)
    ) {
      return "";
    }
    const baseSub = String(lang || "ru").split(/[-_]/)[0].toLowerCase().replace(/[^a-z]/g, "") || "ru";
    const subsToTry = baseSub === "en" ? ["en"] : [baseSub, "en"];
    for (const sub of subsToTry) {
      const url = new URL(`https://${sub}.wikipedia.org/w/api.php`);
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
      const { response, data } = await fetchJsonWithTimeout(url.toString(), { headers: { Accept: "application/json" } }, 4500);
      if (!response.ok || !data?.query?.pages) continue;
      const pages = Object.values(data.query.pages).sort((a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99));
      const best = pages[0];
      if (best?.extract) return `${best.title ? `${best.title}. ` : ""}${best.extract.trim()}`;
    }
    return "";
  }

  async function askViaHfSpacesBrowser(userPrompt, lang = "ru") {
    const langName = resolveAliceLangName(lang);
    const sys =
      String(lang).startsWith("ru")
        ? "Ты Алиса, дружелюбный юный гид по Беларуси и её архитектуре. Отвечай по-русски живо, точно и кратко (2–4 предложения)."
        : `You are Alice, a friendly young tour guide to Belarus and its architecture. Answer strictly in natural, lively, concise ${langName} (2–4 sentences), based on real facts.`;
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
        padding: 28px 24px 24px;
        border-radius: 20px;
        border: 1.5px solid #c27117;
        background: linear-gradient(180deg, #f8e5bf 0%, #ecc585 100%);
        color: #402311;
        box-shadow: 0 24px 64px rgba(18, 8, 3, 0.52);
        text-align: center;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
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
        margin-bottom: 10px;
        padding: 4px 10px;
        border-radius: 8px;
        background: rgba(113, 55, 19, 0.12);
        color: #713713;
        font-size: 12px;
        font-weight: 700;
        letter-spacing: 0.03em;
      }
      .alice-puter-gate-title {
        margin: 0 0 10px;
        font: 700 22px/1.25 Georgia, "Times New Roman", serif;
        color: #402311;
      }
      .alice-puter-gate-text {
        margin: 0 0 18px;
        font-size: 14px;
        line-height: 1.5;
        color: #533018;
      }
      .alice-puter-gate-status {
        min-height: 18px;
        margin: 0 0 12px;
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
        flex: 1 1 170px;
        padding: 12px 16px;
        border-radius: 12px;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        transition: transform 0.15s ease, filter 0.15s ease;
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
    `;
    document.head.appendChild(style);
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

  function notifyPuterChanged(extra = {}) {
    if (typeof window === "undefined" || typeof window.dispatchEvent !== "function") return;
    try {
      window.dispatchEvent(new CustomEvent("alice-puter-changed", { detail: extra }));
    } catch {}
  }

  async function ensurePuterAuthorizedForBrowser() {
    const puter = await loadPuterSdk();
    if (!puter?.auth?.isSignedIn) return { puter, checked: false, authorized: true };
    if (puter.auth.isSignedIn()) return { puter, checked: true, authorized: true };
    const accepted = await showPuterRegistrationGateModal(puter);
    const authorized = Boolean(accepted && puter.auth.isSignedIn());
    if (authorized) notifyPuterChanged({ signedIn: true });
    return { puter, checked: true, authorized };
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

  window.getAlicePuterStatus = async function () {
    try {
      const puter = window.puter || (await loadPuterSdk());
      const signedIn = Boolean(puter?.auth?.isSignedIn?.());
      let username = "";
      if (signedIn && typeof puter?.auth?.getUser === "function") {
        const userInfo = await puter.auth.getUser().catch(() => null);
        username = String(userInfo?.username || "").trim();
      }
      const token = getPuterAuthToken(puter);
      const quotaPaused = Boolean(token && token === exhaustedPuterToken && Date.now() < puterQuotaExhaustedUntil);
      return { signedIn, username, quotaPaused };
    } catch {
      return { signedIn: false, username: "", quotaPaused: false };
    }
  };

  window.loginAlicePuterAccount = async function () {
    const puter = await loadPuterSdk();
    if (!puter?.auth?.signIn) throw new Error("Сервис Puter временно недоступен.");
    await puter.auth.signIn();
    exhaustedPuterToken = "";
    puterQuotaExhaustedUntil = 0;
    const status = await window.getAlicePuterStatus();
    notifyPuterChanged(status);
    return status;
  };

  window.switchAlicePuterAccount = async function () {
    const puter = await loadPuterSdk();
    if (!puter?.auth?.signIn) throw new Error("Сервис Puter временно недоступен.");
    if (typeof puter.auth.signOut === "function") {
      await puter.auth.signOut().catch(() => {});
    }
    exhaustedPuterToken = "";
    puterQuotaExhaustedUntil = 0;
    await puter.auth.signIn();
    const status = await window.getAlicePuterStatus();
    notifyPuterChanged(status);
    return status;
  };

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

    onSubStage?.(18, "Генерирую через Puter.js…", "Промт готов · экономный режим (Z-Image-Turbo / FLUX.2 Klein 4B)…");
    const attempts = PUTER_MODELS;
    const perModelTimeout = 18000;

    let obs = null;
    if (typeof MutationObserver === "function" && typeof document !== "undefined" && document.body) {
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
          if (/timeout|auth|sign|popup|cancel/i.test(msg) && !puter.auth?.isSignedIn?.()) {
            break;
          }
          // fast fallthrough to next Puter model or next provider
        }
      }
      if (authToken && fundsErrors >= attempts.length) {
        exhaustedPuterToken = authToken;
        puterQuotaExhaustedUntil = Date.now() + 5 * 60 * 1000;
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

  async function generateViaHfSpacesBrowser(englishPrompt, onSubStage) {
    const cleanPrompt = String(englishPrompt || "").trim().slice(0, 900);
    if (!cleanPrompt) return null;
    const deadline = Date.now() + 18000;
    for (let i = 0; i < BROWSER_HF_SPACES.length; i += 1) {
      if (Date.now() >= deadline) break;
      const sp = BROWSER_HF_SPACES[i];
      onSubStage?.(34 + Math.round((i / BROWSER_HF_SPACES.length) * 26), "Генерация (Hugging Face)…", `Модель: ${sp.label}…`);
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

  async function generateViaPollinationsFast(englishPrompt, onSubStage) {
    const cleanPrompt = String(englishPrompt || "").trim().slice(0, 900);
    if (!cleanPrompt) return null;
    for (const model of ["turbo", "flux", "sana"]) {
      onSubStage?.(76, "Прорисовываю сцену…", `Генератор Pollinations · ${model}…`);
      const seed = Math.floor(Math.random() * 2147483647);
      const url =
        `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}` +
        `?width=1024&height=768&model=${encodeURIComponent(model)}&nologo=true&seed=${seed}`;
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

  async function generateViaAiHordeFast(englishPrompt, onSubStage) {
    onSubStage?.(84, "Резервный рендер AI Horde…", "Отправляю задачу свободным GPU-воркерам…");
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
          params: { sampler_name: "k_euler_a", width: 512, height: 384, steps: 12, cfg_scale: 7, n: 1 },
          nsfw: false,
          censor_nsfw: true,
          trusted_workers: false,
          r2: true,
        }),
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
        const qMsg = Number.isFinite(qPos) && qPos > 0
          ? `Очередь AI Horde: #${qPos}${Number.isFinite(waitTime) ? ` (~${waitTime} с)` : ""}…`
          : "AI Horde: рендер кадра на GPU…";
        onSubStage?.(Math.min(95, 86 + attempt), "Финальная проявка…", qMsg);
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
        background: rgba(28, 24, 20, 0.72);
        backdrop-filter: blur(10px);
        -webkit-backdrop-filter: blur(10px);
        color: #fcf8f0;
        font-size: 12px;
        line-height: 1.35;
      }
      .gpt-stage-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .gpt-stage-title {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        font-weight: 600;
      }
      .gpt-stage-orb {
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: #f5b971;
        box-shadow: 0 0 8px rgba(245, 185, 113, 0.8);
        animation: gptPulseOrb 1.35s ease-in-out infinite;
        flex-shrink: 0;
      }
      .gpt-stage-pct {
        font-variant-numeric: tabular-nums;
        opacity: 0.9;
        font-size: 11px;
        white-space: nowrap;
      }
      .gpt-stage-sub {
        margin-top: 3px;
        font-size: 11px;
        opacity: 0.88;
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

  function createStageCardElement(overlayClass = "", lang) {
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
    titleText.textContent = aliceTr("aliceDrawingPending", "Создаю изображение…", lang);
    titleWrap.append(orb, titleText);

    const pct = document.createElement("span");
    pct.className = "gpt-stage-pct";
    pct.textContent = "8% · 0s";
    row.append(titleWrap, pct);

    const sub = document.createElement("div");
    sub.className = "gpt-stage-sub";
    sub.textContent = aliceTr("aliceStepChecking", "Подбираю сцену и эталонное фото…", lang);

    const track = document.createElement("div");
    track.className = "gpt-stage-track";
    const fill = document.createElement("div");
    fill.className = "gpt-stage-fill";
    track.append(fill);

    hud.append(row, sub, track);
    stage.append(auroraA, auroraB, frost, shimmer, hud);
    return { stage, titleText, pct, sub, fill };
  }

  function startBrowserImageStageUi(lang) {
    if (typeof document === "undefined" || typeof document.querySelector !== "function") {
      return { setRange: () => {}, setStage: () => {}, finish: () => {} };
    }
    ensureGptVisualStyles();
    const curLang = lang || (typeof window.getBelarusLanguage === "function" ? window.getBelarusLanguage() : "ru");
    const defaultTitle = aliceTr("aliceDrawingPending", "Создаю изображение…", curLang);
    const defaultSub = aliceTr("aliceStepChecking", "Подбираю сцену и эталонное фото…", curLang);
    const views = [];

    const pendingChatBubble = document.querySelector(".guide-chat-log .guide-chat-message.alice:last-child");
    if (pendingChatBubble && (pendingChatBubble.dataset?.pending === "drawing" || /созда[её]т|подбирает сцену|composing|generating|tworzy|стварае/i.test(pendingChatBubble.textContent || ""))) {
      const p = pendingChatBubble.querySelector("p");
      if (p) p.textContent = "";
      const card = createStageCardElement("", curLang);
      pendingChatBubble.appendChild(card.stage);
      views.push(card);
    }

    const artwork = document.getElementById("bison-artwork");
    if (artwork) {
      artwork.querySelectorAll(".gpt-artwork-overlay").forEach((n) => n.remove());
      artwork.classList.add("gpt-artwork-generating");
      const card = createStageCardElement("gpt-artwork-overlay", curLang);
      artwork.appendChild(card.stage);
      views.push(card);
    }

    const bisonAnswer = document.getElementById("bison-answer");
    const hasBisonPending = Boolean(bisonAnswer && (bisonAnswer.dataset?.pending === "drawing" || /созда[её]т|рису|composing|generating|tworzy|стварае/i.test(bisonAnswer.textContent || "")));
    if (hasBisonPending && bisonAnswer) {
      bisonAnswer.textContent = defaultTitle;
    }

    const startedAt = Date.now();
    let stageStartedAt = startedAt;
    let minPct = 8;
    let capPct = 38;
    let shownPct = 8;
    let currentTitle = defaultTitle;
    let currentSub = defaultSub;

    const renderTick = (forcePct = null) => {
      const now = Date.now();
      const totalSec = Math.max(0, Math.floor((now - startedAt) / 1000));
      const stageSec = Math.max(0, (now - stageStartedAt) / 1000);
      const curvePct = Math.round(minPct + (capPct - minPct) * (1 - Math.exp(-stageSec / 7.5)));
      const targetPct = forcePct !== null ? forcePct : Math.max(shownPct, Math.min(capPct, curvePct));
      shownPct = targetPct;
      views.forEach((v) => {
        v.titleText.textContent = currentTitle;
        v.pct.textContent = `${shownPct}% · ${totalSec}s`;
        v.sub.textContent = currentSub;
        v.fill.style.width = `${shownPct}%`;
      });
    };

    const timer = views.length ? setInterval(() => renderTick(), 500) : null;
    renderTick();

    return {
      setRange: (nextMin, nextCap, titleVal, subVal) => {
        minPct = Math.max(shownPct, nextMin);
        capPct = Math.max(minPct, nextCap);
        stageStartedAt = Date.now();
        if (titleVal) currentTitle = titleVal;
        if (subVal) currentSub = subVal;
        renderTick();
      },
      setStage: (pctVal, titleVal, subVal) => {
        minPct = Math.max(shownPct, pctVal);
        capPct = Math.max(minPct, pctVal);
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

  function aliceTr(key, fallback, lang) {
    try {
      const l = lang || (typeof window !== "undefined" && typeof window.getBelarusLanguage === "function" ? window.getBelarusLanguage() : "ru");
      if (typeof window !== "undefined" && typeof window.t === "function") {
        const val = window.t(key, l);
        if (val && val !== key) return val;
      }
    } catch {}
    return fallback;
  }

  function startBrowserThinkingUi(lang) {
    if (typeof document === "undefined" || typeof document.querySelector !== "function") {
      return { finish: () => {} };
    }
    ensureGptVisualStyles();
    const curLang = lang || (typeof window.getBelarusLanguage === "function" ? window.getBelarusLanguage() : "ru");
    const thinkingTitle = aliceTr("aliceThinkingLabel", "Alice is thinking", curLang);
    const stepLabels = [
      aliceTr("aliceStepAnalyzing", "Analyzing question…", curLang),
      aliceTr("aliceStepChecking", "Checking heritage facts…", curLang),
      aliceTr("aliceStepWriting", "Writing reply…", curLang),
    ];

    const makeThinkingNode = (stepText) => {
      const wrap = document.createElement("span");
      wrap.className = "gpt-thinking-wrap";
      const orb = document.createElement("span");
      orb.className = "gpt-thinking-orb";
      const label = document.createElement("strong");
      label.textContent = thinkingTitle;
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
    const pendingThinkText = aliceTr("aliceThinking", "Думаю…", curLang);
    if (pendingChatBubble && (pendingChatBubble.dataset?.pending === "thinking" || pendingChatBubble.textContent === pendingThinkText || /думаю|thinking/i.test(pendingChatBubble.textContent || ""))) {
      const node = makeThinkingNode(`${stepLabels[0]} · 0s`);
      pendingChatBubble.replaceChildren(node.wrap);
      stepNodes.push(node.step);
    }

    const bisonAnswer = document.getElementById("bison-answer");
    const bisonThinkText = aliceTr("bisonThinkText", "Алиса ищет ответ…", curLang);
    if (bisonAnswer && (bisonAnswer.dataset?.pending === "thinking" || bisonAnswer.textContent === bisonThinkText || /ищет ответ|searching/i.test(bisonAnswer.textContent || ""))) {
      const node = makeThinkingNode(`${stepLabels[0]} · 0s`);
      bisonAnswer.replaceChildren(node.wrap);
      stepNodes.push(node.step);
    }

    const startedAt = Date.now();
    const timer = stepNodes.length
      ? setInterval(() => {
          const sec = Math.max(0, Math.floor((Date.now() - startedAt) / 1000));
          const label = stepLabels[Math.floor(sec / 2) % stepLabels.length];
          stepNodes.forEach((s) => {
            s.textContent = `${label} · ${sec}s`;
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

  window.askAliceWithGemini = async function (text, options = {}) {
    const prompt = typeof text === "string" ? text.trim() : "";
    if (!prompt) throw new Error("Please enter a question for Alice.");
    const currentLang = (options && options.lang) || (typeof window.getBelarusLanguage === "function" ? window.getBelarusLanguage() : "ru");
    const langName = resolveAliceLangName(currentLang);
    const thinkingUi = startBrowserThinkingUi(currentLang);
    try {
      const result = await callPrimaryEndpoint({ mode: "chat", prompt: prompt.slice(0, 1200), lang: currentLang, langName }, CHAT_TIMEOUT_MS);
      if (typeof result?.text === "string" && result.text.trim()) {
        const finalReply = result.text.trim();
        thinkingUi.finish(finalReply);
        return finalReply;
      }
      throw new Error("Alice did not return an answer.");
    } catch (cfError) {
      const hfText = await askViaHfSpacesBrowser(prompt.slice(0, 800), currentLang).catch(() => "");
      if (hfText) {
        thinkingUi.finish(hfText);
        return hfText;
      }
      const wikiText = await searchWikipediaFallback(prompt, currentLang).catch(() => "");
      if (wikiText) {
        const fallbackReply = wikiText;
        thinkingUi.finish(fallbackReply);
        return fallbackReply;
      }
      thinkingUi.finish("");
      throw cfError;
    }
  };

  window.generateAliceImage = async function (request, options = {}) {
    const prompt = typeof request === "string" ? request.trim() : "";
    if (!prompt) throw new Error("Опиши, какое изображение нужно создать.");

    let preloadedPuter = null;
    try {
      const authGate = await ensurePuterAuthorizedForBrowser();
      if (authGate.checked && !authGate.authorized) {
        throw new Error("Генерация отменена: для создания изображения нужна бесплатная регистрация в Puter.");
      }
      preloadedPuter = authGate.puter || null;
    } catch (authErr) {
      throw authErr;
    }

    const curLang = (options && options.lang) || (typeof window.getBelarusLanguage === "function" ? window.getBelarusLanguage() : "ru");
    const stageUi = startBrowserImageStageUi(curLang);
    const doneLabel = aliceTr("aliceDrawingDone", "Done!", curLang);
    let succeeded = false;
    try {
      const cleanRequest =
        prompt
          .replace(
            /^(?:алиса[,\s]+)?(?:сгенерируй|генерируй|сгенерировать|создай|нарисуй|изобрази|сделай|покажи)\s+(?:мне\s+)?(?:фото|картину|картинку|изображение|иллюстрацию|рисунок|открытку)?\s*/i,
            "",
          )
          .trim() || prompt;

      stageUi.setRange(8, 16, "Алиса + Gemini…", "Ищу эталонное фото и составляю точный английский промт…");
      const matchedPlace = resolvePlaceCatalogMatch(cleanRequest);
      let referenceImageUrl = matchedPlace ? commonsPhotoUrl(matchedPlace.photoFile, 480) : "";
      let factSummary = matchedPlace ? matchedPlace.fact : "";

      if (!matchedPlace) {
        const wikiRef = await lookupWikipediaReference(cleanRequest);
        if (wikiRef?.photoUrl) referenceImageUrl = wikiRef.photoUrl;
        if (wikiRef?.summary) factSummary = wikiRef.summary;
      }

      let prepared = buildFastEnglishPrompt(cleanRequest, matchedPlace);
      let promptModelUsed = prepared.isEnglish ? "catalog-en" : "raw";

      // 0. Route through Gemini first (via Worker mode:'prompt') with 480px reference photo & 16s timeout so Vision completes
      try {
        const geminiPromptRes = await callPrimaryEndpoint(
          {
            mode: "prompt",
            prompt: cleanRequest.slice(0, 1200),
            rawRussian: cleanRequest.slice(0, 800),
            ...(matchedPlace?.en ? { catalogPrompt: matchedPlace.en } : {}),
            ...(referenceImageUrl ? { referenceImageUrl } : {}),
            ...(factSummary ? { factSummary: factSummary.slice(0, 400) } : {}),
          },
          16000,
        );
        const gPrompt = typeof geminiPromptRes?.prompt === "string" ? geminiPromptRes.prompt.trim() : "";
        if (gPrompt && /[a-zA-Z]{6,}/.test(gPrompt) && !/[\u0400-\u04FF]{4,}/.test(gPrompt)) {
          const anchorPrefix = matchedPlace && !geminiPromptRes.usedReferencePhoto ? `${matchedPlace.en}, ` : "";
          const antiCaricatureTail = /no caricature/i.test(gPrompt) ? "" : ", accurate documentary proportions, no caricature";
          prepared = { prompt: `${anchorPrefix}${gPrompt}${antiCaricatureTail}`, isEnglish: true };
          promptModelUsed = geminiPromptRes.modelUsed || "gemini-4-hydrogen";
        }
      } catch {
        // Worker unavailable — fall through to browser LLM / fast dictionary
      }

      if (!prepared.isEnglish) {
        try {
          const translated = await askViaHfSpacesBrowser(
            `Translate and expand this Russian image request into ONE crisp 30-50 word English prompt preserving real architectural proportions with NO caricature, ending with 'no caricature, no text, no watermark'. Return ONLY the English prompt:\n${cleanRequest}`,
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
        if (res && typeof window !== "undefined") {
          window.LAST_ALICE_IMAGE_MODEL = res.modelUsed || "";
          window.LAST_ALICE_IMAGE_META = {
            modelUsed: res.modelUsed || "",
            promptModelUsed,
            promptUsed: prepared.prompt,
            usedReferencePhoto: Boolean(res.usedReferencePhoto),
            at: new Date().toISOString(),
          };
          notifyPuterChanged({ quotaPaused: Boolean(exhaustedPuterToken && Date.now() < puterQuotaExhaustedUntil) });
        }
        return res
          ? {
              ...res,
              promptUsed: prepared.prompt,
              placeId: matchedPlace?.id || "",
            }
          : res;
      };

      // 0b. Photo-conditioned accuracy pass first for real landmarks (FLUX.2 Klein w/ Wikimedia ref photo)
      if (referenceImageUrl && !options?.preferPuter) {
        stageUi.setRange(16, 30, "Точная привязка к фото…", "Сверяю архитектуру с реальным снимком здания…");
        try {
          const refRes = await callPrimaryEndpoint(
            {
              mode: "image",
              prompt: prepared.prompt.slice(0, 1200),
              rawRussian: cleanRequest.slice(0, 800),
              preferReferenceOnly: true,
              ...(prepared.isEnglish ? { rawPrompt: true } : {}),
              ...(matchedPlace ? { placeId: matchedPlace.id } : {}),
              referenceImageUrl,
              ...(factSummary ? { factSummary: factSummary.slice(0, 400) } : {}),
            },
            WORKER_IMAGE_TIMEOUT_MS,
          );
          if (typeof refRes?.imageUrl === "string" && refRes.imageUrl.startsWith("data:image/")) {
            const mimeMatch = refRes.imageUrl.match(/^data:(image\/[^;]+);base64,/i);
            stageUi.setStage(100, doneLabel, aliceTr("aliceImgRefTag", "based on real photo", curLang));
            succeeded = true;
            return recordResult({
              imageUrl: refRes.imageUrl,
              mimeType: (mimeMatch && mimeMatch[1]) || "image/png",
              modelUsed: refRes.modelUsed || "Cloudflare FLUX.2",
              usedReferencePhoto: Boolean(refRes.usedReferencePhoto ?? true),
            });
          }
        } catch {
          // Fall through smoothly to Puter + open models
        }
      }

      // 1. Primary (browser zero-key): Puter.js (Z-Image-Turbo -> FLUX.2 Klein 4B -> Pruna P-Image -> FLUX Schnell)
      try {
        const puterRes = await generateViaPuterBrowser(
          prepared.prompt,
          (pct, title, sub) => {
            stageUi.setRange(pct, Math.min(42, pct + 8), title, sub);
          },
          preloadedPuter,
        );
        if (puterRes?.imageUrl) {
          stageUi.setStage(100, doneLabel, doneLabel);
          succeeded = true;
          return recordResult(puterRes);
        }
      } catch {}

      // 2. Primary pool #2 (browser zero-key): Hugging Face Spaces (Qwen-Image -> Tongyi Z-Image -> Z-Image-Turbo -> HiDream -> FLUX)
      stageUi.setRange(42, 62, aliceTr("aliceDrawingPending", "Generating…", curLang), "Hugging Face Spaces");
      try {
        const hfBrowser = await generateViaHfSpacesBrowser(prepared.prompt, (pct, title, sub) => {
          stageUi.setRange(Math.max(42, pct), Math.min(62, pct + 8), title, sub);
        });
        if (hfBrowser?.imageUrl) {
          stageUi.setStage(100, doneLabel, doneLabel);
          succeeded = true;
          return recordResult(hfBrowser);
        }
      } catch {}

      // 3. Cloudflare Worker full fallback (HF Pool -> Zhipu -> G4F -> Workers AI FLUX/Schnell/SDXL -> ModelScope -> Nano Banana)
      stageUi.setRange(62, 74, aliceTr("aliceDrawingPending", "Generating…", curLang), "Cloudflare Worker");
      try {
        const result = await callPrimaryEndpoint(
          {
            mode: "image",
            prompt: prepared.prompt.slice(0, 1200),
            rawRussian: cleanRequest.slice(0, 800),
            ...(prepared.isEnglish ? { rawPrompt: true } : {}),
            ...(matchedPlace ? { placeId: matchedPlace.id } : {}),
            ...(referenceImageUrl ? { referenceImageUrl } : {}),
            ...(factSummary ? { factSummary: factSummary.slice(0, 400) } : {}),
          },
          WORKER_IMAGE_TIMEOUT_MS,
        );
        if (typeof result?.imageUrl === "string" && result.imageUrl.startsWith("data:image/")) {
          const mimeMatch = result.imageUrl.match(/^data:(image\/[^;]+);base64,/i);
          stageUi.setStage(100, doneLabel, doneLabel);
          succeeded = true;
          return recordResult({
            imageUrl: result.imageUrl,
            mimeType: (mimeMatch && mimeMatch[1]) || "image/png",
            modelUsed: result.modelUsed || "Cloudflare Workers AI",
            usedReferencePhoto: Boolean(result.usedReferencePhoto),
          });
        }
      } catch (err) {
        cfError = err;
      }

      // 4. Optional G4F (DALL-E 3 / Flux) + Pollinations.ai (turbo / FLUX / Sana)
      try {
        const g4fRes = await generateViaG4fEndpointBrowser(prepared.prompt, (pct, title, sub) => {
          stageUi.setRange(pct, 78, title, sub);
        });
        if (g4fRes?.imageUrl) {
          stageUi.setStage(100, doneLabel, doneLabel);
          succeeded = true;
          return recordResult(g4fRes);
        }
      } catch {}

      stageUi.setRange(78, 86, aliceTr("aliceDrawingPending", "Generating…", curLang), "Pollinations");
      try {
        const pol = await generateViaPollinationsFast(prepared.prompt, (pct, title, sub) => {
          stageUi.setRange(pct, 86, title, sub);
        });
        if (pol?.imageUrl) {
          stageUi.setStage(100, doneLabel, doneLabel);
          succeeded = true;
          return recordResult(pol);
        }
      } catch {}

      // 5. Final zero-key fallback: AI Horde community GPU queue
      stageUi.setRange(86, 96, aliceTr("aliceDrawingPending", "Generating…", curLang), "AI Horde");
      try {
        const horde = await generateViaAiHordeFast(prepared.prompt, (pct, title, sub) => {
          stageUi.setRange(pct, 96, title, sub);
        });
        if (horde?.imageUrl) {
          stageUi.setStage(100, doneLabel, doneLabel);
          succeeded = true;
          return recordResult(horde);
        }
      } catch {}

      throw cfError || new Error(aliceTr("bisonImgGenFail", "Generation limit reached. Try again later.", curLang));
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
})();
