(() => {
  const DEFAULT_WORKER_URL = "https://belarus-guide-image.alexandrpolish666.workers.dev";
  const CHAT_TIMEOUT_MS = 28000;
  const IMAGE_TIMEOUT_MS = 55000;
  const HORDE_FAST_MODELS = [
    "ICBINP - I Can't Believe It's Not Photography",
    "Deliberate",
    "AlbedoBase XL (SDXL)",
    "Dreamshaper",
    "Flux.1-Schnell fp8 (Compact)",
    "Z-Image-Turbo",
    "stable_diffusion",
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

  async function generateViaPollinationsFast(englishPrompt) {
    const cleanPrompt = String(englishPrompt || "").trim().slice(0, 900);
    if (!cleanPrompt) return null;
    for (const model of ["flux", "sana"]) {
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
          params: { width: 640, height: 448, steps: 18, cfg_scale: 7, n: 1 },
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
          return `${wikiText}\n\n(Примечание: сервер ИИ временно перегружен, показана краткая справка.)`;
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

    // 2. Быстрый резерв без ключа — Pollinations.ai (FLUX / Sana)
    try {
      const pol = await generateViaPollinationsFast(prepared.prompt);
      if (pol?.imageUrl) return pol;
    } catch {}

    // 3. Бесплатный резерв без ключа — активные воркеры AI Horde
    try {
      const horde = await generateViaAiHordeFast(prepared.prompt);
      if (horde?.imageUrl) return horde;
    } catch {}

    throw cfError || new Error("Дневной лимит генерации временно исчерпан. Попробуй повторить запрос чуть позже.");
  };
})();
