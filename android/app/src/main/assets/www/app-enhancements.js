(() => {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  function escapeXml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&apos;");
  }

  function buildRouteGpxXml(waypoints = [], routeTitle = "Маршрут по архитектуре Беларуси") {
    const valid = (Array.isArray(waypoints) ? waypoints : []).filter(
      (w) => w && Number.isFinite(Number(w.lat)) && Number.isFinite(Number(w.lon))
    );
    if (!valid.length) return "";

    const wptLines = valid.map(
      (w, idx) =>
        `  <wpt lat="${Number(w.lat).toFixed(6)}" lon="${Number(w.lon).toFixed(6)}">\n` +
        `    <name>${escapeXml(`${idx + 1}. ${w.name || "Остановка"}`)}</name>\n` +
        (w.town ? `    <desc>${escapeXml(w.town)}</desc>\n` : "") +
        `  </wpt>`
    );

    const rtePts = valid.map(
      (w, idx) =>
        `    <rtept lat="${Number(w.lat).toFixed(6)}" lon="${Number(w.lon).toFixed(6)}">\n` +
        `      <name>${escapeXml(`${idx + 1}. ${w.name || "Остановка"}`)}</name>\n` +
        `    </rtept>`
    );

    return (
      `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<gpx version="1.1" creator="Belarus Architecture Guide" xmlns="http://www.topografix.com/GPX/1/1">\n` +
      `  <metadata>\n` +
      `    <name>${escapeXml(routeTitle)}</name>\n` +
      `    <time>${new Date().toISOString()}</time>\n` +
      `  </metadata>\n` +
      `${wptLines.join("\n")}\n` +
      `  <rte>\n` +
      `    <name>${escapeXml(routeTitle)}</name>\n` +
      `${rtePts.join("\n")}\n` +
      `  </rte>\n` +
      `</gpx>\n`
    );
  }

  window.__buildRouteGpxXml = buildRouteGpxXml;

  function initGpxExport() {
    const routeControls = document.querySelector("#map-route .route-controls");
    const anchorEl = document.getElementById("start-route-part2") || document.getElementById("start-route");
    if (!routeControls || !anchorEl || document.getElementById("route-download-gpx")) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "route-download-gpx";
    btn.className = "route-gpx-btn";
    btn.textContent = "⬇ Скачать .gpx (Organic Maps / OsmAnd)";
    anchorEl.after(btn);

    btn.addEventListener("click", () => {
      const helpers = window.__belarusGuideHelpers;
      const companion = window.__belarusCompanion;
      const state = companion?.getRouteState?.() || { origin: "minsk", stops: [] };
      const coordsMap = helpers?.getCoordinates?.() || {};
      const byIdPlace = (id) => helpers?.getPlaceById?.(id) || null;

      const points = [];
      if (state.origin && state.origin !== "me" && coordsMap[state.origin]) {
        const c = coordsMap[state.origin];
        const p = byIdPlace(state.origin);
        points.push({ id: state.origin, name: p?.name || state.origin, town: p?.town || "", lon: c[0], lat: c[1] });
      }
      for (const stopId of state.stops || []) {
        if (!coordsMap[stopId] || (state.origin !== "me" && stopId === state.origin)) continue;
        const c = coordsMap[stopId];
        const p = byIdPlace(stopId);
        points.push({ id: stopId, name: p?.name || stopId, town: p?.town || "", lon: c[0], lat: c[1] });
      }

      const routeOutput = document.getElementById("route-output");
      if (!points.length) {
        if (routeOutput) routeOutput.textContent = "Добавь хотя бы одну остановку, чтобы скачать .gpx маршрут.";
        return;
      }

      const xml = buildRouteGpxXml(points);
      const blob = new Blob([xml], { type: "application/gpx+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "belarus-architecture-route.gpx";
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      if (routeOutput) {
        routeOutput.textContent = `Файл .gpx сохранён (${points.length} точек) — его можно открыть в Organic Maps или OsmAnd без интернета.`;
      }
    });
  }

  const QUEST_QUESTIONS = [
    {
      placeId: "kamenets",
      title: "Башня на горизонте",
      question: "Какой памятник — отдельно стоящая средневековая каменная башня?",
      options: [
        { id: "kamenets", label: "Каменецкая башня" },
        { id: "nesvizh", label: "Несвижский дворец" },
        { id: "gomel", label: "Гомельский дворец" },
      ],
      hint: "Ищи оборонную башню-донжон XIII века высотой около 30 метров в Брестской области.",
      success: "Верно! Каменецкая башня XIII века построена на берегу Лесной и устояла до наших дней.",
    },
    {
      placeId: "mir",
      title: "Сочетание эпох и ЮНЕСКО",
      question: "В каком замке гармонично соединились суровая готика, ренессанс и барокко?",
      options: [
        { id: "mir", label: "Мирский замок" },
        { id: "lida", label: "Лидский замок" },
        { id: "novogrudok", label: "Новогрудский замок" },
      ],
      hint: "Пятибашенный комплекс из красного кирпича с белыми декоративными нишами в Гродненской области.",
      success: "Точно! Мирский замок включён в список Всемирного наследия ЮНЕСКО.",
    },
    {
      placeId: "kolozha",
      title: "Поющие стены XII века",
      question: "Какой храм Гродно знаменит цветными валунами и глиняными сосудами-голосниками в кладке?",
      options: [
        { id: "kolozha", label: "Коложская (Борисоглебская) церковь" },
        { id: "euphrosyne", label: "Спасо-Евфросиниевский монастырь" },
        { id: "polotsk", label: "Софийский собор" },
      ],
      hint: "Древний храм стоит прямо на высоком берегу Немана и украшен майоликовыми крестами.",
      success: "Браво! В стены Коложской церкви встроены голосники — они усиливают звук и облегчают своды.",
    },
    {
      placeId: "gervyaty",
      title: "Высочайший шпиль",
      question: "Какой неоготический костёл взмывает в небо на высоту 61 метр и окружён садом со скульптурами апостолов?",
      options: [
        { id: "gervyaty", label: "Троицкий костёл в Гервятах" },
        { id: "grodno", label: "Фарный костёл в Гродно" },
        { id: "minsk", label: "Ратуша в Минске" },
      ],
      hint: "Этот храм из оранжевого кирпича часто называют «белорусским Нотр-Дамом».",
      success: "Верно! Костёл Святой Троицы в Гервятах — один из самых высоких в Беларуси.",
    },
    {
      placeId: "kossovo",
      title: "Дворец двенадцати башен",
      question: "Какой сказочный неоготический дворец имеет 12 башен, символизирующих месяцы года?",
      options: [
        { id: "kossovo", label: "Дворец Пусловских (Коссово)" },
        { id: "ruzhany", label: "Дворец Сапег (Ружаны)" },
        { id: "zhilichi", label: "Дворец в Жиличах" },
      ],
      hint: "Белоснежный неоготический силуэт XIX века недалеко от усадьбы Тадеуша Костюшко.",
      success: "Отлично! Четыре главные башни дворца Пусловских символизируют хлебные летние и осенние месяцы.",
    },
    {
      placeId: "nesvizh",
      title: "Резиденция Радзивиллов",
      question: "Какой дворцовый ансамбль XVI века окружён бастионными рвами и каскадом озёр?",
      options: [
        { id: "nesvizh", label: "Несвижский дворцово-парковый комплекс" },
        { id: "krasnybereg", label: "Усадьба в Красном Береге" },
        { id: "troitskoye", label: "Троицкое предместье" },
      ],
      hint: "В этом городе также находится первый памятник барокко на территории Речи Посполитой — Фарный костёл.",
      success: "Правильно! Несвижский замок столетиями был главной резиденцией князей Радзивиллов.",
    },
    {
      placeId: "polotsk",
      title: "Жемчужина над Двиной",
      question: "Какой храм в XI веке стал третьим в Восточной Европе с именем Софии (после Киева и Новгорода)?",
      options: [
        { id: "polotsk", label: "Софийский собор в Полоцке" },
        { id: "vitebsk-station", label: "Вокзал в Витебске" },
        { id: "torhovaya", label: "Улица Торговая в Гродно" },
      ],
      hint: "В XVIII веке он был перестроен в стиле виленского барокко с двумя стройными башнями.",
      success: "Верно! В Софийском соборе в Полоцке сегодня звучит орган и сохранились древние фундаменты XI века.",
    },
    {
      placeId: "gomel",
      title: "Классицизм над Сожем",
      question: "Какой дворец Румянцевых и Паскевичей украшает высокий берег реки Сож?",
      options: [
        { id: "gomel", label: "Дворцово-парковый ансамбль в Гомеле" },
        { id: "kamenets", label: "Каменецкая башня" },
        { id: "mir", label: "Мирский замок" },
      ],
      hint: "Образец русского классицизма XVIII века с колоннадой, бельведером и ботаническим парком.",
      success: "Браво! Ты прошёл все архитектурные загадки Беларуси.",
    },
  ];

  const QUEST_BEST_KEY = "belarus_quest_best_v1";

  function initMultiStepQuest() {
    const questCard = document.querySelector("#quest .questgrid .questcard:first-child");
    if (!questCard || questCard.dataset.multiQuestInit === "1") return;
    questCard.dataset.multiQuestInit = "1";

    let currentIdx = 0;
    let correctCount = 0;
    let answeredCurrent = false;
    let bestScore = 0;
    try {
      bestScore = Number(window.localStorage?.getItem?.(QUEST_BEST_KEY) || 0) || 0;
    } catch {}

    const render = () => {
      questCard.replaceChildren();
      const total = QUEST_QUESTIONS.length;
      const doneAll = currentIdx >= total;

      const topBar = document.createElement("div");
      topBar.className = "quest-topbar";
      const eyebrow = document.createElement("div");
      eyebrow.className = "eyebrow";
      eyebrow.textContent = doneAll ? "Итог квеста" : `Задание ${String(currentIdx + 1).padStart(2, "0")} из ${total}`;
      const scoreBadge = document.createElement("span");
      scoreBadge.className = "quest-score-badge";
      scoreBadge.textContent = `Верно: ${correctCount}/${total} · Рекорд: ${bestScore}`;
      topBar.append(eyebrow, scoreBadge);

      const bar = document.createElement("div");
      bar.className = "quest-progress-bar";
      const fill = document.createElement("i");
      fill.style.width = `${Math.round(((doneAll ? total : currentIdx) / total) * 100)}%`;
      bar.append(fill);

      questCard.append(topBar, bar);

      if (doneAll) {
        if (correctCount > bestScore) {
          bestScore = correctCount;
          try {
            window.localStorage?.setItem?.(QUEST_BEST_KEY, String(bestScore));
          } catch {}
          scoreBadge.textContent = `Верно: ${correctCount}/${total} · Рекорд: ${bestScore}`;
        }
        const h2 = document.createElement("h2");
        h2.textContent = correctCount >= 7 ? "Отличный знаток архитектуры!" : "Квест пройден!";
        const summary = document.createElement("p");
        summary.className = "question";
        summary.textContent = `Ты верно ответил на ${correctCount} из ${total} вопросов о памятниках Беларуси.`;
        const note = document.createElement("p");
        note.textContent = "Открой любое место на карте, построй маршрут или создай открытку из коллекции в память о путешествии.";
        const controls = document.createElement("div");
        controls.className = "quest-controls";
        const restartBtn = document.createElement("button");
        restartBtn.type = "button";
        restartBtn.className = "quest-restart-btn";
        restartBtn.textContent = "Пройти ещё раз";
        restartBtn.addEventListener("click", () => {
          currentIdx = 0;
          correctCount = 0;
          answeredCurrent = false;
          render();
        });
        controls.append(restartBtn);
        questCard.append(h2, summary, note, controls);
        return;
      }

      const item = QUEST_QUESTIONS[currentIdx];
      const h2 = document.createElement("h2");
      h2.textContent = item.title;
      const qP = document.createElement("p");
      qP.className = "question";
      qP.textContent = item.question;

      const optionsBox = document.createElement("div");
      optionsBox.className = "options";
      const resultP = document.createElement("p");
      resultP.className = "result";
      resultP.id = "quiz-result";
      resultP.setAttribute("aria-live", "polite");

      const controls = document.createElement("div");
      controls.className = "quest-controls";
      controls.hidden = true;

      const mapBtn = document.createElement("button");
      mapBtn.type = "button";
      mapBtn.className = "quest-map-btn";
      mapBtn.textContent = "📍 Показать на карте";
      mapBtn.addEventListener("click", () => {
        window.__belarusGuideHelpers?.jump?.(item.placeId);
      });

      const nextBtn = document.createElement("button");
      nextBtn.type = "button";
      nextBtn.className = "quest-next-btn";
      nextBtn.textContent = currentIdx + 1 < total ? "Следующий вопрос →" : "Показать итог →";
      nextBtn.addEventListener("click", () => {
        currentIdx += 1;
        answeredCurrent = false;
        render();
      });

      controls.append(mapBtn, nextBtn);

      item.options.forEach((opt) => {
        const b = document.createElement("button");
        b.type = "button";
        b.className = "option";
        b.dataset.answer = opt.id;
        b.textContent = opt.label;
        b.addEventListener("click", () => {
          const isRight = opt.id === item.placeId;
          if (!answeredCurrent) {
            answeredCurrent = true;
            if (isRight) {
              correctCount += 1;
              if (correctCount > bestScore) {
                bestScore = correctCount;
                try {
                  window.localStorage?.setItem?.(QUEST_BEST_KEY, String(bestScore));
                } catch {}
              }
              scoreBadge.textContent = `Верно: ${correctCount}/${total} · Рекорд: ${bestScore}`;
            }
          }
          optionsBox.querySelectorAll(".option").forEach((other) => {
            other.classList.remove("is-correct", "is-wrong");
            if (other.dataset.answer === item.placeId) other.classList.add("is-correct");
          });
          if (!isRight) b.classList.add("is-wrong");
          resultP.textContent = isRight ? item.success : item.hint;
          resultP.style.color = isRight ? "#1f4c24" : "#98340f";
          controls.hidden = false;
        });
        optionsBox.append(b);
      });

      questCard.append(h2, qP, optionsBox, resultP, controls);
      if ((window.__belarusI18n?.getLanguage?.() || "ru") !== "ru") {
        window.__belarusI18n?.scheduleTranslate?.(20);
      }
    };

    render();
  }

  function refreshPlaceModalEnhancements(placeId) {
    const actionsBox = document.querySelector("#place-details-modal .place-details-actions");
    const body = document.querySelector("#place-details-modal .place-details-body");
    if (!actionsBox || !body) return;

    const currentId = String(placeId || window.__belarusCompanion?.getCurrentPlaceId?.() || "").trim();
    if (!currentId) return;

    let postcardBtn = document.getElementById("place-details-postcard");
    if (!postcardBtn) {
      postcardBtn = document.createElement("button");
      postcardBtn.type = "button";
      postcardBtn.id = "place-details-postcard";
      postcardBtn.className = "btn alt";
      postcardBtn.textContent = "🖼 Открытка";
      const favBtn = document.getElementById("place-details-favorite");
      if (favBtn) favBtn.after(postcardBtn);
      else actionsBox.append(postcardBtn);
      postcardBtn.addEventListener("click", () => {
        const targetId = postcardBtn.dataset.placeId || currentId;
        if (typeof window.openAlicePostcardForPlace === "function") {
          window.openAlicePostcardForPlace(targetId);
        }
      });
    }
    postcardBtn.dataset.placeId = currentId;

    const helpers = window.__belarusGuideHelpers;
    const coordsMap = helpers?.getCoordinates?.() || {};
    const allPlaces = helpers?.getAllPlaces?.() || [];
    const haversine = helpers?.haversineKm;
    const baseCoord = coordsMap[currentId];

    let nearbyBox = document.getElementById("place-details-nearby");
    if (!nearbyBox) {
      nearbyBox = document.createElement("div");
      nearbyBox.id = "place-details-nearby";
      nearbyBox.className = "place-nearby-box";
      actionsBox.before(nearbyBox);
    }

    if (!baseCoord || !allPlaces.length || typeof haversine !== "function") {
      nearbyBox.hidden = true;
      return;
    }

    const nearby = allPlaces
      .filter((p) => p.id !== currentId && coordsMap[p.id])
      .map((p) => {
        const c = coordsMap[p.id];
        return {
          place: p,
          km: Math.round(haversine(baseCoord[1], baseCoord[0], c[1], c[0])),
        };
      })
      .filter((item) => item.km <= 140)
      .sort((a, b) => a.km - b.km)
      .slice(0, 3);

    if (!nearby.length) {
      nearbyBox.hidden = true;
      return;
    }

    nearbyBox.hidden = false;
    nearbyBox.replaceChildren();
    const title = document.createElement("div");
    title.className = "place-nearby-title";
    title.textContent = "Что рядом";
    const list = document.createElement("div");
    list.className = "place-nearby-list";
    nearby.forEach(({ place, km }) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "place-nearby-item";
      const nameSpan = document.createTextNode(`${place.name} `);
      const kmSpan = document.createElement("span");
      kmSpan.textContent = `~${km} км`;
      btn.append(nameSpan, kmSpan);
      btn.addEventListener("click", () => {
        window.__belarusCompanion?.openPlace?.(place.id);
      });
      list.append(btn);
    });
    nearbyBox.append(title, list);

    if ((window.__belarusI18n?.getLanguage?.() || "ru") !== "ru") {
      window.__belarusI18n?.scheduleTranslate?.(20);
    }
  }

  function initPlaceDetailsEnhancements() {
    if (typeof window.showPlaceDetails === "function" && !window.showPlaceDetails.__enhancedPostcard) {
      const prev = window.showPlaceDetails;
      const wrapped = function (id) {
        const res = prev.apply(this, arguments);
        setTimeout(() => refreshPlaceModalEnhancements(id), 15);
        return res;
      };
      wrapped.__enhancedPostcard = true;
      window.showPlaceDetails = wrapped;
    }
  }

  function boot() {
    initGpxExport();
    initMultiStepQuest();
    initPlaceDetailsEnhancements();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(boot, 50), { once: true });
  } else {
    setTimeout(boot, 50);
  }
})();
