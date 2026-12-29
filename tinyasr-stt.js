// Telegram TinyASR (on-device WebAssembly speech recognition, INT4 quantized).
// Runtime WASM: https://dkaraush.github.io/tinyasr/web/
// Models: https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/
// Runs fully client-side (no audio leaves the device), cached in Cache Storage.
(function initTinyAsrStt(global) {
  "use strict";

  const WASM_BASE = "https://dkaraush.github.io/tinyasr/web/";
  const MODEL_BASE = "https://huggingface.co/TelegramMessenger/TinyASR/resolve/main/models/";
  const CACHE_NAME = "tinyasr-models-v1";
  const BEAM = 1; // greedy full-context second pass (fast in WASM)

  const MODEL_PACKS = [
    { file: "en-ru-uk.tzf.gz", langs: ["ru", "en", "uk"], mb: 31.9 },
    { file: "be.tzf.gz", langs: ["be"], mb: 35.1 },
    { file: "pl-cs-sk.tzf.gz", langs: ["pl", "cs", "sk"], mb: 30.3 },
    { file: "fr-de.tzf.gz", langs: ["fr", "de"], mb: 30.8 },
    { file: "en-es-it-pt.tzf.gz", langs: ["es", "it", "pt"], mb: 30.7 },
    { file: "zh.tzf.gz", langs: ["zh", "zh-hans", "zh-hant", "zh-cn", "zh-tw"], mb: 35.5 },
    { file: "ja.tzf.gz", langs: ["ja"], mb: 37.0 },
    { file: "ko.tzf.gz", langs: ["ko"], mb: 36.0 },
    { file: "tr-az.tzf.gz", langs: ["tr", "az"], mb: 29.9 },
    { file: "ar.tzf.gz", langs: ["ar"], mb: 29.8 },
    { file: "he.tzf.gz", langs: ["he"], mb: 36.0 },
    { file: "vi.tzf.gz", langs: ["vi"], mb: 35.1 },
    { file: "fa.tzf.gz", langs: ["fa"], mb: 34.2 },
    { file: "id-ms.tzf.gz", langs: ["id", "ms"], mb: 29.9 },
    { file: "lt-lv.tzf.gz", langs: ["lt", "lv"], mb: 35.1 },
    { file: "ro-sq.tzf.gz", langs: ["ro", "sq"], mb: 35.1 },
    { file: "el.tzf.gz", langs: ["el"], mb: 34.2 },
    { file: "hu-fi-et.tzf.gz", langs: ["hu", "fi", "et"], mb: 36.0 },
    { file: "bg-sr-hr-bs-sl-mk.tzf.gz", langs: ["bg", "sr", "hr", "bs", "sl", "mk"], mb: 35.1 },
    { file: "nl-sv-no-da-is-af.tzf.gz", langs: ["nl", "sv", "no", "nb", "nn", "da", "is", "af"], mb: 36.5 },
    { file: "kk-ky.tzf.gz", langs: ["kk", "ky"], mb: 36.0 },
    { file: "uz.tzf.gz", langs: ["uz"], mb: 32.6 },
    { file: "ka-hy.tzf.gz", langs: ["ka", "hy"], mb: 35.1 },
    { file: "th-lo.tzf.gz", langs: ["th", "lo"], mb: 35.1 },
    { file: "hi-mr-ur.tzf.gz", langs: ["hi", "mr", "ur"], mb: 30.4 },
    { file: "bn.tzf.gz", langs: ["bn"], mb: 34.2 },
    { file: "tt-ba.tzf.gz", langs: ["tt", "ba"], mb: 36.0 },
    { file: "mn.tzf.gz", langs: ["mn"], mb: 35.0 },
    { file: "tg.tzf.gz", langs: ["tg"], mb: 35.0 },
    { file: "tk.tzf.gz", langs: ["tk"], mb: 35.1 },
    { file: "am.tzf.gz", langs: ["am"], mb: 35.0 },
    { file: "my.tzf.gz", langs: ["my"], mb: 34.2 },
    { file: "ku.tzf.gz", langs: ["ku"], mb: 35.1 },
    { file: "yue.tzf.gz", langs: ["yue"], mb: 37.9 },
  ];

  function resolveTinyAsrLangCode(langCode) {
    const raw = String(langCode || "ru").trim().toLowerCase();
    const base = raw.split("-")[0];
    if (raw === "zh-tw" || raw === "zh-hk" || raw === "zh-hant") return "zh-Hant";
    if (base === "zh") return "zh-Hans";
    if (base === "nb" || base === "no") return "no-Bokmål";
    if (base === "nn") return "no-Nynorsk";
    if (base === "uz") return "uz-Latn";
    if (base === "ku") return "ku-Kurmanji";
    return base || "ru";
  }

  function getModelForLang(langCode) {
    const raw = String(langCode || "ru").trim().toLowerCase();
    const base = raw.split("-")[0];
    for (const pack of MODEL_PACKS) {
      if (pack.langs.includes(raw) || pack.langs.includes(base)) {
        return {
          file: pack.file,
          mb: pack.mb,
          url: `${MODEL_BASE}${pack.file}`,
          lang: resolveTinyAsrLangCode(langCode),
        };
      }
    }
    return null;
  }

  function joinWords(words) {
    if (!Array.isArray(words) || !words.length) return "";
    let out = "";
    for (let i = 0; i < words.length; i += 1) {
      const w = words[i];
      if (!w || typeof w.text !== "string") continue;
      if (w.text === "\n" || w.text === "\n\n") {
        if (out && !out.endsWith(" ")) out += " ";
        continue;
      }
      if (out && !out.endsWith(" ") && !w.join) {
        out += " ";
      }
      out += w.text;
    }
    return out.replace(/\s+/g, " ").trim();
  }

  function isSupported() {
    return (
      typeof WebAssembly === "object" &&
      typeof Worker === "function" &&
      typeof DecompressionStream === "function" &&
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof (global.AudioContext || global.webkitAudioContext) === "function"
    );
  }

  const WORKER_SOURCE = `
let x = null;
let MEM = null;
let vad = null;
let para = null;
let M = 0;
let S = 0;
const models = {};
const BEAM = ${BEAM};

const mem = () => new Uint8Array(MEM.buffer);
function str(p) {
  if (!p) return "";
  const m = mem();
  let e = p;
  while (m[e]) e++;
  return new TextDecoder().decode(m.slice(p, e));
}
function put(b) {
  const p = x.tinyasr_alloc(b.length);
  mem().set(b, p);
  return [p, b.length];
}
function cstr(s) {
  return put(new TextEncoder().encode(String(s || "") + "\\0"));
}
function free(pair) {
  x.tinyasr_dealloc(pair[0], pair[1]);
}
function withPcm(a, f) {
  const p = x.tinyasr_alloc(a.length * 4);
  new Float32Array(MEM.buffer, p, a.length).set(a);
  try {
    return f(p);
  } finally {
    x.tinyasr_dealloc(p, a.length * 4);
  }
}
function loadModel(file, buf) {
  if (models[file]) return;
  const a = put(new Uint8Array(buf));
  const v = put(vad);
  const err = x.tinyasr_alloc(256);
  mem()[err] = 0;
  const m = x.tinyasr_load(a[0], a[1], v[0], v[1], err, 256);
  free(a);
  free(v);
  const e = str(err);
  x.tinyasr_dealloc(err, 256);
  if (!m) throw new Error(e || ("Failed to load " + file));
  if (para && para.length) {
    const pb = put(para);
    const pe = x.tinyasr_alloc(256);
    mem()[pe] = 0;
    x.tinyasr_set_para(m, pb[0], pb[1], pe, 256);
    free(pb);
    x.tinyasr_dealloc(pe, 256);
  }
  models[file] = m;
}
function createSession(lang) {
  const l = cstr(lang || "");
  const err = x.tinyasr_alloc(512);
  mem()[err] = 0;
  const p = x.tinyasr_session_new(M, l[0], x.tinyasr_clock(), BEAM, 0, err, 512);
  const e = str(err);
  free(l);
  x.tinyasr_dealloc(err, 512);
  if (!p) throw new Error(e || "Could not start TinyASR session");
  return p;
}
function finishSession() {
  if (!S) return;
  const raw = str(x.tinyasr_session_finish(S));
  x.tinyasr_session_free(S);
  S = 0;
  let ev = [];
  try { ev = raw ? JSON.parse(raw) : []; } catch {}
  postMessage({ type: "events", ev });
}

onmessage = async (msg) => {
  const m = msg.data || {};
  try {
    if (m.type === "init") {
      vad = new Uint8Array(m.vad);
      para = m.para ? new Uint8Array(m.para) : null;
      const now = () => performance.now() / 1000;
      const mod = await WebAssembly.compile(m.wasm);
      const inst = await WebAssembly.instantiate(mod, { env: { now } });
      x = inst.exports;
      MEM = x.memory;
      postMessage({ type: "ready" });
    } else if (m.type === "model") {
      loadModel(m.file, m.buf);
      postMessage({ type: "loaded", file: m.file });
    } else if (m.type === "start") {
      finishSession();
      M = models[m.file];
      if (!M) throw new Error("TinyASR model not loaded: " + m.file);
      S = createSession(m.lang);
      postMessage({ type: "started" });
    } else if (m.type === "audio") {
      if (!S || !m.x || !m.x.length) return;
      const raw = str(withPcm(m.x, (p) => x.tinyasr_session_push(S, p, m.x.length)));
      let ev = [];
      try { ev = raw ? JSON.parse(raw) : []; } catch {}
      if (ev.length) postMessage({ type: "events", ev });
    } else if (m.type === "stop") {
      finishSession();
      postMessage({ type: "stopped" });
    } else if (m.type === "cancel") {
      if (S) {
        x.tinyasr_session_free(S);
        S = 0;
      }
      postMessage({ type: "cancelled" });
    }
  } catch (err) {
    postMessage({ type: "error", text: String(err && err.message ? err.message : err) });
  }
};
`;

  const WORKLET_SOURCE = `
class TinyAsrResampler extends AudioWorkletProcessor {
  constructor() {
    super();
    this.r = sampleRate / 16000;
    this.t = 0;
    this.p = 0;
    this.q = 0;
    this.o = [];
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    const r = this.r;
    const n = ch.length;
    const x = new Float32Array(n);
    for (let j = 0; j < n; j++) {
      const a = j > 0 ? ch[j - 1] : this.p;
      const b = ch[j];
      const d = j + 1 < n ? ch[j + 1] : ch[j];
      x[j] = r >= 2 ? (a + b + d) / 3 : b;
    }
    let t = this.t;
    while (t < n - 1) {
      const k = Math.floor(t);
      const f = t - k;
      const a = k < 0 ? this.q : x[k];
      this.o.push(a + (x[k + 1] - a) * f);
      t += r;
    }
    this.t = t - n;
    this.p = ch[n - 1];
    this.q = x[n - 1];
    if (this.o.length >= 640) {
      const out = Float32Array.from(this.o);
      this.o = [];
      this.port.postMessage(out, [out.buffer]);
    }
    return true;
  }
}
registerProcessor("tinyasr-resampler", TinyAsrResampler);
`;

  let worker = null;
  let workerReadyPromise = null;
  const loadedModels = new Set();
  const loadingModels = new Map();
  let activeSession = null;

  async function gunzipIfNeeded(buf) {
    const bytes = new Uint8Array(buf, 0, Math.min(2, buf.byteLength));
    if (bytes.length < 2 || bytes[0] !== 0x1f || bytes[1] !== 0x8b) {
      return buf;
    }
    const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
    return new Response(stream).arrayBuffer();
  }

  async function fetchCachedArrayBuffer(url, onProgress) {
    let cache = null;
    try {
      if (typeof caches !== "undefined") {
        cache = await caches.open(CACHE_NAME);
        const hit = await cache.match(url);
        if (hit && hit.ok) {
          if (onProgress) onProgress(1);
          return hit.arrayBuffer();
        }
      }
    } catch {}

    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    const total = Number(res.headers.get("content-length")) || 0;

    let buf;
    if (res.body && typeof res.body.getReader === "function") {
      const reader = res.body.getReader();
      const chunks = [];
      let received = 0;
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(value);
          received += value.byteLength;
          if (onProgress && total > 0) {
            onProgress(Math.min(0.99, received / total));
          }
        }
      }
      const merged = new Uint8Array(received);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.byteLength;
      }
      buf = merged.buffer;
    } else {
      buf = await res.arrayBuffer();
    }

    if (cache) {
      try {
        await cache.put(
          url,
          new Response(buf.slice(0), {
            headers: { "Content-Type": "application/octet-stream" },
          }),
        );
      } catch {}
    }
    if (onProgress) onProgress(1);
    return buf;
  }

  function dispatchWorkerEvents(msg) {
    if (!activeSession) return;
    if (msg.type === "events" && Array.isArray(msg.ev)) {
      for (const e of msg.ev) {
        if (!e || typeof e !== "object") continue;
        if (e.type === "commit" && Array.isArray(e.words)) {
          activeSession.committed.push(...e.words);
          activeSession.open = [];
          activeSession.tail = [];
        } else if (e.type === "replace" && Array.isArray(e.words)) {
          activeSession.committed = e.words.slice();
          activeSession.open = [];
          activeSession.tail = [];
        } else if (e.type === "partial") {
          activeSession.open = Array.isArray(e.open) ? e.open : [];
          activeSession.tail = Array.isArray(e.tail) ? e.tail : [];
        }
      }
      const text = joinWords(activeSession.committed.concat(activeSession.open, activeSession.tail));
      activeSession.onTranscript?.(text, joinWords(activeSession.committed));
    } else if (msg.type === "stopped") {
      const done = activeSession.resolveStop;
      const finalText = joinWords(activeSession.committed.concat(activeSession.open, activeSession.tail));
      activeSession = null;
      if (done) done(finalText);
    } else if (msg.type === "cancelled") {
      const done = activeSession.resolveStop;
      activeSession = null;
      if (done) done("");
    } else if (msg.type === "error") {
      const rej = activeSession.rejectStop;
      activeSession = null;
      if (rej) rej(new Error(msg.text || "TinyASR error"));
    }
  }

  async function ensureWorkerReady(onProgress) {
    if (workerReadyPromise) return workerReadyPromise;
    workerReadyPromise = (async () => {
      const wasmPromise = (async () => {
        try {
          const relaxed = await fetchCachedArrayBuffer(`${WASM_BASE}tinyasr-relaxed.wasm`);
          if (WebAssembly.validate(relaxed)) return relaxed;
        } catch {}
        return fetchCachedArrayBuffer(`${WASM_BASE}tinyasr.wasm`);
      })();
      const [wasm, vadGz, paraGz] = await Promise.all([
        wasmPromise,
        fetchCachedArrayBuffer(`${MODEL_BASE}silero_vad.onnx.gz`),
        fetchCachedArrayBuffer(`${MODEL_BASE}tinypar.tpar.gz`).catch(() => null),
      ]);
      const [vad, para] = await Promise.all([
        gunzipIfNeeded(vadGz),
        paraGz ? gunzipIfNeeded(paraGz).catch(() => null) : Promise.resolve(null),
      ]);
      if (onProgress) onProgress(0.08);

      const blobUrl = URL.createObjectURL(new Blob([WORKER_SOURCE], { type: "text/javascript" }));
      const w = new Worker(blobUrl);
      worker = w;

      await new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("TinyASR worker init timeout")), 20000);
        w.onmessage = (ev) => {
          const m = ev.data || {};
          if (m.type === "ready") {
            clearTimeout(timer);
            resolve();
          } else if (m.type === "error") {
            clearTimeout(timer);
            reject(new Error(m.text || "TinyASR init error"));
          }
        };
        w.onerror = (err) => {
          clearTimeout(timer);
          reject(err?.message ? new Error(err.message) : new Error("TinyASR worker error"));
        };
        const transfers = [wasm, vad].concat(para ? [para] : []);
        w.postMessage({ type: "init", wasm, vad, para }, transfers);
      });

      w.onmessage = (ev) => {
        const m = ev.data || {};
        if (m.type === "loaded" && m.file) {
          const pending = loadingModels.get(m.file);
          if (pending) {
            loadingModels.delete(m.file);
            loadedModels.add(m.file);
            pending.resolve();
          }
          return;
        }
        if (m.type === "error" && loadingModels.size > 0 && !activeSession) {
          for (const [, p] of loadingModels.entries()) {
            p.reject(new Error(m.text || "TinyASR model load error"));
          }
          loadingModels.clear();
          return;
        }
        dispatchWorkerEvents(m);
      };
      return w;
    })().catch((err) => {
      workerReadyPromise = null;
      if (worker) {
        try { worker.terminate(); } catch {}
        worker = null;
      }
      throw err;
    });
    return workerReadyPromise;
  }

  async function ensureModelLoaded(langCode, onProgress) {
    const info = getModelForLang(langCode);
    if (!info) throw new Error(`No TinyASR model for language: ${langCode}`);
    await ensureWorkerReady(onProgress);
    if (loadedModels.has(info.file)) {
      if (onProgress) onProgress(1);
      return info;
    }
    if (loadingModels.has(info.file)) {
      await loadingModels.get(info.file).promise;
      return info;
    }
    const gzBuf = await fetchCachedArrayBuffer(info.url, (ratio) => {
      if (onProgress) onProgress(0.08 + ratio * 0.87);
    });
    const rawBuf = await gunzipIfNeeded(gzBuf);
    if (onProgress) onProgress(0.97);

    let resolveLoad;
    let rejectLoad;
    const promise = new Promise((resolve, reject) => {
      resolveLoad = resolve;
      rejectLoad = reject;
    });
    loadingModels.set(info.file, { promise, resolve: resolveLoad, reject: rejectLoad });
    worker.postMessage({ type: "model", file: info.file, buf: rawBuf }, [rawBuf]);
    await promise;
    if (onProgress) onProgress(1);
    return info;
  }

  async function startLiveSession(options = {}) {
    if (!isSupported()) throw new Error("TinyASR not supported in this browser");
    const info = await ensureModelLoaded(options.lang || "ru", options.onProgress);

    let stream = null;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch (err) {
      const wrapped = new Error(err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError" ? "mic-denied" : "mic-unavailable");
      wrapped.code = wrapped.message;
      throw wrapped;
    }

    const AudioCtx = global.AudioContext || global.webkitAudioContext;
    const audioCtx = new AudioCtx();
    const sourceNode = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 64;
    sourceNode.connect(analyser);

    let workletNode = null;
    let scriptNode = null;
    let silentGain = null;
    let closed = false;

    const sessionState = {
      committed: [],
      open: [],
      tail: [],
      onTranscript: options.onTranscript,
      resolveStop: null,
      rejectStop: null,
    };
    activeSession = sessionState;

    const pushChunk = (chunk) => {
      if (closed || !worker || !chunk || !chunk.length) return;
      worker.postMessage({ type: "audio", x: chunk }, [chunk.buffer]);
    };

    try {
      if (audioCtx.audioWorklet && typeof AudioWorkletNode === "function") {
        const wUrl = URL.createObjectURL(new Blob([WORKLET_SOURCE], { type: "text/javascript" }));
        try {
          await audioCtx.audioWorklet.addModule(wUrl);
        } finally {
          URL.revokeObjectURL(wUrl);
        }
        workletNode = new AudioWorkletNode(audioCtx, "tinyasr-resampler");
        workletNode.port.onmessage = (ev) => {
          if (ev.data instanceof Float32Array) pushChunk(ev.data);
        };
        sourceNode.connect(workletNode);
      } else {
        scriptNode = audioCtx.createScriptProcessor(2048, 1, 1);
        const ratio = audioCtx.sampleRate / 16000;
        let t = 0;
        scriptNode.onaudioprocess = (ev) => {
          if (closed) return;
          const input = ev.inputBuffer.getChannelData(0);
          const out = [];
          while (t < input.length - 1) {
            const k = Math.floor(t);
            const f = t - k;
            out.push(input[k] + (input[k + 1] - input[k]) * f);
            t += ratio;
          }
          t -= input.length;
          if (out.length) pushChunk(Float32Array.from(out));
        };
        silentGain = audioCtx.createGain();
        silentGain.gain.value = 0;
        sourceNode.connect(scriptNode);
        scriptNode.connect(silentGain);
        silentGain.connect(audioCtx.destination);
      }
    } catch (err) {
      activeSession = null;
      stream.getTracks().forEach((tr) => tr.stop());
      audioCtx.close().catch(() => {});
      throw err;
    }

    worker.postMessage({ type: "start", file: info.file, lang: info.lang });

    const teardownAudio = () => {
      if (closed) return;
      closed = true;
      try { workletNode?.disconnect(); } catch {}
      try { scriptNode?.disconnect(); } catch {}
      try { silentGain?.disconnect(); } catch {}
      try { sourceNode?.disconnect(); } catch {}
      try { stream.getTracks().forEach((tr) => tr.stop()); } catch {}
      try { audioCtx.close().catch(() => {}); } catch {}
    };

    return {
      model: info,
      analyser,
      getText() {
        return joinWords(sessionState.committed.concat(sessionState.open, sessionState.tail));
      },
      stop() {
        teardownAudio();
        if (!activeSession || activeSession !== sessionState) {
          return Promise.resolve(joinWords(sessionState.committed.concat(sessionState.open, sessionState.tail)));
        }
        return new Promise((resolve, reject) => {
          const timer = setTimeout(() => {
            if (activeSession === sessionState) activeSession = null;
            resolve(joinWords(sessionState.committed.concat(sessionState.open, sessionState.tail)));
          }, 8000);
          sessionState.resolveStop = (txt) => {
            clearTimeout(timer);
            resolve(txt);
          };
          sessionState.rejectStop = (err) => {
            clearTimeout(timer);
            reject(err);
          };
          worker.postMessage({ type: "stop" });
        });
      },
      cancel() {
        teardownAudio();
        if (activeSession === sessionState) {
          sessionState.resolveStop = () => {};
          sessionState.rejectStop = () => {};
          worker.postMessage({ type: "cancel" });
          activeSession = null;
        }
      },
    };
  }

  global.TinyAsrStt = {
    WASM_BASE,
    MODEL_BASE,
    MODEL_PACKS,
    isSupported,
    getModelForLang,
    resolveTinyAsrLangCode,
    joinWords,
    ensureModelLoaded,
    startLiveSession,
  };
})(typeof window !== "undefined" ? window : globalThis);
