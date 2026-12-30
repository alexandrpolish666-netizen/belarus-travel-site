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
const BE_LOC = ["", "пе́ршым", "другі́м", "трэ́цім", "чацвёртым", "пя́тым", "шо́стым", "сёмым", "во́сьмым", "дзявя́тым", "дзяся́тым", "адзіна́ццатым", "двана́ццатым", "трына́ццатым", "чатырна́ццатым", "пятна́ццатым", "шасна́ццатым", "сямна́ццатым", "васямна́ццатым", "дзевятна́ццатым", "два́ццатым", "два́ццаць пе́ршым"];
const PL_GEN = ["", "pierwszego", "drugiego", "trzeciego", "czwartego", "piątego", "szóstego", "siódmego", "ósmego", "dziewiątego", "dziesiątego", "jedenastego", "dwunastego", "trzynastego", "czternastego", "piętnastego", "szesnastego", "siedemnastego", "osiemnastego", "dziewiętnastego", "dwudziestego", "dwudziestego pierwszego"];
const PL_LOC = ["", "pierwszym", "drugim", "trzecim", "czwartym", "piątym", "szóstym", "siódmym", "ósmym", "dziewiątym", "dziesiątym", "jedenastym", "dwunastym", "trzynastym", "czternastym", "piętnastym", "szesnastym", "siedemnastym", "osiemnastym", "dziewiętnastym", "dwudziestym", "dwudziestym pierwszym"];
const EN_ORD = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth", "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth", "nineteenth", "twentieth", "twenty-first"];
const IT_ORD = ["", "primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo", "ottavo", "nono", "decimo", "undicesimo", "dodicesimo", "tredicesimo", "quattordicesimo", "quindicesimo", "sedicesimo", "diciassettesimo", "diciottesimo", "diciannovesimo", "ventesimo", "ventunesimo"];
const FR_ORD = ["", "premier", "deuxième", "troisième", "quatrième", "cinquième", "sixième", "septième", "huitième", "neuvième", "dixième", "onzième", "douzième", "treizième", "quatorzième", "quinzième", "seizième", "dix-septième", "dix-huitième", "dix-neuvième", "vingtième", "vingt et unième"];
const ES_ORD = ["", "primero", "segundo", "tercero", "cuarto", "quinto", "sexto", "séptimo", "octavo", "noveno", "décimo", "undécimo", "duodécimo", "decimotercero", "decimocuarto", "decimoquinto", "decimosexto", "decimoséptimo", "decimoctavo", "decimonoveno", "vigésimo", "vigésimo primero"];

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

const SMALL_CARDINALS = {
  ru: ["ноль", "оди́н", "два", "три", "четы́ре", "пять", "шесть", "семь", "во́семь", "де́вять", "де́сять", "оди́ннадцать", "двена́дцать", "трина́дцать", "четы́рнадцать", "пятна́дцать", "шестна́дцать", "семна́дцать", "восемна́дцать", "девятна́дцать", "два́дцать"],
  be: ["нуль", "адзі́н", "два", "тры", "чаты́ры", "пяць", "шэсць", "сем", "во́сем", "дзе́вяць", "дзе́сяць", "адзіна́ццаць", "двана́ццаць", "трына́ццаць", "чатырна́ццаць", "пятна́ццаць", "шасна́ццаць", "сямна́ццаць", "васямна́ццаць", "дзевятна́ццаць", "два́ццаць"],
  pl: ["zero", "jeden", "dwa", "trzy", "cztery", "pięć", "sześć", "siedem", "osiem", "dziewięć", "dziesięć", "jedenaście", "dwanaście", "trzynaście", "czternaście", "piętnaście", "szesnaście", "siedemnaście", "osiemnaście", "dziewiętnaście", "dwadzieścia"],
  en: ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"],
  de: ["null", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn", "zwanzig"],
  fr: ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf", "vingt"],
  es: ["cero", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte"],
  it: ["zero", "uno", "due", "tre", "quattro", "cinque", "sei", "sette", "otto", "nove", "dieci", "undici", "dodici", "tredici", "quattordici", "quindici", "sedici", "diciassette", "diciotto", "diciannove", "venti"],
  tr: ["sıfır", "bir", "iki", "üç", "dört", "beş", "altı", "yedi", "sekiz", "dokuz", "on", "on bir", "on iki", "on üç", "on dört", "on beş", "on altı", "on yedi", "on sekiz", "on dokuz", "yirmi"]
};

function cardWord(lang, nStr) {
  const num = Number(nStr);
  const tbl = SMALL_CARDINALS[lang];
  if (tbl && Number.isInteger(num) && num >= 0 && num < tbl.length) return tbl[num];
  return nStr;
}

function ordWord(table, n) {
  return n >= 1 && n < table.length && table[n] ? table[n] : String(n);
}

function applyCanonicalStemMap(text, rules) {
  return String(text || "").replace(/[\p{Script=Cyrillic}\u0301]+(?:-[\p{Script=Cyrillic}\u0301]+)*/gu, (token) => {
    const bare = token.replace(/\u0301/g, "");
    for (const [re, repl] of rules) {
      if (re.test(bare)) {
        return typeof repl === "function" ? bare.replace(re, repl) : bare.replace(re, repl);
      }
    }
    return token;
  });
}

export function applyBaselineLexicalAccents(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "");
  if (!text) return "";

  if (base === "ru") {
    const ruWordRules = [
      [/^([Мм]и)рск(\p{L}*)$/u, "$1\u0301рск$2"],
      [/^([Нн]е)свиж(\p{L}*)$/u, "$1\u0301свиж$2"],
      [/^([Гг]ер)вят(\p{L}*)$/u, "$1вя\u0301т$2"],
      [/^([Рр]у)жан(\p{L}*)$/u, "$1жа\u0301н$2"],
      [/^([Кк]о)лож(\p{L}*)$/u, "$1\u0301лож$2"],
      [/^([Рр]адзи)вилл(\p{L}*)$/u, "$1ви\u0301лл$2"],
      [/^([Пп]у)словск(\p{L}*)$/u, "$1сло\u0301вск$2"],
      [/^([Кк]оз)елл-([Пп]ок)левск(\p{L}*)$/u, "$1е\u0301лл-$2ле\u0301вск$3"],
      [/^([Сс]а)пег(\p{L}*)$/u, "$1пе\u0301г$2"],
      [/^([Бб]ул)гак(\p{L}*)$/u, "$1га\u0301к$2"],
      [/^([Кк]а)мен(е?ц\p{L}*)$/u, "$1\u0301мен$2"],
      [/^([Кк]о)ссов(\p{L}*)$/u, "$1\u0301ссов$2"],
      [/^([Жж]и)лич(\p{L}*)$/u, "$1\u0301лич$2"],
      [/^([Нн]ово)груд(\p{L}*)$/u, "$1гру\u0301д$2"],
      [/^([Пп]о)лоцк(\p{L}*)$/u, "$1\u0301лоцк$2"],
      [/^([Гг]о)мел(\p{L}*)$/u, "$1\u0301мел$2"],
      [/^([Гг]ро)дн(\p{L}*)$/u, "$1\u0301дн$2"],
      [/^([Вв]и)тебск(\p{L}*)$/u, "$1\u0301тебск$2"],
      [/^([Мм]о)гил[её]в(\p{L}*)$/u, "$1гилёв$2"],
      [/^([Ее]вфро)син(\p{L}*)$/u, "$1си\u0301н$2"],
      [/^([Сс]па)со-([Ее]вфро)син(\p{L}*)$/u, "$1\u0301со-$2си\u0301н$3"],
      [/^([Тт]ро)ицк(\p{L}*)$/u, "$1\u0301ицк$2"],
      [/^([Пп]ред)месть(\p{L}*)$/u, "$1ме\u0301сть$2"],
      [/^([Бб]ело)вежск(\p{L}*)$/u, "$1ве\u0301жск$2"],
      [/^([Зз]а)славл(\p{L}*)$/u, "$1сла\u0301вл$2"],
      [/^([Кк]ре)вск(\p{L}*)$/u, "$1\u0301вск$2"],
      [/^([Гг]оль)шан(\p{L}*)$/u, "$1ша\u0301н$2"],
      [/^([Бб]ра)слав(\p{L}*)$/u, "$1\u0301слав$2"],
      [/^([Тт]у)ров(\p{L}*)$/u, "$1\u0301ров$2"],
      [/^([Сс]ви)слоч(\p{L}*)$/u, "$1\u0301слоч$2"],
      [/^([Пп]ри)пят(\p{L}*)$/u, "$1\u0301пят$2"],
      [/^([Мм]у)хавец(\p{L}*)$/u, "$1\u0301хавец$2"],
      [/^([Гг]еди)мин(\p{L}*)$/u, "$1ми\u0301н$2"],
      [/^([Бб]а)тори(\p{L}*)$/u, "$1то\u0301ри$2"],
      [/^([Кк]о)стюшк(\p{L}*)$/u, "$1стю\u0301шк$2"],
      [/^([Гг]ла)убиц(\p{L}*)$/u, "$1у\u0301биц$2"],
      [/^([Шш]ре)тер(\p{L}*)$/u, "$1\u0301тер$2"],
      [/^([Дд]он)жон(\p{L}*)$/u, "$1жо\u0301н$2"],
      [/^([Бб]ести)ари(\p{L}*)$/u, "$1а\u0301ри$2"],
      [/^([Нн]еого)тик(\p{L}*)$/u, "$1\u0301тик$2"],
      [/^([Бб]а)рокк(\p{L}*)$/u, "$1ро\u0301кк$2"],
      [/^([Кк]ласси)цизм(\p{L}*)$/u, "$1ци\u0301зм$2"],
      [/^([Рр]енес)санс(\p{L}*)$/u, "$1са\u0301нс$2"],
      [/^([Пп]о)ртик(\p{L}*)$/u, "$1\u0301ртик$2"],
      [/^([Ээ])ркер(\p{L}*)$/u, "$1\u0301ркер$2"],
      [/^([Зз]во)нниц(\p{L}*)$/u, "$1\u0301нниц$2"],
      [/^([Кк]оло)кольн(\p{L}*)$/u, "$1ко\u0301льн$2"],
      [/^([Уу])сыпальниц(\p{L}*)$/u, "$1сы\u0301пальниц$2"],
      [/^([Мм]а)йолик(\p{L}*)$/u, "$1йо\u0301лик$2"],
      [/^([Бб]ельве)дер(\p{L}*)$/u, "$1де\u0301р$2"],
      [/^([Рр]о)тонд(\p{L}*)$/u, "$1то\u0301нд$2"],
      [/^([Аа]н)самбл(\p{L}*)$/u, "$1са\u0301мбл$2"],
      [/^([Мм]у)зе([йяюеё]\p{L}*)$/u, "$1зе\u0301$2"],
      [/^([Пп]утево)дител(\p{L}*)$/u, "$1ди\u0301тел$2"],
      [/^([Ээ]к)скурси(\p{L}*)$/u, "$1ску\u0301рси$2"],
      [/^([Дд]остоприме)чательност(\p{L}*)$/u, "$1ча\u0301тельност$2"],
      [/^([Кк]ра)сиве(е|йш\p{L}*)$/u, "$1си\u0301ве$2"],
      [/^([Зз]вон)(я)(т)$/u, "$1$2\u0301$3"],
      [/^([Зз]вон)(и)(шь|т|м|те)$/u, "$1$2\u0301$3"],
      [/^([Зз]а)мок$/u, "$1\u0301мок"],
      [/^([Зз]а)мк(а|у|ом|е|и|ов|ам|ами|ах)$/u, "$1\u0301мк$2"],
      [/^([Кк]о)стел(\p{L}*)$/u, "$1стёл$2"],
      [/^([Кк]о)стельн(\p{L}*)$/u, "$1стёльн$2"],
      [/^([Ее])ще$/u, "$1щё"],
      [/^(тре|четыре)х(-\p{L}+|\p{L}+)$/iu, (_, pre, rest) => `${pre.replace(/е$/i, (e) => (e === "Е" ? "Ё" : "ё"))}х${rest}`],
      [/^(Не)ман(а|у|ом|е)?$/u, (_, _n, suf) => `Нёман${suf || ""}`],
      [/^([Вв]озве)ден$/u, "$1дён"],
      [/^([Вв]клю)чен$/u, "$1чён"],
      [/^([Пп]освя)щен$/u, "$1щён"],
      [/^([Оо]кру)жен$/u, "$1жён"],
      [/^(О)лег(а|у|ом|е)?$/u, "$1ле\u0301г$2"],
      [/^(Ви)кторович(\p{L}*)$/u, "$1\u0301кторович$2"],
      [/^(Но)вицк(\p{L}*)$/u, "$1ви\u0301цк$2"],
      [/^([Аа])лис(а|ы|е|у|ой|ою)?$/u, "$1ли\u0301с$2"],
      [/^([Пп])ривет(\p{L}*)$/u, "$1риве\u0301т$2"],
      [/^([Зз])дравствуй(\p{L}*)$/u, "$1дра\u0301вствуй$2"],
      [/^([Гг])имнази(\p{L}*)$/u, "$1имна\u0301зи$2"],
      [/^([Уу])чениц(\p{L}*)$/u, "$1чени\u0301ц$2"],
      [/^([Шш])кольниц(\p{L}*)$/u, "$1ко\u0301льниц$2"],
      [/^([Бб])еларус(\p{L}*)$/u, "$1елару\u0301с$2"],
      [/^([Бб])елорус(\p{L}*)$/u, "$1елору\u0301с$2"],
      [/^([Мм])инск(а|у|ом|е|ий|ого|ому|им|ой|ое|ую|ие|их|ими)$/u, "$1и\u0301нск$2"],
      [/^([Пп])утешестви(\p{L}*)$/u, "$1утеше\u0301стви$2"],
      [/^([Сс])пасиб(\p{L}*)$/u, "$1паси\u0301б$2"],
      [/^([Пп])ожалуйст(\p{L}*)$/u, "$1ожа\u0301луйст$2"],
      [/^([Ии])нтересн(\p{L}*)$/u, "$1нтере\u0301сн$2"],
      [/^([Сс])оставил(а|и|о)?$/u, "$1оста\u0301вил$2"],
      [/^([Пп])окажу$/u, "$1окажу\u0301"],
      [/^([Рр])асскажу$/u, "$1асскажу\u0301"],
      [/^([Рр])ад(а|ы)$/u, "$1а\u0301д$2"],
      [/^([Гг])отов(а|ы|о)?$/u, "$1ото\u0301в$2"],
      [/^([Пп])омоч(\p{L}*)$/u, "$1омо\u0301ч$2"],
      [/^([Дд])обр(ый|ая|ое|ые|ого|ому|ым|ом|а|о)$/u, "$1о\u0301бр$2"],
      [/^([Пп])ожаловать$/u, "$1ожа\u0301ловать"],
      [/^([Нн])омер(а|у|ом|е)?$/u, "$1о\u0301мер$2"],
      [/^([Гг])ород(а|у|ом|е)?$/u, "$1о\u0301род$2"],
      [/^([Ии])мен(и|ем|а|ам|ами|ах)$/u, "$1\u0301мен$2"],
      [/^([Бб])уд(у|ет|ем|ете|ут)$/u, "$1у\u0301д$2"],
      [/^([Юю])н(ый|ая|ое|ые|ого|ому|ым|ой|ую)$/u, "$1\u0301н$2"],
      [/^([Ии])зуча(ю|ем|ет|ете|ют)$/u, "$1зуча\u0301$2"],
      [/^([Кк])илометр(\p{L}*)$/u, "$1иломе\u0301тр$2"],
      [/^([Мм])етр(а|ов|у|ом|е|ы)?$/u, "$1е\u0301тр$2"],
      [/^([Мм])инут(\p{L}*)$/u, "$1ину\u0301т$2"],
      [/^([Сс])толети(\p{L}*)$/u, "$1толе\u0301ти$2"],
      [/^([Сс])егодня$/u, "$1его\u0301дня"],
      [/^([Зз])автра$/u, "$1а\u0301втра"],
      [/^([Сс])ейчас$/u, "$1ейча\u0301с"],
      [/^([Рр])ядом$/u, "$1я\u0301дом"],
      [/^([Пп])римерно$/u, "$1риме\u0301рно"],
      [/^([Дд])алее$/u, "$1а\u0301лее"],
      [/^([Вв])ысот(а|ы|е|у)$/u, "$1ысот$2\u0301"],
      [/^([Вв])ысотой$/u, "$1ысото\u0301й"],
      [/^([Кк])ажд(\p{L}*)$/u, "$1а\u0301жд$2"],
    ];
    text = applyCanonicalStemMap(text, ruWordRules)
      .replace(/(?<!\p{L})Красн(\p{L}*)\s+Берег(\p{L}*)/gu, "Кра́сн$1 Бе́рег$2")
      .replace(/(?<!\p{L})Бел(\p{L}*)\s+веж(\p{L}*)/gu, "Бе́л$1 ве́ж$2")
      .replace(/(?<!\p{L})Беловежск(\p{L}*)\s+пущ(\p{L}*)/giu, (_, a, b) => `Белове́жск${a} пу́щ${b}`);
  } else if (base === "be") {
    const beWordRules = [
      [/^([Нн])([ея])св([іеi])ж(\p{L}*)$/u, "$1$2сві\u0301ж$4"],
      [/^([Нн])([ея])сьв([іеi])ж(\p{L}*)$/u, "$1$2сьві\u0301ж$4"],
      [/^([Гг]ер)вят(\p{L}*)$/u, "$1вя\u0301т$2"],
      [/^([Рр]у)жан(\p{L}*)$/u, "$1жа\u0301н$2"],
      [/^([Кк]о)лаж(\p{L}*)$/u, "$1\u0301лаж$2"],
      [/^([Кк]о)лож(\p{L}*)$/u, "$1\u0301лож$2"],
      [/^([Кк]а)лож(\p{L}*)$/u, "$1ло\u0301ж$2"],
      [/^([Рр]адз)івіл(\p{L}*)$/u, "$1іві\u0301л$2"],
      [/^([Рр]адзи)вилл(\p{L}*)$/u, "$1ві\u0301л$2"],
      [/^([Пп]у)сло[ўу]ск(\p{L}*)$/u, "$1сло\u0301ўск$2"],
      [/^([Кк]аз)ел-([Пп]ак)леўск(\p{L}*)$/u, "$1е\u0301л-$2ле\u0301ўск$3"],
      [/^([Сс]а)пег(\p{L}*)$/u, "$1пе\u0301г$2"],
      [/^([Бб]ул)гак(\p{L}*)$/u, "$1га\u0301к$2"],
      [/^([Кк]амя)нец(к?\p{L}*)$/u, "$1не\u0301ц$2"],
      [/^([Кк]о)са(в|ў)(\p{L}*)$/u, "$1\u0301са$2$3"],
      [/^([Жж]ы)ліч(\p{L}*)$/u, "$1\u0301ліч$2"],
      [/^([Нн]ава)груд(\p{L}*)$/u, "$1гру\u0301д$2"],
      [/^([Пп]о)лацк(\p{L}*)$/u, "$1\u0301лацк$2"],
      [/^([Вв]і)цебск(\p{L}*)$/u, "$1\u0301цебск$2"],
      [/^([Мм]а)гіл[её]ў(\p{L}*)$/u, "$1гілёў$2"],
      [/^([Гг]ро)дн(\p{L}*)$/u, "$1\u0301дн$2"],
      [/^([Ее]ўфра)сін(\p{L}*)$/u, "$1сі\u0301н$2"],
      [/^([Сс]па)са-([Ее]ўфра)сін(\p{L}*)$/u, "$1\u0301са-$2сі\u0301н$3"],
      [/^([Бб]ела)вежск(\p{L}*)$/u, "$1ве\u0301жск$2"],
      [/^([Тт]ра)ецк(\p{L}*)$/u, "$1е\u0301цк$2"],
      [/^([Пп]рад)месц(\p{L}*)$/u, "$1ме\u0301сц$2"],
      [/^([Чч]ыр)вон(\p{L}*)$/u, "$1во\u0301н$2"],
      [/^([Кк]рэ)ўск(\p{L}*)$/u, "$1\u0301ўск$2"],
      [/^([Гг]аль)шан(\p{L}*)$/u, "$1ша\u0301н$2"],
      [/^([Бб]ра)слаў(\p{L}*)$/u, "$1\u0301слаў$2"],
      [/^([Тт]у)раў(\p{L}*)$/u, "$1\u0301раў$2"],
      [/^([Зз]ас)лаў(\p{L}*)$/u, "$1ла\u0301ў$2"],
      [/^([Бб]яр)эзін(\p{L}*)$/u, "$1э\u0301зін$2"],
      [/^([Мм]і)рск(\p{L}*)$/u, "$1\u0301рск$2"],
      [/^([Пп]ры)пяц(\p{L}*)$/u, "$1\u0301пяц$2"],
      [/^([Нн])[её]ман(\p{L}*)$/u, "$1ёман$2"],
      [/^([Кк]а)сц[её]л(\p{L}*)$/u, "$1сцёл$2"],
      [/^([Зз]а)мак$/u, "$1\u0301мак"],
      [/^([Зз]а)мк(а|у|ам|амi|амі|ах|і|i|аў)$/u, "$1\u0301мк$2"],
      [/^([Аа])лег(а|у|ам|е)?$/u, "$1ле\u0301г$2"],
      [/^([Вв]і)ктаравіч(\p{L}*)$/u, "$1\u0301ктаравіч$2"],
      [/^([Нн]а)віцк(\p{L}*)$/u, "$1ві\u0301цк$2"],
      [/^([Пп])рывіта(нн\p{L}*|ньн\p{L}*)$/u, "$1рывіта\u0301$2"],
      [/^([Вв])іта(ю|ем|еце|е|лі)$/u, "$1іта\u0301$2"],
      [/^([Дд])обр(ы|ая|ае|ыя|ага|аму|ым|ай|ую|а)$/u, "$1о\u0301бр$2"],
      [/^([Аа])ліс(а|ы|е|у|ай|аю)?$/u, "$1лі\u0301с$2"],
      [/^([Гг])імназі(\p{L}*)$/u, "$1імна\u0301зі$2"],
      [/^([Вв])учаніц(\p{L}*)$/u, "$1учані\u0301ц$2"],
      [/^([Шш])кольніц(\p{L}*)$/u, "$1ко\u0301льніц$2"],
      [/^([Бб])еларус(\p{L}*)$/u, "$1елару\u0301с$2"],
      [/^([Мм])інск(а|у|ам|і|ага|аму|ім|ая|ай|ую|ае|ія|іх)$/u, "$1і\u0301нск$2"],
      [/^([Пп])адарожж(\p{L}*)$/u, "$1адаро\u0301жж$2"],
      [/^([Сс])лавутасц(\p{L}*)$/u, "$1лаву\u0301тасц$2"],
      [/^([Ээ])кскурсі(\p{L}*)$/u, "$1кску\u0301рсі$2"],
      [/^([Аа])павяданн(\p{L}*)$/u, "$1павяда\u0301нн$2"],
      [/^([Аа])рхітэктур(\p{L}*)$/u, "$1рхітэкту\u0301р$2"],
      [/^([Пп])рыгажосц(\p{L}*)$/u, "$1рыгажо\u0301сц$2"],
      [/^([Сс])таражытн(\p{L}*)$/u, "$1таражы\u0301тн$2"],
      [/^([Гг])асцінн(\p{L}*)$/u, "$1асці\u0301нн$2"],
      [/^([Дд])зякуй(\p{L}*)$/u, "$1зя\u0301куй$2"],
      [/^([Кк])алі$/u, "$1алі\u0301"],
      [/^([Лл])аск(а|і|у|авы\p{L}*)$/u, "$1а\u0301ск$2"],
      [/^([Вв])ядома$/u, "$1ядо\u0301ма"],
      [/^([Нн])апрыклад$/u, "$1апры\u0301клад"],
      [/^([Вв])ыдатн(\p{L}*)$/u, "$1ыда\u0301тн$2"],
      [/^([Цц])удоўн(\p{L}*)$/u, "$1удо\u0301ўн$2"],
      [/^([Цц])ікав(\p{L}*)$/u, "$1іка\u0301в$2"],
      [/^([Вв])ялік(\p{L}*)$/u, "$1ялі\u0301к$2"],
      [/^([Сс])апраўдн(\p{L}*)$/u, "$1апра\u0301ўдн$2"],
      [/^([Гг])історы(\p{L}*)$/u, "$1істо\u0301ры$2"],
      [/^([Пп])алац(\p{L}*)$/u, "$1ала\u0301ц$2"],
      [/^([Кк])апліц(\p{L}*)$/u, "$1аплі\u0301ц$2"],
      [/^([Мм])анастыр(\p{L}*)$/u, "$1анасты\u0301р$2"],
      [/^([Вв])еж(а|ы|у|ай|аю|аў|ам|амі|ах)$/u, "$1е\u0301ж$2"],
      [/^([Мм])узе([йяюеі]\p{L}*)$/u, "$1узе\u0301$2"],
      [/^([Мм])аршрут(\p{L}*)$/u, "$1аршру\u0301т$2"],
      [/^([Мм])ясцов(\p{L}*)$/u, "$1ясцо\u0301в$2"],
      [/^([Вв])обласц(\p{L}*)$/u, "$1о\u0301бласц$2"],
      [/^([Пп])раверыл(а|і|о)?$/u, "$1раве\u0301рыл$2"],
      [/^([Зз])найшл(а|і|о)$/u, "$1найшл$2\u0301"],
      [/^([Пп])адрыхтавал(а|і|о)?$/u, "$1адрыхтава\u0301л$2"],
      [/^([Дд])апамагчы$/u, "$1апамагчы\u0301"],
      [/^([Рр])аскажу$/u, "$1аскажу\u0301"],
      [/^([Пп])акажу$/u, "$1акажу\u0301"],
      [/^([Бб])уд(у|зе|зем|зеце|уць)$/u, "$1у\u0301д$2"],
      [/^([Рр])ад(а|ы)$/u, "$1а\u0301д$2"],
      [/^([Гг])атов(а|ая|ы|ае|ыя)$/u, "$1ато\u0301в$2"],
      [/^([Нн])умар(\p{L}*)$/u, "$1у\u0301мар$2"],
      [/^([Гг])орад(а|у|ам|зе)?$/u, "$1о\u0301рад$2"],
      [/^([Гг])омел(я|ю|ем|і)?$/u, "$1о\u0301мел$2"],
      [/^([Іі])мя$/u, "$1мя\u0301"],
      [/^([Цц])аркв(а|ы|у|ай|аю|е)$/u, "$1а\u0301ркв$2"],
      [/^([Юю])н(ы|ая|ае|ыя|ага|аму|ым|ай|ую)$/u, "$1\u0301н$2"],
      [/^([Вв])ывуча(ю|ем|е|еце|юць)$/u, "$1ывуча\u0301$2"],
      [/^([Сс])тагоддз(\p{L}*)$/u, "$1таго\u0301ддз$2"],
      [/^([Кк])іламетр(\p{L}*)$/u, "$1іламе\u0301тр$2"],
      [/^([Мм])етр(а|ы|аў|ам|амі|ах)?$/u, "$1е\u0301тр$2"],
      [/^([Хх])вілін(\p{L}*)$/u, "$1вілі\u0301н$2"],
      [/^([Аа])дзінаццат(\p{L}*)$/u, "$1дзіна\u0301ццат$2"],
      [/^([Дд])ванаццат(\p{L}*)$/u, "$1вана\u0301ццат$2"],
      [/^([Тт])рынаццат(\p{L}*)$/u, "$1рына\u0301ццат$2"],
      [/^([Чч])атырнаццат(\p{L}*)$/u, "$1атырна\u0301ццат$2"],
      [/^([Пп])ятнаццат(\p{L}*)$/u, "$1ятна\u0301ццат$2"],
      [/^([Шш])аснаццат(\p{L}*)$/u, "$1асна\u0301ццат$2"],
      [/^([Сс])ямнаццат(\p{L}*)$/u, "$1ямна\u0301ццат$2"],
      [/^([Вв])асямнаццат(\p{L}*)$/u, "$1асямна\u0301ццат$2"],
      [/^([Дд])зевятнаццат(\p{L}*)$/u, "$1зевятна\u0301ццат$2"],
      [/^([Дд])ваццат(\p{L}*)$/u, "$1ва\u0301ццат$2"],
      [/^([Вв])ышын(я|і|ю)$/u, "$1ышын$2\u0301"],
      [/^([Вв])ышын(ёй|ёю)$/u, "$1ышын$2"],
      [/^([Дд])аўжын(я|і|ю)$/u, "$1аўжын$2\u0301"],
      [/^([Дд])аўжын(ёй|ёю)$/u, "$1аўжын$2"],
      [/^([Пп])абудавал(і|а|ася)?$/u, "$1абудава\u0301л$2"],
      [/^([Зз])ахавал(і|а|іся|ася)?$/u, "$1ахава\u0301л$2"],
      [/^([Зз])находз(іцца|яцца|іўся|ілася)$/u, "$1нахо\u0301дз$2"],
      [/^([Сс])устрака(юся|емся|ецца|юцца)$/u, "$1устрака\u0301$2"],
      [/^([Нн])асельніцтв(\p{L}*)$/u, "$1асе\u0301льніцтв$2"],
      [/^([Пп])амер(\p{L}*)$/u, "$1аме\u0301р$2"],
      [/^([Пп])рыкладна$/u, "$1рыкла\u0301дна"],
      [/^([Пп])обач$/u, "$1о\u0301бач"],
      [/^([Дд])алей$/u, "$1але\u0301й"],
      [/^([Зз])аўтра$/u, "$1а\u0301ўтра"],
      [/^([Зз])араз$/u, "$1а\u0301раз"],
      [/^([Цц])япер$/u, "$1япе\u0301р"],
      [/^([Кк])ожн(\p{L}*)$/u, "$1о\u0301жн$2"],
      [/^([Уу])бач(у|ым|ыце|ыць)$/u, "$1ба\u0301ч$2"],
      [/^([Сс])кажу$/u, "$1кажу\u0301"],
      [/^([Дд])абранач$/u, "$1абра\u0301нач"],
      [/^([Рр])аніц(ы|у|а)$/u, "$1а\u0301ніц$2"],
      [/^([Вв])ечар(а|ам)?$/u, "$1е\u0301чар$2"],
      [/^([Сс])[её]ння$/u, "$1ёння"],
    ];
    text = applyCanonicalStemMap(text, beWordRules)
      .replace(/(?<!\p{L})([Чч])ырво\u0301?н(\p{L}*)\s+([Бб])ераг(\p{L}*)/gu, "$1ырво́н$2 $3е́раг$4")
      .replace(/(?<!\p{L})([Бб])е\u0301?л(\p{L}*)\s+([Вв])е\u0301?ж(\p{L}*)/gu, "$1е́л$2 $3е́ж$4")
      .replace(/(?<!\p{L})([Бб])елаве\u0301?жск(\p{L}*)\s+([Пп])ушч(\p{L}*)/gu, "$1елаве́жск$2 $3у́шч$4");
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

export function normalizeTtsInput(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "")
    .normalize("NFC")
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
      .replace(/№\s*(\d{1,2})(?!\d)/g, (_, n) => `но́мер ${cardWord("ru", n)}`)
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
      .replace(/№\s*(\d{1,2})(?!\d)/g, (_, n) => `ну́мар ${cardWord("be", n)}`)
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
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `у ${ordWord(BE_LOC, n1)} — ${ordWord(BE_LOC, n2)} стаго́ддзях` : _;
      })
      .replace(/(?<!\p{L})[уў]\s+([IVXL]{1,6})\s*(?:ст\.|в\.|стагоддзя|стагоддзі|стагоддзе)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `у ${ordWord(BE_LOC, n1)} стаго́ддзі` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:стст\.|ст\.|вв\.|в\.|стагоддзяў|стагоддзя|стагоддзі)(?!\p{L})/giu, (_, r1, r2) => {
        const n1 = romanToIntTts(r1); const n2 = romanToIntTts(r2);
        return n1 && n2 ? `${ordWord(BE_GEN, n1)} — ${ordWord(BE_GEN, n2)} стаго́ддзяў` : _;
      })
      .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:ст\.|в\.|стагоддзя|стагоддзі|стагоддзе)(?!\p{L})/giu, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? `${ordWord(BE_GEN, n1)} стаго́ддзя` : _;
      })
      .replace(/(?<!\p{L})(II|III|IV|VI|VII|VIII|IX|XI|XII|XIII|XIV|XV|XVI|XVII|XVIII|XIX|XX|XXI|V|X)(?!\p{L})/g, (_, r1) => {
        const n1 = romanToIntTts(r1);
        return n1 ? ordWord(BE_GEN, n1) : _;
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
  } else if (base === "pl") {
    text = text
      .replace(/~/g, " około ")
      .replace(/(?:№|(?<!\p{L})nr\.?)\s*(\d{1,2})(?!\d)/giu, (_, n) => `numer ${cardWord("pl", n)}`)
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
      .replace(/(?<!\p{L})pkt\.?\s*(\d{1,2})(?!\d)/giu, (_, n) => `punkt ${cardWord("pl", n)}`)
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
      .replace(/(?:№|\bNo\.)\s*(\d{1,2})(?!\d)/gi, (_, n) => `number ${cardWord("en", n)}`)
      .replace(/(?:№|\bNo\.)\s*/gi, "number ")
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
      .replace(/(?:№|\bNr\.?)\s*(\d{1,2})(?!\d)/gi, (_, n) => `Nummer ${cardWord("de", n)}`)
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
      .replace(/(?:n°|№)\s*(\d{1,2})(?!\d)/gi, (_, n) => `numéro ${cardWord("fr", n)}`)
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
      .replace(/(?:n\.?º|№)\s*(\d{1,2})(?!\d)/gi, (_, n) => `número ${cardWord("es", n)}`)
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
      .replace(/(?:№|\bn\.)\s*(\d{1,2})(?!\d)/gi, (_, n) => `numero ${cardWord("it", n)}`)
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
  } else if (base === "tr") {
    text = text
      .replace(/~/g, " yaklaşık ")
      .replace(/(?:№|(?<!\p{L})No\.?)\s*(\d{1,2})(?!\d)/giu, (_, n) => `${cardWord("tr", n)} numaralı`)
      .replace(/(?<!\p{L})(\d{1,2})\s+numaralı(?!\p{L})/giu, (_, n) => `${cardWord("tr", n)} numaralı`)
      .replace(/(\d+)\s*km\b/gi, "$1 kilometre")
      .replace(/(\d+)\s*m\b/gi, "$1 metre")
      .replace(/(\d+)\s*dk\.?\b/gi, "$1 dakika");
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
    .replace(/([чжш])ы/g, "$1и")
    .replace(/([ЧЖШ])Ы/g, "$1И")
    .replace(/нн([еюя])/g, "ньн$1")
    .replace(/Нн([еюя])/g, "Ньн$1")
    .replace(/НН([ЕЮЯ])/g, "НЬН$1")
    .replace(/\u0301{2,}/g, "\u0301");
}

// Phonetic hint ONLY for Fish Audio Russian-base voice speaking Polish so "Alicja" is not read as "Алектия"
export function phonetizePolishForFishAudio(raw) {
  return String(raw || "")
    .replace(/(?<!\p{L})Alicja(?!\p{L})/gu, "Alitsya")
    .replace(/(?<!\p{L})alicja(?!\p{L})/gu, "alitsya")
    .replace(/(?<!\p{L})Alicji(?!\p{L})/gu, "Alitsyi")
    .replace(/(?<!\p{L})Alicję(?!\p{L})/gu, "Alitsye")
    .replace(/(?<!\p{L})Alicją(?!\p{L})/gu, "Alitsyom");
}

const CYRILLIC_STRESS_LANGS = new Set(["ru", "bg", "sr", "mk", "kk", "ky", "tg", "mn"]);

export const ORTHOEPY_SKILL_VERSION = "2026-12-29-v2";

export function sanitizeHydrogenStressMarks(rawText, lang = "ru") {
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  let text = String(rawText || "");
  if (!text) return "";

  // Collapse duplicate combining acute marks first
  text = text.replace(/\u0301{2,}/g, "\u0301");

  // Strip combining acute marks attached to anything other than a syllabic Cyrillic vowel
  // (prevents accents on consonants, non-syllabic ў/й, hard/soft signs, ё, punctuation, or Latin)
  text = text.replace(/(.)\u0301/gu, (m, prev) => {
    if (/[аеиіоуыэюяАЕИІОУЫЭЮЯ]/u.test(prev)) return m;
    return prev;
  });
  text = text.replace(/^\u0301+/gu, "");

  // Strip stress marks from single-vowel Cyrillic monosyllables (prepositions/particles)
  if (base === "ru" || base === "be" || CYRILLIC_STRESS_LANGS.has(base)) {
    text = text.replace(/[\p{Script=Cyrillic}\u0301]+/gu, (word) => {
      if (!word.includes("\u0301")) return word;
      const bare = word.replace(/\u0301/g, "");
      const vowelCount = (bare.match(/[аеёиіоуыэюяєї]/giu) || []).length;
      if (vowelCount <= 1) return bare;
      return word;
    });
  }

  return text;
}

export function buildHydrogenStressPrompt(lang = "ru", langName = "") {
  const cleanLang = String(lang || "ru").trim().toLowerCase() || "ru";
  const base = cleanLang.split("-")[0] || "ru";
  const displayLang = String(langName || "").trim() || cleanLang;

  if (base === "be") {
    return [
      "SKILL: orthoepy-stress (Мінская літаратурная норма беларускай мовы, TTS-падрыхтоўка).",
      "Ты прафесійны дыктар-арфаэпіст. Расстаў дакладныя націскі і падрыхтуй тэкст да агучкі:",
      "",
      "ПРАВІЛЫ НАЦІСКАЎ (U+0301):",
      "1. Стаў камбінаваны знак U+0301 адразу ПАСЛЯ націскной галоснай (а, е, і, о, у, ы, э, ю, я) у КОЖНЫМ шматскладовым слове (2+ галосныя).",
      "2. НІКОЛІ не стаў U+0301 пасля зычных, пасля «ў», «й», «ь» ці літары «ё» (літара «ё» заўсёды пад націскам, а «ў» — нескладовы зычны!). Не стаў націск на аднаскладовых словах (у, на, з, да, і, а, не, што).",
      "3. Узнаўляй абавязковую літару «ё» там, дзе яна патрэбна па правілах (вёска, сёння, Магілёў, Нёман, сваё, жыццё, азёры, звёзды), але НЕ стаў «ё» пасля цвёрдых шыпячых і «р» (чорны, жоўты, трэцяга).",
      "4. Выкарыстоўвай сапраўдную беларускую фанетыку (аканне/яканне, дзеканне/цеканне, цвёрдыя ч/р, фрыкатыўнае г): НЕ замяняй на рускія словы і НЕ ўстаўляй украінскіх «и», «ї», «є», «ґ».",
      "",
      "СЛОЎНІК БЕЛАРУСКАЙ СПАДЧЫНЫ І ГІСТАРЫЧНЫХ НАЗВАЎ:",
      "- Вітанне і самапрадстаўленне (СТРОГА!): прывіта́нне (націск ТОЛЬКІ на -та́-, кароткае ненаціскное -ві-, НІКОЛІ не цягнуць «і»!), Алі́са, гімна́зія, вучані́ца, ну́мар два, го́рада, імя́, Белару́сь, бу́ду ра́да дапамагчы́, дзя́куй, калі́ ла́ска, дабра́нач.",
      "- Месцы: Нясві́ж, Мі́рскі за́мак, Гервя́ты, Ружа́ны, Кало́жа (Кало́жская ца́рква), Гро́дна, Го́мель, По́лацк, Ві́цебск, Магілёў, Навагру́дак, Камяне́ц, Ко́сава, Жы́лічы, Чырво́ны Бе́раг, Трае́цкае прадме́сце, Спа́са-Еўфрасі́ннеўскі манасты́р, Сафі́йскі сабо́р, Белаве́жская пу́шча, Засла́ўе, Крэ́ўскі за́мак, Гальша́ны, Бра́слаў, Ту́раў, Бярэ́зіна, Пры́пяць, Сві́слач.",
      "- Постаці і роды: Радзіві́лы, Пусло́ўскія, Сапе́гі, Булга́кі, Казе́л-Пакле́ўскія, Гедзімі́н, Тадэ́вуш Касцю́шка, Але́г Ві́ктаравіч Наві́цкі («О. В.» / «А. В.» -> поўнае імя і прозвішча ў патрэбным склоне).",
      "- Амографы: за́мак (крэпасць) ≠ замо́к (дзвярны); стаі́ць (знаходзіцца) ≠ кашту́е; го́рада ≠ гарады́; стаго́ддзя ≠ стаго́ддзі; сце́ны ≠ сцяны́; во́зера ≠ азёры; рака́ ≠ рэ́кі; му́ка ≠ мука́.",
      "- Лікі, стагоддзі і скарачэнні («XIV–XVI стст.», «61 м», «г.», «в.») разгортвай у поўныя беларускія словы ў правільным склоне (напрыклад: «у чатырна́ццатым — шасна́ццатым стаго́ддзях», «61 ме́тр»).",
      "",
      "ПРЫКЛАДЫ:",
      "Уваход: Прывітанне! Я Аліса, вучаніца гімназіі № 2 г. Мінска імя А. В. Навіцкага.",
      "Выхад: Прывіта́нне! Я Алі́са, вучані́ца гімна́зіі ну́мар два го́рада Мі́нска імя́ Але́га Ві́ктаравіча Наві́цкага.",
      "Уваход: В XII ст. на высокім беразе Нёмана пабудавалі Каложскую царкву.",
      "Выхад: У двана́ццатым стаго́ддзі на высо́кім бе́разе Нёмана пабудава́лі Кало́жскую ца́ркву.",
      "Уваход: Замак у Нясвіжы належыў роду Радзівілаў.",
      "Выхад: За́мак у Нясві́жы нале́жаў ро́ду Радзіві́лаў.",
      "",
      "Вярні ТОЛЬКІ гатовы для чытання тэкст без двукоссяў, пазнак і тлумачэнняў."
    ].join("\n");
  }

  if (base === "ru") {
    return [
      "SKILL: orthoepy-stress (Русская литературная орфоэпия и ударения, подготовка текста для TTS).",
      "Ты эксперт-орфоэпист и редактор дикторской речи. Расставь точные ударения и подготовь текст к озвучке:",
      "",
      "СТРОГИЕ ПРАВИЛА ПОСТАНОВКИ УДАРЕНИЯ (U+0301):",
      "1. Ставь комбинированный знак ударения U+0301 строго ПОСЛЕ ударной гласной (а, е, и, о, у, ы, э, ю, я) в КАЖДОМ многосложном слове (2 и более гласных).",
      "2. НИКОГДА не ставь U+0301 после согласной, после «й», «ь», «ъ» или на букве «ё» («ё» всегда ударная сама по себе). НЕ ставь ударение на односложных предлогах, союзах и частицах (в, с, к, по, на, за, и, а, но, же, ли, бы).",
      "3. Обязательно восстанавливай букву «ё» вместо «е» в словах, где она произносится (костёл, ещё, Нёман, Могилёв, трёхъярусный, возведён, включён, посвящён, окружён, пришёл, ушёл, провёл, зелёный, берёза, озёра, звёзды, учёный).",
      "",
      "КОНТЕКСТНЫЕ ОМОГРАФЫ (выбирай по смыслу!):",
      "- за́мок / за́мка / за́мки (крепость, дворец) vs замо́к / замка́ (дверной механизм);",
      "- стои́т / стоя́т (находится, возвышается: «за́мок стои́т на холме́») vs сто́ит / сто́ят (цена, целесообразность: «сюда́ сто́ит прие́хать»);",
      "- ве́ка (род.п.: «четы́рнадцатого ве́ка») vs века́ (мн.ч.: «через века́»);",
      "- го́рода (центр го́рода) vs города́ (древние города́);",
      "- до́ма (у до́ма) vs дома́ (старинные дома́);",
      "- сте́ны (сте́ны ба́шни) vs стены́ (у стены́);",
      "- на бе́реге (на высо́ком бе́реге) vs на берегу́ (на берегу́ реки́);",
      "- а́тлас (географический) vs атла́с (ткань); му́ка (страдание) vs мука́ (продукт).",
      "",
      "БЕЛОРУССКИЕ ТОПОНИМЫ, ИМЕНА И АРХИТЕКТУРНАЯ ЛЕКСИКА:",
      "- Города и памятники: Не́свиж, Ми́рский за́мок, Гервя́ты, Ружа́ны, Ко́ложа (Ко́ложская це́рковь), Гро́дно, Го́мель, По́лоцк, Ви́тебск, Могилёв, Новогру́док, Ка́менец (Ка́менецкая ба́шня), Ко́ссово, Жи́личи, Кра́сный Бе́рег, Тро́ицкое предме́стье, Спа́со-Евфроси́ниевский монасты́рь, Софи́йский собо́р, Белове́жская пу́ща, Засла́вль, Кре́во (Кре́вский за́мок), Гольша́ны, Бра́слав, Ту́ров, Сви́слочь, При́пять, Березина́, Му́хавец, За́падная Двина́.",
      "- Династии и имена: Радзиви́ллы, Пусло́вские, Сапе́ги, Булга́ки, Козе́лл-Покле́вские, Гедими́н, Бато́рий, Таде́уш Костю́шко, Ян Глау́биц, Евге́ний Шре́тер, Оле́г Ви́кторович Нови́цкий («О. В.» / «О. В. Новицкого» -> полное имя, отчество и фамилия в нужном падеже!).",
      "- Архитектура и сложные слова: неого́тика, неоготи́ческий, баро́кко, ви́ленское баро́кко, классици́зм, ренесса́нс, донжо́н, бестиа́рий, по́ртик, э́ркер, зво́нница, колоко́льня, усы́пальница, анса́мбль, фре́ски, майо́лика, бастио́н, арка́да, контрфо́рс, шпиль, фронто́н, рото́нда, бельведе́р, музе́й, экску́рсия, путеводи́тель, достопримеча́тельность, звоня́т, краси́вее.",
      "- Все цифры, даты, римские века и сокращения («XIV–XVI вв.», «61 м», «г.», «ул.») превращай в полные согласованные слова.",
      "",
      "ПРИМЕРЫ:",
      "Вход: Мирский замок стоит на берегу и еще хранит следы готики XIV века.",
      "Выход: Ми́рский за́мок стои́т на берегу́ и ещё храни́т следы́ го́тики четы́рнадцатого ве́ка.",
      "Вход: Коложская церковь в Гродно и костел в Гервятах построены в разные эпохи.",
      "Выход: Ко́ложская це́рковь в Гро́дно и костёл в Гервя́тах постро́ены в ра́зные эпо́хи.",
      "",
      "Верни ТОЛЬКО готовый озвучиваемый текст — без кавычек, Markdown и комментариев."
    ].join("\n");
  }

  if (CYRILLIC_STRESS_LANGS.has(base)) {
    return [
      `SKILL: orthoepy-stress for ${displayLang} (language code "${cleanLang}").`,
      "Prepare the exact input text for natural text-to-speech playback:",
      "1. Insert Unicode combining acute accent U+0301 immediately AFTER the stressed vowel in every multisyllabic word (never after consonants, й, or ё; skip single-vowel monosyllables).",
      "2. Disambiguate homographs by sentence meaning and preserve Belarusian heritage names accurately (Не́свиж, Ко́ложа, Гервя́ты, Радзиви́лл, Пусло́вский, Ка́менец, Ко́ссово, Жи́личи, Оле́г Ви́кторович Нови́цкий).",
      "3. Expand all numerals, dates, ordinals, and abbreviations into full inflected spoken words in the exact same language.",
      "Output ONLY the final prepared spoken text — no quotes, no markdown, no commentary."
    ].join("\n");
  }

  if (base === "pl") {
    return [
      "SKILL: orthoepy-stress (Polish Warsaw standard, TTS prosody preparation).",
      "1. Preserve authentic Polish orthography and diacritics (ą, ć, ę, ł, ń, ó, ś, ź, ż). NEVER add Slavic combining acute marks (U+0301) to Polish words and NEVER translate.",
      "2. Expand all Polish abbreviations, numbers, Roman numerals, dates, and units into full inflected Polish words (nr 2 -> numer dwa, im. -> imienia, O. W. Nowickiego -> Olega Wiktorowicza Nowickiego, tzw. -> tak zwany, m.in. -> między innymi, np. -> na przykład, itd. -> i tak dalej, itp. -> i tym podobne, pkt -> punkt, pl. -> plac, ul. -> ulica, św. -> świętego/świętej, r. -> roku, w. -> wieku, km -> kilometrów, m -> metrów, godz. -> godzin, min -> minut).",
      "3. Keep natural punctuation for breath pauses and proper Polish spelling of Belarusian heritage names (Alicja, Nieśwież, Gierwiaty, Kołoża, Różana, Żylicze, Kamieniec, Kossów, Nowogródek, Mińsk, Białoruś, Radziwiłłowie, Pusłowscy).",
      "Output ONLY the clean Polish spoken text — no quotes, no markdown, no commentary."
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

export function needsProsodyPrep(text, lang = "ru") {
  const s = String(text || "");
  if (!s) return false;
  const base = String(lang || "ru").trim().toLowerCase().split("-")[0] || "ru";
  if (base === "be" || CYRILLIC_STRESS_LANGS.has(base)) return true;
  return /\d|№|\b(?:nr|im|ul|al|os|np|ok|tys|mln|godz|min|km|sv|st|Jh|No|m\.in|tzw|pkt|itd|itp|tj|tzn)\.?/i.test(s);
}

export function buildGeminiTtsStyle(langCode = "ru", langName = "") {
  const cleanLang = String(langCode || "ru").trim().toLowerCase() || "ru";
  const base = cleanLang.split("-")[0] || "ru";
  const display = String(langName || "").trim() || cleanLang;
  if (base === "be") {
    return "Warm, bright young female museum guide speaking authentic Minsk literary Belarusian with natural akanne, jakanne, dzekanne, tsekanne, and soft л. Strictly obey every written acute stress mark U+0301 and short unstressed vowels: pronounce 'прывіта́нне' strictly as 'pry-vi-TA-nnye' (stress ONLY on '-ta-', short unstressed 'vi', NEVER elongate 'і'!), 'Алі́са' as 'a-LI-sa', 'гімна́зія' as 'him-NA-ziya', 'вучані́ца' as 'vu-cha-NI-tsa', 'ну́мар два' as 'NU-mar dva', 'Белару́сь' as 'be-la-RUS', 'бу́ду ра́да дапамагчы́' with stresses on 'BU-du RA-da da-pa-mah-CHY', 'дзя́куй' on 'DZA-kuy', 'калі́ ла́ска' on 'ka-LI LA-ska'. Never substitute Russian or Ukrainian phonetics";
  }
  if (base === "pl") {
    return "Warm, bright young female museum guide speaking clear native Warsaw Polish with crisp penultimate lexical stress, natural nasal vowels ą/ę, and authentic sibilants ś/ź/ć/sz/cz/rz. Pronounce key names accurately: 'Alicja' strictly as 'a-LI-cja' (penultimate stress on '-li-', NEVER 'A-li-cja' or 'a-li-CJA'), 'gimnazjum' as 'gim-NA-zjum', 'uczennica' as 'u-czen-NI-ca', 'przewodniczka' as 'prze-wod-NICZ-ka', 'Białoruś' as 'bia-ŁO-ruś', 'Nieśwież' as 'NIE-śwież', 'Gierwiaty' as 'gier-WIA-ty', 'Kołoża' as 'ko-ŁO-ża', 'Różana' as 'ró-ŻA-na', 'Żylicze' as 'ży-LI-cze', 'Kamieniec' as 'ka-MIE-niec', 'Kossów' as 'KOS-sów', 'Nowogródek' as 'no-wo-GRÓ-dek', 'Radziwiłł' as 'ra-DZI-wiłł', 'Pusłowski' as 'pu-SŁOW-ski'";
  }
  if (base === "ru") {
    return "Warm, bright young female museum guide speaking natural literary Russian with crisp articulation, clear unstressed vowel reduction, and strict adherence to every written stress mark U+0301 and 'ё': 'приве́т' on '-vé-', 'Али́са' on '-lí-', 'гимна́зия' on '-ná-', 'учени́ца' on '-ní-', 'но́мер два' on 'nó-', 'Белару́сь' on '-rú-', 'за́мок' (fortress) on 'zá-', 'стои́т' (stands) on '-ít', 'бу́ду ра́да помо́чь'";
  }
  return `Warm, bright young female museum guide speaking authentic, fluent native ${display} (${cleanLang}) with accurate native lexical stress, natural vowel length, clear articulation, and unhurried pacing; pronounce 'Alice'/'Alisa'/'Alicia' and Belarusian heritage names (Nesvizh, Mir, Gervyaty, Kolozha, Radziwill, Novitsky) naturally in ${display}`;
}

export function buildGeminiFallbackTtsPrompt(cleanText, langCode = "ru", langName = "") {
  const txt = String(cleanText || "").trim();
  if (!txt) return "";
  const style = buildGeminiTtsStyle(langCode, langName);
  return `Read aloud ONLY the text after the colon in the following style (${style}):\n${txt}`;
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
  if (/^(?:here is|вот\s+(?:текст|вариант)|вось\s+(?:тэкст|варыянт)|prepared text|stressed text|output:|выхад:|выход:)/i.test(cand)) {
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
  if (candCleanLen > Math.max(origCleanLen * 2.6, origCleanLen + 200)) {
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

  // Sanitize malformed combining acute marks BEFORE validating coverage
  cand = sanitizeHydrogenStressMarks(cand, base);
  cand = applyBaselineLexicalAccents(cand, base);

  // Ensure Cyrillic multisyllabic outputs actually contain adequate stress coverage
  if (base === "be" || base === "ru") {
    const cyrWords = cand.match(/[\p{Script=Cyrillic}\u0301]+/gu) || [];
    const multiVowelWords = cyrWords.filter((w) => {
      const bare = w.replace(/\u0301/g, "");
      return (bare.match(/[аеёиіоуыэюяєї]/gi) || []).length >= 2 && !/ё/i.test(bare);
    });
    if (multiVowelWords.length >= 2) {
      const stressedCount = multiVowelWords.filter((w) => w.includes("\u0301")).length;
      if (stressedCount === 0) {
        return { ok: false, text: orig, reason: "missing_stress_marks" };
      }
      if (multiVowelWords.length >= 4 && stressedCount < Math.ceil(multiVowelWords.length * 0.45)) {
        return { ok: false, text: orig, reason: "insufficient_stress_coverage" };
      }
    }
  }

  const finalSafe = cand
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

  const baseLangOnly = cleanLang.split("-")[0] || "ru";
  if (baseLangOnly !== "be" && !CYRILLIC_STRESS_LANGS.has(baseLangOnly) && !needsProsodyPrep(normalized, cleanLang)) {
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

export function resolveFishVoiceForLang(_lang = "ru", configuredVoiceId = "", fallbackVoiceId = FISH_FEMALE_VOICES_BY_LANG.ru) {
  const cleanCfg = sanitizeFishVoiceId(configuredVoiceId, "");
  // If user configured a custom (non-default English Sarah) voice ID, respect it
  if (cleanCfg && cleanCfg !== DEFAULT_FISH_VOICE_ID) return cleanCfg;
  // Use yesterday's unified fast young female voice (Молодой Женский Голос) across all languages
  return FISH_FEMALE_VOICES_BY_LANG.ru || cleanCfg || fallbackVoiceId || DEFAULT_FISH_VOICE_ID;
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
  if (/fish\s*audio/i.test(s)) {
    if (/s3-pro-free/i.test(s)) return "fish-s3-pro-free";
    return "fish-s2.1-pro-free";
  }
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


