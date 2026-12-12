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
  const CACHE_PREFIX = "belarus_i18n_cache_v2:";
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
    { code: "uk", nativeName: "Українська", ruName: "Украинский", enName: "Ukrainian", flag: "🇺🇦" },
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
    { code: "is", nativeName: "Íslenska", ruName: "Исландский", enName: "Icelandic", flag: "🇮🇸" },
    { code: "mt", nativeName: "Malti", ruName: "Мальтийский", enName: "Maltese", flag: "🇲🇹" },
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
    { code: "fa", nativeName: "فارسی", ruName: "Персидский", enName: "Persian", flag: "🇮🇷", rtl: true },
    { code: "ur", nativeName: "اردو", ruName: "Урду", enName: "Urdu", flag: "🇵🇰", rtl: true },
    { code: "bn", nativeName: "বাংলা", ruName: "Бенгальский", enName: "Bengali", flag: "🇧🇩" },
    { code: "ta", nativeName: "தமிழ்", ruName: "Тамильский", enName: "Tamil", flag: "🇮🇳" },
    { code: "te", nativeName: "తెలుగు", ruName: "Телугу", enName: "Telugu", flag: "🇮🇳" },
    { code: "mr", nativeName: "मराठी", ruName: "Маратхи", enName: "Marathi", flag: "🇮🇳" },
    { code: "pa", nativeName: "ਪੰਜਾਬੀ", ruName: "Панджаби", enName: "Punjabi", flag: "🇮🇳" },
    { code: "ne", nativeName: "नेपाली", ruName: "Непальский", enName: "Nepali", flag: "🇳🇵" },
    { code: "si", nativeName: "සිංහල", ruName: "Сингальский", enName: "Sinhala", flag: "🇱🇰" },
    { code: "km", nativeName: "ភាសាខ្មែរ", ruName: "Кхмерский", enName: "Khmer", flag: "🇰🇭" },
    { code: "lo", nativeName: "ລາວ", ruName: "Лаосский", enName: "Lao", flag: "🇱🇦" },
    { code: "my", nativeName: "မြန်မာ", ruName: "Бирманский", enName: "Burmese", flag: "🇲🇲" },
    { code: "tl", nativeName: "Filipino", ruName: "Филиппинский", enName: "Filipino", flag: "🇵🇭" },
    { code: "sw", nativeName: "Kiswahili", ruName: "Суахили", enName: "Swahili", flag: "🇰🇪" },
    { code: "af", nativeName: "Afrikaans", ruName: "Африкаанс", enName: "Afrikaans", flag: "🇿🇦" },
    { code: "am", nativeName: "አማርኛ", ruName: "Амхарский", enName: "Amharic", flag: "🇪🇹" },
    { code: "zu", nativeName: "isiZulu", ruName: "Зулу", enName: "Zulu", flag: "🇿🇦" },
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
      "Смотреть места": "Глядзець мясціны",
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
      "Только избранное": "Толькі абранае",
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
      "Напиши вопрос Алисе…": "Напішы пытанне Алісе…",
      "Отправить": "Адправіць",
      "Голос: вкл": "Голас: укл",
      "Голос: выкл": "Голас: выкл",
      "🔊 Озвучить": "🔊 Агучыць",
      "🔊 Озвучить ответ": "🔊 Агучыць адказ",
      "⏹ Стоп": "⏹ Стоп",
      "▶ Послушать рассказ": "▶ Паслухаць аповед",
      "Ⅱ Пауза": "Ⅱ Паўза",
      "🔄 Перерисовать": "🔄 Перамаляваць",
      "⬇ Скачать": "⬇ Спампаваць",
      "☁ Свой Cloudflare": "☁ Свой Cloudflare",
      "⚡ Слабые ИИ": "⚡ Лёгкія ШІ",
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
      "Коллекция животных и исторических мест Беларуси.": "Калекцыя жывёл і гістарычных мясцін Беларусі.",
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
      "Брестская крепость": "Брэсцкая крэпасць",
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
      "Только избранное": "Favorites Only",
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
      "🔊 Озвучить": "🔊 Speak",
      "🔊 Озвучить ответ": "🔊 Listen to Answer",
      "⏹ Стоп": "⏹ Stop",
      "▶ Послушать рассказ": "▶ Listen to Story",
      "Ⅱ Пауза": "Ⅱ Pause",
      "🔄 Перерисовать": "🔄 Redraw",
      "⬇ Скачать": "⬇ Download",
      "☁ Свой Cloudflare": "☁ Own Cloudflare",
      "⚡ Слабые ИИ": "⚡ Light AI",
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
      "Брестская крепость": "Brest Fortress",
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
    },
  };

  const hostGlobal = typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : null;
  if (hostGlobal && hostGlobal.__BELARUS_BUILTIN_I18N && typeof hostGlobal.__BELARUS_BUILTIN_I18N === "object") {
    for (const [langCode, dictObj] of Object.entries(hostGlobal.__BELARUS_BUILTIN_I18N)) {
      if (!dictObj || typeof dictObj !== "object") continue;
      BUILTIN_TRANSLATIONS[langCode] = {
        ...(BUILTIN_TRANSLATIONS[langCode] || {}),
        ...dictObj,
      };
    }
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

  function getLanguageMeta(code) {
    const clean = String(code || "ru").trim();
    return (
      WORLD_LANGUAGES.find((l) => l.code.toLowerCase() === clean.toLowerCase()) ||
      WORLD_LANGUAGES.find((l) => l.code.split("-")[0].toLowerCase() === clean.split("-")[0].toLowerCase()) ||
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
    const tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT" || tag === "CODE" || tag === "PRE") {
      return true;
    }
    if (el.closest?.("[data-no-translate], .lang-switcher-root, .lang-picker-backdrop, .bot-sync-code-chip")) {
      return true;
    }
    // Keep user chat messages untouched so conversations stay readable
    if (el.closest?.(".guide-chat-log .guide-chat-message.user")) {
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
    return ["ru", "be", "uk", "bg", "sr", "mk", "kk", "ky", "tg", "mn", "tt"].includes(base);
  }

  function acceptTranslation(src, dst, targetLang) {
    const cleanDst = String(dst || "").trim();
    const cleanSrc = String(src || "").trim();
    if (!cleanDst || /\[\[\[S\s*9\]\]\]/i.test(cleanDst)) return "";
    if (!isCyrillicTargetLanguage(targetLang) && cleanDst.toLowerCase() === cleanSrc.toLowerCase() && hasCyrillic(cleanSrc)) {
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

  async function translateBatchViaGoogleGtx(texts, targetLang, fetchFn) {
    const out = new Map();
    if (!texts.length || typeof fetchFn !== "function") return out;
    const gtxTarget = targetLang === "tl" ? "fil" : targetLang;
    const SEP = "\n[[[S9]]]\n";
    const chunks = [];
    let current = [];
    let chars = 0;
    for (const t of texts) {
      const normalized = String(t || "").replace(/\s+/g, " ").trim();
      if (!normalized) continue;
      if (current.length && (chars + normalized.length > 950 || current.length >= 10)) {
        chunks.push(current);
        current = [];
        chars = 0;
      }
      current.push(normalized);
      chars += normalized.length + SEP.length;
    }
    if (current.length) chunks.push(current);

    const singleQueue = [];
    let clients5Blocked = false;

    await runPool(chunks, 5, async (chunk) => {
      if (!clients5Blocked) {
        try {
          const ctrl = typeof AbortController === "function" ? new AbortController() : null;
          const timer = ctrl ? setTimeout(() => ctrl.abort(), 6500) : null;
          const q = chunk.join(SEP);
          const url = `https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=ru&tl=${encodeURIComponent(gtxTarget)}&q=${encodeURIComponent(q)}`;
          const res = await fetchFn(url, { headers: { Accept: "application/json" }, signal: ctrl?.signal }).finally(() => {
            if (timer) clearTimeout(timer);
          });
          if (res.ok) {
            const j = await res.json().catch(() => null);
            const rawOut = Array.isArray(j) && typeof j[0] === "string" ? j[0] : "";
            const parts = chunk.length === 1 ? [rawOut] : rawOut.split(/\s*\[\[\[S\s*9\]\]\]\s*/i);
            if (parts.length === chunk.length) {
              let okCount = 0;
              chunk.forEach((src, i) => {
                const accepted = acceptTranslation(src, parts[i], targetLang);
                if (accepted) {
                  out.set(src, accepted);
                  okCount += 1;
                }
              });
              if (okCount === chunk.length) return;
            }
          } else if (res.status === 429 || res.status === 403) {
            clients5Blocked = true;
          }
        } catch {
          clients5Blocked = true;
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
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=${encodeURIComponent(gtxTarget)}&dt=t&q=${encodeURIComponent(joined)}`;
        const res = await fetchFn(url, { headers: { Accept: "application/json" }, signal: ctrl?.signal }).finally(() => {
          if (timer) clearTimeout(timer);
        });
        if (!res.ok) {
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
            if (accepted) out.set(src, accepted);
            else singleQueue.push(src);
          });
          return;
        }
        singleQueue.push(...chunk);
      } catch {
        singleQueue.push(...chunk);
      }
    });

    if (singleQueue.length && !clients5Blocked) {
      await runPool(singleQueue.slice(0, 24), 5, async (single) => {
        try {
          const ctrl = typeof AbortController === "function" ? new AbortController() : null;
          const timer = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
          const singleUrl = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=ru&tl=${encodeURIComponent(gtxTarget)}&dt=t&q=${encodeURIComponent(single)}`;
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

  async function translateBatchViaMyMemory(texts, targetLang, fetchFn) {
    const out = new Map();
    if (!texts.length || typeof fetchFn !== "function") return out;
    const mmLang = targetLang === "zh-CN" ? "zh-CN" : targetLang === "zh-TW" ? "zh-TW" : targetLang.split("-")[0];
    await runPool(texts.slice(0, 40), 4, async (src) => {
      const clean = String(src || "").replace(/\s+/g, " ").trim();
      if (!clean || clean.length > 480) return;
      try {
        const ctrl = typeof AbortController === "function" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 5000) : null;
        const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=${encodeURIComponent(`ru|${mmLang}`)}`;
        const res = await fetchFn(url, { headers: { Accept: "application/json" }, signal: ctrl?.signal }).finally(() => {
          if (timer) clearTimeout(timer);
        });
        if (!res.ok) return;
        const json = await res.json().catch(() => null);
        const tr = json?.responseData?.translatedText || "";
        if (!tr || /MYMEMORY WARNING/i.test(tr)) return;
        const accepted = acceptTranslation(clean, tr, targetLang);
        if (accepted) out.set(clean, accepted);
      } catch {}
    });
    return out;
  }

  function getTranslateEndpoints() {
    const endpoints = [];
    const host = typeof window !== "undefined" ? String(window.location?.hostname || "").toLowerCase() : "";
    const isGhPages = host === "alexandrpolish666-netizen.github.io";
    if (!isGhPages && typeof window !== "undefined" && /^https?:$/i.test(window.location?.protocol || "")) {
      endpoints.push("/api/alice-worker");
    }
    const workerUrl =
      (typeof window !== "undefined" && (window.getActiveAliceWorkerUrl?.() || window.ALICE_IMAGE_WORKER_URL)) ||
      "https://belarus-guide-image.alexandrpolish666.workers.dev";
    if (workerUrl && /^https:\/\//i.test(workerUrl)) {
      endpoints.push(workerUrl);
    }
    return endpoints;
  }

  async function translateBatchViaWorker(texts, targetLang, fetchFn, onBatch = null) {
    const out = new Map();
    if (!texts.length || typeof fetchFn !== "function") return out;
    const endpoints = getTranslateEndpoints();
    if (!endpoints.length) return out;
    const meta = getLanguageMeta(targetLang);

    const isLocalProxy = endpoints[0] === "/api/alice-worker";
    const batchSize = isLocalProxy ? 20 : 18;
    const concurrency = 3;
    const batches = [];
    for (let i = 0; i < texts.length; i += batchSize) {
      batches.push(texts.slice(i, i + batchSize));
    }

    await runPool(batches, concurrency, async (batch) => {
      const batchMap = new Map();
      let remaining = batch.slice();
      for (const ep of endpoints) {
        if (!remaining.length) break;
        const ctrl = typeof AbortController === "function" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 28000) : null;
        try {
          const res = await fetchFn(ep, {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({
              mode: "translate",
              targetLang,
              targetLangName: meta.enName,
              texts: remaining,
            }),
            signal: ctrl?.signal,
          });
          if (!res.ok) continue;
          const json = await res.json().catch(() => null);
          const payload = json?.translations;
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
        } catch {
          // try next endpoint
        } finally {
          if (timer) clearTimeout(timer);
        }
      }
      if (batchMap.size > 0 && typeof onBatch === "function") {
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
      inDomApply = false;
    }
  }

  function applySyncOnlyToDom(targetLang = currentLang) {
    if (typeof document === "undefined" || !targetLang || targetLang === "ru") return;
    const snap = collectTranslatableNodes(document.body);
    writeTranslatedNodesSnapshot(snap, targetLang);
  }

  async function fetchAndApplyChunk(strings, targetLang, langGen, titleEl) {
    if (!strings.length || typeof fetch !== "function") return;
    if (!inFlightByLang.has(targetLang)) inFlightByLang.set(targetLang, new Set());
    const inFlight = inFlightByLang.get(targetLang);
    const toFetch = strings.filter((s) => !inFlight.has(s));
    if (!toFetch.length) return;

    toFetch.forEach((s) => inFlight.add(s));
    const cache = getPhraseMap(targetLang);

    const flushBatchToDom = (partialMap) => {
      if (!partialMap || !partialMap.size) return;
      for (const [k, v] of partialMap.entries()) {
        cache.set(k, v);
      }
      savePhraseMap(targetLang);
      if (langGen !== activeLangGeneration || targetLang !== currentLang) return;
      const liveSnapshot = collectTranslatableNodes(document.body);
      writeTranslatedNodesSnapshot(liveSnapshot, targetLang);
      if (titleEl && titleEl.dataset.i18nOrigTitleText) {
        const cTitle = translateTextSync(titleEl.dataset.i18nOrigTitleText, targetLang);
        if (cTitle) document.title = cTitle;
      }
    };

    try {
      const fetchedMap = await translateBatchViaWorker(toFetch, targetLang, fetch, (batchMap) => {
        flushBatchToDom(batchMap);
      });

      let stillMissing = toFetch.filter((s) => !fetchedMap.has(s));
      if (stillMissing.length > 0 && langGen === activeLangGeneration) {
        const gtxMap = await translateBatchViaGoogleGtx(stillMissing, targetLang, fetch);
        for (const [k, v] of gtxMap.entries()) fetchedMap.set(k, v);
        flushBatchToDom(gtxMap);
        stillMissing = toFetch.filter((s) => !fetchedMap.has(s));
      }
      if (stillMissing.length > 0 && langGen === activeLangGeneration) {
        const mmMap = await translateBatchViaMyMemory(stillMissing, targetLang, fetch);
        for (const [k, v] of mmMap.entries()) fetchedMap.set(k, v);
        flushBatchToDom(mmMap);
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

  async function applyLanguageToDom(targetLang = currentLang) {
    if (typeof document === "undefined") return;
    const langGen = activeLangGeneration;
    const meta = getLanguageMeta(targetLang);

    document.documentElement.lang = targetLang;
    document.documentElement.dir = meta.rtl ? "rtl" : "ltr";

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

    if ((prioArr.length > 0 || restArr.length > 0) && typeof fetch === "function") {
      activeFetchCount += 1;
      isTranslatingNow = true;
      syncSwitcherUi();
      setPickerStatus(`Перевод на ${meta.nativeName}…`);

      try {
        if (prioArr.length > 0 && restArr.length > 0) {
          // Translate viewport strings first so top of page updates immediately, then remaining strings
          await fetchAndApplyChunk(prioArr, targetLang, langGen, titleEl);
          if (langGen !== activeLangGeneration || targetLang !== currentLang) return;
          await fetchAndApplyChunk(restArr, targetLang, langGen, titleEl);
        } else {
          await fetchAndApplyChunk([...prioArr, ...restArr], targetLang, langGen, titleEl);
        }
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

    if (langGen === activeLangGeneration && targetLang === currentLang && typeof window !== "undefined" && typeof CustomEvent === "function") {
      window.dispatchEvent(new CustomEvent("belarus:language-applied", { detail: meta }));
    }
  }

  function getBcp47Lang(code = currentLang) {
    const clean = String(code || "ru").trim();
    if (!clean || clean === "ru") return "ru-RU";
    const map = {
      be: "be-BY",
      en: "en-US",
      uk: "uk-UA",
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
      vi: "vi-VN",
      th: "th-TH",
      id: "id-ID",
      ka: "ka-GE",
      hy: "hy-AM",
      az: "az-AZ",
      kk: "kk-KZ",
      uz: "uz-UZ",
      "zh-cn": "zh-CN",
      "zh-tw": "zh-TW",
    };
    return map[clean.toLowerCase()] || clean;
  }

  async function translateTextsAsync(rawTexts, targetLang = currentLang) {
    const inputs = Array.isArray(rawTexts) ? rawTexts.map((t) => String(t ?? "")) : [];
    const lang = getLanguageMeta(targetLang || currentLang).code;
    if (!inputs.length || lang === "ru") return inputs;

    const results = new Array(inputs.length);
    const missingNorms = [];
    const missingSet = new Set();

    inputs.forEach((raw, idx) => {
      const clean = raw.replace(/\s+/g, " ").trim();
      if (!clean) {
        results[idx] = raw;
        return;
      }
      const syncHit = translateTextSync(clean, lang);
      if (syncHit !== null) {
        results[idx] = syncHit;
      } else if (!missingSet.has(clean)) {
        missingSet.add(clean);
        missingNorms.push(clean);
      }
    });

    if (missingNorms.length > 0 && typeof fetch === "function") {
      const fetched = await translateBatchViaWorker(missingNorms, lang, fetch).catch(() => new Map());
      let still = missingNorms.filter((s) => !fetched.has(s));
      if (still.length > 0) {
        const gtx = await translateBatchViaGoogleGtx(still, lang, fetch).catch(() => new Map());
        for (const [k, v] of gtx.entries()) fetched.set(k, v);
        still = missingNorms.filter((s) => !fetched.has(s));
      }
      if (still.length > 0 && still.length <= 20) {
        const mm = await translateBatchViaMyMemory(still, lang, fetch).catch(() => new Map());
        for (const [k, v] of mm.entries()) fetched.set(k, v);
      }
      if (fetched.size > 0) {
        const cache = getPhraseMap(lang);
        for (const [k, v] of fetched.entries()) cache.set(k, v);
        savePhraseMap(lang);
      }
    }

    const cache = getPhraseMap(lang);
    for (let i = 0; i < inputs.length; i += 1) {
      if (results[i] !== undefined) continue;
      const clean = inputs[i].replace(/\s+/g, " ").trim();
      results[i] = translateTextSync(clean, lang) || cache.get(clean) || inputs[i];
    }
    return results;
  }

  async function translateTextAsync(text, targetLang = currentLang) {
    const clean = String(text ?? "").trim();
    if (!clean) return clean;
    const out = await translateTextsAsync([clean], targetLang);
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
      applyLanguageToDom(currentLang);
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
      };
      const moreTitles = {
        ru: "Выбрать любой другой язык",
        be: "Выбраць любую іншую мову",
        en: "Choose any other language",
      };
      const baseLabel = isPrimary
        ? moreLabels[currentLang] || moreLabels.ru
        : `${meta.flag} ${meta.nativeName} ▾`;
      moreBtn.textContent = isTranslatingNow ? `⏳ ${isPrimary ? meta.short : `${meta.flag} ${meta.nativeName}`}…` : baseLabel;
      moreBtn.title = moreTitles[currentLang] || moreTitles.ru;
    }
    const modal = document.getElementById("lang-picker-backdrop");
    if (modal) {
      modal.querySelectorAll("[data-lang-option]").forEach((btn) => {
        const active = btn.dataset.langOption === currentLang;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    }
  }

  async function setLanguage(code, { persist = true, applyDom = true } = {}) {
    const clean = String(code || "ru").trim() || "ru";
    const meta = getLanguageMeta(clean);
    if (meta.code !== currentLang) {
      activeLangGeneration += 1;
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
      listEl.innerHTML = `<div class="lang-picker-empty">Язык не найден. Попробуйте ввести по-русски или по-английски.</div>`;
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
    switcher.className = "lang-switcher-root";
    switcher.setAttribute("role", "group");
    switcher.setAttribute("aria-label", "Выбор языка сайта");
    switcher.setAttribute("data-no-translate", "true");

    for (const lang of PRIMARY_LANGUAGES) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "lang-chip-btn";
      btn.dataset.langChip = lang.code;
      btn.textContent = lang.short;
      btn.title = lang.nativeName;
      btn.addEventListener("click", () => setLanguage(lang.code));
      switcher.append(btn);
    }

    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.id = "lang-more-btn";
    moreBtn.className = "lang-more-btn";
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
    backdrop.className = "lang-picker-backdrop";
    backdrop.hidden = true;
    backdrop.setAttribute("role", "dialog");
    backdrop.setAttribute("aria-modal", "true");
    backdrop.setAttribute("aria-labelledby", "lang-picker-title");
    backdrop.setAttribute("data-no-translate", "true");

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
      if (e.key === "Escape" && !backdrop.hidden) closePicker();
    });

    renderLanguageList("");
    syncSwitcherUi();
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

  function init() {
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
    openPicker,
    closePicker,
    init,
  };
});
