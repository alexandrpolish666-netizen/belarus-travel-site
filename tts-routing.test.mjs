import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { createRequire } from "node:module";
import {
  DEFAULT_CLOUDFLARE_WORKER_URL,
  isSafeCloudflareWorkerUrl,
  buildTtsEndpointChain,
  isCacheableTtsProvider,
  resolveTtsVoiceLabel,
  shouldAcceptWorkerTtsResponse,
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

test("Cloudflare Worker files fix CYRILLIC_STRESS_LANGS typo and run xai/grok-tts first for Russian", async () => {
  for (const relPath of ["cloudflare-worker/src/index.js", "cloudflare-worker/index.js"]) {
    const src = fs.readFileSync(path.resolve(relPath), "utf8");
    assert.equal(/\bCYRILLIC_STRESS_LANGS\.has\b/.test(src), false, `${relPath} must use WORKER_CYRILLIC_STRESS_LANGS`);
    assert.equal(/\bWORKER_CYRILLIC_STRESS_LANGS\.has\b/.test(src), true);
  }

  const workerSrc = fs.readFileSync(path.resolve("cloudflare-worker/src/index.js"), "utf8")
    .replace(/\bexport default\s*\{[\s\S]*$/m, "");
  const calls = [];
  const fakeMp3 = new Uint8Array(600).fill(0x55);
  const ctx = {
    URL,
    AbortSignal,
    TextEncoder,
    ReadableStream,
    Response,
    atob,
    btoa,
    fetch: async (url) => {
      calls.push(`fetch:${url}`);
      return { ok: false, status: 500 };
    },
    setTimeout,
    clearTimeout,
    console,
  };
  vm.createContext(ctx);
  vm.runInContext(workerSrc, ctx);

  const ruAudio = await ctx.synthesizeHumanTts(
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
  assert.ok(ruAudio?.bytes?.byteLength >= 600);
  assert.match(ruAudio.provider, /Cloudflare Grok TTS/i);
  assert.equal(calls[0], "ai:xai/grok-tts:ru:ara");
  assert.equal(calls.length, 1);

  const preparedRu = await ctx.prepareWorkerSpeechWithHydrogen({}, "Привет, Беларусь!", "ru", "Russian", false);
  assert.ok(preparedRu.text.includes("Приве") || preparedRu.text.length > 0);
});

test("Fish Audio s3-pro-free runs first across languages when FISH_API_KEY is set and caches cleanly", async () => {
  assert.equal(isCacheableTtsProvider("Fish Audio - s3-pro-free (ru)"), true);
  assert.equal(resolveTtsVoiceLabel("Fish Audio - s3-pro-free (be)"), "fish-s3-pro-free");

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
  assert.equal(calls[0].model, "s3-pro-free");
  assert.equal(calls[0].text, "Мирский замок");
  assert.equal(calls[0].ref, "abcdef1234567890");
  assert.equal(calls[0].auth, "Bearer test-fish-key");
  assert.equal(out.provider, "Fish Audio - s3-pro-free (ru)");
  assert.equal(out.bytes.byteLength, 600);
});

