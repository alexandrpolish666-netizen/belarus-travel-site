(() => {
  const PLACE_PHOTO_SPOTS = {
    mir: [
      { title: "Отражение в замковом пруду", lat: 53.45015, lon: 26.4731, bestTime: "Закат (за 40 мин до захода)", tip: "Стань у деревянного мостика с южной стороны пруда — все 5 башен ровно отражаются в воде." },
      { title: "Дорожка вдоль земляного вала", lat: 53.45255, lon: 26.4712, bestTime: "Утро, 08:30–10:30", tip: "Мягкий утренний свет подчёркивает белые ниши на красной кирпичной кладке." },
    ],
    nesvizh: [
      { title: "Замковая дамба через Бернардинский пруд", lat: 53.2241, lon: 26.6889, bestTime: "Рассвет или «золотой час» перед закатом", tip: "Лучшая панорама на главный фасад и барочные шпили над гладью озера." },
      { title: "Ратушная аллея Старого парка", lat: 53.2219, lon: 26.6939, bestTime: "Предвечерний свет, 17:00–19:00", tip: "Живописная перспектива на дворец и купол костёла Божьего Тела из тенистых дубов." },
    ],
    lida: [
      { title: "Восточный берег замкового рва", lat: 53.8877, lon: 25.3046, bestTime: "Утро до 11:00", tip: "Видны переход от бутового камня к кирпичу и мощная угловая башня Гедимина." },
      { title: "Площадь у памятника Гедимину", lat: 53.8897, lon: 25.3019, bestTime: "Вечер и сумерки (включается подсветка)", tip: "Удобный широкий кадр целиком без завала перспектив." },
    ],
    grodno: [
      { title: "Виадук и склон Замковой горы", lat: 53.6772, lon: 23.8226, bestTime: "Вторая половина дня", tip: "Каменный арочный мост и башня Старого замка эффектно смотрятся на фоне синего Немана." },
      { title: "Правый берег Немана (внизу у набережной)", lat: 53.6754, lon: 23.8255, bestTime: "Закат, 19:00–20:30", tip: "Снизу виден величественный силуэт сразу обоих королевских замков на высоком обрыве." },
    ],
    kolozha: [
      { title: "Южная кромка Коложского парка", lat: 53.6780, lon: 23.8181, bestTime: "За 1 час до заката", tip: "Тёплое боковое солнце выделяет деревянную стену 1853 года и вставки-майолики." },
      { title: "Смотровая тропа над Неманом", lat: 53.6790, lon: 23.8172, bestTime: "Утро, 09:00–11:00", tip: "В кадр попадает храм XII века целиком вместе с излучиной Немана." },
    ],
    torhovaya: [
      { title: "Смотровая балкона у Советской площади", lat: 53.6776, lon: 23.8286, bestTime: "Сумерки и час фонарей", tip: "Тёплый свет ретро-фонарей и мощёная перспектива старинных фасадов." },
      { title: "Перекрёсток с Фарным костёлом", lat: 53.6783, lon: 23.8304, bestTime: "Утро без толп (до 10:00)", tip: "Чистый перспективный кадр вдоль исторической застройки XIX века." },
    ],
    gervyaty: [
      { title: "Центральная аллея парка со статуями апостолов", lat: 54.6852, lon: 26.1378, bestTime: "Западный свет вечером", tip: "Шпиль высотой 61 метр идеально центрируется между стрижеными туями." },
      { title: "Мостик через речку Лоша с востока", lat: 54.6863, lon: 26.1398, bestTime: "Рассветное утро", tip: "Традиционный пейзажный ракурс на красную неоготику среди зелёного луга." },
    ],
    kossovo: [
      { title: "Парадная терраса в саду со стороны озера", lat: 52.7618, lon: 25.1112, bestTime: "Утро (09:00–11:30)", tip: "Снизу белый дворец со 12 зубчатыми башенками выглядит как настоящий парящий замок." },
      { title: "Тропинка к усадьбе Тадеуша Костюшко", lat: 52.7627, lon: 25.1155, bestTime: "Золотой час перед закатом", tip: "В одном кадре помещаются и сказочный дворец на холме, и соломенная крыша усадьбы." },
    ],
    ruzhany: [
      { title: "Перед триумфальной брамой", lat: 52.8634, lon: 24.8936, bestTime: "Полдень / мягкая облачность", tip: "Отчётливо видны восстановленные аркадные флигели и гербы Сапег." },
      { title: "Склон за главным руинированным корпусом", lat: 52.8657, lon: 24.8924, bestTime: "Закат", tip: "Драматические тени колоннады и аркады бывшего дворцового театра." },
    ],
    kamenets: [
      { title: "Холм у мостика через Лесную", lat: 52.3989, lon: 23.8237, bestTime: "Вечернее солнце (с 17:00)", tip: "30-метровая Вежа XIII века освещается тёплым светом на фоне зелёного холма." },
      { title: "Подножие западного склона", lat: 52.4002, lon: 23.8241, bestTime: "Утро, 09:00–10:30", tip: "Снимок снизу вверх акцентирует мощную корону из 14 зубцов." },
    ],
    polotsk: [
      { title: "Набережная Западной Двины у подножия собора", lat: 55.4847, lon: 28.7652, bestTime: "Полдень / послеобеденный свет", tip: "Белые башни виленского барокко высоко возносятся над широкой рекой." },
      { title: "Двор у Борисова камня", lat: 55.4867, lon: 28.7661, bestTime: "Любое дневное время", tip: "Рядом древний валун XII века и западный фасад Софийского собора." },
    ],
    euphrosyne: [
      { title: "Липовая аллея перед Спасским собором", lat: 55.4896, lon: 28.7738, bestTime: "Утро (до 11:00)", tip: "Видны ступенчатые закомары XII века и золотой шлемовидный купол." },
      { title: "Берег Полоты к западу от монастыря", lat: 55.4906, lon: 28.7721, bestTime: "Закат", tip: "Спокойный панорамный кадр монастырских стен и золотых глав в закатном небе." },
    ],
    minsk: [
      { title: "Фонтан и скамейки площади Свободы", lat: 53.9029, lon: 27.5579, bestTime: "Вечернее включение огней", tip: "Белая ратуша с портиком видна полностью вместе с часовой башней." },
      { title: "Верхний город со стороны Архикафедрального собора", lat: 53.9021, lon: 27.5554, bestTime: "Утро до полудня", tip: "Удобная точка без плотного транспортного потока на переднем плане." },
    ],
    troitskoye: [
      { title: "Горбатый мостик на Остров Мужества", lat: 53.9106, lon: 27.5529, bestTime: "Закат над Свислочью", tip: "Открыточный ракурс на пастельные домики Троицкого предместья с отражением в воде." },
      { title: "Внутренний дворик на ул. Богдановича", lat: 53.9091, lon: 27.5552, bestTime: "День / лёгкое солнце", tip: "Черепичные крыши, кованые фонари и уютная брусчатка старого Минска." },
    ],
    gomel: [
      { title: "Панорама со смотровой площадки Киевского спуска", lat: 52.4235, lon: 31.0185, bestTime: "Утро, 08:30–10:30", tip: "Открывается вид на дворец Паскевичей, Лебяжий пруд и собор Петра и Павла." },
      { title: "Партерная клумба перед главным портиком", lat: 52.4247, lon: 31.0156, bestTime: "Предзакатное солнце", tip: "Классический симметричный ракурс с колоннами и башней обозрения." },
    ],
    krasnybereg: [
      { title: "Аллея английского парка перед главным входом", lat: 53.0507, lon: 29.3298, bestTime: "Вторая половина дня", tip: "В кадр целиком попадают островерхие крыши, флюгеры и башенки терема XIX века." },
      { title: "Берег реки Добосна со стороны усадьбы", lat: 53.0493, lon: 29.3314, bestTime: "Раннее утро", tip: "Мягкая дымка над рекой подчёркивает силуэт красных крыш и витражных окон." },
    ],
    zhilichi: [
      { title: "Курдонёр перед парадным портиком", lat: 53.1720, lon: 29.5135, bestTime: "Утро или предзакатный час", tip: "Видны белые коринфские колонны и оба изогнутых боковых крыла дворца." },
      { title: "Пруд в усадебном парке", lat: 53.1731, lon: 29.5162, bestTime: "Тихий вечер без ветра", tip: "Живописное отражение «Белорусского Версаля» среди старых лип и аллей." },
    ],
    "vitebsk-station": [
      { title: "Сквер на Привокзальной площади", lat: 55.1942, lon: 30.2022, bestTime: "Вечерняя подсветка фасада", tip: "Симметричный кадр портика, арочных окон и главных часов вокзала." },
      { title: "Перспектива с улицы Кирова", lat: 55.1939, lon: 30.2054, bestTime: "Утро, 09:00–11:00", tip: "Весь неоклассический ансамбль площади с панорамой на вокзал." },
    ],
    novogrudok: [
      { title: "Курган Бессмертия (смотровая горка)", lat: 53.6009, lon: 25.8266, bestTime: "Закат (с золотым светом на руинах)", tip: "Самый знаменитый панорамный вид на башни Щитовка и Костёльная над оврагом." },
      { title: "Подъём со стороны Фарного костёла", lat: 53.6022, lon: 25.8271, bestTime: "Утренний свет", tip: "В одном кадре — древний замковый холм и храм, где венчался король Ягайло." },
    ],
  };

  const PLACE_AUDIO_QUESTS = {
    mir: {
      title: "Таинственный знак на южной стене",
      companionId: "brickfox",
      lines: [
        { speaker: "alice", text: "Присмотрись к южной стене Мирского замка — видишь светлый валун среди красного кирпича, похожий на голову барана?" },
        { speaker: "pet", text: "Фыр-фыр! По старой легенде, пока этот камень-талисман на месте, ни одна буря не сдвинет пятиугольные башни!" },
        { speaker: "alice", text: "А обойдя пруд на закате, ты увидишь сразу два образа замка: грозную крепость и отражённый в воде дворец." },
      ],
    },
    nesvizh: {
      title: "Остров, дамба и тайный ход",
      companionId: "scrollwing",
      lines: [
        { speaker: "alice", text: "Представь XVI век: этот ров наполнялся водой по команде, и Несвижский дворец превращался в неприступный остров!" },
        { speaker: "pet", text: "Чив-чив! А над бастионами всё ещё летают легенды о тайном подземном тоннеле до самого Мира — правда, археологи пока находят лишь древние кладовые." },
        { speaker: "alice", text: "Обрати внимание на герб чёрного орла у парадных ворот — это знак князей Радзивиллов." },
      ],
    },
    lida: {
      title: "Дозор на каменной галерее",
      companionId: "towerbug",
      lines: [
        { speaker: "alice", text: "Подними взгляд вверх по 12-метровой стене Лидского замка: внизу лежат огромные валуны, а выше идёт красная кирпичная кладка." },
        { speaker: "pet", text: "Ш-ш-ш… слышишь звон шпор на деревянном настиле? В XIV веке тут несли дозор воины князя Гедимина!" },
        { speaker: "alice", text: "Летом во дворе замка и сегодня проходят рыцарские турниры с настоящими доспехами и стрельбой из лука." },
      ],
    },
    grodno: {
      title: "Два берега королевских времён",
      companionId: "ironowl",
      lines: [
        { speaker: "alice", text: "Над высоким обрывом Немана стоят сразу два соседа: суровый Старый замок и светлый Новый дворец XVIII века." },
        { speaker: "pet", text: "У-у-ух! С моего наблюдательного пункта видно самый старый арочный мост Беларуси, соединяющий эпохи Витовта, Стефана Батория и последних королей Речи Посполитой." },
        { speaker: "alice", text: "Выйди на виадук — отсюда хорошо видно, как замок защищал изгиб реки." },
      ],
    },
    kolozha: {
      title: "Голос глиняных голосников XII века",
      companionId: "riverbloom",
      lines: [
        { speaker: "alice", text: "Остановись у цветной стены Коложской церкви: эти глянцевые плитки-майолики обожгли мастера ещё восемьсот пятьдесят лет назад!" },
        { speaker: "pet", text: "Цок-цок! А внутри стены спрятаны сотни полых глиняных кувшинов — голосников, поэтому даже шёпот под сводами звучит звонко и чисто!" },
        { speaker: "alice", text: "Удивительно, как деревянная южная стена XIX века бережно дополняет древние валуны." },
      ],
    },
    torhovaya: {
      title: "Шаги по старой брусчатке",
      companionId: "riverbloom",
      lines: [
        { speaker: "alice", text: "Пройди по пешеходной мостовой: когда-то здесь шумели купеческие лавки, аптеки и типографии старого Гродно." },
        { speaker: "pet", text: "Смотри на кованые балкончики и старые фонари — каждый фасад здесь словно шкатулка с историями горожан!" },
        { speaker: "alice", text: "В сумерках уличные фонари отражаются от брусчатки особенно тепло." },
      ],
    },
    gervyaty: {
      title: "Каменные стрелы в небо",
      companionId: "spirestag",
      lines: [
        { speaker: "alice", text: "Подними голову: башня Троицкого костёла в Гервятах взлетает вверх на 61 метр — выше двадцатиэтажного дома!" },
        { speaker: "pet", text: "Мои рога теряются в вышине… Строители растворяли в кладке куриные яйца для особой прочности кирпича, а вокруг высадили настоящий сад." },
        { speaker: "alice", text: "Послушай тишину парка среди статуй апостолов — кажется, ты попал в средневековую сказку." },
      ],
    },
    kossovo: {
      title: "Двенадцать башен календаря",
      companionId: "scrollwing",
      lines: [
        { speaker: "alice", text: "Сосчитай высокие зубчатые башенки Дворца Пусловских: их ровно двенадцать — по одной на каждый месяц года!" },
        { speaker: "pet", text: "А четыре самые высокие в центре — как главные урожайные месяцы. Ходят слухи, что в одном из залов был пол со стеклом и золотыми рыбками!" },
        { speaker: "alice", text: "Всего через пару минут пешком стоит уютный домик-музей Тадеуша Костюшко." },
      ],
    },
    ruzhany: {
      title: "Театр при свечах в бывшей столице Сапег",
      companionId: "brickfox",
      lines: [
        { speaker: "alice", text: "Шагни в арку Ружанской брамы — в XVIII веке здесь принимали послов и ставили оперы с собственной труппой из ста артистов." },
        { speaker: "pet", text: "Прячусь за белой колоннадой! Даже в величественных руинах чувствуется размах «белорусского Версаля» Сапег." },
        { speaker: "alice", text: "Каждый год колоннаду аккуратно укрепляют и возвращают ей светлый облик." },
      ],
    },
    kamenets: {
      title: "Тридцать метров кирпичной стражи",
      companionId: "stonewatch",
      lines: [
        { speaker: "alice", text: "Приложи ладонь к толстой стене Каменецкой вежи: с XIII века она выдержала десятки осад без единого пролома!" },
        { speaker: "pet", text: "Гр-р-р-р! Стены толщиной в два с половиной метра, а сверху — четырнадцать широких зубцов. С моей вершины был виден каждый всадник за многие вёрсты!" },
        { speaker: "alice", text: "Не зря по имени этой древней башни зовут всю лесную округу Беловежской пущи." },
      ],
    },
    polotsk: {
      title: "Где XI век хранит фундамент под барокко",
      companionId: "lightcat",
      lines: [
        { speaker: "alice", text: "Коснувшись тёплой белой штукатурки Полоцкой Софии, спустись взглядом к цоколю: внизу спрятаны камни самого XI века!" },
        { speaker: "pet", text: "Мур-р-р… Мне больше всего нравится час, когда под высокими сводами звучит концертный орган." },
        { speaker: "alice", text: "А рядом лежит древний Борисов камень с таинственной надписью XII столетия." },
      ],
    },
    euphrosyne: {
      title: "Фрески зодчего Иоанна",
      companionId: "scrollwing",
      lines: [
        { speaker: "alice", text: "Перед тобой редчайшее чудо: Спасо-Преображенский собор дошёл до нас почти целиком с середины XII века!" },
        { speaker: "pet", text: "Посмотри на ступенчатые полукруги-кокошники под главным куполом — мастера выложили их вручную 850 лет назад." },
        { speaker: "alice", text: "Внутри до сих пор раскрывают древние фрески под слоями веков." },
      ],
    },
    minsk: {
      title: "Мелодия на площади Свободы",
      companionId: "towerbug",
      lines: [
        { speaker: "alice", text: "Слушай! Когда часы на башне Минской ратуши бьют новый час, над Верхним городом плывёт старинная мелодия." },
        { speaker: "pet", text: "Тёплая белая классика с четырьмя колоннами — любимый ориентир всех минских путешественников." },
        { speaker: "alice", text: "Отсюда всего три минуты пешком до смотровой у Свислочи и набережной." },
      ],
    },
    troitskoye: {
      title: "Пастельные крыши у старого мостика",
      companionId: "riverbloom",
      lines: [
        { speaker: "alice", text: "Сделай шаг по горбатому мостику: черепичные крыши Троицкого предместья отражаются в реке Свислочь, как акварельная открытка." },
        { speaker: "pet", text: "В одном из уютных двориков раньше жила семья поэта Максима Богдановича!" },
        { speaker: "alice", text: "Самый красивый кадр здесь получается на закате, когда зажигаются мягкие фонарики." },
      ],
    },
    gomel: {
      title: "Над изгибом реки Сож",
      companionId: "lightcat",
      lines: [
        { speaker: "alice", text: "Пройди через кованую ограду в Гомельский парк — перед тобой белый классический дворец Румянцевых и Паскевичей." },
        { speaker: "pet", text: "Мяу! В пруду рядом плавают белые и чёрные лебеди, а с башни обозрения весь парк как на ладони." },
        { speaker: "alice", text: "Отсюда рукой подать до знаменитой набережной Сожа." },
      ],
    },
    krasnybereg: {
      title: "Островерхий терем среди английского сада",
      companionId: "spirestag",
      lines: [
        { speaker: "alice", text: "Разве эта усадьба не похожа на сказочный замок с обложки? Архитектор соединил сразу готику, ренессанс и яркие изразцы!" },
        { speaker: "pet", text: "На каждой башенке блестит резной флюгер, а по краю крыши прячутся декоративные горгульи-водостоки!" },
        { speaker: "alice", text: "Загляни в витражные окна: в ясный день внутри играет разноцветный свет." },
      ],
    },
    zhilichi: {
      title: "Золочёные розетки старого курдонёра",
      companionId: "stonewatch",
      lines: [
        { speaker: "alice", text: "Жиличский дворец Булгаков называют одним из самых богато украшенных памятников классицизма — тут больше сотни комнат!" },
        { speaker: "pet", text: "Осторожно, не забудь поднять глаза на потолки анфилады — там сохранилась тончайшая реставрированная лепнина!" },
        { speaker: "alice", text: "А за дворцом прячется тихий пруд и парк с вековыми липами." },
      ],
    },
    "vitebsk-station": {
      title: "Парадные ворота города Шагала",
      companionId: "ironowl",
      lines: [
        { speaker: "alice", text: "Витебский вокзал 1950-х встречает гостей монументальными колоннами, высокими арками и большими часами над главным входом." },
        { speaker: "pet", text: "Через этот узел с 1866 года прибывали поезда художников, поэтов и путешественников к Западной Двине!" },
        { speaker: "alice", text: "Вечером свет в высоких арочных окнах делает фасад похожим на торжественный дворец." },
      ],
    },
    novogrudok: {
      title: "Ветер первой столицы на Замковой горе",
      companionId: "ironowl",
      lines: [
        { speaker: "alice", text: "Поднимись на гребень Новогрудской Замковой горы — отсюда открывается панорама на десятки километров вокруг!" },
        { speaker: "pet", text: "Две древние руины башен — Щитовка и Костёльная — помнят XIII век, князя Миндовга и семь каменных башен великой крепости!" },
        { speaker: "alice", text: "На закате красные кирпичи руин вспыхивают янтарным светом." },
      ],
    },
  };

  const PET_ACCESSORIES = {
    brass_monocle: { id: "brass_monocle", name: "Латунный монокль", icon: "🧐", desc: "Для знатоков гербов и мелкой лепнины." },
    velvet_beret: { id: "velvet_beret", name: "Берет художника", icon: "🎨", desc: "Выдаётся за охоту за фасадами и витражами." },
    compass_charm: { id: "compass_charm", name: "Бронзовый компас", icon: "🧭", desc: "Для искателей сторожевых башен и донжонов." },
    archive_scroll: { id: "archive_scroll", name: "Свиток летописца", icon: "📜", desc: "За найденные старинные таблички и фрески." },
    lantern_clip: { id: "lantern_clip", name: "Магический фонарь", icon: "🏮", desc: "Освещает ночные экскурсии и подземные ходы." },
    crown_pin: { id: "crown_pin", name: "Значок хранителя", icon: "👑", desc: "Редкая награда за фото-бинго деталей." },
  };

  const PET_MOODS = {
    curious: { id: "curious", name: "Любопытный исследователь", icon: "✨", desc: "Ушки на макушке в поиске секретов кладки." },
    inspired: { id: "inspired", name: "Вдохновлённый романтик", icon: "🌟", desc: "Ловит золотой свет на закате у башен." },
    knightly: { id: "knightly", name: "Рыцарская отвага", icon: "🛡", desc: "Готов к турнирам и средневековым легендам." },
    festive: { id: "festive", name: "Праздничное настроение", icon: "🎉", desc: "Любит замковые фестивали и музыку." },
  };

  const DETAIL_BINGO_ITEMS = {
    mir: [
      { title: "Белые оштукатуренные ниши на башне", hint: "Характерный декор белорусской готики на красном кирпиче.", accessoryId: "velvet_beret" },
      { title: "Каменная баранья голова в кладке", hint: "Знаменитый древний талисман на южной стене замка.", moodId: "curious" },
      { title: "Пятиугольная башня-брама", hint: "Центральный въезд, куда раньше поднимался деревянный мост.", accessoryId: "compass_charm" },
    ],
    nesvizh: [
      { title: "Часовая башня парадного двора", hint: "Сложный барочный силуэт в центре ансамбля.", accessoryId: "brass_monocle" },
      { title: "Чёрный орёл с гербом Радзивиллов", hint: "Украшает парадный въезд и фронтоны дворца.", accessoryId: "crown_pin" },
      { title: "Бастионный земляной вал и ров", hint: "Фортификация XVI века вокруг всего комплекса.", moodId: "knightly" },
    ],
    lida: [
      { title: "Переход от валунной кладки к кирпичу", hint: "Виден в нижнем поясе 12-метровых стен.", accessoryId: "compass_charm" },
      { title: "Угловая башня Гедимина", hint: "Мощная северо-восточная башня XIV века.", moodId: "knightly" },
      { title: "Деревянная боевая галерея под крышей", hint: "Ход для защитников вдоль верхней части стен." },
    ],
    grodno: [
      { title: "Арочный каменный мост к Старому замку", hint: "Один из самых старых мостов Беларуси над сухим рвом.", accessoryId: "compass_charm" },
      { title: "Ажурные балконы Нового замка", hint: "Рококо и классицизм королевской резиденции XVIII века.", accessoryId: "brass_monocle" },
    ],
    kolozha: [
      { title: "Шлифованные разноцветные валуны в стене", hint: "Визитная карточка гродненской архитектурной школы XII века.", accessoryId: "archive_scroll" },
      { title: "Поливные керамические плитки-кресты (майолика)", hint: "Цветные глазурованные вставки, сохранившиеся со времён древней Руси.", moodId: "inspired" },
    ],
    torhovaya: [
      { title: "Старый кованый фонарь на мостовой", hint: "Вдоль пешеходной Советской стоят ретро-фонари.", accessoryId: "lantern_clip" },
      { title: "Резной деревянный или лепной балкончик XIX века", hint: "Сохранился на фасадах купеческих домов.", accessoryId: "velvet_beret" },
    ],
    gervyaty: [
      { title: "Ажурное окно-роза над западным входом", hint: "Символ неоготических храмов с цветным витражом.", accessoryId: "velvet_beret" },
      { title: "Стрельчатые контрфорсы и пинакли", hint: "Каменные опоры, поддерживающие стены к небу.", moodId: "inspired" },
      { title: "Одна из 12 статуй апостолов в саду", hint: "Стоят полукругом в ландшафтном парке перед костёлом." },
    ],
    kossovo: [
      { title: "Восьмигранная зубчатая башенка", hint: "Одна из 12 башен, символизирующих месяцы года.", accessoryId: "crown_pin" },
      { title: "Высокое стрельчатое окно парадного зала", hint: "Создаёт лёгкий сказочный ритм белого фасада.", moodId: "inspired" },
    ],
    ruzhany: [
      { title: "Арка триумфальной въездной брамы", hint: "Белоснежный въезд с фигурными флигелями.", accessoryId: "brass_monocle" },
      { title: "Полукруглая колоннада-аркада", hint: "Соединяла дворец и театр Сапег.", moodId: "festive" },
    ],
    kamenets: [
      { title: "Корона из 14 квадратных зубцов наверху", hint: "Венчает 30-метровую башню XIII века.", accessoryId: "compass_charm" },
      { title: "Узкая вертикальная бойница в кирпиче", hint: "Служила защитникам и для света на винтовой лестнице.", moodId: "knightly" },
    ],
    polotsk: [
      { title: "Две симметричные барочные колокольни", hint: "Работа Яна Глаубица в стиле виленского барокко.", accessoryId: "archive_scroll" },
      { title: "Борисов камень XII века у стен собора", hint: "Древний валун с высеченным крестом и надписью.", moodId: "curious" },
    ],
    euphrosyne: [
      { title: "Ступенчатые кокошники под золотым куполом", hint: "Древнерусская форма XII века зодчего Иоанна.", accessoryId: "archive_scroll" },
      { title: "Узкие полукруглые апсиды с востока", hint: "Характерная черта храмов полоцкой школы.", moodId: "inspired" },
    ],
    minsk: [
      { title: "Башенные часы и шпиль с флюгером", hint: "Каждый час ратуша отбивает мелодию на площади Свободы.", accessoryId: "lantern_clip" },
      { title: "Коринфский портик главного входа", hint: "Четыре стройные белые колонны под треугольным фронтоном.", accessoryId: "brass_monocle" },
    ],
    troitskoye: [
      { title: "Черепичная двускатная крыша с мансардой", hint: "Характерный силуэт застройки XIX века.", accessoryId: "velvet_beret" },
      { title: "Чугунная уличная табличка или фонарь во дворике", hint: "Детали старого губернского Минска.", accessoryId: "lantern_clip" },
    ],
    gomel: [
      { title: "Классический портик со скульптурами и куполом", hint: "Центральная композиция дворца Румянцевых и Паскевичей.", accessoryId: "crown_pin" },
      { title: "Чугунные или ажурные ворота парка над Сожем", hint: "Украшают вход к собору и аллее.", moodId: "festive" },
    ],
    krasnybereg: [
      { title: "Флюгер или горгулья-водосток на крыше", hint: "Сказочная деталь эклектики Евгения Шретера.", accessoryId: "lantern_clip" },
      { title: "Разноцветные изразцы и неоготические окна", hint: "Превращают усадьбу Козелл-Поклевских в терем.", moodId: "festive" },
    ],
    zhilichi: [
      { title: "Коринфский портик с фронтоном", hint: "Главный парадный акцент дворца Булгаков.", accessoryId: "brass_monocle" },
      { title: "Изогнутые боковые крылья с колоннами", hint: "Образуют гармоничный полукруг курдонёра.", moodId: "inspired" },
    ],
    "vitebsk-station": [
      { title: "Циферблат вокзальных часов над портиком", hint: "Венчает главный фасад со стороны улицы Кирова.", accessoryId: "compass_charm" },
      { title: "Колонны и высокие арочные окна 1950-х", hint: "Образец парадного неоклассицизма.", moodId: "curious" },
    ],
    novogrudok: [
      { title: "Уцелевшая руина башни Щитовка", hint: "Главный страж Замковой горы над городом.", accessoryId: "compass_charm" },
      { title: "Фрагмент Костёльной башни на склоне", hint: "Сохранившаяся часть семибашенного замка ВКЛ.", moodId: "knightly" },
    ],
  };

  function getUpcomingEvents(referenceDate = new Date()) {
    const baseUtc = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate()));
    const addDays = (days) => new Date(baseUtc.getTime() + days * 86400000).toISOString().slice(0, 10);
    const nextSeasonalDate = (monthOneBased, dayOfMonth) => {
      let year = baseUtc.getUTCFullYear();
      let candidate = new Date(Date.UTC(year, monthOneBased - 1, dayOfMonth));
      if (candidate.getTime() < baseUtc.getTime() - 86400000) {
        year += 1;
        candidate = new Date(Date.UTC(year, monthOneBased - 1, dayOfMonth));
      }
      return candidate.toISOString().slice(0, 10);
    };

    const helpers = window.__belarusGuideHelpers;
    const templates = [
      { id: "mir-night-torch", placeId: "mir", category: "Ночные экскурсии", icon: "🕯", title: "Ночная театрализованная экскурсия «Тайны Мирского замка»", dateIso: addDays(2), timeHint: "20:30 · внутренний дворик и башня", description: "Вечерний обход замковых галерей при свете фонарей с историями князей Ильиничей и Радзивиллов." },
      { id: "nesvizh-organ-fest", placeId: "nesvizh", category: "Фестивали", icon: "🎼", title: "Вечер барочной музыки и прогулка по парку Радзивиллов", dateIso: addDays(3), timeHint: "18:00 · Театральный зал", description: "Старинные камерные пьесы в парадных залах Несвижского дворца и вечерняя подсветка дамбы." },
      { id: "zhilichi-restoration", placeId: "zhilichi", category: "Реставрации", icon: "🏛", title: "Открытие обновлённого лепного потолка и южного флигеля", dateIso: addDays(9), timeHint: "10:00–17:00 · Жиличский дворец", description: "Реставраторы завершили восстановление золочёных розеток и парадной анфилады XIX века." },
      { id: "lida-knight-sword", placeId: "lida", category: "Рыцарские турниры", icon: "⚔", title: "Рыцарский турнир «Меч Лидского замка»", dateIso: addDays(14), timeHint: "12:00–20:00 · замковый двор", description: "Средневековые поединки латников, стрельба из лука, ремесленная ярмарка и огненное шоу у стен XIV века." },
      { id: "grodno-old-castle-restoration", placeId: "grodno", category: "Реставрации", icon: "🧱", title: "Новая экспозиция ренессансной въездной галереи Старого замка", dateIso: addDays(21), timeHint: "10:00–18:00 · Старый замок", description: "Открытие обновлённых королевских интерьеров эпохи Стефана Батория и смотровой галереи над Неманом." },
      { id: "kossovo-ball-spring", placeId: "kossovo", category: "Ночные экскурсии", icon: "✨", title: "Костюмированный вечер в залах Дворца Пусловских", dateIso: addDays(28), timeHint: "19:00 · Белый и Чёрный залы", description: "Прогулка по восстановленным анфиладам дворца и обзор 12 башен в вечерней подсветке." },
      { id: "polotsk-organ-evening", placeId: "polotsk", category: "Фестивали", icon: "🎹", title: "Органный концерт при свечах в Софийском соборе", dateIso: nextSeasonalDate(5, 18), timeHint: "17:00 · концертный зал собора", description: "Живой голос органа под сводами виленского барокко и спуск к древней кладке XI века." },
      { id: "novogrudok-medieval", placeId: "novogrudok", category: "Рыцарские турниры", icon: "🛡", title: "Фестиваль исторической реконструкции на Замковой горе", dateIso: nextSeasonalDate(7, 6), timeHint: "Весь день · у Щитовки и Костёльной башни", description: "Походные лагеря, мастер-классы кузнецов и историческая музыка на древнем городище." },
    ];

    return templates
      .map((ev) => {
        const place = helpers?.getPlaceById?.(ev.placeId);
        const evMs = Date.parse(`${ev.dateIso}T00:00:00Z`);
        const daysUntil = Math.round((evMs - baseUtc.getTime()) / 86400000);
        return {
          ...ev,
          placeName: place?.name || ev.placeId,
          town: place?.town || "",
          region: place?.region || "",
          daysUntil,
        };
      })
      .sort((a, b) => a.dateIso.localeCompare(b.dateIso));
  }

  function encodePassportToken(data) {
    const payload = {
      v: 1,
      n: String(data.name || "Путешественник").trim().slice(0, 28),
      vis: Array.isArray(data.visited) ? data.visited.slice(0, 24) : [],
      ver: Array.isArray(data.verified) ? data.verified.slice(0, 24) : [],
      pet: data.activeCreatureId || "stonewatch",
      acc: data.activeAccessory || "",
      mood: data.activeMood || "",
      bingo: Math.max(0, Number(data.bingoCount) || 0),
      pts: Math.max(0, Number(data.points) || 0),
    };
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    let bin = "";
    for (let i = 0; i < bytes.length; i += 1) bin += String.fromCharCode(bytes[i]);
    return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
  }

  function decodePassportToken(rawToken) {
    const clean = String(rawToken || "").trim();
    if (!clean || clean.length > 2048) return null;
    try {
      const b64 = clean.replace(/-/g, "+").replace(/_/g, "/") + "==".slice(0, (4 - (clean.length % 4)) % 4);
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i += 1) bytes[i] = bin.charCodeAt(i);
      const parsed = JSON.parse(new TextDecoder().decode(bytes));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
      const cleanIdList = (arr) =>
        Array.isArray(arr)
          ? arr
              .filter((id) => typeof id === "string" && /^[a-z0-9-]{2,32}$/.test(id.trim()))
              .map((id) => id.trim())
              .slice(0, 24)
          : [];
      const petRaw = typeof parsed.pet === "string" ? parsed.pet.trim() : "stonewatch";
      const safePet = /^[a-z0-9_-]{2,32}$/.test(petRaw) ? petRaw : "stonewatch";
      const safeAcc =
        typeof parsed.acc === "string" && Object.prototype.hasOwnProperty.call(PET_ACCESSORIES, parsed.acc)
          ? parsed.acc
          : "";
      const safeMood =
        typeof parsed.mood === "string" && Object.prototype.hasOwnProperty.call(PET_MOODS, parsed.mood)
          ? parsed.mood
          : "";
      return {
        name:
          String(parsed.n || "Путешественник")
            .replace(/[\u0000-\u001F\u007F<>]/g, " ")
            .trim()
            .slice(0, 28) || "Путешественник",
        visited: cleanIdList(parsed.vis),
        verified: cleanIdList(parsed.ver),
        activeCreatureId: safePet,
        activeAccessory: safeAcc,
        activeMood: safeMood,
        bingoCount: Math.max(0, Math.min(100, Math.round(Number(parsed.bingo) || 0))),
        points: Math.max(0, Math.min(100000, Math.round(Number(parsed.pts) || 0))),
      };
    } catch {
      return null;
    }
  }

  function getTravelerRankUi(points) {
    const val = Number(points) || 0;
    if (val >= 900) return { title: "Великий хранитель Беларуси", badge: "👑" };
    if (val >= 450) return { title: "Хранитель замков", badge: "🏰" };
    if (val >= 180) return { title: "Знаток маршрутов", badge: "🧭" };
    if (val >= 50) return { title: "Исследователь", badge: "🎒" };
    return { title: "Новичок тропы", badge: "🌱" };
  }

  function computeStamps(visitedList = [], verifiedList = []) {
    const helpers = window.__belarusGuideHelpers;
    const allPlaces = helpers?.getAllPlaces?.() || [];
    const seen = new Set([...(visitedList || []), ...(verifiedList || [])]);
    const regions = [
      "Минская область",
      "Гродненская область",
      "Брестская область",
      "Витебская область",
      "Гомельская область",
      "Могилёвская область",
    ];
    return regions.map((region) => {
      const inRegion = allPlaces.filter((p) => p.region === region);
      const got = inRegion.filter((p) => seen.has(p.id)).length;
      return {
        region,
        shortName: region.replace(" область", ""),
        visitedCount: got,
        totalCount: inRegion.length,
        stamped: got > 0,
        completed: got > 0 && got >= inRegion.length,
      };
    });
  }

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getUnlockedGear(detailBingo = {}) {
    const accessories = new Set();
    const moods = new Set();
    for (const [placeId, list] of Object.entries(detailBingo || {})) {
      const items = DETAIL_BINGO_ITEMS[placeId] || [];
      for (const idx of Array.isArray(list) ? list : []) {
        const it = items[Number(idx)];
        if (!it) continue;
        if (it.accessoryId && PET_ACCESSORIES[it.accessoryId]) accessories.add(it.accessoryId);
        if (it.moodId && PET_MOODS[it.moodId]) moods.add(it.moodId);
      }
    }
    return { accessories, moods };
  }

  function countBingoTotal(detailBingo = {}) {
    let total = 0;
    for (const arr of Object.values(detailBingo || {})) {
      if (Array.isArray(arr)) total += arr.length;
    }
    return total;
  }

  function buildYandexPanoramaLink(lat, lon, name) {
    const params = new URLSearchParams({
      ll: `${lon.toFixed(6)},${lat.toFixed(6)}`,
      z: "17",
      l: "stv,sta",
      text: name || "",
    });
    return `https://yandex.ru/maps/?${params.toString()}`;
  }

  function commonsPhotoUrl(file, width = 960) {
    if (!file) return "./belarus-fallback.svg";
    const base = `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}`;
    return width ? `${base}?width=${width}` : base;
  }

  function commonsPageUrl(file) {
    if (!file) return "https://commons.wikimedia.org/";
    return `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(String(file).replace(/ /g, "_"))}`;
  }

  const PLACE_ARCHIVE_COMPARISON = {
    mir: {
      eraLabel: "1901–1914 гг. · архивное фото",
      archiveFile: "Mirski zamak. Мірскі замак (M. Bystydzienski, 1901-14).jpg",
      archiveWidth: 0,
      archiveCredit: "М. Быстыдзенский, 1901–1914",
      restorationNote: "После реставрации по инвентарям XVI–XVIII вв. замку вернули крытые боевые галереи, башенные кровли и парадный дворик.",
    },
    nesvizh: {
      eraLabel: "1900 г. · архивное фото",
      archiveFile: "Niaśviž, Radzivił, Brama. Нясьвіж, Радзівіл, Брама (1900).jpg",
      archiveWidth: 960,
      archiveCredit: "Архивный снимок комплекса Радзивиллов, 1900 г.",
      restorationNote: "К 2012 году воссоздали барочный шпиль часовой башни, росписи парадных залов и дамбу через Бернардинский пруд.",
    },
    lida: {
      eraLabel: "1912 г. · архивное фото",
      archiveFile: "Lida, Zamkavaja. Ліда, Замкавая (1912).jpg",
      archiveWidth: 0,
      archiveCredit: "Архивный снимок Лидского замка, 1912 г.",
      restorationNote: "Угловую башню Гедимина, верхние ярусы стен и деревянную боевую галерею восстановили для посещения в 2010 году.",
    },
    grodno: {
      eraLabel: "1935 г. · архивное фото",
      archiveFile: "Horadnia, Nioman, Stary zamak. Горадня, Нёман, Стары замак (06.1935).jpg",
      archiveWidth: 0,
      archiveCredit: "Вид с Немана на Старый замок, июнь 1935 г.",
      restorationNote: "С 2017 года идёт научная реставрация въездной брамы, королевской каменицы и наблюдательной башни над Неманом.",
    },
    kolozha: {
      eraLabel: "1892 г. · архивное фото",
      archiveFile: "Horadnia, Kałoža. Горадня, Каложа (1892).jpg",
      archiveWidth: 0,
      archiveCredit: "Архивная фотография Коложской церкви, 1892 г.",
      restorationNote: "Утраченную южную стену заменили лёгким деревянным срубом, бережно сохранив валуны, майолики и голосники XII века.",
    },
    torhovaya: {
      eraLabel: "1902 г. · ул. Виленская / Советская",
      archiveFile: "Horadnia, Vilenskaja. Горадня, Віленская (1902).jpg",
      archiveWidth: 960,
      archiveCredit: "Старая открытка исторической улицы Гродно, 1902 г.",
      restorationNote: "Бывшая купеческая магистраль стала пешеходной зоной с историческими фасадами, вывесками и коваными фонарями.",
    },
    gervyaty: {
      eraLabel: "1915 г. · архивное фото",
      archiveFile: "Gierviaty. Гервяты (1915).jpg",
      archiveWidth: 0,
      archiveCredit: "Архивный снимок Троицкого костёла, 1915 г.",
      restorationNote: "61-метровая неоготическая башня сохранилась без перестроек, а вокруг вырос ухоженный парк со статуями апостолов.",
    },
    kossovo: {
      eraLabel: "1915–1916 гг. · архивное фото",
      archiveFile: "Kosaŭ, Pusłoŭski. Косаў, Пуслоўскі (1915-16).jpg",
      archiveWidth: 0,
      archiveCredit: "Дворец Пусловских до разрушений XX века, 1915–1916 гг.",
      restorationNote: "За 15 лет реставрации дворец Пусловских вновь обрёл 12 зубчатых башен, белые залы и смотровые террасы.",
    },
    ruzhany: {
      eraLabel: "1901–1914 гг. · архивное фото",
      archiveFile: "Ružany, Sapieha, Brama. Ружаны, Сапега, Брама (1901-14).jpg",
      archiveWidth: 960,
      archiveCredit: "Въездная брама дворца Сапег, 1901–1914 гг.",
      restorationNote: "Восстановлены парадная триумфальная брама и боковые флигели, где работает музей истории рода Сапег.",
    },
    kamenets: {
      eraLabel: "1939 г. · архивное фото",
      archiveFile: "Kamianiec, Piaresmyk. Камянец, Пярэсмык (1939).jpg",
      archiveWidth: 0,
      archiveCredit: "Каменецкая башня на архивном снимке 1939 г.",
      restorationNote: "Стены XIII века укрепили от выветривания, восстановили 14 зубцов короны и открыли панорамную площадку наверху.",
    },
    polotsk: {
      eraLabel: "1915–1917 гг. · архивная открытка",
      archiveFile: "Polotsk - Saint Sophia Cathedral facade postcard (1915-1917) - Polotsk Museum-Reserve.jpg",
      archiveWidth: 0,
      archiveCredit: "Открытка из собрания Полоцкого музея-заповедника, 1915–1917 гг.",
      restorationNote: "Белоснежным башням вернули первоначальную пластику, а в крипте раскрыли фундамент и апсиды XI столетия.",
    },
    euphrosyne: {
      eraLabel: "1916 г. · архивная открытка",
      archiveFile: "Polotsk - Convent of Saint Euphrosyne view from across the river postcard (1916) - Polotsk Museum-Reserve.jpg",
      archiveWidth: 0,
      archiveCredit: "Панорама монастыря на открытке 1916 г.",
      restorationNote: "Реставраторы бережно расчищают подлинные фрески XII века, скрытые под записями прошлых столетий.",
    },
    minsk: {
      eraLabel: "1834 г. · до сноса ратуши",
      archiveFile: "Miensk, Vysoki Rynak. Менск, Высокі Рынак (1834).jpg",
      archiveWidth: 960,
      archiveCredit: "Исторический вид Минской ратуши 1834 г. (до сноса в 1857 г.)",
      restorationNote: "Воссоздана по старинным чертежам в 2004 году на площади Свободы с действующими часами и портиком.",
    },
    troitskoye: {
      eraLabel: "1914–1918 гг. · архивное фото",
      archiveFile: "Miensk, Trajeckaja hara. Менск, Траецкая гара (1914-18).jpg",
      archiveWidth: 960,
      archiveCredit: "Архивная панорама Троицкого предместья, 1914–1918 гг.",
      restorationNote: "В 1980-е годы квартал отреставрировали, вернув черепичные скаты крыш и атмосферу старого губернского Минска.",
    },
    gomel: {
      eraLabel: "1920–1930-е · архивное фото",
      archiveFile: "Gomel Palace from Sozh River (late 1920s - early 1930s).jpg",
      archiveWidth: 0,
      archiveCredit: "Дворец Румянцевых и Паскевичей со стороны Сожа, 1920–1930-е",
      restorationNote: "Парковому ансамблю вернули скульптуры фронтона, золочёную анфиладу и обзорную башню над Сожем.",
    },
    krasnybereg: {
      eraLabel: "1941–1944 гг. · архивное фото",
      archiveFile: "Krasny Bierah, Kozieł Pakleŭski. Красны Бераг, Козел Паклеўскі (1941-44).jpg",
      archiveWidth: 0,
      archiveCredit: "Архивная фотография усадьбы Козелл-Поклевских, 1941–1944 гг.",
      restorationNote: "Терему вернули витражи, разноцветные изразцы, резные флюгеры и потолочную роспись разных эпох.",
    },
    zhilichi: {
      eraLabel: "1914 г. · фото Я. Булгака",
      archiveFile: "Dobasna, Bułhak. Добасна, Булгак (J. Bułhak, 1914).jpg",
      archiveWidth: 960,
      archiveCredit: "Ян Булгак, архивный снимок 1914 г.",
      restorationNote: "Реставрация восстановила богатое лепное убранство парадного курдонёра, золочёные розетки и паркет.",
    },
    "vitebsk-station": {
      eraLabel: "1901–1918 гг. · первый вокзал",
      archiveFile: "Viciebsk, Vakzalny. Віцебск, Вакзальны (1901-18).jpg",
      archiveWidth: 960,
      archiveCredit: "Историческое здание Витебского вокзала, 1901–1918 гг.",
      restorationNote: "Главный фасад с арками и часами бережно поддерживается в первозданном неоклассическом облике.",
    },
    novogrudok: {
      eraLabel: "1908 г. · архивное фото",
      archiveFile: "Navahradak, Kavalskaja. Наваградак, Кавальская (1908).jpg",
      archiveWidth: 960,
      archiveCredit: "Руины Новогрудского замка на снимке 1908 г.",
      restorationNote: "Руины башен Щитовка и Костёльная законсервированы, а на Замковой горе устроены смотровые маршруты.",
    },
  };

  // --- Place Modal Extensions (Archive Slider, Photo Spots, 1-min Audioquest, Detail Bingo) ---

  let activeAudioQuestTimer = null;
  let activeAudioQuestSeq = 0;
  let currentModalPlaceId = null;

  function stopAudioQuestPlayback({ preserveStatus = false } = {}) {
    activeAudioQuestSeq += 1;
    if (activeAudioQuestTimer) {
      clearInterval(activeAudioQuestTimer);
      activeAudioQuestTimer = null;
      if (window.jarvisVoice?.isPlaying?.("alice")) {
        window.jarvisVoice.stop();
      }
    }
    document.querySelectorAll(".audioquest-line.is-active").forEach((el) => el.classList.remove("is-active"));
    const status = document.getElementById("enh-audioquest-status");
    const btn = document.getElementById("enh-audioquest-play");
    if (status && !preserveStatus) status.textContent = enhTx("Готово к запуску (~1 минута).");
    if (btn) btn.textContent = enhTx("▶ Включить радиоспектакль");
  }

  const ENH_DICTS = {
    be: {
      "Голосовой ввод (нажмите и говорите)": "Галасавы ўвод (націсніце і гаварыце)",
      "Говорить голосом (как в Gemini)": "Гаварыць голасам (як у Gemini)",
      "Остановить запись и отправить": "Спыніць запіс і адправіць",
      "Слушаю… Говорите": "Слухаю… Гаварыце",
      "Слышу вас…": "Чую вас…",
      "Запись голоса… Нажмите ⏹ чтобы отправить": "Запіс голасу… Націсніце ⏹, каб адправіць",
      "Распознаю речь…": "Распазнаю маўленне…",
      "Отменить голосовой ввод": "Адмяніць галасавы ўвод",
      Отменить: "Адмяніць",
      "Разрешите доступ к микрофону в браузере.": "Дазвольце доступ да мікрафона ў браўзеры.",
      "Микрофон не найден.": "Мікрафон не знойдзены.",
      "Голос не услышан, попробуйте ближе к микрофону.": "Голас не пачуты, паспрабуйце бліжэй да мікрафона.",
      "Сервер распознавания речи не настроен.": "Сервер распазнавання маўлення не наладжаны.",
      "Не удалось разобрать слова. Повторите, пожалуйста.": "Не ўдалося разабраць словы. Паўтарыце, калі ласка.",
      "Не удалось отправить запись на распознавание.": "Не ўдалося адправіць запіс на распазнаванне.",
      "Речь не распознана — попробуйте сказать чуть громче.": "Маўленне не распазнана — паспрабуйце сказаць крыху гучней.",
      "Голосовой ввод не поддерживается в этом браузере.": "Галасавы ўвод не падтрымліваецца ў гэтым браўзеры.",
      "ПАСПОРТ ПУТЕШЕСТВЕННИКА ПО БЕЛАРУСИ": "ПАШПАРТ ПАДАРОЖНІКА ПА БЕЛАРУСІ",
      "Архитектурный атлас и коллекция хранителей": "Архітэктурны атлас і калекцыя захавальнікаў",
      Путешественник: "Падарожнік",
      очков: "балаў",
      "Посещено памятников": "Наведана помнікаў",
      "Штампов областей": "Штампаў абласцей",
      "Найдено в фото-бинго": "Знойдзена ў фота-бінга",
      Спутник: "Спадарожнік",
      Зубр: "Зубр",
      из: "з",
      мест: "месцаў",
      "дет.": "дэт.",
      "Создано в Путеводителе по архитектуре Беларуси": "Створана ў Даведніку па архітэктуры Беларусі",
      "ПУТЕВОДИТЕЛЬ ПО АРХИТЕКТУРЕ БЕЛАРУСИ": "ДАВЕДНІК ПА АРХІТЭКТУРЫ БЕЛАРУСІ",
      "ГРАМОТА ИССЛЕДОВАТЕЛЯ": "ГРАМАТА ДАСЛЕДЧЫКА",
      "Награждается за изучение замков, храмов и исторических городов": "Узнагароджваецца за вывучэнне замкаў, храмаў і гістарычных гарадоў",
      Звание: "Званне",
      "Верный спутник экспедиции": "Верны спадарожнік экспедыцыі",
      "Дата выдачи": "Дата выдачы",
      "Юный гид Алиса · Гимназия № 2 г. Минска": "Юны гід Аліса · Гімназія № 2 г. Мінска",
      "Интерактивное сравнение было и стало": "Інтэрактыўнае параўнанне было і стала",
      "🕰 Было / Стало · архив и современность": "🕰 Было / Стала · архіў і сучаснасць",
      "Было 50% / Стало 50%": "Было 50% / Стала 50%",
      "Было": "Было",
      "Стало": "Стала",
      "сейчас": "цяпер",
      "Сейчас": "Цяпер",
      "Сравнение было и стало для": "Параўнанне было і стала для",
      "Архив Wikimedia Commons ↗": "Архіў Wikimedia Commons ↗",
      "Точки лучшего ракурса и панорама": "Пункты найлепшага ракурсу і панарама",
      "Живые панорамы и «точка лучшего ракурса»": "Жывыя панарамы і «пункт найлепшага ракурсу»",
      "Проверенные точки съёмки, где фасад или отражение в воде раскрываются лучше всего.": "Правераныя пункты здымкі, дзе фасад або адлюстраванне ў вадзе раскрываюцца найлепш.",
      "🌐 Панорама ↗": "🌐 Панарама ↗",
      "📍 На карте ↗": "📍 На карце ↗",
      "Аудиоквест в формате радиоспектакля": "Аўдыяквест у фармаце радыёспектакля",
      "Аудиоквест-спектакль (~1 мин)": "Аўдыяквест-спектакль (~1 мін)",
      "Диалог Алисы и спутника": "Дыялог Алісы і спадарожніка",
      "также включается автоматически в радиусе 600 м по GPS.": "таксама ўключаецца аўтаматычна ў радыусе 600 м па GPS.",
      "▶ Включить радиоспектакль": "▶ Уключыць радыёспектакль",
      "■ Стоп": "■ Стоп",
      "■ Остановить спектакль": "■ Спыніць спектакль",
      "Готово к запуску (~1 минута).": "Гатова да запуску (~1 хвіліна).",
      "Готовим сцену с Алисой…": "Рыхтуем сцэну з Алісай…",
      "Звучит радиоспектакль со спутником": "Гучыць радыёспектакль са спадарожнікам",
      "Радиоспектакль завершён!": "Радыёспектакль завершаны!",
      "Озвучка браузера недоступна — читайте сценарий ниже.": "Агучка браўзера недаступная — чытайце сцэнарый ніжэй.",
      "💬 Алиса": "💬 Аліса",
      "Режим Охотник за деталями": "Рэжым Паляўнічы за дэталямі",
      "Охотник за деталями (Фото-бинго)": "Паляўнічы за дэталямі (Фота-бінга)",
      "Находи мелкие элементы архитектуры по фото или на месте (+15 очков), чтобы открывать аксессуары и редкие эмоции для питомцев.": "Знаходзь дробныя элементы архітэктуры па фота ці на месцы (+15 балаў), каб адкрываць аксесуары і рэдкія эмоцыі для гадаванцаў.",
      "+15 очков исследователя": "+15 балаў даследчыка",
      "Награда:": "Узнагарода:",
      "📷 По фото": "📷 Па фота",
      "✔ Найдено": "✔ Знойдзена",
      "Нашли на месте": "Знайшлі на месцы",
      "Исторический облик": "Гістарычнае аблічча",
      "Архитектурный памятник бережно сохранён и открыт для путешественников.": "Архітэктурны помнік беражліва захаваны і адкрыты для падарожнікаў.",
      "Зубр — хранитель": "Зубр — захавальнік",
      "Огненный лис — хранитель": "Вогненны ліс — захавальнік",
      "Кирпичный лис — хранитель": "Цагляны ліс — захавальнік",
      "Пергаментный чиж — хранитель": "Пергаментны чыж — захавальнік",
      "Башенный ёж — хранитель": "Вежавы вожык — захавальнік",
      "Железный филин — хранитель": "Жалезны пугач — захавальнік",
      "Филин обыкновенный — хранитель": "Пугач звычайны — захавальнік",
      "Речная белка — хранитель": "Рачная вавёрка — захавальнік",
      "Шпилевой олень — хранитель": "Шпілевы алень — захавальнік",
      "Светлячковый кот — хранитель": "Светлячковы кот — захавальнік",
      "Огненный лис": "Вогненны ліс",
      "Кирпичный лис": "Цагляны ліс",
      "Свиточный чиж": "Скруткавы чыж",
      "Башенный ёж": "Вежавы вожык",
      "Железный филин": "Жалезны пугач",
      "Речная белка": "Рачная вавёрка",
      "Шпилевой олень": "Шпілевы алень",
      "Европейский зубр": "Еўрапейскі зубр",
      "Лучистый кот": "Прамяністы кот",
      "Букля": "Букля",
      "1901–1914 гг. · архивное фото": "1901–1914 гг. · архіўнае фота",
      "М. Быстыдзенский, 1901–1914": "М. Быстыдзенскі, 1901–1914",
      "После реставрации по инвентарям XVI–XVIII вв. замку вернули крытые боевые галереи, башенные кровли и парадный дворик.": "Пасля рэстаўрацыі па інвентарах XVI–XVIII стст. замку вярнулі крытыя баявыя галерэі, дахі вежаў і парадны дворык.",
      "Берет художника": "Берэт мастака",
      "Бронзовый компас": "Бронзавы компас",
      "Латунный монокль": "Латуневы манокль",
      "Свиток летописца": "Скрутак летапісца",
      "Магический фонарь": "Магічны ліхтар",
      "Значок хранителя": "Значок захавальніка",
      "Любопытный исследователь": "Цікаўны даследчык",
      "Вдохновлённый романтик": "Натхнёны рамантык",
      "Рыцарская отвага": "Рыцарская адвага",
      "Праздничное настроение": "Святочны настрой",
    },
    en: {
      "Голосовой ввод (нажмите и говорите)": "Voice input (tap and speak)",
      "Говорить голосом (как в Gemini)": "Speak by voice (like Gemini)",
      "Остановить запись и отправить": "Stop recording and send",
      "Слушаю… Говорите": "Listening… Speak",
      "Слышу вас…": "I hear you…",
      "Запись голоса… Нажмите ⏹ чтобы отправить": "Recording voice… Press ⏹ to send",
      "Распознаю речь…": "Recognizing speech…",
      "Отменить голосовой ввод": "Cancel voice input",
      Отменить: "Cancel",
      "Разрешите доступ к микрофону в браузере.": "Please allow microphone access in your browser.",
      "Микрофон не найден.": "Microphone not found.",
      "Голос не услышан, попробуйте ближе к микрофону.": "No voice heard, try speaking closer to the microphone.",
      "Сервер распознавания речи не настроен.": "Speech recognition server is not configured.",
      "Не удалось разобрать слова. Повторите, пожалуйста.": "Could not understand the words. Please try again.",
      "Не удалось отправить запись на распознавание.": "Failed to send recording for recognition.",
      "Речь не распознана — попробуйте сказать чуть громче.": "Speech not recognized — try speaking a little louder.",
      "Голосовой ввод не поддерживается в этом браузере.": "Voice input is not supported in this browser.",
      "ПАСПОРТ ПУТЕШЕСТВЕННИКА ПО БЕЛАРУСИ": "BELARUS TRAVELER PASSPORT",
      "Архитектурный атлас и коллекция хранителей": "Architectural atlas & guardian collection",
      Путешественник: "Traveler",
      очков: "pts",
      "Посещено памятников": "Landmarks visited",
      "Штампов областей": "Region stamps",
      "Найдено в фото-бинго": "Found in photo bingo",
      Спутник: "Companion",
      Зубр: "Bison",
      из: "of",
      мест: "places",
      "дет.": "items",
      "Создано в Путеводителе по архитектуре Беларуси": "Created in the Architecture of Belarus Guide",
      "ПУТЕВОДИТЕЛЬ ПО АРХИТЕКТУРЕ БЕЛАРУСИ": "ARCHITECTURE OF BELARUS GUIDE",
      "ГРАМОТА ИССЛЕДОВАТЕЛЯ": "EXPLORER CERTIFICATE",
      "Награждается за изучение замков, храмов и исторических городов": "Awarded for exploring castles, churches, and historic towns",
      Звание: "Rank",
      "Верный спутник экспедиции": "Faithful expedition companion",
      "Дата выдачи": "Date issued",
      "Юный гид Алиса · Гимназия № 2 г. Минска": "Young guide Alice · Gymnasium No. 2, Minsk",
      "Интерактивное сравнение было и стало": "Interactive before & after comparison",
      "🕰 Было / Стало · архив и современность": "🕰 Then / Now · archive & present",
      "Было 50% / Стало 50%": "Then 50% / Now 50%",
      "Было": "Then",
      "Стало": "Now",
      "сейчас": "today",
      "Сейчас": "Today",
      "Сравнение было и стало для": "Then and now comparison for",
      "Архив Wikimedia Commons ↗": "Wikimedia Commons Archive ↗",
      "Точки лучшего ракурса и панорама": "Best viewpoints & panorama spots",
      "Живые панорамы и «точка лучшего ракурса»": "Live panoramas & best photo viewpoints",
      "Проверенные точки съёмки, где фасад или отражение в воде раскрываются лучше всего.": "Verified vantage points where the facade or water reflection looks its finest.",
      "🌐 Панорама ↗": "🌐 Panorama ↗",
      "📍 На карте ↗": "📍 On map ↗",
      "Аудиоквест в формате радиоспектакля": "Audio quest radio play",
      "Аудиоквест-спектакль (~1 мин)": "Audio quest play (~1 min)",
      "Диалог Алисы и спутника": "Dialogue between Alice and companion",
      "также включается автоматически в радиусе 600 м по GPS.": "also starts automatically within 600 m by GPS.",
      "▶ Включить радиоспектакль": "▶ Play audio story",
      "■ Стоп": "■ Stop",
      "■ Остановить спектакль": "■ Stop audio story",
      "Готово к запуску (~1 минута).": "Ready to play (~1 minute).",
      "Готовим сцену с Алисой…": "Preparing scene with Alice…",
      "Звучит радиоспектакль со спутником": "Playing audio story with companion",
      "Радиоспектакль завершён!": "Audio story finished!",
      "Озвучка браузера недоступна — читайте сценарий ниже.": "Browser voice unavailable — read the script below.",
      "💬 Алиса": "💬 Alice",
      "Режим Охотник за деталями": "Detail Hunter mode",
      "Охотник за деталями (Фото-бинго)": "Detail Hunter (Photo Bingo)",
      "Находи мелкие элементы архитектуры по фото или на месте (+15 очков), чтобы открывать аксессуары и редкие эмоции для питомцев.": "Spot architectural details by photo or on site (+15 pts) to unlock accessories and rare companion moods.",
      "+15 очков исследователя": "+15 explorer points",
      "Награда:": "Reward:",
      "📷 По фото": "📷 By photo",
      "✔ Найдено": "✔ Found",
      "Нашли на месте": "Found on site",
      "Исторический облик": "Historical look",
      "Архитектурный памятник бережно сохранён и открыт для путешественников.": "The architectural monument is carefully preserved and open to visitors.",
      "Зубр — хранитель": "Bison — Guardian",
      "Огненный лис — хранитель": "Fire Fox — Guardian",
      "Кирпичный лис — хранитель": "Brick Fox — Guardian",
      "Пергаментный чиж — хранитель": "Scroll Siskin — Guardian",
      "Башенный ёж — хранитель": "Tower Hedgehog — Guardian",
      "Железный филин — хранитель": "Iron Owl — Guardian",
      "Филин обыкновенный — хранитель": "Eurasian Owl — Guardian",
      "Речная белка — хранитель": "River Squirrel — Guardian",
      "Шпилевой олень — хранитель": "Spire Stag — Guardian",
      "Светлячковый кот — хранитель": "Firefly Cat — Guardian",
      "Огненный лис": "Fire Fox",
      "Кирпичный лис": "Brick Fox",
      "Свиточный чиж": "Scroll Siskin",
      "Башенный ёж": "Tower Hedgehog",
      "Железный филин": "Iron Owl",
      "Речная белка": "River Squirrel",
      "Шпилевой олень": "Spire Stag",
      "Европейский зубр": "European Bison",
      "Лучистый кот": "Radiant Cat",
      "Букля": "Hedwig",
      "1901–1914 гг. · архивное фото": "1901–1914 · archival photo",
      "М. Быстыдзенский, 1901–1914": "M. Bystydzieński, 1901–1914",
      "После реставрации по инвентарям XVI–XVIII вв. замку вернули крытые боевые галереи, башенные кровли и парадный дворик.": "Following restoration based on 16th–18th century inventories, the castle regained its covered battle galleries, tower roofs, and main courtyard.",
      "Берет художника": "Artist Beret",
      "Бронзовый компас": "Bronze Compass",
      "Латунный монокль": "Brass Monocle",
      "Свиток летописца": "Chronicler Scroll",
      "Магический фонарь": "Magic Lantern",
      "Значок хранителя": "Guardian Badge",
      "Любопытный исследователь": "Curious Explorer",
      "Вдохновлённый романтик": "Inspired Romantic",
      "Рыцарская отвага": "Knightly Valor",
      "Праздничное настроение": "Festive Mood",
    },
    pl: {
      "Голосовой ввод (нажмите и говорите)": "Wprowadzanie głosowe (naciśnij i mów)",
      "Говорить голосом (как в Gemini)": "Mów głosowo (jak w Gemini)",
      "Остановить запись и отправить": "Zatrzymaj nagrywanie i wyślij",
      "Слушаю… Говорите": "Słucham… Mów",
      "Слышу вас…": "Słyszę cię…",
      "Запись голоса… Нажмите ⏹ чтобы отправить": "Nagrywanie głosu… Naciśnij ⏹, aby wysłać",
      "Распознаю речь…": "Rozpoznaję mowę…",
      "Отменить голосовой ввод": "Anuluj wprowadzanie głosowe",
      Отменить: "Anuluj",
      "Разрешите доступ к микрофону в браузере.": "Zezwól przeglądarce na dostęp do mikrofonu.",
      "Микрофон не найден.": "Nie znaleziono mikrofonu.",
      "Голос не услышан, попробуйте ближе к микрофону.": "Nie słychać głosu, spróbuj mówić bliżej mikrofonu.",
      "Сервер распознавания речи не настроен.": "Serwer rozpoznawania mowy nie jest skonfigurowany.",
      "Не удалось разобрать слова. Повторите, пожалуйста.": "Nie udało się zrozumieć słów. Powtórz, proszę.",
      "Не удалось отправить запись на распознавание.": "Nie udało się wysłać nagrania do rozpoznania.",
      "Речь не распознана — попробуйте сказать чуть громче.": "Nie rozpoznano mowy — spróbuj powiedzieć nieco głośniej.",
      "Голосовой ввод не поддерживается в этом браузере.": "Wprowadzanie głosowe nie jest obsługiwane w tej przeglądarce.",
      "ПАСПОРТ ПУТЕШЕСТВЕННИКА ПО БЕЛАРУСИ": "PASZPORT PODRÓŻNIKA PO BIAŁORUSI",
      "Архитектурный атлас и коллекция хранителей": "Atlas architektury i kolekcja strażników",
      Путешественник: "Podróżnik",
      очков: "pkt",
      "Посещено памятников": "Odwiedzone zabytki",
      "Штампов областей": "Pieczątki obwodów",
      "Найдено в фото-бинго": "Znaleziono w foto-bingo",
      Спутник: "Towarzysz",
      Зубр: "Żubr",
      из: "z",
      мест: "miejsc",
      "дет.": "elem.",
      "Создано в Путеводителе по архитектуре Беларуси": "Utworzono w Przewodniku po architekturze Białorusi",
      "ПУТЕВОДИТЕЛЬ ПО АРХИТЕКТУРЕ БЕЛАРУСИ": "PRZEWODNIK PO ARCHITEKTURZE BIAŁORUSI",
      "ГРАМОТА ИССЛЕДОВАТЕЛЯ": "DYPLOM ODKRYWCY",
      "Награждается за изучение замков, храмов и исторических городов": "Przyznawany za odkrywanie zamków, świątyń i historycznych miast",
      Звание: "Ranga",
      "Верный спутник экспедиции": "Wierny towarzysz wyprawy",
      "Дата выдачи": "Data wydania",
      "Юный гид Алиса · Гимназия № 2 г. Минска": "Młoda przewodniczka Alicja · Gimnazjum nr 2 w Mińsku",
      "Интерактивное сравнение было и стало": "Interaktywne porównanie: kiedyś i dziś",
      "🕰 Было / Стало · архив и современность": "🕰 Kiedyś / Dziś · archiwum i współczesność",
      "Было 50% / Стало 50%": "Kiedyś 50% / Dziś 50%",
      "Было": "Kiedyś",
      "Стало": "Dziś",
      "сейчас": "dziś",
      "Сейчас": "Dziś",
      "Сравнение было и стало для": "Porównanie kiedyś i dziś dla",
      "Архив Wikimedia Commons ↗": "Archiwum Wikimedia Commons ↗",
      "Точки лучшего ракурса и панорама": "Najlepsze punkty widokowe i panorama",
      "Живые панорамы и «точка лучшего ракурса»": "Panoramy i najlepsze punkty widokowe",
      "Проверенные точки съёмки, где фасад или отражение в воде раскрываются лучше всего.": "Sprawdzone punkty fotograficzne, z których fasada lub odbicie w wodzie prezentują się najlepiej.",
      "🌐 Панорама ↗": "🌐 Panorama ↗",
      "📍 На карте ↗": "📍 Na mapie ↗",
      "Аудиоквест в формате радиоспектакля": "Audioquest w formie słuchowiska",
      "Аудиоквест-спектакль (~1 мин)": "Audioquest-słuchowisko (~1 min)",
      "Диалог Алисы и спутника": "Rozmowa Alicji i towarzysza",
      "также включается автоматически в радиусе 600 м по GPS.": "uruchamia się też automatycznie w promieniu 600 m według GPS.",
      "▶ Включить радиоспектакль": "▶ Włącz słuchowisko",
      "■ Стоп": "■ Stop",
      "■ Остановить спектакль": "■ Zatrzymaj słuchowisko",
      "Готово к запуску (~1 минута).": "Gotowe do odtworzenia (~1 minuta).",
      "Готовим сцену с Алисой…": "Przygotowujemy scenę z Alicją…",
      "Звучит радиоспектакль со спутником": "Trwa słuchowisko z towarzyszem",
      "Радиоспектакль завершён!": "Słuchowisko zakończone!",
      "Озвучка браузера недоступна — читайте сценарий ниже.": "Lektor przeglądarki jest niedostępny — przeczytaj scenariusz poniżej.",
      "💬 Алиса": "💬 Alicja",
      "Режим Охотник за деталями": "Tryb Łowca Detali",
      "Охотник за деталями (Фото-бинго)": "Łowca Detali (Foto-bingo)",
      "Находи мелкие элементы архитектуры по фото или на месте (+15 очков), чтобы открывать аксессуары и редкие эмоции для питомцев.": "Znajduj detale architektoniczne na zdjęciach lub na miejscu (+15 pkt), aby odblokować akcesoria i rzadkie emocje towarzyszy.",
      "+15 очков исследователя": "+15 punktów odkrywcy",
      "Награда:": "Nagroda:",
      "📷 По фото": "📷 Ze zdjęcia",
      "✔ Найдено": "✔ Znaleziono",
      "Нашли на месте": "Znaleziono na miejscu",
      "Исторический облик": "Wygląd historyczny",
      "Архитектурный памятник бережно сохранён и открыт для путешественников.": "Zabytek architektury został starannie zachowany i udostępniony podróżnikom.",
      "Зубр — хранитель": "Żubr — opiekun",
      "Огненный лис — хранитель": "Ognisty lis — opiekun",
      "Кирпичный лис — хранитель": "Ceglany lis — opiekun",
      "Пергаментный чиж — хранитель": "Pergaminowy czyż — opiekun",
      "Башенный ёж — хранитель": "Basztowy jeż — opiekun",
      "Железный филин — хранитель": "Żelazny puchacz — opiekun",
      "Филин обыкновенный — хранитель": "Puchacz zwyczajny — opiekun",
      "Речная белка — хранитель": "Rzeczna wiewiórka — opiekun",
      "Шпилевой олень — хранитель": "Iglicowy jeleń — opiekun",
      "Светлячковый кот — хранитель": "Świetlikowy kot — opiekun",
      "Огненный лис": "Ognisty lis",
      "Кирпичный лис": "Ceglany lis",
      "Свиточный чиж": "Pergaminowy czyż",
      "Башенный ёж": "Basztowy jeż",
      "Железный филин": "Żelazny puchacz",
      "Речная белка": "Rzeczna wiewiórka",
      "Шпилевой олень": "Iglicowy jeleń",
      "Европейский зубр": "Żubr europejski",
      "Лучистый кот": "Świetlikowy kot",
      "Букля": "Hedwiga",
      "1901–1914 гг. · архивное фото": "1901–1914 · zdjęcie archiwalne",
      "М. Быстыдзенский, 1901–1914": "M. Bystydzieński, 1901–1914",
      "После реставрации по инвентарям XVI–XVIII вв. замку вернули крытые боевые галереи, башенные кровли и парадный дворик.": "Dzięki pracom konserwatorskim opartym na inwentarzach z XVI–XVIII w. zamek odzyskał zadaszone galerie bojowe, dachy wież oraz dziedziniec paradny.",
      "Отражение в замковом пруду": "Odbicie w zamkowym stawie",
      "Закат (за 40 мин до захода)": "Zachód słońca (40 min przed zmierzchem)",
      "Стань у деревянного мостика с южной стороны пруда — все 5 башен ровно отражаются в воде.": "Stań na drewnianym mostku po południowej stronie stawu — wszystkie 5 wież równomiernie odbija się w wodzie.",
      "Дорожка вдоль земляного вала": "Ścieżka wzdłuż ziemnego wału",
      "Утро, 08:30–10:30": "Poranek, 08:30–10:30",
      "Мягкий утренний свет подчёркивает белые ниши на красной кирпичной кладке.": "Miękkie poranne światło podkreśla białe tynkowane nisze w czerwonym ceglanym murze.",
      "Таинственный знак на южной стене": "Tajemniczy znak na południowej ścianie",
      "Присмотрись к южной стене Мирского замка — видишь светлый валун среди красного кирпича, похожий на голову барана?": "Przyjrzyj się południowej ścianie zamku w Mirze — widzisz jasny głaz wśród czerwonych cegieł przypominający głowę barana?",
      "Фыр-фыр! По старой легенде, пока этот камень-талисман на месте, ни одна буря не сдвинет пятиугольные башни!": "Fyr-fyr! Według starej legendy, dopóki ten kamień-talizman jest na miejscu, żadna burza nie ruszy pięciobocznych baszt!",
      "А обойдя пруд на закате, ты увидишь сразу два образа замка: грозную крепость и отражённый в воде дворец.": "A okrążając staw o zachodzie słońca, zobaczysz zamek w dwóch obliczach naraz: jako potężną twierdzę i pałac odbity w tafli wody.",
      "Белые оштукатуренные ниши на башне": "Białe tynkowane nisze na baszcie",
      "Характерный декор белорусской готики на красном кирпиче.": "Charakterystyczna dekoracja gotyku białoruskiego na tle czerwonej cegły.",
      "Каменная баранья голова в кладке": "Kamienna głowa barana w murze",
      "Знаменитый древний талисман на южной стене замка.": "Słynny dawny talizman wmurowany w południową ścianę zamku.",
      "Пятиугольная башня-брама": "Pięcioboczna wieża bramna",
      "Центральный въезд, куда раньше поднимался деревянный мост.": "Główny wjazd, do którego dawniej prowadził podnoszony drewniany most.",
      "Берет художника": "Beret artysty",
      "Бронзовый компас": "Brązowy kompas",
      "Латунный монокль": "Mosiężny monokl",
      "Свиток летописца": "Zwój kronikarza",
      "Магический фонарь": "Magiczna latarnia",
      "Значок хранителя": "Odznaka opiekuna",
      "Любопытный исследователь": "Ciekawski badacz",
      "Вдохновлённый романтик": "Natchniony romantyk",
      "Рыцарская отвага": "Rycerska odwaga",
      "Праздничное настроение": "Świąteczny nastrój",
    },
    it: {
      "Голосовой ввод (нажмите и говорите)": "Input vocale (premi e parla)",
      "Говорить голосом (как в Gemini)": "Parla a voce (come in Gemini)",
      "Остановить запись и отправить": "Ferma registrazione e invia",
      "Слушаю… Говорите": "Ascolto… Parla",
      "Слышу вас…": "Ti sento…",
      "Запись голоса… Нажмите ⏹ чтобы отправить": "Registrazione… Premi ⏹ per inviare",
      "Распознаю речь…": "Riconoscimento vocale…",
      "Отменить голосовой ввод": "Annulla input vocale",
      Отменить: "Annulla",
      "Разрешите доступ к микрофону в браузере.": "Consenti l'accesso al microfono nel browser.",
      "Микрофон не найден.": "Microfono non trovato.",
      "Голос не услышан, попробуйте ближе к микрофону.": "Voce non rilevata, avvicinati al microfono.",
      "Сервер распознавания речи не настроен.": "Server di riconoscimento vocale non configurato.",
      "Не удалось разобрать слова. Повторите, пожалуйста.": "Impossibile capire le parole. Riprova.",
      "Не удалось отправить запись на распознавание.": "Invio della registrazione non riuscito.",
      "Речь не распознана — попробуйте сказать чуть громче.": "Voce non riconosciuta — prova a parlare più forte.",
      "Голосовой ввод не поддерживается в этом браузере.": "L'input vocale non è supportato in questo browser.",
      "ПАСПОРТ ПУТЕШЕСТВЕННИКА ПО БЕЛАРУСИ": "PASSAPORTO DEL VIAGGIATORE IN BIELORUSSIA",
      "Архитектурный атлас и коллекция хранителей": "Atlante architettonico e collezione dei guardiani",
      Путешественник: "Viaggiatore",
      очков: "pt",
      "Посещено памятников": "Monumenti visitati",
      "Штампов областей": "Timbri regionali",
      "Найдено в фото-бинго": "Trovato nel foto-bingo",
      Спутник: "Compagno",
      Зубр: "Bisonte",
      из: "su",
      мест: "luoghi",
      "дет.": "elem.",
      "Создано в Путеводителе по архитектуре Беларуси": "Creato nella Guida all'architettura della Bielorussia",
      "ПУТЕВОДИТЕЛЬ ПО АРХИТЕКТУРЕ БЕЛАРУСИ": "GUIDA ALL'ARCHITETTURA DELLA BIELORUSSIA",
      "ГРАМОТА ИССЛЕДОВАТЕЛЯ": "ATTESTATO DI ESPLORATORE",
      "Награждается за изучение замков, храмов и исторических городов": "Assegnato per lo studio di castelli, chiese e città storiche",
      Звание: "Titolo",
      "Верный спутник экспедиции": "Fedele compagno di spedizione",
      "Дата выдачи": "Data di rilascio",
      "Юный гид Алиса · Гимназия № 2 г. Минска": "Giovane guida Alice · Ginnasio n. 2 di Minsk",
    },
  };

  function getActiveEnhLang() {
    return (
      window.__belarusI18n?.getLanguage?.() ||
      document.documentElement?.lang ||
      "ru"
    )
      .trim() || "ru";
  }

  let activeModalMissingCollector = null;
  const warmedModalEnhKeys = new Set();

  const EXTRA_ENH_WARM_STRINGS = [
    "🎧 Авто-аудиоквест в дороге",
    "Включите GPS-гид — Алиса предупредит о памятниках и расскажет историю вслух.",
    "🚶 Пешком · 600 м",
    "🚗 В машине · 2,5 км",
    "Свободные руки: ВКЛ",
    "Свободные руки: ВЫКЛ",
    "Включить авто-гид по GPS",
    "🟢 GPS-гид активен (выключить)",
    "Отслеживание геопозиции приостановлено.",
    "Геолокация не поддерживается этим браузером.",
    "Не удалось получить координаты GPS — проверь разрешение в браузере.",
    "Режим «Свободные руки» включён: Алиса сама зачитает историю при приближении к памятнику.",
    "Авто-озвучка в дороге выключена (будет появляться только карточка на экране).",
    "⏳ Подготовка…",
    "Аксессуар питомца",
    "Редкая эмоция питомца",
    "Найди деталь в Фото-бинго внутри карточки памятника!",
    "Открой деталь в Фото-бинго, чтобы разблокировать эмоцию!",
    "Все",
    "Фестивали",
    "Рыцарские турниры",
    "Ночные экскурсии",
    "Реставрации",
    "🔔 Напоминания в боте: ВКЛ",
    "🔕 Напоминания в боте: ВЫКЛ",
    "уже сегодня",
    "завтра",
    "через",
    "дн.",
    "Открыть памятник →",
    "Публичная ссылка на твой паспорт скопирована!",
    "Карточка-паспорт сохранена в PNG!",
    "📜 Грамота исследователя",
    "Новичок тропы",
    "Исследователь",
    "Знаток маршрутов",
    "Хранитель замков",
    "Великий хранитель Беларуси",
    "Минская",
    "Гродненская",
    "Брестская",
    "Витебская",
    "Гомельская",
    "Могилёвская",
    "Лис",
    "Зарянка",
    "Ёж",
    "Кот",
  ];

  function enhTx(ruText) {
    const clean = String(ruText || "").trim();
    const lang = getActiveEnhLang();
    if (!clean || lang === "ru") return clean;
    const dict = ENH_DICTS[lang];
    if (dict && Object.prototype.hasOwnProperty.call(dict, clean)) return dict[clean];
    const synced = window.__belarusI18n?.translateTextSync?.(clean, lang);
    if (synced) return synced;
    if (activeModalMissingCollector) activeModalMissingCollector.add(clean);
    return lang === "en" && ENH_DICTS.en?.[clean] ? ENH_DICTS.en[clean] : clean;
  }

  const warmedEnhLangs = new Set();
  function warmEnhLanguage(lang = getActiveEnhLang()) {
    const clean = String(lang || "ru").trim() || "ru";
    if (clean === "ru" || warmedEnhLangs.has(clean)) return;
    if (typeof window.__belarusI18n?.translateTextsAsync !== "function") return;
    warmedEnhLangs.add(clean);
    const baseKeys = ENH_DICTS[clean] ? [] : Object.keys(ENH_DICTS.en);
    const gearKeys = [
      ...Object.values(PET_ACCESSORIES).flatMap((a) => [a.name, a.desc]),
      ...Object.values(PET_MOODS).flatMap((m) => [m.name, m.desc]),
    ].filter(Boolean);
    const allStrings = Array.from(new Set([...baseKeys, ...EXTRA_ENH_WARM_STRINGS, ...gearKeys]));
    window.__belarusI18n
      .translateTextsAsync(allStrings, clean)
      .then(() => {
        if (getActiveEnhLang() !== clean) return;
        renderPetWardrobe();
        renderEventsSection();
        renderPassportSection();
        const certBtn = document.getElementById("quest-certificate-btn");
        if (certBtn) certBtn.textContent = enhTx("📜 Грамота исследователя");
        window.dispatchEvent(new CustomEvent("belarus:enh-warmed", { detail: { code: clean } }));
        if (currentModalPlaceId && !document.getElementById("place-details-modal")?.hidden) {
          renderPlaceModalEnhancements(currentModalPlaceId);
        }
      })
      .catch(() => {
        warmedEnhLangs.delete(clean);
      });
  }

  async function localizeEnhText(ruText) {
    const clean = String(ruText || "").trim();
    const lang = getActiveEnhLang();
    if (!clean || lang === "ru") return clean;
    try {
      if (typeof window.__belarusI18n?.translateTextAsync === "function") {
        return await window.__belarusI18n.translateTextAsync(clean, lang);
      }
    } catch {}
    return enhTx(clean);
  }

  function getSpeechRecognitionLocale() {
    try {
      if (typeof window.__belarusI18n?.getBcp47Lang === "function") {
        return window.__belarusI18n.getBcp47Lang();
      }
    } catch {}
    const raw = String(document.documentElement?.lang || "ru").trim();
    return raw === "ru" ? "ru-RU" : raw;
  }

  function getAliceWorkerCandidates() {
    const endpoints = [];
    const host = String(window.location?.hostname || "").toLowerCase();
    if (host !== "alexandrpolish666-netizen.github.io" && /^https?:$/i.test(window.location?.protocol || "")) {
      endpoints.push("/api/alice-worker");
    }
    const w =
      typeof window.getActiveAliceWorkerUrl === "function"
        ? window.getActiveAliceWorkerUrl()
        : window.ALICE_IMAGE_WORKER_URL || "";
    if (w && /^https:\/\//i.test(w) && !endpoints.includes(w)) {
      endpoints.push(w);
    }
    return endpoints;
  }

  async function verifyBingoDetailPhoto(file, placeId, item) {
    const endpoints = getAliceWorkerCandidates();
    if (!endpoints.length) return { available: false };
    try {
      const img = new Image();
      const url = URL.createObjectURL(file);
      const base64 = await new Promise((resolve, reject) => {
        img.onload = () => {
          try {
            const scale = Math.min(1, 768 / Math.max(img.width || 1, img.height || 1));
            const canvas = document.createElement("canvas");
            canvas.width = Math.max(1, Math.round(img.width * scale));
            canvas.height = Math.max(1, Math.round(img.height * scale));
            const ctx = canvas.getContext("2d");
            ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
            const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
            URL.revokeObjectURL(url);
            resolve(dataUrl.split(",")[1] || "");
          } catch (e) {
            URL.revokeObjectURL(url);
            reject(e);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error("Decode failed"));
        };
        img.src = url;
      });
      const place = window.__belarusGuideHelpers?.getPlaceById?.(placeId);
      let data = null;
      for (const ep of endpoints) {
        const ctrl = typeof AbortController === "function" ? new AbortController() : null;
        const timer = ctrl ? setTimeout(() => ctrl.abort(), 14000) : null;
        try {
          const res = await fetch(ep, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              mode: "verify-detail",
              placeId,
              placeName: place?.name || placeId,
              detailTitle: item.title,
              detailHint: item.hint,
              imageBase64: base64,
              mimeType: "image/jpeg",
            }),
            signal: ctrl?.signal,
          });
          if (!res.ok) continue;
          const parsed = await res.json().catch(() => null);
          if (parsed && parsed.available) {
            data = parsed;
            break;
          }
        } catch {}
        finally {
          if (timer) clearTimeout(timer);
        }
      }
      if (!data) return { available: false };
      return data;
    } catch {
      return { available: false };
    }
  }

  function unlockSiteBingoItem(placeId, idx) {
    const helpers = window.__belarusGuideHelpers;
    if (!helpers) return null;
    const st = helpers.getState();
    const nextBingo = JSON.parse(JSON.stringify(st.detailBingo || {}));
    if (!Array.isArray(nextBingo[placeId])) nextBingo[placeId] = [];
    const numIdx = Number(idx);
    const isNew = !nextBingo[placeId].includes(numIdx);
    if (isNew) {
      nextBingo[placeId].push(numIdx);
      nextBingo[placeId].sort((a, b) => a - b);
    }
    const item = (DETAIL_BINGO_ITEMS[placeId] || [])[numIdx];
    const nextAcc = !st.activeAccessory && item?.accessoryId ? item.accessoryId : st.activeAccessory;
    const nextMood = !st.activeMood && item?.moodId ? item.moodId : st.activeMood;
    helpers.setDetailBingoState({
      detailBingo: nextBingo,
      activeAccessory: nextAcc,
      activeMood: nextMood,
    });
    renderPetWardrobe();
    renderPassportSection();
    if (item?.accessoryId && PET_ACCESSORIES[item.accessoryId]) {
      const acc = PET_ACCESSORIES[item.accessoryId];
      helpers.showCompanionToast?.({
        icon: acc.icon,
        name: enhTx(acc.name),
        power: `${enhTx("Аксессуар питомца")} · ${enhTx(acc.desc)}`,
      });
    } else if (item?.moodId && PET_MOODS[item.moodId]) {
      const mood = PET_MOODS[item.moodId];
      helpers.showCompanionToast?.({
        icon: mood.icon,
        name: enhTx(mood.name),
        power: `${enhTx("Редкая эмоция питомца")} · ${enhTx(mood.desc)}`,
      });
    }
    return { isNew, item };
  }

  function renderPlaceModalEnhancements(placeId) {
    currentModalPlaceId = placeId;
    stopAudioQuestPlayback();
    const modal = document.getElementById("place-details-modal");
    const body = modal?.querySelector(".place-details-body");
    const actionsEl = modal?.querySelector(".place-details-actions");
    const helpers = window.__belarusGuideHelpers;
    if (!body || !actionsEl || !helpers) return;
    const place = helpers.getPlaceById(placeId);
    if (!place) return;

    let host = document.getElementById("place-enhancements-host");
    if (!host) {
      host = document.createElement("div");
      host.id = "place-enhancements-host";
      body.insertBefore(host, actionsEl);
    }
    host.className = "notranslate";
    host.setAttribute("translate", "no");
    host.setAttribute("data-no-translate", "true");

    const spots = PLACE_PHOTO_SPOTS[placeId] || [];
    const quest = PLACE_AUDIO_QUESTS[placeId];
    const questPet = (helpers.getCreatures?.() || []).find((c) => c.id === quest?.companionId) || { icon: "🦊", name: "Спутник" };
    const bingoItems = DETAIL_BINGO_ITEMS[placeId] || [];
    const st = helpers.getState();
    const doneSet = new Set(Array.isArray(st.detailBingo?.[placeId]) ? st.detailBingo[placeId] : []);

    const missingEnhStrings = new Set();
    const activeLangNow = getActiveEnhLang();
    activeModalMissingCollector = activeLangNow !== "ru" ? missingEnhStrings : null;

    // Decorate modal companion label with active accessory/mood
    const narratorBold = document.querySelector("#narrator b");
    if (narratorBold) {
      narratorBold.setAttribute("data-no-translate", "true");
      if (narratorBold.dataset.origPlaceId !== placeId || !narratorBold.dataset.origBaseName) {
        const creaturesList = helpers.getCreatures?.() || [];
        const foundList = Array.isArray(st.found) ? st.found : [];
        const companionObj =
          creaturesList.find(
            (c) => c.id === st.activeCreatureId && (c.id === "stonewatch" || foundList.includes(c.id))
          ) || creaturesList.find((c) => c.id === place.creature);
        const domName = narratorBold.textContent.replace(/\s+[🧐🎨🧭📜🏮👑✨🌟🛡🎉].*$/, "").trim();
        narratorBold.dataset.origPlaceId = placeId;
        narratorBold.dataset.origBaseName = companionObj?.evo || companionObj?.name || domName || "Спутник";
      }
      const acc = st.activeAccessory && PET_ACCESSORIES[st.activeAccessory] ? PET_ACCESSORIES[st.activeAccessory] : null;
      const mood = st.activeMood && PET_MOODS[st.activeMood] ? PET_MOODS[st.activeMood] : null;
      const baseName = enhTx(narratorBold.dataset.origBaseName);
      const badges = [acc?.icon, mood?.icon].filter(Boolean).join(" ");
      narratorBold.textContent = badges ? `${baseName} ${badges}` : baseName;
    }

    const archiveInfo = PLACE_ARCHIVE_COMPARISON[placeId] || {
      eraLabel: "Исторический облик",
      restorationNote: "Архитектурный памятник бережно сохранён и открыт для путешественников.",
    };
    const placePhotoObj = helpers.getPlacePhotos?.()?.[placeId];
    const currentPhotoUrl = commonsPhotoUrl(placePhotoObj?.file, 1000);
    const hasRealArchive = Boolean(archiveInfo.archiveFile);
    const localArchiveUrl = hasRealArchive ? `./archive/${encodeURIComponent(placeId)}.jpg?v=20261212-arch1` : "";
    const archiveRemoteUrl = hasRealArchive
      ? commonsPhotoUrl(archiveInfo.archiveFile, archiveInfo.archiveWidth ?? 960)
      : currentPhotoUrl;
    const archiveNativeUrl = hasRealArchive ? commonsPhotoUrl(archiveInfo.archiveFile, 0) : currentPhotoUrl;
    const primaryArchiveSrc = localArchiveUrl || archiveRemoteUrl;

    try {
      host.innerHTML = `
      <section class="place-enh-block archive-compare-block" aria-label="${esc(enhTx("Интерактивное сравнение было и стало"))}">
        <div class="archive-compare-head">
          <h3>${esc(enhTx("🕰 Было / Стало · архив и современность"))}</h3>
          <span class="archive-compare-pct" id="archive-compare-pct">${esc(enhTx("Было 50% / Стало 50%"))}</span>
        </div>
        <p class="place-enh-sub">${esc(enhTx(archiveInfo.restorationNote))}</p>
        <div class="archive-compare-stage" id="archive-compare-stage" style="--split:50%">
          <img class="archive-compare-img archive-compare-new" src="${esc(currentPhotoUrl)}" alt="${esc(enhTx(place.name))} ${esc(enhTx("сейчас"))}">
          <div class="archive-compare-old-wrap" aria-hidden="true">
            <img class="archive-compare-img archive-compare-old${hasRealArchive ? "" : " is-simulated-archive"}" id="archive-compare-old-img" src="${esc(primaryArchiveSrc)}" alt="" loading="eager">
          </div>
          <span class="archive-badge archive-badge-old">📜 ${esc(enhTx(archiveInfo.eraLabel))}</span>
          <span class="archive-badge archive-badge-new">✨ ${esc(enhTx("Сейчас"))}</span>
          <div class="archive-compare-divider" aria-hidden="true"><span>⇄</span></div>
          <input type="range" class="archive-compare-range" id="archive-compare-range" min="0" max="100" value="50" aria-label="${esc(enhTx("Сравнение было и стало для"))} ${esc(enhTx(place.name))}">
        </div>
        ${
          hasRealArchive
            ? `<p class="archive-compare-credit">📜 ${esc(enhTx(archiveInfo.archiveCredit || archiveInfo.eraLabel))} · <a href="${esc(commonsPageUrl(archiveInfo.archiveFile))}" target="_blank" rel="noopener noreferrer">${esc(enhTx("Архив Wikimedia Commons ↗"))}</a></p>`
            : ""
        }
      </section>

      <section class="place-enh-block" aria-label="${esc(enhTx("Точки лучшего ракурса и панорама"))}">
        <h3>📸 ${esc(enhTx("Живые панорамы и «точка лучшего ракурса»"))}</h3>
        <p class="place-enh-sub">${esc(enhTx("Проверенные точки съёмки, где фасад или отражение в воде раскрываются лучше всего."))}</p>
        <div class="photo-spots-grid">
          ${spots
            .map(
              (sp) => `
            <article class="photo-spot-card">
              <strong>${esc(enhTx(sp.title))}</strong>
              <span class="photo-spot-coords">${sp.lat.toFixed(5)}, ${sp.lon.toFixed(5)}</span>
              <span class="photo-spot-time">☀️ ${esc(enhTx(sp.bestTime))}</span>
              <p class="photo-spot-tip">${esc(enhTx(sp.tip))}</p>
              <div class="photo-spot-links">
                <a class="enh-mini-btn" href="${buildYandexPanoramaLink(sp.lat, sp.lon, place.name)}" target="_blank" rel="noopener noreferrer">${esc(enhTx("🌐 Панорама ↗"))}</a>
                <a class="enh-mini-btn enh-photo-spot-map" data-spot-lat="${sp.lat.toFixed(6)}" data-spot-lon="${sp.lon.toFixed(6)}" href="${window.__belarusGuideHelpers?.buildPlaceMapUrl ? window.__belarusGuideHelpers.buildPlaceMapUrl({ lat: sp.lat, lon: sp.lon }) : `https://yandex.by/maps/?pt=${sp.lon.toFixed(6)},${sp.lat.toFixed(6)}&z=17&l=map`}" target="_blank" rel="noopener noreferrer">${esc(enhTx("📍 На карте ↗"))}</a>
              </div>
            </article>`,
            )
            .join("")}
        </div>
      </section>

      ${
        quest
          ? `<section class="place-enh-block" aria-label="${esc(enhTx("Аудиоквест в формате радиоспектакля"))}">
        <h3>🎭 ${esc(enhTx("Аудиоквест-спектакль (~1 мин)"))} · ${esc(enhTx(quest.title))}</h3>
        <p class="place-enh-sub">${esc(enhTx("Диалог Алисы и спутника"))} (${questPet.icon} ${esc(enhTx(questPet.name))}) — ${esc(enhTx("также включается автоматически в радиусе 600 м по GPS."))}</p>
        <div class="audioquest-controls">
          <button type="button" class="enh-mini-btn is-primary" id="enh-audioquest-play">${esc(enhTx("▶ Включить радиоспектакль"))}</button>
          <button type="button" class="enh-mini-btn" id="enh-audioquest-stop">${esc(enhTx("■ Стоп"))}</button>
          <span class="audioquest-status" id="enh-audioquest-status">${esc(enhTx("Готово к запуску (~1 минута)."))}</span>
        </div>
        <div class="audioquest-script">
          ${quest.lines
            .map(
              (line, idx) => `
            <div class="audioquest-line" data-quest-line="${idx}">
              <strong>${line.speaker === "alice" ? esc(enhTx("💬 Алиса")) : `${questPet.icon} ${esc(enhTx(questPet.name))}`}:</strong> ${esc(enhTx(line.text))}
            </div>`,
            )
            .join("")}
        </div>
      </section>`
          : ""
      }

      <section class="place-enh-block" aria-label="${esc(enhTx("Режим Охотник за деталями"))}">
        <h3>🔍 ${esc(enhTx("Охотник за деталями (Фото-бинго)"))}</h3>
        <p class="place-enh-sub">${esc(enhTx("Находи мелкие элементы архитектуры по фото или на месте (+15 очков), чтобы открывать аксессуары и редкие эмоции для питомцев."))}</p>
        <div class="bingo-checklist" id="enh-bingo-list">
          ${bingoItems
            .map((item, idx) => {
              const done = doneSet.has(idx);
              const rewardText =
                item.accessoryId && PET_ACCESSORIES[item.accessoryId]
                  ? `${PET_ACCESSORIES[item.accessoryId].icon} ${enhTx(PET_ACCESSORIES[item.accessoryId].name)}`
                  : item.moodId && PET_MOODS[item.moodId]
                    ? `${PET_MOODS[item.moodId].icon} ${enhTx(PET_MOODS[item.moodId].name)}`
                    : enhTx("+15 очков исследователя");
              return `
              <div class="bingo-item ${done ? "is-done" : ""}">
                <div class="bingo-item-copy">
                  <strong>${done ? "✅" : "⬜"} ${esc(enhTx(item.title))}</strong>
                  <p>${esc(enhTx(item.hint))}</p>
                  <span class="bingo-reward-tag">${esc(enhTx("Награда:"))} ${esc(rewardText)}</span>
                </div>
                <div class="bingo-item-actions">
                  <label class="enh-mini-btn" for="bingo-file-${idx}">${esc(enhTx("📷 По фото"))}</label>
                  <input id="bingo-file-${idx}" class="sr-only" type="file" accept="image/*" capture="environment" data-bingo-photo-idx="${idx}">
                  <button type="button" class="enh-mini-btn ${done ? "is-primary" : ""}" data-bingo-mark-idx="${idx}">${done ? esc(enhTx("✔ Найдено")) : esc(enhTx("Нашли на месте"))}</button>
                </div>
              </div>`;
            })
            .join("")}
        </div>
        <p class="bingo-photo-feedback" id="enh-bingo-feedback" aria-live="polite"></p>
      </section>
    `;
    } finally {
      activeModalMissingCollector = null;
    }

    if (activeLangNow !== "ru" && missingEnhStrings.size > 0 && typeof window.__belarusI18n?.translateTextsAsync === "function") {
      const batch = Array.from(missingEnhStrings).filter((s) => !warmedModalEnhKeys.has(`${activeLangNow}::${s}`));
      if (batch.length > 0) {
        batch.forEach((s) => warmedModalEnhKeys.add(`${activeLangNow}::${s}`));
        window.__belarusI18n.translateTextsAsync(batch, activeLangNow).then(() => {
          if (currentModalPlaceId === placeId && getActiveEnhLang() === activeLangNow && !document.getElementById("place-details-modal")?.hidden) {
            renderPlaceModalEnhancements(placeId);
          }
        }).catch(() => {});
      }
    }

    // Fallback chain for current & archive photos (no inline onerror attributes)
    const newImgEl = host.querySelector(".archive-compare-new");
    if (newImgEl) {
      newImgEl.addEventListener("error", () => {
        newImgEl.src = "./belarus-fallback.svg";
      }, { once: true });
    }
    const oldImgEl = document.getElementById("archive-compare-old-img");
    if (oldImgEl) {
      let stepTried = 0;
      oldImgEl.addEventListener("error", () => {
        if (stepTried === 0 && archiveRemoteUrl && oldImgEl.getAttribute("src") !== archiveRemoteUrl) {
          stepTried = 1;
          oldImgEl.src = archiveRemoteUrl;
          return;
        }
        if (stepTried <= 1 && archiveNativeUrl && oldImgEl.getAttribute("src") !== archiveNativeUrl) {
          stepTried = 2;
          oldImgEl.src = archiveNativeUrl;
          return;
        }
        oldImgEl.src = "./belarus-fallback.svg";
      });
    }

    // Bind Archive Before/After Slider
    const compareRange = document.getElementById("archive-compare-range");
    const compareStage = document.getElementById("archive-compare-stage");
    const comparePct = document.getElementById("archive-compare-pct");
    if (compareRange && compareStage) {
      compareRange.addEventListener("input", () => {
        const val = Math.max(0, Math.min(100, Number(compareRange.value) || 0));
        compareStage.style.setProperty("--split", `${val}%`);
        if (comparePct) comparePct.textContent = `${enhTx("Было")} ${val}% / ${enhTx("Стало")} ${100 - val}%`;
      });
    }

    // Bind Radio Play
    const playBtn = document.getElementById("enh-audioquest-play");
    const stopBtn = document.getElementById("enh-audioquest-stop");
    const statusEl = document.getElementById("enh-audioquest-status");
    if (playBtn && quest) {
      playBtn.addEventListener("click", async () => {
        window.jarvisVoice?.unlock?.();
        if (window.jarvisVoice?.isPlaying?.() && activeAudioQuestTimer) {
          stopAudioQuestPlayback();
          return;
        }
        const mySeq = ++activeAudioQuestSeq;
        const rawSpeech = `Радиоспектакль у памятника ${place.name}. ${quest.lines.map((l) => l.text).join(" ")}`;
        const linesEls = [...host.querySelectorAll(".audioquest-line")];
        let step = 0;
        const highlight = (idx) => {
          linesEls.forEach((el, i) => el.classList.toggle("is-active", i === idx));
        };
        if (window.jarvisVoice?.speak) {
          highlight(0);
          if (statusEl) statusEl.textContent = enhTx("Готовим сцену с Алисой…");
          playBtn.textContent = enhTx("⏳ Подготовка…");
          const speechText = await localizeEnhText(rawSpeech);
          if (mySeq !== activeAudioQuestSeq || currentModalPlaceId !== placeId) return;
          window.jarvisVoice.speak(
            speechText,
            (state) => {
              if (mySeq !== activeAudioQuestSeq || currentModalPlaceId !== placeId) {
                if (state === "stopped") stopAudioQuestPlayback();
                return;
              }
              if (state === "loading") {
                if (statusEl) statusEl.textContent = enhTx("Готовим сцену с Алисой…");
                playBtn.textContent = enhTx("⏳ Подготовка…");
              } else if (state === "playing") {
                if (statusEl) statusEl.textContent = `${enhTx("Звучит радиоспектакль со спутником")} ${questPet.icon}…`;
                playBtn.textContent = enhTx("■ Остановить спектакль");
                if (!activeAudioQuestTimer) {
                  activeAudioQuestTimer = setInterval(() => {
                    step = Math.min(linesEls.length - 1, step + 1);
                    highlight(step);
                  }, 14000);
                }
              } else if (state === "ended") {
                stopAudioQuestPlayback({ preserveStatus: true });
                if (statusEl) statusEl.textContent = enhTx("Радиоспектакль завершён!");
              } else {
                stopAudioQuestPlayback();
              }
            },
            "alice",
          );
        } else {
          highlight(0);
          if (statusEl) statusEl.textContent = enhTx("Озвучка браузера недоступна — читайте сценарий ниже.");
        }
      });
    }
    stopBtn?.addEventListener("click", () => stopAudioQuestPlayback());

    // Bind Detail Bingo Manual & Photo Verify
    host.querySelectorAll("[data-bingo-mark-idx]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = Number(btn.getAttribute("data-bingo-mark-idx"));
        unlockSiteBingoItem(placeId, idx);
        renderPlaceModalEnhancements(placeId);
      });
    });

    host.querySelectorAll("[data-bingo-photo-idx]").forEach((input) => {
      input.addEventListener("change", async () => {
        const file = input.files?.[0];
        if (!file) return;
        const idx = Number(input.getAttribute("data-bingo-photo-idx"));
        const item = bingoItems[idx];
        const fb = document.getElementById("enh-bingo-feedback");
        const checkingRu = `Проверяю «${item.title}» на фотографии…`;
        if (fb) fb.textContent = await localizeEnhText(checkingRu);
        const verdict = await verifyBingoDetailPhoto(file, placeId, item);
        if (verdict.available && !verdict.matched) {
          const failRu = verdict.reason || `На этом снимке не удалось разглядеть деталь «${item.title}». Попробуйте крупнее или нажмите «Нашли на месте».`;
          if (fb) fb.textContent = await localizeEnhText(failRu);
          return;
        }
        unlockSiteBingoItem(placeId, idx);
        renderPlaceModalEnhancements(placeId);
        const updatedFb = document.getElementById("enh-bingo-feedback");
        if (updatedFb) {
          const okRu = verdict.reason || `✅ Деталь «${item.title}» засчитана в фото-бинго!`;
          updatedFb.textContent = await localizeEnhText(okRu);
        }
      });
    });
  }

  // --- GPS Proximity Auto-Audioquest & Hands-Free Driving Mode ---

  function injectGpsAudioquestBar() {
    const verificationPanel = document.querySelector(".photo-verification-panel");
    if (!verificationPanel || document.getElementById("gps-audioquest-bar")) return;

    let gpsMode = "walk";
    let handsFreeOn = false;
    try {
      const savedMode = localStorage.getItem("belarus_gps_mode");
      if (savedMode === "car" || savedMode === "walk") gpsMode = savedMode;
      handsFreeOn = localStorage.getItem("belarus_gps_handsfree") === "1";
    } catch {}

    const bar = document.createElement("div");
    bar.id = "gps-audioquest-bar";
    bar.className = "gps-audioquest-bar";
    bar.innerHTML = `
      <div class="gps-audioquest-copy">
        <strong id="gps-audioquest-bar-title">🎧 Авто-аудиоквест в дороге</strong>
        <span id="gps-audioquest-bar-status">Включите GPS-гид — Алиса предупредит о памятниках и расскажет историю вслух.</span>
      </div>
      <div class="gps-audioquest-controls">
        <div class="gps-mode-pills" role="group" aria-label="Режим дистанции GPS">
          <button type="button" class="enh-mini-btn ${gpsMode === "walk" ? "is-primary" : ""}" data-gps-mode="walk" aria-pressed="${gpsMode === "walk"}">🚶 Пешком · 600 м</button>
          <button type="button" class="enh-mini-btn ${gpsMode === "car" ? "is-primary" : ""}" data-gps-mode="car" aria-pressed="${gpsMode === "car"}">🚗 В машине · 2,5 км</button>
        </div>
        <button type="button" class="enh-mini-btn ${handsFreeOn ? "is-primary" : ""}" id="gps-handsfree-toggle" aria-pressed="${handsFreeOn}">🎙 Свободные руки: ${handsFreeOn ? "ВКЛ" : "ВЫКЛ"}</button>
        <button type="button" class="enh-mini-btn" id="gps-audioquest-toggle" aria-pressed="false">Включить авто-гид по GPS</button>
      </div>
    `;
    verificationPanel.append(bar);

    let banner = document.getElementById("gps-quest-banner");
    if (!banner) {
      banner = document.createElement("aside");
      banner.id = "gps-quest-banner";
      banner.className = "gps-quest-banner";
      banner.hidden = true;
      document.body.append(banner);
    }

    let watchId = null;
    const triggeredPlaces = new Set();
    const toggleBtn = document.getElementById("gps-audioquest-toggle");
    const handsFreeBtn = document.getElementById("gps-handsfree-toggle");
    const statusText = document.getElementById("gps-audioquest-bar-status");

    const radiusLabel = () => (gpsMode === "car" ? "2,5 км" : "600 м");
    const syncGpsBarTexts = () => {
      const titleEl = document.getElementById("gps-audioquest-bar-title");
      const walkBtn = bar.querySelector('[data-gps-mode="walk"]');
      const carBtn = bar.querySelector('[data-gps-mode="car"]');
      if (titleEl) titleEl.textContent = enhTx("🎧 Авто-аудиоквест в дороге");
      if (walkBtn) walkBtn.textContent = enhTx("🚶 Пешком · 600 м");
      if (carBtn) carBtn.textContent = enhTx("🚗 В машине · 2,5 км");
      if (handsFreeBtn) handsFreeBtn.textContent = `🎙 ${enhTx(handsFreeOn ? "Свободные руки: ВКЛ" : "Свободные руки: ВЫКЛ")}`;
      if (toggleBtn) toggleBtn.textContent = enhTx(watchId !== null ? "🟢 GPS-гид активен (выключить)" : "Включить авто-гид по GPS");
      if (statusText && watchId === null && !statusText.dataset.customStatus) {
        statusText.textContent = enhTx("Включите GPS-гид — Алиса предупредит о памятниках и расскажет историю вслух.");
      }
      if (getActiveEnhLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(20);
    };
    window.addEventListener("belarus:language-changed", syncGpsBarTexts);
    window.addEventListener("belarus:language-applied", syncGpsBarTexts);
    window.addEventListener("belarus:enh-warmed", syncGpsBarTexts);
    syncGpsBarTexts();

    bar.querySelectorAll("[data-gps-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        gpsMode = btn.getAttribute("data-gps-mode") === "car" ? "car" : "walk";
        try {
          localStorage.setItem("belarus_gps_mode", gpsMode);
        } catch {}
        bar.querySelectorAll("[data-gps-mode]").forEach((b) => {
          const active = b.getAttribute("data-gps-mode") === gpsMode;
          b.classList.toggle("is-primary", active);
          b.setAttribute("aria-pressed", String(active));
        });
        if (statusText && watchId !== null) {
          const msgRu = `Отслеживаем памятники (${gpsMode === "car" ? "в машине" : "пешком"}, радиус ≤ ${radiusLabel()})…`;
          statusText.dataset.customStatus = "1";
          localizeEnhText(msgRu).then((tr) => {
            if (statusText) statusText.textContent = tr;
          });
        }
      });
    });

    handsFreeBtn?.addEventListener("click", () => {
      handsFreeOn = !handsFreeOn;
      try {
        localStorage.setItem("belarus_gps_handsfree", handsFreeOn ? "1" : "0");
      } catch {}
      handsFreeBtn.setAttribute("aria-pressed", String(handsFreeOn));
      handsFreeBtn.classList.toggle("is-primary", handsFreeOn);
      handsFreeBtn.textContent = `🎙 ${enhTx(handsFreeOn ? "Свободные руки: ВКЛ" : "Свободные руки: ВЫКЛ")}`;
      if (statusText) {
        statusText.dataset.customStatus = "1";
        const msgRu = handsFreeOn
          ? "Режим «Свободные руки» включён: Алиса сама зачитает историю при приближении к памятнику."
          : "Авто-озвучка в дороге выключена (будет появляться только карточка на экране).";
        localizeEnhText(msgRu).then((tr) => {
          if (statusText) statusText.textContent = tr;
        });
      }
    });

    function handleCoords(lat, lon) {
      const helpers = window.__belarusGuideHelpers;
      if (!helpers) return;
      const coordsMap = helpers.getCoordinates?.() || {};
      const places = helpers.getAllPlaces?.() || [];
      let closest = null;
      for (const p of places) {
        const pt = coordsMap[p.id];
        if (!pt) continue;
        const dKm = helpers.haversineKm(lat, lon, pt[1], pt[0]);
        if (!closest || dKm < closest.km) closest = { place: p, km: dKm };
      }
      const maxKm = gpsMode === "car" ? 2.5 : 0.6;
      if (closest && closest.km <= maxKm && !triggeredPlaces.has(closest.place.id)) {
        triggeredPlaces.add(closest.place.id);
        const quest = PLACE_AUDIO_QUESTS[closest.place.id];
        if (!quest) return;
        const pet = (helpers.getCreatures?.() || []).find((c) => c.id === quest.companionId) || { icon: "🦊", name: "Спутник" };
        const distLabel = closest.km < 1 ? `${Math.round(closest.km * 1000)} м` : `${closest.km.toFixed(1)} км`;
        banner.innerHTML = `
          <div class="eyebrow">${esc(enhTx(gpsMode === "car" ? "🚗 В машине рядом" : "🚶 Вы рядом"))} (${esc(distLabel)})</div>
          <h3 style="margin:6px 0;font-size:16px;color:#402311">${closest.place.icon} ${esc(closest.place.name)}</h3>
          <p style="margin:0 0 10px;font-size:12.5px;color:#5a3a21">${esc(enhTx(handsFreeOn ? "🔊 Алиса уже начинает рассказ вслух:" : "Включить 1-минутный радиоспектакль"))} «${esc(enhTx(quest.title))}» · ${pet.icon}</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="enh-mini-btn is-primary" id="gps-quest-start-btn">${esc(enhTx("▶ Слушать сцену"))}</button>
            <button type="button" class="enh-mini-btn" id="gps-quest-ask-btn">${esc(enhTx("🎤 Спросить Алису"))}</button>
            <button type="button" class="enh-mini-btn" id="gps-quest-dismiss-btn">${esc(enhTx("Закрыть"))}</button>
          </div>
        `;
        banner.hidden = false;
        if (getActiveEnhLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(15);

        if (handsFreeOn && window.jarvisVoice?.speak && !window.jarvisVoice?.isPlaying?.()) {
          const rawAutoSpeech = `Вы приближаетесь к памятнику ${closest.place.name}. ${quest.lines.map((l) => l.text).join(" ")}`;
          if (statusText) {
            statusText.dataset.customStatus = "1";
            localizeEnhText(`🔊 В дороге звучит история: ${closest.place.name} (${distLabel})`).then((tr) => {
              if (statusText) statusText.textContent = tr;
            });
          }
          localizeEnhText(rawAutoSpeech).then((localizedSpeech) => {
            if (handsFreeOn && !window.jarvisVoice?.isPlaying?.()) {
              window.jarvisVoice.speak(localizedSpeech || rawAutoSpeech, null, "alice");
            }
          });
        }

        document.getElementById("gps-quest-start-btn")?.addEventListener("click", () => {
          banner.hidden = true;
          helpers.showPlaceDetails?.(closest.place.id);
          setTimeout(() => document.getElementById("enh-audioquest-play")?.click(), 180);
        });
        document.getElementById("gps-quest-ask-btn")?.addEventListener("click", () => {
          banner.hidden = true;
          const panel = document.getElementById("guide-panel");
          if (panel?.hidden) document.getElementById("guide-toggle")?.click();
          setTimeout(() => {
            const mic = document.getElementById("guide-mic-btn");
            if (mic) mic.click();
            else panel?.querySelector(".guide-chat-form input")?.focus();
          }, 160);
        });
        document.getElementById("gps-quest-dismiss-btn")?.addEventListener("click", () => {
          banner.hidden = true;
        });
      }
    }

    toggleBtn?.addEventListener("click", () => {
      if (watchId !== null) {
        navigator.geolocation?.clearWatch(watchId);
        watchId = null;
        toggleBtn.setAttribute("aria-pressed", "false");
        toggleBtn.textContent = enhTx("Включить авто-гид по GPS");
        if (statusText) {
          statusText.dataset.customStatus = "1";
          localizeEnhText("Отслеживание геопозиции приостановлено.").then((tr) => {
            if (statusText) statusText.textContent = tr;
          });
        }
        return;
      }
      if (!navigator.geolocation) {
        if (statusText) {
          statusText.dataset.customStatus = "1";
          localizeEnhText("Геолокация не поддерживается этим браузером.").then((tr) => {
            if (statusText) statusText.textContent = tr;
          });
        }
        return;
      }
      toggleBtn.setAttribute("aria-pressed", "true");
      toggleBtn.textContent = enhTx("🟢 GPS-гид активен (выключить)");
      if (statusText) {
        statusText.dataset.customStatus = "1";
        localizeEnhText(`Отслеживаем памятники (${gpsMode === "car" ? "в машине" : "пешком"}, радиус ≤ ${radiusLabel()})…`).then((tr) => {
          if (statusText) statusText.textContent = tr;
        });
      }
      watchId = navigator.geolocation.watchPosition(
        (pos) => handleCoords(pos.coords.latitude, pos.coords.longitude),
        () => {
          if (statusText) {
            statusText.dataset.customStatus = "1";
            localizeEnhText("Не удалось получить координаты GPS — проверь разрешение в браузере.").then((tr) => {
              if (statusText) statusText.textContent = tr;
            });
          }
        },
        { enableHighAccuracy: true, maximumAge: 15000, timeout: 15000 },
      );
    });
  }

  // --- Pet Wardrobe (Accessories & Moods Bar under #creatures-grid) ---

  function renderPetWardrobe() {
    const creaturesGrid = document.getElementById("creatures-grid");
    const helpers = window.__belarusGuideHelpers;
    if (!creaturesGrid || !helpers) return;
    const st = helpers.getState();
    const { accessories, moods } = getUnlockedGear(st.detailBingo);
    const doneCount = countBingoTotal(st.detailBingo);

    // Annotate active companion card badge
    const activeCard = creaturesGrid.querySelector(".creature.companion-active");
    if (activeCard) {
      activeCard.querySelector(".pet-active-badge-line")?.remove();
      const parts = [];
      if (st.activeAccessory && PET_ACCESSORIES[st.activeAccessory]) {
        parts.push(`${PET_ACCESSORIES[st.activeAccessory].icon} ${enhTx(PET_ACCESSORIES[st.activeAccessory].name)}`);
      }
      if (st.activeMood && PET_MOODS[st.activeMood]) {
        parts.push(`${PET_MOODS[st.activeMood].icon} ${enhTx(PET_MOODS[st.activeMood].name)}`);
      }
      if (parts.length) {
        const line = document.createElement("span");
        line.className = "pet-active-badge-line";
        line.textContent = parts.join(" · ");
        activeCard.querySelector("h3")?.after(line);
      }
    }

    let box = document.getElementById("pet-wardrobe-card");
    if (!box) {
      box = document.createElement("div");
      box.id = "pet-wardrobe-card";
      box.className = "pet-wardrobe-card";
      creaturesGrid.after(box);
    }

    box.innerHTML = `
      <div class="pet-wardrobe-head">
        <h3>🎭 Аксессуары и эмоции спутников</h3>
        <span class="pet-wardrobe-summary">Найдено деталей в Фото-бинго: ${doneCount} · аксессуаров ${accessories.size}/${Object.keys(PET_ACCESSORIES).length} · эмоций ${moods.size}/${Object.keys(PET_MOODS).length}</span>
      </div>
      <div class="pet-gear-rows">
        <div>
          <span class="pet-gear-group-label">Аксессуары питомца (открываются в «Охотнике за деталями» у каждого памятника)</span>
          <div class="pet-gear-chips">
            ${Object.values(PET_ACCESSORIES)
              .map((acc) => {
                const has = accessories.has(acc.id);
                const on = st.activeAccessory === acc.id;
                return `<button type="button" class="pet-gear-chip ${has ? "" : "is-locked"}" data-acc-chip="${acc.id}" aria-pressed="${on}" title="${esc(enhTx(acc.desc))}">${has ? acc.icon : "🔒"} ${esc(enhTx(acc.name))}</button>`;
              })
              .join("")}
          </div>
        </div>
        <div>
          <span class="pet-gear-group-label">Редкие эмоции</span>
          <div class="pet-gear-chips">
            ${Object.values(PET_MOODS)
              .map((m) => {
                const has = moods.has(m.id);
                const on = st.activeMood === m.id;
                return `<button type="button" class="pet-gear-chip ${has ? "" : "is-locked"}" data-mood-chip="${m.id}" aria-pressed="${on}" title="${esc(enhTx(m.desc))}">${has ? m.icon : "🔒"} ${esc(enhTx(m.name))}</button>`;
              })
              .join("")}
          </div>
        </div>
      </div>
    `;

    box.querySelectorAll("[data-acc-chip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const accId = btn.getAttribute("data-acc-chip");
        if (!accessories.has(accId)) {
          helpers.showCompanionToast?.({
            icon: "🔍",
            name: enhTx(PET_ACCESSORIES[accId].name),
            power: enhTx("Найди деталь в Фото-бинго внутри карточки памятника!"),
          });
          return;
        }
        const cur = helpers.getState().activeAccessory;
        helpers.setDetailBingoState({ activeAccessory: cur === accId ? "" : accId });
        renderPetWardrobe();
        renderPassportSection();
      });
    });

    box.querySelectorAll("[data-mood-chip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const moodId = btn.getAttribute("data-mood-chip");
        if (!moods.has(moodId)) {
          helpers.showCompanionToast?.({
            icon: "🔍",
            name: enhTx(PET_MOODS[moodId].name),
            power: enhTx("Открой деталь в Фото-бинго, чтобы разблокировать эмоцию!"),
          });
          return;
        }
        const cur = helpers.getState().activeMood;
        helpers.setDetailBingoState({ activeMood: cur === moodId ? "" : moodId });
        renderPetWardrobe();
        renderPassportSection();
      });
    });
  }

  // --- Voice Microphone Input (Alice Floating Widget & Bison Form, Gemini-style) ---

  const GEMINI_MIC_SVG =
    '<svg class="mic-icon-svg" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<rect x="9" y="2.5" width="6" height="11" rx="3" fill="currentColor"/>' +
    '<path d="M5.5 10.5a6.5 6.5 0 0 0 13 0" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M12 17v4M8.5 21h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' +
    "</svg>";

  const GEMINI_STOP_SVG =
    '<svg class="mic-icon-svg" width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<rect x="5" y="5" width="14" height="14" rx="3.5" fill="currentColor"/>' +
    "</svg>";

  function attachMicButton({ form, input, buttonClass, id, insertBeforeSubmit }) {
    if (!form || !input || form.querySelector(`#${id}`)) return;
    const isBison = id === "bison-mic-btn";
    const voiceChannel = isBison ? "bison" : "alice";

    const micBtn = document.createElement("button");
    micBtn.type = "button";
    micBtn.id = id;
    micBtn.className = `${buttonClass} gemini-mic-btn`;
    micBtn.setAttribute("aria-pressed", "false");
    micBtn.setAttribute("aria-label", enhTx("Голосовой ввод (нажмите и говорите)"));
    micBtn.title = enhTx("Говорить голосом (как в Gemini)");
    micBtn.innerHTML = GEMINI_MIC_SVG;

    const submitBtn = form.querySelector('button[type="submit"]');
    if (insertBeforeSubmit && submitBtn) form.insertBefore(micBtn, submitBtn);
    else form.append(micBtn);
    if (form.classList.contains("guide-chat-form")) form.classList.add("has-mic");

    const listenBar = document.createElement("div");
    listenBar.className = "voice-listening-bar";
    listenBar.hidden = true;
    listenBar.setAttribute("role", "status");
    listenBar.setAttribute("aria-live", "polite");
    listenBar.innerHTML =
      '<span class="voice-bars" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>' +
      `<span class="voice-bar-label">${esc(enhTx("Слушаю… Говорите"))}</span>` +
      `<button type="button" class="voice-bar-cancel" aria-label="${esc(enhTx("Отменить голосовой ввод"))}" title="${esc(enhTx("Отменить"))}">×</button>`;
    form.before(listenBar);

    const barLabel = listenBar.querySelector(".voice-bar-label");
    const barCancel = listenBar.querySelector(".voice-bar-cancel");
    const barColumns = [...listenBar.querySelectorAll(".voice-bars i")];

    let mediaRecorder = null;
    let recognition = null;
    let tinyAsrSession = null;
    let activeTinyBasePrefix = "";
    let activeStream = null;
    let audioCtx = null;
    let meterRaf = 0;
    let maxRecordTimer = 0;
    let hintTimer = 0;
    let isListening = false;
    let isProcessing = false;
    let cancelledByUser = false;
    let fallbackTried = false;

    const clearMeter = () => {
      if (meterRaf) {
        cancelAnimationFrame(meterRaf);
        meterRaf = 0;
      }
      barColumns.forEach((col) => {
        col.style.removeProperty("--bar-scale");
      });
      if (audioCtx) {
        audioCtx.close().catch(() => {});
        audioCtx = null;
      }
    };

    const stopMediaStream = () => {
      clearMeter();
      if (maxRecordTimer) {
        clearTimeout(maxRecordTimer);
        maxRecordTimer = 0;
      }
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
        activeStream = null;
      }
    };

    const showStatusHint = (msg, durationMs = 3200) => {
      if (hintTimer) clearTimeout(hintTimer);
      listenBar.dataset.state = "hint";
      listenBar.hidden = false;
      if (barLabel) barLabel.textContent = msg;
      hintTimer = setTimeout(() => {
        if (!isListening && !isProcessing) {
          listenBar.hidden = true;
          delete listenBar.dataset.state;
        }
      }, durationMs);
    };

    const stopUi = ({ keepHint = false } = {}) => {
      isListening = false;
      micBtn.setAttribute("aria-pressed", "false");
      micBtn.classList.remove("is-listening");
      micBtn.setAttribute("aria-label", enhTx("Голосовой ввод (нажмите и говорите)"));
      micBtn.title = enhTx("Говорить голосом (как в Gemini)");
      micBtn.innerHTML = GEMINI_MIC_SVG;
      listenBar.classList.remove("is-active", "is-processing");
      if (!keepHint && !isProcessing) {
        listenBar.hidden = true;
        delete listenBar.dataset.state;
      }
      stopMediaStream();
    };

    const setListeningUi = (ruLabel = "Слушаю… Говорите") => {
      if (hintTimer) clearTimeout(hintTimer);
      isListening = true;
      micBtn.setAttribute("aria-pressed", "true");
      micBtn.classList.add("is-listening");
      micBtn.setAttribute("aria-label", enhTx("Остановить запись и отправить"));
      micBtn.title = enhTx("Остановить запись и отправить");
      micBtn.innerHTML = GEMINI_STOP_SVG;
      delete listenBar.dataset.state;
      listenBar.classList.add("is-active");
      listenBar.classList.remove("is-processing");
      listenBar.hidden = false;
      if (barLabel) barLabel.textContent = enhTx(ruLabel);
    };

    const syncMicLocale = () => {
      if (barCancel) {
        barCancel.setAttribute("aria-label", enhTx("Отменить голосовой ввод"));
        barCancel.title = enhTx("Отменить");
      }
      if (isListening) {
        micBtn.setAttribute("aria-label", enhTx("Остановить запись и отправить"));
        micBtn.title = enhTx("Остановить запись и отправить");
      } else {
        micBtn.setAttribute("aria-label", enhTx("Голосовой ввод (нажмите и говорите)"));
        micBtn.title = enhTx("Говорить голосом (как в Gemini)");
      }
    };
    window.addEventListener("belarus:language-changed", syncMicLocale);
    window.addEventListener("belarus:language-applied", syncMicLocale);

    const submitTranscript = (text) => {
      const clean = String(text || "").trim();
      if (!clean) return;
      input.value = clean;
      if (window.jarvisVoice?.setEnabled) {
        try {
          window.jarvisVoice.setEnabled(true, voiceChannel);
        } catch {}
      }
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    };

    const startAudioRecorderFallback = async () => {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        showStatusHint(enhTx("Голосовой ввод не поддерживается в этом браузере."));
        return;
      }
      try {
        activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (err) {
        const denied = err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError";
        showStatusHint(enhTx(denied ? "Разрешите доступ к микрофону в браузере." : "Микрофон не найден."));
        return;
      }

      cancelledByUser = false;
      const chunks = [];
      mediaRecorder = new MediaRecorder(activeStream);
      setListeningUi("Запись голоса… Нажмите ⏹ чтобы отправить");

      // Live level visualizer + silence auto-stop after speech
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          audioCtx = new AudioCtx();
          const source = audioCtx.createMediaStreamSource(activeStream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 64;
          source.connect(analyser);
          const data = new Uint8Array(analyser.frequencyBinCount);
          const startedAt = Date.now();
          let heardSpeech = false;
          let lastSpeechAt = Date.now();

          const tick = () => {
            if (!isListening) return;
            analyser.getByteFrequencyData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i += 1) sum += data[i];
            const avg = sum / (data.length || 1);
            const norm = Math.min(1, avg / 52);
            barColumns.forEach((col, idx) => {
              const weight = idx === 2 ? 1.15 : idx === 1 || idx === 3 ? 0.92 : 0.72;
              const scale = Math.max(0.28, Math.min(1.65, 0.28 + norm * 1.45 * weight));
              col.style.setProperty("--bar-scale", scale.toFixed(2));
            });
            const now = Date.now();
            if (avg > 14) {
              heardSpeech = true;
              lastSpeechAt = now;
            } else if (heardSpeech && now - startedAt > 1800 && now - lastSpeechAt > 1700) {
              if (mediaRecorder?.state === "recording") {
                mediaRecorder.stop();
                return;
              }
            }
            meterRaf = requestAnimationFrame(tick);
          };
          meterRaf = requestAnimationFrame(tick);
        }
      } catch {}

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunks.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const mime = mediaRecorder?.mimeType || "audio/webm";
        const blob = new Blob(chunks, { type: mime });
        const wasCancelled = cancelledByUser;
        cancelledByUser = false;
        stopUi({ keepHint: !wasCancelled });
        if (wasCancelled || blob.size < 180) {
          if (!wasCancelled) showStatusHint(enhTx("Голос не услышан, попробуйте ближе к микрофону."));
          return;
        }
        const endpoints = getAliceWorkerCandidates();
        if (!endpoints.length) {
          showStatusHint(enhTx("Сервер распознавания речи не настроен."));
          return;
        }
        isProcessing = true;
        listenBar.hidden = false;
        listenBar.classList.add("is-processing");
        if (barLabel) barLabel.textContent = enhTx("Распознаю речь…");
        try {
          const base64Audio = await new Promise((resolve) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || "").split(",")[1] || "");
            reader.readAsDataURL(blob);
          });
          const langMeta = window.__belarusI18n?.getLanguageMeta?.();
          let data = null;
          for (const ep of endpoints) {
            try {
              const res = await fetch(ep, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  mode: "stt",
                  audioBase64: base64Audio,
                  mimeType: mime,
                  lang: langMeta?.code || "ru",
                  langName: langMeta?.enName || "Russian",
                }),
              });
              const parsed = await res.json().catch(() => null);
              if (res.ok && parsed?.text && String(parsed.text).trim()) {
                data = parsed;
                break;
              }
            } catch {}
          }
          isProcessing = false;
          listenBar.hidden = true;
          listenBar.classList.remove("is-processing");
          if (data?.text && String(data.text).trim()) {
            submitTranscript(data.text);
          } else {
            showStatusHint(enhTx("Не удалось разобрать слова. Повторите, пожалуйста."));
          }
        } catch {
          isProcessing = false;
          listenBar.hidden = true;
          listenBar.classList.remove("is-processing");
          showStatusHint(enhTx("Не удалось отправить запись на распознавание."));
        }
      };

      mediaRecorder.start();
      maxRecordTimer = setTimeout(() => {
        if (isListening && mediaRecorder?.state === "recording") {
          mediaRecorder.stop();
        }
      }, 12000);
    };

    const finalizeTinyAsrSession = async (session, basePrefix) => {
      if (!session) return;
      tinyAsrSession = null;
      if (maxRecordTimer) {
        clearTimeout(maxRecordTimer);
        maxRecordTimer = 0;
      }
      isListening = false;
      isProcessing = true;
      micBtn.setAttribute("aria-pressed", "false");
      micBtn.classList.remove("is-listening");
      micBtn.innerHTML = GEMINI_MIC_SVG;
      listenBar.classList.remove("is-active");
      listenBar.classList.add("is-processing");
      listenBar.hidden = false;
      if (barLabel) barLabel.textContent = enhTx("TinyASR: уточняю текст…");
      let finalText = "";
      try {
        finalText = await session.stop();
      } catch {
        finalText = session.getText?.() || "";
      }
      isProcessing = false;
      stopUi();
      const cleaned = String(finalText || "").trim();
      if (!cancelledByUser && cleaned) {
        submitTranscript(`${basePrefix}${cleaned}`.trim());
      } else if (!cancelledByUser) {
        showStatusHint(enhTx("Речь не распознана — попробуйте сказать чуть громче."));
      }
    };

    const startTinyAsrRecognition = async (basePrefix) => {
      const tiny = window.TinyAsrStt;
      const langCode = String(window.__belarusI18n?.getLanguageMeta?.()?.code || "ru").trim();
      if (!tiny?.isSupported?.() || !tiny.getModelForLang?.(langCode)) return false;

      let loadingCancelled = false;
      const cancelWhileLoading = () => {
        loadingCancelled = true;
      };
      barCancel?.addEventListener("click", cancelWhileLoading, { once: true });

      isProcessing = true;
      listenBar.hidden = false;
      listenBar.classList.remove("is-active");
      listenBar.classList.add("is-processing");
      if (barLabel) barLabel.textContent = enhTx("Загружаю Telegram TinyASR…");

      try {
        let lastPct = -1;
        const session = await tiny.startLiveSession({
          lang: langCode,
          onProgress: (ratio) => {
            if (loadingCancelled || !isProcessing) return;
            const pct = Math.max(0, Math.min(100, Math.round(Number(ratio || 0) * 100)));
            if (pct !== lastPct) {
              lastPct = pct;
              if (barLabel) {
                barLabel.textContent = pct >= 100
                  ? enhTx("Запускаю Telegram TinyASR…")
                  : `${enhTx("Загружаю Telegram TinyASR…")} ${pct}%`;
              }
            }
          },
          onTranscript: (text) => {
            if (cancelledByUser || !text) return;
            input.value = `${basePrefix}${text}`.trim();
            if (barLabel) barLabel.textContent = enhTx("TinyASR слушает…");
          },
        });
        barCancel?.removeEventListener("click", cancelWhileLoading);
        isProcessing = false;
        if (loadingCancelled || cancelledByUser) {
          session.cancel();
          stopUi();
          return true;
        }
        tinyAsrSession = session;
        activeTinyBasePrefix = basePrefix;
        setListeningUi("TinyASR слушает… Говорите");

        // Live level visualizer + auto-stop on silence after speech
        if (session.analyser) {
          const analyser = session.analyser;
          const data = new Uint8Array(analyser.frequencyBinCount);
          const startedAt = Date.now();
          let heardSpeech = false;
          let lastSpeechAt = Date.now();
          const tick = () => {
            if (!isListening || tinyAsrSession !== session) return;
            analyser.getByteFrequencyData(data);
            let sum = 0;
            for (let i = 0; i < data.length; i += 1) sum += data[i];
            const avg = sum / (data.length || 1);
            const norm = Math.min(1, avg / 52);
            barColumns.forEach((col, idx) => {
              const weight = idx === 2 ? 1.15 : idx === 1 || idx === 3 ? 0.92 : 0.72;
              const scale = Math.max(0.28, Math.min(1.65, 0.28 + norm * 1.45 * weight));
              col.style.setProperty("--bar-scale", scale.toFixed(2));
            });
            const now = Date.now();
            if (avg > 14) {
              heardSpeech = true;
              lastSpeechAt = now;
            } else if (heardSpeech && now - startedAt > 1800 && now - lastSpeechAt > 1800) {
              finalizeTinyAsrSession(session, basePrefix);
              return;
            }
            meterRaf = requestAnimationFrame(tick);
          };
          meterRaf = requestAnimationFrame(tick);
        }

        maxRecordTimer = setTimeout(() => {
          if (tinyAsrSession === session) {
            finalizeTinyAsrSession(session, basePrefix);
          }
        }, 18000);
        return true;
      } catch (err) {
        barCancel?.removeEventListener("click", cancelWhileLoading);
        isProcessing = false;
        listenBar.classList.remove("is-processing");
        if (loadingCancelled || cancelledByUser) {
          stopUi();
          return true;
        }
        if (err?.code === "mic-denied") {
          stopUi();
          showStatusHint(enhTx("Разрешите доступ к микрофону в браузере."));
          return true;
        }
        // Let caller fall back to browser SpeechRecognition / Worker STT
        stopUi();
        return false;
      }
    };

    barCancel?.addEventListener("click", () => {
      cancelledByUser = true;
      input.value = "";
      if (tinyAsrSession) {
        try { tinyAsrSession.cancel(); } catch {}
        tinyAsrSession = null;
      }
      try {
        recognition?.abort?.();
      } catch {}
      try {
        if (mediaRecorder?.state === "recording") mediaRecorder.stop();
      } catch {}
      stopUi();
    });

    micBtn.addEventListener("click", async () => {
      if (isProcessing) return;
      if (isListening) {
        const draft = input.value.trim();
        if (tinyAsrSession) {
          await finalizeTinyAsrSession(tinyAsrSession, activeTinyBasePrefix);
          activeTinyBasePrefix = "";
          return;
        }
        try {
          recognition?.stop();
        } catch {}
        try {
          if (mediaRecorder?.state === "recording") {
            mediaRecorder.stop();
            return;
          }
        } catch {}
        stopUi();
        if (draft) submitTranscript(draft);
        return;
      }

      // Stop any ongoing Alice playback before listening (just like Gemini Live)
      try {
        window.jarvisVoice?.stop?.();
        const placeAudio = document.getElementById("place-details-audio");
        if (placeAudio && !placeAudio.paused) placeAudio.pause();
      } catch {}

      cancelledByUser = false;
      fallbackTried = false;
      const basePrefix = input.value.trim() ? `${input.value.trim()} ` : "";
      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

      const runSecondarySttFallback = async () => {
        // Secondary: Telegram TinyASR (on-device WASM, INT4 quantized, 75 languages incl. ru/be/en)
        const handledByTinyAsr = await startTinyAsrRecognition(basePrefix);
        if (handledByTinyAsr) return;
        // Tertiary: MediaRecorder -> Cloudflare Worker STT
        await startAudioRecorderFallback();
      };

      // Primary: browser SpeechRecognition / webkitSpeechRecognition
      if (SpeechRec) {
        try {
          recognition = new SpeechRec();
          recognition.lang = getSpeechRecognitionLocale();
          recognition.interimResults = true;
          recognition.continuous = false;
          recognition.maxAlternatives = 1;

          let finalTranscript = "";
          let latestTranscript = "";
          let submitted = false;

          setListeningUi("Слушаю… Говорите");

          recognition.onresult = (event) => {
            if (cancelledByUser) return;
            let interim = "";
            let finals = "";
            for (let i = 0; i < event.results.length; i += 1) {
              const res = event.results[i];
              const chunk = String(res?.[0]?.transcript || "");
              if (res.isFinal) finals += `${chunk} `;
              else interim += chunk;
            }
            finalTranscript = finals.trim();
            latestTranscript = `${finalTranscript} ${interim}`.trim();
            if (latestTranscript) {
              input.value = `${basePrefix}${latestTranscript}`.trim();
              if (barLabel) barLabel.textContent = enhTx("Слышу вас…");
            }
          };

          recognition.onerror = (event) => {
            const errCode = String(event?.error || "");
            if (cancelledByUser) {
              stopUi();
              return;
            }
            if (!fallbackTried && !latestTranscript && /^(network|service-not-allowed|language-not-supported|audio-capture|not-allowed)$/i.test(errCode)) {
              fallbackTried = true;
              stopUi();
              if (errCode === "not-allowed") {
                showStatusHint(enhTx("Разрешите доступ к микрофону в браузере."));
              } else {
                runSecondarySttFallback();
              }
              return;
            }
            stopUi();
            if (errCode === "no-speech") {
              showStatusHint(enhTx("Речь не распознана — попробуйте сказать чуть громче."));
            }
          };

          recognition.onend = () => {
            if (fallbackTried) return;
            const toSend = cancelledByUser ? "" : (finalTranscript || latestTranscript || "").trim();
            stopUi();
            if (toSend && !submitted) {
              submitted = true;
              submitTranscript(`${basePrefix}${toSend}`.trim());
            }
          };

          recognition.start();
          return;
        } catch {
          stopUi();
        }
      }

      await runSecondarySttFallback();
    });
  }

  function installVoiceMicInputs() {
    attachMicButton({
      form: document.getElementById("bison-form"),
      input: document.getElementById("bison-question"),
      buttonClass: "bison-mic",
      id: "bison-mic-btn",
      insertBeforeSubmit: true,
    });

    const tryAttachAliceWidgetMic = () => {
      const chatForm = document.querySelector("#guide-panel .guide-chat-form");
      const chatInput = chatForm?.querySelector("input");
      if (chatForm && chatInput) {
        attachMicButton({
          form: chatForm,
          input: chatInput,
          buttonClass: "guide-mic-btn",
          id: "guide-mic-btn",
          insertBeforeSubmit: true,
        });
        return true;
      }
      return false;
    };

    if (!tryAttachAliceWidgetMic()) {
      const panel = document.getElementById("guide-panel");
      if (panel) {
        const obs = new MutationObserver(() => {
          if (tryAttachAliceWidgetMic()) obs.disconnect();
        });
        obs.observe(panel, { childList: true, subtree: true });
      }
    }
  }

  // --- Events & Restorations Calendar Section (#events-section) ---

  let activeEventCategory = "Все";

  function renderEventsSection() {
    const questSection = document.getElementById("quest");
    const helpers = window.__belarusGuideHelpers;
    if (!questSection || !helpers) return;

    let section = document.getElementById("events-section");
    if (!section) {
      section = document.createElement("section");
      section.id = "events-section";
      section.className = "wrap";
      questSection.parentNode.insertBefore(section, questSection);
    }

    const st = helpers.getState();
    const subOn = st.eventReminders !== false;
    const allEvents = getUpcomingEvents(new Date());
    const categories = ["Все", "Фестивали", "Рыцарские турниры", "Ночные экскурсии", "Реставрации"];
    const filtered = activeEventCategory === "Все" ? allEvents : allEvents.filter((e) => e.category === activeEventCategory);

    section.innerHTML = `
      <div class="events-shell">
        <div class="sectionhead" style="margin-bottom:16px">
          <div>
            <div class="eyebrow">Афиша замков и новости</div>
            <h2>События и реставрации</h2>
          </div>
          <p class="sectioncopy">Фестивали, ночные экскурсии, рыцарские турниры и открытия после реставраций. Отмечай интересные события перед поездкой.</p>
        </div>
        <div class="events-toolbar">
          <div class="events-filters" role="group" aria-label="${esc(enhTx("Фильтр событий"))}">
            ${categories
              .map(
                (cat) => `<button type="button" class="filter" data-ev-cat="${esc(cat)}" aria-pressed="${activeEventCategory === cat}">${esc(enhTx(cat))}</button>`,
              )
              .join("")}
          </div>
          <button type="button" class="enh-mini-btn ${subOn ? "is-primary" : ""}" id="events-reminder-toggle" aria-pressed="${subOn}">
            ${esc(enhTx(subOn ? "🔔 Напоминания о событиях: ВКЛ" : "🔕 Напоминания о событиях: ВЫКЛ"))}
          </button>
        </div>
        <div class="events-grid">
          ${filtered
            .map((ev) => {
              const when =
                ev.daysUntil <= 0
                  ? enhTx("уже сегодня")
                  : ev.daysUntil === 1
                    ? enhTx("завтра")
                    : `${enhTx("через")} ${ev.daysUntil} ${enhTx("дн.")}`;
              return `
              <article class="event-card">
                <div class="event-card-top">
                  <span>${ev.icon} ${esc(enhTx(ev.category))}</span>
                  <span>📅 ${esc(ev.dateIso)} · ${esc(when)}</span>
                </div>
                <h3>${esc(enhTx(ev.title))}</h3>
                <p>${esc(enhTx(ev.description))}</p>
                <div class="event-card-meta">🏰 ${esc(enhTx(ev.placeName))} (${esc(enhTx(ev.town))}) · ⏰ ${esc(enhTx(ev.timeHint))}</div>
                <div class="event-card-foot">
                  <button type="button" class="enh-mini-btn" data-ev-place="${esc(ev.placeId)}">${esc(enhTx("Открыть памятник →"))}</button>
                </div>
              </article>`;
            })
            .join("")}
        </div>
      </div>
    `;

    section.querySelectorAll("[data-ev-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeEventCategory = btn.getAttribute("data-ev-cat") || "Все";
        renderEventsSection();
        if (getActiveEnhLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(20);
      });
    });

    section.querySelectorAll("[data-ev-place]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pid = btn.getAttribute("data-ev-place");
        helpers.showPlaceDetails?.(pid);
      });
    });

    document.getElementById("events-reminder-toggle")?.addEventListener("click", () => {
      const current = helpers.getState().eventReminders !== false;
      helpers.setDetailBingoState({ eventReminders: !current });
      renderEventsSection();
      if (getActiveEnhLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(20);
    });
  }

  // --- Public Traveler Passport (#passport-section) + Canvas PNG Card + ?passport=... ---

  function drawPassportCanvasCard(passportData) {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 675;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    // Parchment gradient background
    const bg = ctx.createLinearGradient(0, 0, 1200, 675);
    bg.addColorStop(0, "#fdf2d6");
    bg.addColorStop(0.55, "#f0d39a");
    bg.addColorStop(1, "#dfb471");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 675);

    // Ornate double frame
    ctx.strokeStyle = "#713713";
    ctx.lineWidth = 4;
    ctx.strokeRect(28, 28, 1144, 619);
    ctx.strokeStyle = "#c27117";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(40, 40, 1120, 595);

    // Header bar
    ctx.fillStyle = "#552d18";
    ctx.fillRect(40, 40, 1120, 92);
    ctx.fillStyle = "#f8e5bf";
    ctx.font = "bold 28px Georgia, serif";
    ctx.fillText(enhTx("ПАСПОРТ ПУТЕШЕСТВЕННИКА ПО БЕЛАРУСИ"), 72, 95);
    ctx.font = "18px Georgia, serif";
    ctx.fillStyle = "#e8c483";
    ctx.fillText(enhTx("Архитектурный атлас и коллекция хранителей"), 72, 120);

    const rank = getTravelerRankUi(passportData.points);
    const helpers = window.__belarusGuideHelpers;
    const creatures = helpers?.getCreatures?.() || [];
    const pet = creatures.find((c) => c.id === passportData.activeCreatureId) || creatures[0] || { icon: "🦬", name: "Зубр" };
    const acc = passportData.activeAccessory && PET_ACCESSORIES[passportData.activeAccessory] ? PET_ACCESSORIES[passportData.activeAccessory] : null;
    const mood = passportData.activeMood && PET_MOODS[passportData.activeMood] ? PET_MOODS[passportData.activeMood] : null;
    const stamps = computeStamps(passportData.visited, passportData.verified);
    const stampedTotal = stamps.filter((s) => s.stamped).length;
    const txDynamic = (val) => {
      const lang = getActiveEnhLang();
      if (!val || lang === "ru") return String(val || "");
      return window.__belarusI18n?.translateTextSync?.(String(val), lang) || enhTx(val);
    };

    // Owner details
    ctx.fillStyle = "#402311";
    ctx.font = "bold 40px Georgia, serif";
    const ownerName = !passportData.name || passportData.name === "Путешественник" ? enhTx("Путешественник") : passportData.name;
    ctx.fillText(ownerName, 72, 200);

    ctx.fillStyle = "#943b22";
    ctx.font = "bold 24px Georgia, serif";
    ctx.fillText(`${rank.badge} ${txDynamic(rank.title)} · ${passportData.points} ${enhTx("очков")}`, 72, 240);

    ctx.fillStyle = "#552d18";
    ctx.font = "21px Georgia, serif";
    ctx.fillText(`${enhTx("Посещено памятников")}: ${passportData.visited.length} / 19`, 72, 290);
    ctx.fillText(`${enhTx("Штампов областей")}: ${stampedTotal} / 6`, 72, 326);
    ctx.fillText(`${enhTx("Найдено в фото-бинго")}: ${passportData.bingoCount}`, 72, 362);

    ctx.fillText(`${enhTx("Спутник")}: ${pet.icon} ${txDynamic(pet.name)}`, 72, 412);
    if (acc || mood) {
      ctx.fillStyle = "#713713";
      ctx.font = "19px Georgia, serif";
      ctx.fillText([acc ? `${acc.icon} ${txDynamic(acc.name)}` : "", mood ? `${mood.icon} ${txDynamic(mood.name)}` : ""].filter(Boolean).join(" · "), 72, 444);
    }

    // Oblast Stamp Cards Grid (2 columns x 3 rows on right)
    const startX = 620;
    const startY = 170;
    stamps.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = startX + col * 255;
      const y = startY + row * 135;
      ctx.fillStyle = st.stamped ? "#fff5d9" : "#ecd5a6";
      ctx.strokeStyle = st.stamped ? "#713713" : "rgba(113,55,19,0.35)";
      ctx.lineWidth = st.stamped ? 2.5 : 1.5;
      ctx.fillRect(x, y, 236, 114);
      ctx.strokeRect(x, y, 236, 114);

      ctx.fillStyle = st.stamped ? "#552d18" : "#806142";
      ctx.font = "bold 20px Georgia, serif";
      const sName = txDynamic(st.shortName);
      ctx.fillText(st.completed ? "🏅 " + sName : st.stamped ? "🛂 " + sName : "⬜ " + sName, x + 16, y + 48);

      ctx.font = "17px Georgia, serif";
      ctx.fillStyle = st.stamped ? "#943b22" : "#72533a";
      ctx.fillText(`${st.visitedCount} ${enhTx("из")} ${st.totalCount} ${enhTx("мест")}`, x + 16, y + 84);
    });

    ctx.fillStyle = "#72533a";
    ctx.font = "16px Georgia, serif";
    ctx.fillText(enhTx("Создано в Путеводителе по архитектуре Беларуси"), 72, 608);
    return canvas;
  }

  function renderPassportSection() {
    const questSection = document.getElementById("quest");
    const helpers = window.__belarusGuideHelpers;
    if (!questSection || !helpers) return;

    let section = document.getElementById("passport-section");
    if (!section) {
      section = document.createElement("section");
      section.id = "passport-section";
      section.className = "wrap";
      questSection.after(section);
    }

    const st = helpers.getState();
    const rank = getTravelerRankUi(st.points);
    const stamps = computeStamps(st.visited, st.verified);
    const stampedTotal = stamps.filter((s) => s.stamped).length;
    const pet = (helpers.getCreatures?.() || []).find((c) => c.id === st.activeCreatureId) || { icon: "🦬", name: "Зубр" };
    const acc = st.activeAccessory && PET_ACCESSORIES[st.activeAccessory] ? PET_ACCESSORIES[st.activeAccessory] : null;
    const mood = st.activeMood && PET_MOODS[st.activeMood] ? PET_MOODS[st.activeMood] : null;
    const bingoDone = countBingoTotal(st.detailBingo);

    const buildShareUrl = () => {
      const cur = helpers.getState();
      const token = encodePassportToken({
        name: cur.travelerName,
        visited: cur.visited,
        verified: cur.verified,
        activeCreatureId: cur.activeCreatureId,
        activeAccessory: cur.activeAccessory,
        activeMood: cur.activeMood,
        bingoCount: countBingoTotal(cur.detailBingo),
        points: cur.points,
      });
      const u = new URL(window.location.href);
      u.searchParams.delete("sync");
      u.searchParams.set("passport", token);
      u.hash = "";
      return u.toString();
    };

    section.innerHTML = `
      <div class="passport-shell">
        <div class="sectionhead" style="margin-bottom:18px">
          <div>
            <div class="eyebrow">Штампы шести областей</div>
            <h2>Паспорт путешественника</h2>
          </div>
          <p class="sectioncopy">Собери штампы всех 6 областей Беларуси, выбери спутника с редким аксессуаром и поделись карточкой с друзьями по ссылке или картинкой.</p>
        </div>
        <div class="passport-layout">
          <div class="passport-summary-card">
            <div class="eyebrow">Владелец паспорта</div>
            <div class="passport-rank-line">${rank.badge} <span${!st.travelerName || st.travelerName === "Путешественник" ? "" : ' data-no-translate="true"'}>${esc(st.travelerName === "Путешественник" ? enhTx("Путешественник") : st.travelerName)}</span> · <span>${esc(enhTx(rank.title))}</span></div>
            <div class="passport-meta-list">
              <div>🏆 <span>Очки исследователя:</span> <b>${st.points}</b></div>
              <div>🏛 <span>Мест посещено:</span> <b>${st.visited.length} / 19</b> · 🛂 <span>Областей:</span> <b>${stampedTotal} / 6</b></div>
              <div>🔍 <span>Найдено деталей (фото-бинго):</span> <b>${bingoDone}</b></div>
              <div>🐾 <span>Любимый спутник:</span> <b>${pet.icon} <span>${esc(enhTx(pet.name))}</span></b>${acc ? ` · ${acc.icon} <span>${esc(enhTx(acc.name))}</span>` : ""}${mood ? ` · ${mood.icon} <span>${esc(enhTx(mood.name))}</span>` : ""}</div>
            </div>
            <div class="passport-actions">
              <button type="button" class="btn" id="passport-copy-link">🔗 Скопировать публичную ссылку</button>
              <button type="button" class="btn alt" id="passport-open-preview">👁 Открыть публичный вид</button>
              <button type="button" class="btn alt" id="passport-download-png">🖼 Скачать карточку PNG</button>
              <button type="button" class="btn alt" id="passport-certificate-btn">📜 Грамота исследователя</button>
            </div>
            <p class="passport-status" id="passport-status" aria-live="polite"></p>
          </div>
          <div class="passport-stamps-grid" aria-label="Штампы областей Беларуси">
            ${stamps
              .map((s) => {
                const mod100 = Math.abs(s.totalCount) % 100;
                const mod10 = Math.abs(s.totalCount) % 10;
                const noun = mod100 >= 11 && mod100 <= 14 ? "мест" : mod10 === 1 ? "место" : mod10 >= 2 && mod10 <= 4 ? "места" : "мест";
                const mono = ({ "Минская": "Мн", "Гродненская": "Гр", "Брестская": "Бр", "Витебская": "Вт", "Гомельская": "Гм", "Могилёвская": "Мг" })[s.shortName] || String(s.shortName || "").slice(0, 2);
                return `
              <div class="oblast-stamp ${s.stamped ? "is-stamped" : ""}">
                <div class="oblast-stamp-seal">${s.completed ? "🏅" : s.stamped ? "🛂" : `<span class="oblast-stamp-mono" aria-hidden="true">${esc(mono)}</span>`}</div>
                <strong>${esc(s.shortName)}</strong>
                <span>${s.visitedCount} / ${s.totalCount} ${noun}</span>
              </div>`;
              })
              .join("")}
          </div>
        </div>
      </div>
    `;

    const warmCanvasStrings = async (dataObj) => {
      const lang = getActiveEnhLang();
      if (lang === "ru" || typeof window.__belarusI18n?.translateTextsAsync !== "function") return;
      const rank = getTravelerRankUi(dataObj.points);
      const pet = (helpers?.getCreatures?.() || []).find((c) => c.id === dataObj.activeCreatureId) || { name: "Зубр" };
      const acc = dataObj.activeAccessory && PET_ACCESSORIES[dataObj.activeAccessory] ? PET_ACCESSORIES[dataObj.activeAccessory] : null;
      const mood = dataObj.activeMood && PET_MOODS[dataObj.activeMood] ? PET_MOODS[dataObj.activeMood] : null;
      const stamps = computeStamps(dataObj.visited, dataObj.verified);
      const strings = [
        "ПАСПОРТ ПУТЕШЕСТВЕННИКА ПО БЕЛАРУСИ",
        "Архитектурный атлас и коллекция хранителей",
        "ПУТЕВОДИТЕЛЬ ПО АРХИТЕКТУРЕ БЕЛАРУСИ",
        "ГРАМОТА ИССЛЕДОВАТЕЛЯ",
        "Награждается за изучение замков, храмов и исторических городов",
        "Путешественник",
        "Звание",
        "очков",
        "Посещено памятников",
        "Штампов областей",
        "Найдено в фото-бинго",
        "Спутник",
        "Верный спутник экспедиции",
        "Дата выдачи",
        "Юный гид Алиса · Гимназия № 2 г. Минска",
        "Создано в Путеводителе по архитектуре Беларуси",
        "из",
        "мест",
        "дет.",
        rank.title,
        pet.name,
        acc?.name || "",
        mood?.name || "",
        ...stamps.map((s) => s.shortName),
      ].filter(Boolean);
      await window.__belarusI18n.translateTextsAsync(strings, lang).catch(() => {});
    };

    document.getElementById("passport-copy-link")?.addEventListener("click", async () => {
      const url = buildShareUrl();
      const statusEl = document.getElementById("passport-status");
      try {
        await navigator.clipboard.writeText(url);
        if (statusEl) statusEl.textContent = enhTx("Публичная ссылка на твой паспорт скопирована!");
      } catch {
        if (statusEl) statusEl.textContent = `${enhTx("Ссылка")}: ${url}`;
      }
    });

    document.getElementById("passport-open-preview")?.addEventListener("click", () => {
      const cur = helpers.getState();
      openSharedPassportModal({
        name: cur.travelerName,
        visited: cur.visited,
        verified: cur.verified,
        activeCreatureId: cur.activeCreatureId,
        activeAccessory: cur.activeAccessory,
        activeMood: cur.activeMood,
        bingoCount: countBingoTotal(cur.detailBingo),
        points: cur.points,
      });
    });

    document.getElementById("passport-download-png")?.addEventListener("click", async () => {
      const cur = helpers.getState();
      const pData = {
        name: cur.travelerName,
        visited: cur.visited,
        verified: cur.verified,
        activeCreatureId: cur.activeCreatureId,
        activeAccessory: cur.activeAccessory,
        activeMood: cur.activeMood,
        bingoCount: countBingoTotal(cur.detailBingo),
        points: cur.points,
      };
      await warmCanvasStrings(pData);
      const canvas = drawPassportCanvasCard(pData);
      if (!canvas) return;
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `belarus-passport-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      const statusEl = document.getElementById("passport-status");
      if (statusEl) statusEl.textContent = enhTx("Карточка-паспорт сохранена в PNG!");
    });

    document.getElementById("passport-certificate-btn")?.addEventListener("click", () => {
      openExplorerCertificateModal();
    });
  }

  // --- Family / School Explorer Certificate (1200x850 Canvas PNG + Print) ---

  function drawExplorerCertificateCanvas(state) {
    const canvas = document.createElement("canvas");
    canvas.width = 1200;
    canvas.height = 850;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    const bg = ctx.createLinearGradient(0, 0, 1200, 850);
    bg.addColorStop(0, "#fff8e4");
    bg.addColorStop(0.5, "#f4dba4");
    bg.addColorStop(1, "#e1b570");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1200, 850);

    // Ornamental museum borders
    ctx.strokeStyle = "#5a2e16";
    ctx.lineWidth = 6;
    ctx.strokeRect(32, 32, 1136, 786);
    ctx.strokeStyle = "#c27117";
    ctx.lineWidth = 2;
    ctx.strokeRect(48, 48, 1104, 754);

    // Top seal
    ctx.fillStyle = "#552d18";
    ctx.beginPath();
    ctx.arc(600, 112, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#d99d43";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#f9e8be";
    ctx.font = "bold 38px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("✦", 600, 126);

    const txDynamic = (val) => {
      const lang = getActiveEnhLang();
      if (!val || lang === "ru") return String(val || "");
      return window.__belarusI18n?.translateTextSync?.(String(val), lang) || enhTx(val);
    };

    ctx.fillStyle = "#943b22";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText(enhTx("ПУТЕВОДИТЕЛЬ ПО АРХИТЕКТУРЕ БЕЛАРУСИ"), 600, 186);

    ctx.fillStyle = "#402311";
    ctx.font = "bold 46px Georgia, serif";
    ctx.fillText(enhTx("ГРАМОТА ИССЛЕДОВАТЕЛЯ"), 600, 246);

    ctx.fillStyle = "#6b4c30";
    ctx.font = "italic 22px Georgia, serif";
    ctx.fillText(enhTx("Награждается за изучение замков, храмов и исторических городов"), 600, 288);

    const rawName = String(state.travelerName || "").trim();
    const traveler = !rawName || rawName === "Путешественник" ? enhTx("Путешественник") : rawName;
    ctx.fillStyle = "#552d18";
    ctx.font = "bold 52px Georgia, serif";
    ctx.fillText(traveler, 600, 366);

    ctx.strokeStyle = "rgba(113, 55, 19, 0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(260, 384);
    ctx.lineTo(940, 384);
    ctx.stroke();

    const rank = getTravelerRankUi(state.points);
    const helpers = window.__belarusGuideHelpers;
    const creatures = helpers?.getCreatures?.() || [];
    const pet = creatures.find((c) => c.id === state.activeCreatureId) || creatures[0] || { icon: "🦬", name: "Зубр" };
    const stamps = computeStamps(state.visited, state.verified);
    const stampedTotal = stamps.filter((s) => s.stamped).length;
    const bingoDone = countBingoTotal(state.detailBingo);

    ctx.fillStyle = "#943b22";
    ctx.font = "bold 26px Georgia, serif";
    ctx.fillText(`${rank.badge} ${enhTx("Звание")}: ${txDynamic(rank.title)} (${state.points} ${enhTx("очков")})`, 600, 434);

    // Stats cards row
    const stats = [
      { label: enhTx("Посещено памятников"), val: `${(state.visited || []).length} / 19` },
      { label: enhTx("Найдено в фото-бинго"), val: `${bingoDone} ${enhTx("дет.")}` },
      { label: enhTx("Штампов областей"), val: `${stampedTotal} / 6` },
    ];
    stats.forEach((st, idx) => {
      const boxW = 316;
      const startX = 104 + idx * 342;
      ctx.fillStyle = "rgba(255, 248, 230, 0.82)";
      ctx.strokeStyle = "#a96322";
      ctx.lineWidth = 2;
      ctx.fillRect(startX, 476, boxW, 134);
      ctx.strokeRect(startX, 476, boxW, 134);

      ctx.fillStyle = "#72533a";
      ctx.font = "18px Georgia, serif";
      ctx.fillText(st.label, startX + boxW / 2, 520);

      ctx.fillStyle = "#402311";
      ctx.font = "bold 36px Georgia, serif";
      ctx.fillText(st.val, startX + boxW / 2, 574);
    });

    ctx.fillStyle = "#552d18";
    ctx.font = "23px Georgia, serif";
    ctx.fillText(`${enhTx("Верный спутник экспедиции")}: ${pet.icon} ${txDynamic(pet.name)}`, 600, 666);

    const dateLabel = new Date().toLocaleDateString(getSpeechRecognitionLocale(), { day: "numeric", month: "long", year: "numeric" });
    ctx.textAlign = "left";
    ctx.fillStyle = "#6b4c30";
    ctx.font = "20px Georgia, serif";
    ctx.fillText(`${enhTx("Дата выдачи")}: ${dateLabel}`, 92, 748);

    ctx.textAlign = "right";
    ctx.fillText(enhTx("Юный гид Алиса · Гимназия № 2 г. Минска"), 1108, 748);
    ctx.textAlign = "left";
    return canvas;
  }

  async function openExplorerCertificateModal() {
    const helpers = window.__belarusGuideHelpers;
    if (!helpers) return;
    const state = helpers.getState();
    const lang = getActiveEnhLang();
    if (lang !== "ru" && typeof window.__belarusI18n?.translateTextsAsync === "function") {
      const rank = getTravelerRankUi(state.points);
      const pet = (helpers.getCreatures?.() || []).find((c) => c.id === state.activeCreatureId) || { name: "Зубр" };
      await window.__belarusI18n
        .translateTextsAsync(
          [
            "ПУТЕВОДИТЕЛЬ ПО АРХИТЕКТУРЕ БЕЛАРУСИ",
            "ГРАМОТА ИССЛЕДОВАТЕЛЯ",
            "Награждается за изучение замков, храмов и исторических городов",
            "Путешественник",
            "Звание",
            "очков",
            "Посещено памятников",
            "Найдено в фото-бинго",
            "дет.",
            "Штампов областей",
            "Верный спутник экспедиции",
            "Дата выдачи",
            "Юный гид Алиса · Гимназия № 2 г. Минска",
            rank.title,
            pet.name,
          ],
          lang,
        )
        .catch(() => {});
    }
    const canvas = drawExplorerCertificateCanvas(state);
    if (!canvas) return;
    const imgDataUrl = canvas.toDataURL("image/png");

    let modal = document.getElementById("explorer-cert-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "explorer-cert-modal";
      modal.className = "passport-share-modal explorer-cert-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      modal.setAttribute("aria-labelledby", "explorer-cert-title");
      document.body.append(modal);
    }

    const safeCertDataUrl = /^data:image\/png;base64,[A-Za-z0-9+/=]+$/i.test(String(imgDataUrl || "")) ? imgDataUrl : "";
    modal.innerHTML = `
      <div class="passport-share-card explorer-cert-card">
        <button class="visit-modal-close" type="button" id="explorer-cert-close" aria-label="Закрыть грамоту">×</button>
        <div class="eyebrow">Семейный и школьный диплом</div>
        <h2 id="explorer-cert-title" style="margin:6px 0 12px;font-size:24px;color:#402311">📜 Грамота исследователя Беларуси</h2>
        <div class="explorer-cert-preview">
          <img id="explorer-cert-img" src="${safeCertDataUrl}" alt="Персональная грамота исследователя архитектуры Беларуси">
        </div>
        <div class="passport-actions" style="margin-top:14px">
          <button type="button" class="btn" id="explorer-cert-download">🖼 Скачать PNG</button>
          <button type="button" class="btn alt" id="explorer-cert-print">🖨 Распечатать</button>
          <button type="button" class="btn alt" id="explorer-cert-close-btn">Закрыть</button>
        </div>
      </div>
    `;
    modal.hidden = false;
    if (getActiveEnhLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(15);

    const close = () => {
      modal.hidden = true;
    };
    document.getElementById("explorer-cert-close")?.addEventListener("click", close);
    document.getElementById("explorer-cert-close-btn")?.addEventListener("click", close);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) close();
    });
    document.getElementById("explorer-cert-download")?.addEventListener("click", () => {
      if (!safeCertDataUrl) return;
      const a = document.createElement("a");
      a.href = safeCertDataUrl;
      a.download = `belarus-explorer-certificate-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
    document.getElementById("explorer-cert-print")?.addEventListener("click", () => {
      window.print();
    });
  }

  function injectQuestCertificateButton() {
    const copyBtn = document.getElementById("copy");
    if (!copyBtn || document.getElementById("quest-certificate-btn")) return;
    let wrap = copyBtn.closest(".quest-plan-actions");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.className = "quest-plan-actions";
      copyBtn.parentNode?.insertBefore(wrap, copyBtn);
      wrap.appendChild(copyBtn);
    }
    const certBtn = document.createElement("button");
    certBtn.type = "button";
    certBtn.id = "quest-certificate-btn";
    certBtn.className = "btn alt";
    certBtn.textContent = enhTx("📜 Грамота исследователя");
    certBtn.addEventListener("click", openExplorerCertificateModal);
    wrap.appendChild(certBtn);
  }

  function openSharedPassportModal(data) {
    let modal = document.getElementById("passport-share-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "passport-share-modal";
      modal.className = "passport-share-modal";
      modal.setAttribute("role", "dialog");
      modal.setAttribute("aria-modal", "true");
      document.body.append(modal);
    }

    const helpers = window.__belarusGuideHelpers;
    const rank = getTravelerRankUi(data.points);
    const stamps = computeStamps(data.visited, data.verified);
    const stampedTotal = stamps.filter((s) => s.stamped).length;
    const pet = (helpers?.getCreatures?.() || []).find((c) => c.id === data.activeCreatureId) || { icon: "🦬", name: "Зубр" };
    const acc = data.activeAccessory && PET_ACCESSORIES[data.activeAccessory] ? PET_ACCESSORIES[data.activeAccessory] : null;
    const mood = data.activeMood && PET_MOODS[data.activeMood] ? PET_MOODS[data.activeMood] : null;

    modal.innerHTML = `
      <div class="passport-share-card">
        <button class="visit-modal-close" type="button" id="passport-share-close" aria-label="Закрыть паспорт">×</button>
        <div class="eyebrow">Публичный паспорт путешественника</div>
        <h2 style="margin:6px 0 10px;font-size:28px;color:#402311">${rank.badge} <span${!data.name || data.name === "Путешественник" ? "" : ' data-no-translate="true"'}>${esc(data.name === "Путешественник" ? enhTx("Путешественник") : data.name)}</span></h2>
        <p style="margin:0 0 14px;color:#552d18;font-size:15px">
          <b>${esc(enhTx(rank.title))}</b> · <b>${data.points}</b> <span>очков</span> · 🛂 <span>Штампов:</span> <b>${stampedTotal}/6</b> · 🏛 <span>Мест:</span> <b>${data.visited.length}/19</b> · 🔍 <span>Бинго:</span> <b>${data.bingoCount}</b>
        </p>
        <p style="margin:0 0 16px;color:#713713;font-size:14px">
          🐾 <span>Спутник:</span> <b>${pet.icon} <span>${esc(enhTx(pet.name))}</span></b>${acc ? ` · ${acc.icon} <span>${esc(enhTx(acc.name))}</span>` : ""}${mood ? ` · ${mood.icon} <span>${esc(enhTx(mood.name))}</span>` : ""}
        </p>
        <div class="passport-stamps-grid" style="margin-bottom:18px">
          ${stamps
            .map((s) => {
              const mod100 = Math.abs(s.totalCount) % 100;
              const mod10 = Math.abs(s.totalCount) % 10;
              const noun = mod100 >= 11 && mod100 <= 14 ? "мест" : mod10 === 1 ? "место" : mod10 >= 2 && mod10 <= 4 ? "места" : "мест";
              const mono = ({ "Минская": "Мн", "Гродненская": "Гр", "Брестская": "Бр", "Витебская": "Вт", "Гомельская": "Гм", "Могилёвская": "Мг" })[s.shortName] || String(s.shortName || "").slice(0, 2);
              return `
            <div class="oblast-stamp ${s.stamped ? "is-stamped" : ""}">
              <div class="oblast-stamp-seal">${s.completed ? "🏅" : s.stamped ? "🛂" : `<span class="oblast-stamp-mono" aria-hidden="true">${esc(mono)}</span>`}</div>
              <strong>${esc(s.shortName)}</strong>
              <span>${s.visitedCount} / ${s.totalCount} ${noun}</span>
            </div>`;
            })
            .join("")}
        </div>
        <div class="passport-actions">
          <button type="button" class="btn" id="passport-share-download">🖼 Скачать PNG</button>
          <button type="button" class="btn alt" id="passport-share-close-btn">Исследовать карту</button>
        </div>
      </div>
    `;
    modal.hidden = false;
    if (getActiveEnhLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(15);

    const close = () => {
      modal.hidden = true;
    };
    document.getElementById("passport-share-close")?.addEventListener("click", close);
    document.getElementById("passport-share-close-btn")?.addEventListener("click", close);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) close();
    });
    document.getElementById("passport-share-download")?.addEventListener("click", async () => {
      const lang = getActiveEnhLang();
      if (lang !== "ru" && typeof window.__belarusI18n?.translateTextsAsync === "function") {
        await window.__belarusI18n
          .translateTextsAsync(
            [
              "ПАСПОРТ ПУТЕШЕСТВЕННИКА ПО БЕЛАРУСИ",
              "Архитектурный атлас и коллекция хранителей",
              "Путешественник",
              "очков",
              "Посещено памятников",
              "Штампов областей",
              "Найдено в фото-бинго",
              "Спутник",
              "Создано в Путеводителе по архитектуре Беларуси",
              "из",
              "мест",
              rank.title,
              pet.name,
              acc?.name || "",
              mood?.name || "",
              ...stamps.map((s) => s.shortName),
            ].filter(Boolean),
            lang,
          )
          .catch(() => {});
      }
      const canvas = drawPassportCanvasCard(data);
      if (!canvas) return;
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `belarus-passport-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }

  // --- Bootstrap Everything Safely ---

  function initEnhancements() {
    if (!window.__belarusGuideHelpers) {
      setTimeout(initEnhancements, 60);
      return;
    }

    warmEnhLanguage(getActiveEnhLang());
    renderPetWardrobe();
    injectGpsAudioquestBar();
    installVoiceMicInputs();
    renderEventsSection();
    renderPassportSection();
    injectQuestCertificateButton();

    window.addEventListener("belarus:place-opened", (e) => {
      if (e?.detail?.placeId) renderPlaceModalEnhancements(e.detail.placeId);
    });
    window.addEventListener("belarus:map-provider-changed", (e) => {
      const prov = e?.detail?.provider || (window.getPreferredMapProvider ? window.getPreferredMapProvider() : "yandex");
      document.querySelectorAll(".enh-photo-spot-map[data-spot-lat][data-spot-lon]").forEach((a) => {
        const lat = Number(a.dataset.spotLat);
        const lon = Number(a.dataset.spotLon);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
        a.href = window.__belarusGuideHelpers?.buildPlaceMapUrl
          ? window.__belarusGuideHelpers.buildPlaceMapUrl({ lat, lon }, prov)
          : prov === "google"
            ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${lat.toFixed(6)},${lon.toFixed(6)}`)}`
            : `https://yandex.by/maps/?pt=${lon.toFixed(6)},${lat.toFixed(6)}&z=17&l=map`;
      });
    });
    window.addEventListener("belarus:sync-applied", () => {
      renderPetWardrobe();
      renderEventsSection();
      renderPassportSection();
      if (currentModalPlaceId && !document.getElementById("place-details-modal")?.hidden) {
        renderPlaceModalEnhancements(currentModalPlaceId);
      }
      if (getActiveEnhLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(25);
    });
    window.addEventListener("belarus:profile-updated", () => {
      renderPassportSection();
      if (getActiveEnhLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(25);
    });
    const handleLangUpdate = () => {
      const lang = getActiveEnhLang();
      warmEnhLanguage(lang);
      renderPetWardrobe();
      renderEventsSection();
      renderPassportSection();
      const certBtn = document.getElementById("quest-certificate-btn");
      if (certBtn) certBtn.textContent = enhTx("📜 Грамота исследователя");
      if (currentModalPlaceId && !document.getElementById("place-details-modal")?.hidden) {
        renderPlaceModalEnhancements(currentModalPlaceId);
      }
      if (lang !== "ru") window.__belarusI18n?.scheduleTranslate?.(25);
    };
    window.addEventListener("belarus:language-changed", handleLangUpdate);
    window.addEventListener("belarus:language-applied", handleLangUpdate);

    // Stop radio play whenever place modal closes
    document.getElementById("place-details-close")?.addEventListener("click", stopAudioQuestPlayback);
    document.getElementById("place-details-modal")?.addEventListener("click", (e) => {
      if (e.target?.id === "place-details-modal") stopAudioQuestPlayback();
    });

    // Open public passport viewer automatically when opened via ?passport=...
    const passportToken = new URLSearchParams(window.location.search).get("passport");
    if (passportToken) {
      const decoded = decodePassportToken(passportToken);
      if (decoded) {
        setTimeout(() => openSharedPassportModal(decoded), 180);
      }
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initEnhancements, { once: true });
  } else {
    initEnhancements();
  }
})();
