const CACHE_VERSION = "belarus-guide-v20261218-4";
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
  "./guide.css",
  "./bison-guide.css",
  "./i18n.css",
  "./telegram-miniapp.css",
  "./travel-enhancements.css",
  "./travel-companion-ui.css",
  "./app-enhancements.css",
  "./site-polish.css",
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
  "./travel-companion-ui.js",
  "./pwa-install.js",
  "./app-enhancements.js",
  "./postcards/mir-golden.jpg",
  "./postcards/nesvizh-winter.jpg",
  "./postcards/kolozha-mist.jpg",
  "./postcards/gervyaty-night.jpg",
  "./postcards/kossovo-daylight.jpg",
  "./postcards/kamenets-vintage.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(STATIC_CACHE)
      .then((cache) =>
        Promise.allSettled(
          PRECACHE_URLS.map((url) =>
            cache.add(new Request(url, { cache: "reload" }))
          )
        )
      )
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

  const url = new URL(req.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // Never intercept local export/API endpoints or external dynamic APIs (Telegram, Workers, Weather, Maps)
  if (url.pathname.startsWith("/api/")) return;
  const isSameOrigin = url.origin === self.location.origin;

  if (!isSameOrigin) {
    // Cache Wikimedia place photos opportunistically when opened online
    if (url.hostname.includes("wikimedia.org")) {
      event.respondWith(
        caches.open(MEDIA_CACHE).then(async (cache) => {
          const cached = await cache.match(req);
          if (cached) return cached;
          try {
            const fresh = await fetch(req);
            if (fresh && (fresh.ok || fresh.type === "opaque")) {
              cache.put(req, fresh.clone()).catch(() => {});
            }
            return fresh;
          } catch {
            return cached || Response.error();
          }
        })
      );
    }
    return;
  }

  // HTML navigations: Network-First with fallback to cached index.html
  if (req.mode === "navigate" || (req.headers.get("accept") || "").includes("text/html")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put("./index.html", copy)).catch(() => {});
          }
          return res;
        })
        .catch(async () => {
          const cached = (await caches.match(req, { ignoreSearch: true })) || (await caches.match("./index.html"));
          return cached || new Response("Офлайн-режим: откройте сайт один раз с интернетом.", {
            status: 503,
            headers: { "Content-Type": "text/plain; charset=utf-8" },
          });
        })
    );
    return;
  }

  // Audio stories and 3D models: Cache-First once fetched (skip range requests cleanly)
  if (/\.(mp3|glb|png|jpg|jpeg|webp|svg)$/i.test(url.pathname) && !req.headers.has("range")) {
    event.respondWith(
      caches.open(MEDIA_CACHE).then(async (cache) => {
        const cached = await cache.match(req, { ignoreSearch: true });
        if (cached) return cached;
        try {
          const fresh = await fetch(req);
          if (fresh && fresh.ok) {
            cache.put(req, fresh.clone()).catch(() => {});
          }
          return fresh;
        } catch {
          return cached || Response.error();
        }
      })
    );
    return;
  }

  // CSS/JS assets: Network-First so versioned updates apply immediately (cache fallback offline)
  event.respondWith(
    caches.open(STATIC_CACHE).then(async (cache) => {
      try {
        const fresh = await fetch(req);
        if (fresh && fresh.ok) {
          cache.put(req, fresh.clone()).catch(() => {});
        }
        return fresh;
      } catch {
        const cached =
          (await cache.match(req)) ||
          (await cache.match(req, { ignoreSearch: true }));
        return cached || Response.error();
      }
    })
  );
});
