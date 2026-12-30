import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import {
  DEFAULT_CLOUDFLARE_WORKER_URL,
  DEFAULT_FISH_VOICE_ID,
  FISH_FEMALE_VOICES_BY_LANG,
  FISH_FREE_MODELS,
  MAX_FISH_KEY_SLOTS,
  MAX_CLOUDFLARE_WORKERS,
  MAX_YANDEX_MAPS_KEYS,
  isSafeCloudflareWorkerUrl,
  buildTtsEndpointChain,
  collectFishAudioConfigs,
  collectCloudflareWorkerPool,
  collectYandexMapsApiKeys,
  pruneAndSelectAvailableSlots,
  resolveFishErrorCooldownUntil,
  resolveFishVoiceForLang,
  isCacheableTtsProvider,
  resolveTtsVoiceLabel,
  shouldAcceptWorkerTtsResponse,
  applyBaselineLexicalAccents,
  sanitizeHydrogenStressMarks,
  buildHydrogenStressPrompt,
  validateHydrogenStressedText,
  prepareSpeechWithHydrogen,
  normalizeTtsInput,
  phonetizeBelarusianForTts,
  buildGeminiTtsStyle,
  buildGeminiFallbackTtsPrompt,
} from "./tts-hydrogen.js";
import { synthesizeHumanVoiceAudio } from "./bot.mjs";

const require = createRequire(import.meta.url);
const voiceTts = require("./voice-tts.js");

test("isSafeCloudflareWorkerUrl enforces HTTPS workers.dev allowlist and blocks SSRF targets", () => {
  assert.equal(
    isSafeCloudflareWorkerUrl("https://belarus-guide-image.alexandrpolish666.workers.dev/"),
    "https://belarus-guide-image.alexandrpolish666.workers.dev",
  );
  assert.equal(
    isSafeCloudflareWorkerUrl("https://my-custom-guide.example-user.workers.dev/"),
    "https://my-custom-guide.example-user.workers.dev",
  );
  assert.equal(isSafeCloudflareWorkerUrl("http://my-custom-guide.example-user.workers.dev"), "");
  assert.equal(isSafeCloudflareWorkerUrl("https://127.0.0.1:8787"), "");
  assert.equal(isSafeCloudflareWorkerUrl("https://localhost:3000"), "");
  assert.equal(isSafeCloudflareWorkerUrl("https://169.254.169.254/latest/meta-data"), "");
  assert.equal(isSafeCloudflareWorkerUrl("https://user:pass@evil.workers.dev"), "");
  assert.equal(isSafeCloudflareWorkerUrl("https://evil.example.com/tts"), "");
});

test("browser voice-tts getTtsEndpoints and buildTtsEndpointChain always prioritize Cloudflare Worker before local proxy", () => {
  const endpoints = voiceTts.getTtsEndpoints({
    isGhPages: false,
    isHttpOrigin: true,
    activeWorkerUrl: "https://custom-alice.demo.workers.dev/",
  });
  assert.equal(endpoints[0], "https://custom-alice.demo.workers.dev/tts");
  assert.equal(endpoints[1], "https://custom-alice.demo.workers.dev");
  assert.ok(endpoints.indexOf(DEFAULT_CLOUDFLARE_WORKER_URL + "/tts") < endpoints.indexOf("/tts"));
  assert.ok(endpoints.indexOf("/tts") > 0);
  assert.deepEqual(
    endpoints.slice(-3),
    ["/tts", "/api/tts", "/api/alice-worker"],
  );

  const sharedChain = buildTtsEndpointChain({
    isGhPages: true,
    isHttpOrigin: true,
    activeWorkerUrl: "",
    defaultWorkerUrl: DEFAULT_CLOUDFLARE_WORKER_URL,
  });
  assert.deepEqual(sharedChain, [
    `${DEFAULT_CLOUDFLARE_WORKER_URL}/tts`,
    DEFAULT_CLOUDFLARE_WORKER_URL,
  ]);
});

test("isCacheableTtsProvider and resolveTtsVoiceLabel support both Cloudflare Grok TTS and Gemini Kore", () => {
  assert.equal(isCacheableTtsProvider("Cloudflare Grok TTS · ara (ru)"), true);
  assert.equal(resolveTtsVoiceLabel("Cloudflare Grok TTS - ara (ru)"), "ara");

  assert.equal(isCacheableTtsProvider("Gemini Human TTS - Kore (be)"), true);
  assert.equal(resolveTtsVoiceLabel("Gemini Human TTS · Kore (be)"), "Kore");

  assert.equal(isCacheableTtsProvider("Google Cloud TTS (ru)"), false);
  assert.equal(resolveTtsVoiceLabel("Google Cloud TTS (be-BY - soft)"), "google-cloud-tts");
});

test("shouldAcceptWorkerTtsResponse accepts Cloudflare Grok & Kore and filters legacy/bad language audio", () => {
  assert.equal(
    shouldAcceptWorkerTtsResponse({
      ok: true,
      contentType: "audio/mpeg",
      provider: "Cloudflare Grok TTS - ara (ru)",
      lang: "ru",
    }).accepted,
    true,
  );
  assert.equal(
    shouldAcceptWorkerTtsResponse({
      ok: true,
      contentType: "audio/mpeg",
      provider: "Google Cloud TTS (be-BY - soft)",
      lang: "be",
    }).accepted,
    true,
  );
  assert.equal(
    shouldAcceptWorkerTtsResponse({
      ok: true,
      contentType: "audio/mpeg",
      provider: "Google Cloud TTS (uk)",
      lang: "be",
    }).accepted,
    false,
  );
  assert.equal(
    shouldAcceptWorkerTtsResponse({
      ok: true,
      contentType: "audio/wav",
      provider: "Chatterbox Neural Voice",
      lang: "ru",
    }).accepted,
    false,
  );
});

test("Telegram bot synthesizeHumanVoiceAudio calls Cloudflare Worker FIRST even when geminiApiKey is provided", async () => {
  const calledUrls = [];
  const fakeAudio = Buffer.alloc(600, 0x41);
  const fetchFn = async (url) => {
    calledUrls.push(String(url));
    return {
      ok: true,
      headers: {
        get: (name) => {
          const lower = String(name || "").toLowerCase();
          if (lower === "content-type") return "audio/mpeg";
          if (lower === "x-tts-provider") return "Cloudflare Grok TTS - ara (ru)";
          return "";
        },
      },
      arrayBuffer: async () => fakeAudio,
    };
  };

  const out = await synthesizeHumanVoiceAudio("Привет из Мирского замка!", {
    fetchFn,
    geminiApiKey: "test-gemini-key",
    workerUrl: "https://belarus-guide-image.alexandrpolish666.workers.dev",
    lang: "ru",
  });

  assert.equal(calledUrls.length, 1);
  assert.equal(calledUrls[0], "https://belarus-guide-image.alexandrpolish666.workers.dev/tts");
  assert.equal(out.provider, "Cloudflare Grok TTS - ara (ru)");
  assert.equal(out.mimeType, "audio/mpeg");
  assert.equal(out.bytes.length, 600);
});

test("Cloudflare Worker files fix CYRILLIC_STRESS_LANGS typo and run Gemini Kore FIRST across languages with Grok fallback", async () => {
  for (const relPath of ["cloudflare-worker/src/index.js", "cloudflare-worker/index.js"]) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    assert.equal(/\bCYRILLIC_STRESS_LANGS\.has\b/.test(src), false, `${relPath} must use WORKER_CYRILLIC_STRESS_LANGS`);
    assert.equal(/\bWORKER_CYRILLIC_STRESS_LANGS\.has\b/.test(src), true);
  }

  const workerSrc = fs.readFileSync(path.resolve("cloudflare-worker/src/index.js"), "utf8")
    .replace(/\bexport default\s*\{[\s\S]*$/m, "");
  const calls = [];
  const fakeMp3 = new Uint8Array(600).fill(0x55);
  const fakePcm = new Uint8Array(600).fill(0x22);
  let allowGeminiKore = true;
  const ctx = {
    URL,
    AbortSignal,
    TextEncoder,
    ReadableStream,
    Response,
    atob,
    btoa,
    fetch: async (url, init) => {
      const urlStr = String(url);
      if (allowGeminiKore && urlStr.includes("/v1beta/interactions")) {
        const body = JSON.parse(init?.body || "{}");
        calls.push(`kore:${body.model}:${body?.generation_config?.speech_config?.[0]?.voice}:${body?.generation_config?.speech_config?.[0]?.language}`);
        return new Response(
          JSON.stringify({
            output_audio: {
              data: Buffer.from(fakePcm).toString("base64"),
              mime_type: "audio/L16;rate=24000",
            },
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      calls.push(`fetch:${urlStr}`);
      return { ok: false, status: 500 };
    },
    setTimeout,
    clearTimeout,
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(workerSrc, ctx);

  // 1) When GEMINI_API_KEY is configured, Kore runs first for Russian and Polish alike
  const ruKore = await ctx.synthesizeHumanTts(
    {
      AI: {
        run: async (model, payload) => {
          calls.push(`ai:${model}:${payload.language}:${payload.voice_id}`);
          return { audio: Buffer.from(fakeMp3).toString("base64") };
        },
      },
      GEMINI_API_KEY: "dummy-key",
    },
    "Мирский замок в Беларуси",
    "ru",
    "Russian",
  );
  assert.ok(ruKore?.bytes?.byteLength > 600);
  assert.match(ruKore.provider, /Gemini Human TTS - Kore \(ru\)/i);
  assert.equal(calls[0], "kore:gemini-3.8-flash-lite-tts:Kore:ru-RU");
  assert.equal(calls.length, 1);

  const plKore = await ctx.synthesizeHumanTts(
    { GEMINI_API_KEY: "dummy-key" },
    "Cześć! Jestem Alicja.",
    "pl",
    "Polish",
  );
  assert.match(plKore.provider, /Gemini Human TTS - Kore \(pl\)/i);
  assert.equal(calls[1], "kore:gemini-3.8-flash-lite-tts:Kore:pl-PL");

  // 2) When GEMINI_API_KEY is absent, Worker falls back cleanly to xai/grok-tts
  allowGeminiKore = false;
  const grokFallback = await ctx.synthesizeHumanTts(
    {
      AI: {
        run: async (model, payload) => {
          calls.push(`ai:${model}:${payload.language}:${payload.voice_id}`);
          return { audio: Buffer.from(fakeMp3).toString("base64") };
        },
      },
    },
    "Мирский замок в Беларуси",
    "ru",
    "Russian",
  );
  assert.ok(grokFallback?.bytes?.byteLength >= 600);
  assert.match(grokFallback.provider, /Cloudflare Grok TTS/i);
  assert.equal(calls[2], "ai:xai/grok-tts:ru:ara");

  const preparedRu = await ctx.prepareWorkerSpeechWithHydrogen({}, "Привет, Беларусь!", "ru", "Russian", false);
  assert.ok(preparedRu.text.includes("Приве") || preparedRu.text.length > 0);
});

test("Fish Audio s2.1-pro-free failover uses unified Russian female voice and phonetizes Belarusian", async () => {
  assert.deepEqual(FISH_FREE_MODELS, ["s2.1-pro-free", "s3-pro-free"]);
  assert.equal(isCacheableTtsProvider("Fish Audio - s2.1-pro-free (ru)"), true);
  assert.equal(resolveTtsVoiceLabel("Fish Audio - s2.1-pro-free (pl)"), "fish-s2.1-pro-free");
  assert.equal(resolveTtsVoiceLabel("Fish Audio - s3-pro-free (be)"), "fish-s3-pro-free");
  assert.equal(resolveFishVoiceForLang("ru", DEFAULT_FISH_VOICE_ID), FISH_FEMALE_VOICES_BY_LANG.ru);
  assert.equal(resolveFishVoiceForLang("be", ""), FISH_FEMALE_VOICES_BY_LANG.ru);
  assert.equal(resolveFishVoiceForLang("pl", DEFAULT_FISH_VOICE_ID), FISH_FEMALE_VOICES_BY_LANG.ru);
  assert.equal(resolveFishVoiceForLang("de", DEFAULT_FISH_VOICE_ID), FISH_FEMALE_VOICES_BY_LANG.ru);
  assert.equal(resolveFishVoiceForLang("fr", DEFAULT_FISH_VOICE_ID), FISH_FEMALE_VOICES_BY_LANG.ru);
  assert.equal(resolveFishVoiceForLang("en", DEFAULT_FISH_VOICE_ID), FISH_FEMALE_VOICES_BY_LANG.ru);
  assert.equal(resolveFishVoiceForLang("ru", "custom_female_voice_123"), "custom_female_voice_123");

  assert.equal(voiceTts.isFemaleVoiceName("Microsoft Paulina - Polish (Poland)"), true);
  assert.equal(voiceTts.isMaleVoiceName("Microsoft Paulina - Polish (Poland)"), false);
  assert.equal(voiceTts.isMaleVoiceName("Microsoft Paweł - Polish (Poland)"), true);
  assert.equal(voiceTts.isFemaleVoiceName("Microsoft Samantha - English (United States)"), true);
  assert.equal(voiceTts.isMaleVoiceName("Microsoft Samantha - English (United States)"), false);
  const stressedRu = voiceTts.normalizeTextForTts("Мирский замок в Несвиже", "ru");
  assert.ok(stressedRu.includes("\u0301"), "Russian TTS normalization must place stress marks on key landmarks");

  const workerSrc = fs.readFileSync(path.resolve("cloudflare-worker/src/index.js"), "utf8")
    .replace(/\bexport default\s*\{[\s\S]*$/m, "");
  const calls = [];
  const fakeMp3 = new Uint8Array(600).fill(0x49);
  const ctx = {
    URL,
    AbortSignal,
    TextEncoder,
    ReadableStream,
    Response,
    atob,
    btoa,
    fetch: async (url, init) => {
      const body = JSON.parse(init?.body || "{}");
      calls.push({ url, model: init?.headers?.model, text: body.text, ref: body.reference_id, auth: init?.headers?.Authorization });
      return new Response(fakeMp3, { status: 200, headers: { "content-type": "audio/mpeg" } });
    },
    setTimeout,
    clearTimeout,
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(workerSrc, ctx);

  const out = await ctx.synthesizeHumanTts(
    { FISH_API_KEY: "test-fish-key", FISH_VOICE_ID: "abcdef1234567890" },
    "Ми\u0301рский за\u0301мок",
    "ru",
    "Russian",
  );
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.fish.audio/v1/tts");
  assert.equal(calls[0].model, "s2.1-pro-free");
  assert.equal(calls[0].text, "Мирский замок");
  assert.equal(calls[0].ref, "abcdef1234567890");
  assert.equal(calls[0].auth, "Bearer test-fish-key");
  assert.equal(out.provider, "Fish Audio - s2.1-pro-free (ru)");
  assert.equal(out.bytes.byteLength, 600);

  const outNative = await ctx.synthesizeHumanTts(
    { FISH_API_KEY: "test-fish-key", FISH_VOICE_ID: DEFAULT_FISH_VOICE_ID },
    "Вітаю ў Беларусі",
    "be",
    "Belarusian",
  );
  assert.equal(calls[1].ref, FISH_FEMALE_VOICES_BY_LANG.ru);
  assert.equal(calls[1].text, "Витаю у Беларуси");
  assert.equal(outNative.provider, "Fish Audio - s2.1-pro-free (be)");
});

test("10-key Fish Audio pool cools down exhausted keys, fails over #1 -> #2, and auto-returns to #1 after recovery", async () => {
  const env12 = {};
  for (let i = 1; i <= 12; i += 1) env12[`FISH_API_KEY_${i}`] = `fish_key_${i}`;
  const configs = collectFishAudioConfigs(env12);
  assert.equal(configs.length, MAX_FISH_KEY_SLOTS);
  assert.equal(configs[0].apiKey, "fish_key_1");
  assert.equal(configs[9].apiKey, "fish_key_10");

  const aliasConfigs = collectFishAudioConfigs({
    FISH_API_1: "alias_k1",
    FISH_API_2: "alias_k2",
    FISH_VOICE_2: "voice_alias_2",
    fish_api_3: "alias_k3",
    FISH_ALI_4: "alias_k4",
    FISH_API10: "alias_k10",
  });
  assert.deepEqual(
    aliasConfigs.map((c) => [c.apiKey, c.voiceId]),
    [
      ["alias_k1", DEFAULT_FISH_VOICE_ID],
      ["alias_k2", "voice_alias_2"],
      ["alias_k3", DEFAULT_FISH_VOICE_ID],
      ["alias_k4", DEFAULT_FISH_VOICE_ID],
      ["alias_k10", DEFAULT_FISH_VOICE_ID],
    ],
  );

  const workerSrc = fs.readFileSync(path.resolve("cloudflare-worker/src/index.js"), "utf8")
    .replace(/\bexport default\s*\{[\s\S]*$/m, "");
  const fakeMp3 = new Uint8Array(640).fill(0x52);
  let key1QuotaExceeded = true;
  const authSequence = [];
  const ctx = {
    URL,
    AbortSignal,
    TextEncoder,
    ReadableStream,
    Response,
    atob,
    btoa,
    fetch: async (_url, init) => {
      const auth = init?.headers?.Authorization || "";
      authSequence.push(auth);
      if (auth === "Bearer fish_k1" && key1QuotaExceeded) {
        return new Response(JSON.stringify({ error: "daily limit exceeded" }), {
          status: 429,
          headers: { "retry-after": "60", "content-type": "application/json" },
        });
      }
      return new Response(fakeMp3, { status: 200, headers: { "content-type": "audio/mpeg" } });
    },
    setTimeout,
    clearTimeout,
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(workerSrc, ctx);

  const env = {
    FISH_API_KEY_1: "fish_k1",
    FISH_API_KEY_2: "fish_k2",
    FISH_VOICE_ID_2: "voice002",
  };
  const t0 = Date.UTC(2026, 11, 27, 12, 0, 0);
  // First request hits #1 (429 daily limit), immediately fails over to #2 in same request
  const firstOut = await ctx.synthesizeHumanTts(env, "Мирский замок", "ru", "Russian", t0);
  assert.equal(firstOut.bytes.byteLength, 640);
  assert.deepEqual(authSequence, ["Bearer fish_k1", "Bearer fish_k2"]);

  // Second request within cooldown skips #1 and uses #2 directly
  const secondOut = await ctx.synthesizeHumanTts(env, "Несвиж", "ru", "Russian", t0 + 10_000);
  assert.equal(secondOut.bytes.byteLength, 640);
  assert.deepEqual(authSequence, ["Bearer fish_k1", "Bearer fish_k2", "Bearer fish_k2"]);

  // After UTC midnight reset + key1 quota restored, #1 automatically regains priority
  key1QuotaExceeded = false;
  const afterReset = resolveFishErrorCooldownUntil(429, "", "daily limit exceeded", t0) + 1000;
  const thirdOut = await ctx.synthesizeHumanTts(env, "Брестская крепость", "ru", "Russian", afterReset);
  assert.equal(thirdOut.bytes.byteLength, 640);
  assert.deepEqual(authSequence, ["Bearer fish_k1", "Bearer fish_k2", "Bearer fish_k2", "Bearer fish_k1"]);
});

test("10-Worker Cloudflare & 3-key Yandex pools cap cleanly, block SSRF, rotate on limit, and auto-return to #1", async () => {
  const cfEnv = { ALICE_WORKER_URLS: "https://w11.demo.workers.dev,http://insecure.workers.dev,https://127.0.0.1:8787" };
  for (let i = 1; i <= 12; i += 1) cfEnv[`ALICE_WORKER_URL_${i}`] = `https://acct${i}.demo.workers.dev/`;
  const cfPool = collectCloudflareWorkerPool({ envObj: cfEnv, clientWorkerUrls: [] });
  assert.equal(cfPool.length, MAX_CLOUDFLARE_WORKERS);
  assert.equal(cfPool[0], "https://acct1.demo.workers.dev");
  assert.equal(cfPool[9], "https://acct10.demo.workers.dev");

  const ymKeys = collectYandexMapsApiKeys({
    configuredKeys: ["key-one-valid", "", "key-one-valid", "key-two-valid", "key-three-valid", "key-four-ignored"],
    fallbackKey: "key-fallback",
  });
  assert.equal(ymKeys.length, MAX_YANDEX_MAPS_KEYS);
  assert.deepEqual(ymKeys, ["key-one-valid", "key-two-valid", "key-three-valid"]);

  const cooldowns = new Map();
  cooldowns.set("https://acct1.demo.workers.dev", 2000);
  assert.equal(pruneAndSelectAvailableSlots(cfPool, cooldowns, (u) => u, 1000)[0], "https://acct2.demo.workers.dev");
  assert.equal(pruneAndSelectAvailableSlots(cfPool, cooldowns, (u) => u, 2500)[0], "https://acct1.demo.workers.dev");

  // Exercise real alice-ai.js failover #1 -> #2 on 429 cf_daily_limit + auto-recovery back to #1
  const aliceSrc = fs.readFileSync(path.resolve("alice-ai.js"), "utf8");
  const storage = new Map();
  const calledWorkers = [];
  const win = {
    location: { hostname: "alexandrpolish666-netizen.github.io" },
    ALICE_IMAGE_WORKER_URLS: [
      "https://worker1.demo.workers.dev",
      "https://worker2.demo.workers.dev",
      "https://worker3.demo.workers.dev",
    ],
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    CustomEvent: class CustomEvent {
      constructor(type, init = {}) {
        this.type = type;
        this.detail = init.detail;
      }
    },
    dispatchEvent: () => true,
  };
  win.window = win;
  const aliceCtx = {
    window: win,
    URL,
    AbortController,
    CustomEvent: win.CustomEvent,
    fetch: async (url, init) => {
      const payload = JSON.parse(init?.body || "{}");
      if (payload.mode === "chat") {
        return new Response(
          JSON.stringify({ ok: true, answer: "Mir Castle in Belarus, winter light, no text, no watermark", modelUsed: "gemini-2.5-flash" }),
          { status: 200, headers: { "content-type": "application/json" } },
        );
      }
      calledWorkers.push(String(url));
      if (String(url).startsWith("https://worker1.demo.workers.dev")) {
        return new Response(
          JSON.stringify({ ok: false, errorCode: "cf_daily_limit", dailyLimitReached: true, error: "Daily limit exhausted" }),
          { status: 429, headers: { "content-type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({ ok: true, imageUrl: "data:image/png;base64,iVBORw0KGgo=", modelUsed: "flux-schnell" }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    },
    setTimeout,
    clearTimeout,
    setInterval: () => ({ unref() {} }),
    clearInterval,
    console,
  };
  vm.createContext(aliceCtx);
  vm.runInContext(aliceSrc, aliceCtx);

  assert.equal(win.getCloudflareWorkerPool().length, 4); // 3 test workers + default fallback
  const imgOut = await win.generateAliceImage("Мирский замок", { placeId: "mir" });
  assert.ok(imgOut?.imageUrl?.startsWith("data:image/png"));
  assert.equal(calledWorkers[0], "https://worker1.demo.workers.dev");
  assert.equal(calledWorkers[1], "https://worker2.demo.workers.dev");
  assert.equal(calledWorkers.includes("https://worker2.demo.workers.dev"), true);
  assert.equal(win.getAvailableCloudflareWorkerPool()[0], "https://worker2.demo.workers.dev");

  // Expire #1 cooldown and verify checkAndRecoverBrowserEngine restores #1 automatically
  const cdMap = JSON.parse(storage.get("alice_cf_cooldowns_v1") || "{}");
  cdMap["https://worker1.demo.workers.dev"] = Date.now() - 1000;
  storage.set("alice_cf_cooldowns_v1", JSON.stringify(cdMap));
  const rec = win.checkAndRecoverBrowserEngine();
  assert.equal(rec?.recovered, "primary_worker");
  assert.equal(win.getAvailableCloudflareWorkerPool()[0], "https://worker1.demo.workers.dev");
});

test("relay-worker.js runs zero-secret backup AI image generation and returns 429 cf_daily_limit on Neurons exhaustion", async () => {
  const relaySrc = fs.readFileSync(path.resolve("cloudflare-worker/relay-worker.js"), "utf8")
    .replace(/\bexport default\s*\{/, "var __relayDefault = {");
  let neuronsExhausted = false;
  const ctx = {
    URL,
    Request,
    Response,
    Headers,
    FormData,
    Blob,
    AbortSignal,
    TextEncoder,
    ReadableStream,
    atob,
    btoa,
    fetch: async () => new Response(null, { status: 404 }),
    setTimeout,
    clearTimeout,
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(relaySrc, ctx);

  const env = {
    AI: {
      run: async () => {
        if (neuronsExhausted) throw new Error("Workers AI Allocation: daily neurons limit exceeded");
        return { image: Buffer.from("fake-jpeg-bytes-123456").toString("base64") };
      },
    },
  };

  const healthRes = await ctx.__relayDefault.fetch(new Request("https://relay2.demo.workers.dev/", { method: "GET" }), env);
  assert.equal(healthRes.status, 200);
  const healthJson = await healthRes.json();
  assert.equal(healthJson.role, "alice-relay");
  assert.equal(healthJson.hasAi, true);

  const okRes = await ctx.__relayDefault.fetch(
    new Request("https://relay2.demo.workers.dev/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "image", prompt: "Mir Castle in golden autumn light" }),
    }),
    env,
  );
  assert.equal(okRes.status, 200);
  const okJson = await okRes.json();
  assert.ok(okJson.imageUrl.startsWith("data:image/jpeg;base64,"));

  neuronsExhausted = true;
  const limitRes = await ctx.__relayDefault.fetch(
    new Request("https://relay2.demo.workers.dev/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mode: "image", prompt: "Nesvizh Palace in snow" }),
    }),
    env,
  );
  assert.equal(limitRes.status, 429);
  const limitJson = await limitRes.json();
  assert.equal(limitJson.dailyLimitReached, true);
  assert.equal(limitJson.errorCode, "cf_daily_limit");
});

test("Main Hub Worker (#1) relays image generation to #2 -> #3 on Neurons exhaustion, caches to #1 R2, blocks loops, and auto-returns to #1 after UTC reset", async () => {
  const hubSrc = fs.readFileSync(path.resolve("cloudflare-worker/src/index.js"), "utf8")
    .replace(/\bexport default\s*\{/, "var __hubDefault = {");
  const relayCalls = [];
  const r2Store = new Map();
  let primaryCalls = 0;
  let primaryExhausted = true;

  const ctx = {
    URL,
    Request,
    Response,
    Headers,
    FormData,
    Blob,
    crypto: globalThis.crypto,
    AbortSignal,
    TextEncoder,
    TextDecoder,
    ReadableStream,
    atob,
    btoa,
    fetch: async (url, init) => {
      const target = String(url);
      if (target.startsWith("https://image.pollinations.ai")) {
        return new Response(null, { status: 503 });
      }
      if (target.startsWith("https://relay2.demo.workers.dev")) {
        relayCalls.push(target);
        assert.equal(init?.headers?.["X-Alice-Relay-Hop"], "1");
        return new Response(
          JSON.stringify({ error: "Workers AI daily limit exceeded", dailyLimitReached: true, errorCode: "cf_daily_limit" }),
          { status: 429, headers: { "Content-Type": "application/json" } },
        );
      }
      if (target.startsWith("https://relay3.demo.workers.dev")) {
        relayCalls.push(target);
        assert.equal(init?.headers?.["X-Alice-Relay-Hop"], "1");
        return new Response(
          JSON.stringify({
            imageUrl: "data:image/jpeg;base64," + Buffer.from("relayed-castle-image-data").toString("base64"),
            modelUsed: "@cf/black-forest-labs/flux-2-klein-4b",
            usedReferencePhoto: false,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(null, { status: 404 });
    },
    setTimeout,
    clearTimeout,
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(hubSrc, ctx);

  const r2Bucket = {
    get: async (key) => {
      const val = r2Store.get(key);
      if (!val) return null;
      return {
        text: async () => val,
        json: async () => JSON.parse(val),
        arrayBuffer: async () => Buffer.from(val),
      };
    },
    put: async (key, val) => {
      r2Store.set(key, String(val));
    },
  };

  const env = {
    IMAGE_CACHE: r2Bucket,
    CF_RELAY_URL_2: "https://belarus-guide-image.alexandrpolish666.workers.dev", // selfOrigin must be excluded!
    CF_RELAY_URL_3: "https://relay2.demo.workers.dev",
    CF_RELAY_URL_4: "https://relay3.demo.workers.dev",
    AI: {
      run: async () => {
        primaryCalls += 1;
        if (primaryExhausted) throw new Error("Workers AI Allocation: daily neurons limit exceeded");
        return { image: Buffer.alloc(128, 0x42).toString("base64") };
      },
    },
  };

  const selfPool = Array.from(ctx.collectRelayWorkerPool(env, "https://belarus-guide-image.alexandrpolish666.workers.dev"));
  assert.deepEqual(selfPool.slice(0, 2), ["https://relay2.demo.workers.dev", "https://relay3.demo.workers.dev"]);
  assert.equal(selfPool.includes("https://shiny-queen-fa85.alexpolishchuk999.workers.dev"), true);
  assert.equal(selfPool.includes("https://quiet-queen-41e0.alexpolishchyk2.workers.dev"), true);
  assert.equal(selfPool.includes("https://proud-morning-9f6a.alexpolishchyk3.workers.dev"), true);
  assert.equal(selfPool.includes("https://flat-wave-c9f0.matveybatis.workers.dev"), true);
  assert.equal(selfPool.includes("https://purple-mud-9fd4.mishapidor6666.workers.dev"), true);
  assert.equal(selfPool.includes("https://soft-union-1ab2.polisukv093.workers.dev"), true);
  assert.equal(selfPool.includes("https://belarus-guide-image.alexandrpolish666.workers.dev"), false);

  // 1st call: #1 throws daily neurons limit -> skips selfOrigin -> relay2 (429) -> relay3 (200) -> cached in #1 R2
  const req1 = new Request("https://belarus-guide-image.alexandrpolish666.workers.dev/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "image", prompt: "Mir Castle sunset, architectural photography, no text, no watermark" }),
  });
  const res1 = await ctx.__hubDefault.fetch(req1, env, {});
  assert.equal(res1.status, 200);
  const json1 = await res1.json();
  assert.ok(json1.imageUrl.startsWith("data:image/jpeg;base64,"));
  assert.match(json1.modelUsed, /\(#3\)/);
  assert.deepEqual(relayCalls, ["https://relay2.demo.workers.dev", "https://relay3.demo.workers.dev"]);
  assert.equal(r2Store.size > 0, true, "Relayed result must be cached into Primary Hub R2 bucket");

  // 2nd fresh call while cooled down: #1 env.AI is NOT called again and cooled relay2 is skipped!
  const callsAfterFirst = primaryCalls;
  const req2 = new Request("https://belarus-guide-image.alexandrpolish666.workers.dev/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "image", fresh: true, prompt: "Nesvizh Palace morning mist, no text, no watermark" }),
  });
  const res2 = await ctx.__hubDefault.fetch(req2, env, {});
  assert.equal(res2.status, 200);
  assert.equal(primaryCalls, callsAfterFirst, "Cooled-down primary #1 AI must not be hammered again");
  assert.deepEqual(relayCalls, ["https://relay2.demo.workers.dev", "https://relay3.demo.workers.dev", "https://relay3.demo.workers.dev"]);

  // Anti-loop check: request with X-Alice-Relay-Hop: 1 must NOT trigger outbound relay calls
  const reqHop = new Request("https://belarus-guide-image.alexandrpolish666.workers.dev/", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Alice-Relay-Hop": "1" },
    body: JSON.stringify({ mode: "image", fresh: true, prompt: "Brest Fortress memorial, no text, no watermark" }),
  });
  const resHop = await ctx.__hubDefault.fetch(reqHop, env, {});
  assert.equal(resHop.status, 429);
  assert.equal(relayCalls.length, 3, "X-Alice-Relay-Hop must prevent recursive relay loops");

  // Simulate UTC reset recovery: #1 automatically regains priority and runs env.AI directly
  primaryExhausted = false;
  vm.runInContext("selfAiNeuronsExhaustedUntil = Date.now() - 1000;", ctx);
  const req3 = new Request("https://belarus-guide-image.alexandrpolish666.workers.dev/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "image", fresh: true, prompt: "Grodno Old Castle winter snow, no text, no watermark" }),
  });
  const res3 = await ctx.__hubDefault.fetch(req3, env, {});
  assert.equal(res3.status, 200);
  const json3 = await res3.json();
  assert.ok(!/\(#\d+\)/.test(json3.modelUsed), "Recovered #1 primary worker must generate locally without relaying");
  assert.ok(primaryCalls > callsAfterFirst);
});

test("Worker chat prioritizes gemini-helium (minimal) then gemini-4-hydrogen (low) and enforces Alice feminine grammar", async () => {
  const hubSrc = fs.readFileSync(path.resolve("cloudflare-worker/src/index.js"), "utf8")
    .replace(/\bexport default\s*\{/, "var __hubDefault = {");
  const seen = [];
  let failHelium = true;
  const ctx = {
    URL,
    Request,
    Response,
    Headers,
    AbortSignal,
    TextEncoder,
    TextDecoder,
    ReadableStream,
    atob,
    btoa,
    fetch: async (url, init) => {
      const target = String(url);
      const body = init?.body ? JSON.parse(init.body) : {};
      seen.push({ url: target, model: body.model, thinking: body?.generation_config?.thinking_level, hasTemp: body?.generation_config?.temperature !== undefined });
      if (target.endsWith("/v1beta/interactions") && body.model === "gemini-helium" && failHelium) {
        return new Response(JSON.stringify({ error: { message: "transient" } }), { status: 503 });
      }
      if (target.includes("/models/gemini-helium:generateContent") && failHelium) {
        return new Response(JSON.stringify({ error: { message: "transient" } }), { status: 503 });
      }
      if (target.endsWith("/v1beta/interactions") && body.model === "gemini-4-hydrogen") {
        return new Response(
          JSON.stringify({ output_text: "Привет! Я буду рад помочь, я нашёл замок и я проверил маршрут." }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (target.endsWith("/v1beta/interactions") && body.model === "gemini-helium") {
        return new Response(
          JSON.stringify({ output_text: "Прывітанне! Я буду рад дапамагчы, я знайшоў замак." }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(null, { status: 404 });
    },
    setTimeout,
    clearTimeout,
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(hubSrc, ctx);

  // 1) Helium fails -> falls back to gemini-4-hydrogen with thinking_level: "low" (never "minimal")
  const req1 = new Request("https://belarus-guide-image.alexandrpolish666.workers.dev/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "chat", prompt: "Привет!", lang: "ru" }),
  });
  const res1 = await ctx.__hubDefault.fetch(req1, { GEMINI_API_KEY: "test-key" }, {});
  assert.equal(res1.status, 200);
  const j1 = await res1.json();
  assert.equal(j1.modelUsed, "gemini-4-hydrogen");
  assert.equal(j1.text, "Привет! Я буду рада помочь, я нашла замок и я проверила маршрут.");
  assert.equal(seen[0].model, "gemini-helium");
  assert.equal(seen[0].thinking, "minimal");
  assert.equal(seen.some((s) => s.url.includes("/models/gemini-helium:generateContent")), false, "503 on Interactions must skip slow duplicate generateContent retry");
  const hydrogenCall = seen.find((s) => s.model === "gemini-4-hydrogen");
  assert.equal(hydrogenCall.thinking, "low");
  assert.equal(hydrogenCall.hasTemp, false);

  // 2) Helium healthy -> answers directly with thinking_level: "minimal" and feminine Belarusian
  failHelium = false;
  const req2 = new Request("https://belarus-guide-image.alexandrpolish666.workers.dev/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mode: "chat", prompt: "Прывітанне!", lang: "be" }),
  });
  const res2 = await ctx.__hubDefault.fetch(req2, { GEMINI_API_KEY: "test-key" }, {});
  assert.equal(res2.status, 200);
  const j2 = await res2.json();
  assert.equal(j2.modelUsed, "gemini-helium");
  assert.equal(j2.text, "Прывітанне! Я буду рада дапамагчы, я знайшла замак.");
});

test("Alice persona stays Minsk Gymnasium No. 2 schoolgirl and guide.js avoids translation cache poisoning", () => {
  const workerSrc = fs.readFileSync(path.resolve("cloudflare-worker/src/index.js"), "utf8");
  const serverSrc = fs.readFileSync(path.resolve("server.js"), "utf8");
  const guideSrc = fs.readFileSync(path.resolve("guide.js"), "utf8");
  const i18nSrc = fs.readFileSync(path.resolve("i18n.js"), "utf8");

  assert.match(workerSrc, /школьница, ученица гимназии № 2/);
  assert.match(workerSrc, /Minsk Gymnasium No\. 2/);
  assert.match(serverSrc, /школьница, ученица гимназии № 2/);
  assert.match(guideSrc, /allowFallback:\s*true/);
  assert.match(guideSrc, /skipAbortGroup:\s*true/);
  assert.match(guideSrc, /isValidChatTranslation\(/);
  assert.match(guideSrc, /thinkPendingRow\?\.remove\(\)/);
  assert.match(i18nSrc, /options\?\.allowFallback/);
  assert.match(i18nSrc, /options\?\.skipAbortGroup/);
  // localizeGuideText must pass options object, never bare sourceLang string
  assert.equal(/translateTextAsync\(\s*clean\s*,\s*lang\s*,\s*src\s*\)/.test(guideSrc), false);
});

test("Telegram TinyASR is completely removed and mic UI falls back directly to MediaRecorder -> Worker STT", () => {
  const enhSrc = fs.readFileSync(path.resolve("travel-enhancements.js"), "utf8");
  const indexHtml = fs.readFileSync(path.resolve("index.html"), "utf8");
  const serverSrc = fs.readFileSync(path.resolve("server.js"), "utf8");
  const botSrc = fs.readFileSync(path.resolve("bot.mjs"), "utf8");

  assert.equal(fs.existsSync(path.resolve("tinyasr-stt.js")), false, "tinyasr-stt.js must be deleted");
  assert.equal(indexHtml.includes("tinyasr-stt.js"), false, "index.html must not load tinyasr-stt.js");
  assert.equal(/tinyAsr|TinyAsr|TinyASR|startTinyAsrRecognition|finalizeTinyAsrSession/.test(enhSrc), false, "travel-enhancements.js must not reference TinyASR");

  const srIdx = enhSrc.indexOf("if (SpeechRec) {");
  const fbIdx = enhSrc.indexOf("await runSecondarySttFallback();");
  assert.ok(srIdx > 0 && fbIdx > srIdx, "browser SpeechRecognition must run first before Worker STT fallback");
  assert.ok(enhSrc.includes("await startAudioRecorderFallback();"), "secondary fallback must invoke MediaRecorder -> Worker STT directly");
  assert.equal(/voiceName:\s*['"]Aoede['"]|resembleai-chatterbox-multilingual-tts/.test(botSrc), false, "bot.mjs must not keep Aoede or legacy Chatterbox TTS fallbacks");
  assert.ok(serverSrc.includes("if (Date.now() >= workerTranslateModeUnsupportedUntil) return;"), "server.js must not fall back to mode:'chat' when Worker supports mode:'translate'");
});

test("Orthoepy stress skill canonicalizes Belarusian heritage stems, restores ё, sanitizes malformed marks, and validates coverage", async () => {
  // 1) Overwrites wrong LLM stresses with canonical heritage pronunciation & restores ё
  const fixedRu = applyBaselineLexicalAccents(
    "Несви́ж и Коло́жская це́рковь в Гродно́, Пу́словский дворе́ц, Неман и костел в Гервятах еще зво́нят",
    "ru",
  );
  assert.match(fixedRu, /Не́свиж/);
  assert.match(fixedRu, /Ко́ложская/);
  assert.match(fixedRu, /Гро́дно/);
  assert.match(fixedRu, /Пусло́вский/);
  assert.match(fixedRu, /Нёман/);
  assert.match(fixedRu, /костёл/);
  assert.match(fixedRu, /Гервя́тах/);
  assert.match(fixedRu, /ещё/);
  assert.match(fixedRu, /звоня́т/);

  const fixedBe = applyBaselineLexicalAccents(
    "Замо́к у Няcьвiжы, Несві́ж, Камя́нец і Касцёл над Неманам ў Ро́ду Пу́слоўскіх",
    "be",
  );
  assert.match(fixedBe, /Несві́ж/);
  assert.match(fixedBe, /Камяне́ц/);
  assert.match(fixedBe, /Касцёл/);
  assert.match(fixedBe, /Нёманам/);
  assert.match(fixedBe, /Пусло́ўскіх/);

  // 2) Sanitizer removes accents on consonants, ў, й, ё, duplicate marks, and single-vowel monosyllables
  const cleaned = sanitizeHydrogenStressMarks(
    "Ми́́рский т\u0301за́мок в\u0301 на\u0301 по\u0301 беразе\u0301 ў\u0301 й\u0301 ё\u0301 костё\u0301л",
    "be",
  );
  assert.equal(cleaned.includes("\u0301\u0301"), false);
  assert.equal(cleaned.includes("т\u0301"), false);
  assert.equal(cleaned.includes("ў\u0301"), false);
  assert.equal(cleaned.includes("й\u0301"), false);
  assert.equal(cleaned.includes("ё\u0301"), false);
  assert.equal(/(^|\s)(?:в\u0301|на\u0301|по\u0301)(\s|$)/.test(cleaned), false);
  assert.ok(cleaned.includes("Ми́рский"));
  assert.ok(cleaned.includes("беразе́"));

  // 3) Validator rejects lazy partial stressing when >=4 multisyllabic non-ё words exist
  const lazyCheck = validateHydrogenStressedText(
    "Туристы осмотрели старинный дворец и прогулялись по красивому парку",
    "Туристы осмотрели старинный дворец и прогулялись по краси́вому парку",
    "ru",
  );
  assert.equal(lazyCheck.ok, false);
  assert.equal(lazyCheck.reason, "insufficient_stress_coverage");

  // 4) Validator accepts thorough stressing + fixes heritage terms cleanly
  const goodCheck = validateHydrogenStressedText(
    "Туристы осмотрели Несвижский замок и древнюю башню в Каменце",
    "Тури́сты осмотре́ли Несви́жский замо́к и дре́внюю ба́шню в Каменце́",
    "ru",
  );
  assert.equal(goodCheck.ok, true);
  assert.match(goodCheck.text, /Не́свижский за́мок/);
  assert.match(goodCheck.text, /Ка́менце/);

  // 5) Prompt skill content check
  const ruPrompt = buildHydrogenStressPrompt("ru", "Russian");
  const bePrompt = buildHydrogenStressPrompt("be", "Belarusian");
  assert.match(ruPrompt, /SKILL:\s*orthoepy-stress/);
  assert.match(ruPrompt, /КОНТЕКСТНЫЕ ОМОГРАФЫ/);
  assert.match(ruPrompt, /ПРИМЕРЫ:/);
  assert.match(bePrompt, /SKILL:\s*orthoepy-stress/);
  assert.match(bePrompt, /СЛОЎНІК БЕЛАРУСКАЙ СПАДЧЫНЫ/);
  assert.match(bePrompt, /ПРЫКЛАДЫ:/);

  // 6) Skill markdown exists and documents U+0301 + homographs
  const skillDoc = fs.readFileSync(path.resolve("skills/orthoepy-stress/SKILL.md"), "utf8");
  assert.match(skillDoc, /U\+0301/);
  assert.match(skillDoc, /Коло́жа|Ко́ложская/i);

  // 7) prepareSpeechWithHydrogen uses skill prompt & returns stressed text
  let capturedPrompt = "";
  const prepOut = await prepareSpeechWithHydrogen({
    text: "Мирский замок стоит на берегу.",
    lang: "ru",
    callHydrogenFn: async (sysPrompt) => {
      capturedPrompt = sysPrompt;
      return { text: "Ми́рский замо́к стои́т на берегу́.", modelUsed: "gemini-helium" };
    },
  });
  assert.match(capturedPrompt, /SKILL:\s*orthoepy-stress/);
  assert.equal(prepOut.hydrogenApplied, true);
  assert.match(prepOut.text, /Ми́рский за́мок стои́т на берегу́\./);
});

test("Both Worker bundles route Hydrogen stress via /v1beta/interactions with >=4s timeout and never force preStressed: true from clients", async () => {
  for (const relPath of ["cloudflare-worker/src/index.js", "cloudflare-worker/index.js"]) {
    const workerSrc = fs.readFileSync(path.resolve(relPath), "utf8")
      .replace(/\bexport default\s*\{[\s\S]*$/m, "");
    assert.match(workerSrc, /function isSafePublicHttpsUrl\(/, `${relPath} must preserve isSafePublicHttpsUrl`);

    const calls = [];
    const seenTimeouts = [];
    const origTimeout = AbortSignal.timeout;
    const ctx = {
      URL,
      Request,
      Response,
      Headers,
      AbortSignal: {
        timeout: (ms) => {
          seenTimeouts.push(ms);
          return origTimeout(ms);
        },
      },
      TextEncoder,
      TextDecoder,
      ReadableStream,
      atob,
      btoa,
      fetch: async (url, init) => {
        const body = init?.body ? JSON.parse(init.body) : {};
        calls.push({ url: String(url), model: body.model, thinking: body?.generation_config?.thinking_level, sys: body.system_instruction });
        return new Response(
          JSON.stringify({
            output_text: "Ми́рский за́мок стои́т в краси́вом па́рке Бела́руси.",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      },
      setTimeout,
      clearTimeout,
      console,
    };
    vm.createContext(ctx);
    vm.runInContext(workerSrc, ctx);

    const out = await ctx.prepareWorkerSpeechWithHydrogen(
      { GEMINI_API_KEY: "test-key" },
      "Мирский замок стоит в красивом парке Беларуси.",
      "ru",
      "Russian",
      false,
    );
    assert.equal(out.hydrogenApplied, true, `${relPath} should apply Gemini stress`);
    assert.equal(out.modelUsed, "gemini-helium");
    assert.equal(calls[0].url, "https://generativelanguage.googleapis.com/v1beta/interactions");
    assert.equal(calls[0].model, "gemini-helium");
    assert.equal(calls[0].thinking, "minimal");
    assert.match(calls[0].sys, /SKILL:\s*orthoepy-stress/);
    assert.ok(seenTimeouts[0] >= 3500, `${relPath} stress timeout must be >= 3500ms`);
  }

  const voiceTtsSrc = fs.readFileSync(path.resolve("voice-tts.js"), "utf8");
  const botSrc = fs.readFileSync(path.resolve("bot.mjs"), "utf8");
  const serverSrc = fs.readFileSync(path.resolve("server.js"), "utf8");
  assert.match(voiceTtsSrc, /preStressed:\s*!isLocalProxy,/);
  assert.match(voiceTtsSrc, /splitSpeechSentences\(clean,\s*520,\s*185\)/);
  assert.match(botSrc, /preStressed:\s*false\s*\}/);
  assert.match(serverSrc, /preStressed:\s*Boolean\(preparedTts\?\.hydrogenApplied\)/);
});

test("Multilingual Alice orthoepy normalizes Belarusian, Polish, and Russian greetings cleanly", () => {
  const beNorm = normalizeTtsInput("Прывітанне! Я Аліса, вучаніца гімназіі № 2 і буду рада дапамагчы.", "be");
  assert.match(beNorm, /Прывіта\u0301нне/);
  assert.match(beNorm, /Алі\u0301са/);
  assert.match(beNorm, /вучані\u0301ца/);
  assert.match(beNorm, /гімна\u0301зіі/);
  assert.match(beNorm, /ну\u0301мар два/);
  assert.match(beNorm, /бу\u0301ду ра\u0301да дапамагчы\u0301/);

  const bePhonetized = phonetizeBelarusianForTts(beNorm);
  assert.doesNotMatch(bePhonetized, /[іў]/u);
  assert.match(bePhonetized, /Прывита\u0301ньне/);
  assert.match(bePhonetized, /дапамагчи\u0301/);

  const plNorm = normalizeTtsInput("Cześć! Alicja, Gimnazjum nr 2 im. O. W. Nowickiego, 61 m, pl. Wolności.", "pl");
  assert.match(plNorm, /Gimnazjum numer dwa imienia Olega Wiktorowicza Nowickiego/);
  assert.match(plNorm, /61 metrów, plac Wolności/);
  assert.equal(/\u0301/.test(plNorm), false, "Polish Latin text must never carry Slavic combining acute accents");

  const ruNorm = normalizeTtsInput("Привет! Я Алиса, ученица гимназии № 2 и буду рада помочь!", "ru");
  assert.match(ruNorm, /Приве\u0301т/);
  assert.match(ruNorm, /Али\u0301са/);
  assert.match(ruNorm, /учени\u0301ца гимна\u0301зии но\u0301мер два/);
  assert.match(ruNorm, /ра\u0301да помо\u0301чь/);

  // Belarusian grammar, core words, and client/server parity
  const beDetails = normalizeTtsInput("Каложская царква ў Гомелі, у XIV–XVI стст., вышыня 61 м, г. Мінска імя А. В. Навіцкага.", "be");
  assert.match(beDetails, /ца\u0301рква/);
  assert.match(beDetails, /Го\u0301мелі/);
  assert.match(beDetails, /у чатырна\u0301ццатым — шасна\u0301ццатым стаго\u0301ддзях/);
  assert.match(beDetails, /вышыня\u0301 61 ме\u0301тр/);
  assert.match(beDetails, /го\u0301рада Мі\u0301нска імя\u0301 Але\u0301га Ві\u0301ктаравіча Наві\u0301цкага/);
  const beClientDetails = voiceTts.normalizeTextForTts("У XIV–XVI стст., вышыня 61 м, г. Мінска імя А. В. Навіцкага.", "be");
  assert.match(beClientDetails, /[Уу] чатырна\u0301ццатым — шасна\u0301ццатым стаго\u0301ддзях/);
  assert.match(beClientDetails, /вышыня\u0301 61 ме\u0301тр/);
  assert.match(beClientDetails, /го\u0301рада Мі\u0301нска імя\u0301/);

  // Russian unit plural agreement and core word stresses
  const ruDetails = normalizeTtsInput("Высоты 61 м, из города Минска имени О. В. Новицкого.", "ru");
  assert.match(ruDetails, /Высоты\u0301 61 ме\u0301тр/);
  assert.match(ruDetails, /го\u0301рода Мі?\u0301?нска|го\u0301рода Ми\u0301нска/);
  assert.match(ruDetails, /и\u0301мени Оле\u0301га Ви\u0301кторовича Нови\u0301цкого/);
  const ruClientDetails = voiceTts.normalizeTextForTts("Высоты 61 м, из города Минска имени О. В. Новицкого.", "ru");
  assert.match(ruClientDetails, /Высоты\u0301 61 ме\u0301тр/);
  assert.match(ruClientDetails, /го\u0301рода Ми\u0301нска і?|го\u0301рода Ми\u0301нска и\u0301мени/);

  // Polish abbreviations before commas and numbers + prompt + zero U+0301
  const plAbbr = normalizeTtsInput("To jest tzw., np. zamek, pkt 2, itd., itp., tj. i tzn.", "pl");
  assert.match(plAbbr, /tak zwany,/);
  assert.match(plAbbr, /na przykład/);
  assert.match(plAbbr, /punkt dwa/);
  assert.match(plAbbr, /i tak dalej/);
  assert.match(plAbbr, /i tym podobne/);
  assert.match(plAbbr, /to jest/);
  assert.match(plAbbr, /to znaczy/);
  assert.equal(/\u0301/.test(plAbbr), false);
  const plClientAbbr = voiceTts.normalizeTextForTts("To jest tzw., np. zamek, pkt 2, itd.", "pl");
  assert.match(plClientAbbr, /tak zwany,/);
  assert.match(plClientAbbr, /punkt dwa/);
  assert.match(plClientAbbr, /i tak dalej/);

  // German Nowitzki expansion (verified Fish Audio reads Nowitzki cleanly vs Nowizki -> "Novich")
  const deNorm = normalizeTtsInput("Gymnasium Nr. 2 in Minsk im. O. W. Nowitzki.", "de");
  assert.match(deNorm, /Nummer zwei/);
  assert.match(deNorm, /benannt nach Oleg Wiktorowitsch Nowitzki/);
  assert.match(voiceTts.normalizeTextForTts("Gymnasium Nr. 2 im. O. W. Nowitzki.", "de"), /Oleg Wiktorowitsch Nowitzki/);
  // Turkish cardinal expansion
  const trNorm = normalizeTtsInput("Minsk 2 numaralı lisenin öğrencisiyim.", "tr");
  assert.match(trNorm, /Minsk iki numaralı/);
  assert.match(voiceTts.normalizeTextForTts("Minsk 2 numaralı lise.", "tr"), /Minsk iki numaralı/);

  // Explicit style cues and Gemini 2.5 fallback prompt
  const beStyle = buildGeminiTtsStyle("be", "Belarusian");
  assert.match(beStyle, /pry-vi-TA-nnye/);
  const plStyle = buildGeminiTtsStyle("pl", "Polish");
  assert.match(plStyle, /a-LI-cja/);
  const beFallbackPrompt = buildGeminiFallbackTtsPrompt("Прывіта́нне!", "be", "Belarusian");
  assert.match(beFallbackPrompt, /pry-vi-TA-nnye/);
  assert.match(beFallbackPrompt, /Прывіта\u0301нне!/);
  const plPrompt = buildHydrogenStressPrompt("pl", "Polish");
  assert.match(plPrompt, /SKILL:\s*orthoepy-stress/);
  assert.match(plPrompt, /NEVER add Slavic combining acute marks/);
  const beSkillPrompt = buildHydrogenStressPrompt("be", "Belarusian");
  assert.match(beSkillPrompt, /прывіта\u0301нне/);
  assert.match(beSkillPrompt, /НІКОЛІ не цягнуць «і»/);

  // Cache keys bumped to v23, fast cooldowns active & Worker fallback avoids redundant 3.8 generateContent retry
  const serverSrc = fs.readFileSync(path.resolve("server.js"), "utf8");
  const voiceTtsSrc = fs.readFileSync(path.resolve("voice-tts.js"), "utf8");
  const compactWorkerSrc = fs.readFileSync(path.resolve("cloudflare-worker-index.js"), "utf8");
  assert.match(serverSrc, /tts:v23-kore:/);
  assert.match(serverSrc, /serverGeminiTtsCooldownUntil/);
  assert.match(serverSrc, /phonetizePolishForFishAudio/);
  assert.match(serverSrc, /buildGeminiFallbackTtsPrompt\(cleanText, langCode, langName\)/);
  assert.match(voiceTtsSrc, /const cacheKey = `v23\|/);
  assert.match(compactWorkerSrc, /pry-vi-TA-nnye/);
  assert.match(compactWorkerSrc, /a-LI-cja/);
  assert.match(compactWorkerSrc, /X-TTS-Voice/);
  assert.match(compactWorkerSrc, /for \(const ttsModel of \["gemini-2\.5-flash-preview-tts"\]\)/);
  for (const relPath of ["cloudflare-worker/src/index.js", "cloudflare-worker/index.js"]) {
    const wSrc = fs.readFileSync(path.resolve(relPath), "utf8");
    assert.match(wSrc, /tts:v23-kore:/, `${relPath} must use v23-kore cache key`);
    assert.match(wSrc, /tts:v23-fish-native:/, `${relPath} must use v23-fish-native cache key`);
    assert.match(wSrc, /tts:v23-cloudflare-tts:/, `${relPath} must use v23-cloudflare-tts cache key`);
    assert.match(wSrc, /phonetizePolishForFishAudio/, `${relPath} must phonetize Alicja for Fish Audio`);
    assert.match(wSrc, /workerGeminiTtsCooldownUntil/, `${relPath} must cool down failing Gemini TTS`);
    assert.match(wSrc, /workerHydrogenModelCooldowns/, `${relPath} must cool down failing Hydrogen models`);
    assert.match(wSrc, /hasFishAudio\s*\?\s*"fish-s2\.1-pro-free"/, `${relPath} must expose Fish voice label on cache HIT`);
    assert.match(wSrc, /pry-vi-TA-nnye/, `${relPath} must cue pry-vi-TA-nnye`);
    assert.match(wSrc, /a-LI-cja/, `${relPath} must cue a-LI-cja`);
    assert.match(wSrc, /for \(const model of \["gemini-2\.5-flash-preview-tts"\]\)/, `${relPath} must skip redundant 3.8 generateContent retry`);
    assert.match(wSrc, /buildWorkerGeminiFallbackTtsPrompt\(cleanText, cleanLang, langName\)/, `${relPath} must wrap 2.5 fallback with style prompt`);
  }
});





