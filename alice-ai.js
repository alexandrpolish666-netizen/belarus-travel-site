(() => {
  const DEFAULT_WORKER_URL = "https://belarus-guide-image.alexandrpolish666.workers.dev";
  const CHAT_TIMEOUT_MS = 28000;
  const IMAGE_TIMEOUT_MS = 55000;
  const HORDE_FAST_MODELS = [
    "ICBINP - I Can't Believe It's Not Photography",
    "Deliberate",
    "Dreamshaper",
    "stable_diffusion",
  ];

  const BROWSER_HF_SPACES = [
    {
      label: "Z-Image-Turbo",
      host: "https://mrfakename-z-image-turbo.hf.space",
      endpoint: "/generate_image",
      buildData: (prompt) => [prompt, 768, 1024, 8, Math.floor(Math.random() * 2147483647), true],
    },
    {
      label: "FLUX.2 Klein 4B",
      host: "https://black-forest-labs-flux-2-klein-4b.hf.space",
      endpoint: "/infer",
      buildData: (prompt) => [prompt, [], "Distilled (4 steps)", 0, true, 1024, 768, 4, 1, false],
    },
    {
      label: "Tongyi Z-Image-Turbo",
      host: "https://tongyi-mai-z-image-turbo.hf.space",
      endpoint: "/generate",
      buildData: (prompt) => [prompt, "1024x768 ( 4:3 )", Math.floor(Math.random() * 2147483647), 8, 3, true, []],
    },
    {
      label: "FLUX.1 Krea Dev",
      host: "https://mcp-tools-flux-1-krea-dev.hf.space",
      endpoint: "/infer",
      buildData: (prompt) => [prompt, 0, true, 1024, 768, 4.5, 20],
    },
    {
      label: "SDXL Flash",
      host: "https://kingnish-sdxl-flash.hf.space",
      endpoint: "/run",
      buildData: (prompt) => [prompt, "", false, 0, 1024, 768, 3.0, 8, true],
    },
  ];

  function workerUrl() {
    const raw = typeof window.ALICE_IMAGE_WORKER_URL === "string" ? window.ALICE_IMAGE_WORKER_URL.trim() : "";
    return /^https:\/\//i.test(raw) ? raw : DEFAULT_WORKER_URL;
  }

  function commonsPhotoUrl(file, width = 768) {
    return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=${width}`;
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
    const markerMatch = String(query || "").match(/(?:Вопрос пользователя|Question):\s*([\s\S]+)$/i);
    let cleanQuery = (markerMatch ? markerMatch[1] : String(query || ""))
      .replace(/^(?:алиса[,\s]+)?(?:расскажи|подскажи|что такое|кто такой|где находится|покажи|найди|зачем|почему|как|какой|какая|какие)\s+(?:о|об|про|мне|в|у|на)?\s*/i, "")
      .replace(/[?!.]+$/g, "")
      .trim();
    if (/^зубр(?:ов|ах|ам|ами|е|а|у|ы)?$/i.test(cleanQuery) || (/зубр/i.test(cleanQuery) && cleanQuery.split(/\s+/).length >= 2)) {
      cleanQuery = "Зубр";
    }
    if (
      cleanQuery.length < 4 ||
      /^(?:привет|здравствуй|здравствуйте|салют|хай|ку|как дела|кто ты|что ты умеешь|спасибо|пока)$/i.test(cleanQuery)
    ) {
      return "";
    }
    const url = new URL("https://ru.wikipedia.org/w/api.php");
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
    if (!response.ok || !data?.query?.pages) return "";
    const pages = Object.values(data.query.pages).sort((a, b) => Number(a?.index ?? 99) - Number(b?.index ?? 99));
    const best = pages[0];
    return best?.extract ? `${best.title ? `${best.title}. ` : ""}${best.extract.trim()}` : "";
  }

  async function generateViaHfSpacesBrowser(englishPrompt) {
    const cleanPrompt = String(englishPrompt || "").trim().slice(0, 900);
    if (!cleanPrompt) return null;
    for (const sp of BROWSER_HF_SPACES) {
      try {
        const { response: submitRes, data: postJson } = await fetchJsonWithTimeout(
          `${sp.host}/gradio_api/call${sp.endpoint}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ data: sp.buildData(cleanPrompt) }),
          },
          8000,
        );
        const eventId = postJson?.event_id;
        if (!submitRes.ok || !eventId) continue;

        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 22000);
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

        const lines = rawSse.split(/\r?\n/);
        let curEv = "";
        const events = [];
        for (const line of lines) {
          if (line.startsWith("event:")) curEv = line.slice(6).trim();
          else if (line.startsWith("data:")) {
            let parsed = line.slice(5).trim();
            try { parsed = JSON.parse(parsed); } catch {}
            events.push({ event: curEv, data: parsed });
          }
        }
        if (events.some((ev) => ev.event === "error")) continue;
        const completeEv = [...events].reverse().find((ev) => ev.event === "complete");
        const first = Array.isArray(completeEv?.data) ? completeEv.data[0] : completeEv?.data;
        const imgObj = first && typeof first === "object" ? (Array.isArray(first) ? first[0] : first) : null;
        const imgUrl = imgObj?.url || (imgObj?.path ? `${sp.host}/gradio_api/file=${String(imgObj.path).replace(/^\/+/, "")}` : "");
        if (!imgUrl) continue;

        const imgCtrl = new AbortController();
        const imgTimer = setTimeout(() => imgCtrl.abort(), 14000);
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

  async function generateViaPollinationsFast(englishPrompt) {
    const cleanPrompt = String(englishPrompt || "").trim().slice(0, 900);
    if (!cleanPrompt) return null;
    for (const model of ["turbo", "flux", "sana"]) {
      const seed = Math.floor(Math.random() * 2147483647);
      const url =
        `https://image.pollinations.ai/prompt/${encodeURIComponent(cleanPrompt)}` +
        `?width=1024&height=768&model=${encodeURIComponent(model)}&nologo=true&seed=${seed}`;
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 14000);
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
          params: { sampler_name: "k_euler_a", width: 512, height: 384, steps: 12, cfg_scale: 7, n: 1 },
          nsfw: false,
          censor_nsfw: true,
          trusted_workers: false,
          r2: true,
        }),
      },
      12000,
    );
    if (!submitRes.ok || !queued?.id) return null;

    for (let attempt = 0; attempt < 9; attempt += 1) {
      await new Promise((r) => setTimeout(r, 4000));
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
        background: rgba(28, 24, 20, 0.68);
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
        opacity: 0.82;
        font-size: 11px;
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
        width: 12%;
        border-radius: 999px;
        background: linear-gradient(90deg, #f3b868, #ffe5b8);
        transition: width 0.55s cubic-bezier(0.22, 1, 0.36, 1);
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
        opacity: 0.78;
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
    pct.textContent = "12%";
    row.append(titleWrap, pct);

    const sub = document.createElement("div");
    sub.className = "gpt-stage-sub";
    sub.textContent = "Анализирую запрос и композицию…";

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
      return { setStage: () => {}, finish: () => {} };
    }
    ensureGptVisualStyles();
    const views = [];

    const pendingChatBubble = document.querySelector(".guide-chat-log .guide-chat-message.alice:last-child");
    if (pendingChatBubble && /созда[её]т|подбирает сцену/i.test(pendingChatBubble.textContent || "")) {
      const p = pendingChatBubble.querySelector("p");
      if (p) p.textContent = "";
      const card = createStageCardElement("");
      pendingChatBubble.appendChild(card.stage);
      views.push(card);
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

    const steps = [
      { pct: 15, title: "Создаю изображение…", sub: "Анализирую запрос и композицию…" },
      { pct: 38, title: "Идёт проявка…", sub: "Подбираю эталон, ракурс и свет…" },
      { pct: 64, title: "Набрасываю сцену…", sub: "Формирую архитектуру и палитру…" },
      { pct: 85, title: "Прорисовываю детали…", sub: "Добавляю глубину и фактуру…" },
      { pct: 94, title: "Финальная проявка…", sub: "Почти готово…" },
    ];
    let stepIdx = 0;

    const applyStage = (pctVal, titleVal, subVal) => {
      views.forEach((v) => {
        v.titleText.textContent = titleVal;
        v.pct.textContent = `${pctVal}%`;
        v.sub.textContent = subVal;
        v.fill.style.width = `${pctVal}%`;
      });
    };

    const timer = views.length
      ? setInterval(() => {
          if (stepIdx < steps.length - 1) stepIdx += 1;
          const s = steps[stepIdx];
          applyStage(s.pct, s.title, s.sub);
        }, 2000)
      : null;

    return {
      setStage: (pctVal, titleVal, subVal) => applyStage(pctVal, titleVal, subVal),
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
      const node = makeThinkingNode("Изучаю вопрос…");
      pendingChatBubble.replaceChildren(node.wrap);
      stepNodes.push(node.step);
    }

    const bisonAnswer = document.getElementById("bison-answer");
    if (bisonAnswer && /ищет ответ/i.test(bisonAnswer.textContent || "")) {
      const node = makeThinkingNode("Изучаю вопрос…");
      bisonAnswer.replaceChildren(node.wrap);
      stepNodes.push(node.step);
    }

    const stepLabels = ["Изучаю вопрос…", "Сверяюсь с картой и фактами…", "Формулирую ответ…"];
    let stepIdx = 0;
    const timer = stepNodes.length
      ? setInterval(() => {
          stepIdx = (stepIdx + 1) % stepLabels.length;
          stepNodes.forEach((s) => {
            s.textContent = stepLabels[stepIdx];
          });
        }, 1250)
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
    const thinkingUi = startBrowserThinkingUi();
    try {
      const result = await callCloudflareWorker({ mode: "chat", prompt: prompt.slice(0, 1200) }, CHAT_TIMEOUT_MS);
      if (typeof result.text === "string" && result.text.trim()) {
        const finalReply = result.text.trim();
        thinkingUi.finish(finalReply);
        return finalReply;
      }
      throw new Error("Алиса не вернула ответ. Попробуй ещё раз.");
    } catch (cfError) {
      if (cfError?.status === 502 || cfError?.status === 429 || cfError?.name === "AbortError") {
        const wikiText = await searchWikipediaFallback(prompt).catch(() => "");
        if (wikiText) {
          const fallbackReply = `${wikiText}\n\n(Примечание: сервер ИИ временно перегружен, показана краткая справка.)`;
          thinkingUi.finish(fallbackReply);
          return fallbackReply;
        }
      }
      thinkingUi.finish("");
      throw cfError;
    }
  };

  window.generateAliceImage = async function (request) {
    const prompt = typeof request === "string" ? request.trim() : "";
    if (!prompt) throw new Error("Опиши, какое изображение нужно создать.");

    const stageUi = startBrowserImageStageUi();
    let succeeded = false;
    try {
      const cleanRequest =
        prompt
          .replace(
            /^(?:алиса[,\s]+)?(?:сгенерируй|генерируй|сгенерировать|создай|нарисуй|изобрази|сделай|покажи)\s+(?:мне\s+)?(?:фото|картину|картинку|изображение|иллюстрацию|рисунок|открытку)?\s*/i,
            "",
          )
          .trim() || prompt;

      const matchedPlace = resolvePlaceCatalogMatch(cleanRequest);
      let referenceImageUrl = matchedPlace ? commonsPhotoUrl(matchedPlace.photoFile, 768) : "";
      let factSummary = matchedPlace ? matchedPlace.fact : "";

      if (!matchedPlace) {
        const wikiRef = await lookupWikipediaReference(cleanRequest);
        if (wikiRef?.photoUrl) referenceImageUrl = wikiRef.photoUrl;
        if (wikiRef?.summary) factSummary = wikiRef.summary;
      }

      const prepared = buildFastEnglishPrompt(cleanRequest, matchedPlace);
      let cfError = null;

      // 1. Cloudflare Worker (Gemini 4 Hydrogen Vision + FLUX.2 Klein 9B/4B + reference photo)
      try {
        const result = await callCloudflareWorker(
          {
            mode: "image",
            prompt: prepared.prompt.slice(0, 1200),
            rawRussian: cleanRequest.slice(0, 800),
            ...(prepared.isEnglish ? { rawPrompt: true } : {}),
            ...(matchedPlace ? { placeId: matchedPlace.id } : {}),
            ...(referenceImageUrl ? { referenceImageUrl } : {}),
            ...(factSummary ? { factSummary: factSummary.slice(0, 400) } : {}),
          },
          IMAGE_TIMEOUT_MS,
        );
        if (typeof result.imageUrl === "string" && result.imageUrl.startsWith("data:image/")) {
          stageUi.setStage(100, "Готово!", "Проявляю изображение…");
          succeeded = true;
          return {
            imageUrl: result.imageUrl,
            mimeType: "image/jpeg",
            modelUsed: result.modelUsed || "@cf/black-forest-labs/flux-2-klein-9b",
            usedReferencePhoto: Boolean(result.usedReferencePhoto),
          };
        }
      } catch (err) {
        cfError = err;
      }

      // 2. Прямые бесплатные пространства Hugging Face в браузере (свой IP пользователя)
      stageUi.setStage(52, "Идёт проявка…", "Подключаю быстрый генератор…");
      try {
        const hfBrowser = await generateViaHfSpacesBrowser(prepared.prompt);
        if (hfBrowser?.imageUrl) {
          stageUi.setStage(100, "Готово!", "Проявляю изображение…");
          succeeded = true;
          return hfBrowser;
        }
      } catch {}

      // 3. Быстрый резерв без ключа — Pollinations.ai (turbo / FLUX / Sana)
      stageUi.setStage(74, "Прорисовываю детали…", "Формирую финальный свет и текстуры…");
      try {
        const pol = await generateViaPollinationsFast(prepared.prompt);
        if (pol?.imageUrl) {
          stageUi.setStage(100, "Готово!", "Проявляю изображение…");
          succeeded = true;
          return pol;
        }
      } catch {}

      // 4. Бесплатный резерв без ключа — быстрые low-kudos воркеры AI Horde
      stageUi.setStage(88, "Финальная проявка…", "Завершаю рендер изображения…");
      try {
        const horde = await generateViaAiHordeFast(prepared.prompt);
        if (horde?.imageUrl) {
          stageUi.setStage(100, "Готово!", "Проявляю изображение…");
          succeeded = true;
          return horde;
        }
      } catch {}

      throw cfError || new Error("Дневной лимит генерации временно исчерпан. Попробуй повторить запрос чуть позже.");
    } finally {
      stageUi.finish(succeeded);
    }
  };
})();
