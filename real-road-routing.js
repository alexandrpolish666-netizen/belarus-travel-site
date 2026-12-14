(() => {
  "use strict";

  const CACHE_PREFIX = "belarus-osrm-route-v1:";
  const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const LEAFLET_CDNS = [
    {
      css: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css",
      js: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js",
    },
    {
      css: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
      js: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
    },
  ];

  let leafletPromise = null;
  let leafletMap = null;
  let leafletRouteGroup = null;
  let leafletMarkersGroup = null;
  let googleRouteOverlays = [];
  let googleRouteInfoWindow = null;

  function esc(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  const BRR_DICTS = {
    be: {
      мин: "мін",
      ч: "г",
      км: "км",
      С: "С",
      "ост.": "прып.",
      "месц": "месц",
      "Старт": "Старт",
      "старт": "старт",
      "дн.": "дн.",
      "Остановка": "Прыпынак",
      "старт маршрута": "старт маршруту",
      "Переезд от предыдущей точки": "Пераезд ад папярэдняй кропкі",
      "Подробнее о месте": "Падрабязней пра месца",
      Подробнее: "Падрабязней",
      "Начальная точка путешествия": "Пачатковая кропка падарожжа",
      Маршрут: "Маршрут",
      "Начальная точка": "Пачатковая кропка",
      "Свернуть этапы": "Згарнуць этапы",
      Ещё: "Яшчэ",
      "эт.": "эт.",
      все: "усе",
      "По этапам": "Па этапах",
      "По дням": "Па днях",
      День: "Дзень",
      осмотр: "агляд",
    },
    en: {
      мин: "min",
      ч: "h",
      км: "km",
      С: "S",
      "ост.": "stops",
      "месц": "places",
      "дн.": "days",
      Старт: "Start",
      старт: "start",
      Остановка: "Stop",
      "старт маршрута": "route start",
      "Переезд от предыдущей точки": "Drive from previous stop",
      "Подробнее о месте": "Place details",
      Подробнее: "Details",
      "Начальная точка путешествия": "Starting point",
      Маршрут: "Route",
      "Начальная точка": "Starting point",
      "Свернуть этапы": "Collapse steps",
      Ещё: "More",
      "эт.": "steps",
      все: "all",
      "По этапам": "By steps",
      "По дням": "By days",
      День: "Day",
      осмотр: "visit",
    },
    pl: {
      мин: "min",
      ч: "godz.",
      км: "km",
      С: "S",
      "ост.": "przyst.",
      "месц": "miejsc",
      "дн.": "dn.",
      Старт: "Start",
      старт: "start",
      Остановка: "Przystanek",
      "старт маршрута": "początek trasy",
      "Переезд от предыдущей точки": "Dojazd z poprzedniego punktu",
      "Подробнее о месте": "Więcej o miejscu",
      Подробнее: "Szczegóły",
      "Начальная точка путешествия": "Punkt początkowy podróży",
      Маршрут: "Trasa",
      "Начальная точка": "Punkt początkowy",
      "Свернуть этапы": "Zwiń etapy",
      Ещё: "Jeszcze",
      "эт.": "et.",
      все: "wszystkie",
      "По этапам": "Etapami",
      "По дням": "Dniami",
      День: "Dzień",
      осмотр: "zwiedzanie",
    },
    it: {
      мин: "min",
      ч: "h",
      км: "km",
      С: "S",
      "ост.": "tappe",
      "дн.": "gg.",
      Старт: "Partenza",
      Остановка: "Tappa",
      "старт маршрута": "inizio percorso",
      "Переезд от предыдущей точки": "Spostamento dalla tappa precedente",
      "Подробнее о месте": "Dettagli del luogo",
      Подробнее: "Dettagli",
      "Начальная точка путешествия": "Punto di partenza",
      Маршрут: "Percorso",
      "Начальная точка": "Punto di partenza",
      "Свернуть этапы": "Comprimi tappe",
      Ещё: "Altri",
      "эт.": "tappe",
      все: "tutte",
      "По этапам": "Per tappe",
      "По дням": "Per giorni",
      День: "Giorno",
      осмотр: "visita",
    },
    de: {
      мин: "Min.",
      ч: "Std.",
      км: "km",
      С: "S",
      "ост.": "Stopps",
      "дн.": "Tage",
      Старт: "Start",
      Остановка: "Halt",
      "старт маршрута": "Routenstart",
      "Переезд от предыдущей точки": "Fahrt vom vorherigen Punkt",
      "Подробнее о месте": "Mehr über den Ort",
      Подробнее: "Details",
      "Начальная точка путешествия": "Startpunkt der Reise",
      Маршрут: "Route",
      "Начальная точка": "Startpunkt",
      "Свернуть этапы": "Etappen einklappen",
      Ещё: "Weitere",
      "эт.": "Et.",
      все: "alle",
      "По этапам": "Nach Etappen",
      "По дням": "Nach Tagen",
      День: "Tag",
      осмотр: "Besichtigung",
    },
    fr: {
      мин: "min",
      ч: "h",
      км: "km",
      С: "D",
      "ост.": "arrêts",
      "дн.": "j.",
      Старт: "Départ",
      Остановка: "Étape",
      "старт маршрута": "début d'itinéraire",
      "Переезд от предыдущей точки": "Trajet depuis le point précédent",
      "Подробнее о месте": "Détails du lieu",
      Подробнее: "Détails",
      "Начальная точка путешествия": "Point de départ",
      Маршрут: "Itinéraire",
      "Начальная точка": "Point de départ",
      "Свернуть этапы": "Réduire les étapes",
      Ещё: "Plus",
      "эт.": "ét.",
      все: "toutes",
      "По этапам": "Par étapes",
      "По дням": "Par jours",
      День: "Jour",
      осмотр: "visite",
    },
    es: {
      мин: "min",
      ч: "h",
      км: "km",
      С: "I",
      "ост.": "paradas",
      "дн.": "días",
      Старт: "Inicio",
      Остановка: "Parada",
      "старт маршрута": "inicio de ruta",
      "Переезд от предыдущей точки": "Trayecto desde el punto anterior",
      "Подробнее о месте": "Detalles del lugar",
      Подробнее: "Detalles",
      "Начальная точка путешествия": "Punto de partida",
      Маршрут: "Ruta",
      "Начальная точка": "Punto de partida",
      "Свернуть этапы": "Ocultar etapas",
      Ещё: "Más",
      "эт.": "et.",
      все: "todas",
      "По этапам": "Por etapas",
      "По дням": "Por días",
      День: "Día",
      осмотр: "visita",
    },
    uk: {
      мин: "хв",
      ч: "год",
      км: "км",
      С: "С",
      "ост.": "зуп.",
      "дн.": "дн.",
      Старт: "Старт",
      Остановка: "Зупинка",
      "старт маршрута": "старт маршруту",
      "Переезд от предыдущей точки": "Переїзд від попередньої точки",
      "Подробнее о месте": "Детальніше про місце",
      Подробнее: "Детальніше",
      "Начальная точка путешествия": "Початкова точка подорожі",
      Маршрут: "Маршрут",
      "Начальная точка": "Початкова точка",
      "Свернуть этапы": "Згорнути етапи",
      Ещё: "Ще",
      "эт.": "ет.",
      все: "усі",
      "По этапам": "За етапами",
      "По дням": "По днях",
      День: "День",
      осмотр: "огляд",
    },
  };

  function getActiveBrrLang() {
    try {
      const code =
        window.__belarusI18n?.getLanguage?.() ||
        document.documentElement?.lang ||
        "ru";
      return String(code || "ru").trim() || "ru";
    } catch {
      return "ru";
    }
  }

  function brrTx(ruText) {
    const clean = String(ruText || "").trim();
    const lang = getActiveBrrLang();
    if (!clean || lang === "ru") return clean;
    const dict = BRR_DICTS[lang];
    if (dict && Object.prototype.hasOwnProperty.call(dict, clean)) return dict[clean];
    const synced = window.__belarusI18n?.translateTextSync?.(clean, lang);
    if (synced) return synced;
    return BRR_DICTS.en?.[clean] && !/^(ru|be|uk)$/i.test(lang) ? BRR_DICTS.en[clean] : clean;
  }

  function brrPlaceField(val) {
    const clean = String(val || "").trim();
    const lang = getActiveBrrLang();
    if (!clean || lang === "ru") return clean;
    return window.__belarusI18n?.translateTextSync?.(clean, lang) || clean;
  }

  function formatDuration(totalMin) {
    const mins = Math.max(1, Math.round(Number(totalMin) || 0));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    const uMin = brrTx("мин");
    const uHr = brrTx("ч");
    if (!h) return `${m} ${uMin}`;
    if (!m) return `${h} ${uHr}`;
    return `${h} ${uHr} ${m} ${uMin}`;
  }

  function haversineKm(a, b) {
    const rad = Math.PI / 180;
    const dLat = (b[0] - a[0]) * rad;
    const dLon = (b[1] - a[1]) * rad;
    const lat1 = a[0] * rad;
    const lat2 = b[0] * rad;
    const h =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  function sqDistToSeg(p, a, b) {
    let x = a[0],
      y = a[1],
      dx = b[0] - x,
      dy = b[1] - y;
    if (dx !== 0 || dy !== 0) {
      const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
      if (t > 1) {
        x = b[0];
        y = b[1];
      } else if (t > 0) {
        x += dx * t;
        y += dy * t;
      }
    }
    dx = p[0] - x;
    dy = p[1] - y;
    return dx * dx + dy * dy;
  }

  function simplifyLatLon(pts, eps) {
    if (pts.length <= 2) return pts;
    const epsSq = eps * eps;
    const keep = new Uint8Array(pts.length);
    keep[0] = 1;
    keep[pts.length - 1] = 1;
    const stack = [[0, pts.length - 1]];
    while (stack.length) {
      const [s, e] = stack.pop();
      let maxD = 0;
      let idx = -1;
      for (let i = s + 1; i < e; i++) {
        const d = sqDistToSeg(pts[i], pts[s], pts[e]);
        if (d > maxD) {
          maxD = d;
          idx = i;
        }
      }
      if (maxD > epsSq && idx !== -1) {
        keep[idx] = 1;
        stack.push([s, idx], [idx, e]);
      }
    }
    return pts.filter((_, i) => keep[i]);
  }

  function coordsCacheKey(points) {
    return points.map(([lat, lon]) => `${Number(lat).toFixed(3)},${Number(lon).toFixed(3)}`).join(";");
  }

  function readCached(key) {
    try {
      const raw = localStorage.getItem(CACHE_PREFIX + key);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.path) || parsed.path.length < 2) return null;
      if (Date.now() - (parsed.ts || 0) > CACHE_TTL_MS) return null;
      return parsed;
    } catch {
      return null;
    }
  }

  function writeCached(key, data) {
    try {
      localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ ...data, ts: Date.now() }));
    } catch {
      // ignore storage quota limits
    }
  }

  function findClosestPointIndex(path, targetLatLon, startIdx = 0) {
    let bestIdx = Math.max(0, Math.min(path.length - 1, startIdx));
    let bestDist = Infinity;
    for (let i = bestIdx; i < path.length; i++) {
      const dLat = path[i][0] - targetLatLon[0];
      const dLon = path[i][1] - targetLatLon[1];
      const d = dLat * dLat + dLon * dLon;
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function findPrecomputedLegSegment(fromId, toId, fromCoord, toCoord) {
    const presets = window.BELARUS_REAL_ROUTES;
    if (!presets || !fromId || !toId || fromId === toId) return null;
    for (const [key, data] of Object.entries(presets)) {
      if (!data || !Array.isArray(data.path) || data.path.length < 2 || !Array.isArray(data.legs)) continue;
      const stops = key.split(">");
      for (let i = 0; i < stops.length - 1; i++) {
        const forward = stops[i] === fromId && stops[i + 1] === toId;
        const backward = stops[i] === toId && stops[i + 1] === fromId;
        if (!forward && !backward) continue;
        const leg = data.legs[i];
        if (!leg) continue;
        const idxA = findClosestPointIndex(data.path, forward ? fromCoord : toCoord, 0);
        const idxB = findClosestPointIndex(data.path, forward ? toCoord : fromCoord, idxA);
        let segPath = data.path.slice(idxA, idxB + 1);
        if (segPath.length < 2) {
          segPath = forward ? [fromCoord, toCoord] : [toCoord, fromCoord];
        }
        if (backward) segPath = segPath.slice().reverse();
        return {
          path: segPath,
          km: Number(leg.km) || Math.round(haversineKm(fromCoord, toCoord) * 1.24 * 10) / 10,
          min: Number(leg.min) || Math.max(8, Math.round(((Number(leg.km) || 50) / 72) * 60)),
        };
      }
    }
    return null;
  }

  async function fetchOsrmSingle(chunkPoints, chunkWaypoints) {
    const coordStr = chunkPoints
      .map(([lat, lon]) => `${Number(lon).toFixed(5)},${Number(lat).toFixed(5)}`)
      .join(";");
    const url = `https://router.project-osrm.org/route/v1/driving/${coordStr}?overview=full&geometries=geojson&steps=false`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, { signal: controller.signal });
      if (!res.ok) return null;
      const json = await res.json();
      const route = json && json.code === "Ok" && json.routes && json.routes[0];
      const raw = route && route.geometry && route.geometry.coordinates;
      if (!Array.isArray(raw) || raw.length < 2) return null;
      const fullLatLon = raw.map(([lon, lat]) => [Number(lat.toFixed(5)), Number(lon.toFixed(5))]);
      const legs = (route.legs || []).map((leg, i) => ({
        from: chunkWaypoints[i]?.id || "",
        to: chunkWaypoints[i + 1]?.id || "",
        km: Math.round((leg.distance || 0) / 100) / 10,
        min: Math.max(1, Math.round((leg.duration || 0) / 60)),
      }));
      return {
        path: fullLatLon,
        totalKm: Math.round((route.distance || 0) / 1000),
        totalMin: Math.max(1, Math.round((route.duration || 0) / 60)),
        legs,
      };
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchOsrmSegmented(points, waypoints) {
    if (navigator.onLine === false) return null;
    if (points.length <= 8) {
      const direct = await fetchOsrmSingle(points, waypoints);
      if (direct) return direct;
    }
    // Split long routes (e.g. 20 stops) or failing multi-waypoint routes into chunks of max 7 stops
    const MAX_CHUNK_PTS = 7;
    const mergedPath = [];
    const mergedLegs = [];
    let totalKm = 0;
    let totalMin = 0;
    let i = 0;
    while (i < points.length - 1) {
      const end = Math.min(points.length, i + MAX_CHUNK_PTS);
      const subPts = points.slice(i, end);
      const subWps = waypoints.slice(i, end);
      let chunk = await fetchOsrmSingle(subPts, subWps);
      if (!chunk && subPts.length > 2) {
        // Fallback per-pair inside this chunk
        for (let k = 0; k < subPts.length - 1; k++) {
          const pair = await fetchOsrmSingle([subPts[k], subPts[k + 1]], [subWps[k], subWps[k + 1]]);
          if (!pair) return null;
          pair.path.forEach((pt, idx) => {
            if (idx > 0 || !mergedPath.length) mergedPath.push(pt);
          });
          mergedLegs.push(...pair.legs);
          totalKm += pair.totalKm;
          totalMin += pair.totalMin;
        }
      } else if (!chunk) {
        return null;
      } else {
        chunk.path.forEach((pt, idx) => {
          if (idx > 0 || !mergedPath.length) mergedPath.push(pt);
        });
        mergedLegs.push(...chunk.legs);
        totalKm += chunk.totalKm;
        totalMin += chunk.totalMin;
      }
      i = end - 1;
    }
    if (mergedPath.length < 2) return null;
    return {
      path: mergedPath,
      totalKm: Math.round(totalKm),
      totalMin: Math.max(1, Math.round(totalMin)),
      legs: mergedLegs,
    };
  }

  function buildFallbackEstimate(points, waypoints) {
    const legs = [];
    const path = [];
    let totalKm = 0;
    let matchedSegments = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const fromId = waypoints[i]?.id || "";
      const toId = waypoints[i + 1]?.id || "";
      const preSeg = findPrecomputedLegSegment(fromId, toId, points[i], points[i + 1]);
      if (preSeg) {
        matchedSegments += 1;
        preSeg.path.forEach((pt, idx) => {
          if (idx > 0 || !path.length) path.push(pt);
        });
        totalKm += preSeg.km;
        legs.push({ from: fromId, to: toId, km: preSeg.km, min: preSeg.min });
      } else {
        if (!path.length) path.push(points[i]);
        path.push(points[i + 1]);
        const km = Math.round(haversineKm(points[i], points[i + 1]) * 1.24 * 10) / 10;
        const min = Math.max(8, Math.round((km / 72) * 60));
        totalKm += km;
        legs.push({ from: fromId, to: toId, km, min });
      }
    }
    const allPrecomputed = points.length >= 2 && matchedSegments === points.length - 1;
    return {
      path: path.length >= 2 ? path : points,
      totalKm: Math.round(totalKm),
      totalMin: legs.reduce((s, l) => s + l.min, 0),
      legs,
      source: allPrecomputed ? "preset" : "fallback",
    };
  }

  async function getRealRoute(stopIds, points, waypoints = []) {
    if (!Array.isArray(points) || points.length < 2) return null;

    // 1. Pre-computed real highway geometry for instant 0ms + offline display
    if (Array.isArray(stopIds) && stopIds.length === points.length && stopIds.every(Boolean)) {
      const presetKey = stopIds.join(">");
      const preset = window.BELARUS_REAL_ROUTES && window.BELARUS_REAL_ROUTES[presetKey];
      if (preset && Array.isArray(preset.path) && preset.path.length >= 2) {
        return {
          path: preset.path,
          totalKm: preset.totalKm,
          totalMin: preset.totalMin,
          legs: preset.legs || [],
          source: "preset",
        };
      }
    }

    // 2. Cached real OSRM geometry in localStorage
    const cKey = coordsCacheKey(points);
    const cached = readCached(cKey);
    if (cached) {
      return { ...cached, source: "cache" };
    }

    // 3. Live driving route from public OpenStreetMap OSRM router (supports long multi-leg split)
    const osrmResult = await fetchOsrmSegmented(points, waypoints);
    if (osrmResult) {
      const fullLatLon = osrmResult.path;
      const pathForMap =
        fullLatLon.length > 900 ? simplifyLatLon(fullLatLon, 0.001) : fullLatLon;
      const pathForCache = simplifyLatLon(fullLatLon, 0.0022).map(([lat, lon]) => [
        Number(lat.toFixed(4)),
        Number(lon.toFixed(4)),
      ]);
      writeCached(cKey, {
        path: pathForCache,
        totalKm: osrmResult.totalKm,
        totalMin: osrmResult.totalMin,
        legs: osrmResult.legs,
      });
      return {
        path: pathForMap,
        totalKm: osrmResult.totalKm,
        totalMin: osrmResult.totalMin,
        legs: osrmResult.legs,
        source: "osrm",
      };
    }

    return buildFallbackEstimate(points, waypoints);
  }

  function makeBadgeSvgDataUrl(label, role) {
    const isStart = role === "start";
    const isEnd = role === "end";
    const fill = isStart ? "#215a4d" : isEnd ? "#98340f" : "#6b3110";
    const ring = isStart ? "#f6d794" : isEnd ? "#ffe19e" : "#f0bd67";
    const fontSize = String(label).length >= 2 ? 12 : 13;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="17" r="13" fill="rgba(34,15,5,0.34)"/><circle cx="16" cy="15" r="12.5" fill="${fill}" stroke="${ring}" stroke-width="2.6"/><text x="16" y="19.5" text-anchor="middle" font-family="Georgia,serif" font-size="${fontSize}" font-weight="bold" fill="#fff6e0">${esc(label)}</text></svg>`;
    return "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
  }

  function drawOnYandex(ymap, routeData, waypoints) {
    const added = [];
    if (!ymap || !window.ymaps || !routeData || !routeData.path || routeData.path.length < 2) {
      return added;
    }
    const coords = routeData.path;
    const isFallback = routeData.source === "fallback";

    const casing = new window.ymaps.Polyline(
      coords,
      {},
      {
        strokeColor: "#3b1b0a",
        strokeWidth: isFallback ? 6 : 9,
        strokeOpacity: 0.48,
        strokeStyle: "solid",
        zIndex: 100,
      }
    );
    const core = new window.ymaps.Polyline(
      coords,
      {
        hintContent: `${routeData.totalKm} ${brrTx("км")} · ~${formatDuration(routeData.totalMin)}`,
      },
      {
        strokeColor: "#a23511",
        strokeWidth: isFallback ? 3.5 : 5,
        strokeOpacity: 0.96,
        strokeStyle: isFallback ? "dash" : "solid",
        zIndex: 101,
      }
    );
    added.push(casing, core);
    ymap.geoObjects.add(casing);
    ymap.geoObjects.add(core);

    if (!isFallback) {
      const dash = new window.ymaps.Polyline(
        coords,
        {},
        {
          strokeColor: "#f7d488",
          strokeWidth: 1.8,
          strokeOpacity: 0.88,
          strokeStyle: [7, 11],
          zIndex: 102,
        }
      );
      added.push(dash);
      ymap.geoObjects.add(dash);
    }

    waypoints.forEach((wp, idx) => {
      if (!wp || !Array.isArray(wp.coords)) return;
      const role = idx === 0 ? "start" : idx === waypoints.length - 1 ? "end" : "mid";
      const label = idx === 0 ? brrTx("С") : String(idx);
      const wpName = brrPlaceField(wp.name);
      const leg = idx > 0 ? routeData.legs[idx - 1] : null;
      const legText = leg
        ? ` · ${leg.km} ${brrTx("км")} (~${formatDuration(leg.min)})`
        : ` · ${brrTx("старт маршрута")}`;
      const mark = new window.ymaps.Placemark(
        wp.coords,
        {
          hintContent: `${idx === 0 ? brrTx("Старт") : idx}. ${wpName}${legText}`,
          balloonContentHeader: `${idx === 0 ? brrTx("Старт") : `${brrTx("Остановка")} ${idx}`}: ${wpName}`,
          balloonContentBody: leg
            ? `<div style="font-family:Georgia,serif;font-size:12px;color:#402311">${esc(brrTx("Переезд от предыдущей точки"))}: <b>${leg.km} ${esc(brrTx("км"))}</b> (~${esc(formatDuration(leg.min))})${wp.id ? `<br><button class="map-popup-action" type="button" onclick="showPlaceDetails('${esc(wp.id)}')">${esc(brrTx("Подробнее о месте"))}</button>` : ""}</div>`
            : `<div style="font-family:Georgia,serif;font-size:12px;color:#402311">${esc(brrTx("Начальная точка путешествия"))}</div>`,
        },
        {
          iconLayout: "default#image",
          iconImageHref: makeBadgeSvgDataUrl(label, role),
          iconImageSize: [32, 32],
          iconImageOffset: [-16, -16],
          zIndex: 250 + idx,
        }
      );
      added.push(mark);
      ymap.geoObjects.add(mark);
    });

    try {
      const bounds = core.geometry.getBounds();
      if (bounds) {
        ymap.setBounds(bounds, { checkZoomRange: true, zoomMargin: 44, duration: 350 });
      }
    } catch {
      // ignore bounds error
    }
    return added;
  }

  function clearGoogleRoute() {
    if (googleRouteInfoWindow) {
      try {
        googleRouteInfoWindow.close();
      } catch {
        // ignore
      }
    }
    googleRouteOverlays.forEach((item) => {
      try {
        if (typeof item?.setMap === "function") item.setMap(null);
        else if (item && "map" in item) item.map = null;
      } catch {
        // ignore
      }
    });
    googleRouteOverlays = [];
  }

  async function drawOnGoogle(gmap, routeData, waypoints, onOpenPlace, libs = {}) {
    if (!gmap || !window.google?.maps?.importLibrary || !routeData || !Array.isArray(routeData.path) || routeData.path.length < 2) {
      return false;
    }
    clearGoogleRoute();

    const [mapsLib, markerLib, coreLib] = await Promise.all([
      libs.Polyline && libs.InfoWindow ? Promise.resolve(libs) : window.google.maps.importLibrary("maps"),
      libs.AdvancedMarkerElement && libs.PinElement ? Promise.resolve(libs) : window.google.maps.importLibrary("marker"),
      libs.LatLngBounds ? Promise.resolve(libs) : window.google.maps.importLibrary("core"),
    ]);

    const Polyline = libs.Polyline || mapsLib.Polyline;
    const InfoWindow = libs.InfoWindow || mapsLib.InfoWindow;
    const AdvancedMarkerElement = libs.AdvancedMarkerElement || markerLib.AdvancedMarkerElement;
    const PinElement = libs.PinElement || markerLib.PinElement;
    const LatLngBounds = libs.LatLngBounds || coreLib.LatLngBounds;

    if (!Polyline || !AdvancedMarkerElement || !PinElement || !LatLngBounds) {
      return false;
    }

    const latLngPath = routeData.path
      .filter((pt) => Array.isArray(pt) && Number.isFinite(Number(pt[0])) && Number.isFinite(Number(pt[1])))
      .map(([lat, lng]) => ({ lat: Number(lat), lng: Number(lng) }));
    if (latLngPath.length < 2) return false;

    const isFallback = routeData.source === "fallback";

    const casing = new Polyline({
      path: latLngPath,
      geodesic: true,
      strokeColor: "#3b1b0a",
      strokeOpacity: 0.48,
      strokeWeight: isFallback ? 6 : 9,
      zIndex: 100,
      map: gmap,
    });
    googleRouteOverlays.push(casing);

    if (isFallback) {
      const dashedCore = new Polyline({
        path: latLngPath,
        geodesic: true,
        strokeColor: "#a23511",
        strokeOpacity: 0,
        strokeWeight: 3.5,
        icons: [
          {
            icon: {
              path: "M 0,-1 0,1",
              strokeOpacity: 0.95,
              strokeColor: "#a23511",
              scale: 3,
            },
            offset: "0",
            repeat: "15px",
          },
        ],
        zIndex: 101,
        map: gmap,
      });
      googleRouteOverlays.push(dashedCore);
    } else {
      const core = new Polyline({
        path: latLngPath,
        geodesic: true,
        strokeColor: "#a23511",
        strokeOpacity: 0.96,
        strokeWeight: 5,
        zIndex: 101,
        map: gmap,
      });
      const dash = new Polyline({
        path: latLngPath,
        geodesic: true,
        strokeColor: "#f7d488",
        strokeOpacity: 0,
        strokeWeight: 2,
        icons: [
          {
            icon: {
              path: "M 0,-1 0,1",
              strokeOpacity: 0.9,
              strokeColor: "#f7d488",
              scale: 2,
            },
            offset: "0",
            repeat: "18px",
          },
        ],
        zIndex: 102,
        map: gmap,
      });
      googleRouteOverlays.push(core, dash);
    }

    if (!googleRouteInfoWindow && InfoWindow) {
      googleRouteInfoWindow = new InfoWindow({ maxWidth: 280 });
    }

    const bounds = new LatLngBounds();
    latLngPath.forEach((pt) => bounds.extend(pt));

    (waypoints || []).forEach((wp, idx) => {
      if (!wp || !Array.isArray(wp.coords)) return;
      const lat = Number(wp.coords[0]);
      const lng = Number(wp.coords[1]);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      const role = idx === 0 ? "start" : idx === waypoints.length - 1 ? "end" : "mid";
      const label = idx === 0 ? brrTx("С") : String(idx);
      const wpName = brrPlaceField(wp.name);
      const leg = idx > 0 ? routeData.legs[idx - 1] : null;
      const bg = role === "start" ? "#215a4d" : role === "end" ? "#98340f" : "#6b3110";
      const ring = role === "start" ? "#f6d794" : role === "end" ? "#ffe19e" : "#f0bd67";

      const pin = new PinElement({
        background: bg,
        borderColor: ring,
        glyphText: label,
        glyphColor: "#fff6e0",
        scale: 1.0,
      });
      const pinContent = pin instanceof Node ? pin : pin.element;
      const pos = { lat, lng };
      bounds.extend(pos);

      const title = `${idx === 0 ? brrTx("Старт") : `${brrTx("Остановка")} ${idx}`}: ${wpName}`;
      const marker = new AdvancedMarkerElement({
        map: gmap,
        position: pos,
        content: pinContent,
        title,
        zIndex: 250 + idx,
        gmpClickable: true,
      });
      googleRouteOverlays.push(marker);

      marker.addEventListener("gmp-click", () => {
        if (!googleRouteInfoWindow) return;
        const bodyEl = document.createElement("div");
        bodyEl.style.cssText = "font-family:Georgia,serif;font-size:12px;color:#402311;line-height:1.45";
        if (leg) {
          bodyEl.innerHTML = `<strong>${esc(title)}</strong><div style="margin-top:4px">${esc(brrTx("Переезд от предыдущей точки"))}: <b>${esc(leg.km)} ${esc(brrTx("км"))}</b> (~${esc(formatDuration(leg.min))})</div>`;
        } else {
          bodyEl.innerHTML = `<strong>${esc(title)}</strong><div style="margin-top:4px">${esc(brrTx("Начальная точка путешествия"))}</div>`;
        }
        if (wp.id && typeof onOpenPlace === "function") {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "map-popup-action";
          btn.style.marginTop = "8px";
          btn.textContent = brrTx("Подробнее о месте");
          btn.addEventListener("click", () => onOpenPlace(wp.id));
          bodyEl.appendChild(btn);
        }
        googleRouteInfoWindow.setContent(bodyEl);
        googleRouteInfoWindow.open({ map: gmap, anchor: marker });
      });
    });

    try {
      gmap.fitBounds(bounds, 44);
    } catch {
      // ignore bounds error
    }
    return true;
  }

  function loadCss(href) {
    if (document.querySelector(`link[href="${href}"]`)) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.onload = () => resolve();
      link.onerror = () => {
        link.remove();
        reject(new Error("CSS load failed"));
      };
      document.head.appendChild(link);
    });
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.onload = () => (window.L ? resolve(window.L) : reject(new Error("Leaflet missing")));
      script.onerror = () => {
        script.remove();
        reject(new Error("JS load failed"));
      };
      document.head.appendChild(script);
    });
  }

  function ensureLeaflet() {
    if (window.L) return Promise.resolve(window.L);
    if (!leafletPromise) {
      leafletPromise = (async () => {
        for (const cdn of LEAFLET_CDNS) {
          try {
            await loadCss(cdn.css);
            return await loadScript(cdn.js);
          } catch {
            // try next CDN
          }
        }
        throw new Error("Не удалось загрузить Leaflet.");
      })().catch((err) => {
        leafletPromise = null;
        throw err;
      });
    }
    return leafletPromise;
  }

  async function mountLeafletMap(hostEl, places, coordinates, photoUrlFn, onOpenPlace) {
    if (!hostEl) return false;
    if (leafletMap && hostEl.classList.contains("brr-leaflet-ready")) {
      return true;
    }
    try {
      const L = await ensureLeaflet();
      hostEl.replaceChildren();
      hostEl.classList.add("brr-leaflet-map", "brr-leaflet-ready");

      if (!document.getElementById("brr-no-attr-flag-style")) {
        const st = document.createElement("style");
        st.id = "brr-no-attr-flag-style";
        st.textContent = ".leaflet-attribution-flag,.leaflet-control-attribution svg{display:none!important}";
        document.head.appendChild(st);
      }

      leafletMap = L.map(hostEl, {
        center: [53.68, 27.6],
        zoom: 7,
        minZoom: 6,
        maxZoom: 16,
        scrollWheelZoom: true,
        attributionControl: false,
      });

      L.control.attribution({ prefix: false }).addTo(leafletMap);

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
        maxZoom: 18,
      }).addTo(leafletMap);

      leafletMarkersGroup = L.layerGroup().addTo(leafletMap);
      leafletRouteGroup = L.layerGroup().addTo(leafletMap);

      (places || []).forEach((p) => {
        const c = coordinates[p.id];
        if (!c) return;
        const pName = brrPlaceField(p.name);
        const pTown = brrPlaceField(p.town);
        const pKind = brrPlaceField(p.kind);
        const pFact = brrPlaceField(p.fact);
        const icon = L.divIcon({
          className: "brr-place-pin",
          html: `<span title="${esc(pName)}">${esc(p.icon || "✦")}</span>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        const photoUrl = typeof photoUrlFn === "function" ? photoUrlFn(p.id) : "";
        const popupEl = document.createElement("div");
        popupEl.className = "map-popup brr-popup";
        popupEl.innerHTML = `${photoUrl ? `<img src="${esc(photoUrl)}" alt="" loading="lazy" onerror="this.style.display='none'">` : ""}<strong>${esc(pName)}</strong><p>${esc(pTown)} · ${esc(pKind)}</p><p>${esc(pFact)}</p><button class="map-popup-action" type="button">${esc(brrTx("Подробнее"))}</button>`;
        popupEl.querySelector("button")?.addEventListener("click", () => {
          if (typeof onOpenPlace === "function") onOpenPlace(p.id);
        });
        L.marker([c[1], c[0]], { icon })
          .bindTooltip(pName, { direction: "top", offset: [0, -12], className: "brr-tooltip" })
          .bindPopup(popupEl, { maxWidth: 270 })
          .addTo(leafletMarkersGroup);
      });

      setTimeout(() => {
        try {
          leafletMap.invalidateSize();
        } catch {
          // ignore
        }
      }, 150);

      return true;
    } catch {
      return false;
    }
  }

  function hasLeafletMap() {
    return Boolean(leafletMap && window.L && leafletRouteGroup);
  }

  function clearLeafletRoute() {
    if (leafletRouteGroup) leafletRouteGroup.clearLayers();
  }

  function drawOnLeaflet(routeData, waypoints, onOpenPlace) {
    if (!hasLeafletMap() || !routeData || !routeData.path || routeData.path.length < 2) {
      return false;
    }
    const L = window.L;
    leafletRouteGroup.clearLayers();
    const coords = routeData.path;
    const isFallback = routeData.source === "fallback";

    L.polyline(coords, {
      color: "#3b1b0a",
      weight: isFallback ? 6 : 9,
      opacity: 0.46,
      lineCap: "round",
      lineJoin: "round",
      interactive: false,
    }).addTo(leafletRouteGroup);

    const core = L.polyline(coords, {
      color: "#a23511",
      weight: isFallback ? 3.5 : 5,
      opacity: 0.96,
      dashArray: isFallback ? "8 7" : null,
      lineCap: "round",
      lineJoin: "round",
    })
      .bindTooltip(`${brrTx("Маршрут")}: ${routeData.totalKm} ${brrTx("км")} · ~${formatDuration(routeData.totalMin)}`, {
        sticky: true,
        className: "brr-tooltip",
      })
      .addTo(leafletRouteGroup);

    if (!isFallback) {
      L.polyline(coords, {
        color: "#f8d486",
        weight: 1.9,
        opacity: 0.9,
        dashArray: "7 11",
        lineCap: "round",
        lineJoin: "round",
        interactive: false,
      }).addTo(leafletRouteGroup);
    }

    waypoints.forEach((wp, idx) => {
      if (!wp || !Array.isArray(wp.coords)) return;
      const roleClass =
        idx === 0 ? "is-start" : idx === waypoints.length - 1 ? "is-end" : "is-mid";
      const label = idx === 0 ? brrTx("С") : String(idx);
      const wpName = brrPlaceField(wp.name);
      const leg = idx > 0 ? routeData.legs[idx - 1] : null;
      const icon = L.divIcon({
        className: `brr-stop-badge ${roleClass}`,
        html: `<span>${esc(label)}</span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      const tip = leg
        ? `${idx}. ${wpName} (${leg.km} ${brrTx("км")} · ~${formatDuration(leg.min)})`
        : `${brrTx("Старт")}: ${wpName}`;
      const marker = L.marker(wp.coords, { icon, zIndexOffset: 500 + idx })
        .bindTooltip(tip, { direction: "top", offset: [0, -13], className: "brr-tooltip" })
        .addTo(leafletRouteGroup);
      if (wp.id && typeof onOpenPlace === "function") {
        marker.on("click", () => onOpenPlace(wp.id));
      }
    });

    try {
      leafletMap.fitBounds(core.getBounds(), { padding: [36, 36], maxZoom: 12 });
    } catch {
      // ignore
    }
    return true;
  }

  function drawOnOfflineSvg(hostEl, routeData, waypoints) {
    const offline = hostEl && hostEl.querySelector(".offline-map");
    if (!offline || !routeData || !routeData.path || routeData.path.length < 2) return false;
    offline.querySelector(".offline-route-line")?.remove();

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.classList.add("offline-route-line");
    svg.setAttribute("viewBox", "0 0 100 100");
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("aria-hidden", "true");

    const minLon = 23.5,
      maxLon = 32.8,
      minLat = 51.2,
      maxLat = 56.2;
    const project = ([lat, lon]) => [
      13 + ((lon - minLon) / (maxLon - minLon)) * 74,
      12 + ((maxLat - lat) / (maxLat - minLat)) * 76,
    ];
    const ptsStr = routeData.path
      .map((pt) => project(pt).map((v) => v.toFixed(2)).join(","))
      .join(" ");

    const makeLine = (stroke, width, opacity, dash) => {
      const pl = document.createElementNS(svgNS, "polyline");
      pl.setAttribute("points", ptsStr);
      pl.setAttribute("fill", "none");
      pl.setAttribute("stroke", stroke);
      pl.setAttribute("stroke-width", String(width));
      pl.setAttribute("stroke-opacity", String(opacity));
      pl.setAttribute("stroke-linecap", "round");
      pl.setAttribute("stroke-linejoin", "round");
      if (dash) pl.setAttribute("stroke-dasharray", dash);
      return pl;
    };

    svg.append(
      makeLine("#3b1b0a", 1.45, 0.45, null),
      makeLine("#a23511", 0.85, 0.96, routeData.source === "fallback" ? "1.6 1" : null)
    );
    if (routeData.source !== "fallback") {
      svg.append(makeLine("#f8d486", 0.34, 0.9, "1.3 1.7"));
    }

    (waypoints || []).forEach((wp, idx) => {
      if (!wp || !Array.isArray(wp.coords)) return;
      const [cx, cy] = project(wp.coords);
      const dot = document.createElementNS(svgNS, "circle");
      dot.setAttribute("cx", cx.toFixed(2));
      dot.setAttribute("cy", cy.toFixed(2));
      dot.setAttribute("r", idx === 0 || idx === waypoints.length - 1 ? "1.3" : "0.95");
      dot.setAttribute("fill", idx === 0 ? "#215a4d" : "#98340f");
      dot.setAttribute("stroke", "#fff3d6");
      dot.setAttribute("stroke-width", "0.38");
      svg.append(dot);
    });

    offline.insertBefore(svg, offline.querySelector(".offline-map-markers"));
    return true;
  }

  function buildDayItinerary(routeData, waypoints) {
    const practical = window.BelarusPlacePractical || {};
    const days = [];
    if (!routeData || !Array.isArray(waypoints) || waypoints.length < 2) return days;

    let currentDay = {
      day: 1,
      driveMin: 0,
      visitMin: 0,
      km: 0,
      stops: [],
    };
    const MAX_ACTIVE_MIN_PER_DAY = 460; // ~7.5h driving + sightseeing
    const MAX_STOPS_PER_DAY = 4;

    for (let i = 1; i < waypoints.length; i++) {
      const wp = waypoints[i];
      const leg = routeData.legs?.[i - 1] || { km: 0, min: 0 };
      const pInfo = wp?.id ? practical[wp.id] : null;
      const stopVisitMin = Number(pInfo?.visitMin) || 75;
      const stopDriveMin = Number(leg.min) || 0;
      const stopKm = Number(leg.km) || 0;

      const projectedTotal = currentDay.driveMin + currentDay.visitMin + stopDriveMin + stopVisitMin;
      if (
        currentDay.stops.length > 0 &&
        (projectedTotal > MAX_ACTIVE_MIN_PER_DAY || currentDay.stops.length >= MAX_STOPS_PER_DAY)
      ) {
        days.push(currentDay);
        currentDay = {
          day: days.length + 1,
          driveMin: 0,
          visitMin: 0,
          km: 0,
          stops: [],
        };
      }

      currentDay.driveMin += stopDriveMin;
      currentDay.visitMin += stopVisitMin;
      currentDay.km = Math.round((currentDay.km + stopKm) * 10) / 10;
      currentDay.stops.push({
        index: i,
        wp,
        leg,
        visitLabel: pInfo?.duration || "~1–1,5 ч",
        visitMin: stopVisitMin,
      });
    }
    if (currentDay.stops.length > 0) days.push(currentDay);
    return days;
  }

  let lastRenderedStepsArgs = null;

  function brrPlaceWord(n) {
    const lang = getActiveBrrLang();
    if (lang === "ru") {
      const m10 = n % 10, m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return "место";
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "места";
      return "мест";
    }
    if (lang === "be") {
      const m10 = n % 10, m100 = n % 100;
      if (m10 === 1 && m100 !== 11) return "месца";
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "месцы";
      return "месцаў";
    }
    if (lang === "pl") {
      const m10 = n % 10, m100 = n % 100;
      if (n === 1) return "miejsce";
      if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return "miejsca";
      return "miejsc";
    }
    return n === 1 ? (BRR_DICTS[lang]?.["месц"] || "place") : (BRR_DICTS[lang]?.["месц"] || "places");
  }

  function renderSteps(listEl, statsEl, routeData, waypoints, onOpenPlace) {
    lastRenderedStepsArgs = { listEl, statsEl, routeData, waypoints, onOpenPlace };
    const stopCount = Math.max(0, waypoints.length - 1);
    const startIsPlace = Boolean(waypoints[0]?.id);
    const totalPlaces = startIsPlace ? waypoints.length : stopCount;
    const days = routeData && stopCount ? buildDayItinerary(routeData, waypoints) : [];
    if (statsEl && routeData && stopCount) {
      const roadTag = routeData.source === "fallback" ? "~" : "";
      const daySuffix = days.length > 1 ? ` · ${days.length} ${brrTx("дн.")}` : "";
      const placesPart = startIsPlace
        ? `${totalPlaces} ${brrPlaceWord(totalPlaces)} (${brrTx("старт")} + ${stopCount} ${brrTx("ост.")})`
        : `${stopCount} ${brrTx("ост.")}`;
      statsEl.textContent = `${placesPart} · ${roadTag}${routeData.totalKm} ${brrTx("км")} · ~${formatDuration(routeData.totalMin)}${daySuffix}`;
    }
    if (!listEl || !routeData) return;

    const parent = listEl.parentElement;
    let tabsEl = parent?.querySelector("#brr-view-tabs");
    let daysBox = parent?.querySelector("#brr-days-view");
    let stepsToggleBtn = parent?.querySelector("#brr-steps-toggle");
    if (parent && !tabsEl) {
      tabsEl = document.createElement("div");
      tabsEl.id = "brr-view-tabs";
      tabsEl.className = "brr-view-tabs";
      parent.insertBefore(tabsEl, listEl);
    }
    if (parent && !stepsToggleBtn) {
      stepsToggleBtn = document.createElement("button");
      stepsToggleBtn.type = "button";
      stepsToggleBtn.id = "brr-steps-toggle";
      stepsToggleBtn.className = "brr-steps-toggle";
      stepsToggleBtn.hidden = true;
      listEl.insertAdjacentElement("afterend", stepsToggleBtn);
    }
    if (parent && !daysBox) {
      daysBox = document.createElement("div");
      daysBox.id = "brr-days-view";
      daysBox.className = "brr-days-view";
      daysBox.hidden = true;
      (stepsToggleBtn || listEl).insertAdjacentElement("afterend", daysBox);
    }

    const COLLAPSE_LIMIT = 4;
    const hasCollapsible = waypoints.length > COLLAPSE_LIMIT;
    let stepsExpanded = false;

    const syncStepsCollapse = () => {
      listEl.querySelectorAll(".brr-step-item").forEach((item, idx) => {
        item.classList.toggle("is-collapsed-step", hasCollapsible && !stepsExpanded && idx >= COLLAPSE_LIMIT);
      });
      if (stepsToggleBtn) {
        const showStepsList = !listEl.hidden;
        stepsToggleBtn.hidden = !hasCollapsible || !showStepsList;
        if (hasCollapsible) {
          const rest = waypoints.length - COLLAPSE_LIMIT;
          stepsToggleBtn.setAttribute("aria-expanded", String(stepsExpanded));
          stepsToggleBtn.textContent = stepsExpanded
            ? `${brrTx("Свернуть этапы")} ▴`
            : `${brrTx("Ещё")} ${rest} ${brrTx("эт.")} (${brrTx("все")} ${waypoints.length}) ▾`;
        }
      }
    };

    if (stepsToggleBtn) {
      stepsToggleBtn.onclick = () => {
        stepsExpanded = !stepsExpanded;
        syncStepsCollapse();
      };
    }

    listEl.replaceChildren();
    waypoints.forEach((wp, idx) => {
      const li = document.createElement("li");
      li.className = "brr-step-item";
      const leg = idx > 0 ? routeData.legs[idx - 1] : null;
      const badge = idx === 0 ? brrTx("Старт") : `${idx}`;
      const meta = leg
        ? `${leg.km} ${brrTx("км")} · ~${formatDuration(leg.min)}`
        : brrTx("Начальная точка");
      const btn = document.createElement(wp.id ? "button" : "div");
      if (wp.id) {
        btn.type = "button";
        btn.className = "brr-step-btn";
        btn.addEventListener("click", () => {
          if (typeof onOpenPlace === "function") onOpenPlace(wp.id);
        });
      } else {
        btn.className = "brr-step-btn is-static";
      }
      btn.innerHTML = `<span class="brr-step-tag ${idx === 0 ? "is-start" : ""}">${esc(badge)}</span><span class="brr-step-name">${esc(brrPlaceField(wp.name))}</span><span class="brr-step-meta">${esc(meta)}</span>`;
      li.appendChild(btn);
      listEl.appendChild(li);
    });

    if (tabsEl && daysBox) {
      if (!days.length) {
        tabsEl.hidden = true;
        daysBox.hidden = true;
        listEl.hidden = false;
        syncStepsCollapse();
        if (getActiveBrrLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(20);
        return;
      }
      tabsEl.hidden = false;
      const activeMode = tabsEl.dataset.mode === "days" ? "days" : "steps";
      tabsEl.innerHTML = `
        <button type="button" class="brr-view-tab ${activeMode === "steps" ? "is-active" : ""}" data-view="steps">${esc(brrTx("По этапам"))} (${waypoints.length})</button>
        <button type="button" class="brr-view-tab ${activeMode === "days" ? "is-active" : ""}" data-view="days">📅 ${esc(brrTx("По дням"))} (${days.length} ${esc(brrTx("дн."))})</button>
      `;

      daysBox.replaceChildren();
      days.forEach((d) => {
        const card = document.createElement("div");
        card.className = "brr-day-card";
        const head = document.createElement("div");
        head.className = "brr-day-head";
        head.innerHTML = `<strong>${esc(brrTx("День"))} ${d.day}</strong><span>🚗 ${Math.round(d.km)} ${esc(brrTx("км"))} (${esc(formatDuration(d.driveMin))}) · 🏛 ${esc(brrTx("осмотр"))} ~${esc(formatDuration(d.visitMin))}</span>`;
        card.appendChild(head);

        const list = document.createElement("div");
        list.className = "brr-day-stops";
        d.stops.forEach((st) => {
          const itemBtn = document.createElement(st.wp.id ? "button" : "div");
          if (st.wp.id) {
            itemBtn.type = "button";
            itemBtn.className = "brr-step-btn";
            itemBtn.addEventListener("click", () => {
              if (typeof onOpenPlace === "function") onOpenPlace(st.wp.id);
            });
          } else {
            itemBtn.className = "brr-step-btn is-static";
          }
          const visitText = getActiveBrrLang() === "ru" ? st.visitLabel : st.visitLabel.replace(/ч/g, brrTx("ч")).replace(/мин/g, brrTx("мин"));
          itemBtn.innerHTML = `<span class="brr-step-tag">${st.index}</span><span class="brr-step-name">${esc(brrPlaceField(st.wp.name))}</span><span class="brr-step-meta">🚗 ${esc(formatDuration(st.leg.min))} · ⏱ ${esc(visitText)}</span>`;
          list.appendChild(itemBtn);
        });
        card.appendChild(list);
        daysBox.appendChild(card);
      });

      const applyView = (mode) => {
        tabsEl.dataset.mode = mode;
        const showDays = mode === "days";
        listEl.hidden = showDays;
        daysBox.hidden = !showDays;
        tabsEl.querySelectorAll(".brr-view-tab").forEach((b) => {
          b.classList.toggle("is-active", b.dataset.view === mode);
        });
        syncStepsCollapse();
      };

      applyView(activeMode);
      tabsEl.querySelectorAll(".brr-view-tab").forEach((b) => {
        b.addEventListener("click", () => applyView(b.dataset.view || "steps"));
      });
    } else {
      syncStepsCollapse();
    }
    if (getActiveBrrLang() !== "ru") window.__belarusI18n?.scheduleTranslate?.(20);
  }

  const refreshRenderedStepsLocale = () => {
    if (!lastRenderedStepsArgs || !lastRenderedStepsArgs.listEl?.isConnected) return;
    const { listEl, statsEl, routeData, waypoints, onOpenPlace } = lastRenderedStepsArgs;
    renderSteps(listEl, statsEl, routeData, waypoints, onOpenPlace);
  };
  window.addEventListener("belarus:language-changed", refreshRenderedStepsLocale);
  window.addEventListener("belarus:language-applied", refreshRenderedStepsLocale);

  window.BelarusRoadRouter = {
    formatDuration,
    getRealRoute,
    buildDayItinerary,
    drawOnYandex,
    clearGoogleRoute,
    drawOnGoogle,
    mountLeafletMap,
    hasLeafletMap,
    clearLeafletRoute,
    drawOnLeaflet,
    drawOnOfflineSvg,
    renderSteps,
  };
})();
