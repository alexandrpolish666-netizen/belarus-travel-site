const CACHE_VERSION = "belarus-guide-v20261231-1";
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const MEDIA_CACHE = `${CACHE_VERSION}-media`;

const PRECACHE_URLS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./icon.svg",
  "./pwa-192x192.png",
  "./pwa-512x512.png",
  "./pwa-maskable-512x512.png",
  "./apple-touch-icon.png",
  "./belarus-fallback.svg",
  "./winter-gifts.webp",
  "./guide.css",
  "./bison-guide.css",
  "./i18n.css",
  "./telegram-miniapp.css",
  "./travel-enhancements.css",
  "./travel-companion-ui.css",
  "./site-polish.css",
  "./winter-vibe.css",
  "./vendor/leaflet/leaflet.css",
  "./vendor/leaflet/leaflet.js",
  "./vendor/leaflet/images/layers.png",
  "./vendor/leaflet/images/layers-2x.png",
  "./vendor/leaflet/images/marker-icon.png",
  "./vendor/leaflet/images/marker-icon-2x.png",
  "./vendor/leaflet/images/marker-shadow.png",
  "./vendor/maplibre/maplibre-gl.css",
  "./vendor/maplibre/maplibre-gl.js",
  "./vendor/maplibre/leaflet-maplibre-gl.js",
  "./route-geometries.js",
  "./real-road-routing.js",
  "./image-config.js",
  "./i18n-dicts.js",
  "./i18n-data.js",
  "./i18n.js",
  "./alice-ai.js",
  "./tts-hydrogen.js",
  "./voice-tts.js",
  "./guide.js",
  "./bison-guide.js",
  "./export-drawer.js",
  "./telegram-miniapp.js",
  "./travel-enhancements.js",
  "./back-to-top-utils.js",
  "./travel-companion-ui.js",
  "./winter-vibe.js",
  "./motion-craft.js",
];

async function safeOpenCache(name) {
  try {
    return await caches.open(name);
  } catch {
    return null;
  }
}

async function safeMatchCache(cache, req, opts) {
  try {
    if (cache) return await cache.match(req, opts);
    return await caches.match(req, opts);
  } catch {
    return undefined;
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    safeOpenCache(STATIC_CACHE)
      .then((cache) => {
        if (!cache) return null;
        return Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: "reload" }))
          )
        );
      })
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== STATIC_CACHE && key !== MEDIA_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .catch(() => {})
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  if (req.cache === "only-if-cached" && req.mode !== "same-origin") return;
  if (req.headers.has("range")) return;

  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // Never intercept cross-origin requests (Wikimedia images, map tiles, CDNs, Telegram),
  // dev-server internal paths, or API routes so aborted/external fetches never fail respondWith.
  if (url.origin !== self.location.origin) return;
  if (
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/@") ||
    url.pathname.startsWith("/__")
  ) {
    return;
  }

  // HTML navigations: Network-First with fallback to cached index.html
  if (req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      (async () => {
        const cache = await safeOpenCache(STATIC_CACHE);
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok && cache) {
            cache.put("./index.html", fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch {
          const cached =
            (await safeMatchCache(cache, req, { ignoreSearch: true })) ||
            (await safeMatchCache(null, "./index.html"));
          return (
            cached ||
            new Response("Офлайн-режим: откройте сайт один раз с интернетом.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" },
            })
          );
        }
      })()
    );
    return;
  }

  // Full 200 3D binary models (.glb/.gltf <= 20MB): Cache-First in MEDIA_CACHE for instant repeat loads.
  // Range requests already returned early above so native streaming/partial HTTP stays intact.
  if (/\.(glb|gltf)$/i.test(url.pathname)) {
    event.respondWith(
      (async () => {
        const cache = await safeOpenCache(MEDIA_CACHE);
        const cached = await safeMatchCache(cache, req, { ignoreSearch: true });
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          const contentLen = Number(fresh?.headers?.get("content-length") || 0);
          if (
            fresh &&
            fresh.status === 200 &&
            fresh.type === "basic" &&
            cache &&
            (!contentLen || contentLen <= 20 * 1024 * 1024)
          ) {
            cache.put(req, fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch {
          return cached || new Response(null, { status: 503, statusText: "Offline" });
        }
      })()
    );
    return;
  }

  // Immutable cached place photos & pinned vendor libraries (subpath-safe for GitHub Pages): Cache-First
  const isPhotosReq = url.pathname.startsWith("/photos/") || /\/photos\//i.test(url.pathname);
  const isVendorReq = url.pathname.startsWith("/vendor/") || /\/vendor\//i.test(url.pathname);
  if (
    isPhotosReq ||
    isVendorReq ||
    (/\.(mp3|png|jpg|jpeg|webp|svg)$/i.test(url.pathname) && !/\/alisa-avatar\./i.test(url.pathname))
  ) {
    event.respondWith(
      (async () => {
        const cache = await safeOpenCache(isVendorReq ? STATIC_CACHE : MEDIA_CACHE);
        const cached = await safeMatchCache(cache, req, { ignoreSearch: !isPhotosReq });
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.status === 200 && fresh.type === "basic" && cache) {
            cache.put(req, fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch {
          const fallback = await safeMatchCache(cache, req, { ignoreSearch: true });
          return fallback || new Response(null, { status: 503, statusText: "Offline" });
        }
      })()
    );
    return;
  }

  // CSS/JS assets: Network-First so versioned updates apply immediately (cache fallback offline)
  event.respondWith(
    (async () => {
      const cache = await safeOpenCache(STATIC_CACHE);
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.status === 200 && fresh.type === "basic" && cache) {
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch {
        const cached =
          (await safeMatchCache(cache, req)) ||
          (await safeMatchCache(cache, req, { ignoreSearch: true }));
        return cached || new Response("", { status: 503, statusText: "Offline" });
      }
    })()
  );
});
