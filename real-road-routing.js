(() => {
  "use strict";

  const CACHE_PREFIX = "belarus-osrm-route-v1:";
  const CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
  const prewarmedMapPhotos = (window.__prewarmedMapImages = window.__prewarmedMapImages || new Map());
  function prewarmPopupPhoto(url) {
    const safe = String(url || "").trim();
    if (!safe || !/^(?:https?:\/\/|\.\/|\/(?!\/)|photos\/)/i.test(safe) || prewarmedMapPhotos.has(safe)) return;
    const img = new Image();
    img.decoding = "async";
    img.fetchPriority = "low";
    img.referrerPolicy = "no-referrer";
    img.src = safe;
    prewarmedMapPhotos.set(safe, img);
    if (typeof img.decode === "function") img.decode().catch(() => {});
  }
  // Локальная копия Leaflet 1.9.4 (без блокировок CDN и CORS) + резервные CDN
  const LEAFLET_CDNS = [
    {
      css: "vendor/leaflet/leaflet.css?v=1.9.4",
      js: "vendor/leaflet/leaflet.js?v=1.9.4",
      local: true,
    },
    {
      css: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.css",
      js: "https://cdn.jsdelivr.net/npm/leaflet@1.9.4/dist/leaflet.js",
    },
    {
      css: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css",
      js: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js",
    },
    {
      css: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css",
      js: "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js",
    },
  ];

  const MAPLIBRE_CDNS = [
    {
      css: "vendor/maplibre/maplibre-gl.css?v=4.7.1",
      js: "vendor/maplibre/maplibre-gl.js?v=4.7.1",
      plugin: "vendor/maplibre/leaflet-maplibre-gl.js?v=0.0.22",
      local: true,
    },
    {
      css: "https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css",
      js: "https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js",
      plugin: "https://cdn.jsdelivr.net/npm/@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js",
    },
    {
      css: "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css",
      js: "https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js",
      plugin: "https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.0.22/leaflet-maplibre-gl.js",
    },
  ];
  const OPENFREEMAP_STYLE_URL = "https://tiles.openfreemap.org/styles/bright";

  let leafletPromise = null;
  let maplibrePromise = null;
  let openFreeMapStyleCache = null;
  let leafletMountToken = 0;
  let leafletMap = null;
  let leafletResizeObserver = null;
  let leafletVectorLayer = null;
  let leafletRouteGroup = null;
  let leafletMarkersGroup = null;
  const leafletPlaceEntries = new Map();
  let leafletVisitedSet = new Set();
  let leafletVisibleIds = null;

  // Состояние официальной Google Maps JavaScript API
  const GMP_ATTRIBUTION_IDS = ["gmp_mcp_codeassist_v1_aistudio"];
  let gmapConfigPromise = null;
  let gmapApiPromise = null;
  let gmapLoadedLang = "";
  let gmapInstance = null;
  let gmapInfoWindow = null;
  let gmapCoreLib = null;
  let gmapMapsLib = null;
  let gmapMarkerLib = null;
  let gmapHostEl = null;
  let gmapPinnedKey = "";
  let gmapHoverCloseTimer = 0;
  let gmapActiveContentKey = "";
  let gmapVisitedSet = new Set();
  let gmapVisibleIds = null;
  let gmapLastRouteArgs = null;
  let gmapRouteOverlays = [];
  const gmapPlaceEntries = new Map();
  const gmapRouteMarkers = [];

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

  function applyMapPopupZoomVars(hostEl, rawZoom) {
    const el = hostEl || document.getElementById("belarus-map");
    if (!el) return;
    const z = Number.isFinite(Number(rawZoom)) ? Number(rawZoom) : 7;
    const h = el.clientHeight || 480;
    const hCap = Math.max(0.76, Math.min(1, (h - 40) / 360));
    const t = Math.max(0, Math.min(1, (z - 5) / 9));
    const lerp = (a, b) => +(a + (b - a) * t * hCap).toFixed(1);
    el.style.setProperty("--brr-pop-w", `${lerp(164, 244)}px`);
    el.style.setProperty("--brr-pop-img-h", `${lerp(60, 112)}px`);
    el.style.setProperty("--brr-pop-pad", `${lerp(6, 10)}px`);
    el.style.setProperty("--brr-pop-radius", `${lerp(11, 15)}px`);
    el.style.setProperty("--brr-pop-img-r", `${lerp(7, 10)}px`);
    el.style.setProperty("--brr-pop-title", `${lerp(12.5, 16)}px`);
    el.style.setProperty("--brr-pop-meta", `${lerp(9.5, 11.5)}px`);
    el.style.setProperty("--brr-pop-fact", `${lerp(10, 12)}px`);
    el.style.setProperty("--brr-pop-btn-h", `${lerp(27, 38)}px`);
    el.style.setProperty("--brr-pop-btn-fs", `${lerp(11, 13)}px`);
    el.style.setProperty("--brr-pop-close", `${lerp(20, 26)}px`);
    el.style.setProperty("--brr-pop-close-off", `${lerp(10, 13)}px`);
    el.style.setProperty("--brr-pop-fact-lines", z < 7.5 ? "1" : z < 11 ? "2" : "3");
    el.dataset.brrZoomLevel = String(Math.round(z));
  }

  function getYandexHoverState(ymap, hostEl) {
    if (!ymap) return null;
    const container = hostEl || document.getElementById("belarus-map");
    if (!ymap.__brrHoverState) {
      const state = {
        pinned: null,
        active: null,
        hoveredBalloon: false,
        closeTimer: 0,
        mapClickBound: false,
        zoomBound: false,
        clearTimer() {
          if (state.closeTimer) {
            clearTimeout(state.closeTimer);
            state.closeTimer = 0;
          }
        },
        scheduleClose(mk) {
          state.clearTimer();
          state.closeTimer = setTimeout(() => {
            if (state.pinned !== mk && !state.hoveredBalloon) {
              try {
                if (mk?.balloon?.isOpen?.()) mk.balloon.close();
              } catch {}
            }
          }, 280);
        },
      };
      if (!state.mapClickBound && ymap.events?.add) {
        state.mapClickBound = true;
        ymap.events.add("click", () => {
          state.clearTimer();
          state.pinned = null;
          state.active = null;
          state.hoveredBalloon = false;
        });
      }
      if (!state.zoomBound && ymap.events?.add) {
        state.zoomBound = true;
        const syncYmZoom = () => {
          try {
            applyMapPopupZoomVars(container, ymap.getZoom?.() ?? 7);
          } catch {}
        };
        syncYmZoom();
        ymap.events.add("boundschange", syncYmZoom);
        ymap.events.add("sizechange", syncYmZoom);
      }
      ymap.__brrHoverState = state;
    }
    try {
      applyMapPopupZoomVars(container, ymap.getZoom?.() ?? 7);
    } catch {}
    return ymap.__brrHoverState;
  }

  function bindYandexHoverBalloon(ymap, mark, hostEl) {
    const state = getYandexHoverState(ymap, hostEl);
    if (!state || !mark?.events?.add) return;
    const container = hostEl || document.getElementById("belarus-map");

    mark.events.add("mouseenter", () => {
      state.clearTimer();
      state.active = mark;
      state.hoveredBalloon = false;
      if (state.pinned && state.pinned !== mark) {
        state.pinned = null;
      }
      try {
        if (!mark.balloon?.isOpen?.()) {
          mark.balloon?.open?.();
        }
      } catch {}
    });

    mark.events.add("mouseleave", () => {
      if (state.pinned === mark) return;
      state.scheduleClose(mark);
    });

    mark.events.add("click", () => {
      state.clearTimer();
      state.pinned = mark;
      state.active = mark;
      try {
        if (!mark.balloon?.isOpen?.()) mark.balloon?.open?.();
      } catch {}
    });

    mark.events.add("balloonclose", () => {
      if (state.pinned === mark) state.pinned = null;
      if (state.active === mark) {
        state.active = null;
        state.hoveredBalloon = false;
      }
    });

    mark.events.add("balloonopen", () => {
      state.active = mark;
      try {
        applyMapPopupZoomVars(container, ymap.getZoom?.() ?? 7);
      } catch {}
      try {
        const balEl = container?.querySelector?.('[class*="-balloon__layout"]');
        if (balEl && !balEl.dataset.brrYmHoverBound) {
          balEl.dataset.brrYmHoverBound = "1";
          const onEnter = () => {
            state.hoveredBalloon = true;
            state.clearTimer();
          };
          const onLeave = () => {
            state.hoveredBalloon = false;
            const cur = state.active;
            if (cur && state.pinned !== cur) state.scheduleClose(cur);
          };
          balEl.addEventListener("mouseenter", onEnter);
          balEl.addEventListener("mouseleave", onLeave);
          balEl.addEventListener("pointerenter", onEnter);
          balEl.addEventListener("pointerleave", onLeave);
          balEl.querySelector('[class*="-balloon__close"]')?.addEventListener("click", () => {
            state.clearTimer();
            state.pinned = null;
            state.active = null;
            state.hoveredBalloon = false;
          });
        }
        if (state.pinned === mark) {
          const sz = ymap.container?.getSize?.() || [600, 500];
          const curZ = Number(ymap.getZoom?.() ?? 7);
          if (sz[1] < 480 && curZ > 6) {
            ymap.setZoom(Math.max(5, curZ - 1), { duration: 220, checkZoomRange: true });
          }
          setTimeout(() => {
            try {
              if (state.pinned === mark) mark.balloon?.autoPan?.();
            } catch {}
          }, 240);
        }
      } catch {}
    });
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
        const raw = String(window.__belarusAtlasData?.getPhotoUrl?.(id, 800) || "");
        return /^(?:https?:\/\/|\.\/|\/(?!\/)|photos\/)/i.test(raw) ? raw : "";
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
      if (photoUrl) prewarmPopupPhoto(photoUrl);
      const leg = idx > 0 ? routeData.legs[idx - 1] : null;
      const roleTitle = idx === 0 ? brrTx("Старт маршрута") : `${brrTx("Остановка")} ${idx}`;
      const legSummary = leg
        ? `${leg.km} ${brrTx("км")} · ~${formatDuration(leg.min)}`
        : brrTx("Начальная точка путешествия");
      const metaLine = place
        ? `${brrPlaceField(place.town)} · ${brrPlaceField(place.kind)}`
        : legSummary;
      const factLine = place ? shortSnippet(brrPlaceField(place.fact), 90) : "";
      const hintHtml = `<div class="map-popup brr-popup-square brr-ymap-hint brr-ymap-hint-square brr-ymap-card">${photoUrl ? `<img class="brr-ymap-hint-img" src="${esc(photoUrl)}" alt="" referrerpolicy="no-referrer" decoding="sync" fetchpriority="high">` : ""}<strong>${esc(wpName)}</strong><p class="map-popover-meta">${esc(metaLine)}</p><p class="map-popover-leg">${esc(roleTitle)} · ${esc(legSummary)}</p>${factLine ? `<p class="map-popover-fact">${esc(factLine)}</p>` : ""}${safeId ? `<span class="map-popup-action" role="presentation">${esc(brrTx("Подробнее"))}</span>` : ""}</div>`;
      const balloonHtml = `<div class="map-popup brr-popup-square brr-ymap-card brr-ymap-balloon">${photoUrl ? `<img src="${esc(photoUrl)}" alt="" referrerpolicy="no-referrer" decoding="sync" fetchpriority="high">` : ""}<strong>${esc(wpName)}</strong><p class="map-popover-meta">${esc(metaLine)}</p><p class="map-popover-leg">${esc(roleTitle)} · ${esc(legSummary)}</p>${factLine ? `<p class="map-popover-fact">${esc(factLine)}</p>` : ""}${safeId ? `<button class="map-popup-action" type="button" data-place-details="${esc(safeId)}">${esc(brrTx("Подробнее"))}</button>` : ""}</div>`;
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
          openHintOnHover: false,
          hintFitPane: true,
          balloonPanelMaxMapArea: 0,
          balloonMaxWidth: 252,
          balloonMaxHeight: 360,
          balloonAutoPan: false,
          balloonAutoPanMargin: [42, 24, 24, 24],
          hideIconOnBalloonOpen: false,
          zIndex: 250 + idx,
        }
      );
      bindYandexHoverBalloon(ymap, mark);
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

  function findExistingTag(selector, targetUrl) {
    const exact = document.querySelector(`${selector}[href="${targetUrl}"], ${selector}[src="${targetUrl}"]`);
    if (exact) return exact;
    const cleanTarget = String(targetUrl || "").split("?")[0];
    if (!cleanTarget) return null;
    const nodes = document.querySelectorAll(selector);
    for (const node of nodes) {
      const attr = node.getAttribute(selector === "link" ? "href" : "src") || "";
      if (attr && attr.split("?")[0] === cleanTarget) return node;
    }
    return null;
  }

  function loadCss(href, timeoutMs = 4000) {
    const existing = findExistingTag("link", href);
    if (existing) {
      if (existing.dataset.brrFailed === "1") {
        existing.remove();
      } else if (existing.sheet) {
        return Promise.resolve();
      } else {
        return new Promise((resolve) => {
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            resolve();
          };
          const timer = setTimeout(finish, Math.min(timeoutMs, 2500));
          existing.addEventListener("load", finish, { once: true });
          existing.addEventListener("error", () => {
            existing.dataset.brrFailed = "1";
            finish();
          }, { once: true });
        });
      }
    }
    return new Promise((resolve, reject) => {
      let done = false;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      const finish = (ok, err) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (ok) {
          resolve();
        } else {
          link.dataset.brrFailed = "1";
          link.remove();
          reject(err || new Error("CSS load failed"));
        }
      };
      const timer = setTimeout(() => finish(true), timeoutMs);
      link.onload = () => finish(true);
      link.onerror = () => finish(false, new Error(`CSS load failed: ${href}`));
      document.head.appendChild(link);
    });
  }

  function resolveGlobalLeaflet() {
    if (window.L && typeof window.L.map === "function") return window.L;
    if (window.leaflet && typeof window.leaflet.map === "function") {
      window.L = window.leaflet;
      return window.L;
    }
    return null;
  }

  function loadScript(src, timeoutMs = 4500, isLocal = false) {
    const resolved = resolveGlobalLeaflet();
    if (resolved) return Promise.resolve(resolved);
    const existing = findExistingTag("script", src);
    if (existing && existing.dataset.brrFailed !== "1") {
      return new Promise((resolve, reject) => {
        const readyNow = resolveGlobalLeaflet();
        if (readyNow) {
          resolve(readyNow);
          return;
        }
        let done = false;
        const finish = (ok, err) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          clearInterval(poll);
          const L = ok ? resolveGlobalLeaflet() : null;
          if (L) {
            resolve(L);
          } else {
            existing.dataset.brrFailed = "1";
            existing.remove();
            reject(err || new Error(`Leaflet script unavailable: ${src}`));
          }
        };
        const waitMs = isLocal ? Math.max(timeoutMs, 8000) : Math.max(timeoutMs, 4500);
        const poll = setInterval(() => {
          if (resolveGlobalLeaflet()) finish(true);
        }, 50);
        const timer = setTimeout(() => finish(Boolean(resolveGlobalLeaflet()), new Error(`Script timeout: ${src}`)), waitMs);
        existing.addEventListener("load", () => finish(Boolean(resolveGlobalLeaflet()), new Error(`Leaflet missing after load: ${src}`)), { once: true });
        existing.addEventListener("error", () => finish(false, new Error(`JS load failed: ${src}`)), { once: true });
      });
    }
    if (existing) existing.remove();
    return new Promise((resolve, reject) => {
      let done = false;
      const script = document.createElement("script");
      script.src = src;
      if (!isLocal && /^https?:\/\//i.test(src)) {
        script.crossOrigin = "anonymous";
      }
      script.async = true;
      const finish = (ok, err) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        const L = ok ? resolveGlobalLeaflet() : null;
        if (L) {
          resolve(L);
        } else {
          script.dataset.brrFailed = "1";
          script.remove();
          reject(err || new Error(`JS load failed: ${src}`));
        }
      };
      const timer = setTimeout(() => finish(Boolean(resolveGlobalLeaflet()), new Error(`Script timeout: ${src}`)), timeoutMs);
      script.onload = () => finish(Boolean(resolveGlobalLeaflet()), new Error(`Leaflet missing after load: ${src}`));
      script.onerror = () => finish(false, new Error(`JS load failed: ${src}`));
      document.head.appendChild(script);
    });
  }

  function ensureLeaflet() {
    const resolved = resolveGlobalLeaflet();
    if (resolved) {
      // Гарантируем, что CSS загружен, не блокируя показ карты
      loadCss(LEAFLET_CDNS[0].css).catch(() => {});
      return Promise.resolve(resolved);
    }
    if (!leafletPromise) {
      leafletPromise = (async () => {
        let lastErr = null;
        for (const cdn of LEAFLET_CDNS) {
          try {
            loadCss(cdn.css).catch(() => {});
            const L = await loadScript(cdn.js, cdn.local ? 8000 : 4500, Boolean(cdn.local));
            if (L && typeof L.map === "function") return L;
          } catch (err) {
            lastErr = err;
            console.warn("[map] Leaflet source failed:", cdn.js, err?.message || err);
          }
        }
        throw lastErr || new Error("Не удалось загрузить Leaflet.");
      })().catch((err) => {
        leafletPromise = null;
        throw err;
      });
    }
    return leafletPromise;
  }

  function hasWebGLSupport() {
    try {
      const canvas = document.createElement("canvas");
      return Boolean(
        window.WebGLRenderingContext &&
          (canvas.getContext("webgl2") || canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
      );
    } catch {
      return false;
    }
  }

  function loadNamedScript(src, isReady, timeoutMs = 7000, isLocal = false) {
    if (isReady()) return Promise.resolve();
    const existing = findExistingTag("script", src);
    if (existing && existing.dataset.brrFailed !== "1") {
      return new Promise((resolve, reject) => {
        if (isReady()) {
          resolve();
          return;
        }
        let done = false;
        const finish = (ok, err) => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          clearInterval(poll);
          if (ok && isReady()) {
            resolve();
          } else {
            existing.dataset.brrFailed = "1";
            existing.remove();
            reject(err || new Error(`Script unavailable: ${src}`));
          }
        };
        const poll = setInterval(() => {
          if (isReady()) finish(true);
        }, 50);
        const timer = setTimeout(() => finish(isReady(), new Error(`Script timeout: ${src}`)), timeoutMs);
        existing.addEventListener("load", () => finish(isReady(), new Error(`Global missing after load: ${src}`)), { once: true });
        existing.addEventListener("error", () => finish(false, new Error(`JS load failed: ${src}`)), { once: true });
      });
    }
    if (existing) existing.remove();
    return new Promise((resolve, reject) => {
      let done = false;
      const script = document.createElement("script");
      script.src = src;
      if (!isLocal && /^https?:\/\//i.test(src)) {
        script.crossOrigin = "anonymous";
      }
      script.async = true;
      const finish = (ok, err) => {
        if (done) return;
        done = true;
        clearTimeout(timer);
        if (ok && isReady()) {
          resolve();
        } else {
          script.dataset.brrFailed = "1";
          script.remove();
          reject(err || new Error(`JS load failed: ${src}`));
        }
      };
      const timer = setTimeout(() => finish(isReady(), new Error(`Script timeout: ${src}`)), timeoutMs);
      script.onload = () => finish(isReady(), new Error(`Global missing after load: ${src}`));
      script.onerror = () => finish(false, new Error(`JS load failed: ${src}`));
      document.head.appendChild(script);
    });
  }

  function ensureMapLibreLeaflet() {
    if (window.maplibregl && window.L && typeof window.L.maplibreGL === "function") {
      return Promise.resolve();
    }
    if (!maplibrePromise) {
      maplibrePromise = (async () => {
        let lastErr = null;
        for (const cdn of MAPLIBRE_CDNS) {
          try {
            loadCss(cdn.css, 5000).catch(() => {});
            await loadNamedScript(cdn.js, () => Boolean(window.maplibregl), cdn.local ? 6000 : 7500, Boolean(cdn.local));
            await loadNamedScript(
              cdn.plugin,
              () => Boolean(window.L && typeof window.L.maplibreGL === "function"),
              cdn.local ? 4000 : 5500,
              Boolean(cdn.local)
            );
            return;
          } catch (err) {
            lastErr = err;
            console.warn("[map] MapLibre source failed:", cdn.js, err?.message || err);
          }
        }
        throw lastErr || new Error("Не удалось загрузить MapLibre GL.");
      })().catch((err) => {
        maplibrePromise = null;
        throw err;
      });
    }
    return maplibrePromise;
  }

  function buildLocalizedGoogleLikeStyle(baseStyle, lang) {
    const style = JSON.parse(JSON.stringify(baseStyle));
    const safeLang = /^[a-z]{2}$/i.test(String(lang || "")) ? String(lang).toLowerCase() : "ru";
    const textField =
      safeLang === "en"
        ? ["coalesce", ["get", "name:en"], ["get", "name"], ["get", "name:latin"]]
        : ["coalesce", ["get", `name:${safeLang}`], ["get", "name:ru"], ["get", "name"], ["get", "name:en"]];

    if (Array.isArray(style.layers)) {
      for (const layer of style.layers) {
        if (layer.type === "background") {
          layer.paint = { ...(layer.paint || {}), "background-color": "#f1f3f4" };
        } else if (layer.id === "water") {
          layer.paint = { ...(layer.paint || {}), "fill-color": "#9ecbff" };
        } else if (layer.id === "park") {
          layer.paint = { ...(layer.paint || {}), "fill-color": "#c3e6cb", "fill-opacity": 0.65 };
        } else if (layer.id === "highway-motorway") {
          layer.paint = { ...(layer.paint || {}), "line-color": "#fbbc04" };
        } else if (layer.id === "highway-trunk" || layer.id === "highway-primary") {
          layer.paint = { ...(layer.paint || {}), "line-color": "#fde293" };
        } else if (layer.id === "highway-secondary-tertiary") {
          layer.paint = { ...(layer.paint || {}), "line-color": "#ffffff" };
        } else if (layer.type === "symbol" && layer.layout && layer.layout["text-field"]) {
          const expr = JSON.stringify(layer.layout["text-field"]);
          if (expr.includes('"name:') || expr.includes('"name"')) {
            layer.layout["text-field"] = textField;
          }
        }
      }
    }
    return style;
  }

  async function fetchOpenFreeMapStyle(lang) {
    if (!openFreeMapStyleCache) {
      const controller = typeof AbortController === "function" ? new AbortController() : null;
      const timer = controller ? setTimeout(() => controller.abort(), 5500) : 0;
      try {
        const res = await fetch(OPENFREEMAP_STYLE_URL, {
          signal: controller ? controller.signal : undefined,
        });
        if (!res.ok) throw new Error(`Style HTTP ${res.status}`);
        openFreeMapStyleCache = await res.json();
      } finally {
        if (timer) clearTimeout(timer);
      }
    }
    return buildLocalizedGoogleLikeStyle(openFreeMapStyleCache, lang);
  }

  function destroyLeafletMap() {
    leafletMountToken += 1;
    if (leafletResizeObserver) {
      try {
        leafletResizeObserver.disconnect();
      } catch {
        // ignore
      }
      leafletResizeObserver = null;
    }
    const vecLayer = leafletVectorLayer;
    leafletVectorLayer = null;
    const map = leafletMap;
    leafletMap = null;
    leafletPlaceEntries.clear();
    leafletRouteGroup = null;
    leafletMarkersGroup = null;
    if (vecLayer) {
      try {
        const gl = vecLayer.getMaplibreMap?.();
        if (gl) {
          if (typeof gl.stop === "function") gl.stop();
          if (typeof gl.remove === "function") gl.remove();
        }
      } catch {
        // ignore aborted style/tile teardown
      }
      try {
        if (map && map.hasLayer?.(vecLayer)) {
          map.removeLayer(vecLayer);
        }
      } catch {
        // ignore
      }
    }
    if (map) {
      try {
        map.stop?.();
        map._zoomAnimated = false;
        map._animatingZoom = false;
        if (map._zoomTimer) {
          clearTimeout(map._zoomTimer);
          map._zoomTimer = 0;
        }
        map.off?.();
        map.remove();
      } catch {
        // ignore
      }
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
      hostEl.classList.add("brr-leaflet-map", "brr-clean-tiles", "brr-leaflet-ready");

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
        maxZoom: 20,
        scrollWheelZoom: true,
        attributionControl: false,
      });

      L.control.attribution({ prefix: false }).addTo(leafletMap);

      const curMountToken = leafletMountToken;

      // Бесплатные легальные слои БЕЗ API-ключа и БЕЗ водяных знаков (CARTO удалён из-за "API KEY REQUIRED"):
      // 1) Схема: вектор OpenFreeMap Bright в стиле Google Maps с русскими подписями + мгновенная подложка Esri World Street Map
      // 2) Дороги: Esri World Street Map (чёткий растр с номерами трасс M2/M3/R58, работает без WebGL)
      // 3) Спутник: Esri World Imagery
      // 4) Гибрид: Esri World Imagery + дороги + границы и города
      // 5) Ландшафт: Esri World Topo Map
      // 6) OpenStreetMap: классический OSM
      const esriStreetLayer = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
        {
          attribution:
            '&copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a>',
          maxZoom: 19,
        }
      );
      const osmLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
        maxZoom: 19,
      });
      const satLayer = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
          attribution:
            '&copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a>',
          maxZoom: 19,
        }
      );
      const hybridLayer = L.layerGroup([
        L.tileLayer(
          "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
          {
            attribution:
              '&copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a>',
            maxZoom: 19,
          }
        ),
        L.tileLayer(
          "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
          {
            maxZoom: 19,
          }
        ),
        L.tileLayer(
          "https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",
          {
            maxZoom: 19,
          }
        ),
      ]);
      const terrainLayer = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 19,
          attribution:
            '&copy; <a href="https://www.esri.com/" target="_blank" rel="noopener noreferrer">Esri</a>',
        }
      );

      // Мгновенный показ без белого экрана и водяных знаков
      esriStreetLayer.addTo(leafletMap);
      const layersControl = L.control.layers(
        {
          "Схема": esriStreetLayer,
          "Спутник": satLayer,
          "Гибрид": hybridLayer,
          "Ландшафт": terrainLayer,
          "OpenStreetMap": osmLayer,
        },
        null,
        { position: "topright", collapsed: true }
      ).addTo(leafletMap);

      // Если Esri временно недоступен, автоматически переключаемся на OpenStreetMap
      let streetErrors = 0;
      let switchedToOsm = false;
      esriStreetLayer.on("tileerror", () => {
        streetErrors += 1;
        if (!switchedToOsm && streetErrors >= 3 && leafletMap?.hasLayer(esriStreetLayer)) {
          switchedToOsm = true;
          try {
            leafletMap.removeLayer(esriStreetLayer);
            osmLayer.addTo(leafletMap);
          } catch {}
        }
      });

      // Апгрейд на векторную карту OpenFreeMap Bright (стиль Google Maps, кириллические подписи, 0 ключей, 0 лимитов)
      if (hasWebGLSupport()) {
        const activeLang =
          (window.__belarusI18n?.getLanguage?.() || document.documentElement?.lang || "ru").trim() || "ru";
        (async () => {
          try {
            const [_, styleJson] = await Promise.all([
              ensureMapLibreLeaflet(),
              fetchOpenFreeMapStyle(activeLang),
            ]);
            if (curMountToken !== leafletMountToken || !leafletMap || typeof L.maplibreGL !== "function") {
              return;
            }
            const userStillOnScheme = leafletMap.hasLayer(esriStreetLayer);
            const vectorLayer = L.maplibreGL({
              style: styleJson,
              attribution:
                '&copy; <a href="https://openfreemap.org/" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> &middot; &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
            });
            leafletVectorLayer = vectorLayer;
            if (userStillOnScheme) {
              vectorLayer.addTo(leafletMap);
              const glMap = vectorLayer.getMaplibreMap?.();
              let settled = false;
              const swapOutRaster = () => {
                if (settled || curMountToken !== leafletMountToken || !leafletMap) return;
                settled = true;
                try {
                  if (leafletMap.hasLayer(esriStreetLayer)) {
                    leafletMap.removeLayer(esriStreetLayer);
                  }
                } catch {}
              };
              const revertToRaster = (err) => {
                if (settled || curMountToken !== leafletMountToken || !leafletMap) return;
                settled = true;
                console.warn("[map] OpenFreeMap runtime error, keeping Esri raster:", err?.error?.message || err?.message || err);
                try {
                  if (leafletMap.hasLayer(vectorLayer)) leafletMap.removeLayer(vectorLayer);
                  if (!leafletMap.hasLayer(esriStreetLayer)) esriStreetLayer.addTo(leafletMap);
                } catch {}
              };
              if (glMap && typeof glMap.once === "function") {
                glMap.once("load", swapOutRaster);
                glMap.once("error", revertToRaster);
                setTimeout(() => {
                  if (!settled && glMap.loaded?.()) swapOutRaster();
                }, 2500);
              } else {
                setTimeout(swapOutRaster, 800);
              }
            }
            try {
              layersControl.removeLayer(esriStreetLayer);
              layersControl.addBaseLayer(vectorLayer, "Схема");
              layersControl.addBaseLayer(esriStreetLayer, "Дороги (Esri)");
            } catch {}
          } catch (err) {
            if (curMountToken !== leafletMountToken || err?.name === "AbortError") return;
            console.warn("[map] OpenFreeMap vector fallback to Esri raster:", err?.message || err);
          }
        })();
      }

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
        const minClip = allowZoomOut ? 1 : 18;
        if (overTop <= minClip && overBottom <= minClip && overLeft <= minClip && overRight <= minClip) return;

        suppressHoverCloseUntil = Date.now() + 750;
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
        const upgradeCloseBtn = (popEl) => {
          const closeBtn = popEl?.querySelector?.("a.leaflet-popup-close-button");
          if (!closeBtn || closeBtn.dataset.brrCrossReady === "1") return;
          closeBtn.dataset.brrCrossReady = "1";
          closeBtn.setAttribute("aria-label", brrTx("Закрыть"));
          closeBtn.setAttribute("title", brrTx("Закрыть"));
          closeBtn.innerHTML = '<svg class="brr-close-x" viewBox="0 0 16 16" width="13" height="13" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>';
          closeBtn.addEventListener("click", () => {
            pinnedMarker = null;
          });
        };
        marker.on("mouseover", () => {
          clearHoverTimer();
          if (pinnedMarker && pinnedMarker !== marker) {
            pinnedMarker = null;
          }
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
          upgradeCloseBtn(popEl);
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
          requestAnimationFrame(() => ensurePopupVisible(marker, pinnedMarker === marker));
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
        const photoUrl = /^(?:https?:\/\/|\.\/|\/(?!\/)|photos\/)/i.test(rawPhotoUrl) ? rawPhotoUrl : "";
        if (photoUrl) prewarmPopupPhoto(photoUrl);
        const popupEl = document.createElement("div");
        popupEl.className = "map-popup brr-popup brr-popup-square";
        const populatePopup = () => {
          const curName = brrPlaceField(p.name);
          const curTown = brrPlaceField(p.town);
          const curKind = brrPlaceField(p.kind);
          const curFact = shortSnippet(brrPlaceField(p.fact), 90);
          const renderKey = `${curName}|${curTown}|${curKind}|${curFact}|${photoUrl}`;
          if (popupEl.dataset.brrRenderKey === renderKey && (!photoUrl || popupEl.querySelector("img"))) return;
          popupEl.dataset.brrRenderKey = renderKey;
          popupEl.innerHTML = `${photoUrl ? `<img src="${esc(photoUrl)}" alt="${esc(curName)}" referrerpolicy="no-referrer" loading="eager" decoding="sync" fetchpriority="high">` : ""}<strong>${esc(curName)}</strong><p class="map-popover-meta">${esc(curTown)} · ${esc(curKind)}</p><p class="map-popover-fact">${esc(curFact)}</p><button class="map-popup-action" type="button">${esc(brrTx("Подробнее"))}</button>`;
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
            maxWidth: 260,
            minWidth: 150,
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
      const syncLeafletZoomVars = () => {
        try {
          applyMapPopupZoomVars(hostEl, leafletMap?.getZoom?.() ?? 7);
          const openPop = leafletMap?._popup;
          if (openPop && typeof openPop.update === "function") openPop.update();
        } catch {}
      };
      syncLeafletZoomVars();
      leafletMap.on("zoom", syncLeafletZoomVars);
      leafletMap.on("zoomend", syncLeafletZoomVars);
      leafletMap.on("resize", syncLeafletZoomVars);

      hostEl.dataset.brrMapEngine = "leaflet";
      if (typeof ResizeObserver === "function") {
        leafletResizeObserver = new ResizeObserver(() => {
          try {
            leafletMap?.invalidateSize();
          } catch {
            // ignore
          }
        });
        leafletResizeObserver.observe(hostEl);
      }

      [100, 400].forEach((delay) => {
        setTimeout(() => {
          try {
            leafletMap?.invalidateSize();
          } catch {
            // ignore
          }
        }, delay);
      });

      return true;
    } catch (err) {
      console.warn("[map] Leaflet mount failed:", err);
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
        (wp.id ? String(window.__belarusAtlasData?.getPhotoUrl?.(wp.id, 800) || "") : "");
      const safePhoto = /^(?:https?:\/\/|\.\/|\/(?!\/)|photos\/)/i.test(photoUrl) ? photoUrl : "";
      if (safePhoto) prewarmPopupPhoto(safePhoto);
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
        const renderKey = `${curName}|${curMeta}|${roleLabel}|${legInfo}|${curFact}|${safePhoto}`;
        if (popupEl.dataset.brrRenderKey === renderKey && (!safePhoto || popupEl.querySelector("img"))) return;
        popupEl.dataset.brrRenderKey = renderKey;
        popupEl.innerHTML = `${safePhoto ? `<img src="${esc(safePhoto)}" alt="${esc(curName)}" referrerpolicy="no-referrer" loading="eager" decoding="sync" fetchpriority="high">` : ""}<strong>${esc(curName)}</strong><p class="map-popover-meta">${esc(curMeta)}</p><p class="map-popover-leg">${esc(roleLabel)} · ${esc(legInfo)}</p>${curFact ? `<p class="map-popover-fact">${esc(curFact)}</p>` : ""}${wp.id ? `<button class="map-popup-action" type="button">${esc(brrTx("Подробнее"))}</button>` : ""}`;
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
          maxWidth: 260,
          minWidth: 150,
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

  // ===== Официальный Google Maps JavaScript API =====
  function getGmapLocale(lang) {
    const raw = String(lang || getActiveBrrLang() || "ru").trim().toLowerCase();
    const map = { ru: "ru", be: "be", en: "en", pl: "pl", de: "de", fr: "fr", es: "es", lt: "lt", uk: "uk" };
    return map[raw] || raw.slice(0, 2) || "ru";
  }

  function fetchMapsConfig(force = false) {
    if (!force && gmapConfigPromise) return gmapConfigPromise;
    gmapConfigPromise = (async () => {
      try {
        const res = await fetch("/api/maps-config", { cache: "no-store", signal: typeof AbortSignal?.timeout === "function" ? AbortSignal.timeout(6000) : undefined });
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data = await res.json();
        const googleMapsApiKey = String(data?.googleMapsApiKey || "").trim();
        const mapId = String(data?.mapId || "DEMO_MAP_ID").trim() || "DEMO_MAP_ID";
        return { googleMapsApiKey, mapId };
      } catch {
        return { googleMapsApiKey: "", mapId: "DEMO_MAP_ID" };
      }
    })();
    return gmapConfigPromise;
  }

  function bootstrapGoogleMapsLoader(params) {
    // Официальный динамический bootstrap-загрузчик Maps JavaScript API (google.maps.importLibrary)
    if (window.google?.maps?.importLibrary) return;
    ((g) => {
      let h;
      let a;
      let k;
      const p = "The Google Maps JavaScript API";
      const c = "google";
      const l = "importLibrary";
      const q = "__ib__";
      const m = document;
      let b = window;
      b = b[c] || (b[c] = {});
      const d = b.maps || (b.maps = {});
      const r = new Set();
      const e = new URLSearchParams();
      const u = () =>
        h ||
        (h = new Promise(async (f, n) => {
          await (a = m.createElement("script"));
          e.set("libraries", [...r] + "");
          for (k in g) {
            e.set(
              k.replace(/[A-Z]/g, (t) => "_" + t[0].toLowerCase()),
              g[k]
            );
          }
          e.set("callback", c + ".maps." + q);
          a.src = `https://maps.${c}apis.com/maps/api/js?` + e;
          a.async = true;
          d[q] = f;
          a.onerror = () => (h = n(Error(p + " could not load.")));
          a.nonce = m.querySelector("script[nonce]")?.nonce || "";
          m.head.append(a);
        }));
      if (d[l]) return;
      d[l] = (f, ...n) => r.add(f) && u().then(() => d[l](f, ...n));
    })(params);
  }

  async function ensureGoogleMapsApi(apiKey, lang = "ru") {
    const cleanKey = String(apiKey || "").trim();
    if (!cleanKey) throw new Error("Google Maps API key is missing.");
    const locale = getGmapLocale(lang);
    if (gmapApiPromise && gmapMapsLib && gmapMarkerLib) {
      return { mapsLib: gmapMapsLib, markerLib: gmapMarkerLib, coreLib: gmapCoreLib };
    }
    if (!gmapApiPromise) {
      gmapLoadedLang = locale;
      bootstrapGoogleMapsLoader({
        key: cleanKey,
        v: "weekly",
        language: locale,
        region: "BY",
      });
      gmapApiPromise = (async () => {
        const importLib = window.google?.maps?.importLibrary;
        if (typeof importLib !== "function") {
          throw new Error("Google Maps importLibrary is unavailable.");
        }
        const [mapsLib, markerLib, coreLib] = await Promise.all([
          importLib("maps"),
          importLib("marker"),
          importLib("core").catch(() => null),
        ]);
        gmapMapsLib = mapsLib;
        gmapMarkerLib = markerLib;
        gmapCoreLib = coreLib;
        return { mapsLib, markerLib, coreLib };
      })().catch((err) => {
        gmapApiPromise = null;
        gmapLoadedLang = "";
        throw err;
      });
    }
    return gmapApiPromise;
  }

  function clearGmapHoverTimer() {
    if (gmapHoverCloseTimer) {
      clearTimeout(gmapHoverCloseTimer);
      gmapHoverCloseTimer = 0;
    }
  }

  function hasGoogleMap() {
    return Boolean(gmapInstance && gmapMapsLib && gmapMarkerLib && gmapHostEl?.isConnected);
  }

  function clearGoogleRoute() {
    gmapLastRouteArgs = null;
    while (gmapRouteOverlays.length) {
      const ov = gmapRouteOverlays.pop();
      try {
        ov.setMap(null);
      } catch {}
    }
    while (gmapRouteMarkers.length) {
      const item = gmapRouteMarkers.pop();
      try {
        item.marker.map = null;
      } catch {}
      if (gmapActiveContentKey === item.key) {
        gmapActiveContentKey = "";
        gmapPinnedKey = "";
        try {
          gmapInfoWindow?.close();
        } catch {}
      }
    }
  }

  function destroyGoogleMap() {
    clearGmapHoverTimer();
    clearGoogleRoute();
    gmapPlaceEntries.forEach((entry) => {
      try {
        entry.marker.map = null;
      } catch {}
    });
    gmapPlaceEntries.clear();
    if (gmapInfoWindow) {
      try {
        gmapInfoWindow.close();
      } catch {}
      gmapInfoWindow = null;
    }
    if (gmapHostEl) {
      gmapHostEl.classList.remove("brr-google-map", "brr-google-ready");
      gmapHostEl.replaceChildren();
    }
    gmapInstance = null;
    gmapHostEl = null;
    gmapPinnedKey = "";
    gmapActiveContentKey = "";
  }

  function buildGmapInfoContent({ name, town, kind, fact, photoUrl, roleLabel, legInfo, placeId, onOpenPlace, onClose }) {
    const card = document.createElement("div");
    card.className = "map-popup brr-popup brr-popup-square brr-gmap-iw";
    const safePhoto = /^(?:https?:\/\/|\.\/|\/(?!\/)|photos\/)/i.test(String(photoUrl || "")) ? String(photoUrl) : "";
    const shortSnippet = (raw, maxLen = 92) => {
      const s = String(raw ?? "").replace(/\s+/g, " ").trim();
      return s.length > maxLen ? `${s.slice(0, maxLen - 1).trimEnd()}…` : s;
    };
    const metaText = [town, kind].filter(Boolean).join(" · ");
    const factText = shortSnippet(fact, 92);
    card.innerHTML =
      `${safePhoto ? `<img src="${esc(safePhoto)}" alt="${esc(name)}" referrerpolicy="no-referrer" loading="eager" decoding="sync" fetchpriority="high">` : ""}` +
      `<strong>${esc(name)}</strong>` +
      `${metaText ? `<p class="map-popover-meta">${esc(metaText)}</p>` : ""}` +
      `${roleLabel || legInfo ? `<p class="map-popover-leg">${esc([roleLabel, legInfo].filter(Boolean).join(" · "))}</p>` : ""}` +
      `${factText ? `<p class="map-popover-fact">${esc(factText)}</p>` : ""}` +
      `${placeId ? `<button class="map-popup-action" type="button">${esc(brrTx("Подробнее"))}</button>` : ""}`;
    card.querySelector("img")?.addEventListener(
      "error",
      (ev) => {
        if (ev.currentTarget) ev.currentTarget.style.display = "none";
      },
      { once: true }
    );
    card.querySelector("button")?.addEventListener("click", (ev) => {
      ev.stopPropagation();
      if (typeof onClose === "function") onClose();
      if (placeId && typeof onOpenPlace === "function") onOpenPlace(placeId);
    });
    card.addEventListener("pointerenter", () => clearGmapHoverTimer());
    card.addEventListener("pointerleave", () => {
      if (!gmapPinnedKey) {
        clearGmapHoverTimer();
        gmapHoverCloseTimer = setTimeout(() => {
          if (!gmapPinnedKey) {
            gmapActiveContentKey = "";
            try { gmapInfoWindow?.close(); } catch {}
          }
        }, 260);
      }
    });
    return card;
  }

  function applyGmapEntryState(entry) {
    if (!entry || !gmapInstance) return;
    const isVisible = !gmapVisibleIds || gmapVisibleIds.has(entry.place.id);
    const isVisited = gmapVisitedSet.has(entry.place.id);
    entry.el.classList.toggle("is-visited", isVisited);
    entry.marker.map = isVisible ? gmapInstance : null;
    if (!isVisible && gmapActiveContentKey === entry.key) {
      gmapActiveContentKey = "";
      if (gmapPinnedKey === entry.key) gmapPinnedKey = "";
      try { gmapInfoWindow?.close(); } catch {}
    }
  }

  function openGmapInfoForEntry(entry, pinned = false) {
    if (!gmapInstance || !gmapInfoWindow || !entry) return;
    clearGmapHoverTimer();
    const content = entry.buildContent();
    gmapActiveContentKey = entry.key;
    if (pinned) gmapPinnedKey = entry.key;
    gmapInfoWindow.setContent(content);
    gmapInfoWindow.open({ anchor: entry.marker, map: gmapInstance });
  }

  function syncGoogleMarkers(visibleIds, options = {}) {
    if (Array.isArray(options.visitedIds)) {
      gmapVisitedSet = new Set(options.visitedIds);
    }
    if (visibleIds === null) {
      gmapVisibleIds = null;
    } else if (visibleIds instanceof Set) {
      gmapVisibleIds = new Set(visibleIds);
    } else if (Array.isArray(visibleIds)) {
      gmapVisibleIds = new Set(visibleIds);
    }
    if (!hasGoogleMap()) return 0;

    let visibleCount = 0;
    const visibleCoords = [];
    gmapPlaceEntries.forEach((entry) => {
      applyGmapEntryState(entry);
      const isVisible = !gmapVisibleIds || gmapVisibleIds.has(entry.place.id);
      if (isVisible) {
        visibleCount += 1;
        visibleCoords.push(entry.position);
      }
    });

    if (options.fitToVisible && visibleCoords.length > 0) {
      try {
        if (options.fitToAll || !gmapVisibleIds) {
          gmapInstance.setCenter({ lat: 53.68, lng: 27.6 });
          gmapInstance.setZoom(7);
        } else if (visibleCoords.length === 1) {
          gmapInstance.panTo(visibleCoords[0]);
          gmapInstance.setZoom(12);
        } else {
          const BoundsCtor = gmapCoreLib?.LatLngBounds || window.google?.maps?.LatLngBounds;
          if (BoundsCtor) {
            const bounds = new BoundsCtor();
            visibleCoords.forEach((pt) => bounds.extend(pt));
            gmapInstance.fitBounds(bounds, { top: 48, right: 48, bottom: 48, left: 48 });
          }
        }
      } catch {}
    }
    return visibleCount;
  }

  function focusGooglePlace(placeId, zoom = 13) {
    if (!hasGoogleMap() || !placeId) return false;
    const entry = gmapPlaceEntries.get(placeId);
    if (!entry) return false;
    if (entry.marker.map !== gmapInstance) {
      entry.marker.map = gmapInstance;
    }
    try {
      gmapInstance.panTo(entry.position);
      gmapInstance.setZoom(zoom);
      openGmapInfoForEntry(entry, true);
      return true;
    } catch {
      return false;
    }
  }

  async function mountGoogleMap(hostEl, places, coordinates, photoUrlFn, onOpenPlace, options = {}) {
    if (!hostEl) return { ok: false, reason: "no-host" };
    if (hasGoogleMap() && gmapHostEl === hostEl && hostEl.classList.contains("brr-google-ready")) {
      if (Array.isArray(options.visitedIds) || options.visibleIds !== undefined) {
        syncGoogleMarkers(options.visibleIds ?? null, { visitedIds: options.visitedIds });
      }
      return { ok: true, reason: "reused" };
    }
    const cfg = await fetchMapsConfig();
    if (!cfg.googleMapsApiKey) {
      return { ok: false, reason: "no-key" };
    }
    if (window.__gmpQuotaState?.exceeded) {
      return { ok: false, reason: "quota" };
    }
    try {
      const { mapsLib, markerLib } = await ensureGoogleMapsApi(cfg.googleMapsApiKey, options.language || getActiveBrrLang());
      const MapCtor = mapsLib?.Map;
      const InfoWindowCtor = mapsLib?.InfoWindow;
      const AdvancedMarkerElement = markerLib?.AdvancedMarkerElement;
      if (!MapCtor || !InfoWindowCtor || !AdvancedMarkerElement) {
        return { ok: false, reason: "missing-classes" };
      }

      destroyGoogleMap();
      hostEl.replaceChildren();
      hostEl.classList.add("brr-google-map", "brr-google-ready");
      gmapHostEl = hostEl;

      if (Array.isArray(options.visitedIds)) {
        gmapVisitedSet = new Set(options.visitedIds);
      }
      if (options.visibleIds instanceof Set || Array.isArray(options.visibleIds)) {
        gmapVisibleIds = new Set(options.visibleIds);
      } else if (options.visibleIds === null) {
        gmapVisibleIds = null;
      }

      gmapInstance = new MapCtor(hostEl, {
        center: { lat: 53.68, lng: 27.6 },
        zoom: 7,
        minZoom: 5,
        maxZoom: 19,
        mapId: cfg.mapId || "DEMO_MAP_ID",
        internalUsageAttributionIds: GMP_ATTRIBUTION_IDS,
        mapTypeControl: true,
        streetViewControl: false,
        fullscreenControl: true,
        clickableIcons: false,
        gestureHandling: "greedy",
      });

      gmapInfoWindow = new InfoWindowCtor({ maxWidth: 268 });
      gmapInfoWindow.addListener("closeclick", () => {
        gmapPinnedKey = "";
        gmapActiveContentKey = "";
      });
      gmapInstance.addListener("click", () => {
        clearGmapHoverTimer();
        gmapPinnedKey = "";
        gmapActiveContentKey = "";
        try { gmapInfoWindow?.close(); } catch {}
      });

      (places || []).forEach((p) => {
        const c = coordinates[p.id];
        if (!c || !Number.isFinite(Number(c[0])) || !Number.isFinite(Number(c[1]))) return;
        const position = { lat: Number(c[1]), lng: Number(c[0]) };
        const pName = brrPlaceField(p.name);
        const rawPhotoUrl = typeof photoUrlFn === "function" ? String(photoUrlFn(p.id) || "") : "";
        const photoUrl = /^(?:https?:\/\/|\.\/|\/(?!\/)|photos\/)/i.test(rawPhotoUrl) ? rawPhotoUrl : "";
        if (photoUrl) prewarmPopupPhoto(photoUrl);

        const el = document.createElement("div");
        el.className = `brr-gmap-pin${gmapVisitedSet.has(p.id) ? " is-visited" : ""}`;
        el.setAttribute("role", "button");
        el.tabIndex = 0;
        el.title = pName;
        el.setAttribute("aria-label", pName);
        el.textContent = p.icon || "✦";

        const marker = new AdvancedMarkerElement({
          map: gmapInstance,
          position,
          content: el,
          title: pName,
          gmpClickable: true,
          zIndex: 100,
        });

        const entry = {
          key: `place:${p.id}`,
          place: p,
          position,
          marker,
          el,
          photoUrl,
          buildContent: () =>
            buildGmapInfoContent({
              name: brrPlaceField(p.name),
              town: brrPlaceField(p.town),
              kind: brrPlaceField(p.kind),
              fact: brrPlaceField(p.fact),
              photoUrl,
              placeId: p.id,
              onOpenPlace,
              onClose: () => {
                gmapPinnedKey = "";
                gmapActiveContentKey = "";
                try { gmapInfoWindow?.close(); } catch {}
              },
            }),
        };

        el.addEventListener("pointerenter", (ev) => {
          if (ev.pointerType !== "mouse" && ev.pointerType !== "pen") return;
          if (gmapPinnedKey && gmapPinnedKey !== entry.key) return;
          openGmapInfoForEntry(entry, false);
        });
        el.addEventListener("pointerleave", () => {
          if (gmapPinnedKey === entry.key) return;
          clearGmapHoverTimer();
          gmapHoverCloseTimer = setTimeout(() => {
            if (gmapPinnedKey !== entry.key && gmapActiveContentKey === entry.key) {
              gmapActiveContentKey = "";
              try { gmapInfoWindow?.close(); } catch {}
            }
          }, 260);
        });
        el.addEventListener("click", (ev) => {
          ev.stopPropagation();
          clearGmapHoverTimer();
          if (gmapPinnedKey === entry.key) {
            gmapPinnedKey = "";
            gmapActiveContentKey = "";
            try { gmapInfoWindow?.close(); } catch {}
          } else {
            openGmapInfoForEntry(entry, true);
          }
        });
        el.addEventListener("keydown", (ev) => {
          if (ev.key === "Enter" || ev.key === " ") {
            ev.preventDefault();
            ev.stopPropagation();
            openGmapInfoForEntry(entry, true);
          }
        });

        gmapPlaceEntries.set(p.id, entry);
        applyGmapEntryState(entry);
      });

      return { ok: true, reason: "mounted" };
    } catch (err) {
      destroyGoogleMap();
      return { ok: false, reason: String(err?.message || "load-error") };
    }
  }

  function drawOnGoogle(routeData, waypoints, onOpenPlace, { skipFit = false } = {}) {
    if (!hasGoogleMap() || !routeData || !Array.isArray(routeData.path) || routeData.path.length < 2) {
      return false;
    }
    const PolylineCtor = gmapMapsLib?.Polyline;
    const AdvancedMarkerElement = gmapMarkerLib?.AdvancedMarkerElement;
    if (!PolylineCtor || !AdvancedMarkerElement) return false;

    clearGoogleRoute();
    gmapLastRouteArgs = { routeData, waypoints, onOpenPlace };

    const path = routeData.path
      .map((pt) => (Array.isArray(pt) && pt.length >= 2 ? { lat: Number(pt[0]), lng: Number(pt[1]) } : null))
      .filter((pt) => pt && Number.isFinite(pt.lat) && Number.isFinite(pt.lng));
    if (path.length < 2) return false;

    const isFallback = routeData.source === "fallback";

    gmapRouteOverlays.push(
      new PolylineCtor({
        map: gmapInstance,
        path,
        strokeColor: "#3b1b0a",
        strokeWeight: isFallback ? 6 : 9,
        strokeOpacity: 0.44,
        geodesic: isFallback,
        clickable: false,
        zIndex: 10,
      })
    );

    if (isFallback) {
      gmapRouteOverlays.push(
        new PolylineCtor({
          map: gmapInstance,
          path,
          strokeColor: "#a23511",
          strokeWeight: 3.5,
          strokeOpacity: 0,
          geodesic: true,
          clickable: false,
          zIndex: 12,
          icons: [
            {
              icon: { path: "M 0,-1 0,1", strokeOpacity: 0.95, scale: 3.5, strokeColor: "#a23511" },
              offset: "0",
              repeat: "14px",
            },
          ],
        })
      );
    } else {
      gmapRouteOverlays.push(
        new PolylineCtor({
          map: gmapInstance,
          path,
          strokeColor: "#a23511",
          strokeWeight: 5,
          strokeOpacity: 0.95,
          clickable: false,
          zIndex: 12,
        })
      );
      gmapRouteOverlays.push(
        new PolylineCtor({
          map: gmapInstance,
          path,
          strokeColor: "#f8d486",
          strokeWeight: 2,
          strokeOpacity: 0,
          clickable: false,
          zIndex: 14,
          icons: [
            {
              icon: { path: "M 0,-1 0,1", strokeOpacity: 0.9, scale: 2, strokeColor: "#f8d486" },
              offset: "0",
              repeat: "16px",
            },
          ],
        })
      );
    }

    (waypoints || []).forEach((wp, idx) => {
      if (!wp || !Array.isArray(wp.coords) || wp.coords.length < 2) return;
      const position = { lat: Number(wp.coords[0]), lng: Number(wp.coords[1]) };
      if (!Number.isFinite(position.lat) || !Number.isFinite(position.lng)) return;

      const roleClass =
        idx === 0 ? "is-start" : idx === waypoints.length - 1 ? "is-end" : "is-mid";
      const label = idx === 0 ? brrTx("С") : String(idx);
      const wpName = brrPlaceField(wp.name);
      const leg = idx > 0 ? routeData.legs?.[idx - 1] : null;
      const placeEntry = wp.id ? gmapPlaceEntries.get(wp.id) : null;
      const place = placeEntry?.place || (wp.id ? window.__belarusAtlasData?.getPlace?.(wp.id) : null);
      const photoUrl =
        placeEntry?.photoUrl ||
        (wp.id ? String(window.__belarusAtlasData?.getPhotoUrl?.(wp.id, 800) || "") : "");
      if (photoUrl) prewarmPopupPhoto(photoUrl);
      const roleLabel = idx === 0 ? brrTx("Старт маршрута") : `${brrTx("Остановка")} ${idx}`;
      const legInfo = leg
        ? `${leg.km} ${brrTx("км")} · ~${formatDuration(leg.min)}`
        : brrTx("Начальная точка");

      const badge = document.createElement("div");
      badge.className = `brr-gmap-stop ${roleClass}`;
      badge.setAttribute("role", "button");
      badge.tabIndex = 0;
      badge.title = `${label}. ${wpName}`;
      badge.setAttribute("aria-label", `${roleLabel}: ${wpName}`);
      badge.textContent = label;

      const marker = new AdvancedMarkerElement({
        map: gmapInstance,
        position,
        content: badge,
        title: wpName,
        gmpClickable: true,
        zIndex: 500 + idx,
      });

      const item = {
        key: `stop:${idx}:${wp.id || ""}`,
        marker,
        badge,
        buildContent: () =>
          buildGmapInfoContent({
            name: brrPlaceField(wp.name),
            town: place ? brrPlaceField(place.town) : "",
            kind: place ? brrPlaceField(place.kind) : "",
            fact: place ? brrPlaceField(place.fact) : "",
            photoUrl,
            roleLabel,
            legInfo,
            placeId: wp.id || "",
            onOpenPlace,
            onClose: () => {
              gmapPinnedKey = "";
              gmapActiveContentKey = "";
              try { gmapInfoWindow?.close(); } catch {}
            },
          }),
      };

      badge.addEventListener("pointerenter", (ev) => {
        if (ev.pointerType !== "mouse" && ev.pointerType !== "pen") return;
        if (gmapPinnedKey && gmapPinnedKey !== item.key) return;
        openGmapInfoForEntry(item, false);
      });
      badge.addEventListener("pointerleave", () => {
        if (gmapPinnedKey === item.key) return;
        clearGmapHoverTimer();
        gmapHoverCloseTimer = setTimeout(() => {
          if (gmapPinnedKey !== item.key && gmapActiveContentKey === item.key) {
            gmapActiveContentKey = "";
            try { gmapInfoWindow?.close(); } catch {}
          }
        }, 260);
      });
      badge.addEventListener("click", (ev) => {
        ev.stopPropagation();
        clearGmapHoverTimer();
        if (gmapPinnedKey === item.key) {
          gmapPinnedKey = "";
          gmapActiveContentKey = "";
          try { gmapInfoWindow?.close(); } catch {}
        } else {
          openGmapInfoForEntry(item, true);
        }
      });
      badge.addEventListener("keydown", (ev) => {
        if (ev.key === "Enter" || ev.key === " ") {
          ev.preventDefault();
          ev.stopPropagation();
          openGmapInfoForEntry(item, true);
        }
      });

      gmapRouteMarkers.push(item);
    });

    if (!skipFit) {
      try {
        const BoundsCtor = gmapCoreLib?.LatLngBounds || window.google?.maps?.LatLngBounds;
        if (BoundsCtor) {
          const bounds = new BoundsCtor();
          path.forEach((pt) => bounds.extend(pt));
          gmapInstance.fitBounds(bounds, { top: 44, right: 44, bottom: 44, left: 44 });
        }
      } catch {}
    }

    return true;
  }

  function refreshGoogleMarkersLocale() {
    if (!hasGoogleMap()) return;
    gmapPlaceEntries.forEach((entry) => {
      try {
        const pName = brrPlaceField(entry.place.name);
        entry.el.title = pName;
        entry.el.setAttribute("aria-label", pName);
        entry.marker.title = pName;
        if (gmapActiveContentKey === entry.key && gmapInfoWindow) {
          gmapInfoWindow.setContent(entry.buildContent());
        }
      } catch {}
    });
    if (gmapLastRouteArgs) {
      const { routeData, waypoints, onOpenPlace } = gmapLastRouteArgs;
      drawOnGoogle(routeData, waypoints, onOpenPlace, { skipFit: true });
    }
  }

  function drawOnOfflineSvg(hostEl, routeData, waypoints) {
    const offline = hostEl && hostEl.querySelector(".offline-map");
    if (!offline || !routeData || !routeData.path || routeData.path.length < 2) return false;
    const stage = offline.querySelector(".offline-map-stage") || offline;
    offline.querySelector(".offline-route-line")?.remove();

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.classList.add("offline-route-line");
    svg.setAttribute("viewBox", "95 0 580 540");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("aria-hidden", "true");

    const project = ([lat, lon]) => [
      126 + (lon - 23.70) * 59.2,
      253 + (53.90 - lat) * 99.2,
    ];
    const ptsStr = routeData.path
      .map((pt) => project(pt).map((v) => v.toFixed(1)).join(","))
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
      makeLine("#3b1b0a", 8.2, 0.34, null),
      makeLine("#a23511", 4.6, 0.94, routeData.source === "fallback" ? "9 6" : null)
    );
    if (routeData.source !== "fallback") {
      svg.append(makeLine("#f8d486", 1.9, 0.88, "7 9"));
    }

    stage.insertBefore(svg, stage.querySelector(".offline-map-markers"));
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
      if (totalPlaces === 19 && waypoints[0]?.id === "minsk") {
        const bestBannerStats = document.getElementById("route-best-stats");
        if (bestBannerStats) {
          bestBannerStats.textContent = `${roadTag}${routeData.totalKm}\u00a0${brrTx("км")} (~${formatDuration(routeData.totalMin)})`;
        }
      }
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
        refreshGoogleMarkersLocale();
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
    refreshGoogleMarkersLocale();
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
    bindYandexHoverBalloon,
    applyMapPopupZoomVars,
    fetchMapsConfig,
    mountGoogleMap,
    destroyGoogleMap,
    syncGoogleMarkers,
    focusGooglePlace,
    hasGoogleMap,
    clearGoogleRoute,
    drawOnGoogle,
    refreshGoogleMarkersLocale,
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
