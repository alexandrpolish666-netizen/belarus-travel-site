// Pure TTS normalization, Hydrogen phonetic stress preparation, and map provider helpers.
// Used by Node (server.js), unit tests, and kept in parity with Cloudflare Worker logic.

export function romanToIntTts(roman) {
  const str = String(roman || "").toUpperCase().trim();
  if (!/^[IVXL]{1,7}$/.test(str)) return 0;
  const map = { I: 1, V: 5, X: 10, L: 50 };
  let total = 0;
  for (let i = 0; i < str.length; i += 1) {
    const cur = map[str[i]] || 0;
    const next = map[str[i + 1]] || 0;
    total += cur < next ? -cur : cur;
  }
  return total >= 1 && total <= 30 ? total : 0;
}

const RU_GEN = ["", "первого", "второго", "третьего", "четвёртого", "пятого", "шестого", "седьмого", "восьмого", "девятого", "десятого", "одиннадцатого", "двенадцатого", "тринадцатого", "четырнадцатого", "пятнадцатого", "шестнадцатого", "семнадцатого", "восемнадцатого", "девятнадцатого", "двадцатого", "двадцать первого"];
const RU_PREP = ["", "первом", "втором", "третьем", "четвёртом", "пятом", "шестом", "седьмом", "восьмом", "девятом", "десятом", "одиннадцатом", "двенадцатом", "тринадцатом", "четырнадцатом", "пятнадцатом", "шестнадцатом", "семнадцатом", "восемнадцатом", "девятнадцатом", "двадцатом", "двадцать первом"];
const BE_GEN = ["", "першага", "другога", "трэцяга", "чацвёртага", "пятага", "шостага", "сёмага", "восьмага", "дзявятага", "дзясятага", "адзінаццатага", "дванаццатага", "трынаццатага", "чатырнаццатага", "пятнаццатага", "шаснаццатага", "сямнаццатага", "васямнаццатага", "дзевятнаццатага", "дваццатага", "дваццаць першага"];
const PL_GEN = ["", "pierwszego", "drugiego", "trzeciego", "czwartego", "piątego", "szóstego", "siódmego", "ósmego", "dziewiątego", "dziesiątego", "jedenastego", "dwunastego", "trzynastego", "czternastego", "piętnastego", "szesnastego", "siedemnastego", "osiemnastego", "dziewiętnastego", "dwudziestego", "dwudziestego pierwszego"];
const PL_LOC = ["", "pierwszym", "drugim", "trzecim", "czwartym", "piątym", "szóstym", "siódmym", "ósmym", "dziewiątym", "dziesiątym", "jedenastym", "dwunastym", "trzynastym", "czternastym", "piętnastym", "szesnastym", "siedemnastym", "osiemnastym", "dziewiętnastym", "dwudziestym", "dwudziestym pierwszym"];
const EN_ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth", "twenty-first"];
const IT_ORD = ["", "primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo", "ottavo", "nono", "decimo", "undicesimo", "dodicesimo", "tredicesimo", "quattordicesimo", "quindicesimo", "sedicesimo", "diciassettesimo", "diciottesimo", "diciannovesimo", "ventesimo", "ventunesimo"];
const FR_ORD = ["", "premier", "deuxième", "troisième", "quatrième", "cinquième", "sixième", "septième", "huitième", "neuvième", "dixième", "onzième", "douzième", "treizième", "quatorzième", "quinzième", "seizième", "dix-septième", "dix-huitième", "dix-neuvième", "vingtième", "vingt et unième"];
const ES_ORD = ["", "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo", "undécimo", "duodécimo", "decimotercero", "decimocuarto", "decimoquinto", "decimosexto", "decimoséptimo", "decimoctavo", "decimonoveno", "vigésimo", "vigésimo primero"];

function ordWord(table, n) {
  return n >= 1 && n < table.length && table[n] ? table[n] : String(n);
}

export function applyBaselineLexicalAccents(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "");
  if (!text) return "";

  if (base === "ru") {
    text = text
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
      .replace(/(?<!\p{L})Новицк(\p{L}*)(?!\p{L})/gu, "Нови́цк$1");
  } else if (base === "be") {
    text = text
      .replace(/(?<!\p{L})([Нн])([ея])св([іеi])ж(\p{L}*)(?!\p{L})/gu, (_, n, v1, _v2, suf) => `${n}${v1}сві́ж${suf}`)
      .replace(/(?<!\p{L})([Нн])([ея])сьв([іеi])ж(\p{L}*)(?!\p{L})/gu, (_, n, v1, _v2, suf) => `${n}${v1}сьві́ж${suf}`)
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
      .replace(/(?<!\p{L})Алег(а|у|ам|е)?(?!\p{L})/gu, "Але́г$1")
      .replace(/(?<!\p{L})Віктаравіч(\p{L}*)(?!\p{L})/gu, "Ві́ктаравіч$1")
      .replace(/(?<!\p{L})Навіцк(\p{L}*)(?!\p{L})/gu, "Наві́цк$1");
  }

  // Collapse accidental doubled combining acute marks
  return text.replace(/\u0301{2,}/g, "\u0301");
}

export function expandNovitskyInitialsForTts(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "");
  if (!text) return "";

  if (base === "be") {
    text = text
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ы|ый|ий)(?!\p{L})/giu, "Алег Віктаравіч Навіцкі")
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ага|ого)(?!\p{L})/giu, "Алега Віктаравіча Навіцкага")
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(аму|ому)(?!\p{L})/giu, "Алегу Віктаравічу Навіцкаму")
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(ім|ым|им)(?!\p{L})/giu, "Алегам Віктаравічам Навіцкім")
      .replace(/(?<!\p{L})[АаОо]\.\s*[ВвУу]\.?\s*(?:Навіцк|Новіцк|Новицк|Новитск)(\p{L}*)(?!\p{L})/giu, "Алега Віктаравіча Навіцкага")
      .replace(/((?<!\p{L})(?:імя|ім\.|имени|им\.|памяці|ад|для|пра|без|ля)\s+)(?:[Аа]\.\s*[УуВв]|[Оо]\.\s*[Вв])(?:\.|(?![\p{L}\d]))/giu, "$1Алега Віктаравіча Навіцкага")
      .replace(/(?<!\p{L})(?:[Аа]\.\s*[УуВв]|[Оо]\.\s*[Вв])(?:\.|(?![\p{L}\d]))/giu, "Алег Віктаравіч Навіцкі");
    return text;
  }

  if (base === "pl") {
    return text
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowickiego|Novitskogo)(?!\p{L})/giu, "Olega Wiktorowicza Nowickiego")
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)\s*(?:Nowicki\p{L}*|Novitsk\p{L}*)(?!\p{L})/giu, "Oleg Wiktorowicz Nowicki")
      .replace(/(\bim\.\s+)(?:O\.\s*W\.|O\.\s*V\.|О\.\s*В\.)(?!\p{L})/giu, "$1Olega Wiktorowicza Nowickiego")
      .replace(/(?<!\p{L})(?:O\.\s*W\.|O\.\s*V\.)(?!\p{L})/giu, "Oleg Wiktorowicz Nowicki");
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

export function normalizeTtsInput(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/[*_#>]+/g, " ")
    .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA\u25A0-\u25FF]/gu, " ")
    .replace(/[🔊🔇⏳▶■⏹⬇🔄⚙☁⚡📍🛠✓✦♥♡↗▾▴]/g, " ")
    .replace(/\s+\/\s+/g, ", ")
    .replace(/\s*[·•→]\s*/g, ", ")
    .replace(/\s+[—–]\s+/g, ", ");

  text = expandNovitskyInitialsForTts(text, base);

  if (base === "ru") {
    text = text
      .replace(/~/g, " около ")
      .replace(/№\s*/g, "номер ")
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
      .replace(/(\d+(?:[.,]\d+)?)\s*тыс\.(?!\p{L})/giu, "$1 тысяч")
      .replace(/(\d+(?:[.,]\d+)?)\s*млн(?!\p{L})/giu, "$1 миллионов")
      .replace(/(\d+(?:[.,]\d+)?)\s*км(?!\p{L})/giu, "$1 километров")
      .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, "$1 метров")
      .replace(/(\d+)\s*ч\s+(\d+)\s*мин(?!\p{L})/giu, "$1 часов $2 минут")
      .replace(/(\d+)\s*ч(?!\p{L})/giu, "$1 часов")
      .replace(/(\d+)\s*[–—-]\s*(\d+)\s*мин(?!\p{L})/giu, "$1 — $2 минут")
      .replace(/(\d+)\s*мин(?!\p{L})/giu, "$1 минут")
      .replace(/(\d+)\s*дн\.(?!\p{L})/giu, "$1 дней")
      .replace(/(\d+)\s*ост\.(?!\p{L})/giu, "$1 остановок")
      .replace(/(\d+)\s*эт\.(?!\p{L})/giu, "$1 этапов")
      .replace(/(?<!\p{L})(?:в|во)\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:вв\.|веках|веке)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `в ${ordWord(RU_PREP, n1)} — ${ordWord(RU_PREP, n2)} веках` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:вв\.|веков|века|век)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(RU_GEN, n1)} — ${ordWord(RU_GEN, n2)} веков` : _;
      })
      .replace(/(?<!\p{L})(?:в|во)\s+([IVXL]{1,6})\s*(?:в\.|веке)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `в ${ordWord(RU_PREP, n1)} веке` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:в\.|века|век)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(RU_GEN, n1)} века` : _;
      });
  } else if (base === "be") {
    text = text
      .replace(/~/g, " каля ")
      .replace(/№\s*/g, "нумар ")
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
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:стст\.|ст\.|вв\.|в\.|стагоддзяў|стагоддзя|стагоддзі)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(BE_GEN, n1)} — ${ordWord(BE_GEN, n2)} стагоддзяў` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:ст\.|в\.|стагоддзя|стагоддзі|стагоддзе)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(BE_GEN, n1)} стагоддзя` : _;
      })
      .replace(/(?<!\p{L})(II|III|IV|VI|VII|VIII|IX|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXI|V|X)(?!\p{L})/g, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? ordWord(BE_GEN, n1) : _;
      })
      .replace(/(?<!\p{L})стст\./giu, "стагоддзяў")
      .replace(/(?<!\p{L})ст\./giu, "стагоддзе")
      .replace(/(\d+)\s*в\.(?!\p{L})/giu, "$1 стагоддзе")
      .replace(/(?<!\p{L})в\.\s+/giu, "вёска ")
      .replace(/(?<!\p{L})в\.(?!\p{L})/giu, "вёска")
      .replace(/(\d+(?:[.,]\d+)?)\s*млн\.?(?!\p{L})/giu, "$1 мільёнаў")
      .replace(/(?<!\p{L})млн\.?(?!\p{L})/giu, "мільёнаў")
      .replace(/(\d+(?:[.,]\d+)?)\s*тыс\.?(?!\p{L})/giu, "$1 тысяч")
      .replace(/(\d+(?:[.,]\d+)?)\s*км\.?(?!\p{L})/giu, "$1 кіламетраў")
      .replace(/(?<!\p{L})км\.?(?!\p{L})/giu, "кіламетраў")
      .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, "$1 метраў")
      .replace(/(\d+)\s*хв(?!\p{L})/giu, "$1 хвілін")
      .replace(/(\d+)\s*дн\.(?!\p{L})/giu, "$1 дзён");
  } else if (base === "pl") {
    text = text
      .replace(/~/g, " około ")
      .replace(/№\s*/g, "numer ")
      .replace(/(?<!\p{L})(?:WKL|WŁ)(?!\p{L})/gu, "Wielkiego Księstwa Litewskiego")
      .replace(/(?<!\p{L})św\.\s+(Zofii|Trójcy|Anny|Barbar\p{L}*|Elżbiet\p{L}*|Helen\p{L}*|Marii|Eufrozyn\p{L}*)/giu, "świętej $1")
      .replace(/(?<!\p{L})św\.\s+/giu, "świętego ")
      .replace(/(?<!\p{L})ok\.\s+/giu, "około ")
      .replace(/(?<!\p{L})tys\.\s+/giu, "tysięcy ")
      .replace(/(?<!\p{L})ul\.\s+/giu, "ulica ")
      .replace(/(?<!\p{L})nr\s+/giu, "numer ")
      .replace(/(\d{3,4})\s*r\./giu, "$1 roku")
      .replace(/(\d+)\s*w\./giu, "$1 wieku")
      .replace(/(\d+(?:[.,]\d+)?)\s*km(?!\p{L})/giu, "$1 kilometrów")
      .replace(/(\d+(?:[.,]\d+)?)\s*godz\./giu, "$1 godzin")
      .replace(/(\d+(?:[.,]\d+)?)\s*min(?!\p{L})/giu, "$1 minut")
      .replace(/(?<!\p{L})w\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `w ${ordWord(PL_LOC, n1)} – ${ordWord(PL_LOC, n2)} wieku` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(PL_GEN, n1)} – ${ordWord(PL_GEN, n2)} wieku` : _;
      })
      .replace(/(?<!\p{L})w\s+([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `w ${ordWord(PL_LOC, n1)} wieku` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(PL_GEN, n1)} wieku` : _;
      });
  } else if (base === "en") {
    text = text
      .replace(/~/g, " about ")
      .replace(/№\s*/g, "number ")
      .replace(/\b([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:centuries|century|c\.)/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(EN_ORD, n1)} to ${ordWord(EN_ORD, n2)} centuries` : _;
      })
      .replace(/\b([IVXL]{1,6})\s*(?:century|centuries|c\.)/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(EN_ORD, n1)} century` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilometers")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 meters")
      .replace(/(\d+)\s*min\b/gi, "$1 minutes");
  } else if (base === "de") {
    text = text
      .replace(/~/g, " etwa ")
      .replace(/№\s*/g, "Nummer ")
      .replace(/\bNr\.\s*/gi, "Nummer ")
      .replace(/\b([IVXL]{1,6})\.?\s*[–—-]\s*([IVXL]{1,6})\.?\s*(?:Jh\.|Jahrhundert|Jahrhunderts)\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${n1}. bis ${n2}. Jahrhundert` : _;
      })
      .replace(/\b([IVXL]{1,6})\.?\s*(?:Jh\.|Jahrhundert|Jahrhunderts)\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${n1}. Jahrhundert` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 Kilometer")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 Meter")
      .replace(/(\d+)\s*Min\./gi, "$1 Minuten")
      .replace(/(\d+)\s*Std\./gi, "$1 Stunden");
  } else if (base === "fr") {
    text = text
      .replace(/~/g, " environ ")
      .replace(/(?:n°|№)\s*/gi, "numéro ")
      .replace(/\b([IVXL]{1,6})e?\s*[–—-]\s*([IVXL]{1,6})e?\s*siècles?\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(FR_ORD, n1)} et ${ordWord(FR_ORD, n2)} siècles` : _;
      })
      .replace(/\b([IVXL]{1,6})e?\s*siècle\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(FR_ORD, n1)} siècle` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilomètres")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 mètres")
      .replace(/(\d+)\s*min\b/gi, "$1 minutes");
  } else if (base === "es") {
    text = text
      .replace(/~/g, " aproximadamente ")
      .replace(/(?:n\.?º|№)\s*/gi, "número ")
      .replace(/\bsiglos\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `siglos ${n1} a ${n2}` : _;
      })
      .replace(/\bsiglo\s+([IVXL]{1,6})\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `siglo ${n1 <= 10 ? ordWord(ES_ORD, n1) : n1}` : _;
      })
      .replace(/(\d+(?:[.,]\d+)?)\s*km\b/gi, "$1 kilómetros")
      .replace(/(\d+(?:[.,]\d+)?)\s*m\b/gi, "$1 metros")
      .replace(/(\d+)\s*min\b/gi, "$1 minutos");
  } else if (base === "it") {
    text = text
      .replace(/~/g, " circa ")
      .replace(/№\s*/g, "numero ")
      .replace(/\bsecoli\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `secoli ${ordWord(IT_ORD, n1)} e ${ordWord(IT_ORD, n2)}` : _;
      })
      .replace(/\b([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*secol[io]\b/gi, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `secoli ${ordWord(IT_ORD, n1)} e ${ordWord(IT_ORD, n2)}` : _;
      })
      .replace(/\b([IVXL]{1,6})\s*secolo\b/gi, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(IT_ORD, n1)} secolo` : _;
      })
      .replace(/(\d+)\s*km\b/gi, "$1 chilometri")
      .replace(/(\d+)\s*m\b/gi, "$1 metri");
  } else {
    text = text
      .replace(/~/g, " ")
      .replace(/№\s*/g, " ")
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:century|secolo|siècle|siglo|Jahrhundert|Jh\.|ст\.|в\.|w\.)/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? String(n1) : _;
      });
  }

  text = applyBaselineLexicalAccents(text, base);

  return text
    .replace(/[«»„“”"()[\]]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim()
    .slice(0, 2200);
}

// Strict Russian phonetic adaptation of authentic Belarusian ONLY used when falling back
// to Russian Google Translate TTS (`tl=ru`) or browser `ru-RU` voices.
// Preserves Hydrogen combining acute marks (\u0301) so stress placement carries through.
export function phonetizeBelarusianForTts(raw) {
  return String(raw || "")
    .replace(/([бвгджзклмнпрстфхцчш])['’ʼ]([еёюяі])/gi, "$1ь$2")
    .replace(/['’ʼ]/g, "")
    .replace(/ў/g, "у")
    .replace(/Ў/g, "У")
    .replace(/ці/g, "цьи")
    .replace(/Ці/g, "Цьи")
    .replace(/ЦІ/g, "ЦЬИ")
    .replace(/дз([еёюяі])/gi, (m, v) => (m[0] === "Д" ? "Дз" : "дз") + (v === "і" ? "и" : v === "І" ? "И" : v))
    .replace(/і/g, "и")
    .replace(/І/g, "И")
    .replace(/(^|\s)некалькі/gi, "$1некальки")
    .replace(/([жш])ы/g, "$1и")
    .replace(/([ЖШ])Ы/g, "$1И")
    .replace(/\u0301{2,}/g, "\u0301");
}

const CYRILLIC_STRESS_LANGS = new Set(["ru", "bg", "sr", "mk", "kk", "ky", "tg", "mn"]);

export function buildHydrogenStressPrompt(lang = "ru", langName = "") {
  const cleanLang = String(lang || "ru").trim().toLowerCase() || "ru";
  const base = cleanLang.split("-")[0] || "ru";
  const displayLang = String(langName || "").trim() || cleanLang;

  if (base === "be") {
    return [
      "Ты эксперт па арфаэпіі і сцэнічнай мове літаратурнай беларускай мовы (мінская норма).",
      "Падрыхтуй тэкст да агучкі ў TTS (Cloudflare / нейросецевы дыктар), расставіўшы дакладныя націскі:",
      "1. Стаў камбінаваны знак націску U+0301 (́, як у словах Нясві́ж, за́мак, Белару́сь, малако́, Радзіві́л, Кало́жа) адразу пасля націскной галоснай у кожным шматскладовым слове.",
      "2. НЕ стаў націск на аднаскладовых словах (з адной галоснай) і на словах з літарай «ё» (яна заўсёды пад націскам).",
      "3. Захоўвай лаканічнае, мілагучнае літаратурнае беларускае гучанне, выразна адрознае ад украінскай і рускай моў: НЕ замяняй беларускую лексіку і літары («ў», «і», «дз», «ц», «ч»), НЕ ўстаўляй украінскіх «и» або «ї».",
      "4. Разгарні лікі, даты, стагоддзі, скарачэнні («ст.», «г.», «км», «млн») і абрэвіятуры ў поўныя беларускія словы, каб дыктар прачытаў іх плаўна і натуральна.",
      "5. Правер амографы па кантэксце (напрыклад: «за́мак» — крэпасць, «замо́к» — механізм; «му́ка» супраць «мука́»).",
      "6. Калі сустракаецца «О. В.» / «А. В.» ці згадка пра Навіцкага — гэта імя касманаўта Але́га Ві́ктаравіча Наві́цкага (у назоўным склоне Але́г Ві́ктаравіч Наві́цкі); заўсёды вымаўляй імя, імя па бацьку і прозвішча цалкам у патрэбным склоне.",
      "Вярні ТОЛЬКІ гатовы для чытання тэкст без двукоссяў, тлумачэнняў, пазнак і Markdown."
    ].join("\n");
  }

  if (CYRILLIC_STRESS_LANGS.has(base)) {
    return [
      `You are an orthoepy and speech-prosody specialist for ${displayLang} (language code "${cleanLang}").`,
      "Prepare the exact input text for natural text-to-speech playback:",
      "1. Insert Unicode combining acute accent U+0301 immediately after the stressed vowel in every multisyllabic word (skip single-vowel monosyllables and words with ё/ї where stress is unambiguous).",
      "2. Pay close attention to homographs (e.g. за́мок vs замо́к) and Belarusian/regional landmark names (e.g. Не́свиж, Ко́ложа, Гервя́ты, Радзиви́лл, Пусло́вский, Ка́менец).",
      "3. If 'О. В.' or 'О. В. Новицк...' appears, treat it as cosmonaut Оле́г Ви́кторович Нови́цкий (e.g. имени Оле́га Ви́кторовича Нови́цкого) and speak the full first name, patronymic, and surname.",
      "4. Expand any remaining numerals, dates, ranges, ordinals, and abbreviations into natural spoken words in the exact same language without altering meaning or translating.",
      "5. Use natural commas for smooth spoken pauses.",
      "Output ONLY the final prepared spoken text — no quotes, no markdown, no commentary."
    ].join("\n");
  }

  return [
    `You are a speech-prosody specialist preparing text for text-to-speech playback in ${displayLang} (language code "${cleanLang}").`,
    "1. Preserve the exact language and authentic native orthography and diacritics (never translate or convert scripts; keep native accents like ó, ś, ć, ż, ź, ł, ą, ę, é, à, ü intact and do NOT add Slavic combining acute marks to Latin characters).",
    "2. Expand remaining numbers, years, Roman numerals, dates, measurements, and abbreviations into natural spoken words in this language. If 'O. V.' / 'О. В.' / 'O. W.' appears for Novitsky/Nowicki, expand it in full (Oleg Viktorovich Novitsky / Oleg Wiktorowicz Nowicki).",
    "3. Keep phrasing crisp, concise, and clear for spoken narration, adding subtle commas only where natural breath pauses belong.",
    "4. Output ONLY the clean spoken text — no quotes, no markdown, no explanations."
  ].join("\n");
}

export function validateHydrogenStressedText(originalText, candidateText, lang = "ru") {
  const orig = String(originalText || "").trim();
  let cand = String(candidateText || "")
    .trim()
    .replace(/^```(?:\w+)?\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();

  if (!cand || !orig) return { ok: false, text: orig, reason: "empty" };

  // Strip accidental single pair of outer quotation marks added by an LLM
  if (
    (cand.startsWith('"') && cand.endsWith('"')) ||
    (cand.startsWith("«") && cand.endsWith("»"))
  ) {
    cand = cand.slice(1, -1).trim();
  }
  if (!cand) return { ok: false, text: orig, reason: "empty_after_strip" };

  // Reject meta commentary
  if (/^(?:here is|вот\s+(?:текст|вариант)|вось\s+(?:тэкст|варыянт)|prepared text|stressed text|output:)/i.test(cand)) {
    return { ok: false, text: orig, reason: "meta_chatter" };
  }

  // Reject truncation or extreme expansion
  const origClean = orig.replace(/\u0301/g, "");
  const candClean = cand.replace(/\u0301/g, "");
  const origCleanLen = origClean.length;
  const candCleanLen = candClean.length;
  if (origCleanLen > 24 && candCleanLen < origCleanLen * 0.72) {
    return { ok: false, text: orig, reason: "truncated" };
  }
  if (origCleanLen > 24 && candCleanLen < origCleanLen * 0.88 && /[.!?…]$/.test(origClean) && !/[.!?…»"')\]]$/.test(candClean)) {
    return { ok: false, text: orig, reason: "truncated_ending" };
  }
  if (candCleanLen > Math.max(origCleanLen * 2.5, origCleanLen + 180)) {
    return { ok: false, text: orig, reason: "overexpanded" };
  }

  // Script sanity check: Cyrillic texts must stay Cyrillic; Latin texts must stay Latin
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  const hasOrigCyr = /[а-яёіўєіїґ]/i.test(orig);
  const hasCandCyr = /[а-яёіўєіїґ]/i.test(cand);
  if ((base === "be" || base === "ru") && hasOrigCyr && !hasCandCyr) {
    return { ok: false, text: orig, reason: "script_mismatch_cyrillic" };
  }
  const hasOrigLat = /[a-z]/i.test(orig);
  const hasCandLat = /[a-z]/i.test(cand);
  if (["en", "pl", "de", "fr", "es", "it", "pt", "nl", "cs"].includes(base) && hasOrigLat && !hasCandLat) {
    return { ok: false, text: orig, reason: "script_mismatch_latin" };
  }
  // Reject Ukrainian-specific characters creeping into Belarusian
  if (base === "be" && !/[єїґ]/i.test(orig) && /[єїґ]/i.test(cand)) {
    return { ok: false, text: orig, reason: "ukrainian_leak_in_be" };
  }

  // Ensure Cyrillic multisyllabic outputs actually contain U+0301 stress marks
  if (base === "be" || base === "ru") {
    const cyrWords = origClean.match(/\p{Script=Cyrillic}+/gu) || [];
    const multiVowelWords = cyrWords.filter((w) => (w.match(/[аеёиіоуыэюяєї]/gi) || []).length >= 2 && !/ё/i.test(w));
    if (multiVowelWords.length >= 2 && !cand.includes("\u0301")) {
      return { ok: false, text: orig, reason: "missing_stress_marks" };
    }
  }

  const finalSafe = applyBaselineLexicalAccents(cand, base)
    .replace(/\s+/g, " ")
    .replace(/\s+([,.;:!?])/g, "$1")
    .trim()
    .slice(0, 2200);

  return { ok: true, text: finalSafe, reason: "ok" };
}

export async function prepareSpeechWithHydrogen({
  text,
  lang = "ru",
  langName = "",
  preStressed = false,
  callHydrogenFn = null,
  cache = null,
  cacheTtlMs = 30 * 60 * 1000
} = {}) {
  const cleanLang = String(lang || "ru").trim().toLowerCase() || "ru";
  const normalized = normalizeTtsInput(text, cleanLang);
  if (!normalized) {
    return { text: "", preStressed: false, hydrogenApplied: false, modelUsed: "", reason: "empty" };
  }

  if (preStressed) {
    return {
      text: normalized,
      preStressed: true,
      hydrogenApplied: normalized.includes("\u0301"),
      modelUsed: "pre-stressed",
      reason: "pre_stressed"
    };
  }

  const cacheKey = `${cleanLang}|${normalized}`;
  if (cache && typeof cache.get === "function") {
    const hit = cache.get(cacheKey);
    if (hit && Date.now() - hit.at < cacheTtlMs && hit.value?.text) {
      return { ...hit.value, cached: true };
    }
  }

  if (typeof callHydrogenFn !== "function") {
    return {
      text: normalized,
      preStressed: false,
      hydrogenApplied: false,
      modelUsed: "baseline-rules",
      reason: "no_hydrogen_fn"
    };
  }

  // Non-Cyrillic scripts (Latin, CJK, Arabic, Indic, etc.) are read natively by Kore
  // without combining U+0301 marks; skipping remote LLM preserves <5s cold synthesis.
  const baseLangOnly = cleanLang.split("-")[0] || "ru";
  if (baseLangOnly !== "be" && !CYRILLIC_STRESS_LANGS.has(baseLangOnly)) {
    return {
      text: normalized,
      preStressed: false,
      hydrogenApplied: false,
      modelUsed: "native-rules",
      reason: "native_orthography"
    };
  }

  const systemPrompt = buildHydrogenStressPrompt(cleanLang, langName);
  try {
    const out = await callHydrogenFn(systemPrompt, normalized, cleanLang, langName);
    const candidate = typeof out === "string" ? out : out?.text || "";
    const modelUsed = (typeof out === "object" && out?.modelUsed) || "hydrogen";
    const checked = validateHydrogenStressedText(normalized, candidate, cleanLang);
    if (checked.ok && checked.text) {
      const result = {
        text: checked.text,
        preStressed: true,
        hydrogenApplied: true,
        modelUsed,
        reason: "hydrogen_ok"
      };
      if (cache && typeof cache.set === "function") {
        if (cache.size > 400) cache.clear();
        cache.set(cacheKey, { at: Date.now(), value: result });
      }
      return result;
    }
    return {
      text: normalized,
      preStressed: false,
      hydrogenApplied: false,
      modelUsed: "baseline-rules",
      reason: checked.reason || "validation_failed"
    };
  } catch (err) {
    return {
      text: normalized,
      preStressed: false,
      hydrogenApplied: false,
      modelUsed: "baseline-rules",
      reason: err instanceof Error ? err.message : "hydrogen_error"
    };
  }
}

export function resolveMapProviderChain(preferredProvider = "yandex") {
  const pref = String(preferredProvider || "yandex").trim().toLowerCase();
  if (pref === "google") return ["google", "third"];
  return ["yandex", "google", "third"];
}

export function selectThirdMapAttribution() {
  return '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>';
}

export function extractMapsConfigFromPayload(payload) {
  const googleMapsApiKey = String(payload?.googleMapsApiKey || "").trim();
  const mapId = String(payload?.mapId || "DEMO_MAP_ID").trim() || "DEMO_MAP_ID";
  return { googleMapsApiKey, mapId };
}

export const DEFAULT_CLOUDFLARE_WORKER_URL = "https://belarus-guide-image.alexandrpolish666.workers.dev";

export function isSafeCloudflareWorkerUrl(rawUrl) {
  if (typeof rawUrl !== "string") return "";
  const trimmed = rawUrl.trim().replace(/\/+$/, "");
  if (!trimmed || trimmed.length > 300) return "";
  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return "";
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.search || parsed.hash) {
    return "";
  }
  const host = parsed.hostname.toLowerCase();
  if (
    !host ||
    host === "localhost" ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host) ||
    host.includes(":")
  ) {
    return "";
  }
  const isOfficialWorker =
    host === "belarus-guide-image.alexandrpolish666.workers.dev" ||
    /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*\.workers\.dev$/.test(host);
  if (!isOfficialWorker) return "";
  return `https://${parsed.host}`;
}

export const MAX_FISH_KEY_SLOTS = 10;
export const MAX_CLOUDFLARE_WORKERS = 10;
export const MAX_YANDEX_MAPS_KEYS = 3;
export const DEFAULT_FISH_VOICE_ID = "933563129e564b19a115bedd57b7406a";
export const FISH_FREE_MODELS = ["s2.1-pro-free", "s3-pro-free"];
export const FISH_FEMALE_VOICES_BY_LANG = {
  ru: "d567e990d9ad433892ed15ecfd70ce54", // Молодой Женский Голос (ru, young, narration, educational, calm, soft)
  be: "a2261075c1604e7195de7991dc1d7cee", // Спокойный Женский Голос (be/ru, no uk, narration, educational, calm)
  pl: "da65d85251554e2688e0f13ddf358b85", // Młody Głos Polski (pl, young, narration, educational, calm)
  en: "933563129e564b19a115bedd57b7406a", // Sarah (en, young, narration, soft)
  de: "88b18e0d81474a0ca08e2ea6f9df5ff4", // Christa deutsch (de, young, educational)
  fr: "5567200c7d8341738f0892bbacd3be3c", // Féminine (fr, calm, conversational)
  es: "bfed5c0810a347dbb62e8ccce7f59c48", // Voz Femenina Español (es, young, narration, calm)
  it: "6edde7ee3b284cce80f0c06d8b0014e9", // Giorgia (it, narration, educational)
  pt: "ca0326921a254a7295650b2cf85fe098", // Simple - mulher de 30 anos (pt, narration, educational, calm)
  zh: "faccba1a8ac54016bcfc02761285e67f", // 温柔动听女声 (zh, young, narration, soft, calm)
  ja: "5161d41404314212af1254556477c17d", // 元気な女性 (ja, young, conversational, narration)
  ko: "773c8796d726413bb9273821fdc1a5f9", // 女生001 (ko, conversational, narration)
  tr: "16e48a4339404751af93079974053936", // Canlı Türkçe Kadın (tr, young, narration)
  ar: "c85afa1d621345eeb3261195b640d4c5", // نورة (ar, young, narration, educational, soft)
  uk: "fe8ba2d4555d457ba5fec0e86430c7fe", // рената (uk/ru, young, soft, narration, calm)
};

export function resolveFishVoiceForLang(lang = "ru", configuredVoiceId = "", fallbackVoiceId = DEFAULT_FISH_VOICE_ID) {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  const cleanCfg = sanitizeFishVoiceId(configuredVoiceId, "");
  // If user configured a custom (non-default English Sarah) voice ID, respect it
  if (cleanCfg && cleanCfg !== DEFAULT_FISH_VOICE_ID) return cleanCfg;
  // Otherwise pick the native-language female voice so non-English speech has no English accent
  return FISH_FEMALE_VOICES_BY_LANG[base] || cleanCfg || fallbackVoiceId || DEFAULT_FISH_VOICE_ID;
}

export function nextUtcMidnightResetMs(fromMs = Date.now()) {
  const d = new Date(fromMs);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + 1, 0, 1, 0);
}

export function sanitizeFishVoiceId(raw, fallback = DEFAULT_FISH_VOICE_ID) {
  const s = typeof raw === "string" ? raw.trim() : "";
  return /^[A-Za-z0-9_-]{8,64}$/.test(s) ? s : fallback;
}

export function parseRetryAfterMs(headerVal, nowMs = Date.now(), fallbackMs = 120000) {
  if (!headerVal) return fallbackMs;
  const num = Number(String(headerVal).trim());
  if (Number.isFinite(num) && num > 0) {
    return Math.min(24 * 3600 * 1000, Math.max(10000, Math.round(num * 1000)));
  }
  const parsed = Date.parse(String(headerVal));
  if (Number.isFinite(parsed)) {
    const diff = parsed - nowMs;
    if (diff > 5000) return Math.min(24 * 3600 * 1000, Math.max(10000, diff));
  }
  return fallbackMs;
}

export function collectFishAudioConfigs(envObj = {}) {
  const normalizedEnv = {};
  if (envObj && typeof envObj === "object") {
    for (const [k, v] of Object.entries(envObj)) {
      if (typeof v !== "string") continue;
      const normKey = String(k || "").trim().replace(/[\s-]+/g, "_").toUpperCase();
      if (normKey && !(normKey in normalizedEnv)) normalizedEnv[normKey] = v;
    }
  }
  const pickEnv = (...names) => {
    for (const name of names) {
      const val = envObj?.[name] ?? normalizedEnv[name];
      if (typeof val === "string" && val.trim()) return val.trim();
    }
    return "";
  };

  const defaultVoiceId = sanitizeFishVoiceId(
    pickEnv("FISH_VOICE_ID", "FISH_VOICE"),
    DEFAULT_FISH_VOICE_ID,
  );
  const configs = [];
  const seenKeys = new Set();
  const addSlot = (rawKey, rawVoice) => {
    if (configs.length >= MAX_FISH_KEY_SLOTS) return;
    const cleanKey = typeof rawKey === "string" ? rawKey.trim() : "";
    if (!cleanKey || seenKeys.has(cleanKey)) return;
    seenKeys.add(cleanKey);
    configs.push({
      slot: configs.length + 1,
      apiKey: cleanKey,
      voiceId: sanitizeFishVoiceId(rawVoice, defaultVoiceId),
    });
  };
  const pickSlotKey = (i) =>
    pickEnv(
      `FISH_API_KEY_${i}`,
      `FISH_API_KEY${i}`,
      `FISH_API_${i}`,
      `FISH_API${i}`,
      `FISH_KEY_${i}`,
      `FISH_KEY${i}`,
      `FISH_AUDIO_KEY_${i}`,
      `FISH_AUDIO_${i}`,
      `FISH_ALI_${i}`,
      `FISH_ALI${i}`,
    );
  const pickSlotVoice = (i) =>
    pickEnv(
      `FISH_VOICE_ID_${i}`,
      `FISH_VOICE_ID${i}`,
      `FISH_VOICE_${i}`,
      `FISH_VOICE${i}`,
    );

  addSlot(pickSlotKey(1), pickSlotVoice(1));
  addSlot(pickEnv("FISH_API_KEY", "FISH_API", "FISH_KEY", "FISH_AUDIO_KEY", "FISH_AUDIO"), defaultVoiceId);
  for (let i = 2; i <= MAX_FISH_KEY_SLOTS; i += 1) {
    addSlot(pickSlotKey(i), pickSlotVoice(i));
  }
  const rawList = pickEnv("FISH_API_KEYS", "FISH_APIS", "FISH_KEYS");
  if (rawList) {
    for (const part of rawList.split(/[\r\n,;]+/)) {
      addSlot(part, defaultVoiceId);
    }
  }
  return configs;
}

export function resolveFishErrorCooldownUntil(status, retryAfterHeader = "", errText = "", nowMs = Date.now()) {
  const lowerErr = String(errText || "").toLowerCase();
  if (status === 402 || /insufficient|credit|balance|payment|wallet|deplet/i.test(lowerErr)) {
    return Math.max(nowMs + 6 * 3600 * 1000, nextUtcMidnightResetMs(nowMs));
  }
  if (status === 401 || status === 403 || /invalid.*key|unauthorized|forbidden/i.test(lowerErr)) {
    return nowMs + 30 * 60 * 1000;
  }
  if (status === 429) {
    if (/daily|day.*limit|monthly|quota.*exceed/i.test(lowerErr)) {
      return nextUtcMidnightResetMs(nowMs);
    }
    return nowMs + parseRetryAfterMs(retryAfterHeader, nowMs, 120 * 1000);
  }
  return nowMs + 60 * 1000;
}

export function collectCloudflareWorkerPool({
  envObj = {},
  clientWorkerUrls = [],
  defaultWorkerUrl = DEFAULT_CLOUDFLARE_WORKER_URL,
} = {}) {
  const pool = [];
  const seen = new Set();
  const pushSafe = (rawUrl) => {
    if (pool.length >= MAX_CLOUDFLARE_WORKERS) return;
    const safe = isSafeCloudflareWorkerUrl(rawUrl);
    if (!safe || seen.has(safe)) return;
    seen.add(safe);
    pool.push(safe);
  };
  if (Array.isArray(clientWorkerUrls)) {
    for (const u of clientWorkerUrls) pushSafe(u);
  }
  pushSafe(envObj?.ALICE_WORKER_URL_1);
  pushSafe(envObj?.ALICE_WORKER_URL);
  for (let i = 2; i <= MAX_CLOUDFLARE_WORKERS; i += 1) {
    pushSafe(envObj?.[`ALICE_WORKER_URL_${i}`]);
  }
  const listRaw = typeof envObj?.ALICE_WORKER_URLS === "string" ? envObj.ALICE_WORKER_URLS : "";
  if (listRaw) {
    for (const item of listRaw.split(/[\r\n,;]+/)) {
      pushSafe(item);
    }
  }
  pushSafe(defaultWorkerUrl);
  return pool;
}

export function collectYandexMapsApiKeys({
  configuredKeys = [],
  fallbackKey = "",
} = {}) {
  const keys = [];
  const seen = new Set();
  const pushKey = (raw) => {
    if (keys.length >= MAX_YANDEX_MAPS_KEYS) return;
    const clean = typeof raw === "string" ? raw.trim() : "";
    if (!clean || clean.length < 8 || clean.length > 160 || seen.has(clean)) return;
    seen.add(clean);
    keys.push(clean);
  };
  if (Array.isArray(configuredKeys)) {
    for (const k of configuredKeys) pushKey(k);
  } else if (typeof configuredKeys === "string") {
    for (const k of configuredKeys.split(/[\r\n,;]+/)) pushKey(k);
  }
  pushKey(fallbackKey);
  return keys;
}

export function pruneAndSelectAvailableSlots(
  slots = [],
  cooldownMap,
  keyFn = (item) => item,
  nowMs = Date.now(),
) {
  if (cooldownMap instanceof Map) {
    for (const [k, until] of cooldownMap.entries()) {
      if (!Number.isFinite(until) || nowMs >= until) cooldownMap.delete(k);
    }
    return slots.filter((item) => {
      const key = keyFn(item);
      const until = cooldownMap.get(key) || 0;
      return nowMs >= until;
    });
  }
  if (cooldownMap && typeof cooldownMap === "object") {
    for (const k of Object.keys(cooldownMap)) {
      const until = Number(cooldownMap[k]);
      if (!Number.isFinite(until) || nowMs >= until) delete cooldownMap[k];
    }
    return slots.filter((item) => {
      const key = keyFn(item);
      const until = Number(cooldownMap[key] || 0);
      return nowMs >= until;
    });
  }
  return [...slots];
}

export function buildTtsEndpointChain({
  isGhPages = false,
  isHttpOrigin = true,
  activeWorkerUrl = "",
  configuredWorkerUrl = "",
  workerUrls = [],
  defaultWorkerUrl = DEFAULT_CLOUDFLARE_WORKER_URL,
} = {}) {
  const endpoints = [];
  const candidates = [
    activeWorkerUrl,
    ...(Array.isArray(workerUrls) ? workerUrls : []),
    configuredWorkerUrl,
    defaultWorkerUrl,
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
    for (const localPath of ["/tts", "/api/tts", "/api/alice-worker"]) {
      if (!endpoints.includes(localPath)) endpoints.push(localPath);
    }
  }
  return endpoints;
}

export function isCacheableTtsProvider(rawProvider = "") {
  const s = String(rawProvider || "");
  return /fish\s*audio/i.test(s) || /gemini.*kore/i.test(s) || /cloudflare.*grok/i.test(s);
}

export function resolveTtsVoiceLabel(rawProvider = "") {
  const s = String(rawProvider || "");
  if (/fish\s*audio/i.test(s)) return "fish-s3-pro-free";
  if (/cloudflare.*grok/i.test(s)) return "ara";
  if (/gemini.*kore/i.test(s)) return "Kore";
  if (/google cloud tts/i.test(s)) return "google-cloud-tts";
  return "fallback";
}

export function shouldAcceptWorkerTtsResponse({
  ok = false,
  contentType = "",
  provider = "",
  lang = "ru",
} = {}) {
  if (!ok) return { accepted: false, reason: "http_error" };
  const cleanCt = String(contentType || "").toLowerCase().split(";")[0].trim();
  if (!/^audio\/[a-z0-9.+-]+$/i.test(cleanCt)) {
    return { accepted: false, reason: "invalid_content_type" };
  }
  const prov = String(provider || "");
  const cleanLang = String(lang || "ru").trim().toLowerCase();
  if (/chatterbox|edge\s+neural|avaml|ava\s*multilingual/i.test(prov)) {
    return { accepted: false, reason: "legacy_provider" };
  }
  if (cleanLang !== "ru" && (/neural voice \(ru\)/i.test(prov) || prov.trim().toLowerCase() === "google cloud tts")) {
    return { accepted: false, reason: "wrong_lang_ru" };
  }
  if (cleanLang.startsWith("be")) {
    if (/(?:\(uk\)|\buk\b)/i.test(prov)) {
      return { accepted: false, reason: "ukrainian_for_be" };
    }
    if (/google cloud tts/i.test(prov) && !/be-by\s*-\s*soft/i.test(prov)) {
      return { accepted: false, reason: "raw_ru_for_be" };
    }
  }
  return { accepted: true, reason: "" };
}


