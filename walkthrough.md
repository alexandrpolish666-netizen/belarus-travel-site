# Security Summary

**Reviewed Files**: 22 (`server.js`, `bot.mjs`, `cloudflare-worker/index.js`, `cloudflare-worker/src/index.js`, `cloudflare-worker-index.js`, `travel-enhancements.js`, `export-drawer.js`, `index.html`, `alice-ai.js`, `guide.js`, `tts-hydrogen.js`, `voice-tts.js`, `firebase-config.js`, `package.json`, `pwa-install.js`, `telegram-miniapp.js`, `i18n.js`, `android/app/src/main/java/by/belarus/guide/MainActivity.kt`, `android/app/src/main/AndroidManifest.xml`, `android/app/src/main/res/xml/network_security_config.xml`, `android/app/src/main/res/xml/data_extraction_rules.xml`, `.github/workflows/build-android-apk.yml`)
**Issues Resolved**: 22

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Backend Source Disclosure via Download API | `server.js` | 93, 293, 2080 | Even though static HTTP blocked `/server.js` and `/bot.mjs`, `/api/download?file=server.js` and `/api/download-zip?scope=all` included backend scripts, `package.json`, `Dockerfile`, and Worker code. | High | Fixed | Removed backend/infra files from public download sets (`PUBLIC_UPDATED_FILES`, `PUBLIC_CORE_SITE_FILES`), returning `403` over HTTP unless `ALLOW_DEV_EXPORT=true` on a direct unproxied loopback socket, and excluded backend files from all ZIP scopes (`updated`, `site`, `all`). |
| Unsanitized Proxy Spread & Unbounded Modes | `server.js` | 1744 | `/api/alice-worker` forwarded `...req.body` directly to the upstream worker without per-mode field allowlists or key/format validation. | High | Fixed | Replaced blind object spread with `buildSafeWorkerPayload`, enforcing strict per-mode schemas, field lengths, base64 size/regex bounds, `VALID_SYNC_KEY_RE`, `VALID_SYNC_PLACE_IDS`, and clean reconstructed JSON bodies. |
| Bot HTTP Wildcard CORS & Telemetry Leak | `bot.mjs` | 10068, 10412 | `/api/sync` returned `Access-Control-Allow-Origin: *`, `/health` exposed internal memory/user count/provider diagnostics, and `/webhook` lacked rate limiting and timing-safe secret comparison. | High | Fixed | Replaced `*` CORS with `resolveBotCorsOrigin` allowlist + `Vary: Origin`, minimized `/health` payload (`ok`, `status`, `uptimeSec`), added `sanitizeBotJsonValue`, per-IP rate limiting, security headers, and SHA-256 `crypto.timingSafeEqual` webhook verification. |
| Arbitrary Cloud Sync Key Access | `cloudflare-worker/index.js`, `cloudflare-worker-index.js` | 301 | `normalizeSyncKey` allowed generic strings (`[A-Za-z0-9:_-]{4,64}`), letting clients probe or overwrite arbitrary R2/KV namespace keys. | Medium | Fixed | Restricted `normalizeSyncKey` and `server.js` `VALID_SYNC_KEY_RE` strictly to `tg_<4..20 digits>` or `room_<3..48 safe chars>`, rejecting malformed keys with HTTP `400`. |
| Static Source, Extension & Encoded Traversal | `server.js` | 883, 1083 | Static guard blocked dotfiles and selected exact filenames, while `.mjs`/`.toml`/`.bat`/`.lock`/`.md`, internal directories (`/android/`, `/scripts/`, `/src/`), null-bytes, double-encoded dots (`%252e`), and `TRACE`/`TRACK` methods lacked explicit rejection. | Medium | Fixed | Added `ALLOWED_HTTP_METHODS` (`405` on `TRACE`), `BLOCKED_STATIC_PREFIXES`, `BLOCKED_STATIC_EXT_RE`, URI length limit (`414`), null-byte/backslash/double-encoded traversal checks (`403`), and upstream `Content-Type` allowlisting on `/models/:name`. |
| Translation & Language Parameter Abuse | `server.js`, `cloudflare-worker/index.js`, `cloudflare-worker-index.js` | 1068, 1796; 2690, 2970 | `/api/translate` and `/tts` accepted non-array `texts`, massive combined character loads, and malformed `targetLang`/`lang` strings, while `loadDiskI18nCache` did not filter prototype keys. | Medium | Fixed | Enforced `validateTranslatePayload` (array required, `<= 120` items, `<= 24000` chars), strict BCP-47 `VALID_LANG_TAG_RE` (`400` on invalid tags), `reviews-list` place allowlist, and prototype-key filtering in `loadDiskI18nCache`. |
| Client Passport Token Injection Bounds | `travel-enhancements.js` | 413 | `decodePassportToken` copied untrusted arrays and unbounded numbers directly from URL share tokens. | Low | Fixed | Restricted `visited`/`verified` to valid `[a-z0-9-]{2,32}` IDs (`<= 24`), validated pet/accessory/mood keys via own-property checks, stripped control/`<`/`>` characters, and clamped numeric fields (`0..100000`). |
| Outdated Dependency Advisory | `package.json`, `bun.lock` | — | Dependency audit flagged a moderate advisory in `uuid@9.0.1` via `@google/genai@0.2.0`. | Medium | Fixed | Upgraded `@google/genai` to current `1.x` series; dependency audit (`bun audit`) reports `0` vulnerabilities across 105 packages. |
| Server-Side Request Forgery (SSRF) | `server.js`, `cloudflare-worker/src/index.js` | 919, 1511; 2903 | Outbound `ref-photo` and `referenceImageUrl` fetches could target arbitrary URLs or follow redirects to internal hosts. | High | Fixed | Enforced `isSafeReferenceUrl` (`https://`, no userinfo, exact public media hosts) with manual redirect validation (`<= 3` hops). |
| CORS Origin Bypass | `server.js`, `cloudflare-worker/src/index.js` | 989, 1775; 2612 | Permissive `Access-Control-Allow-Origin` could leak responses to untrusted sites or lookalike subdomains. | Medium | Fixed | Restricted ACAO headers to exact approved hosts (`resolveAllowedCorsOrigin` / `resolveAllowedOrigin`, including `https://appassets.androidplatform.net`) and set `Cross-Origin-Resource-Policy: same-origin` on `/api/*`. |
| Unthrottled API Flood & Rate Limit Bypass | `server.js` | 970, 982 | Missing global API limiter, unbounded rate-limit map growth, and missing `trust proxy` depth allowed unthrottled requests and memory growth under IP bursts. | Medium | Fixed | Configured `app.set("trust proxy", 1)`, layered per-IP limiters (`apiGlobalRateLimit`, `workerRateLimit`, `ttsRateLimit`, `translateRateLimit`, `downloadRateLimit`, `zipDownloadRateLimit`), and added bounded FIFO eviction (`>= 5000`). |
| Prototype Pollution & Error Leaks | `server.js`, `index.html`, `cloudflare-worker/src/index.js` | 908, 1058; 748 | JSON payloads and stored local JSON could inject `__proto__`/`constructor`/`prototype`, and upstream errors exposed raw details. | Medium | Fixed | Added `sanitizeJsonObject` middleware, `sanitizeLocalObj` client guards, clean `400`/`413` JSON parse handlers, and generic error messages. |
| Unvalidated Query/Worker URLs & Stored HTML Sinks | `alice-ai.js`, `index.html`, `guide.js`, `telegram-miniapp.js` | 186; 748, 882, 1113; 78 | Client accepted arbitrary `?api=` URLs, unvalidated deep-link `placeId` params, and unescaped card strings. | Medium | Fixed | Restricted worker/bot URLs to trusted HTTPS hosts, validated query/deep-link `placeId` strictly against `/^[a-z0-9-]{2,32}$/`, enforced `https:` external links, and escaped dynamic card HTML via `escPlaceHtml`. |
| Missing Transport & Browser Security Headers | `server.js` | 993 | Responses lacked `HSTS`, `X-Permitted-Cross-Domain-Policies`, `X-DNS-Prefetch-Control`, `Origin-Agent-Cluster`, `CORP`, and full CSP coverage while keeping `X-Powered-By`. | Low | Fixed | Disabled `x-powered-by`, added hardening headers (`nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP`, `CORP`, `X-Permitted-Cross-Domain-Policies: none`, `Origin-Agent-Cluster: ?1`, conditional `HSTS`), and preserved preview `frame-ancestors` + WebAssembly/Worker CSP without `X-Frame-Options`. |
| In-Bot Pet & Bingo-Reward Bypass | `bot.mjs`, `index.html` | 757, 8907, 9392, 9616, 9805; 829, 903, 923 | Users could unlock pets and photo-bingo rewards inside the Telegram bot via chat photo/location verification, `visit_check:`/`bingo_mark:` callbacks, offline `/sync sync_...` codes, unsigned cloud pulls, or website favorite-place leakage. | High | Fixed | Removed all in-bot pet/bingo unlock flows (`visit_check:`, `bingo_mark:`, `bingo_photo:`, photo/GPS handlers), gated `mergeBotSyncState` with `allowPetUnlocks`/`allowBingoUnlocks`, restricted `/sync` and `/start sync_...` to favorites only, verified cloud state via HMAC `petProof`, and removed `favorites.includes` from site pet-unlock logic. |
| Bot Outbound SSRF & Missing Telegram Web Sync Auth | `bot.mjs` | 2103, 2146, 2156, 5310, 10044, 10111 | Outbound worker/media fetches lacked private-IP DNS/redirect guards and byte limits, and `/api/tg-web-sync` was missing for signed Telegram Widget / Mini App sync. | High | Fixed | Added `isSafePublicBotHostname` and `isSafeBotOutboundHttpsUrl`, hardened `normalizeCfWorkerUrl` and `downloadRemoteBinary` (manual `<= 3` redirect validation, `10 MiB` cap), enforced `readHttpJsonBody` size limits (`413`), and implemented `POST /api/tg-web-sync` with timing-safe Telegram HMAC checks. |
| Android WebView Bridge, SSL & Content Isolation | `android/app/src/main/java/by/belarus/guide/MainActivity.kt` | 55, 157, 174, 240, 259, 417, 554 | Release builds risked exposing WebView remote debugging, `file://` origin reads, unverified `blob:` string evaluation, or untrusted pages reaching `@JavascriptInterface` / GPS / mic grants. | High | Fixed | Gated remote debugging behind `BuildConfig.DEBUG`, disabled `allowFileAccess`/`allowFileAccessFromFileURLs`/`allowUniversalAccessFromFileURLs`, enforced `MIXED_CONTENT_NEVER_ALLOW`, canceled SSL errors, constrained `JavascriptInterface` + Geolocation + `PermissionRequest` to `isTrustedAppUrl`, quoted `blob:` JS args with `JSONObject.quote`, and bounded downloads to `25 MiB` allowlisted MIMEs. |
| Android Backup Exposure & Cleartext Transport | `android/app/src/main/AndroidManifest.xml`, `network_security_config.xml`, `data_extraction_rules.xml` | 10, 40, 47 | Android manifest lacked explicit `allowBackup="false"`, device-transfer exclusion rules, HTTPS-only network security config, and SDK-capped `WRITE_EXTERNAL_STORAGE`. | Medium | Fixed | Added HTTPS-only `network_security_config.xml` (system CAs, cleartext off), `data_extraction_rules.xml` excluding root/files/db/sharedpref from backups, `allowBackup="false"`, and `maxSdkVersion="28"` on external storage. |
| ZIP Symlink Confinement & Android Build Secrets | `server.js` | 201, 2143 | `buildZipBuffer` checked resolved paths without `fs.realpathSync` symlink verification, and Android project packaging needed explicit exclusion of signing keystores and local properties. | Medium | Fixed | Added `fs.realpathSync` target verification inside `buildZipBuffer` and excluded `.gradle`, `build`, `local.properties`, `keystore.properties`, `google-services.json`, `.jks`/`.keystore`/`.apk`/`.aab` from `collectAndroidProjectFiles()`. |
| Cross-Origin POST & Content-Type Smuggling | `server.js` | 1120 | `POST /api/*` routes accepted cross-site POST forms (`text/plain`, `application/x-www-form-urlencoded`) without Origin or JSON Content-Type validation. | Medium | Fixed | Enforced approved `Origin` / `Referer` verification (`403`) and strict `Content-Type: application/json` (`415`) across `/api/*` and `/tts` POST endpoints. |
| Unbounded Upstream Audio/Model Payloads | `server.js` | 1796, 2020, 2195 | Upstream `/models/:name` and `/tts` / worker audio buffers lacked manual redirect blocking and hard byte caps. | Medium | Fixed | Enforced `redirect: "manual"` (rejecting `3xx` with `502`) and content-type allowlist on `/models/:name`, plus hard `25 MiB` model and `15 MiB` audio memory bounds. |
| Android Export Zip & Release R8 Preservation | `android/app/proguard-rules.pro`, `.github/workflows/build-android-apk.yml` | 1 | Release R8 shrinking could strip `@JavascriptInterface` bridge methods required for offline postcard downloads/sharing, and automated APK assembly lacked a reproducible CI workflow. | Low | Fixed | Added `-keepattributes JavascriptInterface` and `AndroidBridge` keep rules in `proguard-rules.pro`, plus an automated JDK 17 + Gradle 8.9 GitHub Actions build workflow (`assembleDebug` & `assembleRelease`). |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Private API Keys & Secrets | `server.js`, `.env.example`, client JS/HTML | All private AI/TTS/Bot keys (`GEMINI_API_KEY`, `TELEGRAM_BOT_TOKEN`, `OPENAI_API_KEY`, etc.) reside exclusively in server/Worker environment variables; scan of 27 client JS/HTML/CSS/SVG files found zero leaked server secrets (`firebase-config.js` is not loaded at runtime and contains only a standard public Firebase Web App config). |
| Ukrainian Guard & Belarusian Preservation | `server.js`, `tts-hydrogen.js`, `cloudflare-worker/src/index.js` | Incoming `lang=uk` normalizes to `ru`, while Belarusian (`be`) retains its Minsk orthoepy rules, `U+0301` stress preparation, and `be-BY - soft` fallback (verified live). |
| Fast Unified Voice & Preview Compatibility | `server.js`, `index.html`, `voice-tts.js` | Unified `Kore` / fast TTS returns valid audio within `< 200 ms` locally (`be`, `ru`, `en`), while CSP allows Leaflet, Yandex Maps, 3D `blob:` WebWorkers/WASM, and AI Studio preview iframe embedding. |
| Website-Only Pet & Bingo Progression | `bot.mjs`, `index.html` | Pets and photo-bingo rewards unlock strictly on the website and transfer into the bot exclusively via HMAC-signed channels (`POST /api/tg-web-sync`, `POST /api/sync`, Mini App `web_app_data`, or `petProof`-verified cloud restores); bot callbacks and chat commands can no longer unlock pets or bingo items. |
| Hardened Offline Android APK Shell | `android/` (`MainActivity.kt`, `AndroidManifest.xml`, `network_security_config.xml`) | Bundles 130 site assets locally under `https://appassets.androidplatform.net/assets/www/`, blocks cleartext traffic and file-scheme access, validates origins before granting GPS/audio/camera/bridge access, and saves/shares postcards securely via `MediaStore` and `FileProvider`. |
| Static Directory & Request Hygiene | `server.js` | Rejects direct HTTP access to `/android/`, `/scripts/`, `/src/`, `.git/`, keystores, and Gradle files (`403`), enforces URI length caps (`414`), blocks cross-origin/non-JSON POST forgery (`403`/`415`), and verifies ZIP targets via `fs.realpathSync`. |

---

## PoC Verification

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

### Static Project Directory Isolation, Cross-Origin POST Blocking & ZIP Symlink Confinement
#### Summary
| Field | Value |
|---|---|
| Issue Type | Internal Source Exposure, CSRF POST Content-Type Bypass & Symlink Path Escape |
| Impact | High |
| Affected File | `server.js:201, 883, 1083, 1120, 2143` |
| Test Scenario | `GET /android/app/src/main/AndroidManifest.xml`, `GET /scripts/sync-android-assets.mjs`, `GET /.git/config`, 2500-char URI, `POST /api/translate` with `Origin: https://evil.example` or `Content-Type: text/plain`, `GET /api/download-android-zip` with simulated keystore/local properties files |

#### How It Was Fixed
Added explicit directory prefix blocks (`BLOCKED_STATIC_PREFIXES`), expanded blocked file extensions (`BLOCKED_STATIC_EXT_RE`), enforced `414` URI limits and `Origin`/`Content-Type: application/json` validation (`403`/`415`) on POST endpoints, resolved ZIP paths with `fs.realpathSync`, and filtered secrets/signing artifacts out of Android export bundles.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `GET /android/...` or `GET /scripts/...` hits middleware at `server.js:1106` | `BLOCKED_STATIC_PREFIXES` matches and immediately responds HTTP `403` |
| 2 | `POST /api/translate` with untrusted `Origin` or `text/plain` arrives at `server.js:1120` | Origin check returns `403`; non-JSON Content-Type returns `415` before parsing |
| 3 | `buildZipBuffer` (`server.js:201`) checks `fs.realpathSync` containment and `collectAndroidProjectFiles` (`server.js:2143`) skips `.jks`, `.keystore`, and `local.properties` | Zero keystores or outside-root symlinks can enter downloadable archives |

#### Conclusion
**Fix Verified** — Android source manifests, build scripts, signing secrets, and forged cross-origin form POSTs are blocked consistently.

---

### Android WebView JavascriptInterface, Origin & File Provider Hardening
#### Summary
| Field | Value |
|---|---|
| Issue Type | WebView Origin Spoofing, Mixed Content & File URI Exposure |
| Impact | High |
| Affected File | `android/app/src/main/java/by/belarus/guide/MainActivity.kt:55, 174, 240, 259, 417, 554`; `AndroidManifest.xml:40-50` |
| Test Scenario | Untrusted navigation attempting `http://`, `file://`, SSL MITM downgrade, or invoking `AndroidDownloadBridge.saveBase64File` / Geolocation / Microphone permissions from a non-app origin |

#### How It Was Fixed
Locked `WebSettings` against `file://` access and mixed content, canceled all SSL errors, enforced `isTrustedAppUrl` on `@JavascriptInterface` bridge calls and runtime permission requests, quoted `blob:` JS evaluation inputs with `JSONObject.quote`, disabled app backups (`allowBackup="false"`, `data_extraction_rules.xml`), and enforced HTTPS-only `network_security_config.xml`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | External navigation hits `shouldOverrideUrlLoading` (`MainActivity.kt:219`) | Non-trusted hosts open outside the WebView via `ACTION_VIEW`; `webView.url` stays confined to trusted HTTPS origins |
| 2 | Any bridge call (`MainActivity.kt:554`) or Geolocation/Media prompt (`MainActivity.kt:259, 281`) runs | `isTrustedAppUrl` checks `https://` + exact trusted host before decoding `<= 25 MiB` allowlisted files |
| 3 | SSL error callback (`MainActivity.kt:240`) or Android cloud backup occurs | `handler?.cancel()` blocks downgrade; `data_extraction_rules.xml` excludes local WebView databases/preferences |

#### Conclusion
**Fix Verified** — The Android APK container restricts JavaScript bridge, file saving, SSL connections, and device backups strictly to verified app boundaries.


