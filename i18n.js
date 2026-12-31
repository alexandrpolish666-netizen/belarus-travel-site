(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    const api = factory();
    root.__belarusI18n = api;
    if (typeof document !== "undefined") {
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => api.init(), { once: true });
      } else {
        api.init();
      }
    }
  }
})(typeof globalThis !== "undefined" ? globalThis : window, function () {
  const LANG_STORAGE_KEY = "belarus_site_lang_v1";
  const CACHE_PREFIX = "belarus_i18n_cache_v6:";
  const MAX_CACHE_ENTRIES_PER_LANG = 1800;

  const PRIMARY_LANGUAGES = [
    { code: "ru", short: "Рус", nativeName: "Русский", ruName: "Русский", enName: "Russian", flag: "🇷🇺" },
    { code: "be", short: "Бел", nativeName: "Беларуская", ruName: "Белорусский", enName: "Belarusian", flag: "🇧🇾" },
    { code: "en", short: "Eng", nativeName: "English", ruName: "Английский", enName: "English", flag: "🇬🇧" },
  ];

  const MODAL_PINNED_CODES = ["ru", "be", "en", "pl"];

  const WORLD_LANGUAGES = [
    ...PRIMARY_LANGUAGES,
    { code: "pl", nativeName: "Polski", ruName: "Польский", enName: "Polish", flag: "🇵🇱" },
    { code: "lt", nativeName: "Lietuvių", ruName: "Литовский", enName: "Lithuanian", flag: "🇱🇹" },
    { code: "lv", nativeName: "Latviešu", ruName: "Латышский", enName: "Latvian", flag: "🇱🇻" },
    { code: "de", nativeName: "Deutsch", ruName: "Немецкий", enName: "German", flag: "🇩🇪" },
    { code: "fr", nativeName: "Français", ruName: "Французский", enName: "French", flag: "🇫🇷" },
    { code: "es", nativeName: "Español", ruName: "Испанский", enName: "Spanish", flag: "🇪🇸" },
    { code: "it", nativeName: "Italiano", ruName: "Итальянский", enName: "Italian", flag: "🇮🇹" },
    { code: "pt", nativeName: "Português", ruName: "Португальский", enName: "Portuguese", flag: "🇵🇹" },
    { code: "nl", nativeName: "Nederlands", ruName: "Нидерландский", enName: "Dutch", flag: "🇳🇱" },
    { code: "cs", nativeName: "Čeština", ruName: "Чешский", enName: "Czech", flag: "🇨🇿" },
    { code: "sk", nativeName: "Slovenčina", ruName: "Словацкий", enName: "Slovak", flag: "🇸🇰" },
    { code: "hu", nativeName: "Magyar", ruName: "Венгерский", enName: "Hungarian", flag: "🇭🇺" },
    { code: "ro", nativeName: "Română", ruName: "Румынский", enName: "Romanian", flag: "🇷🇴" },
    { code: "bg", nativeName: "Български", ruName: "Болгарский", enName: "Bulgarian", flag: "🇧🇬" },
    { code: "el", nativeName: "Ελληνικά", ruName: "Греческий", enName: "Greek", flag: "🇬🇷" },
    { code: "tr", nativeName: "Türkçe", ruName: "Турецкий", enName: "Turkish", flag: "🇹🇷" },
    { code: "ar", nativeName: "العربية", ruName: "Арабский", enName: "Arabic", flag: "🇸🇦", rtl: true },
    { code: "he", nativeName: "עברית", ruName: "Иврит", enName: "Hebrew", flag: "🇮🇱", rtl: true },
    { code: "hi", nativeName: "हिन्दी", ruName: "Хинди", enName: "Hindi", flag: "🇮🇳" },
    { code: "zh-CN", nativeName: "中文 (简体)", ruName: "Китайский (упр.)", enName: "Chinese (Simplified)", flag: "🇨🇳" },
    { code: "zh-TW", nativeName: "中文 (繁體)", ruName: "Китайский (трад.)", enName: "Chinese (Traditional)", flag: "🇹🇼" },
    { code: "ja", nativeName: "日本語", ruName: "Японский", enName: "Japanese", flag: "🇯🇵" },
    { code: "ko", nativeName: "한국어", ruName: "Корейский", enName: "Korean", flag: "🇰🇷" },
    { code: "vi", nativeName: "Tiếng Việt", ruName: "Вьетнамский", enName: "Vietnamese", flag: "🇻🇳" },
    { code: "th", nativeName: "ไทย", ruName: "Тайский", enName: "Thai", flag: "🇹🇭" },
    { code: "id", nativeName: "Bahasa Indonesia", ruName: "Индонезийский", enName: "Indonesian", flag: "🇮🇩" },
    { code: "ms", nativeName: "Bahasa Melayu", ruName: "Малайский", enName: "Malay", flag: "🇲🇾" },
    { code: "sv", nativeName: "Svenska", ruName: "Шведский", enName: "Swedish", flag: "🇸🇪" },
    { code: "no", nativeName: "Norsk", ruName: "Норвежский", enName: "Norwegian", flag: "🇳🇴" },
    { code: "da", nativeName: "Dansk", ruName: "Датский", enName: "Danish", flag: "🇩🇰" },
    { code: "fi", nativeName: "Suomi", ruName: "Финский", enName: "Finnish", flag: "🇫🇮" },
    { code: "et", nativeName: "Eesti", ruName: "Эстонский", enName: "Estonian", flag: "🇪🇪" },
    { code: "sr", nativeName: "Српски", ruName: "Сербский", enName: "Serbian", flag: "🇷🇸" },
    { code: "hr", nativeName: "Hrvatski", ruName: "Хорватский", enName: "Croatian", flag: "🇭🇷" },
    { code: "sl", nativeName: "Slovenščina", ruName: "Словенский", enName: "Slovenian", flag: "🇸🇮" },
    { code: "bs", nativeName: "Bosanski", ruName: "Боснийский", enName: "Bosnian", flag: "🇧🇦" },
    { code: "mk", nativeName: "Македонски", ruName: "Македонский", enName: "Macedonian", flag: "🇲🇰" },
    { code: "sq", nativeName: "Shqip", ruName: "Албанский", enName: "Albanian", flag: "🇦🇱" },
    { code: "ca", nativeName: "Català", ruName: "Каталанский", enName: "Catalan", flag: "🇪🇸" },
    { code: "gl", nativeName: "Galego", ruName: "Галисийский", enName: "Galician", flag: "🇪🇸" },
    { code: "eu", nativeName: "Euskara", ruName: "Баскский", enName: "Basque", flag: "🇪🇸" },
    { code: "ga", nativeName: "Gaeilge", ruName: "Ирландский", enName: "Irish", flag: "🇮🇪" },
    { code: "cy", nativeName: "Cymraeg", ruName: "Валлийский", enName: "Welsh", flag: "🏴󠁧󠁢󠁷󠁬󠁳󠁿" },
    { code: "gd", nativeName: "Gàidhlig", ruName: "Шотландский гэльский", enName: "Scots Gaelic", flag: "🏴󠁧󠁢󠁳󠁣󠁴󠁿" },
    { code: "is", nativeName: "Íslenska", ruName: "Исландский", enName: "Icelandic", flag: "🇮🇸" },
    { code: "mt", nativeName: "Malti", ruName: "Мальтийский", enName: "Maltese", flag: "🇲🇹" },
    { code: "lb", nativeName: "Lëtzebuergesch", ruName: "Люксембургский", enName: "Luxembourgish", flag: "🇱🇺" },
    { code: "fy", nativeName: "Frysk", ruName: "Фризский", enName: "Frisian", flag: "🇳🇱" },
    { code: "co", nativeName: "Corsu", ruName: "Корсиканский", enName: "Corsican", flag: "🇫🇷" },
    { code: "ka", nativeName: "ქართული", ruName: "Грузинский", enName: "Georgian", flag: "🇬🇪" },
    { code: "hy", nativeName: "Հայերեն", ruName: "Армянский", enName: "Armenian", flag: "🇦🇲" },
    { code: "az", nativeName: "Azərbaycanca", ruName: "Азербайджанский", enName: "Azerbaijani", flag: "🇦🇿" },
    { code: "kk", nativeName: "Қазақша", ruName: "Казахский", enName: "Kazakh", flag: "🇰🇿" },
    { code: "uz", nativeName: "Oʻzbekcha", ruName: "Узбекский", enName: "Uzbek", flag: "🇺🇿" },
    { code: "ky", nativeName: "Кыргызча", ruName: "Киргизский", enName: "Kyrgyz", flag: "🇰🇬" },
    { code: "tg", nativeName: "Тоҷикӣ", ruName: "Таджикский", enName: "Tajik", flag: "🇹🇯" },
    { code: "tk", nativeName: "Türkmençe", ruName: "Туркменский", enName: "Turkmen", flag: "🇹🇲" },
    { code: "tt", nativeName: "Татарча", ruName: "Татарский", enName: "Tatar", flag: "🌐" },
    { code: "mn", nativeName: "Монгол", ruName: "Монгольский", enName: "Mongolian", flag: "🇲🇳" },
    { code: "ug", nativeName: "ئۇيغۇرچە", ruName: "Уйгурский", enName: "Uyghur", flag: "🌐", rtl: true },
    { code: "fa", nativeName: "فارسی", ruName: "Персидский", enName: "Persian", flag: "🇮🇷", rtl: true },
    { code: "ps", nativeName: "پښتو", ruName: "Пушту", enName: "Pashto", flag: "🇦🇫", rtl: true },
    { code: "ku", nativeName: "Kurdî", ruName: "Курдский", enName: "Kurdish", flag: "🌐" },
    { code: "ckb", nativeName: "کوردیی ناوەندی", ruName: "Курдский (сорани)", enName: "Kurdish (Sorani)", flag: "🌐", rtl: true },
    { code: "yi", nativeName: "ייִדיש", ruName: "Идиш", enName: "Yiddish", flag: "🌐", rtl: true },
    { code: "ur", nativeName: "اردو", ruName: "Урду", enName: "Urdu", flag: "🇵🇰", rtl: true },
    { code: "sd", nativeName: "سنڌي", ruName: "Синдхи", enName: "Sindhi", flag: "🇵🇰", rtl: true },
    { code: "dv", nativeName: "ދިވެހި", ruName: "Мальдивский (дивехи)", enName: "Dhivehi", flag: "🇲🇻", rtl: true },
    { code: "bn", nativeName: "বাংলা", ruName: "Бенгальский", enName: "Bengali", flag: "🇧🇩" },
    { code: "as", nativeName: "অসমীয়া", ruName: "Ассамский", enName: "Assamese", flag: "🇮🇳" },
    { code: "gu", nativeName: "ગુજરાતી", ruName: "Гуджарати", enName: "Gujarati", flag: "🇮🇳" },
    { code: "kn", nativeName: "ಕನ್ನಡ", ruName: "Каннада", enName: "Kannada", flag: "🇮🇳" },
    { code: "ml", nativeName: "മലയാളം", ruName: "Малаялам", enName: "Malayalam", flag: "🇮🇳" },
    { code: "or", nativeName: "ଓଡ଼ିଆ", ruName: "Ория", enName: "Odia", flag: "🇮🇳" },
    { code: "sa", nativeName: "संस्कृतम्", ruName: "Санскрит", enName: "Sanskrit", flag: "🇮🇳" },
    { code: "bho", nativeName: "भोजपुरी", ruName: "Бходжпури", enName: "Bhojpuri", flag: "🇮🇳" },
    { code: "mai", nativeName: "मैथिली", ruName: "Майтхили", enName: "Maithili", flag: "🇮🇳" },
    { code: "doi", nativeName: "डोगरी", ruName: "Догри", enName: "Dogri", flag: "🇮🇳" },
    { code: "gom", nativeName: "कोंकणी", ruName: "Конкани", enName: "Konkani", flag: "🇮🇳" },
    { code: "mni-Mtei", nativeName: "ꯃꯩꯇꯩꯂꯣꯟ", ruName: "Манипури", enName: "Meiteilon", flag: "🇮🇳" },
    { code: "lus", nativeName: "Mizo ṭawng", ruName: "Мизо", enName: "Mizo", flag: "🇮🇳" },
    { code: "ta", nativeName: "தமிழ்", ruName: "Тамильский", enName: "Tamil", flag: "🇮🇳" },
    { code: "te", nativeName: "తెలుగు", ruName: "Телугу", enName: "Telugu", flag: "🇮🇳" },
    { code: "mr", nativeName: "मराठी", ruName: "Маратхи", enName: "Marathi", flag: "🇮🇳" },
    { code: "pa", nativeName: "ਪੰਜਾਬੀ", ruName: "Панджаби", enName: "Punjabi", flag: "🇮🇳" },
    { code: "ne", nativeName: "नेपाली", ruName: "Непальский", enName: "Nepali", flag: "🇳🇵" },
    { code: "si", nativeName: "සිංහල", ruName: "Сингальский", enName: "Sinhala", flag: "🇱🇰" },
    { code: "km", nativeName: "ភាសាខ្មែរ", ruName: "Кхмерский", enName: "Khmer", flag: "🇰🇭" },
    { code: "lo", nativeName: "ລາວ", ruName: "Лаосский", enName: "Lao", flag: "🇱🇦" },
    { code: "my", nativeName: "မြန်မာ", ruName: "Бирманский", enName: "Burmese", flag: "🇲🇲" },
    { code: "hmn", nativeName: "Hmoob", ruName: "Хмонг", enName: "Hmong", flag: "🌐" },
    { code: "tl", nativeName: "Filipino", ruName: "Филиппинский", enName: "Filipino", flag: "🇵🇭" },
    { code: "ceb", nativeName: "Sinugbuanon", ruName: "Себуанский", enName: "Cebuano", flag: "🇵🇭" },
    { code: "ilo", nativeName: "Ilokano", ruName: "Илоканский", enName: "Ilocano", flag: "🇵🇭" },
    { code: "jv", nativeName: "Basa Jawa", ruName: "Яванский", enName: "Javanese", flag: "🇮🇩" },
    { code: "su", nativeName: "Basa Sunda", ruName: "Сунданский", enName: "Sundanese", flag: "🇮🇩" },
    { code: "mi", nativeName: "Te Reo Māori", ruName: "Маори", enName: "Maori", flag: "🇳🇿" },
    { code: "sm", nativeName: "Gagana Samoa", ruName: "Самоанский", enName: "Samoan", flag: "🇼🇸" },
    { code: "haw", nativeName: "ʻŌlelo Hawaiʻi", ruName: "Гавайский", enName: "Hawaiian", flag: "🌺" },
    { code: "sw", nativeName: "Kiswahili", ruName: "Суахили", enName: "Swahili", flag: "🇰🇪" },
    { code: "af", nativeName: "Afrikaans", ruName: "Африкаанс", enName: "Afrikaans", flag: "🇿🇦" },
    { code: "am", nativeName: "አማርኛ", ruName: "Амхарский", enName: "Amharic", flag: "🇪🇹" },
    { code: "ti", nativeName: "ትግርኛ", ruName: "Тигринья", enName: "Tigrinya", flag: "🇪🇷" },
    { code: "om", nativeName: "Afaan Oromoo", ruName: "Оромо", enName: "Oromo", flag: "🇪🇹" },
    { code: "so", nativeName: "Soomaali", ruName: "Сомалийский", enName: "Somali", flag: "🇸🇴" },
    { code: "ha", nativeName: "Hausa", ruName: "Хауса", enName: "Hausa", flag: "🇳🇬" },
    { code: "ig", nativeName: "Igbo", ruName: "Игбо", enName: "Igbo", flag: "🇳🇬" },
    { code: "yo", nativeName: "Yorùbá", ruName: "Йоруба", enName: "Yoruba", flag: "🇳🇬" },
    { code: "zu", nativeName: "isiZulu", ruName: "Зулу", enName: "Zulu", flag: "🇿🇦" },
    { code: "xh", nativeName: "isiXhosa", ruName: "Коса", enName: "Xhosa", flag: "🇿🇦" },
    { code: "st", nativeName: "Sesotho", ruName: "Сесото", enName: "Sesotho", flag: "🇱🇸" },
    { code: "nso", nativeName: "Sepedi", ruName: "Сепеди", enName: "Sepedi", flag: "🇿🇦" },
    { code: "ts", nativeName: "Xitsonga", ruName: "Тсонга", enName: "Tsonga", flag: "🇿🇦" },
    { code: "sn", nativeName: "chiShona", ruName: "Шона", enName: "Shona", flag: "🇿🇼" },
    { code: "ny", nativeName: "Chichewa", ruName: "Чичева", enName: "Chichewa", flag: "🇲🇼" },
    { code: "rw", nativeName: "Ikinyarwanda", ruName: "Руанда", enName: "Kinyarwanda", flag: "🇷🇼" },
    { code: "lg", nativeName: "Luganda", ruName: "Луганда", enName: "Luganda", flag: "🇺🇬" },
    { code: "ln", nativeName: "Lingála", ruName: "Лингала", enName: "Lingala", flag: "🇨🇩" },
    { code: "bm", nativeName: "Bamanankan", ruName: "Бамана", enName: "Bambara", flag: "🇲🇱" },
    { code: "ak", nativeName: "Akan", ruName: "Тви (акан)", enName: "Twi", flag: "🇬🇭" },
    { code: "ee", nativeName: "Eʋegbe", ruName: "Эве", enName: "Ewe", flag: "🇹🇬" },
    { code: "kri", nativeName: "Krio", ruName: "Крио", enName: "Krio", flag: "🇸🇱" },
    { code: "mg", nativeName: "Malagasy", ruName: "Малагасийский", enName: "Malagasy", flag: "🇲🇬" },
    { code: "ht", nativeName: "Kreyòl ayisyen", ruName: "Гаитянский креольский", enName: "Haitian Creole", flag: "🇭🇹" },
    { code: "gn", nativeName: "Avañe'ẽ", ruName: "Гуарани", enName: "Guarani", flag: "🇵🇾" },
    { code: "qu", nativeName: "Runa Simi", ruName: "Кечуа", enName: "Quechua", flag: "🇵🇪" },
    { code: "ay", nativeName: "Aymar aru", ruName: "Аймара", enName: "Aymara", flag: "🇧🇴" },
    { code: "eo", nativeName: "Esperanto", ruName: "Эсперанто", enName: "Esperanto", flag: "🌍" },
    { code: "la", nativeName: "Latina", ruName: "Латынь", enName: "Latin", flag: "🏛️" },
  ];

  const BUILTIN_TRANSLATIONS = {
    be: {
      "Путеводитель по Беларуси": "Даведнік па Беларусі",
      "Архитектура Беларуси — интерактивный путеводитель": "Архітэктура Беларусі — інтэрактыўны даведнік",
      "Карта": "Карта",
      "Здания": "Будынкі",
      "Маршруты": "Маршруты",
      "Бестиарий": "Бестыярый",
      "Афиша": "Афіша",
      "Паспорт": "Пашпарт",
      "Квест": "Квэст",
      "Начать путь": "Пачаць шлях",
      "Интерактивный атлас наследия": "Інтэрактыўны атлас спадчыны",
      "Путешествуй по замкам и городам Беларуси": "Падарожнічай па замках і гарадах Беларусі",
      "Открой карту страны": "Адкрый карту краіны",
      "Смотреть места": "Глядзець месцы",
      "Начать маршрут": "Пачаць маршрут",
      "Открыть на карте": "Адкрыць на карце",
      "Все области": "Усе вобласці",
      "Брестская область": "Брэсцкая вобласць",
      "Гродненская область": "Гродзенская вобласць",
      "Витебская область": "Віцебская вобласць",
      "Минская область": "Мінская вобласць",
      "Гомельская область": "Гомельская вобласць",
      "Могилёвская область": "Магілёўская вобласць",
      "Все типы": "Усе тыпы",
      "Замок": "Замак",
      "Дворец": "Палац",
      "Крепость": "Крэпасць",
      "Храм": "Храм",
      "Костёл": "Касцёл",
      "Старый город": "Стары горад",
      "Оборонительная башня": "Абарончая вежа",
      "Избранное": "Абранае",
      "♡ Избранное": "♡ Абранае",
      "Только избранное": "Толькі абранае",
      "♥ Только избранное": "♥ Толькі абранае",
      "В избранное": "У абранае",
      "♡ В избранное": "♡ У абранае",
      "В избранном": "У абраным",
      "♥ В избранном": "♥ У абраным",
      "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.": "Прывітанне! Я магу знайсці даведку пра месца, сабраць аўтамабільны маршрут або адказаць на пытанне.",
      "Думаю…": "Думаю…",
      "Ищу справку в интернете…": "Шукаю даведку ў інтэрнэце…",
      "Алиса подбирает сцену и создаёт изображение…": "Аліса падбірае сцэну і стварае выяву…",
      "Сначала популярные": "Спачатку папулярныя",
      "Поиск по названию, городу или эпохе…": "Пошук па назве, горадзе або эпосе…",
      "Карта и твой маршрут": "Карта і твой маршрут",
      "🏆 Лучший маршрут": "🏆 Лепшы маршрут",
      "🛠 Проложить свой": "🛠 Пракласці свой",
      "Очистить маршрут": "Ачысціць маршрут",
      "Построить маршрут по Беларуси": "Пабудаваць маршрут па Беларусі",
      "Открыть в Яндекс Картах": "Адкрыць у Яндэкс Картах",
      "Сохранить план": "Захаваць план",
      "Скопировать план": "Скапіяваць план",
      "Подробнее": "Падрабязней",
      "В маршрут": "У маршрут",
      "Коллекция животных Беларуси": "Калекцыя жывёл Беларусі",
      "Алиса · Юный гид": "Аліса · Юны гід",
      "Свернуть гида": "Згарнуць гіда",
      "Спросить Алису": "Спытаць у Алісы",
      "Напиши вопрос Алисе…": "Спытайце ў Алісы…",
      "Отправить": "Адправіць",
      "Голос: вкл": "Голас: укл",
      "Голос: выкл": "Голас: выкл",
      "🔊 Голос: вкл": "🔊 Голас: укл",
      "🔇 Голос: выкл": "🔇 Голас: выкл",
      "Алиса озвучивает ответы живым голосом автоматически": "Аліса агучвае адказы аўтаматычна",
      "Автоматическая озвучка ответов выключена": "Аўтаагучка адказаў выключана",
      "Озвучить": "Агучыць",
      "🔊 Озвучить": "🔊 Агучыць",
      "Озвучить ответ": "Агучыць адказ",
      "🔊 Озвучить ответ": "🔊 Агучыць адказ",
      "Остановить": "Спыніць",
      "■ Остановить": "■ Спыніць",
      "Стоп": "Стоп",
      "⏹ Стоп": "⏹ Стоп",
      "Послушать рассказ": "Паслухаць гісторыю",
      "▶ Послушать рассказ": "▶ Паслухаць гісторыю",
      "Пауза": "Паўза",
      "Ⅱ Пауза": "Ⅱ Паўза",
      "Включить голос": "Уключыць голас",
      "▶ Включить голос": "▶ Уключыць голас",
      "Голос…": "Голас…",
      "⏳ Голос…": "⏳ Голас…",
      "Готовлю…": "Рыхтую…",
      "⏳ Готовлю…": "⏳ Рыхтую…",
      "Озвучка идёт": "Агучка ідзе",
      "🔊 Озвучка идёт": "🔊 Агучка ідзе",
      "Не удалось включить запись": "Не атрымалася ўключыць запіс",
      "ИИ": "ШІ",
      "⚙ ИИ": "⚙ ШІ",
      "Перерисовать": "Перамаляваць",
      "🔄 Перерисовать": "🔄 Перамаляваць",
      "Скачать": "Спампаваць",
      "⬇ Скачать": "⬇ Спампаваць",
      "Свой Cloudflare": "Свой Cloudflare",
      "☁ Свой Cloudflare": "☁ Свой Cloudflare",
      "Свой CF ✓": "Свой CF ✓",
      "☁ Свой CF ✓": "☁ Свой CF ✓",
      "Слабые ИИ": "Лёгкія ШІ",
      "⚡ Слабые ИИ": "⚡ Лёгкія ШІ",
      "Слабые ИИ ✓": "Лёгкія ШІ ✓",
      "⚡ Слабые ИИ ✓": "⚡ Лёгкія ШІ ✓",
      "Алиса": "Аліса",
      "Алиса, юный гид по Беларуси": "Аліса, юны гід па Беларусі",
      "Алиса рассказывает об этом месте": "Аліса расказвае пра гэта месца",
      "Ученица гимназии № 2 города Минска имени О. В. Новицкого · юный гид": "Вучаніца гімназіі № 2 горада Мінска імя А. В. Навіцкага · юны гід",
      "Привет! Я Алиса, ученица гимназии № 2 города Минска имени О. В. Новицкого и юный гид по Беларуси.": "Прывітанне! Я Аліса, вучаніца гімназіі № 2 горада Мінска імя А. В. Навіцкага і юны гід па Беларусі.",
      "Чат с Алисой": "Чат з Алісай",
      "Сообщение Алисе": "Паведамленне Алісе",
      "Спроси о маршруте или месте…": "Спытай пра маршрут ці месца…",
      "Например: маршрут Минск — Несвиж": "Напрыклад: маршрут Мінск — Нясвіж",
      "Подключить свой бесплатный Cloudflare Worker (10 000 Neurons/день)": "Падключыць свой бясплатны Cloudflare Worker (10 000 Neurons/дзень)",
      "Временное переключение на слабые бесплатные модели (не Cloudflare) при исчерпании квот": "Часовае пераключэнне на лёгкія бясплатныя мадэлі (не Cloudflare) пры вычарпанні квот",
      "Алиса создаёт изображение…": "Аліса стварае выяву…",
      "Алиса ищет ответ…": "Аліса шукае адказ…",
      "Нажмите «Послушать рассказ», чтобы включить озвучку Алисы.": "Націсніце «Паслухаць аповед», каб уключыць агучку Алісы.",
      "Готовлю живой рассказ…": "Рыхтую жывы аповед…",
      "Алиса рассказывает о месте.": "Аліса расказвае пра месца.",
      "Рассказ завершён.": "Аповед завершаны.",
      "Озвучка остановлена.": "Агучка спынена.",
      "Не удалось озвучить запись.": "Не атрымалася агучыць запіс.",
      "Озвучка недоступна в этом браузере.": "Агучка недаступная ў гэтым браўзеры.",
      "Твоя следующая находка": "Твая наступная знаходка",
      "У каждой башни есть история. У каждого путешественника — своя карта.": "Кожная вежа мае гісторыю. Кожны падарожнік — сваю карту.",
      "Выбери место, изучи детали и придумай собственную легенду, опираясь на реальные факты и историю.": "Выберы месца, вывучы дэталі і складзі ўласную легенду, абапіраючыся на рэальныя факты і гісторыю.",
      "Выбрать место ↑": "Выбраць месца ↑",
      "Наш Telegram-бот": "Наш Telegram-бот",
      "Продолжайте маршрут, сохраняйте избранные места и получайте напоминания о достопримечательностях в Telegram.": "Працягвайце маршрут, захоўвайце абраныя мясціны і атрымлівайце напаміны пра славутасці ў Telegram.",
      "📲 Войти в Telegram": "📲 Увайсці ў Telegram",
      "🔄 Синхронизировать": "🔄 Сінхранізаваць",
      "Синхронизирую…": "Сінхранізую…",
      "Синхронизация завершена": "Сінхранізацыя завершана",
      "О проекте": "Пра праект",
      "Интерактивный веб-путеводитель разработан в рамках школьной исследовательской работы по архитектуре Беларуси. Минск, 2026.": "Інтэрактыўны вэб-даведнік распрацаваны ў рамках школьнай даследчай працы па архітэктуры Беларусі. Мінск, 2026.",
      "«Путеводитель по Беларуси» · путеводитель по Беларуси": "«Даведнік па Беларусі» · гід па спадчыне Беларусі",
      "Коллекция животных и исторических мест Беларуси.": "Калекцыя жывёл і помнікаў Беларусі.",
      "Афиша событий": "Афіша падзей",
      "Паспорт путешественника": "Пашпарт падарожніка",
      "Квест по архитектуре": "Квэст па архітэктуры",
      "Выбор языка": "Выбар мовы",
      "Поиск языка…": "Пошук мовы…",
      "Основные языки": "Асноўныя мовы",
      "Другой": "Іншы",
      "🌐 Другой ▾": "🌐 Іншы ▾",
      "Минск": "Мінск",
      "Гродно": "Гродна",
      "Брест": "Брэст",
      "Витебск": "Віцебск",
      "Могилёв": "Магілёў",
      "Гомель": "Гомель",
      "Полоцк": "Полацк",
      "Несвиж": "Нясвіж",
      "Мир": "Мір",
      "Пинск": "Пінск",
      "Лида": "Ліда",
      "Новогрудок": "Навагрудак",
      "Каменец": "Камянец",
      "Ружаны": "Ружаны",
      "Коссово": "Косава",
      "Гервяты": "Гервяты",
      "Мирский замок": "Мірскі замак",
      "Несвижский замок": "Нясвіжскі замак",
      "Софийский собор в Полоцке": "Сафійскі сабор у Полацку",
      "Спасо-Евфросиниевский монастырь": "Спаса-Еўфрасіннеўскі манастыр",
      "Старый замок в Гродно": "Стары замак у Гродне",
      "Коложская церковь": "Каложская царква",
      "Костёл Святой Троицы в Гервятах": "Касцёл Святой Тройцы ў Гервятах",
      "Лидский замок": "Лідскі замак",
      "Каменецкая башня": "Камянецкая вежа",
      "Дворец Пусловских в Коссово": "Палац Пуслоўскіх у Косаве",
      "Дворец Румянцевых и Паскевичей": "Палац Румянцавых і Паскевічаў",
      "Ружанский дворцовый комплекс": "Ружанскі палацавы комплекс",
      "Красный Берег — усадьба Козел-Поклевских": "Чырвоны Бераг — сядзіба Козел-Паклеўскіх",
      "Жиличский дворцовый комплекс": "Жыліцкі палацавы комплекс",
      "Троицкое предместье": "Траецкае прадмесце",
      "Городская ратуша и центр": "Гарадская ратуша і цэнтр",
      "Новогрудский замок": "Навагрудскі замак",
      "Настоящие дороги Беларуси": "Сапраўдныя дарогі Беларусі",
      "Построй маршрут и открой места": "Пабудуй маршрут і адкрый мясціны",
      "Лучший маршрут по Беларуси (Гранд-тур)": "Лепшы маршрут па Беларусі (Гранд-тур)",
      "🏆 Лучший маршрут по Беларуси (Гранд-тур)": "🏆 Лепшы маршрут па Беларусі (Гранд-тур)",
      "По этапам": "Па этапах",
      "📅 По дням": "📅 Па днях",
      "Начальная точка": "Пачатковая кропка",
      "Ближайшие ко мне": "Бліжэйшыя да мяне",
      "📍 Ближайшие ко мне": "📍 Бліжэйшыя да мяне",
      "Большое кольцо Восток — Север": "Вялікае кольца Усход — Поўнач",
      "Каменец — Коссово — Ружаны": "Камянец — Косава — Ружаны",
      "Яндекс Карты": "Яндэкс Карты",
      "Google Maps": "Google Maps",
      "Яндекс Карты ↗": "Яндэкс Карты ↗",
      "Google Maps ↗": "Google Maps ↗",
      "Открыть в Google Maps": "Адкрыць у Google Maps",
      "Начать маршрут в Яндекс Картах": "Пачаць маршрут у Яндэкс Картах",
      "Открыть маршрут в Google Maps": "Адкрыць маршрут у Google Maps",
      "Часть 1 маршрута в Google Maps": "Частка 1 маршруту ў Google Maps",
      "Часть 2 маршрута в Google Maps": "Частка 2 маршруту ў Google Maps",
      "Выбор навигатора": "Выбар навігатара",
      "19 мест (старт + 18 ост.) · 1775 км · ~27 ч 48 мин": "19 месцаў (старт + 18 прып.) · 1775 км · ~27 гадз 48 хв",
      "Выбор путеводителя · все 19 мест (старт + 18 ост.) · 6 областей · 1775 км (~27 ч 48 мин)": "Выбар даведніка · усе 19 месцаў (старт + 18 прып.) · 6 абласцей · 1775 км (~27 гадз 48 хв)",
      "Маршрут прокладывается по реальным автодорогам Беларуси с километражом и временем в пути по каждому переезду. Можно открыть навигацию в Яндекс Картах или Google Maps, а фото визита ИИ сопоставит с выбранным памятником.": "Маршрут пракладваецца па аўтадарогах Беларусі з адлегласцю і часам кожнага пераезду. Навігацыю можна адкрыць у Яндэкс Картах ці Google Maps, а фота візіту ШІ параўнае з помнікам.",
      "Интерактивная карта Беларуси": "Інтэрактыўная карта Беларусі",
      "Добавь остановку, чтобы открыть маршрут в Google Maps.": "Дадай прыпынак, каб адкрыць маршрут у Google Maps.",
      "Добавь остановку, чтобы открыть маршрут в Яндекс Картах.": "Дадай прыпынак, каб адкрыць маршрут у Яндэкс Картах.",
      "Остановка добавлена. Построй линию на карте или открой маршрут в Google Maps.": "Прыпынак дададзены. Пабудуй лінію на карце або адкрый маршрут у Google Maps.",
      "Остановка добавлена. Построй линию на карте или открой маршрут в Яндекс Картах.": "Прыпынак дададзены. Пабудуй лінію на карце або адкрый маршрут у Яндэкс Картах.",
    },
    en: {
      "Путеводитель по Беларуси": "Belarus Heritage Guide",
      "Архитектура Беларуси — интерактивный путеводитель": "Architecture of Belarus — Interactive Guide",
      "Карта": "Map",
      "Здания": "Landmarks",
      "Маршруты": "Routes",
      "Бестиарий": "Bestiary",
      "Афиша": "Events",
      "Паспорт": "Passport",
      "Квест": "Quest",
      "Начать путь": "Start Journey",
      "Интерактивный атлас наследия": "Interactive Heritage Atlas",
      "Путешествуй по замкам и городам Беларуси": "Explore Castles & Cities of Belarus",
      "Открой карту страны": "Open Country Map",
      "Смотреть места": "Browse Landmarks",
      "Начать маршрут": "Start Route",
      "Открыть на карте": "Open on Map",
      "Все области": "All Regions",
      "Брестская область": "Brest Region",
      "Гродненская область": "Grodno Region",
      "Витебская область": "Vitebsk Region",
      "Минская область": "Minsk Region",
      "Гомельская область": "Gomel Region",
      "Могилёвская область": "Mogilev Region",
      "Все типы": "All Types",
      "Замок": "Castle",
      "Дворец": "Palace",
      "Крепость": "Fortress",
      "Храм": "Church",
      "Костёл": "Catholic Church",
      "Старый город": "Old Town",
      "Оборонительная башня": "Watchtower",
      "Избранное": "Favorites",
      "♡ Избранное": "♡ Favorites",
      "Только избранное": "Favorites Only",
      "♥ Только избранное": "♥ Favorites Only",
      "В избранное": "Save to Favorites",
      "♡ В избранное": "♡ Save to Favorites",
      "В избранном": "Saved",
      "♥ В избранном": "♥ Saved",
      "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.": "Hi! I can look up landmark facts, build a road route, or answer your question.",
      "Думаю…": "Thinking…",
      "Ищу справку в интернете…": "Looking up information online…",
      "Алиса подбирает сцену и создаёт изображение…": "Alice is composing the scene and generating an image…",
      "Сначала популярные": "Popular First",
      "Поиск по названию, городу или эпохе…": "Search by landmark, city, or era…",
      "Карта и твой маршрут": "Map & Your Route",
      "🏆 Лучший маршрут": "🏆 Best Belarus Route",
      "🛠 Проложить свой": "🛠 Build Custom Route",
      "Очистить маршрут": "Clear Route",
      "Построить маршрут по Беларуси": "Build Route Across Belarus",
      "Открыть в Яндекс Картах": "Open in Yandex Maps",
      "Сохранить план": "Save Plan",
      "Скопировать план": "Copy Plan",
      "Подробнее": "Details",
      "В маршрут": "Add to Route",
      "Коллекция животных Беларуси": "Belarus Wildlife Bestiary",
      "Алиса · Юный гид": "Alice · Young Guide",
      "Свернуть гида": "Collapse guide",
      "Спросить Алису": "Ask Alice",
      "Напиши вопрос Алисе…": "Ask Alice a question…",
      "Отправить": "Send",
      "Голос: вкл": "Voice: On",
      "Голос: выкл": "Voice: Off",
      "🔊 Голос: вкл": "🔊 Voice: On",
      "🔇 Голос: выкл": "🔇 Voice: Off",
      "Алиса озвучивает ответы живым голосом автоматически": "Alice automatically reads replies aloud",
      "Автоматическая озвучка ответов выключена": "Automatic voice narration is off",
      "Озвучить": "Speak",
      "🔊 Озвучить": "🔊 Speak",
      "Озвучить ответ": "Speak Answer",
      "🔊 Озвучить ответ": "🔊 Speak Answer",
      "Остановить": "Stop",
      "■ Остановить": "■ Stop",
      "Стоп": "Stop",
      "⏹ Стоп": "⏹ Stop",
      "Послушать рассказ": "Listen to Story",
      "▶ Послушать рассказ": "▶ Listen to Story",
      "Пауза": "Pause",
      "Ⅱ Пауза": "Ⅱ Pause",
      "Включить голос": "Enable Voice",
      "▶ Включить голос": "▶ Enable Voice",
      "Голос…": "Voice…",
      "⏳ Голос…": "⏳ Voice…",
      "Готовлю…": "Preparing…",
      "⏳ Готовлю…": "⏳ Preparing…",
      "Озвучка идёт": "Speaking",
      "🔊 Озвучка идёт": "🔊 Speaking",
      "Не удалось включить запись": "Could not start playback",
      "ИИ": "AI",
      "⚙ ИИ": "⚙ AI",
      "Перерисовать": "Redraw",
      "🔄 Перерисовать": "🔄 Redraw",
      "Скачать": "Download",
      "⬇ Скачать": "⬇ Download",
      "Свой Cloudflare": "Own Cloudflare",
      "☁ Свой Cloudflare": "☁ Own Cloudflare",
      "Свой CF ✓": "Own CF ✓",
      "☁ Свой CF ✓": "☁ Own CF ✓",
      "Слабые ИИ": "Light AI",
      "⚡ Слабые ИИ": "⚡ Light AI",
      "Слабые ИИ ✓": "Light AI ✓",
      "⚡ Слабые ИИ ✓": "⚡ Light AI ✓",
      "Алиса": "Alice",
      "Алиса, юный гид по Беларуси": "Alice, young guide to Belarus",
      "Алиса рассказывает об этом месте": "Alice is telling about this place",
      "Ученица гимназии № 2 города Минска имени О. В. Новицкого · юный гид": "Student of Minsk Gymnasium No. 2 named after O. V. Novitsky · young guide",
      "Привет! Я Алиса, ученица гимназии № 2 города Минска имени О. В. Новицкого и юный гид по Беларуси.": "Hello! I am Alice, a student of Minsk Gymnasium No. 2 named after O. V. Novitsky and your young guide to Belarus.",
      "Чат с Алисой": "Chat with Alice",
      "Сообщение Алисе": "Message to Alice",
      "Спроси о маршруте или месте…": "Ask about a route or place…",
      "Например: маршрут Минск — Несвиж": "For example: route Minsk — Nesvizh",
      "Подключить свой бесплатный Cloudflare Worker (10 000 Neurons/день)": "Connect your free Cloudflare Worker (10,000 Neurons/day)",
      "Временное переключение на слабые бесплатные модели (не Cloudflare) при исчерпании квот": "Temporary fallback to lightweight free models when quotas run out",
      "Алиса создаёт изображение…": "Alice is generating an image…",
      "Алиса ищет ответ…": "Alice is looking up the answer…",
      "Нажмите «Послушать рассказ», чтобы включить озвучку Алисы.": "Click \"Listen to Story\" to start Alice's narration.",
      "Готовлю живой рассказ…": "Preparing live narration…",
      "Алиса рассказывает о месте.": "Alice is narrating about this place.",
      "Рассказ завершён.": "Narration finished.",
      "Озвучка остановлена.": "Narration stopped.",
      "Не удалось озвучить запись.": "Could not play voice narration.",
      "Озвучка недоступна в этом браузере.": "Voice narration is unavailable in this browser.",
      "Твоя следующая находка": "Your Next Discovery",
      "У каждой башни есть история. У каждого путешественника — своя карта.": "Every tower holds a story. Every traveler draws their own map.",
      "Выбери место, изучи детали и придумай собственную легенду, опираясь на реальные факты и историю.": "Pick a landmark, explore its architecture, and craft your own journey from real history.",
      "Выбрать место ↑": "Choose a Landmark ↑",
      "Наш Telegram-бот": "Our Telegram Bot",
      "Продолжайте маршрут, сохраняйте избранные места и получайте напоминания о достопримечательностях в Telegram.": "Continue your trip, keep favorite places handy, and receive landmark reminders right in Telegram.",
      "📲 Войти в Telegram": "📲 Sign in with Telegram",
      "🔄 Синхронизировать": "🔄 Sync",
      "Синхронизирую…": "Syncing…",
      "Синхронизация завершена": "Sync complete",
      "О проекте": "About the Project",
      "Интерактивный веб-путеводитель разработан в рамках школьной исследовательской работы по архитектуре Беларуси. Минск, 2026.": "Interactive web guide created as a school research project on Belarusian architectural heritage. Minsk, 2026.",
      "«Путеводитель по Беларуси» · путеводитель по Беларуси": "Belarus Heritage Guide · Architecture & Landmarks",
      "Коллекция животных и исторических мест Беларуси.": "Collection of Belarusian wildlife companions and historic landmarks.",
      "Афиша событий": "Events Calendar",
      "Паспорт путешественника": "Traveler's Passport",
      "Квест по архитектуре": "Architecture Quest",
      "Выбор языка": "Choose Language",
      "Поиск языка…": "Search language…",
      "Основные языки": "Main Languages",
      "Другой": "More",
      "🌐 Другой ▾": "🌐 More ▾",
      "Минск": "Minsk",
      "Гродно": "Grodno",
      "Брест": "Brest",
      "Витебск": "Vitebsk",
      "Могилёв": "Mogilev",
      "Гомель": "Gomel",
      "Полоцк": "Polotsk",
      "Несвиж": "Nesvizh",
      "Мир": "Mir",
      "Пинск": "Pinsk",
      "Лида": "Lida",
      "Новогрудок": "Novogrudok",
      "Каменец": "Kamenets",
      "Ружаны": "Ruzhany",
      "Коссово": "Kossovo",
      "Гервяты": "Gervyaty",
      "Мирский замок": "Mir Castle",
      "Несвижский замок": "Nesvizh Castle",
      "Софийский собор в Полоцке": "Saint Sophia Cathedral in Polotsk",
      "Спасо-Евфросиниевский монастырь": "Saviour and Saint Euphrosyne Monastery",
      "Старый замок в Гродно": "Old Grodno Castle",
      "Коложская церковь": "Kalozha Church",
      "Костёл Святой Троицы в Гервятах": "Holy Trinity Church in Gervyaty",
      "Лидский замок": "Lida Castle",
      "Каменецкая башня": "Tower of Kamyanyets",
      "Дворец Пусловских в Коссово": "Kossovo Palace (Puslovsky Palace)",
      "Дворец Румянцевых и Паскевичей": "Rumyantsev-Paskevich Palace",
      "Ружанский дворцовый комплекс": "Ruzhany Palace Complex",
      "Красный Берег — усадьба Козел-Поклевских": "Krasny Bereg — Kozell-Poklevsky Manor",
      "Жиличский дворцовый комплекс": "Zhilichi Palace Complex",
      "Троицкое предместье": "Trinity Suburb",
      "Городская ратуша и центр": "Minsk City Hall & Upper Town",
      "Новогрудский замок": "Novogrudok Castle",
      "Настоящие дороги Беларуси": "Real Roads of Belarus",
      "Построй маршрут и открой места": "Build Your Route & Explore",
      "Лучший маршрут по Беларуси (Гранд-тур)": "Best Belarus Route (Grand Tour)",
      "🏆 Лучший маршрут по Беларуси (Гранд-тур)": "🏆 Best Belarus Route (Grand Tour)",
      "По этапам": "By Stops",
      "📅 По дням": "📅 By Days",
      "Начальная точка": "Starting Point",
      "Ближайшие ко мне": "Nearest to Me",
      "📍 Ближайшие ко мне": "📍 Nearest to Me",
      "Большое кольцо Восток — Север": "East & North Grand Loop",
      "Каменец — Коссово — Ружаны": "Kamenets — Kossovo — Ruzhany",
      "Яндекс Карты": "Yandex Maps",
      "Google Maps": "Google Maps",
      "Яндекс Карты ↗": "Yandex Maps ↗",
      "Google Maps ↗": "Google Maps ↗",
      "Открыть в Google Maps": "Open in Google Maps",
      "Начать маршрут в Яндекс Картах": "Open in Yandex Maps",
      "Открыть маршрут в Google Maps": "Open Route in Google Maps",
      "Часть 1 маршрута в Google Maps": "Route Part 1 in Google Maps",
      "Часть 2 маршрута в Google Maps": "Route Part 2 in Google Maps",
      "Выбор навигатора": "Map provider",
      "19 мест (старт + 18 ост.) · 1775 км · ~27 ч 48 мин": "19 landmarks (start + 18 stops) · 1775 km · ~27 h 48 min",
      "Выбор путеводителя · все 19 мест (старт + 18 ост.) · 6 областей · 1775 км (~27 ч 48 мин)": "Editor’s Choice · all 19 landmarks (start + 18 stops) · 6 regions · 1775 km (~27 h 48 min)",
      "Маршрут прокладывается по реальным автодорогам Беларуси с километражом и временем в пути по каждому переезду. Можно открыть навигацию в Яндекс Картах или Google Maps, а фото визита ИИ сопоставит с выбранным памятником.": "The route follows real roads in Belarus with distance and travel time for each leg. You can open navigation in Yandex Maps or Google Maps, and AI will verify your visit photo against the selected landmark.",
      "Интерактивная карта Беларуси": "Interactive map of Belarus",
      "Добавь остановку, чтобы открыть маршрут в Google Maps.": "Add a stop to open the route in Google Maps.",
      "Добавь остановку, чтобы открыть маршрут в Яндекс Картах.": "Add a stop to open the route in Yandex Maps.",
      "Остановка добавлена. Построй линию на карте или открой маршрут в Google Maps.": "Stop added. Draw the route on the map or open it in Google Maps.",
      "Остановка добавлена. Построй линию на карте или открой маршрут в Яндекс Картах.": "Stop added. Draw the route on the map or open it in Yandex Maps.",
    },
    pl: {
      "Голос: вкл": "Głos: włączony",
      "Голос: выкл": "Głos: wyłączony",
      "🔊 Голос: вкл": "🔊 Głos: włączony",
      "🔇 Голос: выкл": "🔇 Głos: wyłączony",
      "Алиса озвучивает ответы живым голосом автоматически": "Alicja automatycznie czyta odpowiedzi głosem",
      "Автоматическая озвучка ответов выключена": "Automatyczny lektor odpowiedzi wyłączony",
      "Озвучить": "Odsłuchaj",
      "🔊 Озвучить": "🔊 Odsłuchaj",
      "Озвучить ответ": "Odsłuchaj odpowiedź",
      "🔊 Озвучить ответ": "🔊 Odsłuchaj odpowiedź",
      "Остановить": "Zatrzymaj",
      "■ Остановить": "■ Zatrzymaj",
      "Стоп": "Stop",
      "⏹ Стоп": "⏹ Stop",
      "Послушать рассказ": "Posłuchaj opowieści",
      "▶ Послушать рассказ": "▶ Posłuchaj opowieści",
      "Пауза": "Pauza",
      "Ⅱ Пауза": "Ⅱ Pauza",
      "Включить голос": "Włącz głos",
      "▶ Включить голос": "▶ Włącz głos",
      "Голос…": "Głos…",
      "⏳ Голос…": "⏳ Głos…",
      "Готовлю…": "Przygotowuję…",
      "⏳ Готовлю…": "⏳ Przygotowuję…",
      "Озвучка идёт": "Czytam…",
      "🔊 Озвучка идёт": "🔊 Czytam…",
      "Не удалось включить запись": "Nie udało się włączyć odtwarzania",
      "ИИ": "SI",
      "⚙ ИИ": "⚙ SI",
      "Перерисовать": "Przerysuj",
      "🔄 Перерисовать": "🔄 Przerysuj",
      "Скачать": "Pobierz",
      "⬇ Скачать": "⬇ Pobierz",
      "Свой Cloudflare": "Własny Cloudflare",
      "☁ Свой Cloudflare": "☁ Własny Cloudflare",
      "Свой CF ✓": "Własny CF ✓",
      "☁ Свой CF ✓": "☁ Własny CF ✓",
      "Слабые ИИ": "Lekka SI",
      "⚡ Слабые ИИ": "⚡ Lekka SI",
      "Слабые ИИ ✓": "Lekka SI ✓",
      "⚡ Слабые ИИ ✓": "⚡ Lekka SI ✓",
      "Алиса · Юный гид": "Alicja · Młoda przewodniczka",
      "Алиса": "Alicja",
      "Свернуть гида": "Zwiń przewodniczkę",
      "Ученица гимназии № 2 города Минска имени О. В. Новицкого · юный гид": "Uczennica Gimnazjum nr 2 w Mińsku im. O. W. Nowickiego · młoda przewodniczka",
      "Привет! Я Алиса, ученица гимназии № 2 города Минска имени О. В. Новицкого и юный гид по Беларуси.": "Cześć! Jestem Alicja, uczennica Gimnazjum nr 2 w Mińsku im. O. W. Nowickiego i Twoja przewodniczka po Białorusi.",
      "Чат с Алисой": "Czat z Alicją",
      "Сообщение Алисе": "Wiadomość do Alicji",
      "Отправить": "Wyślij",
      "Спроси о маршруте или месте…": "Zapytaj o trasę lub zabytek…",
      "Например: маршрут Минск — Несвиж": "Na przykład: trasa Mińsk — Nieśwież",
      "Алиса создаёт изображение…": "Alicja tworzy obraz…",
      "Алиса ищет ответ…": "Alicja szuka odpowiedzi…",
      "Нажмите «Послушать рассказ», чтобы включить озвучку Алисы.": "Kliknij «Posłuchaj opowieści», aby włączyć głos Alicji.",
      "Готовлю живой рассказ…": "Przygotowuję opowieść…",
      "Алиса рассказывает о месте.": "Alicja opowiada o tym miejscu.",
      "Рассказ завершён.": "Opowieść zakończona.",
      "Озвучка остановлена.": "Odtwarzanie zatrzymane.",
      "Не удалось озвучить запись.": "Nie udało się odtworzyć głosu.",
      "Озвучка недоступна в этом браузере.": "Odtwarzanie głosu jest niedostępne w tej przeglądarce.",
      "Мир": "Mir",
      "Избранное": "Ulubione",
      "♡ Избранное": "♡ Ulubione",
      "Только избранное": "Tylko ulubione",
      "♥ Только избранное": "♥ Tylko ulubione",
      "В избранное": "Do ulubionych",
      "♡ В избранное": "♡ Do ulubionych",
      "В избранном": "W ulubionych",
      "♥ В избранном": "♥ W ulubionych",
      "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.": "Cześć! Mogę znaleźć informacje o zabytku, zaplanować trasę samochodową albo odpowiedzieć na pytanie.",
      "Думаю…": "Myślę…",
      "Ищу справку в интернете…": "Szukam informacji w internecie…",
      "Алиса подбирает сцену и создаёт изображение…": "Alicja dobiera scenę i tworzy obraz…",
      "Яндекс Карты": "Mapy Yandex",
      "Google Maps": "Google Maps",
      "Яндекс Карты ↗": "Mapy Yandex ↗",
      "Google Maps ↗": "Google Maps ↗",
      "Открыть в Google Maps": "Otwórz w Google Maps",
      "Начать маршрут в Яндекс Картах": "Otwórz w Mapach Yandex",
      "Открыть маршрут в Google Maps": "Otwórz trasę w Google Maps",
      "Часть 1 маршрута в Google Maps": "Część 1 trasy w Google Maps",
      "Часть 2 маршрута в Google Maps": "Część 2 trasy w Google Maps",
      "Выбор навигатора": "Wybór nawigacji",
      "19 мест (старт + 18 ост.) · 1775 км · ~27 ч 48 мин": "19 miejsc (start + 18 przyst.) · 1775 km · ~27 godz. 48 min",
      "Выбор путеводителя · все 19 мест (старт + 18 ост.) · 6 областей · 1775 км (~27 ч 48 мин)": "Wybór przewodnika · wszystkie 19 miejsc (start + 18 przyst.) · 6 obwodów · 1775 km (~27 godz. 48 min)",
      "Маршрут прокладывается по реальным автодорогам Беларуси с километражом и временем в пути по каждому переезду. Можно открыть навигацию в Яндекс Картах или Google Maps, а фото визита ИИ сопоставит с выбранным памятником.": "Trasa jest wytyczana po prawdziwych drogach Białorusi z dystansem i czasem przejazdu dla każdego odcinka. Nawigację można otworzyć w Mapach Yandex lub Google Maps, a SI porówna zdjęcie z wybranym zabytkiem.",
      "Интерактивная карта Беларуси": "Interaktywna mapa Białorusi",
      "Добавь остановку, чтобы открыть маршрут в Google Maps.": "Dodaj przystanek, aby otworzyć trasę w Google Maps.",
      "Добавь остановку, чтобы открыть маршрут в Яндекс Картах.": "Dodaj przystanek, aby otworzyć trasę w Mapach Yandex.",
      "Остановка добавлена. Построй линию на карте или открой маршрут в Google Maps.": "Dodano przystanek. Wyznacz trasę na mapie lub otwórz ją w Google Maps.",
      "Остановка добавлена. Построй линию на карте или открой маршрут в Яндекс Картах.": "Dodano przystanek. Wyznacz trasę na mapie lub otwórz ją w Mapach Yandex.",
    },
    it: {
      "Голос: вкл": "Voce: attiva",
      "Голос: выкл": "Voce: disattivata",
      "🔊 Голос: вкл": "🔊 Voce: attiva",
      "🔇 Голос: выкл": "🔇 Voce: disattivata",
      "Алиса озвучивает ответы живым голосом автоматически": "Alice legge automaticamente le risposte ad alta voce",
      "Автоматическая озвучка ответов выключена": "La lettura automatica delle risposte è disattivata",
      "Озвучить": "Ascolta",
      "🔊 Озвучить": "🔊 Ascolta",
      "Озвучить ответ": "Ascolta la risposta",
      "🔊 Озвучить ответ": "🔊 Ascolta la risposta",
      "Остановить": "Ferma",
      "■ Остановить": "■ Ferma",
      "Стоп": "Stop",
      "⏹ Стоп": "⏹ Stop",
      "Послушать рассказ": "Ascolta la storia",
      "▶ Послушать рассказ": "▶ Ascolta la storia",
      "Пауза": "Pausa",
      "Ⅱ Пауза": "Ⅱ Pausa",
      "Включить голос": "Attiva la voce",
      "▶ Включить голос": "▶ Attiva la voce",
      "Голос…": "Voce…",
      "⏳ Голос…": "⏳ Voce…",
      "Готовлю…": "Preparo…",
      "⏳ Готовлю…": "⏳ Preparo…",
      "Озвучка идёт": "In riproduzione",
      "🔊 Озвучка идёт": "🔊 In riproduzione",
      "Не удалось включить запись": "Impossibile avviare la riproduzione",
      "ИИ": "IA",
      "⚙ ИИ": "⚙ IA",
      "Перерисовать": "Ridisegna",
      "🔄 Перерисовать": "🔄 Ridisegna",
      "Скачать": "Scarica",
      "⬇ Скачать": "⬇ Scarica",
      "Свой Cloudflare": "Cloudflare personale",
      "☁ Свой Cloudflare": "☁ Cloudflare personale",
      "Свой CF ✓": "CF personale ✓",
      "☁ Свой CF ✓": "☁ CF personale ✓",
      "Слабые ИИ": "IA leggera",
      "⚡ Слабые ИИ": "⚡ IA leggera",
      "Слабые ИИ ✓": "IA leggera ✓",
      "⚡ Слабые ИИ ✓": "⚡ IA leggera ✓",
      "Алиса · Юный гид": "Alice · Giovane guida",
      "Алиса": "Alice",
      "Свернуть гида": "Riduci la guida",
      "Ученица гимназии № 2 города Минска имени О. В. Новицкого · юный гид": "Studentessa del Ginnasio n. 2 di Minsk intitolato a O. V. Novitsky · giovane guida",
      "Привет! Я Алиса, ученица гимназии № 2 города Минска имени О. В. Новицкого и юный гид по Беларуси.": "Ciao! Sono Alice, studentessa del Ginnasio n. 2 di Minsk intitolato a O. V. Novitsky e giovane guida della Bielorussia.",
      "Чат с Алисой": "Chat con Alice",
      "Сообщение Алисе": "Messaggio per Alice",
      "Отправить": "Invia",
      "Спроси о маршруте или месте…": "Chiedi un percorso o un luogo…",
      "Например: маршрут Минск — Несвиж": "Ad esempio: percorso Minsk — Njasviž",
      "Подключить свой бесплатный Cloudflare Worker (10 000 Neurons/день)": "Collega il tuo Cloudflare Worker gratuito (10.000 Neurons/giorno)",
      "Временное переключение на слабые бесплатные модели (не Cloudflare) при исчерпании квот": "Passaggio temporaneo ai modelli leggeri gratuiti quando le quote si esauriscono",
      "Алиса создаёт изображение…": "Alice sta creando l'immagine…",
      "Алиса ищет ответ…": "Alice sta cercando la risposta…",
      "Нажмите «Послушать рассказ», чтобы включить озвучку Алисы.": "Premi «Ascolta la storia» per avviare la voce di Alice.",
      "Готовлю живой рассказ…": "Preparo la narrazione…",
      "Алиса рассказывает о месте.": "Alice sta raccontando questo luogo.",
      "Рассказ завершён.": "Racconto terminato.",
      "Озвучка остановлена.": "Riproduzione interrotta.",
      "Не удалось озвучить запись.": "Impossibile riprodurre la voce.",
      "Озвучка недоступна в этом браузере.": "Sintesi vocale non disponibile in questo browser.",
      "Избранное": "Preferiti",
      "♡ Избранное": "♡ Preferiti",
      "Только избранное": "Solo preferiti",
      "♥ Только избранное": "♥ Solo preferiti",
      "В избранное": "Aggiungi ai preferiti",
      "♡ В избранное": "♡ Aggiungi ai preferiti",
      "В избранном": "Nei preferiti",
      "♥ В избранном": "♥ Nei preferiti",
      "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.": "Ciao! Posso trovare informazioni su un luogo, creare un itinerario in auto o rispondere a una domanda.",
      "Думаю…": "Sto pensando…",
      "Ищу справку в интернете…": "Cerco informazioni online…",
      "Алиса подбирает сцену и создаёт изображение…": "Alice sta scegliendo la scena e creando l'immagine…",
      "Мир": "Mir",
      "Яндекс Карты": "Yandex Maps",
      "Google Maps": "Google Maps",
      "Открыть в Google Maps": "Apri in Google Maps",
      "Открыть в Яндекс Картах": "Apri in Yandex Maps",
      "Начать маршрут в Яндекс Картах": "Apri in Yandex Maps",
      "Открыть маршрут в Google Maps": "Apri percorso in Google Maps",
      "Часть 1 маршрута в Google Maps": "Parte 1 del percorso in Google Maps",
      "Часть 2 маршрута в Google Maps": "Parte 2 del percorso in Google Maps",
      "Выбор навигатора": "Scelta del navigatore",
    },
    de: {
      "Голос: вкл": "Stimme: ein",
      "Голос: выкл": "Stimme: aus",
      "🔊 Голос: вкл": "🔊 Stimme: ein",
      "🔇 Голос: выкл": "🔇 Stimme: aus",
      "Алиса озвучивает ответы живым голосом автоматически": "Alice liest Antworten automatisch laut vor",
      "Автоматическая озвучка ответов выключена": "Automatische Sprachausgabe ist aus",
      "Озвучить": "Vorlesen",
      "🔊 Озвучить": "🔊 Vorlesen",
      "Озвучить ответ": "Antwort vorlesen",
      "🔊 Озвучить ответ": "🔊 Antwort vorlesen",
      "Остановить": "Stopp",
      "■ Остановить": "■ Stopp",
      "Стоп": "Stopp",
      "⏹ Стоп": "⏹ Stopp",
      "Послушать рассказ": "Geschichte anhören",
      "▶ Послушать рассказ": "▶ Geschichte anhören",
      "Пауза": "Pause",
      "Ⅱ Пауза": "Ⅱ Pause",
      "Включить голос": "Stimme aktivieren",
      "▶ Включить голос": "▶ Stimme aktivieren",
      "Голос…": "Stimme…",
      "⏳ Голос…": "⏳ Stimme…",
      "Готовлю…": "Bereite vor…",
      "⏳ Готовлю…": "⏳ Bereite vor…",
      "Озвучка идёт": "Spricht…",
      "🔊 Озвучка идёт": "🔊 Spricht…",
      "Не удалось включить запись": "Wiedergabe fehlgeschlagen",
      "ИИ": "KI",
      "⚙ ИИ": "⚙ KI",
      "Перерисовать": "Neu zeichnen",
      "🔄 Перерисовать": "🔄 Neu zeichnen",
      "Скачать": "Herunterladen",
      "⬇ Скачать": "⬇ Herunterladen",
      "Свой Cloudflare": "Eigener Cloudflare",
      "☁ Свой Cloudflare": "☁ Eigener Cloudflare",
      "Свой CF ✓": "Eigener CF ✓",
      "☁ Свой CF ✓": "☁ Eigener CF ✓",
      "Слабые ИИ": "Leichte KI",
      "⚡ Слабые ИИ": "⚡ Leichte KI",
      "Слабые ИИ ✓": "Leichte KI ✓",
      "⚡ Слабые ИИ ✓": "⚡ Leichte KI ✓",
      "Алиса · Юный гид": "Alice · Junge Führerin",
      "Алиса": "Alice",
      "Свернуть гида": "Führerin einklappen",
      "Отправить": "Senden",
      "Алиса создаёт изображение…": "Alice erstellt ein Bild…",
      "Алиса ищет ответ…": "Alice sucht eine Antwort…",
      "Нажмите «Послушать рассказ», чтобы включить озвучку Алисы.": "Klicken Sie auf «Geschichte anhören», um die Sprachausgabe zu starten.",
      "Готовлю живой рассказ…": "Sprachausgabe wird vorbereitet…",
      "Алиса рассказывает о месте.": "Alice erzählt über diesen Ort.",
      "Рассказ завершён.": "Erzählung beendet.",
      "Озвучка остановлена.": "Sprachausgabe gestoppt.",
      "Не удалось озвучить запись.": "Sprachausgabe konnte nicht gestartet werden.",
      "Озвучка недоступна в этом браузере.": "Sprachausgabe in diesem Browser nicht verfügbar.",
      "Избранное": "Favoriten",
      "♡ Избранное": "♡ Favoriten",
      "Только избранное": "Nur Favoriten",
      "♥ Только избранное": "♥ Nur Favoriten",
      "В избранное": "Zu Favoriten",
      "♡ В избранное": "♡ Zu Favoriten",
      "В избранном": "In Favoriten",
      "♥ В избранном": "♥ In Favoriten",
      "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.": "Hallo! Ich kann Fakten über einen Ort finden, eine Autoroute planen oder deine Frage beantworten.",
      "Думаю…": "Ich denke nach…",
      "Ищу справку в интернете…": "Ich suche online nach Informationen…",
      "Алиса подбирает сцену и создаёт изображение…": "Alice wählt die Szene und erstellt das Bild…",
      "Яндекс Карты": "Yandex Maps",
      "Google Maps": "Google Maps",
      "Открыть в Google Maps": "In Google Maps öffnen",
      "Открыть в Яндекс Картах": "In Yandex Maps öffnen",
      "Начать маршрут в Яндекс Картах": "In Yandex Maps öffnen",
      "Открыть маршрут в Google Maps": "Route in Google Maps öffnen",
      "Часть 1 маршрута в Google Maps": "Teil 1 der Route in Google Maps",
      "Часть 2 маршрута в Google Maps": "Teil 2 der Route in Google Maps",
      "Выбор навигатора": "Navi-Auswahl",
      "Спроси о маршруте или месте…": "Frag nach Route oder Ort…",
    },
    fr: {
      "Голос: вкл": "Voix : activée",
      "Голос: выкл": "Voix : désactivée",
      "🔊 Голос: вкл": "🔊 Voix : activée",
      "🔇 Голос: выкл": "🔇 Voix : désactivée",
      "Алиса озвучивает ответы живым голосом автоматически": "Alice lit automatiquement les réponses à haute voix",
      "Автоматическая озвучка ответов выключена": "La lecture vocale automatique est désactivée",
      "Озвучить": "Écouter",
      "🔊 Озвучить": "🔊 Écouter",
      "Озвучить ответ": "Écouter la réponse",
      "🔊 Озвучить ответ": "🔊 Écouter la réponse",
      "Остановить": "Arrêter",
      "■ Остановить": "■ Arrêter",
      "Стоп": "Stop",
      "⏹ Стоп": "⏹ Stop",
      "Послушать рассказ": "Écouter le récit",
      "▶ Послушать рассказ": "▶ Écouter le récit",
      "Пауза": "Pause",
      "Ⅱ Пауза": "Ⅱ Pause",
      "Включить голос": "Activer la voix",
      "▶ Включить голос": "▶ Activer la voix",
      "Голос…": "Voix…",
      "⏳ Голос…": "⏳ Voix…",
      "Готовлю…": "Préparation…",
      "⏳ Готовлю…": "⏳ Préparation…",
      "Озвучка идёт": "Lecture…",
      "🔊 Озвучка идёт": "🔊 Lecture…",
      "Не удалось включить запись": "Impossible de lancer l'audio",
      "ИИ": "IA",
      "⚙ ИИ": "⚙ IA",
      "Перерисовать": "Redessiner",
      "🔄 Перерисовать": "🔄 Redessiner",
      "Скачать": "Télécharger",
      "⬇ Скачать": "⬇ Télécharger",
      "Свой Cloudflare": "Cloudflare perso",
      "☁ Свой Cloudflare": "☁ Cloudflare perso",
      "Свой CF ✓": "CF perso ✓",
      "☁ Свой CF ✓": "☁ CF perso ✓",
      "Слабые ИИ": "IA légère",
      "⚡ Слабые ИИ": "⚡ IA légère",
      "Слабые ИИ ✓": "IA légère ✓",
      "⚡ Слабые ИИ ✓": "⚡ IA légère ✓",
      "Алиса · Юный гид": "Alice · Jeune guide",
      "Алиса": "Alice",
      "Свернуть гида": "Réduire le guide",
      "Отправить": "Envoyer",
      "Алиса создаёт изображение…": "Alice crée l'image…",
      "Алиса ищет ответ…": "Alice cherche la réponse…",
      "Нажмите «Послушать рассказ», чтобы включить озвучку Алисы.": "Cliquez sur «Écouter le récit» pour lancer la voix d'Alice.",
      "Готовлю живой рассказ…": "Préparation de la voix…",
      "Алиса рассказывает о месте.": "Alice raconte ce lieu.",
      "Рассказ завершён.": "Récit terminé.",
      "Озвучка остановлена.": "Lecture arrêtée.",
      "Не удалось озвучить запись.": "Impossible de lire le récit.",
      "Озвучка недоступна в этом браузере.": "Synthèse vocale indisponible dans ce navigateur.",
      "Избранное": "Favoris",
      "♡ Избранное": "♡ Favoris",
      "Только избранное": "Favoris uniquement",
      "♥ Только избранное": "♥ Favoris uniquement",
      "В избранное": "Ajouter aux favoris",
      "♡ В избранное": "♡ Ajouter aux favoris",
      "В избранном": "Dans les favoris",
      "♥ В избранном": "♥ Dans les favoris",
      "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.": "Bonjour ! Je peux trouver des informations sur un lieu, tracer un itinéraire ou répondre à votre question.",
      "Думаю…": "Je réfléchis…",
      "Ищу справку в интернете…": "Je cherche des informations en ligne…",
      "Алиса подбирает сцену и создаёт изображение…": "Alice choisit la scène et crée l'image…",
      "Яндекс Карты": "Yandex Maps",
      "Google Maps": "Google Maps",
      "Открыть в Google Maps": "Ouvrir dans Google Maps",
      "Открыть в Яндекс Картах": "Ouvrir dans Yandex Maps",
      "Начать маршрут в Яндекс Картах": "Ouvrir dans Yandex Maps",
      "Открыть маршрут в Google Maps": "Ouvrir l'itinéraire dans Google Maps",
      "Часть 1 маршрута в Google Maps": "Partie 1 de l'itinéraire dans Google Maps",
      "Часть 2 маршрута в Google Maps": "Partie 2 de l'itinéraire dans Google Maps",
      "Выбор навигатора": "Choix du GPS",
      "Спроси о маршруте или месте…": "Demande un itinéraire ou un lieu…",
    },
    es: {
      "Голос: вкл": "Voz: activada",
      "Голос: выкл": "Voz: desactivada",
      "🔊 Голос: вкл": "🔊 Voz: activada",
      "🔇 Голос: выкл": "🔇 Voz: desactivada",
      "Алиса озвучивает ответы живым голосом автоматически": "Alicia lee las respuestas en voz alta automáticamente",
      "Автоматическая озвучка ответов выключена": "La narración automática está desactivada",
      "Озвучить": "Escuchar",
      "🔊 Озвучить": "🔊 Escuchar",
      "Озвучить ответ": "Escuchar respuesta",
      "🔊 Озвучить ответ": "🔊 Escuchar respuesta",
      "Остановить": "Detener",
      "■ Остановить": "■ Detener",
      "Стоп": "Detener",
      "⏹ Стоп": "⏹ Detener",
      "Послушать рассказ": "Escuchar historia",
      "▶ Послушать рассказ": "▶ Escuchar historia",
      "Пауза": "Pausa",
      "Ⅱ Пауза": "Ⅱ Pausa",
      "Включить голос": "Activar voz",
      "▶ Включить голос": "▶ Activar voz",
      "Голос…": "Voz…",
      "⏳ Голос…": "⏳ Voz…",
      "Готовлю…": "Preparando…",
      "⏳ Готовлю…": "⏳ Preparando…",
      "Озвучка идёт": "Hablando",
      "🔊 Озвучка идёт": "🔊 Hablando",
      "Не удалось включить запись": "No se pudo reproducir el audio",
      "ИИ": "IA",
      "⚙ ИИ": "⚙ IA",
      "Перерисовать": "Redibujar",
      "🔄 Перерисовать": "🔄 Redibujar",
      "Скачать": "Descargar",
      "⬇ Скачать": "⬇ Descargar",
      "Свой Cloudflare": "Cloudflare propio",
      "☁ Свой Cloudflare": "☁ Cloudflare propio",
      "Свой CF ✓": "CF propio ✓",
      "☁ Свой CF ✓": "☁ CF propio ✓",
      "Слабые ИИ": "IA ligera",
      "⚡ Слабые ИИ": "⚡ IA ligera",
      "Слабые ИИ ✓": "IA ligera ✓",
      "⚡ Слабые ИИ ✓": "⚡ IA ligera ✓",
      "Алиса · Юный гид": "Alicia · Joven guía",
      "Алиса": "Alicia",
      "Свернуть гида": "Ocultar guía",
      "Отправить": "Enviar",
      "Спроси о маршруте или месте…": "Pregunta sobre ruta o lugar…",
      "Алиса создаёт изображение…": "Alicia está creando la imagen…",
      "Алиса ищет ответ…": "Alicia está buscando la respuesta…",
      "Нажмите «Послушать рассказ», чтобы включить озвучку Алисы.": "Pulsa «Escuchar historia» para activar la voz de Alicia.",
      "Готовлю живой рассказ…": "Preparando la narración…",
      "Алиса рассказывает о месте.": "Alicia está contando la historia del lugar.",
      "Рассказ завершён.": "Narración finalizada.",
      "Озвучка остановлена.": "Narración detenida.",
      "Не удалось озвучить запись.": "No se pudo reproducir la narración.",
      "Озвучка недоступна в этом браузере.": "La narración por voz no está disponible en este navegador.",
      "Избранное": "Favoritos",
      "♡ Избранное": "♡ Favoritos",
      "Только избранное": "Solo favoritos",
      "♥ Только избранное": "♥ Solo favoritos",
      "В избранное": "Guardar en favoritos",
      "♡ В избранное": "♡ Guardar en favoritos",
      "В избранном": "En favoritos",
      "♥ В избранном": "♥ En favoritos",
      "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.": "¡Hola! Puedo buscar datos sobre un lugar, crear una ruta en coche o responder a tu pregunta.",
      "Думаю…": "Pensando…",
      "Ищу справку в интернете…": "Buscando información en internet…",
      "Алиса подбирает сцену и создаёт изображение…": "Alicia está preparando la escena y creando la imagen…",
      "Яндекс Карты": "Yandex Maps",
      "Google Maps": "Google Maps",
      "Открыть в Google Maps": "Abrir en Google Maps",
      "Открыть в Яндекс Картах": "Abrir en Yandex Maps",
      "Начать маршрут в Яндекс Картах": "Abrir en Yandex Maps",
      "Открыть маршрут в Google Maps": "Abrir ruta en Google Maps",
      "Часть 1 маршрута в Google Maps": "Parte 1 de la ruta en Google Maps",
      "Часть 2 маршрута в Google Maps": "Parte 2 de la ruta en Google Maps",
      "Выбор навигатора": "Selector de mapa",
    },
  };

  const hostGlobal = typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : null;
  let builtinDictsMerged = false;
  let builtinDictsPromise = null;
  function mergeBuiltinDicts() {
    if (builtinDictsMerged) return;
    if (hostGlobal && hostGlobal.__BELARUS_BUILTIN_I18N && typeof hostGlobal.__BELARUS_BUILTIN_I18N === "object") {
      for (const [langCode, dictObj] of Object.entries(hostGlobal.__BELARUS_BUILTIN_I18N)) {
        if (!dictObj || typeof dictObj !== "object") continue;
        BUILTIN_TRANSLATIONS[langCode] = {
          ...dictObj,
          ...(BUILTIN_TRANSLATIONS[langCode] || {}),
        };
      }
      builtinDictsMerged = true;
    }
  }
  mergeBuiltinDicts();

  function ensureBuiltinDicts() {
    mergeBuiltinDicts();
    if (builtinDictsMerged) return Promise.resolve();
    if (builtinDictsPromise) return builtinDictsPromise;
    if (typeof document === "undefined") return Promise.resolve();
    builtinDictsPromise = new Promise((resolve) => {
      const existing = document.querySelector('script[data-belarus-i18n-dicts="1"]');
      if (existing) {
        existing.addEventListener("load", () => { mergeBuiltinDicts(); resolve(); }, { once: true });
        existing.addEventListener("error", () => resolve(), { once: true });
        return;
      }
      const script = document.createElement("script");
      script.src = "i18n-dicts.js?v=20261215-1";
      script.async = true;
      script.dataset.belarusI18nDicts = "1";
      script.onload = () => { mergeBuiltinDicts(); resolve(); };
      script.onerror = () => resolve();
      document.head.appendChild(script);
    });
    return builtinDictsPromise;
  }

  const ORIG_TEXT_NODE = typeof WeakMap === "function" ? new WeakMap() : new Map();
  const LAST_WRITTEN_TEXT = typeof WeakMap === "function" ? new WeakMap() : new Map();
  const TRACKED_NODES = new Set();
  const TRACKED_ATTR_ELEMENTS = new Set();

  let currentLang = "ru";
  let translateTimer = null;
  let syncRafId = 0;
  let activeLangGeneration = 0;
  let activeFetchCount = 0;
  let isTranslatingNow = false;
  let observer = null;
  let inDomApply = false;
  const memoryPhraseCache = new Map();
  const attemptCountByLang = new Map();
  const inFlightByLang = new Map();
  const activeTranslateControllers = new Set();

  function abortActiveTranslateRequests() {
    for (const ctrl of Array.from(activeTranslateControllers)) {
      activeTranslateControllers.delete(ctrl);
      try {
        ctrl.abort();
      } catch {}
    }
  }

  function getLanguageMeta(code) {
    const clean = String(code || "ru").trim();
    const base = clean.split("-")[0].toLowerCase();
    if (base === "uk") return PRIMARY_LANGUAGES[0];
    return (
      WORLD_LANGUAGES.find((l) => l.code.toLowerCase() === clean.toLowerCase()) ||
      WORLD_LANGUAGES.find((l) => l.code.split("-")[0].toLowerCase() === base) ||
      PRIMARY_LANGUAGES[0]
    );
  }

  function filterLanguages(query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return WORLD_LANGUAGES.slice();
    return WORLD_LANGUAGES.filter((l) => {
      return (
        l.code.toLowerCase().includes(q) ||
        l.nativeName.toLowerCase().includes(q) ||
        l.ruName.toLowerCase().includes(q) ||
        l.enName.toLowerCase().includes(q)
      );
    });
  }

  function getPhraseMap(lang) {
    if (!memoryPhraseCache.has(lang)) {
      const m = new Map();
      try {
        if (typeof localStorage !== "undefined") {
          const raw = localStorage.getItem(CACHE_PREFIX + lang);
          if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") {
              for (const [k, v] of Object.entries(parsed)) {
                if (typeof v === "string" && v) m.set(k, v);
              }
            }
          }
        }
      } catch {}
      memoryPhraseCache.set(lang, m);
    }
    return memoryPhraseCache.get(lang);
  }

  function savePhraseMap(lang) {
    const m = memoryPhraseCache.get(lang);
    if (!m || typeof localStorage === "undefined") return;
    try {
      const obj = {};
      const entries = Array.from(m.entries()).slice(-MAX_CACHE_ENTRIES_PER_LANG);
      for (const [k, v] of entries) obj[k] = v;
      localStorage.setItem(CACHE_PREFIX + lang, JSON.stringify(obj));
    } catch {}
  }

  function hasCyrillic(str) {
    return /[\u0400-\u04FF]/.test(String(str || ""));
  }

  function shouldSkipText(raw) {
    const s = String(raw || "").trim();
    if (!s || s.length < 2) return true;
    if (/^[\d\s.,:;!?+\-–—/*%№•·()[\]{}<>@#$^&=|_~\\]+$/.test(s)) return true;
    if (/^(https?:\/\/|tg_|room_|sync_)/i.test(s)) return true;
    return false;
  }

  function translateTextSync(raw, targetLang = currentLang) {
    const str = String(raw ?? "");
    if (!targetLang || targetLang === "ru") return str;
    const trimmed = str.trim();
    if (!trimmed) return str;
    const normalized = trimmed.replace(/\s+/g, " ");

    const startIdx = str.indexOf(trimmed);
    const lead = startIdx >= 0 ? str.slice(0, startIdx) : "";
    const tail = startIdx >= 0 ? str.slice(startIdx + trimmed.length) : "";

    const builtin = BUILTIN_TRANSLATIONS[targetLang] || BUILTIN_TRANSLATIONS[targetLang.split("-")[0]];
    if (builtin) {
      const hit = builtin[trimmed] || builtin[normalized];
      if (hit) return lead + hit + tail;
    }

    const cache = getPhraseMap(targetLang);
    const cachedHit = cache.get(trimmed) || cache.get(normalized);
    if (cachedHit) {
      return lead + cachedHit + tail;
    }

    return null;
  }

  function shouldIgnoreElement(el) {
    if (!el || el.nodeType !== 1) return true;
    if (el === document.documentElement || el === document.body) return true;
    const tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "CODE" || tag === "PRE" || tag === "FONT") {
      return true;
    }
    if (el.closest?.("[data-no-translate], [data-localized-control], .lang-switcher-root, .lang-picker-backdrop, .bot-sync-code-chip, #place-enhancements-host, .archive-compare-stage, #ais-export-drawer, .ais-export-backdrop, .ais-export-tab, .icon, .offline-marker-icon, .seal, .oblast-stamp-seal, [hidden], font, .VIpgJd-yAWneB-L7lbkb")) {
      return true;
    }
    const noTransAncestor = el.closest?.('[translate="no"], .notranslate');
    if (noTransAncestor && noTransAncestor !== document.documentElement && noTransAncestor !== document.body) {
      return true;
    }
    // Let guide.js chat manager handle guide-chat-log messages with full sentences and cached translations
    if (el.closest?.(".guide-chat-log")) {
      return true;
    }
    return false;
  }

  function collectTranslatableNodes(rootEl) {
    if (typeof document === "undefined" || !rootEl) return { textNodes: [], attrItems: [] };
    const textNodes = [];
    const attrItems = [];

    const walker = document.createTreeWalker(rootEl, 5 /* SHOW_ELEMENT | SHOW_TEXT */);
    let node = walker.currentNode;
    while (node) {
      if (node.nodeType === 1) {
        const el = node;
        if (!shouldIgnoreElement(el)) {
          const attrs = el.tagName === "OPTGROUP" ? ["placeholder", "title", "aria-label", "label"] : ["placeholder", "title", "aria-label", "alt"];
          for (const attr of attrs) {
            const val = el.getAttribute?.(attr);
            if (!val || shouldSkipText(val)) continue;
            const origKey = `i18nOrig${attr.replace(/(^|-)([a-z])/g, (_, _d, ch) => ch.toUpperCase())}`;
            if (!el.dataset[origKey]) {
              el.dataset[origKey] = val;
            } else {
              const lastAttrKey = `${origKey}Written`;
              if (el.dataset[lastAttrKey] !== undefined && val !== el.dataset[lastAttrKey] && val !== el.dataset[origKey]) {
                el.dataset[origKey] = val;
              }
            }
            TRACKED_ATTR_ELEMENTS.add(el);
            attrItems.push({ el, attr, origKey, orig: el.dataset[origKey] });
          }
          if (el.tagName === "INPUT" && /^(button|submit|reset)$/i.test(el.type || "")) {
            const val = el.value;
            if (val && !shouldSkipText(val)) {
              const origKey = "i18nOrigInputValue";
              if (!el.dataset[origKey]) {
                el.dataset[origKey] = val;
              } else {
                const lastKey = "i18nOrigInputValueWritten";
                if (el.dataset[lastKey] !== undefined && val !== el.dataset[lastKey] && val !== el.dataset[origKey]) {
                  el.dataset[origKey] = val;
                }
              }
              TRACKED_ATTR_ELEMENTS.add(el);
              attrItems.push({ el, attr: "__value__", origKey, orig: el.dataset[origKey] });
            }
          }
        }
      } else if (node.nodeType === 3) {
        const parent = node.parentElement;
        if (parent && parent.tagName !== "TEXTAREA" && !shouldIgnoreElement(parent)) {
          const val = node.nodeValue || "";
          if (!shouldSkipText(val)) {
            if (!ORIG_TEXT_NODE.has(node)) {
              ORIG_TEXT_NODE.set(node, val);
            } else {
              const written = LAST_WRITTEN_TEXT.get(node);
              if (written !== undefined && val !== written && val !== ORIG_TEXT_NODE.get(node)) {
                ORIG_TEXT_NODE.set(node, val);
              }
            }
            TRACKED_NODES.add(node);
            textNodes.push({ node, orig: ORIG_TEXT_NODE.get(node) });
          }
        }
      }
      node = walker.nextNode();
    }
    return { textNodes, attrItems };
  }

  function isCyrillicTargetLanguage(lang) {
    const base = String(lang || "ru").split("-")[0].toLowerCase();
    return ["ru", "be", "bg", "sr", "mk", "kk", "ky", "tg", "mn", "tt"].includes(base);
  }

  let browserGtxBlockedUntil = 0;
  let myMemoryBlockedUntil = 0;

  function parseTaggedLines(rawText, count) {
    const out = new Array(count).fill("");
    const str = String(rawText || "").replace(/\r\n/g, "\n").trim();
    if (!str) return out;
    const markerRe = /###\s*(\d+)\s*###\s*/g;
    const hits = [];
    let m;
    while ((m = markerRe.exec(str)) !== null) {
      hits.push({ idx: Number(m[1]) - 1, start: m.index + m[0].length, rawStart: m.index });
    }
    if (hits.length > 0) {
      for (let i = 0; i < hits.length; i += 1) {
        const h = hits[i];
        if (h.idx < 0 || h.idx >= count) continue;
        const end = i + 1 < hits.length ? hits[i + 1].rawStart : str.length;
        const val = str.slice(h.start, end).replace(/^[\s"«»]+|[\s"«»]+$/g, "").trim();
        if (val && !out[h.idx]) out[h.idx] = val;
      }
      return out;
    }
    if (count === 1) {
      out[0] = str.replace(/^###\s*1\s*###\s*/i, "").trim();
    }
    return out;
  }

  function acceptTranslation(src, dst, targetLang) {
    const cleanDst = String(dst || "").trim();
    const cleanSrc = String(src || "").trim();
    if (
      !cleanDst ||
      /\[\[\[S\s*9\]\]\]/i.test(cleanDst) ||
      /\[\[\[|\]\]\]|###\s*\d+\s*###/.test(cleanDst)
    ) {
      return "";
    }

    const base = String(targetLang || "ru").split("-")[0].toLowerCase();
    if (base === "be" && /[їєґЇЄҐ]/.test(cleanDst)) {
      return "";
    }
    const isCyrTarget = isCyrillicTargetLanguage(targetLang);
    if (!isCyrTarget && hasCyrillic(cleanDst) && /[а-яё]{3,}/i.test(cleanDst)) {
      return "";
    }

    if (!isCyrTarget && cleanDst.toLowerCase() === cleanSrc.toLowerCase() && hasCyrillic(cleanSrc)) {
      return "";
    }
    if (isCyrTarget && hasCyrillic(cleanSrc) && !hasCyrillic(cleanDst)) {
      return "";
    }
    if (base === "ru" && !hasCyrillic(cleanSrc) && !hasCyrillic(cleanDst) && cleanDst.toLowerCase() === cleanSrc.toLowerCase()) {
      return "";
    }
    return cleanDst;
  }

  async function runPool(items, concurrency, worker) {
    const list = Array.from(items || []);
    let cursor = 0;
    const runners = Array.from({ length: Math.min(concurrency, Math.max(1, list.length)) }, async () => {
      while (cursor < list.length) {
        const idx = cursor++;
        await worker(list[idx], idx);
      }
    });
    await Promise.all(runners);
  }

  async function translateBatchViaGoogleGtx(texts, targetLang, fetchFn, sourceLang = "", onBatch = null) {
    const out = new Map();
    if (!texts.length || typeof fetchFn !== "function" || Date.now() < browserGtxBlockedUntil) return out;
    const gtxTarget = targetLang === "tl" ? "fil" : targetLang;
    const resolvedSrc = String(sourceLang || (String(targetLang || "").split("-")[0].toLowerCase() === "ru" ? "auto" : "ru")).trim() || "auto";
    const gtxSource = resolvedSrc === "tl" ? "fil" : resolvedSrc;
    const SEP = "\n[[[S9]]]\n";
    const chunks = [];
    let current = [];
    let chars = 0;
    for (const t of texts) {
      const normalized = String(t || "").replace(/\s+/g, " ").trim();
      if (!normalized) continue;
      if (current.length && (chars + normalized.length > 1550 || current.length >= 20)) {
        chunks.push(current);
        current = [];
        chars = 0;
      }
      current.push(normalized);
      chars += normalized.length + SEP.length;
    }
    if (current.length) chunks.push(current);

    const singleQueue = [];
    // Never hit clients5.google.com directly from a browser origin: it never sends CORS headers
    // and floods DevTools with net::ERR_FAILED errors on GitHub Pages.
    let clients5Blocked = true;

    await runPool(chunks, 7, async (chunk) => {
      if (Date.now() < browserGtxBlockedUntil) {
        singleQueue.push(...chunk);
        return;
      }
      const chunkMap = new Map();
      if (!clients5Blocked) {
        try {
          const ctrl = typeof AbortController === "function" ? new AbortController() : null;
          const timer = ctrl ? setTimeout(() => ctrl.abort(), 5500) : null;
          const q = chunk.join(SEP);
          const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=${encodeURIComponent(gtxSource)}&tl=${encodeURIComponent(gtxTarget)}&q=${encodeURIComponent(q)}`;
          const res = await fetchFn(url, { headers: { Accept: "application/json" }, signal: ctrl?.signal }).finally(() => {
            if (timer) clearTimeout(timer);
          });
          if (res.ok) {
            const ct = (res.headers?.get?.("content-type") || "").toLowerCase();
            if (ct.includes("text/html")) {
              clients5Blocked = true;
              browserGtxBlockedUntil = Date.now() + 10 * 60_000;
            } else {
              const j = await res.json().catch(() => null);
              const rawOut = Array.isArray(j) && typeof j[0] === "string" ? j[0] : "";
              const parts = chunk.length === 1 ? [rawOut] : rawOut.split(/\s*\[\[\[S\s*9\]\]\]\s*/i);
              if (parts.length === chunk.length) {
                let okCount = 0;
                chunk.forEach((src, i) => {
                  const accepted = acceptTranslation(src, parts[i], targetLang);
                  if (accepted) {
                    out.set(src, accepted);
                    chunkMap.set(src, accepted);
                    okCount += 1;
                  }
                });
                if (chunkMap.size > 0 && typeof onBatch === "function") {
                  try { onBatch(chunkMap); } catch {}
                }
                if (okCount === chunk.length) return;
              }
            }
          } else if (res.status === 429 || res.status === 403) {
            clients5Blocked = true;
            browserGtxBlockedUntil = Date.now() + 10 * 60_000;
          }
        } catch {
          clients5Blocked = true;
          browserGtxBlockedUntil = Date.now() + 10 * 60_000;
        }
      }

      if (chunk.length === 1) {
        singleQueue.push(chunk[0]);
        return;
      }
      try {
        const ctrl = typeof AbortController === "function" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 6500) : null;
        const joined = chunk.join("\n");
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(gtxSource)}&tl=${encodeURIComponent(gtxTarget)}&dt=t&q=${encodeURIComponent(joined)}`;
        const res = await fetchFn(url, { headers: { Accept: "application/json" }, signal: ctrl?.signal }).finally(() => {
          if (timer) clearTimeout(timer);
        });
        if (!res.ok) {
          if (res.status === 429 || res.status === 403) {
            browserGtxBlockedUntil = Date.now() + 5 * 60_000;
          }
          singleQueue.push(...chunk);
          return;
        }
        const data = await res.json();
        const segments = Array.isArray(data?.[0]) ? data[0] : [];
        const translatedJoined = segments.map((s) => (Array.isArray(s) ? s[0] || "" : "")).join("");
        const lines = translatedJoined.split("\n");
        if (lines.length === chunk.length) {
          chunk.forEach((src, i) => {
            const accepted = acceptTranslation(src, lines[i], targetLang);
            if (accepted) {
              out.set(src, accepted);
              chunkMap.set(src, accepted);
            } else {
              singleQueue.push(src);
            }
          });
          if (chunkMap.size > 0 && typeof onBatch === "function") {
            try { onBatch(chunkMap); } catch {}
          }
          return;
        }
        singleQueue.push(...chunk);
      } catch {
        browserGtxBlockedUntil = Date.now() + 10 * 60_000;
        singleQueue.push(...chunk);
      }
    });

    if (singleQueue.length && !clients5Blocked) {
      await runPool(singleQueue.slice(0, 24), 5, async (single) => {
        try {
          const ctrl = typeof AbortController === "function" ? new AbortController() : null;
          const timer = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
          const singleUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=${encodeURIComponent(gtxSource)}&tl=${encodeURIComponent(gtxTarget)}&dt=t&q=${encodeURIComponent(single)}`;
          const r2 = await fetchFn(singleUrl, { headers: { Accept: "application/json" }, signal: ctrl?.signal }).finally(() => {
            if (timer) clearTimeout(timer);
          });
          if (!r2.ok) return;
          const d2 = await r2.json();
          const tr = (Array.isArray(d2?.[0]) ? d2[0].map((s) => s?.[0] || "").join("") : "").trim();
          const accepted = acceptTranslation(single, tr, targetLang);
          if (accepted) out.set(single, accepted);
        } catch {}
      });
    }

    return out;
  }

  async function translateBatchViaMyMemory(texts, targetLang, fetchFn, sourceLang = "") {
    const out = new Map();
    if (!texts.length || typeof fetchFn !== "function" || Date.now() < myMemoryBlockedUntil) return out;
    const mmLang = targetLang === "zh-CN" ? "zh-CN" : targetLang === "zh-TW" ? "zh-TW" : targetLang.split("-")[0];
    const explicitSrc = String(sourceLang || (mmLang === "ru" ? "auto" : "ru")).trim();
    const srcPairCode =
      explicitSrc && explicitSrc !== "auto"
        ? (explicitSrc === "zh-CN" || explicitSrc === "zh-TW" ? explicitSrc : explicitSrc.split("-")[0])
        : "";
    await runPool(texts.slice(0, 40), 2, async (src) => {
      if (Date.now() < myMemoryBlockedUntil) return;
      const clean = String(src || "").replace(/\s+/g, " ").trim();
      if (!clean || clean.length > 480) return;
      let pairSrc = srcPairCode;
      if (!pairSrc) {
        if (hasCyrillic(clean)) pairSrc = mmLang === "ru" ? "be" : "ru";
        else if (/^[a-zA-Z0-9\s.,!?;:'"()\-–—]+$/.test(clean)) pairSrc = "en";
        else return;
      }
      if (pairSrc === mmLang) return;
      try {
        const ctrl = typeof AbortController === "function" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${encodeURIComponent(`${pairSrc}|${mmLang}`)}`;
        const res = await fetchFn(url, { headers: { Accept: "application/json" }, signal: ctrl?.signal }).finally(() => {
          if (timer) clearTimeout(timer);
        });
        if (!res.ok) {
          if (res.status === 403 || res.status === 429) myMemoryBlockedUntil = Date.now() + 10 * 60_000;
          return;
        }
        const json = await res.json().catch(() => null);
        const tr = json?.responseData?.translatedText || "";
        if (!tr || /MYMEMORY WARNING/i.test(tr)) return;
        const accepted = acceptTranslation(clean, tr, targetLang);
        if (accepted) out.set(clean, accepted);
      } catch {
        myMemoryBlockedUntil = Date.now() + 10 * 60_000;
      }
    });
    return out;
  }

  function isLocalProxyHost() {
    if (typeof window === "undefined") return false;
    const host = String(window.location?.hostname || "").toLowerCase();
    return host === "localhost" || host === "127.0.0.1" || host === "0.0.0.0" || host.endsWith(".local");
  }

  let workerRateLimitedUntil = 0;

  function getTranslateEndpoints() {
    const endpoints = [];
    const host = typeof window !== "undefined" ? String(window.location?.hostname || "").toLowerCase() : "";
    const isGhPages = /(?:^|\.)github\.io$/i.test(host);
    if (!isGhPages && typeof window !== "undefined" && /^https?:$/i.test(window.location?.protocol || "")) {
      endpoints.push("/api/translate");
      if (!isLocalProxyHost()) {
        endpoints.push("/api/alice-worker");
      }
    }
    if (isLocalProxyHost()) {
      return endpoints;
    }
    const workerUrl =
      (typeof window !== "undefined" && (window.getActiveAliceWorkerUrl?.() || window.ALICE_IMAGE_WORKER_URL)) ||
      "https://belarus-guide-image.alexandrpolish666.workers.dev";
    if (workerUrl && /^https:\/\//i.test(workerUrl)) {
      endpoints.push(workerUrl);
    }
    return endpoints;
  }

  async function translateBatchViaWorker(texts, targetLang, fetchFn, onBatch = null, sourceLang = "", langGen = activeLangGeneration, options = {}) {
    const out = new Map();
    if (!texts.length || typeof fetchFn !== "function") return out;
    const skipAbortGroup = Boolean(options?.skipAbortGroup);
    if (!skipAbortGroup && langGen !== activeLangGeneration) return out;
    if (Date.now() < workerRateLimitedUntil) return out;
    const endpoints = getTranslateEndpoints();
    if (!endpoints.length) return out;
    const meta = getLanguageMeta(targetLang);

    const isLocalProxy = endpoints.some((ep) => typeof ep === "string" && ep.startsWith("/api/"));
    const batchSize = isLocalProxy ? 90 : 22;
    const concurrency = isLocalProxy ? 1 : 2;
    const timeoutMs = Number(options?.timeoutMs) > 0 ? Number(options.timeoutMs) : (isLocalProxy ? 9000 : 7500);
    const batches = [];
    for (let i = 0; i < texts.length; i += batchSize) {
      batches.push(texts.slice(i, i + batchSize));
    }

    await runPool(batches, concurrency, async (batch) => {
      if ((!skipAbortGroup && langGen !== activeLangGeneration) || Date.now() < workerRateLimitedUntil) return;
      const batchMap = new Map();
      let remaining = batch.slice();
      for (const ep of endpoints) {
        if (!remaining.length || (!skipAbortGroup && langGen !== activeLangGeneration) || Date.now() < workerRateLimitedUntil) break;
        const ctrl = typeof AbortController === "function" ? new AbortController() : null;
        if (ctrl && !skipAbortGroup) activeTranslateControllers.add(ctrl);
        const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
        try {
          const res = await fetchFn(ep, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              mode: "translate",
              targetLang,
              targetLangName: meta.enName,
              sourceLang: sourceLang || undefined,
              texts: remaining,
            }),
            signal: ctrl?.signal,
          });
          if (res.status === 429) {
            const retryHeader = res.headers?.get?.("Retry-After");
            const retrySec = Number(retryHeader);
            const waitMs = Math.min(15000, Number.isFinite(retrySec) && retrySec > 0 ? retrySec * 1000 : 10000);
            if (ep === "/api/translate" && endpoints.some((e) => e !== "/api/translate" && !e.startsWith("/api/"))) {
              continue;
            }
            workerRateLimitedUntil = Date.now() + waitMs;
            break;
          }
          if (res.ok) {
            const json = await res.json().catch(() => null);
            let payload = json?.translations;
            if (typeof json?.text === "string" && !payload) {
              const parsedTags = parseTaggedLines(json.text, remaining.length);
              if (parsedTags.some(Boolean)) {
                payload = parsedTags;
              } else {
                const m = json.text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim().match(/\[[\s\S]*\]/);
                payload = m ? JSON.parse(m[0]) : null;
              }
            }
            if (Array.isArray(payload) && payload.length === remaining.length) {
              remaining.forEach((k, idx) => {
                const accepted = acceptTranslation(k, payload[idx], targetLang);
                if (accepted) {
                  out.set(k, accepted);
                  batchMap.set(k, accepted);
                }
              });
            } else if (payload && typeof payload === "object") {
              for (const [k, v] of Object.entries(payload)) {
                const accepted = acceptTranslation(k, v, targetLang);
                if (accepted) {
                  out.set(k, accepted);
                  batchMap.set(k, accepted);
                }
              }
            }
            remaining = remaining.filter((k) => !out.has(k));
          }

          // Fallback for GH Pages / remote Worker when mode:"translate" fails or echoes
          if (remaining.length > 0 && ep.includes("workers.dev")) {
            const compactChunks = [];
            let curChunk = [];
            let curChars = 140;
            for (const raw of remaining) {
              const s = String(raw || "").trim().slice(0, 850);
              if (!s) continue;
              const lineLen = s.length + 12;
              if (curChunk.length && (curChunk.length >= 10 || curChars + lineLen > 1220)) {
                compactChunks.push(curChunk);
                curChunk = [];
                curChars = 140;
              }
              curChunk.push(raw);
              curChars += lineLen;
            }
            if (curChunk.length) compactChunks.push(curChunk);

            await runPool(compactChunks, 4, async (sub) => {
              try {
                const subCtrl = typeof AbortController === "function" ? new AbortController() : null;
                const subTimer = subCtrl ? setTimeout(() => subCtrl.abort(), 11000) : null;
                const numbered = sub.map((s, idx) => `###${idx + 1}### ${String(s).trim().slice(0, 850)}`).join("\n");
                const chatPrompt = `Translate into ${meta.enName || targetLang} (${targetLang}). Keep ###N### tags:\n${numbered}`.slice(0, 1380);
                const rChat = await fetchFn(ep, {
                  method: "POST",
                  headers: { "Content-Type": "application/json", Accept: "application/json" },
                  body: JSON.stringify({
                    mode: "chat",
                    prompt: chatPrompt,
                    lang: targetLang,
                    langName: meta.enName || targetLang,
                  }),
                  signal: subCtrl?.signal,
                }).finally(() => {
                  if (subTimer) clearTimeout(subTimer);
                });
                if (!rChat.ok) return;
                const jChat = await rChat.json().catch(() => null);
                const parsedTags = parseTaggedLines(jChat?.text || "", sub.length);
                sub.forEach((k, idx) => {
                  const accepted = acceptTranslation(k, parsedTags[idx], targetLang);
                  if (accepted) {
                    out.set(k, accepted);
                    batchMap.set(k, accepted);
                  }
                });
              } catch {}
            });
            remaining = remaining.filter((k) => !out.has(k));
          }
        } catch {
          // try next endpoint
        } finally {
          if (timer) clearTimeout(timer);
          if (ctrl) activeTranslateControllers.delete(ctrl);
        }
      }
      if (batchMap.size > 0 && langGen === activeLangGeneration && typeof onBatch === "function") {
        try {
          onBatch(batchMap);
        } catch {}
      }
    });

    return out;
  }

  function isElementNearViewport(el) {
    if (!el || typeof el.getBoundingClientRect !== "function") return false;
    try {
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return false;
      const vh = typeof window !== "undefined" ? window.innerHeight || 900 : 900;
      return rect.bottom >= -150 && rect.top <= vh * 1.45;
    } catch {
      return false;
    }
  }

  function writeTranslatedNodesSnapshot(snapshot, targetLang) {
    const priorityMissing = new Set();
    const restMissing = new Set();
    inDomApply = true;
    try {
      for (const item of snapshot.textNodes) {
        const translated = translateTextSync(item.orig, targetLang);
        if (translated !== null) {
          if (item.node.nodeValue !== translated) {
            item.node.nodeValue = translated;
          }
          LAST_WRITTEN_TEXT.set(item.node, translated);
        } else {
          const trimmed = item.orig.replace(/\s+/g, " ").trim();
          if (hasCyrillic(trimmed) || trimmed.length > 2) {
            if (isElementNearViewport(item.node.parentElement)) priorityMissing.add(trimmed);
            else restMissing.add(trimmed);
          }
        }
      }
      for (const item of snapshot.attrItems) {
        const translated = translateTextSync(item.orig, targetLang);
        if (translated !== null) {
          if (item.attr === "__value__") {
            item.el.value = translated;
          } else {
            item.el.setAttribute(item.attr, translated);
          }
          item.el.dataset[`${item.origKey}Written`] = translated;
        } else {
          const trimmed = item.orig.replace(/\s+/g, " ").trim();
          if (hasCyrillic(trimmed) || trimmed.length > 2) {
            if (isElementNearViewport(item.el)) priorityMissing.add(trimmed);
            else restMissing.add(trimmed);
          }
        }
      }
    } finally {
      try { observer?.takeRecords?.(); } catch {}
      inDomApply = false;
    }
    for (const k of priorityMissing) restMissing.delete(k);
    return { priorityMissing, restMissing };
  }

  function restoreRussianDom() {
    inDomApply = true;
    try {
      for (const node of Array.from(TRACKED_NODES)) {
        if (!node.isConnected) {
          TRACKED_NODES.delete(node);
          continue;
        }
        const orig = ORIG_TEXT_NODE.get(node);
        if (orig !== undefined && node.nodeValue !== orig) {
          node.nodeValue = orig;
          LAST_WRITTEN_TEXT.set(node, orig);
        }
      }
      for (const el of Array.from(TRACKED_ATTR_ELEMENTS)) {
        if (!el.isConnected) {
          TRACKED_ATTR_ELEMENTS.delete(el);
          continue;
        }
        for (const attr of ["placeholder", "title", "aria-label", "alt", "label"]) {
          const origKey = `i18nOrig${attr.replace(/(^|-)([a-z])/g, (_, _d, ch) => ch.toUpperCase())}`;
          const lastAttrKey = `${origKey}Written`;
          if (el.dataset[origKey] !== undefined) {
            el.setAttribute(attr, el.dataset[origKey]);
            el.dataset[lastAttrKey] = el.dataset[origKey];
          }
        }
        if (el.dataset.i18nOrigInputValue !== undefined) {
          el.value = el.dataset.i18nOrigInputValue;
          el.dataset.i18nOrigInputValueWritten = el.dataset.i18nOrigInputValue;
        }
      }
    } finally {
      try { observer?.takeRecords?.(); } catch {}
      inDomApply = false;
    }
  }

  function applySyncOnlyToDom(targetLang = currentLang) {
    if (typeof document === "undefined" || !targetLang || targetLang === "ru") return;
    const snap = collectTranslatableNodes(document.body);
    writeTranslatedNodesSnapshot(snap, targetLang);
  }

  async function fetchAndApplyChunk(strings, targetLang, langGen, titleEl, initialSnapshot = null) {
    if (!strings.length || typeof fetch !== "function") return;
    if (!inFlightByLang.has(targetLang)) inFlightByLang.set(targetLang, new Set());
    const inFlight = inFlightByLang.get(targetLang);
    const toFetch = strings.filter((s) => !inFlight.has(s));
    if (!toFetch.length) return;

    toFetch.forEach((s) => inFlight.add(s));
    const cache = getPhraseMap(targetLang);
    const translateEndpoints = getTranslateEndpoints();
    const hasLocalProxy = translateEndpoints.includes("/api/translate") || translateEndpoints.includes("/api/alice-worker");

    const flushBatchToDom = (partialMap, { rescan = false } = {}) => {
      if (!partialMap || !partialMap.size) return;
      for (const [k, v] of partialMap.entries()) {
        cache.set(k, v);
      }
      savePhraseMap(targetLang);
      if (langGen !== activeLangGeneration || targetLang !== currentLang) return;
      const snap = rescan || !initialSnapshot ? collectTranslatableNodes(document.body) : initialSnapshot;
      writeTranslatedNodesSnapshot(snap, targetLang);
      if (titleEl && titleEl.dataset.i18nOrigTitleText) {
        const cTitle = translateTextSync(titleEl.dataset.i18nOrigTitleText, targetLang);
        if (cTitle) document.title = cTitle;
      }
    };

    try {
      const fetchedMap = new Map();
      let stillMissing = toFetch.slice();

      // Always prioritize CORS-safe local proxy or Cloudflare Worker before direct browser fallbacks
      if (stillMissing.length > 0 && langGen === activeLangGeneration) {
        const workerMap = await translateBatchViaWorker(stillMissing, targetLang, fetch, (batchMap) => {
          flushBatchToDom(batchMap);
        }, "", langGen);
        for (const [k, v] of workerMap.entries()) fetchedMap.set(k, v);
        stillMissing = toFetch.filter((s) => !fetchedMap.has(s));
      }

      const hasRemoteWorker = translateEndpoints.some((ep) => typeof ep === "string" && ep.includes("workers.dev"));
      if (stillMissing.length > 0 && langGen === activeLangGeneration && !hasLocalProxy && !hasRemoteWorker && Date.now() >= browserGtxBlockedUntil) {
        const gtxMap = await translateBatchViaGoogleGtx(stillMissing, targetLang, fetch, "", (chunkMap) => {
          flushBatchToDom(chunkMap);
        });
        for (const [k, v] of gtxMap.entries()) fetchedMap.set(k, v);
        stillMissing = toFetch.filter((s) => !fetchedMap.has(s));
      }

      if (stillMissing.length > 0 && langGen === activeLangGeneration && !hasLocalProxy && !hasRemoteWorker && Date.now() >= myMemoryBlockedUntil && stillMissing.length <= 30) {
        const mmMap = await translateBatchViaMyMemory(stillMissing, targetLang, fetch);
        for (const [k, v] of mmMap.entries()) fetchedMap.set(k, v);
        flushBatchToDom(mmMap, { rescan: true });
      } else if (fetchedMap.size > 0 && langGen === activeLangGeneration) {
        const finalSnap = collectTranslatableNodes(document.body);
        writeTranslatedNodesSnapshot(finalSnap, targetLang);
      }

      if (!attemptCountByLang.has(targetLang)) attemptCountByLang.set(targetLang, new Map());
      const attempts = attemptCountByLang.get(targetLang);
      if (langGen === activeLangGeneration) {
        for (const s of toFetch) {
          if (!fetchedMap.has(s)) {
            attempts.set(s, (attempts.get(s) || 0) + 1);
          } else {
            attempts.delete(s);
          }
        }
      }
    } finally {
      toFetch.forEach((s) => inFlight.delete(s));
    }
  }

  async function applyLanguageToDom(targetLang = currentLang, { emitEvent = true } = {}) {
    if (typeof document === "undefined") return;
    if (targetLang && targetLang !== "ru") {
      await ensureBuiltinDicts();
    }
    const langGen = activeLangGeneration;
    const meta = getLanguageMeta(targetLang);

    document.documentElement.lang = targetLang;
    document.documentElement.dir = meta.rtl ? "rtl" : "ltr";
    document.documentElement.classList.add("notranslate");
    document.documentElement.setAttribute("translate", "no");

    const titleEl = document.querySelector("title");
    if (titleEl) {
      if (!titleEl.dataset.i18nOrigTitleText) titleEl.dataset.i18nOrigTitleText = titleEl.textContent || "";
      const origTitle = titleEl.dataset.i18nOrigTitleText;
      if (targetLang === "ru") {
        document.title = origTitle;
      } else {
        const t = translateTextSync(origTitle, targetLang);
        if (t) document.title = t;
      }
    }

    if (targetLang === "ru") {
      isTranslatingNow = false;
      restoreRussianDom();
      setPickerStatus("");
      syncSwitcherUi();
      if (typeof window !== "undefined" && typeof CustomEvent === "function") {
        window.dispatchEvent(new CustomEvent("belarus:language-applied", { detail: meta }));
      }
      return;
    }

    const initialSnapshot = collectTranslatableNodes(document.body);
    const { priorityMissing, restMissing } = writeTranslatedNodesSnapshot(initialSnapshot, targetLang);
    if (titleEl && titleEl.dataset.i18nOrigTitleText) {
      const origT = titleEl.dataset.i18nOrigTitleText.replace(/\s+/g, " ").trim();
      if (origT && translateTextSync(origT, targetLang) === null) priorityMissing.add(origT);
    }

    if (!attemptCountByLang.has(targetLang)) attemptCountByLang.set(targetLang, new Map());
    if (!inFlightByLang.has(targetLang)) inFlightByLang.set(targetLang, new Set());
    const attempts = attemptCountByLang.get(targetLang);
    const inFlight = inFlightByLang.get(targetLang);
    const canTry = (s) => (attempts.get(s) || 0) < 3 && !inFlight.has(s);

    const prioArr = Array.from(priorityMissing).filter(canTry);
    const restArr = Array.from(restMissing).filter((s) => canTry(s) && !priorityMissing.has(s));
    const orderedStrings = [...prioArr, ...restArr];

    if (orderedStrings.length > 0 && typeof fetch === "function") {
      activeFetchCount += 1;
      isTranslatingNow = true;
      syncSwitcherUi();
      setPickerStatus(`Перевод на ${meta.nativeName}…`);

      try {
        await fetchAndApplyChunk(orderedStrings, targetLang, langGen, titleEl, initialSnapshot);
      } finally {
        activeFetchCount = Math.max(0, activeFetchCount - 1);
        if (langGen === activeLangGeneration && activeFetchCount === 0) {
          isTranslatingNow = false;
          syncSwitcherUi();
          setPickerStatus("");
        }
      }
    } else if (activeFetchCount === 0) {
      isTranslatingNow = false;
      syncSwitcherUi();
      setPickerStatus("");
    }

    if (emitEvent && langGen === activeLangGeneration && targetLang === currentLang && typeof window !== "undefined" && typeof CustomEvent === "function") {
      window.dispatchEvent(new CustomEvent("belarus:language-applied", { detail: meta }));
    }
  }

  function getBcp47Lang(code = currentLang) {
    const clean = String(code || "ru").trim();
    if (!clean || clean === "ru" || clean.split("-")[0].toLowerCase() === "uk") return "ru-RU";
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
      ca: "ca-ES",
      gl: "gl-ES",
      eu: "eu-ES",
      ga: "ga-IE",
      cy: "cy-GB",
      is: "is-IS",
      mt: "mt-MT",
      vi: "vi-VN",
      th: "th-TH",
      id: "id-ID",
      ms: "ms-MY",
      tl: "fil-PH",
      ka: "ka-GE",
      hy: "hy-AM",
      az: "az-AZ",
      kk: "kk-KZ",
      uz: "uz-UZ",
      ky: "ky-KG",
      tg: "tg-TJ",
      tk: "tk-TM",
      tt: "tt-RU",
      mn: "mn-MN",
      fa: "fa-IR",
      ur: "ur-PK",
      ps: "ps-AF",
      bn: "bn-BD",
      gu: "gu-IN",
      kn: "kn-IN",
      ml: "ml-IN",
      mr: "mr-IN",
      ta: "ta-IN",
      te: "te-IN",
      pa: "pa-IN",
      ne: "ne-NP",
      si: "si-LK",
      km: "km-KH",
      lo: "lo-LA",
      my: "my-MM",
      sw: "sw-KE",
      af: "af-ZA",
      am: "am-ET",
      zu: "zu-ZA",
      so: "so-SO",
      ha: "ha-NG",
      yo: "yo-NG",
      ig: "ig-NG",
      mg: "mg-MG",
      "zh-cn": "zh-CN",
      "zh-tw": "zh-TW",
    };
    return map[clean.toLowerCase()] || clean;
  }

  const FOREIGN_FOR_RU_REGEX = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0402-\u040F\u0452-\u045F\u0490-\u0491\u0530-\u05FF\u0600-\u06FF\u0750-\u07FF\u0900-\u0DFF\u0E00-\u10FF\u1200-\u137F\u1780-\u17FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;

  async function translateTextsAsync(rawTexts, targetLang = currentLang, options = {}) {
    const inputs = Array.isArray(rawTexts) ? rawTexts.map((t) => String(t ?? "")) : [];
    const meta = getLanguageMeta(targetLang || currentLang);
    const lang = meta.code;
    if (!inputs.length) return inputs;
    const explicitSourceLang = String(options?.sourceLang || "").trim();
    if (lang === "ru" && (!explicitSourceLang || explicitSourceLang === "ru" || explicitSourceLang === "auto")) {
      const hasForeign = inputs.some((t) => FOREIGN_FOR_RU_REGEX.test(t));
      if (!hasForeign && !options?.force) return inputs;
    }

    const cache = getPhraseMap(lang);
    const results = new Array(inputs.length);
    const missingNorms = [];
    const missingSet = new Set();

    inputs.forEach((raw, idx) => {
      const clean = raw.replace(/\s+/g, " ").trim();
      if (!clean) {
        results[idx] = raw;
        return;
      }
      const syncHit = lang === "ru" ? (cache.get(clean) || null) : translateTextSync(clean, lang);
      if (syncHit !== null) {
        results[idx] = syncHit;
      } else if (!missingSet.has(clean)) {
        missingSet.add(clean);
        missingNorms.push(clean);
      }
    });

    const sourceLang = explicitSourceLang || (lang === "ru" ? "auto" : "ru");
    if (missingNorms.length > 0 && typeof fetch === "function") {
      const fetched = new Map();
      const translateEndpoints = getTranslateEndpoints();
      const hasLocalProxy = translateEndpoints.includes("/api/translate") || translateEndpoints.includes("/api/alice-worker");
      let still = missingNorms.slice();

      const hasRemoteWorker = translateEndpoints.some((ep) => typeof ep === "string" && ep.includes("workers.dev"));
      const allowFallback = Boolean(options?.allowFallback);
      const skipAbortGroup = Boolean(options?.skipAbortGroup);
      if (still.length > 0) {
        const w = await translateBatchViaWorker(still, lang, fetch, null, sourceLang, activeLangGeneration, {
          skipAbortGroup,
          timeoutMs: options?.timeoutMs,
        }).catch(() => new Map());
        for (const [k, v] of w.entries()) fetched.set(k, v);
        still = missingNorms.filter((s) => !fetched.has(s));
      }
      if (still.length > 0 && !hasLocalProxy && !hasRemoteWorker && Date.now() >= browserGtxBlockedUntil) {
        const gtx = await translateBatchViaGoogleGtx(still, lang, fetch, sourceLang).catch(() => new Map());
        for (const [k, v] of gtx.entries()) fetched.set(k, v);
        still = missingNorms.filter((s) => !fetched.has(s));
      }
      if (still.length > 0 && !hasLocalProxy && !hasRemoteWorker && Date.now() >= myMemoryBlockedUntil && still.length <= 24) {
        const mm = await translateBatchViaMyMemory(still, lang, fetch, sourceLang).catch(() => new Map());
        for (const [k, v] of mm.entries()) fetched.set(k, v);
      }
      if (fetched.size > 0) {
        for (const [k, v] of fetched.entries()) cache.set(k, v);
        savePhraseMap(lang);
      }
    }

    for (let i = 0; i < inputs.length; i += 1) {
      if (results[i] !== undefined) continue;
      const clean = inputs[i].replace(/\s+/g, " ").trim();
      results[i] = (lang !== "ru" ? translateTextSync(clean, lang) : null) || cache.get(clean) || inputs[i];
    }
    return results;
  }

  async function translateTextAsync(text, targetLang = currentLang, options = {}) {
    const clean = String(text ?? "").trim();
    if (!clean) return clean;
    const out = await translateTextsAsync([clean], targetLang, options);
    return out[0] || clean;
  }

  function scheduleTranslate(delay = 120) {
    if (typeof document === "undefined" || currentLang === "ru") return;
    if (!syncRafId && typeof requestAnimationFrame === "function") {
      syncRafId = requestAnimationFrame(() => {
        syncRafId = 0;
        if (!inDomApply && currentLang !== "ru") applySyncOnlyToDom(currentLang);
      });
    }
    clearTimeout(translateTimer);
    translateTimer = setTimeout(() => {
      applyLanguageToDom(currentLang, { emitEvent: false });
    }, delay);
  }

  function setPickerStatus(text) {
    if (typeof document === "undefined") return;
    const statusEl = document.getElementById("lang-picker-status");
    if (statusEl) statusEl.textContent = text || "";
  }

  function syncSwitcherUi() {
    if (typeof document === "undefined") return;
    const root = document.getElementById("lang-switcher");
    if (!root) return;
    const isPrimary = PRIMARY_LANGUAGES.some((l) => l.code === currentLang);
    root.querySelectorAll("[data-lang-chip]").forEach((btn) => {
      const active = btn.dataset.langChip === currentLang;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    const moreBtn = document.getElementById("lang-more-btn");
    if (moreBtn) {
      const meta = getLanguageMeta(currentLang);
      moreBtn.classList.toggle("is-active", !isPrimary);
      moreBtn.classList.toggle("is-translating", isTranslatingNow);
      const moreLabels = {
        ru: "🌐 Другой ▾",
        be: "🌐 Іншы ▾",
        en: "🌐 More ▾",
        pl: "🌐 Inne ▾",
        it: "🌐 Altri ▾",
        de: "🌐 Mehr ▾",
        fr: "🌐 Autres ▾",
        es: "🌐 Otros ▾",
      };
      const moreTitles = {
        ru: "Выбрать любой другой язык",
        be: "Выбраць любую іншую мову",
        en: "Choose any other language",
        pl: "Wybierz inny język",
        it: "Scegli un'altra lingua",
        de: "Andere Sprache wählen",
        fr: "Choisir une autre langue",
        es: "Elegir otro idioma",
      };
      const baseLabel = isPrimary
        ? moreLabels[currentLang] || moreLabels.ru
        : `${meta.flag} ${meta.nativeName} ▾`;
      moreBtn.textContent = isTranslatingNow ? `⏳ ${isPrimary ? meta.short : `${meta.flag} ${meta.nativeName}`}…` : baseLabel;
      moreBtn.title = moreTitles[currentLang] || moreTitles.en;
    }
    const modal = document.getElementById("lang-picker-backdrop");
    if (modal) {
      const baseCode = String(currentLang || "ru").toLowerCase().split("-")[0] || "ru";
      const pickerCopy = getPickerCopy(currentLang, baseCode);
      const titleEl = document.getElementById("lang-picker-title");
      const searchEl = document.getElementById("lang-search-input");
      const closeEl = document.getElementById("lang-picker-close");
      const listEl = document.getElementById("lang-picker-list");
      if (titleEl) titleEl.textContent = pickerCopy.title;
      if (searchEl) searchEl.placeholder = pickerCopy.searchPlaceholder;
      if (closeEl) closeEl.setAttribute("aria-label", pickerCopy.closeLabel);
      if (listEl) listEl.setAttribute("aria-label", pickerCopy.listLabel);
      modal.querySelectorAll("[data-lang-option]").forEach((btn) => {
        const active = btn.dataset.langOption === currentLang;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
  }

  function getPickerCopy(langCode, baseCode) {
    const map = {
      ru: {
        title: "🌐 Выбор языка",
        searchPlaceholder: "Поиск языка (Polski, Deutsch, 中文, Беларуская…)",
        closeLabel: "Закрыть",
        listLabel: "Список языков",
        emptyText: "Язык не найден. Попробуйте ввести по-русски или по-английски.",
      },
      be: {
        title: "🌐 Выбар мовы",
        searchPlaceholder: "Пошук мовы (Polski, Deutsch, 中文, Беларуская…)",
        closeLabel: "Закрыць",
        listLabel: "Спіс моў",
        emptyText: "Мова не знойдзена. Паспрабуйце ўвесці па-беларуску ці па-англійску.",
      },
      pl: {
        title: "🌐 Wybór języka",
        searchPlaceholder: "Szukaj języka (Polski, Deutsch, 中文, Беларуская…)",
        closeLabel: "Zamknij",
        listLabel: "Lista języków",
        emptyText: "Nie znaleziono języka. Wpisz nazwę po polsku lub angielsku.",
      },
      en: {
        title: "🌐 Choose language",
        searchPlaceholder: "Search language (Polski, Deutsch, 中文, Беларуская…)",
        closeLabel: "Close",
        listLabel: "Language list",
        emptyText: "No matching language found. Try typing in English or native name.",
      },
      de: {
        title: "🌐 Sprache wählen",
        searchPlaceholder: "Sprache suchen (Polski, Deutsch, 中文…)",
        closeLabel: "Schließen",
        listLabel: "Sprachliste",
        emptyText: "Keine passende Sprache gefunden. Bitte auf Deutsch oder Englisch suchen.",
      },
      fr: {
        title: "🌐 Choisir la langue",
        searchPlaceholder: "Rechercher une langue (Polski, Deutsch, 中文…)",
        closeLabel: "Fermer",
        listLabel: "Liste des langues",
        emptyText: "Aucune langue trouvée. Essayez en français ou en anglais.",
      },
      es: {
        title: "🌐 Elegir idioma",
        searchPlaceholder: "Buscar idioma (Polski, Deutsch, 中文…)",
        closeLabel: "Cerrar",
        listLabel: "Lista de idiomas",
        emptyText: "No se encontró el idioma. Prueba en español o inglés.",
      },
      it: {
        title: "🌐 Scegli lingua",
        searchPlaceholder: "Cerca lingua (Polski, Deutsch, 中文…)",
        closeLabel: "Chiudi",
        listLabel: "Elenco lingue",
        emptyText: "Nessuna lingua trovata. Prova in italiano o inglese.",
      },
    };
    return map[langCode] || map[baseCode] || map.en;
  }

  async function setLanguage(code, { persist = true, applyDom = true } = {}) {
    const clean = String(code || "ru").trim() || "ru";
    const meta = getLanguageMeta(clean);
    if (meta.code !== currentLang) {
      activeLangGeneration += 1;
      clearTimeout(translateTimer);
      translateTimer = null;
      abortActiveTranslateRequests();
      activeFetchCount = 0;
      isTranslatingNow = false;
    }
    attemptCountByLang.delete(meta.code);
    currentLang = meta.code;
    if (persist && typeof localStorage !== "undefined") {
      try {
        localStorage.setItem(LANG_STORAGE_KEY, currentLang);
      } catch {}
    }
    syncSwitcherUi();
    if (typeof window !== "undefined" && typeof CustomEvent === "function") {
      window.dispatchEvent(new CustomEvent("belarus:language-changed", { detail: meta }));
    }
    if (applyDom) {
      await applyLanguageToDom(currentLang);
    }
    return meta;
  }

  function renderLanguageList(query = "") {
    if (typeof document === "undefined") return;
    const listEl = document.getElementById("lang-picker-list");
    if (!listEl) return;
    const filtered = filterLanguages(query);
    if (!filtered.length) {
      const baseCode = String(currentLang || "ru").toLowerCase().split("-")[0] || "ru";
      const emptyEl = document.createElement("div");
      emptyEl.className = "lang-picker-empty";
      emptyEl.textContent = getPickerCopy(currentLang, baseCode).emptyText;
      listEl.replaceChildren(emptyEl);
      return;
    }
    listEl.replaceChildren();
    for (const lang of filtered) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lang-option-btn" + (lang.code === currentLang ? " is-active" : "");
      btn.dataset.langOption = lang.code;
      btn.setAttribute("aria-pressed", String(lang.code === currentLang));

      const flag = document.createElement("span");
      flag.className = "lang-option-flag";
      flag.setAttribute("aria-hidden", "true");
      flag.textContent = lang.flag;

      const names = document.createElement("span");
      names.className = "lang-option-names";
      const nativeEl = document.createElement("span");
      nativeEl.className = "lang-option-native";
      nativeEl.textContent = lang.nativeName;
      const subEl = document.createElement("span");
      subEl.className = "lang-option-sub";
      subEl.textContent = lang.ruName === lang.nativeName ? lang.enName : `${lang.ruName} · ${lang.enName}`;
      names.append(nativeEl, subEl);

      btn.append(flag, names);
      btn.addEventListener("click", () => {
        setLanguage(lang.code);
        closePicker();
      });
      listEl.append(btn);
    }
  }

  function openPicker() {
    if (typeof document === "undefined") return;
    const backdrop = document.getElementById("lang-picker-backdrop");
    const search = document.getElementById("lang-search-input");
    if (!backdrop) return;
    backdrop.hidden = false;
    if (search) {
      search.value = "";
      renderLanguageList("");
      setTimeout(() => search.focus(), 30);
    }
  }

  function closePicker() {
    if (typeof document === "undefined") return;
    const backdrop = document.getElementById("lang-picker-backdrop");
    if (backdrop) backdrop.hidden = true;
  }

  function mountUi() {
    if (typeof document === "undefined") return;
    if (document.getElementById("lang-switcher")) return;

    const nav = document.querySelector("header .nav");
    if (!nav) return;

    const switcher = document.createElement("div");
    switcher.id = "lang-switcher";
    switcher.className = "lang-switcher-root notranslate";
    switcher.setAttribute("role", "group");
    switcher.setAttribute("aria-label", "Выбор языка сайта");
    switcher.setAttribute("data-no-translate", "true");
    switcher.setAttribute("translate", "no");

    for (const lang of PRIMARY_LANGUAGES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lang-chip-btn notranslate";
      btn.setAttribute("translate", "no");
      btn.dataset.langChip = lang.code;
      btn.textContent = lang.short;
      btn.title = lang.nativeName;
      btn.addEventListener("click", () => setLanguage(lang.code));
      switcher.append(btn);
    }

    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.id = "lang-more-btn";
    moreBtn.className = "lang-more-btn notranslate";
    moreBtn.setAttribute("translate", "no");
    moreBtn.textContent = "🌐 Другой ▾";
    moreBtn.title = "Выбрать любой другой язык";
    moreBtn.addEventListener("click", openPicker);
    switcher.append(moreBtn);

    let rightWrap = nav.querySelector(".nav-right-controls");
    if (!rightWrap) {
      rightWrap = document.createElement("div");
      rightWrap.className = "nav-right-controls";
      const existingCta = nav.querySelector(":scope > a.btn, :scope > .tc-header-actions");
      if (existingCta) {
        nav.insertBefore(rightWrap, existingCta);
        rightWrap.append(switcher, existingCta);
      } else {
        nav.append(rightWrap);
        rightWrap.append(switcher);
      }
    } else {
      rightWrap.prepend(switcher);
    }

    const backdrop = document.createElement("div");
    backdrop.id = "lang-picker-backdrop";
    backdrop.className = "lang-picker-backdrop notranslate";
    backdrop.hidden = true;
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "lang-picker-title");
    backdrop.setAttribute("data-no-translate", "true");
    backdrop.setAttribute("translate", "no");

    backdrop.innerHTML = `
      <div class="lang-picker-dialog">
        <div class="lang-picker-head">
          <h3 id="lang-picker-title">🌐 Выбор языка / Choose language</h3>
          <button type="button" class="lang-picker-close" id="lang-picker-close" aria-label="Закрыть">×</button>
        </div>
        <div class="lang-picker-search-wrap">
          <input type="search" id="lang-search-input" class="lang-picker-search" placeholder="Поиск языка (Polski, Deutsch, 中文, Беларуская…)" autocomplete="off" spellcheck="false">
        </div>
        <div class="lang-picker-pinned">
          ${MODAL_PINNED_CODES.map((code) => getLanguageMeta(code))
            .map(
              (l) =>
                `<button type="button" class="lang-pinned-btn" data-lang-option="${l.code}">${l.flag} ${l.nativeName}</button>`,
            )
            .join("")}
        </div>
        <p class="lang-picker-status" id="lang-picker-status" aria-live="polite"></p>
        <div class="lang-picker-list" id="lang-picker-list" role="listbox" aria-label="Список языков"></div>
      </div>
    `;
    document.body.append(backdrop);

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop || e.target.id === "lang-picker-close") closePicker();
    });
    backdrop.querySelectorAll(".lang-pinned-btn[data-lang-option]").forEach((btn) => {
      btn.addEventListener("click", () => {
        setLanguage(btn.dataset.langOption);
        closePicker();
      });
    });
    const searchInput = document.getElementById("lang-search-input");
    searchInput?.addEventListener("input", () => renderLanguageList(searchInput.value));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !backdrop.hidden) {
        e.stopImmediatePropagation();
        e.stopPropagation();
        closePicker();
      }
    });

    renderLanguageList("");
    syncSwitcherUi();
    if (typeof window !== "undefined" && typeof CustomEvent === "function") {
      window.dispatchEvent(new CustomEvent("belarus:i18n-mounted"));
    }
  }

  function startObserver() {
    if (typeof MutationObserver !== "function" || typeof document === "undefined" || observer) return;
    observer = new MutationObserver((mutations) => {
      if (inDomApply || currentLang === "ru") return;
      const hasContentMutation = mutations.some((m) => {
        const target = m.target?.nodeType === 1 ? m.target : m.target?.parentElement;
        if (!target) return false;
        return !target.closest?.("[data-no-translate], .lang-switcher-root, .lang-picker-backdrop, .ais-export-tab, .ais-export-drawer");
      });
      if (!hasContentMutation) return;
      scheduleTranslate(120);
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["placeholder", "title", "aria-label", "alt"],
    });
  }

  function purgeLegacyCaches() {
    try {
      if (typeof localStorage === "undefined") return;
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("belarus_i18n_cache_") && !k.startsWith(CACHE_PREFIX)) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {}
  }

  function init() {
    purgeLegacyCaches();
    let saved = "ru";
    try {
      if (typeof localStorage !== "undefined") {
        saved = localStorage.getItem(LANG_STORAGE_KEY) || "ru";
      }
    } catch {}
    currentLang = getLanguageMeta(saved).code;
    mountUi();
    startObserver();
    syncSwitcherUi();
    if (typeof window !== "undefined") {
      window.getBelarusLanguage = () => currentLang;
    }
    if (currentLang !== "ru") {
      applyLanguageToDom(currentLang);
    }
  }

  return {
    LANG_STORAGE_KEY,
    PRIMARY_LANGUAGES,
    WORLD_LANGUAGES,
    BUILTIN_TRANSLATIONS,
    getLanguage: () => currentLang,
    getLanguageMeta: (code = currentLang) => getLanguageMeta(code),
    getBcp47Lang,
    filterLanguages,
    translateTextSync,
    translateTextAsync,
    translateTextsAsync,
    setLanguage,
    scheduleTranslate,
    applyLanguageToDom,
    translateBatchViaGoogleGtx,
    translateBatchViaMyMemory,
    translateBatchViaWorker,
    collectTranslatableNodes,
    getRateLimitUntil: () => workerRateLimitedUntil,
    openPicker,
    closePicker,
    init,
  };
});
