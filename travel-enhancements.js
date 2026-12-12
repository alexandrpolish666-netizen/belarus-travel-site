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
    brest: [
      { title: "Берег реки Мухавец у Холмских ворот", lat: 52.0825, lon: 23.6552, bestTime: "Рассвет / золотой час", tip: "Вода отражает красные кирпичные башенки ворот XIX века." },
      { title: "Аллея у главного входа «Звезда»", lat: 52.0869, lon: 23.6612, bestTime: "Вечер с мемориальной подсветкой", tip: "Монументальная перспектива к главному монументу и штыку-обелиску." },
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
    brest: {
      title: "Память у слияния Буга и Мухавца",
      companionId: "ironowl",
      lines: [
        { speaker: "alice", text: "Мы у красных Холмских ворот Брестской крепости: следы пуль на кирпиче бережно оставлены как живая память о лете 1941 года." },
        { speaker: "pet", text: "Здесь особенно важно говорить негромко и внимательно смотреть на монументы над рекой." },
        { speaker: "alice", text: "Вечером зажигается мягкая подсветка и звучит минута тишины у Вечного огня." },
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
    brest: [
      { title: "Трёхэтажные Холмские ворота с аркой", hint: "Знаменитые кирпичные ворота с башенками у Мухавца.", accessoryId: "compass_charm" },
      { title: "Мемориальный вход «Звезда» или обелиск «Штык»", hint: "Главный символ подвига защитников 1941 года.", moodId: "knightly" },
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
      if (!parsed || typeof parsed !== "object") return null;
      return {
        name: String(parsed.n || "Путешественник").trim().slice(0, 28) || "Путешественник",
        visited: Array.isArray(parsed.vis) ? parsed.vis : [],
        verified: Array.isArray(parsed.ver) ? parsed.ver : [],
        activeCreatureId: String(parsed.pet || "stonewatch"),
        activeAccessory: PET_ACCESSORIES[parsed.acc] ? parsed.acc : "",
        activeMood: PET_MOODS[parsed.mood] ? parsed.mood : "",
        bingoCount: Math.max(0, Number(parsed.bingo) || 0),
        points: Math.max(0, Number(parsed.pts) || 0),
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
      .replace(/"/g, "&quot;");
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

  // --- Place Modal Extensions (Photo Spots, 1-min Audioquest, Detail Bingo) ---

  let activeAudioQuestTimer = null;
  let currentModalPlaceId = null;

  function stopAudioQuestPlayback() {
    if (activeAudioQuestTimer) {
      clearInterval(activeAudioQuestTimer);
      activeAudioQuestTimer = null;
    }
    if (window.jarvisVoice?.isPlaying?.("alice") && currentModalPlaceId) {
      window.jarvisVoice.stop();
    }
    document.querySelectorAll(".audioquest-line.is-active").forEach((el) => el.classList.remove("is-active"));
    const status = document.getElementById("enh-audioquest-status");
    const btn = document.getElementById("enh-audioquest-play");
    if (status) status.textContent = "Готово к запуску (~1 минута).";
    if (btn) btn.textContent = "▶ Включить радиоспектакль";
  }

  async function verifyBingoDetailPhoto(file, placeId, item) {
    const workerUrl = typeof window.getActiveAliceWorkerUrl === "function" ? window.getActiveAliceWorkerUrl() : "";
    if (!workerUrl) return { available: false };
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
      const res = await fetch(workerUrl, {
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
        signal: AbortSignal.timeout(14000),
      });
      if (!res.ok) return { available: false };
      const data = await res.json().catch(() => null);
      if (!data || !data.available) return { available: false };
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
      helpers.showCompanionToast?.({ icon: acc.icon, name: acc.name, power: `Аксессуар питомца · ${acc.desc}` });
    } else if (item?.moodId && PET_MOODS[item.moodId]) {
      const mood = PET_MOODS[item.moodId];
      helpers.showCompanionToast?.({ icon: mood.icon, name: mood.name, power: `Редкая эмоция питомца · ${mood.desc}` });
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

    const spots = PLACE_PHOTO_SPOTS[placeId] || [];
    const quest = PLACE_AUDIO_QUESTS[placeId];
    const questPet = (helpers.getCreatures?.() || []).find((c) => c.id === quest?.companionId) || { icon: "🦊", name: "Спутник" };
    const bingoItems = DETAIL_BINGO_ITEMS[placeId] || [];
    const st = helpers.getState();
    const doneSet = new Set(Array.isArray(st.detailBingo?.[placeId]) ? st.detailBingo[placeId] : []);

    // Decorate modal companion label with active accessory/mood
    const narratorBold = document.querySelector("#narrator b");
    if (narratorBold) {
      const acc = st.activeAccessory && PET_ACCESSORIES[st.activeAccessory] ? PET_ACCESSORIES[st.activeAccessory] : null;
      const mood = st.activeMood && PET_MOODS[st.activeMood] ? PET_MOODS[st.activeMood] : null;
      const baseName = narratorBold.textContent.replace(/\s+[🧐🎨🧭📜🏮👑✨🌟🛡🎉].*$/, "");
      const badges = [acc?.icon, mood?.icon].filter(Boolean).join(" ");
      narratorBold.textContent = badges ? `${baseName} ${badges}` : baseName;
    }

    host.innerHTML = `
      <section class="place-enh-block" aria-label="Точки лучшего ракурса и панорама">
        <h3>📸 Живые панорамы и «точка лучшего ракурса»</h3>
        <p class="place-enh-sub">Проверенные точки съёмки, где фасад или отражение в воде раскрываются лучше всего.</p>
        <div class="photo-spots-grid">
          ${spots
            .map(
              (sp) => `
            <article class="photo-spot-card">
              <strong>${esc(sp.title)}</strong>
              <span class="photo-spot-coords">${sp.lat.toFixed(5)}, ${sp.lon.toFixed(5)}</span>
              <span class="photo-spot-time">☀️ ${esc(sp.bestTime)}</span>
              <p class="photo-spot-tip">${esc(sp.tip)}</p>
              <div class="photo-spot-links">
                <a class="enh-mini-btn" href="${buildYandexPanoramaLink(sp.lat, sp.lon, place.name)}" target="_blank" rel="noopener noreferrer">🌐 Панорама ↗</a>
                <a class="enh-mini-btn" href="https://yandex.ru/maps/?pt=${sp.lon.toFixed(6)},${sp.lat.toFixed(6)}&z=17&l=map" target="_blank" rel="noopener noreferrer">📍 На карте ↗</a>
              </div>
            </article>`,
            )
            .join("")}
        </div>
      </section>

      ${
        quest
          ? `<section class="place-enh-block" aria-label="Аудиоквест в формате радиоспектакля">
        <h3>🎭 Аудиоквест-спектакль (~1 мин) · ${esc(quest.title)}</h3>
        <p class="place-enh-sub">Диалог Алисы и спутника (${questPet.icon} ${esc(questPet.name)}) — также включается автоматически в радиусе 600 м по GPS.</p>
        <div class="audioquest-controls">
          <button type="button" class="enh-mini-btn is-primary" id="enh-audioquest-play">▶ Включить радиоспектакль</button>
          <button type="button" class="enh-mini-btn" id="enh-audioquest-stop">■ Стоп</button>
          <span class="audioquest-status" id="enh-audioquest-status">Готово к запуску (~1 минута).</span>
        </div>
        <div class="audioquest-script">
          ${quest.lines
            .map(
              (line, idx) => `
            <div class="audioquest-line" data-quest-line="${idx}">
              <strong>${line.speaker === "alice" ? "💬 Алиса" : `${questPet.icon} ${esc(questPet.name)}`}:</strong> ${esc(line.text)}
            </div>`,
            )
            .join("")}
        </div>
      </section>`
          : ""
      }

      <section class="place-enh-block" aria-label="Режим Охотник за деталями">
        <h3>🔍 Охотник за деталями (Фото-бинго)</h3>
        <p class="place-enh-sub">Находи мелкие элементы архитектуры по фото или на месте (+15 очков), чтобы открывать аксессуары и редкие эмоции для питомцев.</p>
        <div class="bingo-checklist" id="enh-bingo-list">
          ${bingoItems
            .map((item, idx) => {
              const done = doneSet.has(idx);
              const rewardText =
                item.accessoryId && PET_ACCESSORIES[item.accessoryId]
                  ? `${PET_ACCESSORIES[item.accessoryId].icon} ${PET_ACCESSORIES[item.accessoryId].name}`
                  : item.moodId && PET_MOODS[item.moodId]
                    ? `${PET_MOODS[item.moodId].icon} ${PET_MOODS[item.moodId].name}`
                    : "+15 очков исследователя";
              return `
              <div class="bingo-item ${done ? "is-done" : ""}">
                <div class="bingo-item-copy">
                  <strong>${done ? "✅" : "⬜"} ${esc(item.title)}</strong>
                  <p>${esc(item.hint)}</p>
                  <span class="bingo-reward-tag">Награда: ${esc(rewardText)}</span>
                </div>
                <div class="bingo-item-actions">
                  <label class="enh-mini-btn" for="bingo-file-${idx}">📷 По фото</label>
                  <input id="bingo-file-${idx}" class="sr-only" type="file" accept="image/*" capture="environment" data-bingo-photo-idx="${idx}">
                  <button type="button" class="enh-mini-btn ${done ? "is-primary" : ""}" data-bingo-mark-idx="${idx}">${done ? "✔ Найдено" : "Нашли на месте"}</button>
                </div>
              </div>`;
            })
            .join("")}
        </div>
        <p class="bingo-photo-feedback" id="enh-bingo-feedback" aria-live="polite"></p>
      </section>
    `;

    // Bind Radio Play
    const playBtn = document.getElementById("enh-audioquest-play");
    const stopBtn = document.getElementById("enh-audioquest-stop");
    const statusEl = document.getElementById("enh-audioquest-status");
    if (playBtn && quest) {
      playBtn.addEventListener("click", () => {
        if (window.jarvisVoice?.isPlaying?.()) {
          stopAudioQuestPlayback();
          return;
        }
        const speechText = `Радиоспектакль у памятника ${place.name}. ${quest.lines.map((l) => l.text).join(" ")}`;
        const linesEls = [...host.querySelectorAll(".audioquest-line")];
        let step = 0;
        const highlight = (idx) => {
          linesEls.forEach((el, i) => el.classList.toggle("is-active", i === idx));
        };
        if (window.jarvisVoice?.speak) {
          highlight(0);
          window.jarvisVoice.speak(
            speechText,
            (state) => {
              if (state === "loading") {
                if (statusEl) statusEl.textContent = "Готовим сцену с Алисой…";
                playBtn.textContent = "⏳ Подготовка…";
              } else if (state === "playing") {
                if (statusEl) statusEl.textContent = `Звучит радиоспектакль со спутником ${questPet.icon}…`;
                playBtn.textContent = "■ Остановить спектакль";
                if (!activeAudioQuestTimer) {
                  activeAudioQuestTimer = setInterval(() => {
                    step = Math.min(linesEls.length - 1, step + 1);
                    highlight(step);
                  }, 14000);
                }
              } else {
                stopAudioQuestPlayback();
                if (state === "ended" && statusEl) statusEl.textContent = "Радиоспектакль завершён!";
              }
            },
            "alice",
          );
        } else {
          highlight(0);
          if (statusEl) statusEl.textContent = "Озвучка браузера недоступна — читайте сценарий ниже.";
        }
      });
    }
    stopBtn?.addEventListener("click", stopAudioQuestPlayback);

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
        if (fb) fb.textContent = `Проверяю «${item.title}» на фотографии…`;
        const verdict = await verifyBingoDetailPhoto(file, placeId, item);
        if (verdict.available && !verdict.matched) {
          if (fb) fb.textContent = verdict.reason || `На этом снимке не удалось разглядеть деталь «${item.title}». Попробуйте крупнее или нажмите «Нашли на месте».`;
          return;
        }
        unlockSiteBingoItem(placeId, idx);
        renderPlaceModalEnhancements(placeId);
        const updatedFb = document.getElementById("enh-bingo-feedback");
        if (updatedFb) {
          updatedFb.textContent = verdict.reason || `✅ Деталь «${item.title}» засчитана в фото-бинго!`;
        }
      });
    });
  }

  // --- GPS Proximity Auto-Audioquest ---

  function injectGpsAudioquestBar() {
    const verificationPanel = document.querySelector(".photo-verification-panel");
    if (!verificationPanel || document.getElementById("gps-audioquest-bar")) return;

    const bar = document.createElement("div");
    bar.id = "gps-audioquest-bar";
    bar.className = "gps-audioquest-bar";
    bar.innerHTML = `
      <div class="gps-audioquest-copy">
        <strong>🎧 Авто-аудиоквест при приближении (≤ 600 м)</strong>
        <span id="gps-audioquest-bar-status">Когда ты подойдёшь к замку или храму, Алиса и спутник сами предложат 1-минутный радиоспектакль.</span>
      </div>
      <button type="button" class="enh-mini-btn" id="gps-audioquest-toggle" aria-pressed="false">Включить авто-гид по GPS</button>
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
    const statusText = document.getElementById("gps-audioquest-bar-status");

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
      if (closest && closest.km <= 0.6 && !triggeredPlaces.has(closest.place.id)) {
        triggeredPlaces.add(closest.place.id);
        const quest = PLACE_AUDIO_QUESTS[closest.place.id];
        if (!quest) return;
        const pet = (helpers.getCreatures?.() || []).find((c) => c.id === quest.companionId) || { icon: "🦊", name: "Спутник" };
        banner.innerHTML = `
          <div class="eyebrow">Вы рядом (${Math.round(closest.km * 1000)} м)</div>
          <h3 style="margin:6px 0;font-size:16px;color:#402311">${closest.place.icon} ${esc(closest.place.name)}</h3>
          <p style="margin:0 0 10px;font-size:12.5px;color:#5a3a21">Включить 1-минутный радиоспектакль «${esc(quest.title)}» со спутником ${pet.icon}?</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap">
            <button type="button" class="enh-mini-btn is-primary" id="gps-quest-start-btn">▶ Слушать сцену</button>
            <button type="button" class="enh-mini-btn" id="gps-quest-dismiss-btn">Закрыть</button>
          </div>
        `;
        banner.hidden = false;
        document.getElementById("gps-quest-start-btn")?.addEventListener("click", () => {
          banner.hidden = true;
          helpers.showPlaceDetails?.(closest.place.id);
          setTimeout(() => document.getElementById("enh-audioquest-play")?.click(), 180);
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
        toggleBtn.textContent = "Включить авто-гид по GPS";
        if (statusText) statusText.textContent = "Отслеживание геопозиции приостановлено.";
        return;
      }
      if (!navigator.geolocation) {
        if (statusText) statusText.textContent = "Геолокация не поддерживается этим браузером.";
        return;
      }
      toggleBtn.setAttribute("aria-pressed", "true");
      toggleBtn.textContent = "🟢 GPS-гид активен (выключить)";
      if (statusText) statusText.textContent = "Отслеживаем приближение к памятникам (радиус ≤ 600 м)…";
      watchId = navigator.geolocation.watchPosition(
        (pos) => handleCoords(pos.coords.latitude, pos.coords.longitude),
        () => {
          if (statusText) statusText.textContent = "Не удалось получить координаты GPS — проверь разрешение в браузере.";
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
        parts.push(`${PET_ACCESSORIES[st.activeAccessory].icon} ${PET_ACCESSORIES[st.activeAccessory].name}`);
      }
      if (st.activeMood && PET_MOODS[st.activeMood]) {
        parts.push(`${PET_MOODS[st.activeMood].icon} ${PET_MOODS[st.activeMood].name}`);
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
                return `<button type="button" class="pet-gear-chip ${has ? "" : "is-locked"}" data-acc-chip="${acc.id}" aria-pressed="${on}" title="${esc(acc.desc)}">${has ? acc.icon : "🔒"} ${esc(acc.name)}</button>`;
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
                return `<button type="button" class="pet-gear-chip ${has ? "" : "is-locked"}" data-mood-chip="${m.id}" aria-pressed="${on}" title="${esc(m.desc)}">${has ? m.icon : "🔒"} ${esc(m.name)}</button>`;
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
          helpers.showCompanionToast?.({ icon: "🔍", name: PET_ACCESSORIES[accId].name, power: "Найди деталь в Фото-бинго внутри карточки памятника!" });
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
          helpers.showCompanionToast?.({ icon: "🔍", name: PET_MOODS[moodId].name, power: "Открой деталь в Фото-бинго, чтобы разблокировать эмоцию!" });
          return;
        }
        const cur = helpers.getState().activeMood;
        helpers.setDetailBingoState({ activeMood: cur === moodId ? "" : moodId });
        renderPetWardrobe();
        renderPassportSection();
      });
    });
  }

  // --- Voice Microphone Input (Alice Floating Widget & Bison Form) ---

  function attachMicButton({ form, input, buttonClass, id, insertBeforeSubmit }) {
    if (!form || !input || form.querySelector(`#${id}`)) return;
    const micBtn = document.createElement("button");
    micBtn.type = "button";
    micBtn.id = id;
    micBtn.className = buttonClass;
    micBtn.setAttribute("aria-pressed", "false");
    micBtn.setAttribute("aria-label", "Надиктовать вопрос голосом");
    micBtn.title = "Надиктовать вопрос голосом";
    micBtn.textContent = "🎙";

    const submitBtn = form.querySelector('button[type="submit"]');
    if (insertBeforeSubmit && submitBtn) form.insertBefore(micBtn, submitBtn);
    else form.append(micBtn);
    if (form.classList.contains("guide-chat-form")) form.classList.add("has-mic");

    let mediaRecorder = null;
    let recognition = null;
    let activeStream = null;
    let isListening = false;

    const stopUi = () => {
      isListening = false;
      micBtn.setAttribute("aria-pressed", "false");
      micBtn.textContent = "🎙";
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
        activeStream = null;
      }
    };

    const submitTranscript = (text) => {
      const clean = String(text || "").trim();
      if (!clean) return;
      input.value = clean;
      if (window.jarvisVoice?.setEnabled) {
        try {
          window.jarvisVoice.setEnabled(true);
        } catch {}
      }
      form.requestSubmit ? form.requestSubmit() : form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true }));
    };

    micBtn.addEventListener("click", async () => {
      if (isListening) {
        try {
          recognition?.stop();
        } catch {}
        try {
          mediaRecorder?.stop();
        } catch {}
        stopUi();
        return;
      }

      const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRec) {
        try {
          recognition = new SpeechRec();
          recognition.lang = "ru-RU";
          recognition.interimResults = false;
          recognition.maxAlternatives = 1;
          isListening = true;
          micBtn.setAttribute("aria-pressed", "true");
          micBtn.textContent = "⏹";
          recognition.onresult = (event) => {
            const said = event.results?.[0]?.[0]?.transcript || "";
            stopUi();
            submitTranscript(said);
          };
          recognition.onerror = () => stopUi();
          recognition.onend = () => stopUi();
          recognition.start();
          return;
        } catch {
          stopUi();
        }
      }

      if (navigator.mediaDevices?.getUserMedia && typeof MediaRecorder !== "undefined") {
        try {
          activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          const chunks = [];
          mediaRecorder = new MediaRecorder(activeStream);
          isListening = true;
          micBtn.setAttribute("aria-pressed", "true");
          micBtn.textContent = "⏹";
          mediaRecorder.ondataavailable = (e) => {
            if (e.data && e.data.size > 0) chunks.push(e.data);
          };
          mediaRecorder.onstop = async () => {
            const mime = mediaRecorder?.mimeType || "audio/webm";
            const blob = new Blob(chunks, { type: mime });
            stopUi();
            const workerUrl = typeof window.getActiveAliceWorkerUrl === "function" ? window.getActiveAliceWorkerUrl() : "";
            if (!workerUrl || blob.size < 100) return;
            try {
              const reader = new FileReader();
              const base64Audio = await new Promise((resolve) => {
                reader.onloadend = () => resolve(String(reader.result || "").split(",")[1] || "");
                reader.readAsDataURL(blob);
              });
              const res = await fetch(workerUrl, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ mode: "stt", audioBase64: base64Audio, mimeType: mime }),
              });
              const data = await res.json().catch(() => null);
              if (data?.text) submitTranscript(data.text);
            } catch {}
          };
          mediaRecorder.start();
          setTimeout(() => {
            if (isListening && mediaRecorder?.state === "recording") {
              mediaRecorder.stop();
            }
          }, 8000);
        } catch {
          stopUi();
        }
      }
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
          <p class="sectioncopy">Фестивали, ночные экскурсии, рыцарские турниры и открытия после реставраций. Telegram-бот напомнит за 2–3 дня до поездки.</p>
        </div>
        <div class="events-toolbar">
          <div class="events-filters" role="group" aria-label="Фильтр событий">
            ${categories
              .map(
                (cat) => `<button type="button" class="filter" data-ev-cat="${esc(cat)}" aria-pressed="${activeEventCategory === cat}">${esc(cat)}</button>`,
              )
              .join("")}
          </div>
          <button type="button" class="enh-mini-btn ${subOn ? "is-primary" : ""}" id="events-reminder-toggle" aria-pressed="${subOn}">
            ${subOn ? "🔔 Напоминания в боте: ВКЛ" : "🔕 Напоминания в боте: ВЫКЛ"}
          </button>
        </div>
        <div class="events-grid">
          ${filtered
            .map((ev) => {
              const when = ev.daysUntil <= 0 ? "уже сегодня" : ev.daysUntil === 1 ? "завтра" : `через ${ev.daysUntil} дн.`;
              return `
              <article class="event-card">
                <div class="event-card-top">
                  <span>${ev.icon} ${esc(ev.category)}</span>
                  <span>📅 ${esc(ev.dateIso)} · ${when}</span>
                </div>
                <h3>${esc(ev.title)}</h3>
                <p>${esc(ev.description)}</p>
                <div class="event-card-meta">🏰 ${esc(ev.placeName)} (${esc(ev.town)}) · ⏰ ${esc(ev.timeHint)}</div>
                <div class="event-card-foot">
                  <button type="button" class="enh-mini-btn" data-ev-place="${esc(ev.placeId)}">Открыть памятник →</button>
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
    ctx.font = "bold 30px Georgia, serif";
    ctx.fillText("ПАСПОРТ ПУТЕШЕСТВЕННИКА ПО БЕЛАРУСИ", 72, 95);
    ctx.font = "18px Georgia, serif";
    ctx.fillStyle = "#e8c483";
    ctx.fillText("Архитектурный атлас и коллекция хранителей", 72, 120);

    const rank = getTravelerRankUi(passportData.points);
    const helpers = window.__belarusGuideHelpers;
    const creatures = helpers?.getCreatures?.() || [];
    const pet = creatures.find((c) => c.id === passportData.activeCreatureId) || creatures[0] || { icon: "🦬", name: "Зубр" };
    const acc = passportData.activeAccessory && PET_ACCESSORIES[passportData.activeAccessory] ? PET_ACCESSORIES[passportData.activeAccessory] : null;
    const mood = passportData.activeMood && PET_MOODS[passportData.activeMood] ? PET_MOODS[passportData.activeMood] : null;
    const stamps = computeStamps(passportData.visited, passportData.verified);
    const stampedTotal = stamps.filter((s) => s.stamped).length;

    // Owner details
    ctx.fillStyle = "#402311";
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText(passportData.name || "Путешественник", 72, 200);

    ctx.fillStyle = "#943b22";
    ctx.font = "bold 24px Georgia, serif";
    ctx.fillText(`${rank.badge} ${rank.title} · ${passportData.points} очков`, 72, 240);

    ctx.fillStyle = "#552d18";
    ctx.font = "21px Georgia, serif";
    ctx.fillText(`Посещено памятников: ${passportData.visited.length} / 20`, 72, 290);
    ctx.fillText(`Штампов областей: ${stampedTotal} / 6`, 72, 326);
    ctx.fillText(`Найдено в фото-бинго: ${passportData.bingoCount}`, 72, 362);

    ctx.fillText(`Спутник: ${pet.icon} ${pet.name}`, 72, 412);
    if (acc || mood) {
      ctx.fillStyle = "#713713";
      ctx.font = "19px Georgia, serif";
      ctx.fillText([acc ? `${acc.icon} ${acc.name}` : "", mood ? `${mood.icon} ${mood.name}` : ""].filter(Boolean).join(" · "), 72, 444);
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
      ctx.font = "bold 22px Georgia, serif";
      ctx.fillText(st.completed ? "🏅 " + st.shortName : st.stamped ? "🛂 " + st.shortName : "⬜ " + st.shortName, x + 16, y + 48);

      ctx.font = "17px Georgia, serif";
      ctx.fillStyle = st.stamped ? "#943b22" : "#72533a";
      ctx.fillText(`${st.visitedCount} из ${st.totalCount} мест`, x + 16, y + 84);
    });

    ctx.fillStyle = "#72533a";
    ctx.font = "16px Georgia, serif";
    ctx.fillText("Создано в Путеводителе по архитектуре Беларуси", 72, 608);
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
            <div class="passport-rank-line">${rank.badge} ${esc(st.travelerName)} · ${esc(rank.title)}</div>
            <div class="passport-meta-list">
              <div>🏆 Очки исследователя: <b>${st.points}</b></div>
              <div>🏛 Мест посещено: <b>${st.visited.length} / 20</b> · 🛂 Областей: <b>${stampedTotal} / 6</b></div>
              <div>🔍 Найдено деталей (фото-бинго): <b>${bingoDone}</b></div>
              <div>🐾 Любимый спутник: <b>${pet.icon} ${esc(pet.name)}</b>${acc ? ` · ${acc.icon} ${esc(acc.name)}` : ""}${mood ? ` · ${mood.icon} ${esc(mood.name)}` : ""}</div>
            </div>
            <div class="passport-actions">
              <button type="button" class="btn" id="passport-copy-link">🔗 Скопировать публичную ссылку</button>
              <button type="button" class="btn alt" id="passport-open-preview">👁 Открыть публичный вид</button>
              <button type="button" class="btn alt" id="passport-download-png">🖼 Скачать карточку PNG</button>
            </div>
            <p class="passport-status" id="passport-status" aria-live="polite"></p>
          </div>
          <div class="passport-stamps-grid" aria-label="Штампы областей Беларуси">
            ${stamps
              .map(
                (s) => `
              <div class="oblast-stamp ${s.stamped ? "is-stamped" : ""}">
                <div class="oblast-stamp-seal">${s.completed ? "🏅" : s.stamped ? "🛂" : "○"}</div>
                <strong>${esc(s.shortName)}</strong>
                <span>${s.visitedCount} / ${s.totalCount} мест</span>
              </div>`,
              )
              .join("")}
          </div>
        </div>
      </div>
    `;

    document.getElementById("passport-copy-link")?.addEventListener("click", async () => {
      const url = buildShareUrl();
      const statusEl = document.getElementById("passport-status");
      try {
        await navigator.clipboard.writeText(url);
        if (statusEl) statusEl.textContent = "Публичная ссылка на твой паспорт скопирована!";
      } catch {
        if (statusEl) statusEl.textContent = `Ссылка: ${url}`;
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

    document.getElementById("passport-download-png")?.addEventListener("click", () => {
      const cur = helpers.getState();
      const canvas = drawPassportCanvasCard({
        name: cur.travelerName,
        visited: cur.visited,
        verified: cur.verified,
        activeCreatureId: cur.activeCreatureId,
        activeAccessory: cur.activeAccessory,
        activeMood: cur.activeMood,
        bingoCount: countBingoTotal(cur.detailBingo),
        points: cur.points,
      });
      if (!canvas) return;
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = `belarus-passport-${Date.now()}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      const statusEl = document.getElementById("passport-status");
      if (statusEl) statusEl.textContent = "Карточка-паспорт сохранена в PNG!";
    });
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
        <h2 style="margin:6px 0 10px;font-size:28px;color:#402311">${rank.badge} ${esc(data.name)}</h2>
        <p style="margin:0 0 14px;color:#552d18;font-size:15px">
          <b>${esc(rank.title)}</b> · <b>${data.points}</b> очков · 🛂 Штампов: <b>${stampedTotal}/6</b> · 🏛 Мест: <b>${data.visited.length}/20</b> · 🔍 Бинго: <b>${data.bingoCount}</b>
        </p>
        <p style="margin:0 0 16px;color:#713713;font-size:14px">
          🐾 Спутник: <b>${pet.icon} ${esc(pet.name)}</b>${acc ? ` · ${acc.icon} ${esc(acc.name)}` : ""}${mood ? ` · ${mood.icon} ${esc(mood.name)}` : ""}
        </p>
        <div class="passport-stamps-grid" style="margin-bottom:18px">
          ${stamps
            .map(
              (s) => `
            <div class="oblast-stamp ${s.stamped ? "is-stamped" : ""}">
              <div class="oblast-stamp-seal">${s.completed ? "🏅" : s.stamped ? "🛂" : "○"}</div>
              <strong>${esc(s.shortName)}</strong>
              <span>${s.visitedCount} / ${s.totalCount} мест</span>
            </div>`,
            )
            .join("")}
        </div>
        <div class="passport-actions">
          <button type="button" class="btn" id="passport-share-download">🖼 Скачать PNG</button>
          <button type="button" class="btn alt" id="passport-share-close-btn">Исследовать карту</button>
        </div>
      </div>
    `;
    modal.hidden = false;

    const close = () => {
      modal.hidden = true;
    };
    document.getElementById("passport-share-close")?.addEventListener("click", close);
    document.getElementById("passport-share-close-btn")?.addEventListener("click", close);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) close();
    });
    document.getElementById("passport-share-download")?.addEventListener("click", () => {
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

    renderPetWardrobe();
    injectGpsAudioquestBar();
    installVoiceMicInputs();
    renderEventsSection();
    renderPassportSection();

    window.addEventListener("belarus:place-opened", (e) => {
      if (e?.detail?.placeId) renderPlaceModalEnhancements(e.detail.placeId);
    });
    window.addEventListener("belarus:sync-applied", () => {
      renderPetWardrobe();
      renderEventsSection();
      renderPassportSection();
      if (currentModalPlaceId && !document.getElementById("place-details-modal")?.hidden) {
        renderPlaceModalEnhancements(currentModalPlaceId);
      }
    });
    window.addEventListener("belarus:profile-updated", () => {
      renderPassportSection();
    });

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
