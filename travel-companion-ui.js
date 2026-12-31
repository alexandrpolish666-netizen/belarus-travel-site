(() => {
  "use strict";

  const PLACE_PRACTICAL = {
    "vitebsk-station": {
      lat: 55.1947, lon: 30.2009,
      duration: "30–45 мин",
      ticketLabel: "Бесплатно",
      ticketByn: 0,
      parking: "Парковка у Привокзальной площади, рядом трамвай и автобусы.",
      nearby: "Кофейни и пекарни на ул. Кирова прямо от выхода с вокзала.",
    },
    novogrudok: {
      lat: 53.6017, lon: 25.8283,
      duration: "1–1,5 часа",
      ticketLabel: "Бесплатно (музей ~6–8 BYN)",
      ticketByn: 7,
      parking: "Удобная стоянка у подножия Замковой горы и площади Ленина.",
      nearby: "Фарный костёл и дом-музей Адама Мицкевича в 5 минутах пешком.",
    },
    mir: {
      lat: 53.4514, lon: 26.4728,
      duration: "2,5–3,5 часа",
      ticketLabel: "~18–20 BYN",
      ticketByn: 19,
      parking: "Большая бесплатная стоянка у въезда со стороны парка.",
      nearby: "Ресторан «Княжеский двор» в замке и кафе на рыночной площади.",
    },
    nesvizh: {
      lat: 53.2229, lon: 26.6913,
      duration: "3–4,5 часа",
      ticketLabel: "~18–22 BYN",
      ticketByn: 20,
      parking: "Парковки вдоль ул. Ленинской и у Фарного костёла (5–7 мин до дамбы).",
      nearby: "Старый парк вокруг замка бесплатный; рядом ратуша и кофейни.",
    },
    lida: {
      lat: 53.8885, lon: 25.3028,
      duration: "1,5–2 часа",
      ticketLabel: "~12–16 BYN",
      ticketByn: 14,
      parking: "Парковка на ул. Замковой прямо возле крепостного рва.",
      nearby: "В центре много кафе, летом во дворе проходят рыцарские шоу.",
    },
    grodno: {
      lat: 53.6779, lon: 23.8298,
      duration: "1,5–2,5 часа",
      ticketLabel: "~10–14 BYN",
      ticketByn: 12,
      parking: "Площадка у Нового и Старого замков на ул. Замковой.",
      nearby: "Смотровая на Неман и Новый замок буквально через мост.",
    },
    kolozha: {
      lat: 53.6785, lon: 23.8186,
      duration: "40–60 мин",
      ticketLabel: "Бесплатно",
      ticketByn: 0,
      parking: "Небольшая парковка у Коложского парка со стороны ул. Рыбацкой.",
      nearby: "Красивая прогулочная тропа над обрывом к Старому замку (12 мин).",
    },
    torhovaya: {
      lat: 53.6771, lon: 23.8255,
      duration: "1–1,5 часа",
      ticketLabel: "Бесплатно",
      ticketByn: 0,
      parking: "Городские парковки на прилегающих улицах (в центре лучше пешком).",
      nearby: "Пешеходная Советская улица с кофейнями, Фарный костёл и смотровая.",
    },
    gervyaty: {
      lat: 54.6855, lon: 26.1385,
      duration: "1–1,5 часа",
      ticketLabel: "Бесплатно (вход в парк и храм)",
      ticketByn: 0,
      parking: "Свободная стоянка сразу перед входом в костёльный дендропарк.",
      nearby: "Старая водяная мельница с кафе через дорогу; в выходные бывают органные концерты.",
    },
    kossovo: {
      lat: 52.7608, lon: 25.1125,
      duration: "2–3 часа",
      ticketLabel: "~16–20 BYN",
      ticketByn: 18,
      parking: "Просторная стоянка прямо у подножия дворцового холма.",
      nearby: "Музей-усадьба Тадеуша Костюшко через озеро (3 минуты пешком).",
    },
    ruzhany: {
      lat: 52.8646, lon: 24.8933,
      duration: "1–1,5 часа",
      ticketLabel: "~6–10 BYN (двор — бесплатно)",
      ticketByn: 8,
      parking: "Удобная парковка сразу перед восстановленной брамой.",
      nearby: "Удобно совмещать с Коссово — всего ~25 минут на машине.",
    },
    kamenets: {
      lat: 52.3998, lon: 23.825,
      duration: "1 час",
      ticketLabel: "~7–10 BYN",
      ticketByn: 8,
      parking: "Бесплатная стоянка у сквера вокруг башни.",
      nearby: "До Беловежской пущи всего ~20 км — удобно заехать по пути.",
    },
    brest: {
      lat: 52.0843, lon: 23.6568,
      duration: "2,5–4 часа",
      ticketLabel: "Территория бесплатно (музеи ~8–12 BYN)",
      ticketByn: 10,
      parking: "Большая парковка перед главным входом «Звезда».",
      nearby: "Музей «Берестье» на острове и ул. Советская с вечерним фонарщиком.",
    },
    polotsk: {
      lat: 55.4865, lon: 28.7656,
      duration: "1–1,5 часа",
      ticketLabel: "~10–14 BYN",
      ticketByn: 12,
      parking: "Парковка на ул. Замковой рядом со спуском к Двине.",
      nearby: "Борисов камень у входа, музей книгопечатания и набережная рядом.",
    },
    euphrosyne: {
      lat: 55.49, lon: 28.7745,
      duration: "1–1,5 часа",
      ticketLabel: "Бесплатно",
      ticketByn: 0,
      parking: "Стоянка перед монастырскими воротами (действующий храм — скромная одежда).",
      nearby: "Монастырская трапезная с выпечкой и сувенирная лавка.",
    },
    minsk: {
      lat: 53.9023, lon: 27.5584,
      duration: "2–3 часа",
      ticketLabel: "Бесплатно (обзорные музеи ~8–12 BYN)",
      ticketByn: 10,
      parking: "Удобнее на метро («Немига» / «Октябрьская»); парковки в центре платные.",
      nearby: "Верхний город, ратуша, Зыбицкая и кофейни на каждом шагу.",
    },
    troitskoye: {
      lat: 53.9096, lon: 27.5556,
      duration: "1–1,5 часа",
      ticketLabel: "Бесплатно",
      ticketByn: 0,
      parking: "3 минуты пешком от метро «Немига» или стоянка у Оперного театра.",
      nearby: "Остров слёз по мостику, набережная Свислочи и книжный «Вянок».",
    },
    gomel: {
      lat: 52.4242, lon: 31.0162,
      duration: "2,5–3,5 часа",
      ticketLabel: "~12–16 BYN (парк — бесплатно)",
      ticketByn: 14,
      parking: "Парковка у площади Ленина рядом с главным входом в парк.",
      nearby: "Зимний сад, обзорная башня, Лебяжий пруд и набережная Сожа.",
    },
    krasnybereg: {
      lat: 53.0503, lon: 29.3306,
      duration: "1,5–2 часа",
      ticketLabel: "~10–14 BYN",
      ticketByn: 12,
      parking: "Свободная стоянка у въездной брамы усадебного парка.",
      nearby: "Трогательный мемориал «Детская Хатынь» в 5 минутах езды.",
    },
    zhilichi: {
      lat: 53.1724, lon: 29.5141,
      duration: "1,5–2,5 часа",
      ticketLabel: "~10–15 BYN",
      ticketByn: 12,
      parking: "Просторная бесплатная парковка перед дворцом.",
      nearby: "Отлично объединяется в один день с усадьбой в Красном Береге (~25 мин).",
    },
  };

  const VISIT_MINUTES = {
    "vitebsk-station": 40, novogrudok: 75, mir: 180, nesvizh: 210, lida: 105,
    grodno: 120, kolozha: 50, torhovaya: 75, gervyaty: 75, kossovo: 150,
    ruzhany: 75, kamenets: 60, brest: 195, polotsk: 75, euphrosyne: 75,
    minsk: 150, troitskoye: 75, gomel: 180, krasnybereg: 105, zhilichi: 120,
  };
  Object.entries(PLACE_PRACTICAL).forEach(([id, item]) => {
    item.visitMin = VISIT_MINUTES[id] || 90;
  });
  window.BelarusPlacePractical = PLACE_PRACTICAL;

  const DEFAULT_CHECKLIST = [
    { id: "docs", text: "Паспорт, права и зарядка в машину", done: false, builtin: true },
    { id: "cash", text: "Немного наличных BYN (билеты, кафе, сувениры)", done: false, builtin: true },
    { id: "power", text: "Пауэрбанк и кабель для телефона", done: false, builtin: true },
    { id: "shoes", text: "Удобная обувь для брусчатки и парков", done: false, builtin: true },
    { id: "rain", text: "Зонт или лёгкий дождевик", done: false, builtin: true },
    { id: "water", text: "Вода и перекус в дорогу", done: false, builtin: true },
    { id: "audio", text: "Наушники для аудиогида", done: false, builtin: true },
    { id: "scarf", text: "Платок / накидка для посещения храмов", done: false, builtin: true },
  ];

  const KEYS = {
    quickstartHidden: "belarus-quickstart-hidden-v1",
    checklist: "belarus-trip-checklist-v1",
    budget: "belarus-trip-budget-v1",
    weatherPrefix: "belarus-weather-cache-v1:",
  };

  const WEATHER_TTL_MS = 30 * 60 * 1000;
  let toastTimer = null;
  let deferredInstallPrompt = null;

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function readJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // ignore storage quota errors
    }
  }

  function ensureToast() {
    let el = document.getElementById("tc-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "tc-toast";
      el.className = "tc-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    return el;
  }

  const warmedTcLangs = new Set();

  function tcLang() {
    return (window.__belarusI18n?.getLanguage?.() || document.documentElement?.lang || "ru").trim() || "ru";
  }

  function tcTx(ruStr) {
    const clean = String(ruStr || "").trim();
    const lang = tcLang();
    if (!clean || lang === "ru") return clean;
    return window.__belarusI18n?.translateTextSync?.(clean, lang) || clean;
  }

  async function tcTxAsync(ruStr) {
    const clean = String(ruStr || "").trim();
    const lang = tcLang();
    if (!clean || lang === "ru") return clean;
    try {
      if (typeof window.__belarusI18n?.translateTextAsync === "function") {
        return (await window.__belarusI18n.translateTextAsync(clean, lang)) || clean;
      }
    } catch {}
    return tcTx(clean);
  }

  function tcWarmStrings(strings, onDone) {
    const lang = tcLang();
    if (lang === "ru" || typeof window.__belarusI18n?.translateTextsAsync !== "function") return;
    const missing = (Array.isArray(strings) ? strings : []).filter(
      (s) => s && !window.__belarusI18n?.translateTextSync?.(s, lang),
    );
    if (!missing.length) return;
    window.__belarusI18n
      .translateTextsAsync(missing, lang)
      .then(() => {
        if (tcLang() === lang && typeof onDone === "function") onDone();
      })
      .catch(() => {});
  }

  function warmTcLanguage(lang = tcLang()) {
    const clean = String(lang || "ru").trim() || "ru";
    if (clean === "ru" || warmedTcLangs.has(clean)) return;
    if (typeof window.__belarusI18n?.translateTextsAsync !== "function") return;
    warmedTcLangs.add(clean);
    const list = [
      "Офлайн-режим — показаны сохранённые данные",
      "Связь восстановлена.",
      "📲 На экран",
      "📲 Установить",
      "Путеводитель установлен на устройство!",
      "Не удалось открыть окно установки.",
      "🔗 Поделиться",
      "Скопировать ссылку на маршрут",
      "Ссылка скопирована!",
      "Скопируй ссылку из адресной строки.",
      "Сначала добавь хотя бы одну остановку в маршрут.",
      "Ссылка на маршрут скопирована — можно отправить в Telegram!",
      "Ясно",
      "Малооблачно",
      "Переменная облачность",
      "Пасмурно",
      "Туман",
      "Морось",
      "Дождь",
      "Ледяной дождь",
      "Снег",
      "Ливень",
      "Снегопад",
      "Гроза",
      "Погода",
      "Сегодня",
      "Завтра",
      "Ветер",
      "км/ч",
      "без осадков",
      "Погода на месте",
      "из кэша",
      "Нет интернета — прогноз обновится, когда появится связь.",
      "Загружаю прогноз…",
      "Прогноз временно недоступен.",
      "Полезно перед поездкой",
      "ориентировочно",
      "⏱ Время на осмотр",
      "🎟 Билет (взрослый)",
      "🅿️ Как подъехать",
      "☕ Что рядом",
      "Удалить пункт",
      "Отметки чек-листа сброшены.",
      "ост.",
      "Добавь места в маршрут выше, чтобы автоматически посчитать примерную стоимость билетов.",
      "↑ Наверх",
      "Вернуться наверх страницы",
      ...DEFAULT_CHECKLIST.map((c) => c.text),
    ];
    window.__belarusI18n.translateTextsAsync(list, clean).catch(() => {
      warmedTcLangs.delete(clean);
    });
  }

  function showToast(message, durationMs = 2800) {
    const el = ensureToast();
    const clean = String(message || "");
    el.textContent = tcTx(clean);
    el.classList.add("is-open");
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-open"), durationMs);
    const langNow = tcLang();
    if (langNow !== "ru" && clean && !window.__belarusI18n?.translateTextSync?.(clean, langNow)) {
      tcTxAsync(clean).then((tr) => {
        if (tcLang() === langNow && el.classList.contains("is-open")) {
          el.textContent = tr;
        }
      });
    }
  }

  function isTelegramMiniApp() {
    return Boolean(window.Telegram && window.Telegram.WebApp && window.Telegram.WebApp.initData);
  }

  function isStandaloneMode() {
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      window.navigator.standalone === true
    );
  }

  function isIOSDevice() {
    return /iphone|ipad|ipod/i.test(window.navigator.userAgent || "");
  }

  function isEmbeddedPreviewHost() {
    const host = String(window.location?.hostname || "").toLowerCase();
    if (/^ais-(?:dev|pre)-.*\.run\.app$/i.test(host)) return true;
    try {
      if (window.self !== window.top) return true;
    } catch {
      return true;
    }
    return false;
  }

  // --- 1. PWA Registration, Install Button & Offline Banner ---
  function initPWA() {
    if ("serviceWorker" in navigator) {
      if (isEmbeddedPreviewHost()) {
        // Avoid Safari/iframe "sw.js load failed" errors inside embedded preview frames
        try {
          navigator.serviceWorker
            .getRegistrations()
            .then((regs) => Promise.all(regs.map((r) => r.unregister().catch(() => false))))
            .catch(() => {});
        } catch {}
      } else {
        window.addEventListener("load", () => {
          navigator.serviceWorker
            .register("./sw.js", { updateViaCache: "none" })
            .catch(() => {});
        });
      }
    }

    // Offline banner
    const banner = document.createElement("div");
    banner.id = "tc-offline-banner";
    banner.className = "tc-offline-banner";
    banner.setAttribute("role", "status");
    const offlineTextSpan = document.createElement("span");
    offlineTextSpan.textContent = tcTx("Офлайн-режим — показаны сохранённые данные");
    const offlineDot = document.createElement("span");
    offlineDot.className = "tc-offline-dot";
    offlineDot.setAttribute("aria-hidden", "true");
    banner.append(offlineDot, offlineTextSpan);
    document.body.appendChild(banner);

    const syncOnlineUi = () => {
      const offline = navigator.onLine === false;
      banner.hidden = !offline;
      document.body.classList.toggle("tc-is-offline", offline);
    };
    window.addEventListener("online", () => {
      syncOnlineUi();
      showToast("Связь восстановлена.");
    });
    window.addEventListener("offline", syncOnlineUi);
    syncOnlineUi();

    // In-app install button (hidden inside Telegram Mini App or already-installed PWA)
    if (isTelegramMiniApp() || isStandaloneMode()) return;

    const nav = document.querySelector("header .nav");
    if (!nav) return;
    const cta = nav.querySelector(":scope > a.btn");
    const wrap = document.createElement("div");
    wrap.className = "tc-header-actions";

    const installBtn = document.createElement("button");
    installBtn.type = "button";
    installBtn.id = "pwa-install-btn";
    installBtn.className = "tc-install-btn";
    installBtn.hidden = true;
    const syncInstallLabel = () => {
      const labelRu = deferredInstallPrompt || !isIOSDevice() ? "📲 Установить" : "📲 На экран";
      installBtn.textContent = tcTx(labelRu);
      offlineTextSpan.textContent = tcTx("Офлайн-режим — показаны сохранённые данные");
    };
    syncInstallLabel();
    window.addEventListener("belarus:language-changed", syncInstallLabel);
    window.addEventListener("belarus:language-applied", syncInstallLabel);

    wrap.appendChild(installBtn);
    if (cta) {
      nav.insertBefore(wrap, cta);
      wrap.appendChild(cta);
    } else {
      nav.appendChild(wrap);
    }

    // iOS guide modal
    const iosModal = document.createElement("div");
    iosModal.id = "tc-ios-modal";
    iosModal.className = "tc-ios-modal";
    iosModal.hidden = true;
    iosModal.setAttribute("role", "dialog");
    iosModal.setAttribute("aria-modal", "true");
    iosModal.innerHTML = `
      <div class="tc-ios-dialog">
        <h3>Установить на iPhone / iPad</h3>
        <ol>
          <li>Нажмите кнопку <strong>«Поделиться»</strong> (квадрат со стрелкой вверх) на нижней панели Safari.</li>
          <li>Пролистайте вниз и выберите <strong>«На экран «Домой»»</strong>.</li>
          <li>Нажмите <strong>«Добавить»</strong> — путеводитель откроется как приложение и сохранит карточки для дороги.</li>
        </ol>
        <button type="button" class="btn" id="tc-ios-close">Понятно</button>
      </div>
    `;
    document.body.appendChild(iosModal);
    iosModal.addEventListener("click", (e) => {
      if (e.target === iosModal || e.target.id === "tc-ios-close") iosModal.hidden = true;
    });

    if (isIOSDevice()) {
      installBtn.hidden = false;
    }

    window.addEventListener("beforeinstallprompt", (event) => {
      event.preventDefault();
      deferredInstallPrompt = event;
      installBtn.textContent = tcTx("📲 Установить");
      installBtn.hidden = false;
    });

    window.addEventListener("appinstalled", () => {
      deferredInstallPrompt = null;
      installBtn.hidden = true;
      showToast("Путеводитель установлен на устройство!");
    });

    installBtn.addEventListener("click", async () => {
      if (deferredInstallPrompt) {
        try {
          await deferredInstallPrompt.prompt();
          const choice = await deferredInstallPrompt.userChoice;
          if (choice && choice.outcome === "accepted") {
            installBtn.hidden = true;
          }
          deferredInstallPrompt = null;
        } catch {
          showToast("Не удалось открыть окно установки.");
        }
        return;
      }
      if (isIOSDevice()) {
        iosModal.hidden = false;
      }
    });
  }

  // --- 2. Quick-Start Strip (intentionally omitted to keep Hero clean and minimal) ---
  function initQuickStart() {
    document.getElementById("tc-quickstart")?.remove();
  }

  // --- 3. Share Links (Place & Route) ---
  function buildCleanBaseUrl() {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    return url;
  }

  async function shareUrl({ title, text, url, copiedMessage }) {
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(copiedMessage || "Ссылка скопирована!");
    } catch {
      const tmp = document.createElement("textarea");
      tmp.value = url;
      tmp.style.position = "fixed";
      tmp.style.opacity = "0";
      document.body.appendChild(tmp);
      tmp.select();
      try {
        document.execCommand("copy");
        showToast(copiedMessage || "Ссылка скопирована!");
      } catch {
        showToast("Скопируй ссылку из адресной строки.");
      } finally {
        tmp.remove();
      }
    }
  }

  function initShareControls() {
    // Place share button in details modal
    const modalActions = document.querySelector("#place-details-modal .place-details-actions");
    if (modalActions && !document.getElementById("place-details-share")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "place-details-share";
      btn.className = "btn alt";
      btn.textContent = tcTx("🔗 Поделиться");
      btn.addEventListener("click", async () => {
        const api = window.__belarusCompanion;
        const placeId = api?.getCurrentPlaceId?.();
        if (!placeId) return;
        const titleEl = document.getElementById("place-details-title");
        const placeName = titleEl ? titleEl.textContent.trim() : tcTx("Место в Беларуси");
        const url = buildCleanBaseUrl();
        url.searchParams.set("place", placeId);
        const guideSuffix = await tcTxAsync("Архитектура Беларуси");
        const shareText = await tcTxAsync(`Посмотри это место в путеводителе по Беларуси: ${placeName}`);
        const copiedMsg = await tcTxAsync(`Ссылка на «${placeName}» скопирована!`);
        shareUrl({
          title: `${placeName} — ${guideSuffix}`,
          text: shareText,
          url: url.toString(),
          copiedMessage: copiedMsg,
        });
      });
      modalActions.appendChild(btn);
    }

    // Compact route share button inside .route-summary-row
    const summaryRow = document.querySelector(".route-summary-row");
    const nearestBtn = document.getElementById("nearest-stops-btn");
    const startRouteLink = document.getElementById("start-route");
    if ((summaryRow || startRouteLink) && !document.getElementById("share-route-btn")) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = "share-route-btn";
      btn.className = "route-nearest-btn tc-route-share-btn";
      btn.textContent = tcTx("🔗 Поделиться");
      btn.title = tcTx("Скопировать ссылку на маршрут");
      btn.addEventListener("click", async () => {
        const api = window.__belarusCompanion;
        const state = api?.getRouteState?.();
        const stops = state?.stops || [];
        if (!stops.length) {
          showToast("Сначала добавь хотя бы одну остановку в маршрут.");
          return;
        }
        const url = buildCleanBaseUrl();
        if (state.origin && state.origin !== "me") {
          url.searchParams.set("origin", state.origin);
        }
        url.searchParams.set("route", stops.join(","));
        const shareTitle = await tcTxAsync("Мой маршрут по Беларуси");
        const shareText = await tcTxAsync(`Посмотри мой маршрут по Беларуси (${stops.length} ост.)`);
        shareUrl({
          title: shareTitle,
          text: shareText,
          url: url.toString(),
          copiedMessage: "Ссылка на маршрут скопирована — можно отправить в Telegram!",
        });
      });
      if (nearestBtn) {
        nearestBtn.insertAdjacentElement("afterend", btn);
      } else if (summaryRow) {
        summaryRow.appendChild(btn);
      } else if (startRouteLink) {
        startRouteLink.insertAdjacentElement("afterend", btn);
      }
    }

    const syncShareLabels = () => {
      const placeShare = document.getElementById("place-details-share");
      const routeShare = document.getElementById("share-route-btn");
      if (placeShare) placeShare.textContent = tcTx("🔗 Поделиться");
      if (routeShare) {
        routeShare.textContent = tcTx("🔗 Поделиться");
        routeShare.title = tcTx("Скопировать ссылку на маршрут");
      }
    };
    window.addEventListener("belarus:language-changed", syncShareLabels);
    window.addEventListener("belarus:language-applied", syncShareLabels);
  }

  function handleIncomingShareParams() {
    const params = new URLSearchParams(window.location.search);
    const routeParam = (params.get("route") || "").trim();
    const originParam = (params.get("origin") || "").trim();
    const placeParam = (params.get("place") || "").trim();
    if (!routeParam && !placeParam) return;

    const api = window.__belarusCompanion;
    if (!api) return;

    if (routeParam) {
      const ids = routeParam
        .split(",")
        .map((s) => s.trim())
        .filter((id) => Boolean(PLACE_PRACTICAL[id]));
      const uniqueIds = [...new Set(ids)];
      if (uniqueIds.length) {
        api.applySharedRoute(originParam, uniqueIds);
        showToast(`Загружен маршрут из ссылки (${uniqueIds.length} ост.).`, 3600);
      }
    }

    if (placeParam && PLACE_PRACTICAL[placeParam]) {
      setTimeout(() => {
        api.openPlace(placeParam);
      }, 120);
    }
  }

  // --- 4. Weather Forecast (Open-Meteo, free, keyless) + Practical Info ---
  function describeWeatherCode(code) {
    const c = Number(code);
    if (c === 0) return { icon: "☀️", text: "Ясно" };
    if (c === 1) return { icon: "🌤️", text: "Малооблачно" };
    if (c === 2) return { icon: "⛅", text: "Переменная облачность" };
    if (c === 3) return { icon: "☁️", text: "Пасмурно" };
    if (c === 45 || c === 48) return { icon: "🌫️", text: "Туман" };
    if (c >= 51 && c <= 57) return { icon: "🌦️", text: "Морось" };
    if (c >= 61 && c <= 65) return { icon: "🌧️", text: "Дождь" };
    if (c === 66 || c === 67) return { icon: "🌧️", text: "Ледяной дождь" };
    if (c >= 71 && c <= 77) return { icon: "❄️", text: "Снег" };
    if (c >= 80 && c <= 82) return { icon: "🌦️", text: "Ливень" };
    if (c === 85 || c === 86) return { icon: "🌨️", text: "Снегопад" };
    if (c >= 95) return { icon: "⛈️", text: "Гроза" };
    return { icon: "🌤️", text: "Погода" };
  }

  function formatDayLabel(isoDate, idx) {
    if (idx === 0) return tcTx("Сегодня");
    if (idx === 1) return tcTx("Завтра");
    try {
      const d = new Date(`${isoDate}T12:00:00`);
      const locale = window.__belarusI18n?.getBcp47Lang?.() || document.documentElement?.lang || "ru-RU";
      return d.toLocaleDateString(locale, { weekday: "short", day: "numeric" });
    } catch {
      return isoDate;
    }
  }

  function formatTemp(val) {
    const n = Math.round(Number(val));
    if (!Number.isFinite(n)) return "—";
    return n > 0 ? `+${n}°` : `${n}°`;
  }

  function renderWeatherMarkup(data, fromCache) {
    const cur = data.current || {};
    const info = describeWeatherCode(cur.weather_code);
    const wind = Number.isFinite(Number(cur.wind_speed_10m))
      ? `${tcTx("Ветер")} ${Math.round(Number(cur.wind_speed_10m))} ${tcTx("км/ч")}`
      : "";
    const times = data.daily?.time || [];
    const codes = data.daily?.weather_code || [];
    const tmax = data.daily?.temperature_2m_max || [];
    const tmin = data.daily?.temperature_2m_min || [];
    const precip = data.daily?.precipitation_probability_max || [];

    const daysHtml = times
      .slice(0, 3)
      .map((iso, i) => {
        const dInfo = describeWeatherCode(codes[i]);
        const pProb = Number(precip[i]);
        const rainText = Number.isFinite(pProb) && pProb >= 20 ? `💧 ${pProb}%` : tcTx("без осадков");
        return `
          <div class="tc-weather-day">
            <strong>${esc(formatDayLabel(iso, i))}</strong>
            <span class="tc-wd-ico" aria-hidden="true">${dInfo.icon}</span>
            <span>${esc(formatTemp(tmin[i]))} … ${esc(formatTemp(tmax[i]))}</span>
            <small>${esc(rainText)}</small>
          </div>
        `;
      })
      .join("");

    return `
      <div class="tc-card-kicker">
        <span>${esc(tcTx("Погода на месте"))}</span>
        <small>${fromCache ? `${esc(tcTx("из кэша"))} · ` : ""}Open-Meteo</small>
      </div>
      <div class="tc-weather-now">
        <div class="tc-weather-main">
          <span class="tc-weather-icon" aria-hidden="true">${info.icon}</span>
          <div>
            <div class="tc-weather-temp">${esc(formatTemp(cur.temperature_2m))}</div>
            <div class="tc-weather-desc">${esc(tcTx(info.text))}</div>
          </div>
        </div>
        <div class="tc-weather-wind">${esc(wind)}</div>
      </div>
      ${daysHtml ? `<div class="tc-weather-days">${daysHtml}</div>` : ""}
    `;
  }

  async function loadPlaceWeather(placeId, coords, container) {
    const cacheKey = KEYS.weatherPrefix + placeId;
    const cached = readJson(cacheKey, null);
    const now = Date.now();
    if (cached && cached.data && now - cached.ts < WEATHER_TTL_MS) {
      container.innerHTML = renderWeatherMarkup(cached.data, true);
      if (tcLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(15);
      return;
    }

    if (navigator.onLine === false) {
      if (cached && cached.data) {
        container.innerHTML = renderWeatherMarkup(cached.data, true);
      } else {
        container.innerHTML =
          `<div class="tc-card-kicker"><span>${esc(tcTx("Погода на месте"))}</span></div><p class="tc-weather-status">${esc(tcTx("Нет интернета — прогноз обновится, когда появится связь."))}</p>`;
      }
      if (tcLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(15);
      return;
    }

    container.innerHTML =
      `<div class="tc-card-kicker"><span>${esc(tcTx("Погода на месте"))}</span></div><p class="tc-weather-status">${esc(tcTx("Загружаю прогноз…"))}</p>`;

    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(coords.lat)}` +
      `&longitude=${encodeURIComponent(coords.lon)}` +
      `&current=temperature_2m,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&forecast_days=3&timezone=Europe%2FMinsk`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      writeJson(cacheKey, { ts: Date.now(), data });
      if (container.dataset.placeId === placeId) {
        container.innerHTML = renderWeatherMarkup(data, false);
        if (tcLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(15);
      }
    } catch {
      if (container.dataset.placeId !== placeId) return;
      if (cached && cached.data) {
        container.innerHTML = renderWeatherMarkup(cached.data, true);
      } else {
        container.innerHTML =
          `<div class="tc-card-kicker"><span>${esc(tcTx("Погода на месте"))}</span></div><p class="tc-weather-status">${esc(tcTx("Прогноз временно недоступен."))}</p>`;
      }
      if (tcLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(15);
    } finally {
      clearTimeout(timer);
    }
  }

  function renderPlaceExtras(placeId) {
    const info = PLACE_PRACTICAL[placeId];
    const body = document.querySelector("#place-details-modal .place-details-body");
    if (!body || !info) return;

    let wrap = document.getElementById("tc-place-extras");
    if (!wrap) {
      wrap = document.createElement("div");
      wrap.id = "tc-place-extras";
      wrap.className = "tc-place-extras";
      const actions = body.querySelector(".place-details-actions");
      if (actions) body.insertBefore(wrap, actions);
      else body.appendChild(wrap);
    }
    wrap.dataset.placeId = placeId;

    wrap.innerHTML = `
      <div class="tc-info-card">
        <div class="tc-card-kicker">
          <span>${esc(tcTx("Полезно перед поездкой"))}</span>
          <small>${esc(tcTx("ориентировочно"))}</small>
        </div>
        <div class="tc-info-grid">
          <div class="tc-info-item"><b>${esc(tcTx("⏱ Время на осмотр"))}</b><span>${esc(tcTx(info.duration))}</span></div>
          <div class="tc-info-item"><b>${esc(tcTx("🎟 Билет (взрослый)"))}</b><span>${esc(tcTx(info.ticketLabel))}</span></div>
          <div class="tc-info-item"><b>${esc(tcTx("🅿️ Как подъехать"))}</b><span>${esc(tcTx(info.parking))}</span></div>
          <div class="tc-info-item"><b>${esc(tcTx("☕ Что рядом"))}</b><span>${esc(tcTx(info.nearby))}</span></div>
        </div>
      </div>
      <div class="tc-weather-card" id="tc-weather-card" data-place-id="${esc(placeId)}"></div>
    `;

    tcWarmStrings([info.duration, info.ticketLabel, info.parking, info.nearby], () => {
      if (wrap.dataset.placeId === placeId && !document.getElementById("place-details-modal")?.hidden) {
        renderPlaceExtras(placeId);
      }
    });

    const weatherCard = document.getElementById("tc-weather-card");
    if (weatherCard) {
      loadPlaceWeather(placeId, info, weatherCard);
    }
    if (tcLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(15);
  }

  // --- 5. Trip Checklist & Budget Calculator ---
  function loadChecklist() {
    const saved = readJson(KEYS.checklist, null);
    if (Array.isArray(saved) && saved.length) return saved;
    return DEFAULT_CHECKLIST.map((item) => ({ ...item }));
  }

  function initTripKit() {
    const mapSection = document.getElementById("map-route");
    if (!mapSection || document.getElementById("trip-kit")) return;

    const section = document.createElement("section");
    section.className = "wrap tc-tripkit";
    section.id = "trip-kit";
    section.innerHTML = `
      <div class="sectionhead">
        <div>
          <div class="eyebrow">Подготовка к выезду</div>
          <h2>Чек-лист и бюджет поездки</h2>
        </div>
        <p class="sectioncopy">Отмечай вещи перед дорогой и прикидывай расходы — билеты подтягиваются автоматически из твоего маршрута выше.</p>
      </div>
      <div class="tc-tripkit-grid">
        <article class="tc-panel">
          <div class="tc-panel-head">
            <h3>Чек-лист в дорогу</h3>
            <span class="tc-progress-pill" id="tc-check-progress">0 / 8</span>
          </div>
          <ul class="tc-checklist" id="tc-checklist"></ul>
          <form class="tc-check-add" id="tc-check-form">
            <label class="sr-only" for="tc-check-input">Новый пункт чек-листа</label>
            <input type="text" id="tc-check-input" maxlength="80" placeholder="Добавить свой пункт (например, термос)…" aria-label="Новый пункт чек-листа" autocomplete="off">
            <button type="submit" class="btn alt">Добавить</button>
          </form>
          <div class="tc-check-foot">
            <button type="button" class="tc-link-btn" id="tc-check-reset">Сбросить отметки</button>
          </div>
        </article>
        <article class="tc-panel">
          <div class="tc-panel-head">
            <h3>Ориентир по бюджету</h3>
            <span class="tc-progress-pill" id="tc-budget-stops-pill">0 остановок</span>
          </div>
          <p class="tc-budget-route-note" id="tc-budget-route-note">Добавь места в маршрут выше, чтобы автоматически посчитать примерную стоимость билетов.</p>
          <div class="tc-budget-fields">
            <label>Сколько человек
              <input type="number" id="tc-b-people" min="1" max="20" step="1" value="2">
            </label>
            <label>Билеты на 1 чел. (BYN)
              <input type="number" id="tc-b-tickets" min="0" max="2000" step="1" value="0" readonly>
            </label>
            <label>Топливо / билеты на дорогу (BYN)
              <input type="number" id="tc-b-fuel" min="0" max="5000" step="5" value="60">
            </label>
            <label>Еда и кофе на всех (BYN)
              <input type="number" id="tc-b-food" min="0" max="5000" step="5" value="80">
            </label>
            <label>Сувениры и прочее (BYN)
              <input type="number" id="tc-b-extra" min="0" max="5000" step="5" value="30">
            </label>
          </div>
          <div class="tc-budget-summary">
            <div>
              <span>Итого на поездку</span>
              <strong id="tc-b-total">0 BYN</strong>
            </div>
            <div>
              <span>На одного человека</span>
              <strong id="tc-b-per-person">0 BYN</strong>
            </div>
          </div>
          <p class="tc-budget-disclaimer">Цены билетов ориентировочные (полный взрослый). Школьникам, студентам и семьям часто действуют скидки.</p>
        </article>
      </div>
    `;
    mapSection.insertAdjacentElement("afterend", section);

    // Checklist logic
    let items = loadChecklist();
    const listEl = document.getElementById("tc-checklist");
    const progressEl = document.getElementById("tc-check-progress");

    const renderChecklist = () => {
      const doneCount = items.filter((i) => i.done).length;
      if (progressEl) progressEl.textContent = `${doneCount} / ${items.length}`;
      const delLabel = esc(tcTx("Удалить пункт"));
      listEl.innerHTML = items
        .map(
          (item) => `
          <li class="tc-check-row ${item.done ? "is-done" : ""}">
            <label>
              <input type="checkbox" data-check-id="${esc(item.id)}" ${item.done ? "checked" : ""}>
              <span>${esc(item.builtin ? tcTx(item.text) : item.text)}</span>
            </label>
            ${item.builtin ? "" : `<button type="button" class="tc-check-del" data-del-id="${esc(item.id)}" aria-label="${delLabel}">×</button>`}
          </li>
        `
        )
        .join("");
      if (tcLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(15);
    };

    listEl.addEventListener("change", (e) => {
      const id = e.target?.dataset?.checkId;
      if (!id) return;
      items = items.map((item) => (item.id === id ? { ...item, done: e.target.checked } : item));
      writeJson(KEYS.checklist, items);
      renderChecklist();
    });

    listEl.addEventListener("click", (e) => {
      const id = e.target?.dataset?.delId;
      if (!id) return;
      items = items.filter((item) => item.id !== id);
      writeJson(KEYS.checklist, items);
      renderChecklist();
    });

    document.getElementById("tc-check-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("tc-check-input");
      const text = (input.value || "").trim().slice(0, 80);
      if (!text) return;
      items.push({ id: `u_${Date.now()}`, text, done: false, builtin: false });
      writeJson(KEYS.checklist, items);
      input.value = "";
      renderChecklist();
    });

    document.getElementById("tc-check-reset").addEventListener("click", () => {
      items = items.map((item) => ({ ...item, done: false }));
      writeJson(KEYS.checklist, items);
      renderChecklist();
      showToast("Отметки чек-листа сброшены.");
    });

    renderChecklist();

    // Budget calculator logic
    const savedBudget = readJson(KEYS.budget, { people: 2, fuel: 60, food: 80, extra: 30 });
    const peopleEl = document.getElementById("tc-b-people");
    const ticketsEl = document.getElementById("tc-b-tickets");
    const fuelEl = document.getElementById("tc-b-fuel");
    const foodEl = document.getElementById("tc-b-food");
    const extraEl = document.getElementById("tc-b-extra");
    const totalEl = document.getElementById("tc-b-total");
    const perPersonEl = document.getElementById("tc-b-per-person");
    const stopsPill = document.getElementById("tc-budget-stops-pill");
    const routeNote = document.getElementById("tc-budget-route-note");

    peopleEl.value = Math.max(1, Math.min(20, Number(savedBudget.people) || 2));
    fuelEl.value = Math.max(0, Number(savedBudget.fuel) || 0);
    foodEl.value = Math.max(0, Number(savedBudget.food) || 0);
    extraEl.value = Math.max(0, Number(savedBudget.extra) || 0);

    const recalcBudget = () => {
      const stops = window.__belarusCompanion?.getRouteState?.()?.stops || [];
      const uniqueStops = [...new Set(stops)];
      const ticketsPerPerson = uniqueStops.reduce((sum, id) => sum + (PLACE_PRACTICAL[id]?.ticketByn || 0), 0);
      const paidCount = uniqueStops.filter((id) => (PLACE_PRACTICAL[id]?.ticketByn || 0) > 0).length;

      ticketsEl.value = ticketsPerPerson;
      stopsPill.textContent = `${uniqueStops.length} ${tcTx("ост.")}`;
      if (uniqueStops.length) {
        const noteRu = `В маршруте ${uniqueStops.length} мест(а), из них с платным входом — ${paidCount}. Билеты на 1 человека: ~${ticketsPerPerson} BYN.`;
        routeNote.textContent = tcTx(noteRu);
        if (tcLang() !== "ru" && !window.__belarusI18n?.translateTextSync?.(noteRu, tcLang())) {
          const langSnap = tcLang();
          tcTxAsync(noteRu).then((tr) => {
            if (tcLang() === langSnap) routeNote.textContent = tr;
          });
        }
      } else {
        routeNote.textContent = tcTx("Добавь места в маршрут выше, чтобы автоматически посчитать примерную стоимость билетов.");
      }

      const people = Math.max(1, Math.min(20, Math.round(Number(peopleEl.value) || 1)));
      const fuel = Math.max(0, Number(fuelEl.value) || 0);
      const food = Math.max(0, Number(foodEl.value) || 0);
      const extra = Math.max(0, Number(extraEl.value) || 0);
      const total = Math.round(ticketsPerPerson * people + fuel + food + extra);
      const perPerson = Math.round(total / people);

      totalEl.textContent = `${total} BYN`;
      perPersonEl.textContent = `${perPerson} BYN`;
      writeJson(KEYS.budget, { people, fuel, food, extra });
    };

    [peopleEl, fuelEl, foodEl, extraEl].forEach((el) => el.addEventListener("input", recalcBudget));

    const routeStopsEl = document.getElementById("route-stops");
    if (routeStopsEl && "MutationObserver" in window) {
      new MutationObserver(recalcBudget).observe(routeStopsEl, { childList: true, subtree: true });
    }
    setTimeout(recalcBudget, 200);
    window.__recalcTripBudget = recalcBudget;

    const refreshTripKitLocale = () => {
      warmTcLanguage(tcLang());
      renderChecklist();
      recalcBudget();
      if (tcLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(20);
    };
    window.addEventListener("belarus:language-changed", refreshTripKitLocale);
    window.addEventListener("belarus:language-applied", refreshTripKitLocale);
  }

  // --- 6. Back-to-Top Floating Button ---
  function initBackToTop() {
    if (document.getElementById("tc-back-top")) return;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "tc-back-top";
    btn.className = "tc-back-top";

    const radius = 19.5;
    const circumference = Number((2 * Math.PI * radius).toFixed(2));
    btn.innerHTML =
      `<svg class="tc-back-top-ring" viewBox="0 0 46 46" fill="none" aria-hidden="true">` +
      `<circle class="tc-back-top-track" cx="23" cy="23" r="${radius}"></circle>` +
      `<circle class="tc-back-top-arc" cx="23" cy="23" r="${radius}" stroke-dasharray="${circumference}" stroke-dashoffset="${circumference}"></circle>` +
      `</svg>` +
      `<svg class="tc-back-top-arrow" viewBox="0 0 24 24" fill="none" aria-hidden="true">` +
      `<path d="M12 18.25V5.75" stroke="currentColor" stroke-width="2.15" stroke-linecap="round"></path>` +
      `<path d="M6.75 11L12 5.75L17.25 11" stroke="currentColor" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"></path>` +
      `</svg>`;

    const arcEl = btn.querySelector(".tc-back-top-arc");

    const syncTopBtn = () => {
      const label = tcTx("Вернуться наверх страницы");
      btn.setAttribute("aria-label", label);
      btn.title = label;
    };
    syncTopBtn();
    window.addEventListener("belarus:language-changed", () => setTimeout(syncTopBtn, 60));
    window.addEventListener("belarus:language-applied", () => setTimeout(syncTopBtn, 60));
    document.body.appendChild(btn);

    const calcMetrics = (scrollY, scrollHeight, innerHeight) => {
      if (window.__belarusBackToTopUtils?.computeBackToTopMetrics) {
        return window.__belarusBackToTopUtils.computeBackToTopMetrics({
          scrollY,
          scrollHeight,
          innerHeight,
          threshold: 360,
          radius,
        });
      }
      const maxScroll = Math.max(0, scrollHeight - innerHeight);
      const progress = maxScroll > 0 ? Math.min(1, Math.max(0, scrollY / maxScroll)) : 0;
      return {
        visible: scrollY > 360,
        progress,
        circumference,
        dashOffset: Number((circumference * (1 - progress)).toFixed(2)),
      };
    };

    let rafId = 0;
    const toggle = () => {
      rafId = 0;
      const doc = document.documentElement;
      const currentScrollY =
        typeof window.__lenis?.scroll === "number"
          ? window.__lenis.scroll
          : window.scrollY || window.pageYOffset || 0;
      const metrics = calcMetrics(
        currentScrollY,
        doc?.scrollHeight || document.body?.scrollHeight || 0,
        window.innerHeight || doc?.clientHeight || 0
      );
      btn.classList.toggle("is-visible", metrics.visible);
      btn.setAttribute("aria-hidden", metrics.visible ? "false" : "true");
      btn.tabIndex = metrics.visible ? 0 : -1;
      if (arcEl) {
        arcEl.style.strokeDasharray = String(metrics.circumference);
        arcEl.style.strokeDashoffset = String(metrics.dashOffset);
      }
    };
    const scheduleToggle = () => {
      if (!rafId) rafId = window.requestAnimationFrame(toggle);
    };
    window.addEventListener("scroll", scheduleToggle, { passive: true });
    window.addEventListener("resize", scheduleToggle, { passive: true });
    if (window.__lenis && typeof window.__lenis.on === "function") {
      window.__lenis.on("scroll", scheduleToggle);
    }
    window.addEventListener("lenis:ready", () => {
      window.__lenis?.on?.("scroll", scheduleToggle);
      scheduleToggle();
    });
    toggle();

    btn.addEventListener("click", () => {
      if (window.__lenis && typeof window.__lenis.scrollTo === "function") {
        window.__lenis.scrollTo(0, { duration: 0.72 });
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }

  function initMobileNavMenu() {
    const header = document.querySelector("header");
    const nav = header?.querySelector(".nav");
    const links = nav?.querySelector(".links");
    if (!header || !nav || !links || document.getElementById("tc-mobile-menu-btn")) return;

    // Normalize right controls container so header always stays a single sleek row
    let rightWrap = nav.querySelector(".nav-right-controls");
    if (!rightWrap) {
      rightWrap = document.createElement("div");
      rightWrap.className = "nav-right-controls";
      nav.appendChild(rightWrap);
    }

    const headerActions = nav.querySelector(".tc-header-actions");
    const cta = nav.querySelector("a.btn[href='#map-route']");
    const installBtn = document.getElementById("pwa-install-btn");

    // Build sleek 3-bar hamburger button matching thaleora.de
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "tc-mobile-menu-btn";
    btn.className = "tc-mobile-menu-btn thaleora-drawer-btn";
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-controls", "thaleora-drawer");
    btn.innerHTML =
      '<svg width="20" height="16" viewBox="0 0 20 16" fill="none" aria-hidden="true"><path d="M1 2h18M1 8h18M1 14h18" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg>';

    // Build right slide-out drawer + backdrop
    const backdrop = document.createElement("div");
    backdrop.id = "thaleora-drawer-backdrop";
    backdrop.className = "thaleora-drawer-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    backdrop.hidden = true;

    const drawer = document.createElement("aside");
    drawer.id = "thaleora-drawer";
    drawer.className = "thaleora-drawer";
    drawer.setAttribute("role", "dialog");
    drawer.setAttribute("aria-modal", "true");
    drawer.setAttribute("aria-labelledby", "thaleora-drawer-title");
    drawer.hidden = true;

    const head = document.createElement("div");
    head.className = "thaleora-drawer-head";

    const brandBox = document.createElement("div");
    brandBox.className = "thaleora-drawer-brand";
    const drawerTitle = document.createElement("div");
    drawerTitle.id = "thaleora-drawer-title";
    drawerTitle.className = "thaleora-drawer-title";
    const drawerSub = document.createElement("p");
    drawerSub.className = "thaleora-drawer-sub";
    brandBox.append(drawerTitle, drawerSub);

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "thaleora-drawer-close";
    closeBtn.innerHTML =
      '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>';
    head.append(brandBox, closeBtn);

    const TOOL_TABS = [
      { key: "events-section", label: "Афиша и события", shortLabel: "Афиша" },
      { key: "passport-section", label: "Паспорт путешественника", shortLabel: "Паспорт" },
      { key: "trip-kit", label: "Чек-лист и бюджет", shortLabel: "Чек-лист" },
      { key: "verify", label: "Проверка фото и рейтинг", shortLabel: "Проверка фото" },
      { key: "quest", label: "Квест и школьный проект", shortLabel: "Квест" },
      { key: "bison", label: "3D Зубр и Алиса", shortLabel: "3D Зубр" },
    ];

    const ensureToolSheet = () => {
      let sheet = document.getElementById("tc-tool-sheet");
      let backdropEl = document.getElementById("tc-tool-sheet-backdrop");
      if (sheet && backdropEl) {
        return { sheet, backdropEl };
      }

      backdropEl = document.createElement("div");
      backdropEl.id = "tc-tool-sheet-backdrop";
      backdropEl.className = "tc-tool-sheet-backdrop";
      backdropEl.hidden = true;

      sheet = document.createElement("section");
      sheet.id = "tc-tool-sheet";
      sheet.className = "tc-tool-sheet";
      sheet.hidden = true;
      sheet.setAttribute("role", "dialog");
      sheet.setAttribute("aria-modal", "true");
      sheet.setAttribute("aria-labelledby", "tc-tool-sheet-title");

      const headerBar = document.createElement("div");
      headerBar.className = "tc-tool-head";
      const titleWrap = document.createElement("div");
      titleWrap.className = "tc-tool-title-wrap";
      const titleKicker = document.createElement("div");
      titleKicker.className = "tc-tool-kicker";
      titleKicker.textContent = tcTx("Инструменты путеводителя");
      const titleEl = document.createElement("h2");
      titleEl.id = "tc-tool-sheet-title";
      titleEl.textContent = tcTx("Дополнительные разделы");
      titleWrap.append(titleKicker, titleEl);

      const closeSheetBtn = document.createElement("button");
      closeSheetBtn.type = "button";
      closeSheetBtn.className = "tc-tool-close";
      closeSheetBtn.setAttribute("aria-label", tcTx("Закрыть панель"));
      closeSheetBtn.innerHTML =
        '<svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" stroke="currentColor" stroke-width="1.65" stroke-linecap="round"/></svg>';
      headerBar.append(titleWrap, closeSheetBtn);

      const tabBar = document.createElement("div");
      tabBar.className = "tc-tool-tabs";
      tabBar.setAttribute("role", "tablist");
      TOOL_TABS.forEach((tab) => {
        const tbtn = document.createElement("button");
        tbtn.type = "button";
        tbtn.className = "tc-tool-tab";
        tbtn.setAttribute("role", "tab");
        tbtn.dataset.toolTab = tab.key;
        tbtn.setAttribute("aria-selected", "false");
        tbtn.textContent = tcTx(tab.shortLabel);
        tabBar.appendChild(tbtn);
      });

      const bodyWrap = document.createElement("div");
      bodyWrap.className = "tc-tool-body";
      TOOL_TABS.forEach((tab) => {
        const pane = document.createElement("div");
        pane.className = "tc-tool-pane";
        pane.dataset.toolPane = tab.key;
        pane.hidden = true;
        bodyWrap.appendChild(pane);
      });

      sheet.append(headerBar, tabBar, bodyWrap);
      document.body.append(backdropEl, sheet);

      const syncToolNodes = () => {
        const moveInto = (paneKey, selectors) => {
          const pane = bodyWrap.querySelector(`[data-tool-pane="${paneKey}"]`);
          if (!pane) return;
          selectors.forEach((sel) => {
            const node = document.querySelector(sel);
            if (node && node.parentElement !== pane) {
              pane.appendChild(node);
            }
          });
        };
        moveInto("verify", [".photo-verification-panel", ".community-grid"]);
        moveInto("trip-kit", ["#trip-kit"]);
        moveInto("events-section", ["#events-section"]);
        moveInto("passport-section", ["#passport-section"]);
        moveInto("quest", ["#quest"]);
        moveInto("bison", [".bison-feature"]);
      };
      sheet.__syncToolNodes = syncToolNodes;

      const setActiveToolTab = (tabKey) => {
        const validKey = TOOL_TABS.some((t) => t.key === tabKey) ? tabKey : "events-section";
        syncToolNodes();
        const meta = TOOL_TABS.find((t) => t.key === validKey);
        if (meta) titleEl.textContent = tcTx(meta.label);
        tabBar.querySelectorAll(".tc-tool-tab").forEach((tbtn) => {
          const active = tbtn.dataset.toolTab === validKey;
          tbtn.classList.toggle("is-active", active);
          tbtn.setAttribute("aria-selected", active ? "true" : "false");
        });
        bodyWrap.querySelectorAll(".tc-tool-pane").forEach((pane) => {
          pane.hidden = pane.dataset.toolPane !== validKey;
        });
        if (validKey === "bison") {
          window.loadModelViewer?.();
          const bm = document.getElementById("bison-model-viewer");
          if (bm) {
            bm.setAttribute("loading", "eager");
            try {
              bm.loading = "eager";
            } catch {}
            try {
              bm.dismissPoster?.();
            } catch {}
          }
        }
        if (validKey === "trip-kit") {
          window.__recalcTripBudget?.();
        }
        if (tcLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(20);
      };

      const closeSheet = () => {
        backdropEl.classList.remove("is-open");
        sheet.classList.remove("is-open");
        document.documentElement.classList.remove("tc-tool-sheet-open");
        setTimeout(() => {
          if (!sheet.classList.contains("is-open")) {
            backdropEl.hidden = true;
            sheet.hidden = true;
          }
        }, 260);
      };

      const openSheet = (tabKey = "events-section") => {
        syncToolNodes();
        setActiveToolTab(tabKey);
        backdropEl.hidden = false;
        sheet.hidden = false;
        document.documentElement.classList.add("tc-tool-sheet-open");
        requestAnimationFrame(() => {
          backdropEl.classList.add("is-open");
          sheet.classList.add("is-open");
          bodyWrap.scrollTop = 0;
          closeSheetBtn.focus({ preventScroll: true });
          window.dispatchEvent(new CustomEvent("belarus:tool-sheet-opened", { detail: { tabKey } }));
        });
      };

      tabBar.addEventListener("click", (ev) => {
        const tbtn = ev.target.closest("[data-tool-tab]");
        if (!tbtn) return;
        setActiveToolTab(tbtn.dataset.toolTab);
        bodyWrap.scrollTop = 0;
      });
      closeSheetBtn.addEventListener("click", closeSheet);
      backdropEl.addEventListener("click", closeSheet);
      document.addEventListener("keydown", (ev) => {
        if (ev.key === "Escape" && !sheet.hidden && document.getElementById("place-details-modal")?.hidden !== false) {
          ev.stopImmediatePropagation();
          ev.stopPropagation();
          closeSheet();
        }
      });

      window.__belarusOpenToolSheet = openSheet;
      window.__belarusCloseToolSheet = closeSheet;
      sheet.__syncLocale = () => {
        titleKicker.textContent = tcTx("Инструменты путеводителя");
        closeSheetBtn.setAttribute("aria-label", tcTx("Закрыть панель"));
        tabBar.querySelectorAll(".tc-tool-tab").forEach((tbtn) => {
          const m = TOOL_TABS.find((t) => t.key === tbtn.dataset.toolTab);
          if (m) tbtn.textContent = tcTx(m.shortLabel);
        });
        const curTab = tabBar.querySelector(".tc-tool-tab.is-active")?.dataset.toolTab;
        const curMeta = TOOL_TABS.find((t) => t.key === curTab);
        if (curMeta) titleEl.textContent = tcTx(curMeta.label);
      };

      syncToolNodes();
      setTimeout(syncToolNodes, 250);
      setTimeout(syncToolNodes, 900);
      return { sheet, backdropEl };
    };

    const { sheet: toolSheet } = ensureToolSheet();

    const drawerNav = document.createElement("nav");
    drawerNav.className = "thaleora-drawer-nav";
    drawerNav.setAttribute("aria-label", "Разделы путеводителя");

    // Primary feed links kept in clean editorial order
    const primaryLinks = [
      { href: "#map-route", label: "Карта и маршрут" },
      { href: "#places", label: "Замки и храмы" },
      { href: "#route", label: "Готовые маршруты" },
      { href: "#collection", label: "Коллекция спутников" },
      { href: "#about-project", label: "О проекте и Telegram" },
    ];
    primaryLinks.forEach((item) => {
      const a = document.createElement("a");
      a.href = item.href;
      a.dataset.drawerRuLabel = item.label;
      a.textContent = tcTx(item.label);
      a.className = "thaleora-drawer-link";
      drawerNav.appendChild(a);
    });
    links.remove();

    const drawerDivider = document.createElement("div");
    drawerDivider.className = "thaleora-drawer-divider";
    drawerDivider.dataset.drawerRuLabel = "Инструменты и задания";
    drawerDivider.textContent = tcTx("Инструменты и задания");
    drawerNav.appendChild(drawerDivider);

    TOOL_TABS.forEach((tool) => {
      const tbtn = document.createElement("button");
      tbtn.type = "button";
      tbtn.className = "thaleora-drawer-link thaleora-drawer-tool-btn";
      tbtn.dataset.drawerRuLabel = tool.label;
      tbtn.dataset.drawerTool = tool.key;
      tbtn.textContent = tcTx(tool.label);
      drawerNav.appendChild(tbtn);
    });

    if (!document.body.dataset.tcToolDelegated) {
      document.body.dataset.tcToolDelegated = "1";
      document.addEventListener("click", (ev) => {
        const toolTrigger = ev.target.closest?.("[data-open-tool]");
        if (toolTrigger) {
          ev.preventDefault();
          const key = toolTrigger.getAttribute("data-open-tool") || "events-section";
          window.__belarusOpenToolSheet?.(key);
          return;
        }
        const hashTrigger = ev.target.closest?.('a[href="#quest"], a[href="#events-section"], a[href="#passport-section"], a[href="#trip-kit"], a[href="#verify"]');
        if (hashTrigger) {
          ev.preventDefault();
          const rawHref = (hashTrigger.getAttribute("href") || "").slice(1);
          window.__belarusOpenToolSheet?.(rawHref || "quest");
          return;
        }
        const socialBtn = ev.target.closest?.("[data-social-example]");
        if (socialBtn) {
          const msg = socialBtn.getAttribute("data-social-example") || "";
          const noteEl = document.getElementById("atlas-footer-social-note");
          if (noteEl && msg) {
            noteEl.textContent = tcTx(msg);
          }
          socialBtn.closest(".atlas-footer-socials")?.querySelectorAll(".atlas-social-circle").forEach((b) => {
            b.classList.toggle("is-selected", b === socialBtn);
          });
        }
      });
    }

    const footer = document.createElement("div");
    footer.className = "thaleora-drawer-footer";

    // Synced language buttons inside drawer footer (especially helpful on mobile & narrow Mac Safari)
    const langRow = document.createElement("div");
    langRow.className = "thaleora-drawer-langs notranslate";
    langRow.setAttribute("data-no-translate", "true");
    langRow.setAttribute("translate", "no");

    const buildDrawerLangs = () => {
      langRow.replaceChildren();
      const origSwitcher = document.getElementById("lang-switcher");
      const origChips = origSwitcher
        ? Array.from(origSwitcher.querySelectorAll(".lang-chip-btn"))
        : [];
      origChips.forEach((chip) => {
        const proxy = document.createElement("button");
        proxy.type = "button";
        proxy.className = "thaleora-drawer-lang-btn notranslate";
        proxy.setAttribute("translate", "no");
        proxy.dataset.langCode = chip.dataset.langChip || "";
        proxy.textContent = chip.textContent;
        proxy.title = chip.title || "";
        if (chip.classList.contains("is-active") || chip.getAttribute("aria-pressed") === "true") {
          proxy.classList.add("is-active");
        }
        proxy.addEventListener("click", () => {
          chip.click();
          setTimeout(syncDrawerLangState, 60);
        });
        langRow.appendChild(proxy);
      });
      const origMore = document.getElementById("lang-more-btn");
      if (origMore) {
        const moreProxy = document.createElement("button");
        moreProxy.type = "button";
        moreProxy.className = "thaleora-drawer-lang-btn is-more notranslate";
        moreProxy.setAttribute("translate", "no");
        moreProxy.textContent = origMore.textContent || "🌐 Другой ▾";
        moreProxy.title = origMore.title || "";
        moreProxy.classList.toggle("is-active", origMore.classList.contains("is-active"));
        moreProxy.setAttribute("aria-pressed", origMore.classList.contains("is-active") ? "true" : "false");
        moreProxy.addEventListener("click", () => {
          setOpen(false);
          origMore.click();
        });
        langRow.appendChild(moreProxy);
      }
    };

    const syncDrawerLangState = () => {
      const origSwitcher = document.getElementById("lang-switcher");
      const curLang = (
        window.__belarusI18n?.getLanguage?.() ||
        document.documentElement.getAttribute("lang") ||
        "ru"
      ).trim();
      if (!origSwitcher) return;
      if (!langRow.children.length) buildDrawerLangs();
      langRow.querySelectorAll("[data-lang-code]").forEach((proxy) => {
        const code = proxy.dataset.langCode;
        const orig = origSwitcher.querySelector(`[data-lang-chip="${code}"]`);
        const active =
          code === curLang ||
          orig?.classList.contains("is-active") ||
          orig?.getAttribute("aria-pressed") === "true";
        proxy.classList.toggle("is-active", Boolean(active));
        proxy.setAttribute("aria-pressed", active ? "true" : "false");
      });
      const origMore = document.getElementById("lang-more-btn");
      const moreProxy = langRow.querySelector(".thaleora-drawer-lang-btn.is-more");
      if (origMore && moreProxy) {
        const isMoreActive = origMore.classList.contains("is-active");
        moreProxy.textContent = origMore.textContent || "🌐 Другой ▾";
        moreProxy.title = origMore.title || "";
        moreProxy.classList.toggle("is-active", isMoreActive);
        moreProxy.setAttribute("aria-pressed", isMoreActive ? "true" : "false");
      }
    };

    const actionRow = document.createElement("div");
    actionRow.className = "thaleora-drawer-actions";
    if (cta) {
      cta.classList.add("thaleora-drawer-cta");
      actionRow.appendChild(cta);
    }
    if (installBtn) {
      installBtn.classList.add("thaleora-drawer-install");
      actionRow.appendChild(installBtn);
    }

    footer.append(langRow, actionRow);
    drawer.append(head, drawerNav, footer);
    document.body.append(backdrop, drawer);

    // Keep header compact: put winter toggle + hamburger neatly inside rightWrap
    const winterBtn = document.getElementById("winter-vibe-toggle");
    if (headerActions) {
      if (winterBtn) headerActions.appendChild(winterBtn);
      headerActions.appendChild(btn);
      rightWrap.appendChild(headerActions);
    } else {
      if (winterBtn) rightWrap.appendChild(winterBtn);
      rightWrap.appendChild(btn);
    }

    // Ensure winter button stays inside the same controls group right before hamburger even if winter-vibe.js mounts later
    const ensureWinterInHeader = () => {
      const wb = document.getElementById("winter-vibe-toggle");
      const btnParent = btn.parentElement;
      if (wb && btnParent && wb.parentElement !== btnParent) {
        btnParent.insertBefore(wb, btn);
      } else if (wb && btnParent && wb.nextElementSibling !== btn) {
        btnParent.insertBefore(wb, btn);
      }
      if (!rightWrap.contains(btn)) {
        rightWrap.appendChild(btn);
      }
    };
    setTimeout(ensureWinterInHeader, 120);
    setTimeout(() => {
      ensureWinterInHeader();
      buildDrawerLangs();
      syncDrawerLangState();
    }, 550);

    const syncLabel = () => {
      const isOpen = drawer.classList.contains("is-open");
      const label = tcTx(isOpen ? "Закрыть меню" : "Открыть меню");
      btn.setAttribute("aria-label", label);
      btn.title = label;
      closeBtn.setAttribute("aria-label", tcTx("Закрыть меню"));
      closeBtn.title = tcTx("Закрыть меню");
      drawerTitle.textContent = tcTx("Путеводитель по Беларуси");
      drawerSub.textContent = tcTx("Интерактивный атлас архитектуры");
      drawerNav.querySelectorAll("[data-drawer-ru-label]").forEach((el) => {
        el.textContent = tcTx(el.dataset.drawerRuLabel);
      });
      toolSheet.__syncLocale?.();
      syncDrawerLangState();
    };
    syncLabel();

    let closeTimer = 0;
    const setOpen = (open, restoreFocus = false) => {
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = 0;
      }
      if (open) {
        buildDrawerLangs();
        syncLabel();
        backdrop.hidden = false;
        drawer.hidden = false;
        document.documentElement.classList.add("thaleora-drawer-open");
        header.classList.add("is-menu-open");
        btn.setAttribute("aria-expanded", "true");
        void drawer.offsetHeight;
        backdrop.classList.add("is-open");
        drawer.classList.add("is-open");
        closeBtn.focus({ preventScroll: true });
      } else {
        backdrop.classList.remove("is-open");
        drawer.classList.remove("is-open");
        header.classList.remove("is-menu-open");
        btn.setAttribute("aria-expanded", "false");
        document.documentElement.classList.remove("thaleora-drawer-open");
        closeTimer = setTimeout(() => {
          if (!drawer.classList.contains("is-open")) {
            backdrop.hidden = true;
            drawer.hidden = true;
          }
        }, 320);
        if (restoreFocus) btn.focus({ preventScroll: true });
      }
    };

    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      setOpen(!drawer.classList.contains("is-open"));
    });
    closeBtn.addEventListener("click", () => setOpen(false, true));
    backdrop.addEventListener("click", () => setOpen(false, true));
    drawerNav.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => setOpen(false));
    });
    drawerNav.querySelectorAll("[data-drawer-tool]").forEach((tbtn) => {
      tbtn.addEventListener("click", () => {
        const key = tbtn.dataset.drawerTool;
        setOpen(false);
        setTimeout(() => {
          window.__belarusOpenToolSheet?.(key);
        }, 120);
      });
    });
    if (cta) {
      cta.addEventListener("click", () => setOpen(false));
    }
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const iosModal = document.getElementById("tc-ios-modal");
        if (iosModal && !iosModal.hidden) {
          iosModal.hidden = true;
          return;
        }
        const topModals = [
          "lang-picker-backdrop",
          "tc-tool-sheet",
          "place-details-modal",
          "guide-postcard-picker",
          "visit-result-modal",
          "bison-companion-modal",
        ];
        for (const id of topModals) {
          const el = document.getElementById(id);
          if (el && !el.hidden) {
            return;
          }
        }
        if (drawer.classList.contains("is-open")) {
          setOpen(false, true);
        }
      }
    });
    window.addEventListener("belarus:language-changed", syncLabel);
    window.addEventListener("belarus:language-applied", syncLabel);
  }

  function initHeroCityLinks() {
    const mapHost = document.querySelector(".map.atlas-board.clean-map");
    const svg = mapHost?.querySelector(".simple-border-svg");
    if (!mapHost || !svg) return;

    const cityMap = {
      Брест: { region: "Брестская область", leadId: "kamenets" },
      Гродно: { region: "Гродненская область", leadId: "mir" },
      Минск: { region: "Минская область", leadId: "nesvizh" },
      Витебск: { region: "Витебская область", leadId: "polotsk" },
      Могилёв: { region: "Могилёвская область", leadId: "zhilichi" },
      Гомель: { region: "Гомельская область", leadId: "gomel" },
    };

    const escHtml = (s) =>
      String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");

    const shortText = (raw, maxLen = 110) => {
      const s = String(raw ?? "").replace(/\s+/g, " ").trim();
      return s.length > maxLen ? `${s.slice(0, maxLen - 1).trimEnd()}…` : s;
    };

    const countNoun = (n) => {
      const mod10 = n % 10;
      const mod100 = n % 100;
      if (mod10 === 1 && mod100 !== 11) return `${n} памятник`;
      if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${n} памятника`;
      return `${n} памятников`;
    };

    let popover = mapHost.querySelector(".hero-map-popover");
    if (!popover) {
      popover = document.createElement("div");
      popover.className = "hero-map-popover";
      popover.hidden = true;
      popover.setAttribute("role", "dialog");
      popover.setAttribute("aria-live", "polite");
      mapHost.appendChild(popover);
    }

    let pinnedCity = null;
    let activePinEl = null;
    let heroHoverTimer = 0;

    const clearHeroTimer = () => {
      if (heroHoverTimer) {
        clearTimeout(heroHoverTimer);
        heroHoverTimer = 0;
      }
    };

    const getCityInfo = (cityName) => {
      const meta = cityMap[cityName];
      if (!meta) return null;
      const atlas = window.__belarusAtlasData;
      const allPlaces = atlas?.getPlaces?.() || [];
      const regionPlaces = allPlaces.filter((p) => p.region === meta.region);
      const featured =
        regionPlaces.find((p) => p.id === meta.leadId) ||
        regionPlaces[0] ||
        null;
      const photoUrl = featured ? String(atlas?.getPhotoUrl?.(featured.id, 800) || "") : "";
      const safePhoto = /^(?:https?:\/\/|\.\/|\/(?!\/)|photos\/)/i.test(photoUrl) ? photoUrl : "";
      return {
        cityName,
        region: meta.region,
        count: regionPlaces.length,
        featured,
        safePhoto,
      };
    };

    const positionPopover = (pinEl) => {
      const hostRect = mapHost.getBoundingClientRect();
      const dot = pinEl.querySelector("circle:not(.city-pin-hit):not(.city-halo)") || pinEl;
      const dotRect = dot.getBoundingClientRect();
      const popW = popover.offsetWidth || 216;
      const popH = popover.offsetHeight || 208;
      const cx = dotRect.left - hostRect.left + dotRect.width / 2;
      const cy = dotRect.top - hostRect.top + dotRect.height / 2;

      const pad = 8;
      const maxLeft = Math.max(pad, hostRect.width - popW - pad);
      const headerEl = document.querySelector("header");
      const headerBottom = headerEl ? headerEl.getBoundingClientRect().bottom : 60;
      const dockEl = document.getElementById("guide-toggle");
      const dockRect = dockEl && dockEl.offsetParent !== null ? dockEl.getBoundingClientRect() : null;
      const dockTop = dockRect && dockRect.top > 200 ? dockRect.top - 10 : window.innerHeight - 86;

      const hostMaxTop = Math.max(pad, hostRect.height - popH - pad);
      const vpMinTop = Math.max(pad, headerBottom + 8 - hostRect.top);
      const vpMaxTop = Math.min(hostMaxTop, dockTop - hostRect.top - popH);
      const hasVpWindow = vpMaxTop >= vpMinTop;
      const minTop = hasVpWindow ? Math.min(hostMaxTop, vpMinTop) : pad;
      const maxTop = hasVpWindow ? Math.max(minTop, vpMaxTop) : hostMaxTop;

      let left = Math.max(pad, Math.min(maxLeft, cx - popW / 2));
      let top = cy - popH - 14;

      if (top < minTop) {
        const belowTop = cy + 16;
        if (belowTop <= maxTop) {
          top = belowTop;
        } else {
          const rightLeft = cx + 18;
          const leftSide = cx - popW - 18;
          if (rightLeft <= maxLeft) {
            left = rightLeft;
            top = Math.max(minTop, Math.min(maxTop, cy - popH * 0.45));
          } else if (leftSide >= pad) {
            left = leftSide;
            top = Math.max(minTop, Math.min(maxTop, cy - popH * 0.45));
          } else {
            top = Math.max(minTop, Math.min(maxTop, belowTop));
          }
        }
      }
      top = Math.max(minTop, Math.min(maxTop, top));

      popover.style.left = `${Math.round(left)}px`;
      popover.style.top = `${Math.round(top)}px`;
    };

    const hidePopover = (clearPin = true) => {
      clearHeroTimer();
      if (clearPin) pinnedCity = null;
      if (activePinEl && clearPin) {
        activePinEl.classList.remove("is-active");
        activePinEl = null;
      }
      popover.classList.remove("is-pinned");
      popover.hidden = true;
    };

    const renderPopover = (cityName, pinEl, pinned) => {
      clearHeroTimer();
      const info = getCityInfo(cityName);
      if (!info) return;
      if (activePinEl && activePinEl !== pinEl) activePinEl.classList.remove("is-active");
      activePinEl = pinEl;
      pinEl.classList.toggle("is-active", true);
      pinnedCity = pinned ? cityName : null;

      popover.classList.toggle("is-pinned", pinned);
      const countText = info.count ? tcTx(countNoun(info.count)) : "";
      const featName = info.featured ? tcTx(info.featured.name) : "";
      const featFact = info.featured ? shortText(tcTx(info.featured.fact), 64) : "";

      popover.innerHTML = `
        <button class="hero-map-popover-close" type="button" aria-label="${escHtml(tcTx("Закрыть"))}">×</button>
        ${info.safePhoto ? `<img class="map-popover-img" src="${escHtml(info.safePhoto)}" alt="${escHtml(featName || info.cityName)}" referrerpolicy="no-referrer" loading="eager">` : ""}
        <strong>${escHtml(tcTx(info.cityName))}</strong>
        <p class="map-popover-meta">${escHtml(tcTx(info.region))}${countText ? ` · ${escHtml(countText)}` : ""}</p>
        ${featName ? `<p class="map-popover-lead">${escHtml(featName)}</p>` : ""}
        ${featFact ? `<p class="map-popover-fact">${escHtml(featFact)}</p>` : ""}
        <div class="hero-map-popover-actions">
          ${info.featured ? `<button class="map-popup-action" type="button" data-hero-open-place="${escHtml(info.featured.id)}">${escHtml(tcTx("Подробнее"))}</button>` : ""}
          <button class="hero-map-popover-all" type="button" data-hero-region="${escHtml(info.region)}">${escHtml(tcTx("Все места →"))}</button>
        </div>
      `;
      popover.querySelector("img")?.addEventListener("error", (ev) => {
        if (ev.currentTarget) ev.currentTarget.style.display = "none";
      }, { once: true });
      popover.querySelector(".hero-map-popover-close")?.addEventListener("click", (ev) => {
        ev.stopPropagation();
        hidePopover(true);
      });
      popover.querySelector("[data-hero-open-place]")?.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const pid = ev.currentTarget.getAttribute("data-hero-open-place");
        hidePopover(true);
        if (pid && typeof window.__belarusAtlasData?.openPlace === "function") {
          window.__belarusAtlasData.openPlace(pid);
        } else if (pid && typeof window.showPlaceDetails === "function") {
          window.showPlaceDetails(pid);
        }
      });
      popover.querySelector("[data-hero-region]")?.addEventListener("click", (ev) => {
        ev.stopPropagation();
        const reg = ev.currentTarget.getAttribute("data-hero-region");
        hidePopover(true);
        const filterBtn = document.querySelector(`.filter[data-region="${reg}"]`);
        if (filterBtn) filterBtn.click();
        document.getElementById("places")?.scrollIntoView({ behavior: "smooth", block: "start" });
      });

      popover.hidden = false;
      positionPopover(pinEl);
    };

    popover.addEventListener("pointerenter", () => {
      clearHeroTimer();
    });
    popover.addEventListener("pointerleave", (ev) => {
      if (ev.pointerType !== "mouse" || pinnedCity) return;
      heroHoverTimer = setTimeout(() => hidePopover(true), 200);
    });

    document.querySelectorAll(".simple-border-svg .city-pin").forEach((pin) => {
      const label = (pin.dataset.city || pin.getAttribute("aria-label") || "").trim();
      const meta = cityMap[label];
      if (!meta) return;
      const dot = pin.querySelector("circle:not(.city-pin-hit):not(.city-halo)");
      if (dot && !pin.querySelector("circle.city-pin-hit")) {
        const hit = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        hit.setAttribute("class", "city-pin-hit");
        hit.setAttribute("cx", dot.getAttribute("cx") || "0");
        hit.setAttribute("cy", dot.getAttribute("cy") || "0");
        hit.setAttribute("r", "24");
        pin.insertBefore(hit, pin.firstChild);
      }
      pin.dataset.city = label;
      pin.setAttribute("data-city-jump", meta.region);
      pin.setAttribute("tabindex", "0");
      pin.setAttribute("role", "button");
      pin.setAttribute("aria-label", `${tcTx(label)} — ${tcTx("подробнее о регионе")}`);

      pin.addEventListener("pointerenter", (ev) => {
        if (ev.pointerType !== "mouse" || pinnedCity) return;
        renderPopover(label, pin, false);
      });
      pin.addEventListener("pointerleave", (ev) => {
        if (ev.pointerType !== "mouse" || pinnedCity) return;
        const rt = ev.relatedTarget;
        if (rt && popover.contains(rt)) return;
        clearHeroTimer();
        heroHoverTimer = setTimeout(() => {
          if (!pinnedCity) hidePopover(true);
        }, 200);
      });
      pin.addEventListener("focus", () => {
        if (!pinnedCity) renderPopover(label, pin, false);
      });
      pin.addEventListener("blur", (ev) => {
        if (!pinnedCity && (!ev.relatedTarget || !popover.contains(ev.relatedTarget))) {
          heroHoverTimer = setTimeout(() => {
            if (!pinnedCity) hidePopover(true);
          }, 160);
        }
      });
      pin.addEventListener("click", (ev) => {
        ev.stopPropagation();
        if (pinnedCity === label && !popover.hidden) {
          hidePopover(true);
        } else {
          renderPopover(label, pin, true);
        }
      });
      pin.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          renderPopover(label, pin, true);
        }
      });
    });

    document.addEventListener("click", (ev) => {
      if (!popover.hidden && !popover.contains(ev.target) && !ev.target.closest?.(".simple-border-svg .city-pin")) {
        hidePopover(true);
      }
    });
    document.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && !popover.hidden) {
        hidePopover(true);
      }
    });
    window.addEventListener("resize", () => {
      if (!popover.hidden && activePinEl) positionPopover(activePinEl);
    }, { passive: true });
  }

  function initScrollProgress() {
    const header = document.querySelector("header");
    if (!header || header.querySelector(".atlas-read-progress")) return;
    const bar = document.createElement("span");
    bar.className = "atlas-read-progress";
    bar.setAttribute("aria-hidden", "true");
    header.appendChild(bar);

    let raf = 0;
    const update = () => {
      raf = 0;
      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / max));
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
  }

  function boot() {
    warmTcLanguage(tcLang());
    initPWA();
    initMobileNavMenu();
    initHeroCityLinks();
    initShareControls();
    initTripKit();
    document.getElementById("tc-tool-sheet")?.__syncToolNodes?.();
    initBackToTop();
    initScrollProgress();

    window.addEventListener("belarus:place-opened", (e) => {
      const placeId = e?.detail?.placeId;
      if (placeId) renderPlaceExtras(placeId);
    });

    const syncOpenExtras = () => {
      warmTcLanguage(tcLang());
      const wrap = document.getElementById("tc-place-extras");
      const placeId = wrap?.dataset?.placeId;
      const modal = document.getElementById("place-details-modal");
      if (placeId && modal && !modal.hidden) {
        renderPlaceExtras(placeId);
      }
    };
    window.addEventListener("belarus:language-changed", syncOpenExtras);
    window.addEventListener("belarus:language-applied", syncOpenExtras);

    // Wait briefly so initializePage() finishes applying default preset before reading ?route= / ?place=
    setTimeout(handleIncomingShareParams, 160);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
