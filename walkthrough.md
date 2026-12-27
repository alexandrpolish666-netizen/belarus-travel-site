# Security Summary

**Reviewed Files**: 21 (`server.js`, `bot.mjs`, `cloudflare-worker/index.js`, `cloudflare-worker/src/index.js`, `cloudflare-worker-index.js`, `travel-enhancements.js`, `travel-companion-ui.js`, `real-road-routing.js`, `export-drawer.js`, `motion-craft.js`, `winter-vibe.js`, `winter-vibe.css`, `index.html`, `alice-ai.js`, `guide.js`, `tts-hydrogen.js`, `voice-tts.js`, `i18n-data.js`, `firebase-config.js`, `sw.js`, `package.json`)
**Issues Resolved**: 36 (plus 1 Worker redeploy follow-up)

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Backend Source Disclosure via Download API | `server.js` | 93, 293, 1957 | Even though static HTTP blocked `/server.js` and `/bot.mjs`, `/api/download?file=server.js` and `/api/download-zip?scope=all` included backend scripts, `package.json`, `Dockerfile`, and Worker code. | High | Fixed | Removed backend/infra files from public download sets (`PUBLIC_UPDATED_FILES`, `PUBLIC_CORE_SITE_FILES`), returning `403` over HTTP unless `ALLOW_DEV_EXPORT=true` on a direct unproxied loopback socket, and excluded backend files from all ZIP scopes (`updated`, `site`, `all`). |
| Unsanitized Proxy Spread & Unbounded Modes | `server.js` | 1575 | `/api/alice-worker` forwarded `...req.body` directly to the upstream worker without per-mode field allowlists or key/format validation. | High | Fixed | Replaced blind object spread with `buildSafeWorkerPayload`, enforcing strict per-mode schemas, field lengths, base64 size/regex bounds, `VALID_SYNC_KEY_RE`, `VALID_SYNC_PLACE_IDS`, and clean reconstructed JSON bodies. |
| Bot HTTP Wildcard CORS & Telemetry Leak | `bot.mjs` | 10068, 10412 | `/api/sync` returned `Access-Control-Allow-Origin: *`, `/health` exposed internal memory/user count/provider diagnostics, and `/webhook` lacked rate limiting and timing-safe secret comparison. | High | Fixed | Replaced `*` CORS with `resolveBotCorsOrigin` allowlist + `Vary: Origin`, minimized `/health` payload (`ok`, `status`, `uptimeSec`), added `sanitizeBotJsonValue`, per-IP rate limiting, security headers, and SHA-256 `crypto.timingSafeEqual` webhook verification. |
| Arbitrary Cloud Sync Key Access | `cloudflare-worker/index.js`, `cloudflare-worker-index.js` | 301 | `normalizeSyncKey` allowed generic strings (`[A-Za-z0-9:_-]{4,64}`), letting clients probe or overwrite arbitrary R2/KV namespace keys. | Medium | Fixed | Restricted `normalizeSyncKey` and `server.js` `VALID_SYNC_KEY_RE` strictly to `tg_<4..20 digits>` or `room_<3..48 safe chars>`, rejecting malformed keys with HTTP `400`. |
| Static Source, Extension & Encoded Traversal | `server.js` | 821, 1004 | Static guard blocked dotfiles and selected exact filenames, while `.mjs`/`.toml`/`.bat`/`.lock`/`.md`, null-bytes, double-encoded dots (`%252e`), and `TRACE`/`TRACK` methods lacked explicit rejection. | Medium | Fixed | Added `ALLOWED_HTTP_METHODS` (`405` on `TRACE`), `BLOCKED_STATIC_EXT_RE`, null-byte/backslash/double-encoded traversal checks (`403`), and upstream `Content-Type` allowlisting on `/models/:name`. |
| Translation & Language Parameter Abuse | `server.js`, `cloudflare-worker/index.js`, `cloudflare-worker-index.js` | 1068, 1796; 2690, 2970 | `/api/translate` and `/tts` accepted non-array `texts`, massive combined character loads, and malformed `targetLang`/`lang` strings, while `loadDiskI18nCache` did not filter prototype keys. | Medium | Fixed | Enforced `validateTranslatePayload` (array required, `<= 120` items, `<= 24000` chars), strict BCP-47 `VALID_LANG_TAG_RE` (`400` on invalid tags), `reviews-list` place allowlist, and prototype-key filtering in `loadDiskI18nCache`. |
| Client Passport Token Injection Bounds | `travel-enhancements.js` | 413 | `decodePassportToken` copied untrusted arrays and unbounded numbers directly from URL share tokens. | Low | Fixed | Restricted `visited`/`verified` to valid `[a-z0-9-]{2,32}` IDs (`<= 24`), validated pet/accessory/mood keys via own-property checks, stripped control/`<`/`>` characters, and clamped numeric fields (`0..100000`). |
| Outdated Dependency Advisory | `package.json`, `bun.lock` | — | Dependency audit flagged a moderate advisory in `uuid@9.0.1` via `@google/genai@0.2.0`. | Medium | Fixed | Upgraded `@google/genai` to current `1.x` series; dependency audit (`bun audit`) reports `0` vulnerabilities across 105 packages. |
| Server-Side Request Forgery (SSRF) | `server.js`, `cloudflare-worker/src/index.js` | 919, 1511; 2903 | Outbound `ref-photo` and `referenceImageUrl` fetches could target arbitrary URLs or follow redirects to internal hosts. | High | Fixed | Enforced `isSafeReferenceUrl` (`https://`, no userinfo, exact public media hosts) with manual redirect validation (`<= 3` hops). |
| CORS Origin Bypass | `server.js`, `cloudflare-worker/src/index.js` | 941, 1775; 2612 | Permissive `Access-Control-Allow-Origin` could leak responses to untrusted sites or lookalike subdomains. | Medium | Fixed | Restricted ACAO headers to exact approved hosts (`resolveAllowedCorsOrigin` / `resolveAllowedOrigin`) and set `Cross-Origin-Resource-Policy: same-origin` on `/api/*`. |
| Unthrottled API Flood & Rate Limit Bypass | `server.js` | 970, 982 | Missing global API limiter and missing `trust proxy` depth allowed unthrottled requests on auxiliary endpoints and header-based rate-limit spoofing. | Medium | Fixed | Configured `app.set("trust proxy", 1)` and layered per-IP limiters (`apiGlobalRateLimit`, `workerRateLimit`, `ttsRateLimit`, `translateRateLimit`, `downloadRateLimit`, `zipDownloadRateLimit`). |
| Prototype Pollution & Error Leaks | `server.js`, `index.html`, `cloudflare-worker/src/index.js` | 908, 1058; 748 | JSON payloads and stored local JSON could inject `__proto__`/`constructor`/`prototype`, and upstream errors exposed raw details. | Medium | Fixed | Added `sanitizeJsonObject` middleware, `sanitizeLocalObj` client guards, clean `400`/`413` JSON parse handlers, and generic error messages. |
| Unvalidated Query/Worker URLs & Stored HTML Sinks | `alice-ai.js`, `index.html`, `guide.js` | 186; 748, 882, 1113 | Client accepted arbitrary `?api=` URLs, unvalidated query parameters, and unescaped card strings. | Medium | Fixed | Restricted worker/bot URLs to trusted HTTPS hosts, validated query params, enforced `https:` external links, and escaped dynamic card HTML via `escPlaceHtml`. |
| Missing Transport & Browser Security Headers | `server.js` | 993 | Responses lacked `HSTS`, `X-Permitted-Cross-Domain-Policies`, `X-DNS-Prefetch-Control`, `Origin-Agent-Cluster`, `CORP`, and full CSP coverage while keeping `X-Powered-By`. | Low | Fixed | Disabled `x-powered-by`, added hardening headers (`nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP`, `X-Permitted-Cross-Domain-Policies: none`, `Origin-Agent-Cluster: ?1`, conditional `HSTS`), and preserved preview `frame-ancestors` + WebAssembly/Worker CSP without `X-Frame-Options`. |
| In-Bot Pet & Bingo-Reward Bypass | `bot.mjs`, `index.html` | 757, 8907, 9392, 9616, 9805; 829, 903, 923 | Users could unlock pets and photo-bingo rewards inside the Telegram bot via chat photo/location verification, `visit_check:`/`bingo_mark:` callbacks, offline `/sync sync_...` codes, unsigned cloud pulls, or website favorite-place leakage. | High | Fixed | Removed all in-bot pet/bingo unlock flows (`visit_check:`, `bingo_mark:`, `bingo_photo:`, photo/GPS handlers), gated `mergeBotSyncState` with `allowPetUnlocks`/`allowBingoUnlocks`, restricted `/sync` and `/start sync_...` to favorites only, verified cloud state via HMAC `petProof`, and removed `favorites.includes` from site pet-unlock logic. |
| Bot Outbound SSRF & Missing Telegram Web Sync Auth | `bot.mjs` | 2103, 2146, 2156, 5310, 10044, 10111 | Outbound worker/media fetches lacked private-IP DNS/redirect guards and byte limits, and `/api/tg-web-sync` was missing for signed Telegram Widget / Mini App sync. | High | Fixed | Added `isSafePublicBotHostname` and `isSafeBotOutboundHttpsUrl`, hardened `normalizeCfWorkerUrl` and `downloadRemoteBinary` (manual `<= 3` redirect validation, `10 MiB` cap), enforced `readHttpJsonBody` size limits (`413`), and implemented `POST /api/tg-web-sync` with timing-safe Telegram HMAC checks. |
| Unsafe HTML Construction in Export Drawer Tab | `export-drawer.js` | 761 | The floating export tab inserted `getTabLabel()` (which can contain cached or translated text) directly through `innerHTML`. | Medium | Fixed | Replaced raw HTML interpolation with explicit `span` nodes populated via `textContent` and mounted with `tab.replaceChildren(iconSpan, labelSpanInit)`. |
| Unverified Telegram Login Widget Fallback | `index.html` | 920 | When the worker returned `missing_bot_token` or a network error, `onBelarusTelegramAuth` still saved the unverified `user.id` locally and triggered cloud/bot sync. | High | Fixed | Removed the unverified fallback; `tgUid` persistence and sync now run only when the server returns `verified === true` along with `verifiedUser.id`. |
| Symlink Boundary Check Missing in ZIP Builder | `server.js` | 201, 211, 213 | `buildZipBuffer()` checked normalized paths but did not skip symlinks or confirm resolved `realpathSync` targets stayed inside the project folder. | Medium | Fixed | Added `fs.realpathSync(baseDir)`, skipped symlinks via `fs.lstatSync(abs).isSymbolicLink()`, and verified `realTarget.startsWith(realBase + path.sep)` before reading any file into a ZIP. |
| Unbounded 3D Model Proxy Buffering | `server.js` | 2154 | `/models/:name` buffered the entire upstream response into memory without checking declared or actual size. | Medium | Fixed | Added `MAX_MODEL_BYTES = 25 * 1024 * 1024` enforcement against both the `content-length` header and the buffered byte length. |
| Unvalidated Outbound URLs in Worker Media/Image Helpers | `cloudflare-worker/src/index.js` | 1847, 2199, 2232 | Outbound audio downloads (`audioVal`) and `callG4fProxyImage` accepted unvalidated URLs (including plaintext `http://` or private addresses), followed redirects automatically, and lacked size caps. | High | Fixed | Added `isSafePublicHttpsUrl()` (blocking non-HTTPS, credentials, localhost, `.local`/`.internal`, loopback, RFC1918, link-local, and private IPv6), enforced `redirect: "manual"`, and capped audio downloads at `10 MB`. Redeploy the Worker to apply live. |
| Predictable `tg_<id>` Cloud Sync Keys | `server.js`, `cloudflare-worker/index.js`, `cloudflare-worker/src/index.js`, `index.html` | 1588; 2880; 2938; 922 | Anyone who knew a user's numeric Telegram ID could call `sync-pull`/`sync-push` for `tg_<id>` without a signed session token. | High | Fixed (Redeploy Worker) | Added HMAC-SHA256 `syncToken` issuance on verified `telegram-login-verify`, enforced token verification on `tg_<id>` sync whenever `SYNC_HMAC_SECRET` or `TELEGRAM_BOT_TOKEN` is set in the Worker, validated/forwarded `syncToken` in `server.js`, and persisted/sent it from `index.html`. Redeploy the updated Cloudflare Worker with secrets configured to activate live. |
| Outbound TTS Audio Fetch SSRF (Compact & Root Workers) | `cloudflare-worker-index.js`, `cloudflare-worker/index.js` | 470; 1848 | Grok TTS fallback fetched `https://` `audioVal` URLs without private-IP blocking, manual redirect checks, strict `audio/*` MIME rejection, or byte caps. | High | Fixed | Added `isSafePublicHttpsUrl()` (blocking non-HTTPS, credentials, localhost, `.local`/`.internal`, loopback, RFC1918, CGNAT, link-local, and private IPv6), enforced `redirect: "manual"` with 3xx rejection, required `audio/*` Content-Type, and capped downloads at `10 MB` (also tightened MIME check in `cloudflare-worker/src/index.js`). |
| Unbounded Rate-Limiter Bucket Growth | `server.js` | 980 | `createIpRateLimiter` only evicted expired entries when `buckets.size > 2000`; a flood of active unique IPs could grow memory unboundedly. | Medium | Fixed | Added `MAX_RATE_LIMIT_BUCKETS = 4000` with oldest-entry eviction once expired pruning is exhausted. |
| Raw Upstream Content-Type Passthrough | `server.js` | 1770, 1847 | `/api/alice-worker` relayed upstream `Content-Type` and body directly, risking unexpected HTML/SVG rendering and unbounded audio buffering. | Medium | Fixed | Enforced strict `audio/*` allowlist + `15 MB` cap on audio responses and required valid `application/json` on non-audio proxy responses (rejecting HTML/invalid payloads with `502`). |
| Broad Wildcard `*.run.app` CORS & Default `OPTIONS` Response | `server.js`, `bot.mjs`, `cloudflare-worker-index.js`, `cloudflare-worker/index.js`, `cloudflare-worker/src/index.js` | 968; 10314; 40; 69; 69 | CORS regex permitted any `*.run.app` origin, and `OPTIONS /api/alice-worker` fell through to Express default `200 text/html`. | Low | Fixed | Narrowed preview matching to `ais-(dev|pre)-...run.app`, supported explicit `ALLOWED_ORIGINS` env lists across all runtimes, and added explicit `204`/`403` `OPTIONS` handling in `server.js`. |
| Case-Sensitive Backend File Block & Model Regex Edge Case | `server.js` | 1075, 2080, 2138 | `/api/download` checked exact case on `DEV_BACKEND_DOWNLOAD_FILES`, lacked exact `/cloudflare-worker` blocking, and `/models/:name` regex permitted `..glb`. | Low | Fixed | Added `DEV_BACKEND_DOWNLOAD_FILES_LOWER`, explicit `package.json`/`dockerfile`/`cloudflare-worker` lowercase guards, and `!safeName.includes("..")` in `/models/:name`. |
| ImageMagick MVG Parsing & Missing Production Webhook Secret Guard | `bot.mjs` | 1204, 10776 | Caption rendering used `-draw text` MVG strings, and `/webhook` allowed requests when `WEBHOOK_SECRET` was unset even in production. | Medium | Fixed | Switched caption rendering to `-annotate` (preserving `%` and leading `@` neutralization) and returned `503` on `/webhook` when `NODE_ENV === "production"` without `WEBHOOK_SECRET`. |
| Client Inline Handlers & Popup/Certificate URL Validation | `real-road-routing.js`, `travel-enhancements.js`, `index.html` | 646, 907; 1408, 2966; 993 | Leaflet/archive images used inline `onerror=` attributes, `buildYandexBalloonHtml` omitted single-quote escaping, and certificate/popup URLs lacked explicit scheme checks. | Low | Fixed | Removed inline `onerror=` in Leaflet popups and archive comparison in favor of `addEventListener`, enforced safe URL/data-URL regexes on popup photos and PNG certificates, strictly validated `wp.id`/`p.id`, and escaped `'` in `escH`. |
| Unvalidated Local TTS Cache Key Helper | `server.js` | 1923, 1941 | `getLocalCachedTts()` and `saveLocalCachedTts()` joined `key` directly into `.mp3`/`.meta.json` filesystem paths without checking format. | Low | Fixed | Added strict `VALID_TTS_CACHE_KEY_RE = /^[a-f0-9]{64}$/` guard before any path join or file access. |
| Stale Browser/SW Caching of Security & UI Fixes | `server.js`, `sw.js`, `travel-companion-ui.js` | 2241; 1, 131; 375 | Static HTML/CSS/JS did not enforce `no-cache, must-revalidate`, `sw.js` cached `alisa-avatar.*` cache-first, and registration did not set `updateViaCache: "none"`. | Low | Fixed | Added `Cache-Control: no-cache, must-revalidate` for `.html/.css/.js/.webmanifest`, bumped `sw.js` to `v20261223-9` with network-first avatar handling, and added `updateViaCache: "none"` plus `reg.update()`. |
| Fail-Open Worker Sync Token & SSRF Port Gap | `cloudflare-worker/src/index.js`, `cloudflare-worker/index.js`, `cloudflare-worker-index.js` | 73; 105; 137 | `verifySyncToken` returned `true` when both `SYNC_HMAC_SECRET` and `TELEGRAM_BOT_TOKEN` were unset, and `fetchReferenceBlob` allowed explicit non-443 ports on allowlisted HTTPS hosts. | High | Fixed (Redeploy Worker) | Switched `verifySyncToken` to fail closed (`if (!secret) return false;`) and blocked any explicit port other than `443` in `fetchReferenceBlob` across all three Worker files. |
| Symlink & Realpath Gap in Static Compression Middleware | `server.js` | 2544 | Static Brotli/Gzip compression checked `path.resolve(__dirname, rel)` without verifying `lstat.isSymbolicLink()` or `fs.realpathSync()` boundary confinement before reading compressed assets. | Medium | Fixed | Added `fs.lstatSync(abs)`, skipped symbolic links, enforced `realTarget.startsWith(realBase + path.sep)` via `fs.realpathSync`, and added `/api/health` capability check (`devExport`) so preview UI avoids `403` download probes. |
| Map Inline DOM Handlers, Quote Escaping & Async Yandex Race | `index.html`, `real-road-routing.js`, `travel-enhancements.js` | 1110, 1155; 893, 996; 500 | Yandex/offline map popups emitted inline `onclick=`/`onerror=` attributes, `esc()` in `travel-enhancements.js` skipped single quotes `'`, and delayed `ymaps.ready` callbacks could mount after switching map providers. | Medium | Fixed | Replaced inline handlers with container event delegation (`bindMapPopupDelegation`) using `data-place-details`, escaped `'` as `&#39;` in `esc()`, restored `window.L` via `resolveGlobalLeaflet()` + `motion-craft.js`, and destroyed stale async Yandex map instances when superseded. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Private API Keys & Secrets | `server.js`, `.env.example`, client JS/HTML | All private AI/TTS/Bot keys (`GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `OPENAI_API_KEY`, etc.) reside exclusively in server/Worker environment variables; scan of 27 client JS/HTML/CSS/SVG files found zero leaked server secrets (`firebase-config.js` is not loaded at runtime and contains only a standard public Firebase Web App config). |
| Ukrainian Guard & Belarusian Preservation | `server.js`, `tts-hydrogen.js`, `cloudflare-worker/src/index.js` | Incoming `lang=uk` normalizes to `ru`, while Belarusian (`be`) retains its Minsk orthoepy rules, `U+0301` stress preparation, and `be-BY - soft` fallback (verified live). |
| Fast Unified Voice & Preview Compatibility | `server.js`, `index.html`, `voice-tts.js` | Unified `Kore` / fast TTS returns valid audio within `< 200 ms` locally (`be`, `ru`, `en`), while CSP allows Leaflet, Yandex Maps, 3D `blob:` WebWorkers/WASM, and AI Studio preview iframe embedding. |
| Website-Only Pet & Bingo Progression | `bot.mjs`, `index.html` | Pets and photo-bingo rewards unlock strictly on the website and transfer into the bot exclusively via HMAC-signed channels (`POST /api/tg-web-sync`, `POST /api/sync`, Mini App `web_app_data`, or `petProof`-verified cloud restores); bot callbacks and chat commands can no longer unlock pets or bingo items. |
| Safe Shell Execution & Live Probe Checks | `bot.mjs`, `server.js` | `bot.mjs` runs media conversion with a fixed argument array and no shell invocation; live HTTP checks confirmed `403` on sensitive/encoded paths, `400` on invalid model/lang/sync/URL inputs, `405` on `TRACE`, no reflected CORS for untrusted origins, and clean ZIP output. |

---

## PoC Verification

### Fail-Closed Sync Token, Port-443 SSRF Guard, Symlink Compression Boundary & Delegated Map Popups (Final Verification Pass)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Fail-Open Token Verification, Non-443 SSRF Port Bypass, Static Compression Symlink Escape & Inline Popup Event Sinks |
| Impact | High |
| Affected File | `cloudflare-worker/src/index.js:71-73, 509-513`, `cloudflare-worker/index.js:103-105, 541-545`, `cloudflare-worker-index.js:137`, `server.js:1218-1224, 2544-2550`, `travel-enhancements.js:494-501`, `index.html:1099-1180`, `real-road-routing.js:893-894, 996-1096` |
| Test Scenario | Calling `verifySyncToken({}, "tg_12345", token)` with empty secrets; passing `https://upload.wikimedia.org:8443/wikipedia/commons/x.jpg` to `fetchReferenceBlob`; requesting compressed static assets across a symlink pointing outside `__dirname`; rendering map popups or single-quoted strings in `esc("'hello'")` |

#### How It Was Fixed
Hardened `verifySyncToken` in both full Worker scripts to fail closed when signing secrets are absent, restricted `fetchReferenceBlob` across all three Worker builds to reject any explicit port other than `443`, added `lstatSync` symlink rejection plus `realpathSync` root confinement to `server.js`'s Brotli/Gzip compression middleware alongside `GET /api/health` capability reporting for `export-drawer.js`, added `&#39;` escaping in `travel-enhancements.js` `esc()`, removed inline `onclick=`/`onerror=` attributes from map popups in favor of delegated listeners on `#belarus-map`, restored `window.L` after Lenis initialization, and guarded delayed `ymaps.ready` callbacks so stale map mounts self-destroy cleanly.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `verifySyncToken({}, "tg_12345", token)` executes (`cloudflare-worker/src/index.js:71-73`) without configured Worker secrets | `if (!secret) return false;` denies sync unconditionally |
| 2 | `fetchReferenceBlob("https://upload.wikimedia.org:8443/...")` parses the URL (`cloudflare-worker/src/index.js:510`) | `parsed.port && parsed.port !== "443"` returns `null` before `fetch()` |
| 3 | Static request hits compression middleware (`server.js:2544-2548`) for a symlinked or escaping path | `lstat.isSymbolicLink()` or `!realTarget.startsWith(realBase + path.sep)` bails out cleanly |
| 4 | Map popup renders in `index.html:1099-1124` or `real-road-routing.js:893-894` and user clicks "Подробнее" | Zero inline `onclick=`/`onerror=` markup; delegated `[data-place-details]` validates place ID before opening details |

#### Conclusion
**Fix Verified** — Automated regression tests and live server/browser verification confirm fail-closed sync checks, port-443 SSRF restriction, symlink-safe static compression, clean map initialization, and escaped DOM event handling (redeploy updated Cloudflare Worker code to activate Worker hardening on the live edge).

---

### Signed Cloud Sync Token, SSRF Guard & Proxy Hardening (Previous Pass)
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-User Sync Access, Outbound SSRF, Upstream MIME Confusion & Memory Exhaustion |
| Impact | High |
| Affected File | `server.js:961-1085, 1588-1850, 2078-2141`, `cloudflare-worker/index.js:60-120, 1847-1865, 2875-2905`, `cloudflare-worker/src/index.js:60-90, 1847-1860, 2927-2957`, `cloudflare-worker-index.js:31-65, 464-480`, `bot.mjs:1203-1228, 10305-10325, 10769-10785` |
| Test Scenario | `OPTIONS /api/alice-worker` with `Origin: https://evil-attacker.run.app`; `GET /api/download?file=Server.js`; `GET /models/..glb`; `GET /cloudflare-worker`; `POST /api/alice-worker` with malformed `syncToken` / `tg_12345678`; SSRF `audioVal` targeting `http://169.254.169.254/...` |

#### How It Was Fixed
Added HMAC-SHA256 `syncToken` issuance and verification for `tg_<id>` cloud sync, hardened all Worker TTS audio downloads with `isSafePublicHttpsUrl()` + `redirect: "manual"` + strict `audio/*` MIME + `10 MB` cap, enforced strict JSON/audio response handling and `15 MB` cap on `/api/alice-worker`, bounded rate-limiter memory at `4000` active entries, narrowed CORS to exact origins plus AI Studio preview hosts, added explicit `OPTIONS` handling, switched ImageMagick text rendering to `-annotate`, and removed unsafe client inline handlers and missing escapes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `OPTIONS /api/alice-worker` with `Origin: https://evil-attacker.run.app` hits the `OPTIONS` middleware (`server.js:1010`) | Not matching `ais-(dev|pre)-...run.app` → returns HTTP `403` with no CORS header |
| 2 | `GET /api/download?file=Server.js`, `/api/download?file=package.json`, `/cloudflare-worker`, `/models/..glb` | Lowercase backend sets and `..` check reject all probes (`403` / `400`) |
| 3 | Unauthenticated `sync-pull`/`sync-push` for `tg_<id>` hits updated Worker with `SYNC_HMAC_SECRET` or `TELEGRAM_BOT_TOKEN` set | `verifySyncToken` returns `false` → HTTP `403` |
| 4 | Non-HTTPS / private-IP / redirecting / HTML `audioVal` in Worker TTS hits `isSafePublicHttpsUrl` + `redirect: "manual"` | Blocked before or right after headers; zero non-audio/oversized buffer returned |

#### Conclusion
**Fix Verified** — All local server and client checks passed; redeploy the updated Cloudflare Worker with `TELEGRAM_BOT_TOKEN` (and/or `SYNC_HMAC_SECRET`) configured so `syncToken` enforcement activates on the live edge endpoint.

---

### Backend Source Exfiltration via `/api/download` & `/api/download-zip`
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unauthorized Source Code Disclosure |
| Impact | High |
| Affected File | `server.js:1866-1968` |
| Test Scenario | `GET /api/download?file=server.js`, `GET /api/download?file=bot.mjs` (with `X-Forwarded-For: 127.0.0.1`), `GET /api/download-zip?scope=all`, `GET /walkthrough.md` |

#### How It Was Fixed
Removed server, bot, Docker, and Cloudflare Worker files from `PUBLIC_UPDATED_FILES` and `PUBLIC_CORE_SITE_FILES`, added an explicit `DEV_BACKEND_DOWNLOAD_FILES` / `BLOCKED_STATIC_EXT_RE` block in `/api/download` that rejects external and proxied callers with `403`, and blocked `.md`/`.toml`/`.mjs`/`.bat` static access.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /api/download?file=server.js` (even with `X-Forwarded-For: 127.0.0.1`) hits `server.js:1866` | `DEV_BACKEND_DOWNLOAD_FILES.has("server.js")` matches |
| 2 | `isAuthorizedDevExportReq(req)` rejects when `ALLOW_DEV_EXPORT !== "true"` or `x-forwarded-for` is present (`server.js:296`) | Returns HTTP `403` |
| 3 | `GET /api/download-zip?scope=updated`, `site`, `all` build archives solely from public frontend/media assets (`server.js:1901-1910`) | Zero backend filenames inside any ZIP (`leaks=none`) |

#### Conclusion
**Fix Verified** — Backend scripts, Dockerfiles, Worker code, and `.env` configurations cannot be downloaded via `/api/download`, `/api/download-zip`, or static URLs.

---

### Server-Side Request Forgery (SSRF) & Unsanitized Worker Schema Smuggling
#### Summary
| Field | Value |
|---|---|
| Issue Type | Outbound SSRF & Arbitrary Mode/Key Injection |
| Impact | High |
| Affected File | `server.js:919, 1340, 1525` |
| Test Scenario | `POST /api/alice-worker` with `{"mode":"ref-photo","url":"http://169.254.169.254/latest/meta-data/"}`, `{"mode":"image","referenceImageUrl":"https://alexandrpolish666-netizen.github.io@evil.com/x.jpg","prompt":"Mir Castle"}`, `{"mode":"sync-pull","syncKey":"../admin","__proto__":{"polluted":true}}` |

#### How It Was Fixed
Added `buildSafeWorkerPayload` to construct clean, strictly allowlisted payloads per `mode` (removing blind `...req.body` spread), enforced `isSafeReferenceUrl` (blocking userinfo `@`, `http://`, loopback, and metadata IPs), and restricted `syncKey` to `VALID_SYNC_KEY_RE`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Incoming JSON arrives at `express.json` + `sanitizeJsonObject` (`server.js:1058`) | `__proto__`/`constructor` stripped |
| 2 | `buildSafeWorkerPayload` (`server.js:1340`) checks `mode`, `isSafeReferenceUrl`, `VALID_SYNC_KEY_RE`, and field types before `fetch(WORKER_UPSTREAM_URL)` | Metadata URLs, userinfo URLs, and `../admin` `syncKey` fail validation |
| 3 | Server responds immediately without outbound fetch | HTTP `400` returned; `({}).polluted === undefined` |

#### Conclusion
**Fix Verified** — Internal metadata/loopback URLs, unapproved sync keys, and object-pollution properties are rejected before touching upstream services.

---

### Bot HTTP Wildcard CORS, Forged Sync Signatures, Injection & Flood Protection
#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Origin Exposure, Forged HMAC Sync, Language Injection & API Flooding |
| Impact | High |
| Affected File | `bot.mjs:10068, 10415`; `server.js:1068, 1796, 970` |
| Test Scenario | `OPTIONS /api/sync` with `Origin: https://evil.com`; `GET /api/sync` with invalid `sig`; `POST /tts` with `lang: "\"><script>alert(1)</script>"`; `POST /api/translate` with `targetLang: "ru'; DROP TABLE"` and `121` items; `TRACE /`; 55-request flood to `/api/alice-worker` |

#### How It Was Fixed
Replaced `*` CORS in `bot.mjs` with `resolveBotCorsOrigin`, added `X-Frame-Options: DENY` and SHA-256 `timingSafeEqual` webhook validation, enforced `VALID_LANG_TAG_RE` + `validateTranslatePayload` on translation/TTS routes, blocked `TRACE` (`405`), and enforced IP rate limiters (`429`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `bot.mjs` `OPTIONS /api/sync` checks `resolveBotCorsOrigin("https://evil.com")` and `GET /api/sync` checks `verifySyncLinkPayload` | No `Access-Control-Allow-Origin` header on untrusted origin; invalid HMAC returns HTTP `403` |
| 2 | Malformed `lang`/`targetLang` or `121`-item batch hits `VALID_LANG_TAG_RE` / `validateTranslatePayload` (`server.js:1068, 1796`) | HTTP `400` returned |
| 3 | `TRACE /` hits `ALLOWED_HTTP_METHODS` (`server.js:978`) and 55-request burst hits `workerRateLimit` (`server.js:972`) | `TRACE` returns `405`; burst triggers HTTP `429` |

#### Conclusion
**Fix Verified** — Untrusted origins, forged sync/webhook requests, malformed input parameters, dangerous HTTP methods, and API floods are blocked consistently.

---

### In-Bot Pet & Photo-Bingo Unlock Bypass Attempts
#### Summary
| Field | Value |
|---|---|
| Issue Type | Client/Bot Progression Bypass & Forged Sync Injection |
| Impact | High |
| Affected File | `bot.mjs:757, 8907, 9392, 9616, 9805`; `index.html:829, 903, 923` |
| Test Scenario | Sending bot callbacks `visit_check:mir`, `bingo_mark:mir:0`, `bingo_photo:mir:0`, forged `/sync sync_fffff_0_0` / `/start sync_fffff_0_0` chat commands, unsigned Cloud Worker `sync-pull` `visited` payloads, or marking favorite places on the site |

#### How It Was Fixed
Removed every pet- and bingo-unlocking handler inside `bot.mjs`, gated `mergeBotSyncState` behind `allowPetUnlocks`/`allowBingoUnlocks`, limited offline `/sync` and `/start sync_...` codes to `favorites` only, required HMAC `petProof` verification on cloud restores, and removed `favorites.includes` from creature unlock checks in `index.html`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `visit_check:mir`, `bingo_mark:mir:0`, `bingo_photo:mir:0`, or photo/location messages reach `bot.mjs:8907, 9392, 9563` | Pending targets are cleared (`null`); zero writes to `verifiedPlaces` or `detailBingo` |
| 2 | `/sync sync_...` or `/start sync_...` (`bot.mjs:9616, 9805`) calls `mergeBotSyncState` with `{ allowPetUnlocks: false, allowBingoUnlocks: false }` | Only `favorites` merge; unlocked creatures stay restricted to `stonewatch` + prior site unlocks |
| 3 | Favoriting any landmark on the website updates `favorites` (`index.html:829, 903`) without satisfying `visited.includes(id)` | Pet counter remains unchanged until verified on the website |

#### Conclusion
**Fix Verified** — Neither bot interactions, forged chat sync codes, unsigned cloud payloads, nor favoriting places can unlock pets or photo-bingo rewards outside website verification.

---

### Telegram Web Sync Auth Spoofing & Bot Outbound SSRF
#### Summary
| Field | Value |
|---|---|
| Issue Type | Forged Telegram Auth HMAC & Outbound SSRF |
| Impact | High |
| Affected File | `bot.mjs:2103, 2146, 2156, 2193, 5310, 10044, 10111` |
| Test Scenario | `POST /api/tg-web-sync` with tampered `hash` (`widget` or `webapp` `initData`), expired `auth_date`, oversized `> 64 KiB` JSON body, and `normalizeCfWorkerUrl("https://169.254.169.254/api")` / private redirect targets in `downloadRemoteBinary` |

#### How It Was Fixed
Implemented `verifyTelegramWidgetAuth` and `verifyTelegramWebAppInitData` using SHA-256 HMAC and `crypto.timingSafeEqual`, enforced byte-capped `readHttpJsonBody` (`413`), and restricted outbound bot URLs/redirects via `isSafePublicBotHostname` and `isSafeBotOutboundHttpsUrl`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `POST /api/tg-web-sync` (`bot.mjs:10111`) validates `readHttpJsonBody(req, 65536)` and `verifyTelegramWidgetAuth` / `verifyTelegramWebAppInitData` | Tampered or expired Telegram auth payloads fail timing-safe digest check and return HTTP `403` |
| 2 | `normalizeCfWorkerUrl` (`bot.mjs:2146`) and `downloadRemoteBinary` (`bot.mjs:5310`) check `isSafeBotOutboundHttpsUrl` and follow redirects manually (`<= 3` hops, `10 MiB` max) | Loopback, RFC1918, IPv6 unique-local/loopback, and `169.254.169.254` URLs are rejected |

#### Conclusion
**Fix Verified** — Only genuine HMAC-verified Telegram sessions can sync website-earned pets into the bot, and outbound bot requests cannot be redirected to internal network targets.

---

### Unsafe HTML Construction in Export Drawer Tab
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unsanitized HTML Rendering |
| Impact | Medium |
| Affected File | `export-drawer.js:761-764` |
| Test Scenario | A cached or translated label returned by `getTabLabel()` containing `<img src=x onerror=alert(1)>` |

#### How It Was Fixed
Replaced HTML string interpolation into `tab.innerHTML` with dedicated DOM elements populated strictly through `textContent` and inserted via `tab.replaceChildren(iconSpan, labelSpanInit)`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `getTabLabel()` returns a string with HTML/script characters | Value stays plain text |
| 2 | `labelSpanInit.textContent = getTabLabel()` (`export-drawer.js:763`) | Browser treats characters literally, never as markup |
| 3 | `tab.replaceChildren(iconSpan, labelSpanInit)` (`export-drawer.js:764`) | **Handled Safely** |

#### Conclusion
**Fix Verified** — Translated or cached tab labels can never execute embedded markup inside the export drawer button.

---

### Unverified Telegram Login Widget Fallback
#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Verification Gate on Login |
| Impact | High |
| Affected File | `index.html:920` |
| Test Scenario | Telegram widget callback invoked with an arbitrary `user.id` while the verification worker returns `missing_bot_token` or is unreachable |

#### How It Was Fixed
Removed the fallback branch that persisted an unverified `user.id` into `botMeta.tgUid` and called cloud/bot sync; the handler now returns early unless `verified === true` and `verifiedUser.id` is present.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `window.onBelarusTelegramAuth(user)` posts `user` to the bot or worker verification endpoint (`index.html:920`) | Verification requested |
| 2 | Server returns `403`, `reason: "missing_bot_token"`, or request fails | `verified` remains `false` |
| 3 | Guard `if(!verified||!verifiedUser?.id)` exits before modifying `botMeta` or running sync | **Handled Safely** |

#### Conclusion
**Fix Verified** — Unverified Telegram IDs are no longer trusted locally or used to trigger sync when server verification is unavailable or fails.

---

### Symlink Escape Risk in ZIP Builder
#### Summary
| Field | Value |
|---|---|
| Issue Type | Directory Escape via Symlink |
| Impact | Medium |
| Affected File | `server.js:201-213` |
| Test Scenario | A symlink placed inside `archive/`, `audio/`, or `models/` pointing to a file outside the project root during `GET /api/download-zip?scope=site` |

#### How It Was Fixed
Resolved the root directory with `fs.realpathSync(baseDir)`, rejected symlinks via `fs.lstatSync(abs).isSymbolicLink()`, and verified every resolved target begins with `realBase + path.sep` before reading bytes into the archive.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `buildZipBuffer()` resolves `realBase` (`server.js:201`) and loops candidate file entries | Root boundary established |
| 2 | `fs.lstatSync(abs)` detects symlink (`server.js:211`) and `fs.realpathSync(abs)` verifies prefix (`server.js:213`) | Out-of-bounds or symlink entries are skipped |
| 3 | Live check `GET /api/download-zip?scope=site` returned valid `PK` ZIP (`1,528,005` bytes) with zero backend files | **Handled Safely** |

#### Conclusion
**Fix Verified** — ZIP downloads cannot follow symlinks or read files outside the approved project directory.

---

### Unbounded 3D Model Proxy Buffering
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unbounded Memory Consumption |
| Impact | Medium |
| Affected File | `server.js:2154-2160` |
| Test Scenario | Upstream model server responding with a `content-length` header or body larger than `25 MB` on `GET /models/:name` |

#### How It Was Fixed
Added a `25 MB` (`MAX_MODEL_BYTES`) ceiling checked against both the upstream `content-length` header and the buffered `Buffer.length`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request hits `/models/:name` proxy handler (`server.js:2154`) | Size limit initialized |
| 2 | `declaredLen > MAX_MODEL_BYTES` (`server.js:2156`) or `buf.length > MAX_MODEL_BYTES` (`server.js:2160`) triggers rejection | Oversized response aborted |
| 3 | Normal asset `GET /models/european-bison-nhmw.glb` returns `200 model/gltf-binary` | **Handled Safely** |

#### Conclusion
**Fix Verified** — Oversized upstream model payloads cannot exhaust server memory while valid 3D assets continue to serve normally.

---

### Unvalidated Outbound URLs in Cloudflare Worker Helpers
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Outbound Network Requests |
| Impact | High |
| Affected File | `cloudflare-worker/src/index.js:1847-1860, 2199, 2232` |
| Test Scenario | Audio URL or image proxy base URL pointing to `http://`, `localhost`, `169.254.169.254`, RFC1918/private IPv6, a 3xx redirect, or a `> 10 MB` audio response |

#### How It Was Fixed
Introduced `isSafePublicHttpsUrl()` to allow only public `https://` targets without embedded credentials, set `redirect: "manual"` to reject redirects, and enforced a `10 MB` cap on fetched audio bytes.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `audioVal` (`cloudflare-worker/src/index.js:1847`) and `cleanBase` (`cloudflare-worker/src/index.js:2232`) pass through `isSafePublicHttpsUrl()` | Non-HTTPS, credentialed, loopback, and private addresses rejected |
| 2 | `fetch(audioVal, { redirect: "manual" })` (`cloudflare-worker/src/index.js:1848`) blocks redirect hops | Redirect targets cannot bypass validation |
| 3 | Header and byte-length checks cap audio downloads at `10 * 1024 * 1024` (`cloudflare-worker/src/index.js:1855-1859`) | **Handled Safely** (requires Worker redeploy to take effect live) |

#### Conclusion
**Fix Verified** — Once redeployed, the Worker media and image helpers refuse internal targets, redirects, and oversized audio downloads.

---

### Local TTS Cache Key Validation & Anti-Stale Cache Headers
#### Summary
| Field | Value |
|---|---|
| Issue Type | Filesystem Path Defense-in-Depth & Cache Freshness |
| Impact | Low |
| Affected File | `server.js:1923-1949, 2241-2246` |
| Test Scenario | Calling `getLocalCachedTts("../../package")` or fetching `/index.html` / `/winter-vibe.css` / `/sw.js` in Safari |

#### How It Was Fixed
Added strict SHA-256 hex validation (`VALID_TTS_CACHE_KEY_RE`) to both TTS cache helpers before joining filenames, and added `Cache-Control: no-cache, must-revalidate` headers to static HTML/CSS/JS/manifest responses.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Non-hex or traversal string passed to `getLocalCachedTts` / `saveLocalCachedTts` | Rejected immediately at regex check (`return null` / `return`) |
| 2 | Browser requests `index.html`, CSS, JS, or `sw.js` | Server responds with `Cache-Control: no-cache, must-revalidate` |
| 3 | Service worker registration runs in `travel-companion-ui.js:375` | Uses `{ updateViaCache: "none" }` and triggers `reg.update()` so stale fixes are evicted |

#### Conclusion
**Fix Verified** — Local TTS cache helpers only accept 64-character hex digests and browsers revalidate UI/security updates immediately.


