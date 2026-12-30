(() => {
  let run = 0;
  let audioEl = null;
  let sharedAudio = typeof Audio !== "undefined" ? new Audio() : null;
  let audioUnlocked = false;
  let objectUrl = "";
  let activeReq = null;
  let activeChannel = null;
  let activeStateCb = null;
  let speechKeepAlive = null;

  const SILENT_WAV =
    "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

  const STORAGE_KEY = "alice-speak-replies";
  const ALICE_KEY = STORAGE_KEY + "-alice-v2";
  const storage = typeof localStorage !== "undefined" ? localStorage : null;
  if (storage) {
    try {
      if (storage.getItem(ALICE_KEY) === null) storage.setItem(ALICE_KEY, "true");
      storage.removeItem(STORAGE_KEY);
    } catch {}
  }

  const enabled = {
    alice: storage ? storage.getItem(ALICE_KEY) !== "false" : true,
    bison: storage ? storage.getItem(STORAGE_KEY + "-bison") === "true" : false,
  };

  const MALE_VOICE_RE = /(\bdmitr\w*|\bpavel|\bivan\b|\balexander|\baleksandr|\bserge[yi]|\bnikola[iy]|\bboris|\bmikhail|\byur[iy]|\bvladimir|\bmaxim\b|\bmaksim|\bartem\b|\bfedor|\bfyodor|\boleg\b|\banton\b|\bigor\b|\bkirill|\broman\b|\bdenis|\bilya\b|\begor\b|\bstepan|\bsemyon|\btimur|\bvadim|\bvaler[iy]|\bvital[iy]|\bviktor|\bvictor\b|\bvyacheslav|\byaroslav|\bevgen[iy]|\bgleb\b|\bkonstantin|\bleonid|\banatol[iy]|\barkad[iy]|\bgennad[iy]|\bstanislav|\brostislav|\bsvyatoslav|\bvasil[iy]|\bpyotr|\btaras|\bbohdan|\bostap|\bdmytro|\bmykola|\bandrii|\bserhii|\bdavid|\bgeorge|\bmark\b|\brichard|\bjames|\bjohn\b|\bpaul\b|\bmichael|\bguy\b|\bandrew|\bchristopher|\bthomas|\bdaniel\b|\bryan\b|\bkevin|\bbrian|\bpatrick|\brobert\b|\boliver|\barthur|\baaron|\bgordon|\bbruce|\bfred\b|\balbert\b|\bralph\b|\beddy\b|\breed\b|\bgrandpa\b|\bpeter\b|\bwilliam|\bhenry\b|\bcharles|\bedward|\bsteven|\bstephen|\beric\b|\bjason|\bjustin|\bnathan|\bsam\b|\bsamuel|\bbenjamin|\bmatthew|\bjoseph|\banthony|\bjoshua|\bnicholas|\bsean\b|\bliam\b|\bnoah\b|\bethan|\blucas|\bmason|\blogan|\bjacob|\bdylan|\bluke\b|\bgabriel|\bisaac|\bcaleb|\bchristian|\bhunter|\badrian\b|\bmarek|\bkrzysztof|\badam\b|\bpiotr|\bpawel|\bpaweł|\bjan\b|\btomasz|\bbartosz|\bjacek|\bjakub|\bmichal|\bmichał|\blukasz|\błukasz|\bkacper|\bmateusz|\bandrzej|\bmaciej|\bwojciech|\bmarcin|\bsebastian|\bstanislaw|\bstanisław|\bgrzegorz|\bkamil\b|\bhubert|\bszymon|\bdawid|\bdominik|\brafal|\brafał|\bartur\b|\bdariusz|\bmariusz|\bzbigniew|\bhenryk|\bkazimierz|\btadeusz|\bjozef|\bjózef|\bmarian\b|\bryszard|\bjerzy|\bleszek|\bkarol\b|\boskar|\bpatryk|\bdamian|\bfilip\b|\bwiktor|\bmikolaj|\bmikołaj|\bantoni\b|\bfranciszek|\bstefan|\bconrad|\bhans\b|\bkarl\b|\blukas|\bmarkus|\bmartin\b|\bflorian|\bjonas|\bfelix|\bleon\b|\bmax\b|\bmoritz|\btobias|\bdieter|\bwerner|\bhelmut|\bklaus|\bjürgen|\bjuergen|\bwolfgang|\bhenri\b|\bpierre|\bjean\b|\bnicolas|\bjacques|\bantoine|\bbenoit|\bbenoît|\bfrancois|\bfrançois|\bguillaume|\blaurent|\bmathieu|\bolivier|\bphilippe|\byann\b|\balain|\bmichel\b|\bpablo|\bdiego|\bcarlos|\bmiguel|\bjorge|\bjuan\b|\bjosé\b|\bjose\b|\bluis\b|\bjavier|\balberto|\balejandro|\bsergio|\bfernando|\brafael\b|\bhector|\bhéctor|\benrique|\balvaro|\bálvaro|\bluca\b|\bmarco|\bmatteo|\blorenzo|\bgiorgio|\bgiuseppe|\bgiovanni|\bfrancesco|\balessandro|\bstefano|\bdavide|\bfederico|\briccardo|\bjoao|\bjoão|\bpedro|\brui\b|\btiago|\bdiogo|\bbruno|\bandre\b|\bandré\b|\bwillem|\bmaarten|\bhenrik|\bjohan\b|\banders|\berik\b|\blars\b|\bmikkel|\bsoren|\bsøren|\bkasper|\bkenji|\botoya|\bichiro|\bkeita|\bmin-ho|\bminho|\byunxi|\byunyang|\byunjian|\bkangkang|\barjun|\brishi|\bmadhur|\bprabhat|\bali\b|\bomar\b|\byoussef|\bmaged|\btarik|\bhamed|\bshakir|\bemre\b|\bmehmet|\bahmet|\bmustafa|\bkerem|\btolga|\bxander|\bmale\b|\bman\b|\bboy\b|\bmister\b)/i;

  const FEMALE_VOICE_WHITELIST_RE = /(irina|milena|svetlana|zofia|paulina|agnieszka|ewa|maja|ola\b|kasia|aria|jenny|alena|alyona|arina|daria|dasha|ekaterina|elena|yelena|katya|katja|kate\b|tatyana|tatiana|tanya|natalia|natasha|olga|vika|victoria|yulia|anna|anya|maria|masha|marina|oxana|oksana|vera\b|polina|lesya|alisa|alice|kore|eva\b|sarah|sara\b|emma|clara|samantha|hedda|amelie|amélie|denise|lucia|helena|elsa|joanna|nanami|sunhi|xiaoxiao|xiaoyi|xiaomo|yaoyao|huihui|hanhan|zhiyu|tracy|zira|hazel|susan|catherine|helen|linda|sophie|charlotte|chloe|chloé|camille|marie|julie|laura|julia|marlene|vicki|petra|steffi|monica|mónica|paula|sofia|sofía|carmen|valentina|chiara|federica|bianca|isabella|beatriz|camila|luciana|fernanda|claire|ellen|astrid|freja|ingrid|nora\b|satu|yelda|carmit|lekha|kyoko|sora\b|yuna|ting-?ting|meijia|sin-?ji|libby|sonia|serena|martha|moira|karen|tessa|veena|fiona|allison|ava\b|zoe\b|nicky|kathy|shelley|sandy|zuzana|iveta|viktoria|ioana|esther|damayanti|kanya|linh|aruna|nida|laila|salma|zariyah|fatima|yasmin|amira|daniela|ivana|jana\b|marketa|markéta|martina|katerina|antonia|michaela|aleksandra|alexandra|roberta|google|female|woman|girl)/i;

  function isMaleVoiceName(name) {
    const clean = String(name || "").trim();
    if (!clean) return false;
    return MALE_VOICE_RE.test(clean);
  }

  function isFemaleVoiceName(name) {
    const clean = String(name || "").trim();
    if (!clean || isMaleVoiceName(clean)) return false;
    return FEMALE_VOICE_WHITELIST_RE.test(clean);
  }

  function romanToInt(roman) {
    const str = String(roman || "").toUpperCase().trim();
    if (!/^[IVXL]{1,7}$/.test(str)) return 0;
    const map = { I: 1, V: 5, X: 10, L: 50 };
    let total = 0;
    for (let i = 0; i < str.length; i += 1) {
      const cur = map[str[i]] || 0;
      const next = map[str[i + 1]] || 0;
      if (cur < next) total -= cur;
      else total += cur;
    }
    return total >= 1 && total <= 30 ? total : 0;
  }

  const RU_ORD_GEN = [
    "", "первого", "второго", "третьего", "четвёртого", "пятого", "шестого", "седьмого",
    "восьмого", "девятого", "десятого", "одиннадцатого", "двенадцатого", "тринадцатого",
    "четырнадцатого", "пятнадцатого", "шестнадцатого", "семнадцатого", "восемнадцатого",
    "девятнадцатого", "двадцатого", "двадцать первого",
  ];
  const RU_ORD_PREP = [
    "", "первом", "втором", "третьем", "четвёртом", "пятом", "шестом", "седьмом",
    "восьмом", "девятом", "десятом", "одиннадцатом", "двенадцатом", "тринадцатом",
    "четырнадцатом", "пятнадцатом", "шестнадцатом", "семнадцатом", "восемнадцатом",
    "девятнадцатом", "двадцатом", "двадцать первом",
  ];
  const BE_ORD_GEN = [
    "", "першага", "другога", "трэцяга", "чацвёртага", "пятага", "шостага", "сёмага",
    "восьмага", "дзявятага", "дзясятага", "адзінаццатага", "дванаццатага", "трынаццатага",
    "чатырнаццатага", "пятнаццатага", "шаснаццатага", "сямнаццатага", "васямнаццатага",
    "дзевятнаццатага", "дваццатага", "дваццаць першага",
  ];
  const BE_ORD_LOC = [
    "", "пе́ршым", "другі́м", "трэ́цім", "чацвёртым", "пя́тым", "шо́стым", "сёмым",
    "во́сьмым", "дзявя́тым", "дзяся́тым", "адзіна́ццатым", "двана́ццатым", "трына́ццатым",
    "чатырна́ццатым", "пятна́ццатым", "шасна́ццатым", "сямна́ццатым", "васямна́ццатым",
    "дзевятна́ццатым", "два́ццатым", "два́ццаць пе́ршым",
  ];
  function pluralUnitWord(numStr, one, few, many) {
    const s = String(numStr || "").replace(",", ".");
    if (s.includes(".")) return few;
    const n = Math.abs(Math.floor(Number(s)));
    if (!Number.isFinite(n)) return many;
    const mod100 = n % 100;
    const mod10 = n % 10;
    if (mod100 >= 11 && mod100 <= 14) return many;
    if (mod10 === 1) return one;
    if (mod10 >= 2 && mod10 <= 4) return few;
    return many;
  }
  const PL_ORD_GEN = [
    "", "pierwszego", "drugiego", "trzeciego", "czwartego", "piątego", "szóstego", "siódmego",
    "ósmego", "dziewiątego", "dziesiątego", "jedenastego", "dwunastego", "trzynastego",
    "czternastego", "piętnastego", "szesnastego", "siedemnastego", "osiemnastego",
    "dziewiętnastego", "dwudziestego", "dwudziestego pierwszego",
  ];
  const PL_ORD_LOC = [
    "", "pierwszym", "drugim", "trzecim", "czwartym", "piątym", "szóstym", "siódmym",
    "ósmym", "dziewiątym", "dziesiątym", "jedenastym", "dwunastym", "trzynastym",
    "czternastym", "piętnastym", "szesnastym", "siedemnastym", "osiemnastym",
    "dziewiętnastym", "dwudziestym", "dwudziestym pierwszym",
  ];
  const EN_ORD = [
    "", "first", "second", "third", "fourth", "fifth", "sixth", "seventh",
    "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth",
    "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth",
    "nineteenth", "twentieth", "twenty-first",
  ];
  const IT_ORD = [
    "", "primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo",
    "ottavo", "nono", "decimo", "undicesimo", "dodicesimo", "tredicesimo",
    "quattordicesimo", "quindicesimo", "sedicesimo", "diciassettesimo", "diciottesimo",
    "diciannovesimo", "ventesimo", "ventunesimo",
  ];
  const FR_ORD = [
    "", "premier", "deuxième", "troisième", "quatrième", "cinquième", "sixième", "septième",
    "huitième", "neuvième", "dixième", "onzième", "douzième", "treizième",
    "quatorzième", "quinzième", "seizième", "dix-septième", "dix-huitième",
    "dix-neuvième", "vingtième", "vingt et unième",
  ];
  const ES_ORD = [
    "", "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "séptimo",
    "octavo", "noveno", "décimo", "undécimo", "duodécimo", "decimotercero",
    "decimocuarto", "decimoquinto", "decimosexto", "decimoséptimo", "decimoctavo",
    "decimonoveno", "vigésimo", "vigésimo primero",
  ];

  const SMALL_CARDINALS = {
    ru: ["ноль", "оди́н", "два", "три", "четы́ре", "пять", "шесть", "семь", "во́семь", "де́вять", "де́сять", "оди́ннадцать", "двена́дцать", "трина́дцать", "четы́рнадцать", "пятна́дцать", "шестна́дцать", "семна́дцать", "восемна́дцать", "девятна́дцать", "два́дцать"],
    be: ["нуль", "адзі́н", "два", "тры", "чаты́ры", "пяць", "шэсць", "сем", "во́сем", "дзе́вяць", "дзе́сяць", "адзіна́ццаць", "двана́ццаць", "трына́ццаць", "чатырна́ццаць", "пятна́ццаць", "шасна́ццаць", "сямна́ццаць", "васямна́ццаць", "дзевятна́ццаць", "два́ццаць"],
    pl: ["zero", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć", "dziesięć", "jedenaście", "dwanaście", "trzynaście", "czternaście", "piętnaście", "szesnaście", "siedemnaście", "osiemnaście", "dziewiętnaście", "dwadzieścia"],
    en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"],
    de: ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn", "zwanzig"],
    fr: ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf", "vingt"],
    es: ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte"],
    it: ["zero", "uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici", "diciassette", "diciotto", "diciannove", "venti"],
    tr: ["sıfır", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on", "on bir", "on iki", "on üç", "on dört", "on beş", "on altı", "on yedi", "on sekiz", "on dokuz", "yirmi"],
  };

  function toCardinalWord(lang, nStr) {
    const num = Number(nStr);
    const tbl = SMALL_CARDINALS[lang];
    if (tbl && Number.isInteger(num) && num >= 0 && num < tbl.length) return tbl[num];
    return nStr;
  }

  function toOrdinalWord(table, n) {
    return (n >= 1 && n < table.length && table[n]) ? table[n] : String(n);
  }

  function expandNovitskyInitialsForTts(rawText, lang = "ru") {
    const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
    const text = String(rawText || "");
    if (!text) return "";
    if (base === "be") {
      return text
        .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ы|ый|ий)(?!\p{L})/giu, "Алег Віктаравіч Навіцкі")
        .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ага|ого)(?!\p{L})/giu, "Алега Віктаравіча Навіцкага")
        .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(аму|ому)(?!\p{L})/giu, "Алегу Віктаравічу Навіцкаму")
        .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ім|ым|им)(?!\p{L})/giu, "Алегам Віктаравічам Навіцкім")
        .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(\p{L}*)(?!\p{L})/giu, "Алега Віктаравіча Навіцкага")
        .replace(/((?<!\p{L})(?:імя|ім\.|имени|им\.|памяці|ад|для|пра|без|ля)\s+)(?:[Аа]\.\s*[УуВв]|[Оо]\.\s*[Вв])(?:\.|(?![\p{L}\d]))/giu, "$1Алега Віктаравіча Навіцкага")
        .replace(/(?<!\p{L})(?:[Аа]\.\s*[УуВв]|[Оо]\.\s*[Вв])(?:\.|(?![\p{L}\d]))/giu, "Алег Віктаравіч Навіцкі");
    }
    if (base === "pl") {
      return text
        .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowickiego|Novitskogo)(?!\p{L})/giu, "Olega Wiktorowicza Nowickiego")
        .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowicki\p{L}*|Novitsk\p{L}*)(?!\p{L})/giu, "Oleg Wiktorowicz Nowicki")
        .replace(/(\bim\.\s+)(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)(?!\p{L})/giu, "$1Olega Wiktorowicza Nowickiego")
        .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.)(?!\p{L})/giu, "Oleg Wiktorowicz Nowicki");
    }
    if (base === "de") {
      return text
        .replace(/(?<!\p{L})im\.\s*(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowitzki|Nowizki|Nowickiego|Nowicki|Novitsky)(?!\p{L})/giu, "benannt nach Oleg Wiktorowitsch Nowitzki")
        .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowitzki|Nowizki|Nowickiego|Nowicki|Novitsky)(?!\p{L})/giu, "Oleg Wiktorowitsch Nowitzki")
        .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.)(?!\p{L})/giu, "Oleg Wiktorowitsch Nowitzki");
    }
    if (base !== "ru") {
      return text
        .replace(/(?<!\p{L})(?:O\.\s*V\.|О\.\s*В\.)\s*(?:Novitsk\p{L}*|Новицк\p{L}*)(?!\p{L})/giu, "Oleg Viktorovich Novitsky")
        .replace(/(?<!\p{L})O\.\s*V\.(?!\p{L})/giu, "Oleg Viktorovich Novitsky");
    }
    return text
      .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(ий|ый)(?!\p{L})/giu, "Олег Викторович Новицкий")
      .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(ого)(?!\p{L})/giu, "Олега Викторовича Новицкого")
      .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(ому)(?!\p{L})/giu, "Олегу Викторовичу Новицкому")
      .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(им)(?!\p{L})/giu, "Олегом Викторовичем Новицким")
      .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(ом)(?!\p{L})/giu, "Олеге Викторовиче Новицком")
      .replace(/(?<!\p{L})О\.\s*В\.?\s*(?:Новицк|Новитск)(\p{L}*)(?!\p{L})/giu, "Олега Викторовича Новицкого")
      .replace(/((?<!\p{L})(?:имени|им\.|имя|памяти|от|для|у|про|без|кроме|вокруг|ради)\s+)О\.\s*В(?:\.|(?![\p{L}\d]))/giu, "$1Олега Викторовича Новицкого")
      .replace(/((?<!\p{L})(?:к|по|благодаря)\s+)О\.\s*В(?:\.|(?![\p{L}\d]))/giu, "$1Олегу Викторовичу Новицкому")
      .replace(/((?<!\p{L})(?:о|об)\s+)О\.\s*В(?:\.|(?![\p{L}\d]))/giu, "$1Олеге Викторовиче Новицком")
      .replace(/(?<!\p{L})О\.\s*В(?:\.|(?![\p{L}\d]))/giu, "Олег Викторович Новицкий");
  }

  function normalizeBelarusianForTTS(raw) {
    let text = String(raw || "")
      .normalize("NFC")
      .replace(/https?:\/\/\S+/gi, "")
      .replace(/```[\s\S]*?```/g, " ")
      .replace(/`([^`]*)`/g, "$1")
      .replace(/^\s{0,3}#{1,6}\s+/gm, "")
      .replace(/^\s*[-*•+]\s+/gm, "")
      .replace(/^\s*\d+\.\s+/gm, "")
      .replace(/[*_`#>~]+/g, " ")
      .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA\u25A0-\u25FF]/gu, " ")
      .replace(/[🔊🔇⏳▶■⏹⬇🔄⚙☁⚡📍🛠✓✦♥♡↗▾▴]/g, " ")
      .replace(/\s+\/\s+/g, ", ")
      .replace(/\s*[·•→]\s*/g, ", ")
      .replace(/\s+[—–]\s+/g, ", ");

    text = expandNovitskyInitialsForTts(text, "be")
      .replace(/№\s*(\d{1,2})(?!\d)/g, (_, n) => `ну́мар ${toCardinalWord("be", n)}`)
      .replace(/№\s*/g, "ну́мар ")
      .replace(/(?<!\p{L})ВКЛ(?!\p{L})/gu, "Вялікага Княства Літоўскага")
      .replace(/(?<!\p{L})св\.\s+(Еўфрасін\p{L}*|Сафі\p{L}*|Троіц\p{L}*)/giu, "святой $1")
      .replace(/(?<!\p{L})св\.\s+/giu, "святога ")
      .replace(/(?<!\p{L})[уў]\s+(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "з $1 па $2 гады")
      .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "$1 — $2 гады")
      .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})(?!\p{L})/giu, "$1 — $2")
      .replace(/(?<!\p{L})г\.\s+(?=\p{Lu})/gu, "горада ")
      .replace(/(\d{3,4})\s*гг\./giu, "$1 гады")
      .replace(/(\d{3,4})\s*г\.(?!\p{L})/giu, "$1 год")
      .replace(/(?<!\p{L})г\.\s+/giu, "горад ")
      .replace(/(?<!\p{L})ім\.\s+/giu, "імя ")
      .replace(/(?<!\p{L})вул\.\s+/giu, "вуліца ")
      .replace(/(?<!\p{L})р\.\s+/giu, "рака ")
      .replace(/(?<!\p{L})[уў]\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:стст\.|ст\.|вв\.|в\.|стагоддзяў|стагоддзя|стагоддзі|стагоддзях)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToInt(r1);
        const n2 = romanToInt(r2);
        return n1 && n2 ? `у ${toOrdinalWord(BE_ORD_LOC, n1)} — ${toOrdinalWord(BE_ORD_LOC, n2)} стаго́ддзях` : _;
      })
      .replace(/(?<!\p{L})[уў]\s+([IVXL]{1,6})\s*(?:ст\.|в\.|стагоддзя|стагоддзі|стагоддзе)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToInt(r1);
        return n1 ? `у ${toOrdinalWord(BE_ORD_LOC, n1)} стаго́ддзі` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:стст\.|ст\.|вв\.|в\.|стагоддзяў|стагоддзя|стагоддзі)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToInt(r1);
        const n2 = romanToInt(r2);
        return n1 && n2 ? `${toOrdinalWord(BE_ORD_GEN, n1)} — ${toOrdinalWord(BE_ORD_GEN, n2)} стаго́ддзяў` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:ст\.|в\.|стагоддзя|стагоддзі|стагоддзе)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToInt(r1);
        return n1 ? `${toOrdinalWord(BE_ORD_GEN, n1)} стаго́ддзя` : _;
      })
      .replace(/(?<!\p{L})(II|III|IV|VI|VII|VIII|IX|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXI|V|X)(?!\p{L})/g, (_, r1) => {
        const n1 = romanToInt(r1);
        return n1 ? toOrdinalWord(BE_ORD_GEN, n1) : _;
      })
      .replace(/(?<!\p{L})стст\./giu, "стаго́ддзяў")
      .replace(/(?<!\p{L})ст\./giu, "стаго́ддзе")
      .replace(/(\d+)\s*в\.(?!\p{L})/giu, "$1 стаго́ддзе")
      .replace(/(?<!\p{L})в\.\s+/giu, "вёска ")
      .replace(/(?<!\p{L})в\.(?!\p{L})/giu, "вёска")
      .replace(/(\d+(?:[.,]\d+)?)\s*млн\.?(?!\p{L})/giu, (_, n) => `${n} ${pluralUnitWord(n, "мільён", "мільёны", "мільёнаў")}`)
      .replace(/(?<!\p{L})млн\.?(?!\p{L})/giu, "мільёнаў")
      .replace(/(\d+(?:[.,]\d+)?)\s*тыс\.?(?!\p{L})/giu, (_, n) => `${n} ${pluralUnitWord(n, "ты́сяча", "ты́сячы", "ты́сяч")}`)
      .replace(/(\d+(?:[.,]\d+)?)\s*км\.?(?!\p{L})/giu, (_, n) => `${n} ${pluralUnitWord(n, "кіламе́тр", "кіламе́тры", "кіламе́траў")}`)
      .replace(/(?<!\p{L})км\.?(?!\p{L})/giu, "кіламе́траў")
      .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, (_, n) => `${n} ${pluralUnitWord(n, "ме́тр", "ме́тры", "ме́траў")}`)
      .replace(/(\d+)\s*хв(?!\p{L})/giu, (_, n) => `${n} ${pluralUnitWord(n, "хвілі́на", "хвілі́ны", "хвілі́н")}`)
      .replace(/(\d+)\s*дн\.(?!\p{L})/giu, (_, n) => `${n} ${pluralUnitWord(n, "дзень", "дні", "дзён")}`);

    // Ударения ў распаўсюджаных беларускіх словах і тапонімах (да замены «ў» на «у»)
    text = text
      .replace(/(?<!\p{L})([Нн])([ея])св([іеi])ж(\p{L}*)(?!\p{L})/gu, (_, n, v1, v2, suf) => `${n}${v1}сві́ж${suf}`)
      .replace(/(?<!\p{L})([Нн])([ея])сьв([іеi])ж(\p{L}*)(?!\p{L})/gu, (_, n, v1, v2, suf) => `${n}${v1}сьві́ж${suf}`)
      .replace(/(?<!\p{L})([Гг])ервят(\p{L}*)(?!\p{L})/gu, "$1ервя́т$2")
      .replace(/(?<!\p{L})([Рр])ужан(\p{L}*)(?!\p{L})/gu, "$1ужа́н$2")
      .replace(/(?<!\p{L})([Кк])олаж(\p{L}*)(?!\p{L})/gu, "$1о́лаж$2")
      .replace(/(?<!\p{L})([Кк])олож(\p{L}*)(?!\p{L})/gu, "$1о́лож$2")
      .replace(/(?<!\p{L})([Кк])алож(\p{L}*)(?!\p{L})/gu, "$1ало́ж$2")
      .replace(/(?<!\p{L})([Рр])адзівіл(\p{L}*)(?!\p{L})/gu, "$1адзіві́л$2")
      .replace(/(?<!\p{L})([Рр])адзивилл(\p{L}*)(?!\p{L})/gu, "$1адзіві́л$2")
      .replace(/(?<!\p{L})([Пп])услоўск(\p{L}*)(?!\p{L})/gu, "$1усло́ўск$2")
      .replace(/(?<!\p{L})([Пп])услоуск(\p{L}*)(?!\p{L})/gu, "$1усло́уск$2")
      .replace(/(?<!\p{L})([Кк])азел-Паклеўск(\p{L}*)/gu, "$1азе́л-Пакле́ўск$2")
      .replace(/(?<!\p{L})([Сс])апег(\p{L}*)(?!\p{L})/gu, "$1апе́г$2")
      .replace(/(?<!\p{L})([Бб])улгак(\p{L}*)(?!\p{L})/gu, "$1улга́к$2")
      .replace(/(?<!\p{L})([Кк])амянец(\p{L}*)(?!\p{L})/gu, "$1амяне́ц$2")
      .replace(/(?<!\p{L})([Кк])амянецк(\p{L}*)(?!\p{L})/gu, "$1амяне́цк$2")
      .replace(/(?<!\p{L})([Кк])осав(\p{L}*)(?!\p{L})/gu, "$1о́сав$2")
      .replace(/(?<!\p{L})([Кк])осаў(\p{L}*)(?!\p{L})/gu, "$1о́саў$2")
      .replace(/(?<!\p{L})([Жж])ыліч(\p{L}*)(?!\p{L})/gu, "$1ы́ліч$2")
      .replace(/(?<!\p{L})([Нн])авагруд(\p{L}*)(?!\p{L})/gu, "$1авагру́д$2")
      .replace(/(?<!\p{L})([Пп])олацк(\p{L}*)(?!\p{L})/gu, "$1о́лацк$2")
      .replace(/(?<!\p{L})([Ее])ўфрасін(\p{L}*)(?!\p{L})/gu, "$1ўфрасі́н$2")
      .replace(/(?<!\p{L})([Бб])елавежск(\p{L}*)\s+([Пп])ушч(\p{L}*)(?!\p{L})/gu, "$1елаве́жск$2 $3у́шч$4")
      .replace(/(?<!\p{L})([Тт])раецк(\p{L}*)\s+([Пп])радмесц(\p{L}*)/gu, "$1рае́цк$2 $3радме́сц$4")
      .replace(/(?<!\p{L})([Чч])ырвон(\p{L}*)\s+([Бб])ераг(\p{L}*)/gu, "$1ырво́н$2 $3е́раг$4")
      .replace(/(?<!\p{L})([Бб])ел(\p{L}*)\s+([Вв])еж(\p{L}*)/gu, "$1е́л$2 $3е́ж$4")
      .replace(/(?<!\p{L})([Зз])амк(а|у|ам|амi|амі|ах|і|i|аў)?(?!\p{L})/gu, "$1а́мк$2")
      .replace(/(?<!\p{L})([Зз])амак(?!\p{L})/gu, "$1а́мак")
      .replace(/(?<!\p{L})([Аа])лег(а|у|ам|е)?(?!\p{L})/gu, "$1ле́г$2")
      .replace(/(?<!\p{L})([Вв])іктаравіч(\p{L}*)(?!\p{L})/gu, "$1і́ктаравіч$2")
      .replace(/(?<!\p{L})([Нн])авіцк(\p{L}*)(?!\p{L})/gu, "$1аві́цк$2")
      .replace(/(?<!\p{L})([Пп])рывіта(нн\p{L}*|ньн\p{L}*)(?!\p{L})/gu, "$1рывіта́$2")
      .replace(/(?<!\p{L})([Вв])іта(ю|ем|еце|е|лі)(?!\p{L})/gu, "$1іта́$2")
      .replace(/(?<!\p{L})([Дд])обр(ы|ая|ае|ыя|ага|аму|ым|ай|ую|а)(?!\p{L})/gu, "$1о́бр$2")
      .replace(/(?<!\p{L})([Аа])ліс(а|ы|е|у|ай|аю)?(?!\p{L})/gu, "$1лі́с$2")
      .replace(/(?<!\p{L})([Гг])імназі(\p{L}*)(?!\p{L})/gu, "$1імна́зі$2")
      .replace(/(?<!\p{L})([Вв])учаніц(\p{L}*)(?!\p{L})/gu, "$1учані́ц$2")
      .replace(/(?<!\p{L})([Шш])кольніц(\p{L}*)(?!\p{L})/gu, "$1ко́льніц$2")
      .replace(/(?<!\p{L})([Бб])еларус(\p{L}*)(?!\p{L})/gu, "$1елару́с$2")
      .replace(/(?<!\p{L})([Мм])інск(а|у|ам|і|ага|аму|ім|ая|ай|ую|ае|ія|іх)(?!\p{L})/gu, "$1і́нск$2")
      .replace(/(?<!\p{L})([Пп])адарожж(\p{L}*)(?!\p{L})/gu, "$1адаро́жж$2")
      .replace(/(?<!\p{L})([Сс])лавутасц(\p{L}*)(?!\p{L})/gu, "$1лаву́тасц$2")
      .replace(/(?<!\p{L})([Ээ])кскурсі(\p{L}*)(?!\p{L})/gu, "$1кску́рсі$2")
      .replace(/(?<!\p{L})([Аа])павяданн(\p{L}*)(?!\p{L})/gu, "$1павяда́нн$2")
      .replace(/(?<!\p{L})([Аа])рхітэктур(\p{L}*)(?!\p{L})/gu, "$1рхітэкту́р$2")
      .replace(/(?<!\p{L})([Пп])рыгажосц(\p{L}*)(?!\p{L})/gu, "$1рыгажо́сц$2")
      .replace(/(?<!\p{L})([Сс])таражытн(\p{L}*)(?!\p{L})/gu, "$1таражы́тн$2")
      .replace(/(?<!\p{L})([Гг])асцінн(\p{L}*)(?!\p{L})/gu, "$1асці́нн$2")
      .replace(/(?<!\p{L})([Дд])зякуй(\p{L}*)(?!\p{L})/gu, "$1зя́куй$2")
      .replace(/(?<!\p{L})([Кк])алі(?!\p{L})/gu, "$1алі́")
      .replace(/(?<!\p{L})([Лл])аск(а|і|у|авы\p{L}*)(?!\p{L})/gu, "$1а́ск$2")
      .replace(/(?<!\p{L})([Вв])ядома(?!\p{L})/gu, "$1ядо́ма")
      .replace(/(?<!\p{L})([Нн])апрыклад(?!\p{L})/gu, "$1апры́клад")
      .replace(/(?<!\p{L})([Вв])ыдатн(\p{L}*)(?!\p{L})/gu, "$1ыда́тн$2")
      .replace(/(?<!\p{L})([Цц])удоўн(\p{L}*)(?!\p{L})/gu, "$1удо́ўн$2")
      .replace(/(?<!\p{L})([Цц])ікав(\p{L}*)(?!\p{L})/gu, "$1іка́в$2")
      .replace(/(?<!\p{L})([Вв])ялік(\p{L}*)(?!\p{L})/gu, "$1ялі́к$2")
      .replace(/(?<!\p{L})([Сс])апраўдн(\p{L}*)(?!\p{L})/gu, "$1апра́ўдн$2")
      .replace(/(?<!\p{L})([Гг])історы(\p{L}*)(?!\p{L})/gu, "$1істо́ры$2")
      .replace(/(?<!\p{L})([Пп])алац(\p{L}*)(?!\p{L})/gu, "$1ала́ц$2")
      .replace(/(?<!\p{L})([Кк])апліц(\p{L}*)(?!\p{L})/gu, "$1аплі́ц$2")
      .replace(/(?<!\p{L})([Мм])анастыр(\p{L}*)(?!\p{L})/gu, "$1анасты́р$2")
      .replace(/(?<!\p{L})([Вв])еж(а|ы|у|ай|аю|аў|ам|амі|ах)(?!\p{L})/gu, "$1е́ж$2")
      .replace(/(?<!\p{L})([Мм])узе([йяюеі]\p{L}*)(?!\p{L})/gu, "$1узе́$2")
      .replace(/(?<!\p{L})([Мм])аршрут(\p{L}*)(?!\p{L})/gu, "$1аршру́т$2")
      .replace(/(?<!\p{L})([Мм])ясцов(\p{L}*)(?!\p{L})/gu, "$1ясцо́в$2")
      .replace(/(?<!\p{L})([Вв])обласц(\p{L}*)(?!\p{L})/gu, "$1о́бласц$2")
      .replace(/(?<!\p{L})([Пп])раверыл(а|і|о)?(?!\p{L})/gu, "$1раве́рыл$2")
      .replace(/(?<!\p{L})([Зз])найшл(а|і|о)(?!\p{L})/gu, "$1найшл$2́")
      .replace(/(?<!\p{L})([Пп])адрыхтавал(а|і|о)?(?!\p{L})/gu, "$1адрыхтава́л$2")
      .replace(/(?<!\p{L})([Дд])апамагчы(?!\p{L})/gu, "$1апамагчы́")
      .replace(/(?<!\p{L})([Рр])аскажу(?!\p{L})/gu, "$1аскажу́")
      .replace(/(?<!\p{L})([Пп])акажу(?!\p{L})/gu, "$1акажу́")
      .replace(/(?<!\p{L})([Бб])уд(у|зе|зем|зеце|уць)(?!\p{L})/gu, "$1у́д$2")
      .replace(/(?<!\p{L})([Рр])ад(а|ы)(?!\p{L})/gu, "$1а́д$2")
      .replace(/(?<!\p{L})([Гг])атов(а|ая|ы|ае|ыя)(?!\p{L})/gu, "$1ато́в$2")
      .replace(/(?<!\p{L})([Нн])умар(\p{L}*)(?!\p{L})/gu, "$1у́мар$2")
      .replace(/(?<!\p{L})([Гг])орад(а|у|ам|зе)?(?!\p{L})/gu, "$1о́рад$2")
      .replace(/(?<!\p{L})([Гг])омел(я|ю|ем|і)?(?!\p{L})/gu, "$1о́мел$2")
      .replace(/(?<!\p{L})([Іі])мя(?!\p{L})/gu, "$1мя́")
      .replace(/(?<!\p{L})([Цц])аркв(а|ы|у|ай|аю|е)(?!\p{L})/gu, "$1а́ркв$2")
      .replace(/(?<!\p{L})([Юю])н(ы|ая|ае|ыя|ага|аму|ым|ай|ую)(?!\p{L})/gu, "$1́н$2")
      .replace(/(?<!\p{L})([Вв])ывуча(ю|ем|е|еце|юць)(?!\p{L})/gu, "$1ывуча́$2")
      .replace(/(?<!\p{L})([Сс])тагоддз(\p{L}*)(?!\p{L})/gu, "$1таго́ддз$2")
      .replace(/(?<!\p{L})([Кк])іламетр(\p{L}*)(?!\p{L})/gu, "$1іламе́тр$2")
      .replace(/(?<!\p{L})([Мм])етр(а|ы|аў|ам|амі|ах)?(?!\p{L})/gu, "$1е́тр$2")
      .replace(/(?<!\p{L})([Хх])вілін(\p{L}*)(?!\p{L})/gu, "$1вілі́н$2")
      .replace(/(?<!\p{L})([Аа])дзінаццат(\p{L}*)(?!\p{L})/gu, "$1дзіна́ццат$2")
      .replace(/(?<!\p{L})([Дд])ванаццат(\p{L}*)(?!\p{L})/gu, "$1вана́ццат$2")
      .replace(/(?<!\p{L})([Тт])рынаццат(\p{L}*)(?!\p{L})/gu, "$1рына́ццат$2")
      .replace(/(?<!\p{L})([Чч])атырнаццат(\p{L}*)(?!\p{L})/gu, "$1атырна́ццат$2")
      .replace(/(?<!\p{L})([Пп])ятнаццат(\p{L}*)(?!\p{L})/gu, "$1ятна́ццат$2")
      .replace(/(?<!\p{L})([Шш])аснаццат(\p{L}*)(?!\p{L})/gu, "$1асна́ццат$2")
      .replace(/(?<!\p{L})([Сс])ямнаццат(\p{L}*)(?!\p{L})/gu, "$1ямна́ццат$2")
      .replace(/(?<!\p{L})([Вв])асямнаццат(\p{L}*)(?!\p{L})/gu, "$1асямна́ццат$2")
      .replace(/(?<!\p{L})([Дд])зевятнаццат(\p{L}*)(?!\p{L})/gu, "$1зевятна́ццат$2")
      .replace(/(?<!\p{L})([Дд])ваццат(\p{L}*)(?!\p{L})/gu, "$1ва́ццат$2")
      .replace(/(?<!\p{L})([Вв])ышын(я|і|ю)(?!\p{L})/gu, "$1ышын$2́")
      .replace(/(?<!\p{L})([Дд])аўжын(я|і|ю)(?!\p{L})/gu, "$1аўжын$2́")
      .replace(/(?<!\p{L})([Пп])абудавал(і|а|ася)?(?!\p{L})/gu, "$1абудава́л$2")
      .replace(/(?<!\p{L})([Зз])ахавал(і|а|іся|ася)?(?!\p{L})/gu, "$1ахава́л$2")
      .replace(/(?<!\p{L})([Зз])находз(іцца|яцца|іўся|ілася)(?!\p{L})/gu, "$1нахо́дз$2")
      .replace(/(?<!\p{L})([Сс])устрака(юся|емся|ецца|юцца)(?!\p{L})/gu, "$1устрака́$2")
      .replace(/(?<!\p{L})([Нн])асельніцтв(\p{L}*)(?!\p{L})/gu, "$1асе́льніцтв$2")
      .replace(/(?<!\p{L})([Пп])амер(\p{L}*)(?!\p{L})/gu, "$1аме́р$2")
      .replace(/(?<!\p{L})([Пп])рыкладна(?!\p{L})/gu, "$1рыкла́дна")
      .replace(/(?<!\p{L})([Пп])обач(?!\p{L})/gu, "$1о́бач")
      .replace(/(?<!\p{L})([Дд])алей(?!\p{L})/gu, "$1але́й")
      .replace(/(?<!\p{L})([Зз])аўтра(?!\p{L})/gu, "$1а́ўтра")
      .replace(/(?<!\p{L})([Зз])араз(?!\p{L})/gu, "$1а́раз")
      .replace(/(?<!\p{L})([Цц])япер(?!\p{L})/gu, "$1япе́р")
      .replace(/(?<!\p{L})([Кк])ожн(\p{L}*)(?!\p{L})/gu, "$1о́жн$2")
      .replace(/(?<!\p{L})([Уу])бач(у|ым|ыце|ыць)(?!\p{L})/gu, "$1ба́ч$2")
      .replace(/(?<!\p{L})([Сс])кажу(?!\p{L})/gu, "$1кажу́")
      .replace(/(?<!\p{L})([Дд])абранач(?!\p{L})/gu, "$1абра́нач")
      .replace(/(?<!\p{L})([Рр])аніц(ы|у|а)(?!\p{L})/gu, "$1а́ніц$2")
      .replace(/(?<!\p{L})([Вв])ечар(а|ам)?(?!\p{L})/gu, "$1е́чар$2")
      .replace(/(?<!\p{L})([Сс])[её]ння(?!\p{L})/gu, "$1ёння")
      .replace(/\u0301{2,}/g, "\u0301");

    // Мяккая апрацоўка апострафаў унутры слоў без рэзкага разрыву гуку
    text = text
      .replace(/([бвгджзклмнпрстфхцчш])['’ʼ]([еёюяі])/gi, "$1ь$2")
      .replace(/['’ʼ]/g, "");

    return text
      .replace(/[«»„“”"()[\]]/g, " ")
      .replace(/\s+/g, " ")
      .replace(/\s+([,.;:!?])/g, "$1")
      .trim()
      .slice(0, 3000);
  }

  function phonetizeBelarusianForTts(raw) {
    return normalizeBelarusianForTTS(raw)
      .replace(/ў/g, "у")
      .replace(/Ў/g, "У")
      .replace(/ці/g, "цьи")
      .replace(/Ці/g, "Цьи")
      .replace(/ЦІ/g, "ЦЬИ")
      .replace(/дз([еёюяі])/gi, (m, v) => (m[0] === "Д" ? "Дз" : "дз") + (v === "і" ? "и" : v === "І" ? "И" : v))
      .replace(/і/g, "и")
      .replace(/І/g, "И")
      .replace(/(^|\s)некалькі/gi, "$1некальки")
      .replace(/([чжш])ы/g, "$1и")
      .replace(/([ЧЖШ])Ы/g, "$1И")
      .replace(/нн([еюя])/g, "ньн$1")
      .replace(/Нн([еюя])/g, "Ньн$1")
      .replace(/НН([ЕЮЯ])/g, "НЬН$1")
      .replace(/\u0301{2,}/g, "\u0301");
  }

  function normalizeTextForTts(rawText, lang = "ru") {
    const cleanLang = String(lang || "ru").trim().toLowerCase() || "ru";
    const base = cleanLang.split("-")[0];
    let text = String(rawText || "")
      .normalize("NFC")
      .replace(/https?:\/\/\S+/gi, "")
      .replace(/[*_`#>]+/g, " ")
      .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA\u25A0-\u25FF]/gu, " ")
      .replace(/[🔊🔇⏳▶■⏹⬇🔄⚙☁⚡📍🛠✓✦♥♡↗▾▴]/g, " ")
      .replace(/\s+\/\s+/g, ", ")
      .replace(/\s*[·•→]\s*/g, ", ")
      .replace(/\s+[—–]\s+/g, ", ");

    text = expandNovitskyInitialsForTts(text, base);

    if (base === "ru") {
      text = text
        .replace(/~/g, " около ")
        .replace(/№\s*(\d{1,2})(?!\d)/g, (_, n) => `но́мер ${toCardinalWord("ru", n)}`)
        .replace(/№\s*/g, "но́мер ")
        .replace(/(?<!\p{L})ВКЛ(?!\p{L})/gu, "Великого Княжества Литовского")
        .replace(/(?<!\p{L})до\s+н\.\s*э\.(?!\p{L})/giu, "до нашей эры")
        .replace(/(?<!\p{L})н\.\s*э\.(?!\p{L})/giu, "нашей эры")
        .replace(/(?<!\p{L})св\.\s+(Евфросин\p{L}*|Софи\p{L}*|Троиц\p{L}*|Анн\p{L}*|Мари\p{L}*)/giu, "святой $1")
        .replace(/(?<!\p{L})св\.\s+/giu, "святого ")
        .replace(/(?<!\p{L})(?:в|во)\s+(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "с $1 по $2 годы")
        .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})\s*гг\./giu, "$1 — $2 годов")
        .replace(/(\d{3,4})\s*[–—-]\s*(\d{3,4})(?!\p{L})/giu, "$1 — $2")
        .replace(/(?<!\p{L})г\.\s+(?=\p{Lu})/gu, "города ")
        .replace(/(\d{3,4})\s*гг\./giu, "$1 годов")
        .replace(/(\d{3,4})\s*г\.(?!\p{L})/giu, "$1 года")
        .replace(/(?<!\p{L})г\.\s+/giu, "города ")
        .replace(/(?<!\p{L})ок\.\s+/giu, "около ")
        .replace(/(?<!\p{L})им\.\s+/giu, "имени ")
        .replace(/(?<!\p{L})ул\.\s+/giu, "улица ")
        .replace(/(?<!\p{L})бывш\.\s+/giu, "бывшая ")
        .replace(/(\d+(?:[.,]\d+)?)\s*тыс\.(?!\p{L})/giu, (_, n) => `${n} ${pluralUnitWord(n, "тысяча", "тысячи", "тысяч")}`)
        .replace(/(\d+(?:[.,]\d+)?)\s*млн(?!\p{L})/giu, (_, n) => `${n} ${pluralUnitWord(n, "миллион", "миллиона", "миллионов")}`)
        .replace(/(\d+(?:[.,]\d+)?)\s*км(?!\p{L})/giu, (_, n) => `${n} ${pluralUnitWord(n, "километр", "километра", "километров")}`)
        .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, (_, n) => `${n} ${pluralUnitWord(n, "метр", "метра", "метров")}`)
        .replace(/(\d+)\s*ч\s+(\d+)\s*мин(?!\p{L})/giu, (_, h, m) => `${h} ${pluralUnitWord(h, "час", "часа", "часов")} ${m} ${pluralUnitWord(m, "минута", "минуты", "минут")}`)
        .replace(/(\d+)\s*ч(?!\p{L})/giu, (_, h) => `${h} ${pluralUnitWord(h, "час", "часа", "часов")}`)
        .replace(/(\d+)\s*[–—-]\s*(\d+)\s*мин(?!\p{L})/giu, "$1 — $2 минут")
        .replace(/(\d+)\s*мин(?!\p{L})/giu, (_, m) => `${m} ${pluralUnitWord(m, "минута", "минуты", "минут")}`)
        .replace(/(\d+)\s*дн\.(?!\p{L})/giu, "$1 дней")
        .replace(/(\d+)\s*ост\.(?!\p{L})/giu, "$1 остановок")
        .replace(/(\d+)\s*эт\.(?!\p{L})/giu, "$1 этапов")
        .replace(/(?<!\p{L})(?:в|во)\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:вв\.|веках|веке)(?!\p{L})/giu, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `в ${toOrdinalWord(RU_ORD_PREP, n1)} — ${toOrdinalWord(RU_ORD_PREP, n2)} веках` : _;
        })
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:вв\.|веков|века|век)(?!\p{L})/giu, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `${toOrdinalWord(RU_ORD_GEN, n1)} — ${toOrdinalWord(RU_ORD_GEN, n2)} веков` : _;
        })
        .replace(/(?<!\p{L})(?:в|во)\s+([IVXL]{1,6})\s*(?:в\.|веке)(?!\p{L})/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `в ${toOrdinalWord(RU_ORD_PREP, n1)} веке` : _;
        })
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:в\.|века|век)(?!\p{L})/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${toOrdinalWord(RU_ORD_GEN, n1)} века` : _;
        })
        .replace(/(?<!\p{L})Несвиж(\p{L}*)(?!\p{L})/gu, "Не́свиж$1")
        .replace(/(?<!\p{L})несвиж(\p{L}*)(?!\p{L})/gu, "не́свиж$1")
        .replace(/(?<!\p{L})Гервят(\p{L}*)(?!\p{L})/gu, "Гервя́т$1")
        .replace(/(?<!\p{L})гервят(\p{L}*)(?!\p{L})/gu, "гервя́т$1")
        .replace(/(?<!\p{L})Ружан(\p{L}*)(?!\p{L})/gu, "Ружа́н$1")
        .replace(/(?<!\p{L})ружан(\p{L}*)(?!\p{L})/gu, "ружа́н$1")
        .replace(/(?<!\p{L})Колож(\p{L}*)(?!\p{L})/gu, "Ко́лож$1")
        .replace(/(?<!\p{L})колож(\p{L}*)(?!\p{L})/gu, "ко́лож$1")
        .replace(/(?<!\p{L})Радзивилл(\p{L}*)(?!\p{L})/gu, "Радзиви́лл$1")
        .replace(/(?<!\p{L})радзивилл(\p{L}*)(?!\p{L})/gu, "радзиви́лл$1")
        .replace(/(?<!\p{L})Пусловск(\p{L}*)(?!\p{L})/gu, "Пусло́вск$1")
        .replace(/(?<!\p{L})пусловск(\p{L}*)(?!\p{L})/gu, "пусло́вск$1")
        .replace(/(?<!\p{L})Козелл-Поклевск(\p{L}*)(?!\p{L})/gu, "Козе́лл-Покле́вск$1")
        .replace(/(?<!\p{L})Сапег(\p{L}*)(?!\p{L})/gu, "Сапе́г$1")
        .replace(/(?<!\p{L})Булгак(\p{L}*)(?!\p{L})/gu, "Булга́к$1")
        .replace(/(?<!\p{L})Каменец(\p{L}*)(?!\p{L})/gu, "Ка́менец$1")
        .replace(/(?<!\p{L})Каменецк(\p{L}*)(?!\p{L})/gu, "Ка́менецк$1")
        .replace(/(?<!\p{L})Коссов(\p{L}*)(?!\p{L})/gu, "Ко́ссов$1")
        .replace(/(?<!\p{L})Жилич(\p{L}*)(?!\p{L})/gu, "Жи́лич$1")
        .replace(/(?<!\p{L})Новогруд(\p{L}*)(?!\p{L})/gu, "Новогру́д$1")
        .replace(/(?<!\p{L})Полоцк(\p{L}*)(?!\p{L})/gu, "По́лоцк$1")
        .replace(/(?<!\p{L})Гомел(\p{L}*)(?!\p{L})/gu, "Го́мел$1")
        .replace(/(?<!\p{L})Гродн(\p{L}*)(?!\p{L})/gu, "Гро́дн$1")
        .replace(/(?<!\p{L})Витебск(\p{L}*)(?!\p{L})/gu, "Ви́тебск$1")
        .replace(/(?<!\p{L})Евфросин(\p{L}*)(?!\p{L})/gu, "Евфроси́н$1")
        .replace(/(?<!\p{L})донжон(\p{L}*)(?!\p{L})/gu, "донжо́н$1")
        .replace(/(?<!\p{L})бестиари(\p{L}*)(?!\p{L})/gu, "бестиа́ри$1")
        .replace(/(?<!\p{L})Троицк(\p{L}*)\s+предместь(\p{L}*)/gu, "Тро́ицк$1 предме́сть$2")
        .replace(/(?<!\p{L})Красн(\p{L}*)\s+Берег(\p{L}*)/gu, "Кра́сн$1 Бе́рег$2")
        .replace(/(?<!\p{L})Бел(\p{L}*)\s+веж(\p{L}*)/gu, "Бе́л$1 ве́ж$2")
        .replace(/(?<!\p{L})замк(а|у|ом|е|и|ов|ам|ами|ах)?(?!\p{L})/giu, (m, suf) => (m[0] === "З" ? "За́мк" : "за́мк") + (suf || ""))
        .replace(/(?<!\p{L})замок(?!\p{L})/giu, (m) => (m[0] === "З" ? "За́мок" : "за́мок"))
        .replace(/(?<!\p{L})костел(\p{L}*)(?!\p{L})/giu, (m, suf) => (m[0] === "К" ? "Костёл" : "костёл") + suf)
        .replace(/(?<!\p{L})Костельн(\p{L}*)(?!\p{L})/gu, "Костёльн$1")
        .replace(/(?<!\p{L})еще(?!\p{L})/giu, (m) => (m[0] === "Е" ? "Ещё" : "ещё"))
        .replace(/(?<!\p{L})(трех|четырех)(?=[-\p{L}])(?!\p{L})/giu, (m) => m.replace(/ех/i, (x) => (x[0] === "Е" ? "Ёх" : "ёх")))
        .replace(/(?<!\p{L})Неман(а|у|ом|е)?(?!\p{L})/gu, "Нёман$1")
        .replace(/(?<!\p{L})Олег(а|у|ом|е)?(?!\p{L})/gu, "Оле́г$1")
        .replace(/(?<!\p{L})Викторович(\p{L}*)(?!\p{L})/gu, "Ви́кторович$1")
        .replace(/(?<!\p{L})Новицк(\p{L}*)(?!\p{L})/gu, "Нови́цк$1")
        .replace(/(?<!\p{L})([Аа])лис(а|ы|е|у|ой|ою)?(?!\p{L})/gu, "$1ли́с$2")
        .replace(/(?<!\p{L})([Пп])ривет(\p{L}*)(?!\p{L})/gu, "$1риве́т$2")
        .replace(/(?<!\p{L})([Зз])дравствуй(\p{L}*)(?!\p{L})/gu, "$1дра́вствуй$2")
        .replace(/(?<!\p{L})([Гг])имнази(\p{L}*)(?!\p{L})/gu, "$1имна́зи$2")
        .replace(/(?<!\p{L})([Уу])чениц(\p{L}*)(?!\p{L})/gu, "$1чени́ц$2")
        .replace(/(?<!\p{L})([Шш])кольниц(\p{L}*)(?!\p{L})/gu, "$1ко́льниц$2")
        .replace(/(?<!\p{L})([Бб])еларус(\p{L}*)(?!\p{L})/gu, "$1елару́с$2")
        .replace(/(?<!\p{L})([Бб])елорус(\p{L}*)(?!\p{L})/gu, "$1елору́с$2")
        .replace(/(?<!\p{L})([Мм])инск(а|у|ом|е|ий|ого|ому|им|ой|ое|ую|ие|их|ими)(?!\p{L})/gu, "$1и́нск$2")
        .replace(/(?<!\p{L})([Пп])утешестви(\p{L}*)(?!\p{L})/gu, "$1утеше́стви$2")
        .replace(/(?<!\p{L})([Сс])пасиб(\p{L}*)(?!\p{L})/gu, "$1паси́б$2")
        .replace(/(?<!\p{L})([Пп])ожалуйст(\p{L}*)(?!\p{L})/gu, "$1ожа́луйст$2")
        .replace(/(?<!\p{L})([Ии])нтересн(\p{L}*)(?!\p{L})/gu, "$1нтере́сн$2")
        .replace(/(?<!\p{L})([Сс])оставил(а|и|о)?(?!\p{L})/gu, "$1оста́вил$2")
        .replace(/(?<!\p{L})([Пп])окажу(?!\p{L})/gu, "$1окажу́")
        .replace(/(?<!\p{L})([Рр])асскажу(?!\p{L})/gu, "$1асскажу́")
        .replace(/(?<!\p{L})([Рр])ад(а|ы)(?!\p{L})/gu, "$1а́д$2")
        .replace(/(?<!\p{L})([Гг])отов(а|ы|о)?(?!\p{L})/gu, "$1ото́в$2")
        .replace(/(?<!\p{L})([Пп])омоч(\p{L}*)(?!\p{L})/gu, "$1омо́ч$2")
        .replace(/(?<!\p{L})([Дд])обр(ый|ая|ое|ые|ого|ому|ым|ом|а|о)(?!\p{L})/gu, "$1о́бр$2")
        .replace(/(?<!\p{L})([Пп])ожаловать(?!\p{L})/gu, "$1ожа́ловать")
        .replace(/(?<!\p{L})([Нн])омер(а|у|ом|е)?(?!\p{L})/gu, "$1о́мер$2")
        .replace(/(?<!\p{L})([Гг])ород(а|у|ом|е)?(?!\p{L})/gu, "$1о́род$2")
        .replace(/(?<!\p{L})([Ии])мен(и|ем|а|ам|ами|ах)(?!\p{L})/gu, "$1́мен$2")
        .replace(/(?<!\p{L})([Бб])уд(у|ет|ем|ете|ут)(?!\p{L})/gu, "$1у́д$2")
        .replace(/(?<!\p{L})([Юю])н(ый|ая|ое|ые|ого|ому|ым|ой|ую)(?!\p{L})/gu, "$1́н$2")
        .replace(/(?<!\p{L})([Ии])зуча(ю|ем|ет|ете|ют)(?!\p{L})/gu, "$1зуча́$2")
        .replace(/(?<!\p{L})([Кк])илометр(\p{L}*)(?!\p{L})/gu, "$1иломе́тр$2")
        .replace(/(?<!\p{L})([Мм])етр(а|ов|у|ом|е|ы)?(?!\p{L})/gu, "$1е́тр$2")
        .replace(/(?<!\p{L})([Мм])инут(\p{L}*)(?!\p{L})/gu, "$1ину́т$2")
        .replace(/(?<!\p{L})([Сс])толети(\p{L}*)(?!\p{L})/gu, "$1толе́ти$2")
        .replace(/(?<!\p{L})([Сс])егодня(?!\p{L})/gu, "$1его́дня")
        .replace(/(?<!\p{L})([Зз])автра(?!\p{L})/gu, "$1а́втра")
        .replace(/(?<!\p{L})([Сс])ейчас(?!\p{L})/gu, "$1ейча́с")
        .replace(/(?<!\p{L})([Рр])ядом(?!\p{L})/gu, "$1я́дом")
        .replace(/(?<!\p{L})([Пп])римерно(?!\p{L})/gu, "$1риме́рно")
        .replace(/(?<!\p{L})([Дд])алее(?!\p{L})/gu, "$1а́лее")
        .replace(/(?<!\p{L})([Вв])ысот(а|ы|е|у)(?!\p{L})/gu, "$1ысот$2́")
        .replace(/(?<!\p{L})([Вв])ысотой(?!\p{L})/gu, "$1ысото́й")
        .replace(/(?<!\p{L})([Кк])ажд(\p{L}*)(?!\p{L})/gu, "$1а́жд$2")
        .replace(/\u0301{2,}/g, "\u0301");
    } else if (base === "be") {
      return normalizeBelarusianForTTS(rawText);
    } else if (base === "pl") {
      text = text
        .replace(/~/g, " około ")
        .replace(/(?:№|(?<!\p{L})nr\.?)\s*(\d{1,2})(?!\d)/giu, (_, n) => `numer ${toCardinalWord("pl", n)}`)
        .replace(/№\s*/g, "numer ")
        .replace(/(?<!\p{L})(?:WKL|WŁ)(?!\p{L})/gu, "Wielkiego Księstwa Litewskiego")
        .replace(/(?<!\p{L})św\.\s+(Zofii|Trójcy|Anny|Barbar\p{L}*|Elżbiet\p{L}*|Helen\p{L}*|Marii|Eufrozyn\p{L}*)/giu, "świętej $1")
        .replace(/(?<!\p{L})św\.\s+/giu, "świętego ")
        .replace(/(?<!\p{L})im\.\s+/giu, "imienia ")
        .replace(/(?<!\p{L})al\.\s+/giu, "aleja ")
        .replace(/(?<!\p{L})os\.\s+/giu, "osiedle ")
        .replace(/(?<!\p{L})pl\.\s+(?=\p{Lu})/gu, "plac ")
        .replace(/(?<!\p{L})m\.in\./giu, "między innymi")
        .replace(/(?<!\p{L})np\./giu, "na przykład")
        .replace(/(?<!\p{L})tzw\./giu, "tak zwany")
        .replace(/(?<!\p{L})itd\./giu, "i tak dalej")
        .replace(/(?<!\p{L})itp\./giu, "i tym podobne")
        .replace(/(?<!\p{L})tj\./giu, "to jest")
        .replace(/(?<!\p{L})tzn\./giu, "to znaczy")
        .replace(/(?<!\p{L})pkt\.?\s*(\d{1,2})(?!\d)/giu, (_, n) => `punkt ${toCardinalWord("pl", n)}`)
        .replace(/(?<!\p{L})pkt\.?(?!\p{L})/giu, "punkt")
        .replace(/(?<!\p{L})ok\./giu, "około")
        .replace(/(?<!\p{L})tys\./giu, "tysięcy")
        .replace(/(?<!\p{L})ul\.\s+/giu, "ulica ")
        .replace(/(?<!\p{L})nr\.?\s+/giu, "numer ")
        .replace(/(\d{3,4})\s*r\./giu, "$1 roku")
        .replace(/(\d+)\s*w\./giu, "$1 wieku")
        .replace(/(\d+(?:[.,]\d+)?)\s*km(?!\p{L})/giu, "$1 kilometrów")
        .replace(/(\d+(?:[.,]\d+)?)\s*m(?!\p{L})/giu, "$1 metrów")
        .replace(/(\d+(?:[.,]\d+)?)\s*godz\./giu, "$1 godzin")
        .replace(/(\d+(?:[.,]\d+)?)\s*min(?!\p{L})/giu, "$1 minut")
        .replace(/(?<!\p{L})w\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `w ${toOrdinalWord(PL_ORD_LOC, n1)} – ${toOrdinalWord(PL_ORD_LOC, n2)} wieku` : _;
        })
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `${toOrdinalWord(PL_ORD_GEN, n1)} – ${toOrdinalWord(PL_ORD_GEN, n2)} wieku` : _;
        })
        .replace(/(?<!\p{L})w\s+([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `w ${toOrdinalWord(PL_ORD_LOC, n1)} wieku` : _;
        })
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${toOrdinalWord(PL_ORD_GEN, n1)} wieku` : _;
        });
    } else if (base === "en") {
      text = text
        .replace(/~/g, " about ")
        .replace(/(?:№|\bNo\.)\s*(\d{1,2})(?!\d)/gi, (_, n) => `number ${toCardinalWord("en", n)}`)
        .replace(/(?:№|\bNo\.)\s*/gi, "number ")
        .replace(/\b([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:centuries|century|c\.)/gi, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `${toOrdinalWord(EN_ORD, n1)} to ${toOrdinalWord(EN_ORD, n2)} centuries` : _;
        })
        .replace(/\b([IVXL]{1,6})\s*(?:century|centuries|c\.)/gi, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${toOrdinalWord(EN_ORD, n1)} century` : _;
        })
        .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilometers")
        .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 meters")
        .replace(/(\d+)\s*min\b/gi, "$1 minutes");
    } else if (base === "de") {
      text = text
        .replace(/~/g, " etwa ")
        .replace(/(?:№|\bNr\.?)\s*(\d{1,2})(?!\d)/gi, (_, n) => `Nummer ${toCardinalWord("de", n)}`)
        .replace(/№\s*/g, "Nummer ")
        .replace(/\bNr\.\s*/gi, "Nummer ")
        .replace(/\b([IVXL]{1,6})\.?\s*[–—-]\s*([IVXL]{1,6})\.?\s*(?:Jh\.|Jahrhundert|Jahrhunderts)\b/gi, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `${n1}. bis ${n2}. Jahrhundert` : _;
        })
        .replace(/\b([IVXL]{1,6})\.?\s*(?:Jh\.|Jahrhundert|Jahrhunderts)\b/gi, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${n1}. Jahrhundert` : _;
        })
        .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 Kilometer")
        .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 Meter")
        .replace(/(\d+)\s*Min\./gi, "$1 Minuten")
        .replace(/(\d+)\s*Std\./gi, "$1 Stunden");
    } else if (base === "fr") {
      text = text
        .replace(/~/g, " environ ")
        .replace(/(?:n°|№)\s*(\d{1,2})(?!\d)/gi, (_, n) => `numéro ${toCardinalWord("fr", n)}`)
        .replace(/(?:n°|№)\s*/gi, "numéro ")
        .replace(/\b([IVXL]{1,6})e?\s*[–—-]\s*([IVXL]{1,6})e?\s*siècles?\b/gi, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `${toOrdinalWord(FR_ORD, n1)} et ${toOrdinalWord(FR_ORD, n2)} siècles` : _;
        })
        .replace(/\b([IVXL]{1,6})e?\s*siècle\b/gi, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${toOrdinalWord(FR_ORD, n1)} siècle` : _;
        })
        .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilomètres")
        .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 mètres")
        .replace(/(\d+)\s*min\b/gi, "$1 minutes");
    } else if (base === "es") {
      text = text
        .replace(/~/g, " aproximadamente ")
        .replace(/(?:n\.?º|№)\s*(\d{1,2})(?!\d)/gi, (_, n) => `número ${toCardinalWord("es", n)}`)
        .replace(/(?:n\.?º|№)\s*/gi, "número ")
        .replace(/\bsiglos\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\b/gi, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `siglos ${n1} a ${n2}` : _;
        })
        .replace(/\bsiglo\s+([IVXL]{1,6})\b/gi, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `siglo ${n1 <= 10 ? toOrdinalWord(ES_ORD, n1) : n1}` : _;
        })
        .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilómetros")
        .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 metros")
        .replace(/(\d+)\s*min\b/gi, "$1 minutos");
    } else if (base === "it") {
      text = text
        .replace(/~/g, " circa ")
        .replace(/(?:№|\bn\.)\s*(\d{1,2})(?!\d)/gi, (_, n) => `numero ${toCardinalWord("it", n)}`)
        .replace(/№\s*/g, "numero ")
        .replace(/\bsecoli\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\b/gi, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `secoli ${toOrdinalWord(IT_ORD, n1)} e ${toOrdinalWord(IT_ORD, n2)}` : _;
        })
        .replace(/\b([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*secol[io]\b/gi, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `secoli ${toOrdinalWord(IT_ORD, n1)} e ${toOrdinalWord(IT_ORD, n2)}` : _;
        })
        .replace(/\b([IVXL]{1,6})\s*secolo\b/gi, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${toOrdinalWord(IT_ORD, n1)} secolo` : _;
        })
        .replace(/(\d+)\s*km\b/gi, "$1 chilometri")
        .replace(/(\d+)\s*m\b/gi, "$1 metri");
    } else if (base === "tr") {
      text = text
        .replace(/~/g, " yaklaşık ")
        .replace(/(?:№|(?<!\p{L})No\.?)\s*(\d{1,2})(?!\d)/giu, (_, n) => `${toCardinalWord("tr", n)} numaralı`)
        .replace(/(?<!\p{L})(\d{1,2})\s+numaralı(?!\p{L})/giu, (_, n) => `${toCardinalWord("tr", n)} numaralı`)
        .replace(/(\d+)\s*km\b/gi, "$1 kilometre")
        .replace(/(\d+)\s*m\b/gi, "$1 metre")
        .replace(/(\d+)\s*dk\.?\b/gi, "$1 dakika");
    } else {
      text = text
        .replace(/~/g, " ")
        .replace(/№\s*/g, " ")
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:century|secolo|siècle|siglo|Jahrhundert|Jh\.|ст\.|в\.|w\.)/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? String(n1) : _;
        });
    }

    return text
      .replace(/[«»„“”"()[\]]/g, " ")
      .replace(/\s+/g, " ")
      .replace(/\s+([,.;:!?])/g, "$1")
      .trim()
      .slice(0, 3000);
  }

  function clearKeepAlive() {
    if (speechKeepAlive) {
      clearInterval(speechKeepAlive);
      speechKeepAlive = null;
    }
  }

  function unlock() {
    if (!sharedAudio || audioUnlocked) return;
    if (audioEl && !audioEl.paused) return;
    try {
      sharedAudio.muted = true;
      sharedAudio.src = SILENT_WAV;
      const p = sharedAudio.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          audioUnlocked = true;
          if (!audioEl) {
            try {
              sharedAudio.pause();
              sharedAudio.removeAttribute("src");
            } catch {}
          }
          sharedAudio.muted = false;
        }).catch(() => {
          sharedAudio.muted = false;
        });
      } else {
        sharedAudio.muted = false;
      }
    } catch {
      if (sharedAudio) sharedAudio.muted = false;
    }
  }

  function cleanupAudio() {
    if (audioEl) {
      try {
        audioEl.onloadedmetadata = null;
        audioEl.onplaying = null;
        audioEl.onended = null;
        audioEl.onerror = null;
        audioEl.pause();
        audioEl.removeAttribute?.("src");
        audioEl.load?.();
      } catch {}
      audioEl = null;
    }
    if (objectUrl) {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {}
      objectUrl = "";
    }
  }

  function stop() {
    run += 1;
    const prevCb = activeStateCb;
    activeStateCb = null;
    activeChannel = null;
    clearKeepAlive();
    activeReq?.abort();
    activeReq = null;
    cleanupAudio();
    try {
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    } catch {}
    if (typeof prevCb === "function") {
      try {
        prevCb("stopped");
      } catch {}
    }
  }

  function getActiveLangMeta() {
    try {
      const meta = typeof window !== "undefined" ? window.__belarusI18n?.getLanguageMeta?.() : null;
      if (meta?.code) return meta;
    } catch {}
    const code =
      typeof document !== "undefined" ? String(document.documentElement?.lang || "ru").trim() || "ru" : "ru";
    return { code, enName: code === "be" ? "Belarusian" : code === "en" ? "English" : code };
  }

  function getActiveLang() {
    return getActiveLangMeta().code;
  }

  async function russianVoice(targetLang = "ru") {
    const s = typeof window !== "undefined" ? window.speechSynthesis : null;
    if (!s) return null;
    let vs = s.getVoices();
    if (!vs.length) {
      await new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          s.removeEventListener?.("voiceschanged", finish);
          resolve();
        };
        s.addEventListener?.("voiceschanged", finish, { once: true });
        setTimeout(finish, 120);
      });
      vs = s.getVoices();
    }
    const cleanTarget = String(targetLang || "ru").trim();
    const base = cleanTarget.split("-")[0].toLowerCase();
    const exactPool = vs.filter((v) => String(v.lang || "").toLowerCase() === cleanTarget.toLowerCase());
    const langRe = new RegExp(`^${base.replace(/[^a-z]/g, "")}(?:-|$)`, "i");
    let pool = exactPool.length ? exactPool : vs.filter((v) => langRe.test(v.lang));
    if (!pool.length && base === "be") {
      pool = vs.filter((v) => /^ru(?:-|$)/i.test(v.lang));
    }

    const femaleOnly = pool.filter((v) => !isMaleVoiceName(v.name));
    if (!femaleOnly.length) return null;

    const whitelisted = femaleOnly.filter((v) => isFemaleVoiceName(v.name));
    // Strictly lock Polish (pl) to verified female whitelist (e.g. Zofia / Paulina / Agnieszka / Ewa)
    const candidates = base === "pl" ? whitelisted : (whitelisted.length ? whitelisted : femaleOnly);
    if (!candidates.length) return null;

    return (
      candidates
        .map((voice) => {
          const n = voice.name.toLowerCase();
          let score = /(neural|natural|online|google)/.test(n) ? 60 : 0;
          if (/microsoft/.test(n)) score += 30;
          if (base === "pl" && /(zofia|paulina|agnieszka|ewa|maja)/.test(n)) score += 260;
          if (/(alisa|alice|polina|lesya|arina|daria|dasha|alena|alyona|victoria|vika|yulia|maria|masha|anna|anya|elena|irina|milena|svetlana|aria|jenny|eva|sarah|emma|clara|samantha|zofia|paulina|maja|katja|hedda|amelie|denise|lucia|helena|elsa|joanna|nanami|sunhi|xiaoxiao|kore|zira|hazel|susan|catherine|helen|linda|agnieszka|ewa)/i.test(n)) score += 200;
          return { voice, score: score + (voice.default ? 5 : 0) };
        })
        .sort((x, y) => y.score - x.score)[0]?.voice || null
    );
  }

  function toBcp47Lang(code) {
    const clean = String(code || "ru").trim();
    if (!clean || clean === "ru") return "ru-RU";
    const map = {
      be: "be-BY",
      en: "en-US",
      pl: "pl-PL",
      de: "de-DE",
      fr: "fr-FR",
      es: "es-ES",
      it: "it-IT",
      pt: "pt-PT",
      nl: "nl-NL",
      cs: "cs-CZ",
      sk: "sk-SK",
      lt: "lt-LT",
      lv: "lv-LV",
      et: "et-EE",
      ja: "ja-JP",
      ko: "ko-KR",
      ar: "ar-SA",
      he: "he-IL",
      hi: "hi-IN",
      tr: "tr-TR",
      sv: "sv-SE",
      no: "nb-NO",
      nb: "nb-NO",
      da: "da-DK",
      fi: "fi-FI",
      ro: "ro-RO",
      hu: "hu-HU",
      el: "el-GR",
      bg: "bg-BG",
      sr: "sr-RS",
      hr: "hr-HR",
      sl: "sl-SI",
      bs: "bs-BA",
      mk: "mk-MK",
      sq: "sq-AL",
      vi: "vi-VN",
      th: "th-TH",
      id: "id-ID",
      ms: "ms-MY",
      tl: "fil-PH",
      fil: "fil-PH",
      ka: "ka-GE",
      hy: "hy-AM",
      az: "az-AZ",
      kk: "kk-KZ",
      ky: "ky-KG",
      tg: "tg-TJ",
      uz: "uz-UZ",
      mn: "mn-MN",
      bn: "bn-BD",
      ur: "ur-PK",
      fa: "fa-IR",
      ta: "ta-IN",
      te: "te-IN",
      mr: "mr-IN",
      gu: "gu-IN",
      kn: "kn-IN",
      ml: "ml-IN",
      pa: "pa-IN",
      ne: "ne-NP",
      si: "si-LK",
      km: "km-KH",
      lo: "lo-LA",
      my: "my-MM",
      sw: "sw-KE",
      af: "af-ZA",
      is: "is-IS",
      ga: "ga-IE",
      cy: "cy-GB",
      ca: "ca-ES",
      eu: "eu-ES",
      gl: "gl-ES",
      "zh-cn": "zh-CN",
      "zh-tw": "zh-TW",
    };
    return map[clean.toLowerCase()] || clean;
  }

  function splitSpeechSentences(text, maxLen = 190, firstMaxLen = maxLen) {
    const raw = String(text || "").trim();
    if (!raw || raw.length <= firstMaxLen) return raw ? [raw] : [];
    const sentences = raw.match(/[^.!?…。！？]+[.!?…。！？]*\s*/g) || [raw];
    const chunks = [];
    let cur = "";
    const currentLimit = () => (chunks.length === 0 ? firstMaxLen : maxLen);
    const pushPiece = (piece) => {
      if (!piece) return;
      const lim = currentLimit();
      if (piece.length <= lim) {
        chunks.push(piece);
        return;
      }
      const words = piece.split(/\s+/).filter(Boolean);
      let sub = "";
      for (const w of words) {
        const wLim = currentLimit();
        const next = sub ? `${sub} ${w}` : w;
        if (next.length > wLim) {
          if (sub) chunks.push(sub);
          sub = w.slice(0, currentLimit());
        } else {
          sub = next;
        }
      }
      if (sub) chunks.push(sub);
    };
    for (const part of sentences) {
      const p = part.trim();
      if (!p) continue;
      const next = cur ? `${cur} ${p}` : p;
      if (next.length > currentLimit()) {
        if (cur) pushPiece(cur);
        cur = p;
      } else {
        cur = next;
      }
    }
    if (cur) pushPiece(cur);
    return chunks;
  }

  async function systemVoice(text, state, id, preNormalized = false) {
    const s = typeof window !== "undefined" ? window.speechSynthesis : null;
    if (!s || typeof SpeechSynthesisUtterance === "undefined") {
      throw Error("Системный синтез речи недоступен.");
    }
    const activeLang = getActiveLang();
    const v = await russianVoice(activeLang);
    if (id !== run) return;
    if (!v) {
      throw Error("Подходящий женский голос в браузере не найден.");
    }

    const baseText = preNormalized ? text : normalizeTextForTts(text, activeLang);
    const usesRuVoiceForBe =
      String(activeLang || "").toLowerCase().startsWith("be") &&
      String(v.lang || "").toLowerCase().startsWith("ru");
    const speakText = usesRuVoiceForBe ? phonetizeBelarusianForTts(baseText) : baseText;
    const parts = splitSpeechSentences(speakText, 180);
    if (!parts.length) {
      if (id === run) {
        activeChannel = null;
        activeStateCb = null;
        state("ended");
      }
      return;
    }

    try {
      s.cancel();
    } catch {}

    clearKeepAlive();
    speechKeepAlive = setInterval(() => {
      if (id !== run) {
        clearKeepAlive();
        return;
      }
      try {
        if (s.paused) s.resume();
      } catch {}
    }, 9000);

    let notifiedPlaying = false;
    for (let i = 0; i < parts.length; i += 1) {
      if (id !== run) {
        clearKeepAlive();
        return;
      }
      await new Promise((resolve, reject) => {
        let settled = false;
        const done = (fn, arg) => {
          if (settled) return;
          settled = true;
          clearTimeout(safetyTimer);
          fn(arg);
        };
        const safetyTimer = setTimeout(() => {
          done(resolve);
        }, Math.max(8000, parts[i].length * 145));

        const q = new SpeechSynthesisUtterance(parts[i]);
        q.voice = v;
        q.lang = v?.lang || toBcp47Lang(activeLang);
        q.rate = 1.0;
        q.pitch = 1.04;
        q.onstart = () => {
          if (id === run && !notifiedPlaying) {
            notifiedPlaying = true;
            state("playing");
          }
        };
        q.onend = () => done(resolve);
        q.onerror = (e) => {
          if (id !== run || ["canceled", "interrupted"].includes(e.error)) {
            done(resolve);
            return;
          }
          done(reject, Error("Системный голос не смог произнести ответ."));
        };
        s.speak(q);
      });
    }

    clearKeepAlive();
    if (id === run) {
      activeChannel = null;
      activeStateCb = null;
      state("ended");
    }
  }

  function getTtsEndpoints(opts = {}) {
    const endpoints = [];
    const hasWin = typeof window !== "undefined";
    const host = hasWin ? String(window.location?.hostname || "").toLowerCase() : "";
    const isGhPages = typeof opts.isGhPages === "boolean"
      ? opts.isGhPages
      : host === "alexandrpolish666-netizen.github.io";
    const isHttpOrigin = typeof opts.isHttpOrigin === "boolean"
      ? opts.isHttpOrigin
      : Boolean(hasWin && /^https?:$/i.test(window.location?.protocol || ""));

    const poolFromWin = [];
    if (hasWin && typeof window.getAvailableCloudflareWorkerPool === "function") {
      try {
        for (const u of window.getAvailableCloudflareWorkerPool() || []) poolFromWin.push(u);
      } catch {}
    }
    if (hasWin && Array.isArray(window.ALICE_IMAGE_WORKER_URLS)) {
      for (const u of window.ALICE_IMAGE_WORKER_URLS) poolFromWin.push(u);
    }

    const candidates = [
      opts.activeWorkerUrl,
      ...(Array.isArray(opts.workerUrls) ? opts.workerUrls : []),
      ...poolFromWin,
      hasWin && typeof window.getActiveAliceWorkerUrl === "function"
        ? window.getActiveAliceWorkerUrl()
        : "",
      hasWin ? window.ALICE_IMAGE_WORKER_URL : "",
      "https://belarus-guide-image.alexandrpolish666.workers.dev",
    ];
    for (const u of candidates) {
      const clean = String(u || "").trim().replace(/\/+$/, "");
      if (clean && /^https:\/\//i.test(clean)) {
        const ttsUrl = clean + "/tts";
        if (!endpoints.includes(ttsUrl)) endpoints.push(ttsUrl);
        if (!endpoints.includes(clean)) endpoints.push(clean);
      }
    }
    if (!isGhPages && isHttpOrigin) {
      endpoints.push("/tts");
      endpoints.push("/api/tts");
      endpoints.push("/api/alice-worker");
    }
    return endpoints;
  }

  async function fetchWithTimeout(url, options, parentSignal, timeoutMs = 4800) {
    const localCtrl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      localCtrl.abort();
    }, timeoutMs);
    const onParentAbort = () => localCtrl.abort(parentSignal?.reason);
    if (parentSignal) {
      if (parentSignal.aborted) {
        clearTimeout(timer);
        localCtrl.abort(parentSignal.reason);
      } else {
        parentSignal.addEventListener("abort", onParentAbort, { once: true });
      }
    }
    try {
      return await fetch(url, { ...options, signal: localCtrl.signal });
    } catch (err) {
      if (timedOut && !parentSignal?.aborted) {
        throw new Error("Превышено время ожидания сервиса озвучки.");
      }
      throw err;
    } finally {
      clearTimeout(timer);
      parentSignal?.removeEventListener?.("abort", onParentAbort);
    }
  }

  const audioBlobCache = new Map();
  const MAX_CLIENT_TTS_CACHE = 40;

  function readClientTtsCache(key) {
    const hit = audioBlobCache.get(key);
    if (!hit) return null;
    audioBlobCache.delete(key);
    audioBlobCache.set(key, hit);
    return hit;
  }

  function writeClientTtsCache(key, blob) {
    if (!blob || !blob.size) return;
    if (audioBlobCache.size >= MAX_CLIENT_TTS_CACHE) {
      const oldestKey = audioBlobCache.keys().next().value;
      if (oldestKey !== undefined) audioBlobCache.delete(oldestKey);
    }
    audioBlobCache.set(key, blob);
  }

  async function playHumanWorkerTts(cleanChunk, controller, meta = getActiveLangMeta()) {
    const cacheKey = `v23|${String(meta.code || "ru").toLowerCase()}|${cleanChunk}`;
    const cachedBlob = readClientTtsCache(cacheKey);
    if (cachedBlob) return cachedBlob;

    const endpoints = getTtsEndpoints();
    if (!endpoints.length) {
      throw Error("Сервис озвучки не настроен.");
    }
    const customWorkerUrl =
      typeof window !== "undefined" && typeof window.getActiveAliceWorkerUrl === "function"
        ? String(window.getActiveAliceWorkerUrl() || "").trim().replace(/\/+$/, "")
        : "";
    const poolUrls =
      typeof window !== "undefined" && typeof window.getAvailableCloudflareWorkerPool === "function"
        ? (window.getAvailableCloudflareWorkerPool() || []).filter((u) => /^https:\/\//i.test(String(u || "")))
        : [];
    let lastError = null;
    const failedOriginNon404 = new Set();
    for (const url of endpoints) {
      if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
      const isLocalProxy = url.startsWith("/");
      const originKey = isLocalProxy ? "" : url.replace(/\/tts$/i, "");
      // Skip duplicate bare worker origin if its /tts route already timed out or errored (5xx/network)
      if (originKey && !/\/tts$/i.test(url) && failedOriginNon404.has(originKey)) {
        continue;
      }
      try {
        const r = await fetchWithTimeout(
          url,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "audio/*" },
            body: JSON.stringify({
              mode: "tts",
              text: cleanChunk,
              lang: meta.code,
              langName: meta.enName || meta.code,
              preStressed: !isLocalProxy,
              ...(isLocalProxy && /^https:\/\//i.test(customWorkerUrl) ? { workerUrl: customWorkerUrl } : {}),
              ...(isLocalProxy && poolUrls.length ? { workerUrls: poolUrls } : {}),
            }),
          },
          controller.signal,
          isLocalProxy ? 14000 : 12000,
        );
        if (!r.ok) {
          if (originKey && r.status !== 404 && r.status !== 405) failedOriginNon404.add(originKey);
          let m = `Сервис озвучки временно недоступен (HTTP ${r.status}).`;
          try {
            m = (await r.json()).error || m;
          } catch {}
          lastError = Error(m);
          continue;
        }
        if (!(r.headers.get("Content-Type") || "").toLowerCase().startsWith("audio/")) {
          if (originKey) failedOriginNon404.add(originKey);
          lastError = Error("Сервис озвучки вернул ответ без аудио.");
          continue;
        }
        const ttsProvider = (r.headers.get("X-TTS-Provider") || "").toLowerCase();
        const cleanLang = meta.code.toLowerCase();
        const baseCleanLang = cleanLang.split("-")[0] || cleanLang;
        if (/chatterbox|edge\s+neural|avaml|ava\s*multilingual/i.test(ttsProvider)) {
          lastError = Error("Устаревший провайдер озвучки пропущен.");
          continue;
        }
        if (baseCleanLang !== "ru" && (ttsProvider.includes("neural voice (ru)") || ttsProvider === "google cloud tts")) {
          lastError = Error("Сервис вернул аудио с устаревшим языковым кодом.");
          continue;
        }
        if (baseCleanLang === "be" && (/(?:\(uk\)|\buk\b)/i.test(ttsProvider) || (/google cloud tts/i.test(ttsProvider) && !/be-by\s*-\s*soft/i.test(ttsProvider)))) {
          lastError = Error("Сервис вернул неподходящую озвучку для белорусского языка.");
          continue;
        }
        const blob = await r.blob();
        if (!blob.size) {
          lastError = Error("Сервис озвучки вернул пустую запись.");
          continue;
        }
        writeClientTtsCache(cacheKey, blob);
        return blob;
      } catch (err) {
        if (controller.signal.aborted) throw err;
        if (originKey) failedOriginNon404.add(originKey);
        lastError = err;
      }
    }
    throw lastError || Error("Сервис озвучки временно недоступен.");
  }

  const TTS_PLAYBACK_RATE = 1.0;

  function applyVoiceTempo(el) {
    if (!el) return;
    try {
      el.preservesPitch = true;
      el.mozPreservesPitch = true;
      el.webkitPreservesPitch = true;
    } catch {}
    el.defaultPlaybackRate = TTS_PLAYBACK_RATE;
    el.playbackRate = TTS_PLAYBACK_RATE;
  }

  function playBlobOnce(blob, id, onFirstPlaying) {
    return new Promise((resolve, reject) => {
      cleanupAudio();
      objectUrl = URL.createObjectURL(blob);
      const el = sharedAudio || new Audio();
      sharedAudio = el;
      audioEl = el;
      el.muted = false;
      applyVoiceTempo(el);
      let started = false;
      el.onloadedmetadata = () => {
        if (id !== run) return;
        applyVoiceTempo(el);
      };
      el.onplaying = () => {
        if (id !== run) return;
        audioUnlocked = true;
        applyVoiceTempo(el);
        if (!started) {
          started = true;
          onFirstPlaying?.();
        }
      };
      el.onended = () => {
        cleanupAudio();
        resolve();
      };
      el.onerror = () => {
        cleanupAudio();
        reject(Error("Не удалось воспроизвести голосовую запись."));
      };
      el.src = objectUrl;
      applyVoiceTempo(el);
      el.play().catch((err) => {
        cleanupAudio();
        reject(err);
      });
    });
  }

  async function speak(text, state = () => {}, channel = "alice") {
    unlock();
    stop();
    const id = run;
    activeChannel = channel;
    activeStateCb = state;
    const meta = getActiveLangMeta();
    const clean = normalizeTextForTts(text, meta.code);
    if (!clean) {
      activeChannel = null;
      activeStateCb = null;
      state("ended");
      return;
    }
    state("loading");
    const c = new AbortController();
    activeReq = c;

    const chunks = splitSpeechSentences(clean, 520, 185);
    let notifiedPlaying = false;
    try {
      // Primary: native-language female voice with compact first chunk (<=115 chars) for fast startup
      let nextPromise = chunks.length ? playHumanWorkerTts(chunks[0], c, meta) : Promise.resolve(null);
      if (nextPromise) nextPromise.catch(() => {});
      for (let i = 0; i < chunks.length; i += 1) {
        if (id !== run || c.signal.aborted) return;
        const blob = await nextPromise;
        if (id !== run || c.signal.aborted) return;
        nextPromise = i + 1 < chunks.length ? playHumanWorkerTts(chunks[i + 1], c, meta) : null;
        if (nextPromise) nextPromise.catch(() => {});
        await playBlobOnce(blob, id, () => {
          if (id === run && !notifiedPlaying) {
            notifiedPlaying = true;
            state("playing");
          }
        });
      }
      if (id === run) {
        activeReq = null;
        activeChannel = null;
        activeStateCb = null;
        state("ended");
      }
      return;
    } catch (workerErr) {
      if (id !== run || c.signal.aborted) return;
      if (workerErr?.name === "NotAllowedError") {
        activeReq = null;
        cleanupAudio();
        activeChannel = null;
        activeStateCb = null;
        state("error", workerErr);
        return;
      }
      // Offline-only strictly female browser fallback if Cloudflare / proxy cannot be reached
      try {
        await systemVoice(clean, state, id, true);
      } catch (fallbackErr) {
        if (id !== run || c.signal.aborted) return;
        activeReq = null;
        cleanupAudio();
        activeChannel = null;
        activeStateCb = null;
        state("error", workerErr || fallbackErr);
        return;
      }
    }
    if (id === run) {
      activeReq = null;
      activeChannel = null;
      activeStateCb = null;
      state("ended");
    }
  }

  function setEnabled(value, channel = "alice") {
    if (!(channel in enabled)) return;
    enabled[channel] = Boolean(value);
    const key = channel === "alice" ? ALICE_KEY : `alice-speak-replies-${channel}`;
    storage?.setItem?.(key, String(enabled[channel]));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("alice-voice-setting", { detail: { channel, enabled: enabled[channel] } }));
    }
    if (!enabled[channel] && activeChannel === channel) stop();
  }

  if (typeof window !== "undefined") {
    window.normalizeBelarusianForTTS = normalizeBelarusianForTTS;
    window.jarvisVoice = {
      speak,
      stop,
      unlock,
      isPlaying: (channel = "") =>
        Boolean(activeReq || (audioEl && !audioEl.paused) || window.speechSynthesis?.speaking) &&
        (!channel || activeChannel === channel),
      isEnabled: (channel = "alice") => Boolean(enabled[channel]),
      setEnabled,
      _utils: { isMaleVoiceName, isFemaleVoiceName, FEMALE_VOICE_WHITELIST_RE, normalizeBelarusianForTTS, phonetizeBelarusianForTts, normalizeTextForTts, splitSpeechSentences, getTtsEndpoints },
    };
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { isMaleVoiceName, isFemaleVoiceName, FEMALE_VOICE_WHITELIST_RE, normalizeBelarusianForTTS, phonetizeBelarusianForTts, normalizeTextForTts, splitSpeechSentences, getTtsEndpoints };
  }
})();
