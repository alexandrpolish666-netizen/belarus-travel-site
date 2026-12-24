(() => {
  "use strict";

  const CACHE_PREFIX = "belarus-osrm-route-v1:";
  const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  // Подключаем Leaflet через CDN unpkg.com (с резервом jsdelivr)
  const LEAFLET_CDNS = [
    {
      css: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
      js: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
    },
    {
      css: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css",
      js: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js",
    },
  ];

  let leafletPromise = null;
  let leafletMap = null;
  let leafletRouteGroup = null;
  let leafletMarkersGroup = null;
  const leafletPlaceEntries = new Map();
  let leafletVisitedSet = new Set();
  let leafletVisibleIds = null;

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
      "месц": "luoghi",
      "дн.": "gg.",
      Старт: "Partenza",
      старт: "partenza",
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
      "месц": "Orte",
      "дн.": "Tage",
      Старт: "Start",
      старт: "Start",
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
      "месц": "lieux",
      "дн.": "j.",
      Старт: "Départ",
      старт: "départ",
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
      "месц": "lugares",
      "дн.": "días",
      Старт: "Inicio",
      старт: "inicio",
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
  };

  function getActiveBrrLang() {
    try {
      const code =
        window.__belarusI18n?.getLanguage?.() ||
        document.documentElement?.lang ||
        "ru";
      const clean = String(code || "ru").trim() || "ru";
      return clean.split("-")[0].toLowerCase() === "uk" ? "ru" : clean;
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
    return lang === "en" && BRR_DICTS.en?.[clean] ? BRR_DICTS.en[clean] : clean;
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

    const shortSnippet = (raw, maxLen = 96) => {
      const s = String(raw ?? "").replace(/\s+/g, " ").trim();
      return s.length > maxLen ? `${s.slice(0, maxLen - 1).trimEnd()}…` : s;
    };
    const lookupPlace = (id) => {
      if (!id) return null;
      const entry = leafletPlaceEntries.get(id);
      if (entry?.place) return entry.place;
      try {
        return window.__belarusAtlasData?.getPlace?.(id) || null;
      } catch {
        return null;
      }
    };
    const lookupPhoto = (id) => {
      if (!id) return "";
      try {
        const raw = String(window.__belarusAtlasData?.getPhotoUrl?.(id, 420) || "");
        return /^(?:https?:\/\/|\.\/|\/(?!\/))/i.test(raw) ? raw : "";
      } catch {
        return "";
      }
    };

    waypoints.forEach((wp, idx) => {
      if (!wp || !Array.isArray(wp.coords)) return;
      const role = idx === 0 ? "start" : idx === waypoints.length - 1 ? "end" : "mid";
      const label = idx === 0 ? brrTx("С") : String(idx);
      const wpName = brrPlaceField(wp.name);
      const safeId = wp.id && /^[a-z0-9-]+$/i.test(String(wp.id)) ? String(wp.id) : "";
      const place = safeId ? lookupPlace(safeId) : null;
      const photoUrl = safeId ? lookupPhoto(safeId) : "";
      const leg = idx > 0 ? routeData.legs[idx - 1] : null;
      const roleTitle = idx === 0 ? brrTx("Старт маршрута") : `${brrTx("Остановка")} ${idx}`;
      const legSummary = leg
        ? `${leg.km} ${brrTx("км")} · ~${formatDuration(leg.min)}`
        : brrTx("Начальная точка путешествия");
      const metaLine = place
        ? `${brrPlaceField(place.town)} · ${brrPlaceField(place.kind)}`
        : legSummary;
      const factLine = place ? shortSnippet(brrPlaceField(place.fact), 90) : "";
      const hintHtml = `<div class="map-popup brr-popup-square brr-ymap-hint brr-ymap-hint-square brr-ymap-card">${photoUrl ? `<img class="brr-ymap-hint-img" src="${esc(photoUrl)}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ""}<strong>${esc(wpName)}</strong><p class="map-popover-meta">${esc(metaLine)}</p><p class="map-popover-leg">${esc(roleTitle)} · ${esc(legSummary)}</p>${factLine ? `<p class="map-popover-fact">${esc(factLine)}</p>` : ""}${safeId ? `<span class="map-popup-action" role="presentation">${esc(brrTx("Подробнее"))}</span>` : ""}</div>`;
      const balloonHtml = `<div class="map-popup brr-popup-square brr-ymap-card brr-ymap-balloon">${photoUrl ? `<img src="${esc(photoUrl)}" alt="" referrerpolicy="no-referrer" onerror="this.style.display='none'">` : ""}<strong>${esc(wpName)}</strong><p class="map-popover-meta">${esc(metaLine)}</p><p class="map-popover-leg">${esc(roleTitle)} · ${esc(legSummary)}</p>${factLine ? `<p class="map-popover-fact">${esc(factLine)}</p>` : ""}${safeId ? `<button class="map-popup-action" type="button" onclick="showPlaceDetails('${esc(safeId)}')">${esc(brrTx("Подробнее"))}</button>` : ""}</div>`;
      const mark = new window.ymaps.Placemark(
        wp.coords,
        {
          hintContent: hintHtml,
          balloonContentHeader: "",
          balloonContentBody: balloonHtml,
        },
        {
          iconLayout: "default#image",
          iconImageHref: makeBadgeSvgDataUrl(label, role),
          iconImageSize: [32, 32],
          iconImageOffset: [-16, -16],
          openBalloonOnClick: true,
          openHintOnHover: true,
          hintFitPane: true,
          balloonPanelMaxMapArea: 0,
          balloonMaxWidth: 252,
          balloonMaxHeight: 360,
          balloonAutoPan: true,
          balloonAutoPanMargin: [42, 24, 24, 24],
          hideIconOnBalloonOpen: false,
          zIndex: 250 + idx,
        }
      );
      mark.events.add("balloonopen", () => {
        try {
          const sz = ymap.container?.getSize?.() || [600, 500];
          const curZ = Number(ymap.getZoom?.() ?? 7);
          if (sz[1] < 480 && curZ > 6) {
            ymap.setZoom(Math.max(5, curZ - 1), { duration: 220, checkZoomRange: true });
          }
          setTimeout(() => {
            try { mark.balloon?.autoPan?.(); } catch {}
          }, 260);
        } catch {}
      });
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
    if (window.L) return Promise.resolve(window.L);
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      return new Promise((resolve, reject) => {
        if (window.L) {
          resolve(window.L);
          return;
        }
        existing.addEventListener(
          "load",
          () => (window.L ? resolve(window.L) : reject(new Error("Leaflet missing"))),
          { once: true }
        );
        existing.addEventListener("error", () => reject(new Error("JS load failed")), { once: true });
      });
    }
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.crossOrigin = "anonymous";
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

  function destroyLeafletMap() {
    leafletPlaceEntries.clear();
    leafletRouteGroup = null;
    leafletMarkersGroup = null;
    if (leafletMap) {
      try {
        leafletMap.remove();
      } catch {
        // ignore
      }
      leafletMap = null;
    }
  }

  function applyMarkerEntryState(entry) {
    if (!entry || !leafletMarkersGroup) return;
    const isVisible = !leafletVisibleIds || leafletVisibleIds.has(entry.place.id);
    const isVisited = leafletVisitedSet.has(entry.place.id);
    if (isVisible) {
      if (!leafletMarkersGroup.hasLayer(entry.marker)) {
        leafletMarkersGroup.addLayer(entry.marker);
      }
      const el = entry.marker.getElement?.();
      if (el) el.classList.toggle("is-visited", isVisited);
    } else {
      try {
        entry.marker.closePopup?.();
      } catch {
        // ignore
      }
      if (leafletMarkersGroup.hasLayer(entry.marker)) {
        leafletMarkersGroup.removeLayer(entry.marker);
      }
    }
  }

  // Фильтрация маркеров по выбранной области / избранному / статусу посещения
  function syncLeafletMarkers(visibleIds, options = {}) {
    if (Array.isArray(options.visitedIds)) {
      leafletVisitedSet = new Set(options.visitedIds);
    }
    if (visibleIds === null) {
      leafletVisibleIds = null;
    } else if (visibleIds instanceof Set) {
      leafletVisibleIds = new Set(visibleIds);
    } else if (Array.isArray(visibleIds)) {
      leafletVisibleIds = new Set(visibleIds);
    }
    if (!leafletMap || !leafletMarkersGroup || !window.L) return 0;

    let visibleCount = 0;
    const visibleCoords = [];
    leafletPlaceEntries.forEach((entry) => {
      applyMarkerEntryState(entry);
      const isVisible = !leafletVisibleIds || leafletVisibleIds.has(entry.place.id);
      if (isVisible) {
        visibleCount += 1;
        visibleCoords.push(entry.coords);
      }
    });

    if (options.fitToVisible && visibleCoords.length > 0) {
      try {
        leafletMap.invalidateSize();
        if (options.fitToAll || !leafletVisibleIds) {
          leafletMap.setView([53.68, 27.6], 7, { animate: true });
        } else if (visibleCoords.length === 1) {
          leafletMap.setView(visibleCoords[0], 12, { animate: true });
        } else {
          leafletMap.fitBounds(window.L.latLngBounds(visibleCoords), {
            padding: [44, 44],
            maxZoom: 10,
          });
        }
      } catch {
        // ignore bounds error
      }
    }
    return visibleCount;
  }

  // Центрирование карты Leaflet на выбранном памятнике и открытие его попапа
  function focusLeafletPlace(placeId, zoom = 13) {
    if (!hasLeafletMap() || !placeId) return false;
    const entry = leafletPlaceEntries.get(placeId);
    if (!entry) return false;
    if (leafletMarkersGroup && !leafletMarkersGroup.hasLayer(entry.marker)) {
      leafletMarkersGroup.addLayer(entry.marker);
    }
    try {
      leafletMap.invalidateSize();
      leafletMap.setView(entry.coords, zoom, { animate: true });
      entry.marker.openPopup();
      return true;
    } catch {
      return false;
    }
  }

  async function mountLeafletMap(hostEl, places, coordinates, photoUrlFn, onOpenPlace, options = {}) {
    if (!hostEl) return false;
    if (leafletMap && hostEl.classList.contains("brr-leaflet-ready")) {
      if (Array.isArray(options.visitedIds) || options.visibleIds !== undefined) {
        syncLeafletMarkers(options.visibleIds ?? null, { visitedIds: options.visitedIds });
      }
      return true;
    }
    try {
      const L = await ensureLeaflet();
      destroyLeafletMap();
      hostEl.replaceChildren();
      hostEl.classList.add("brr-leaflet-map", "brr-google-tiles", "brr-leaflet-ready");

      if (!document.getElementById("brr-no-attr-flag-style")) {
        const st = document.createElement("style");
        st.id = "brr-no-attr-flag-style";
        st.textContent = ".leaflet-attribution-flag,.leaflet-control-attribution svg{display:none!important}";
        document.head.appendChild(st);
      }

      if (Array.isArray(options.visitedIds)) {
        leafletVisitedSet = new Set(options.visitedIds);
      }
      if (options.visibleIds instanceof Set || Array.isArray(options.visibleIds)) {
        leafletVisibleIds = new Set(options.visibleIds);
      } else if (options.visibleIds === null) {
        leafletVisibleIds = null;
      }

      leafletMap = L.map(hostEl, {
        center: [53.68, 27.6],
        zoom: 7,
        minZoom: 5,
        maxZoom: 19,
        scrollWheelZoom: true,
        attributionControl: false,
      });

      L.control.attribution({ prefix: false }).addTo(leafletMap);

      // Подключаем слой тайлов Google Maps без API-ключа и биллинга
      L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
        attribution: "&copy; Google Maps",
        maxZoom: 19,
      }).addTo(leafletMap);

      leafletMarkersGroup = L.layerGroup().addTo(leafletMap);
      leafletRouteGroup = L.layerGroup().addTo(leafletMap);

      let pinnedMarker = null;
      let hoverCloseTimer = 0;
      let suppressHoverCloseUntil = 0;
      let autoZoomedForPopup = false;
      const clearHoverTimer = () => {
        if (hoverCloseTimer) {
          clearTimeout(hoverCloseTimer);
          hoverCloseTimer = 0;
        }
      };
      const scheduleHoverClose = (marker) => {
        clearHoverTimer();
        const waitMs = Math.max(220, suppressHoverCloseUntil - Date.now());
        hoverCloseTimer = setTimeout(() => {
          if (pinnedMarker !== marker && Date.now() >= suppressHoverCloseUntil) {
            marker.closePopup?.();
          }
        }, waitMs);
      };
      const ensurePopupVisible = (marker, allowZoomOut = true) => {
        if (!leafletMap || !marker?.isPopupOpen?.()) return;
        const mapEl = leafletMap.getContainer?.();
        const popEl = marker.getPopup?.()?.getElement?.();
        if (!mapEl || !popEl) return;

        const mapRect = mapEl.getBoundingClientRect();
        const popRect = popEl.getBoundingClientRect();
        if (!mapRect.width || !mapRect.height || !popRect.width || !popRect.height) return;

        const padTop = 14;
        const padBottom = 16;
        const padX = 14;
        const overTop = mapRect.top + padTop - popRect.top;
        const overBottom = popRect.bottom - (mapRect.bottom - padBottom);
        const overLeft = mapRect.left + padX - popRect.left;
        const overRight = popRect.right - (mapRect.right - padX);
        if (overTop <= 1 && overBottom <= 1 && overLeft <= 1 && overRight <= 1) return;

        suppressHoverCloseUntil = Date.now() + 550;
        const curZoom = Number(leafletMap.getZoom?.() ?? 7);
        const minZoom = Number(leafletMap.getMinZoom?.() ?? 5);
        const tallCard =
          popRect.height + 52 > mapRect.height * 0.72 ||
          popRect.width + 36 > mapRect.width * 0.78;
        const shouldZoomOut =
          allowZoomOut &&
          !autoZoomedForPopup &&
          curZoom > minZoom &&
          (tallCard || overTop > 28);

        if (shouldZoomOut) {
          autoZoomedForPopup = true;
          const targetZoom = Math.max(minZoom, curZoom - 1);
          try {
            const pt = leafletMap.project(marker.getLatLng(), targetZoom);
            const yShift = Math.min(mapRect.height * 0.34, Math.max(64, popRect.height * 0.52));
            const newCenter = leafletMap.unproject(pt.subtract([0, yShift]), targetZoom);
            leafletMap.setView(newCenter, targetZoom, { animate: true, duration: 0.28 });
            return;
          } catch {
            // fall through to panBy
          }
        }

        let dx = 0;
        let dy = 0;
        if (overTop > 0) dy = -Math.ceil(overTop);
        else if (overBottom > 0) dy = Math.ceil(overBottom);
        if (overLeft > 0) dx = -Math.ceil(overLeft);
        else if (overRight > 0) dx = Math.ceil(overRight);
        if (dx !== 0 || dy !== 0) {
          try {
            leafletMap.panBy([dx, dy], { animate: true, duration: 0.24 });
          } catch {
            // ignore
          }
        }
      };
      const wireHoverPopupBehavior = (marker, populateFn) => {
        marker.on("mouseover", () => {
          if (pinnedMarker && pinnedMarker !== marker) return;
          clearHoverTimer();
          if (!marker.isPopupOpen?.()) {
            marker.openPopup();
          }
        });
        marker.on("mouseout", () => {
          if (pinnedMarker === marker) return;
          scheduleHoverClose(marker);
        });
        marker.on("click", () => {
          clearHoverTimer();
          if (pinnedMarker === marker) {
            pinnedMarker = null;
            marker.closePopup?.();
          } else {
            pinnedMarker = marker;
            autoZoomedForPopup = false;
            if (!marker.isPopupOpen?.()) marker.openPopup();
            requestAnimationFrame(() => ensurePopupVisible(marker, true));
          }
        });
        marker.on("popupopen", () => {
          populateFn();
          const popEl = marker.getPopup?.()?.getElement?.();
          if (popEl && !popEl.dataset.brrHoverBound) {
            popEl.dataset.brrHoverBound = "1";
            popEl.addEventListener("pointerenter", () => {
              clearHoverTimer();
            });
            popEl.addEventListener("pointerleave", () => {
              if (pinnedMarker !== marker) scheduleHoverClose(marker);
            });
          }
          const img = popEl?.querySelector?.("img");
          if (img && !img.complete) {
            img.addEventListener("load", () => {
              try { marker.getPopup?.()?.update?.(); } catch {}
              ensurePopupVisible(marker, false);
            }, { once: true });
          }
          requestAnimationFrame(() => ensurePopupVisible(marker, true));
        });
        marker.on("popupclose", () => {
          if (pinnedMarker === marker) pinnedMarker = null;
          autoZoomedForPopup = false;
        });
      };

      leafletMap.on("click", () => {
        pinnedMarker = null;
        autoZoomedForPopup = false;
      });

      (places || []).forEach((p) => {
        const c = coordinates[p.id];
        if (!c) return;
        const pName = brrPlaceField(p.name);
        const isVisited = leafletVisitedSet.has(p.id);
        const icon = L.divIcon({
          className: `brr-place-pin${isVisited ? " is-visited" : ""}`,
          html: `<span title="${esc(pName)}">${esc(p.icon || "✦")}</span>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });
        const shortSnippet = (raw, maxLen = 84) => {
          const s = String(raw ?? "").replace(/\s+/g, " ").trim();
          return s.length > maxLen ? `${s.slice(0, maxLen - 1).trimEnd()}…` : s;
        };
        const rawPhotoUrl = typeof photoUrlFn === "function" ? String(photoUrlFn(p.id) || "") : "";
        const photoUrl = /^(?:https?:\/\/|\.\/|\/(?!\/))/i.test(rawPhotoUrl) ? rawPhotoUrl : "";
        const popupEl = document.createElement("div");
        popupEl.className = "map-popup brr-popup brr-popup-square";
        const populatePopup = () => {
          const curName = brrPlaceField(p.name);
          const curTown = brrPlaceField(p.town);
          const curKind = brrPlaceField(p.kind);
          const curFact = shortSnippet(brrPlaceField(p.fact), 90);
          popupEl.innerHTML = `${photoUrl ? `<img src="${esc(photoUrl)}" alt="${esc(curName)}" referrerpolicy="no-referrer" loading="eager">` : ""}<strong>${esc(curName)}</strong><p class="map-popover-meta">${esc(curTown)} · ${esc(curKind)}</p><p class="map-popover-fact">${esc(curFact)}</p><button class="map-popup-action" type="button">${esc(brrTx("Подробнее"))}</button>`;
          popupEl.querySelector("img")?.addEventListener("error", (ev) => {
            if (ev.currentTarget) ev.currentTarget.style.display = "none";
          }, { once: true });
          popupEl.querySelector("button")?.addEventListener("click", (ev) => {
            ev.stopPropagation();
            pinnedMarker = null;
            marker.closePopup?.();
            if (typeof onOpenPlace === "function") onOpenPlace(p.id);
          });
        };
        populatePopup();
        const latLng = [c[1], c[0]];
        const marker = L.marker(latLng, { icon })
          .bindPopup(popupEl, {
            maxWidth: 252,
            minWidth: 224,
            autoPan: false,
            closeOnClick: true,
            className: "brr-popup-wrap brr-popup-square-wrap",
            autoPanPadding: [16, 16],
          });
        wireHoverPopupBehavior(marker, populatePopup);

        const entry = { place: p, marker, coords: latLng, photoUrl, populatePopup };
        leafletPlaceEntries.set(p.id, entry);
        applyMarkerEntryState(entry);
      });

      leafletMap.__wireHoverPopup = wireHoverPopupBehavior;
      leafletMap.__clearPinnedMarker = () => { pinnedMarker = null; };

      setTimeout(() => {
        try {
          leafletMap?.invalidateSize();
        } catch {
          // ignore
        }
      }, 150);

      return true;
    } catch {
      destroyLeafletMap();
      return false;
    }
  }

  function hasLeafletMap() {
    return Boolean(leafletMap && window.L && leafletRouteGroup);
  }

  let lastDrawnLeafletRouteArgs = null;

  function clearLeafletRoute() {
    lastDrawnLeafletRouteArgs = null;
    if (leafletRouteGroup) leafletRouteGroup.clearLayers();
  }

  function drawOnLeaflet(routeData, waypoints, onOpenPlace, { skipFit = false } = {}) {
    if (!hasLeafletMap() || !routeData || !routeData.path || routeData.path.length < 2) {
      return false;
    }
    lastDrawnLeafletRouteArgs = { routeData, waypoints, onOpenPlace };
    const L = window.L;
    leafletMap.invalidateSize();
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

    const shortTip = (raw, maxLen = 84) => {
      const s = String(raw ?? "").replace(/\s+/g, " ").trim();
      return s.length > maxLen ? `${s.slice(0, maxLen - 1).trimEnd()}…` : s;
    };

    waypoints.forEach((wp, idx) => {
      if (!wp || !Array.isArray(wp.coords)) return;
      const roleClass =
        idx === 0 ? "is-start" : idx === waypoints.length - 1 ? "is-end" : "is-mid";
      const label = idx === 0 ? brrTx("С") : String(idx);
      const wpName = brrPlaceField(wp.name);
      const leg = idx > 0 ? routeData.legs[idx - 1] : null;
      const entry = wp.id ? leafletPlaceEntries.get(wp.id) : null;
      const place = entry?.place || (wp.id ? window.__belarusAtlasData?.getPlace?.(wp.id) : null);
      const photoUrl =
        entry?.photoUrl ||
        (wp.id ? String(window.__belarusAtlasData?.getPhotoUrl?.(wp.id, 420) || "") : "");
      const safePhoto = /^(?:https?:\/\/|\.\/|\/(?!\/))/i.test(photoUrl) ? photoUrl : "";
      const roleLabel = idx === 0 ? brrTx("Старт маршрута") : `${brrTx("Остановка")} ${idx}`;
      const legInfo = leg
        ? `${leg.km} ${brrTx("км")} · ~${formatDuration(leg.min)}`
        : brrTx("Начальная точка");
      const icon = L.divIcon({
        className: `brr-stop-badge ${roleClass}`,
        html: `<span>${esc(label)}</span>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      const popupEl = document.createElement("div");
      popupEl.className = "map-popup brr-popup brr-popup-square";
      const fillPopup = () => {
        const curName = brrPlaceField(wp.name);
        const curMeta = place
          ? `${brrPlaceField(place.town)} · ${brrPlaceField(place.kind)}`
          : legInfo;
        const curFact = place ? shortTip(brrPlaceField(place.fact), 90) : "";
        popupEl.innerHTML = `${safePhoto ? `<img src="${esc(safePhoto)}" alt="${esc(curName)}" referrerpolicy="no-referrer" loading="eager">` : ""}<strong>${esc(curName)}</strong><p class="map-popover-meta">${esc(curMeta)}</p><p class="map-popover-leg">${esc(roleLabel)} · ${esc(legInfo)}</p>${curFact ? `<p class="map-popover-fact">${esc(curFact)}</p>` : ""}${wp.id ? `<button class="map-popup-action" type="button">${esc(brrTx("Подробнее"))}</button>` : ""}`;
        popupEl.querySelector("img")?.addEventListener("error", (ev) => {
          if (ev.currentTarget) ev.currentTarget.style.display = "none";
        }, { once: true });
        popupEl.querySelector("button")?.addEventListener("click", (ev) => {
          ev.stopPropagation();
          leafletMap.__clearPinnedMarker?.();
          marker.closePopup?.();
          if (typeof onOpenPlace === "function") onOpenPlace(wp.id);
        });
      };
      fillPopup();
      const marker = L.marker(wp.coords, { icon, zIndexOffset: 500 + idx })
        .bindPopup(popupEl, {
          maxWidth: 252,
          minWidth: 224,
          autoPan: false,
          closeOnClick: true,
          className: "brr-popup-wrap brr-popup-square-wrap",
          autoPanPadding: [16, 16],
        })
        .addTo(leafletRouteGroup);
      if (typeof leafletMap.__wireHoverPopup === "function") {
        leafletMap.__wireHoverPopup(marker, fillPopup);
      } else {
        marker.on("popupopen", fillPopup);
      }
    });

    if (!skipFit) {
      try {
        leafletMap.fitBounds(core.getBounds(), { padding: [36, 36], maxZoom: 12 });
      } catch {
        // ignore
      }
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

  function refreshLeafletMarkersLocale() {
    if (!hasLeafletMap()) return;
    leafletPlaceEntries.forEach((entry) => {
      try {
        const pName = brrPlaceField(entry.place.name);
        if (typeof entry.populatePopup === "function") entry.populatePopup();
        if (entry.marker.getTooltip?.()) {
          entry.marker.setTooltipContent(pName);
        }
        const el = entry.marker.getElement?.();
        const span = el?.querySelector?.("span");
        if (span) span.title = pName;
      } catch {}
    });
    if (lastDrawnLeafletRouteArgs) {
      const { routeData, waypoints, onOpenPlace } = lastDrawnLeafletRouteArgs;
      drawOnLeaflet(routeData, waypoints, onOpenPlace, { skipFit: true });
    }
  }

  const warmedBrrLangs = new Set();
  async function warmBrrLanguage(lang) {
    const cleanLang = String(lang || getActiveBrrLang() || "ru").trim();
    if (!cleanLang || cleanLang === "ru") return;
    if (warmedBrrLangs.has(cleanLang)) return;
    const txBatch = window.__belarusI18n?.translateTextsAsync;
    if (typeof txBatch !== "function") return;
    warmedBrrLangs.add(cleanLang);
    try {
      const dictKeys = BRR_DICTS[cleanLang] ? [] : Object.keys(BRR_DICTS.en || {});
      const extraUnitKeys = ["место", "места", "мест", "0 остановок · выберите точки", "Моё местоположение", "Старт"];
      const placesList = window.__belarusGuideHelpers?.getAllPlaces?.() || [];
      const placeNames = placesList.map((p) => p?.name).filter(Boolean);
      const keys = Array.from(new Set([...dictKeys, ...extraUnitKeys, ...placeNames]));
      if (keys.length) {
        await txBatch(keys, cleanLang);
      }
      if (getActiveBrrLang() === cleanLang) {
        refreshLeafletMarkersLocale();
        if (lastRenderedStepsArgs && lastRenderedStepsArgs.listEl?.isConnected) {
          const { listEl, statsEl, routeData, waypoints, onOpenPlace } = lastRenderedStepsArgs;
          renderSteps(listEl, statsEl, routeData, waypoints, onOpenPlace);
        }
      }
    } catch {
      warmedBrrLangs.delete(cleanLang);
    }
  }

  const refreshRenderedStepsLocale = () => {
    const lang = getActiveBrrLang();
    void warmBrrLanguage(lang);
    refreshLeafletMarkersLocale();
    if (!lastRenderedStepsArgs || !lastRenderedStepsArgs.listEl?.isConnected) return;
    const { listEl, statsEl, routeData, waypoints, onOpenPlace } = lastRenderedStepsArgs;
    renderSteps(listEl, statsEl, routeData, waypoints, onOpenPlace);
  };
  window.addEventListener("belarus:language-changed", refreshRenderedStepsLocale);
  window.addEventListener("belarus:language-applied", refreshRenderedStepsLocale);
  setTimeout(() => { void warmBrrLanguage(getActiveBrrLang()); }, 300);

  window.BelarusRoadRouter = {
    formatDuration,
    getRealRoute,
    buildDayItinerary,
    drawOnYandex,
    mountLeafletMap,
    destroyLeafletMap,
    syncLeafletMarkers,
    focusLeafletPlace,
    hasLeafletMap,
    clearLeafletRoute,
    drawOnLeaflet,
    drawOnOfflineSvg,
    renderSteps,
  };
})();
