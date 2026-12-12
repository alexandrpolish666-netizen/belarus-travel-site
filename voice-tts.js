(() => {
  const DEFAULT_WORKER_URL = "https://belarus-guide-image.alexandrpolish666.workers.dev";
  const STORAGE_KEY_BASE = "alice-speak-replies";
  const STORAGE_KEY_ALICE = `${STORAGE_KEY_BASE}-alice-v2`;
  const STORAGE_KEY_BISON = `${STORAGE_KEY_BASE}-bison`;

  if (localStorage.getItem(STORAGE_KEY_ALICE) === null) {
    localStorage.setItem(STORAGE_KEY_ALICE, "true");
  }
  localStorage.removeItem(STORAGE_KEY_BASE);

  const enabled = {
    alice: localStorage.getItem(STORAGE_KEY_ALICE) === "true",
    bison: localStorage.getItem(STORAGE_KEY_BISON) === "true",
  };

  let runId = 0;
  let activeAudio = null;
  let activeUrl = "";
  let activeRequest = null;
  let activeChannel = null;

  // In-memory LRU blob cache (up to 24 clips) so replaying answers is instant
  const audioCache = new Map();
  const MAX_CACHE_ENTRIES = 24;

  function cacheGet(key) {
    if (!audioCache.has(key)) return null;
    const blob = audioCache.get(key);
    audioCache.delete(key);
    audioCache.set(key, blob);
    return blob;
  }

  function cacheSet(key, blob) {
    if (!blob || !blob.size) return;
    if (audioCache.has(key)) audioCache.delete(key);
    while (audioCache.size >= MAX_CACHE_ENTRIES) {
      const oldest = audioCache.keys().next().value;
      if (oldest === undefined) break;
      audioCache.delete(oldest);
    }
    audioCache.set(key, blob);
  }

  function isGitHubPagesHost() {
    return typeof window !== "undefined" && window.location?.hostname === "alexandrpolish666-netizen.github.io";
  }

  function resolveWorkerUrl() {
    const raw = typeof window.ALICE_IMAGE_WORKER_URL === "string" ? window.ALICE_IMAGE_WORKER_URL.trim() : "";
    return /^https:\/\//i.test(raw) ? raw : DEFAULT_WORKER_URL;
  }

  function getTtsEndpoints() {
    const remote = resolveWorkerUrl();
    return isGitHubPagesHost() ? [remote] : ["/api/alice-worker", remote];
  }

  function getStoredPuterToken() {
    try {
      const puter = window.puter;
      const tok =
        puter?.authToken ||
        window.localStorage?.getItem?.("puter.auth.token") ||
        "";
      return String(tok || "").trim();
    } catch {
      return "";
    }
  }

  function cleanupAudio() {
    if (activeAudio) {
      try {
        activeAudio.pause();
        activeAudio.removeAttribute("src");
        activeAudio.load();
      } catch {
        // ignore audio reset issues
      }
      activeAudio = null;
    }
    if (activeUrl) {
      URL.revokeObjectURL(activeUrl);
      activeUrl = "";
    }
  }

  function stop() {
    runId += 1;
    activeChannel = null;
    activeRequest?.abort();
    activeRequest = null;
    cleanupAudio();
    try {
      window.speechSynthesis?.cancel();
    } catch {
      // ignore speechSynthesis cancel issues
    }
  }

  function getLangDisplayNameSafe(lang = "ru") {
    try {
      if (typeof window !== "undefined" && typeof window.getLanguageEnglishName === "function") {
        return window.getLanguageEnglishName(lang);
      }
    } catch {
      // ignore
    }
    return "";
  }

  async function pickBestBrowserVoice(lang = "ru") {
    const synth = window.speechSynthesis;
    if (!synth) return null;
    let voices = synth.getVoices();
    if (!voices.length) {
      await new Promise((resolve) => {
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          synth.removeEventListener?.("voiceschanged", done);
          resolve();
        };
        synth.addEventListener?.("voiceschanged", done, { once: true });
        setTimeout(done, 900);
      });
      voices = synth.getVoices();
    }
    const clean = String(lang || "ru").trim();
    const base = clean.split(/[-_]/)[0].toLowerCase().replace(/[^a-z0-9]/g, "") || "ru";
    const exactRegex = new RegExp(`^${clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, "i");
    const baseRegex = new RegExp(`^${base}(?:-|_|$)`, "i");

    let matched = voices.filter((v) => exactRegex.test(v.lang));
    if (!matched.length) matched = voices.filter((v) => baseRegex.test(v.lang));
    if (matched.length) {
      return (
        matched
          .map((voice) => {
            const n = voice.name.toLowerCase();
            let score = /(neural|natural|online|google)/.test(n) ? 55 : 0;
            if (/microsoft/.test(n)) score += 20;
            return { voice, score: score + (voice.default ? 1 : 0) };
          })
          .sort((a, b) => b.score - a.score)[0]?.voice || matched[0]
      );
    }
    if (base === "be" || base === "uk" || base === "ru") {
      return voices.find((v) => /^ru(?:-|$)/i.test(v.lang)) || voices.find((v) => v.default) || voices[0] || null;
    }
    return voices.find((v) => /^en(?:-|$)/i.test(v.lang)) || voices.find((v) => v.default) || voices[0] || null;
  }

  async function speakViaBrowserFallback(text, onState, currentRun, lang = "ru") {
    const synth = window.speechSynthesis;
    if (!synth || typeof SpeechSynthesisUtterance === "undefined") {
      throw new Error("Voice synthesis unavailable in this browser.");
    }
    const voice = await pickBestBrowserVoice(lang);
    if (!voice) throw new Error("Browser voice not found.");
    if (currentRun !== runId) return;

    const clean = String(lang || "ru").trim();
    const base = clean.split(/[-_]/)[0].toLowerCase();
    const bcpMap = { be: "be-BY", ru: "ru-RU", en: "en-US", pl: "pl-PL" };
    const utter = new SpeechSynthesisUtterance(text);
    utter.voice = voice;
    utter.lang = bcpMap[base] || (clean.includes("-") ? clean : voice.lang || clean || "ru-RU");
    utter.rate = 0.96;
    utter.pitch = 1.02;
    utter.onstart = () => {
      if (currentRun === runId) onState("playing");
    };
    utter.onend = () => {
      if (currentRun === runId) {
        activeChannel = null;
        onState("ended");
      }
    };
    utter.onerror = (ev) => {
      if (currentRun === runId && !["canceled", "interrupted"].includes(ev.error)) {
        activeChannel = null;
        onState("error", new Error("Voice playback failed."));
      }
    };
    synth.speak(utter);
  }

  async function fetchWorkerSpeechBlob(text, lang, signal) {
    const endpoints = getTtsEndpoints();
    const langName = getLangDisplayNameSafe(lang);
    let lastError = null;
    for (const url of endpoints) {
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "audio/wav, audio/mpeg, audio/*;q=0.9",
          },
          body: JSON.stringify({ mode: "tts", text, lang, ...(langName ? { langName } : {}) }),
          signal,
        });
        if (!res.ok) {
          let msg = `TTS unavailable (HTTP ${res.status}).`;
          try {
            const j = await res.json();
            if (j?.error) msg = j.error;
          } catch {
            // ignore non-json
          }
          lastError = new Error(msg);
          continue;
        }
        const ct = (res.headers.get("Content-Type") || "").toLowerCase();
        if (!ct.startsWith("audio/")) {
          lastError = new Error("TTS response did not return audio.");
          continue;
        }
        const blob = await res.blob();
        if (blob.size < 64) {
          lastError = new Error("TTS returned empty audio.");
          continue;
        }
        return blob;
      } catch (err) {
        if (err?.name === "AbortError") throw err;
        lastError = err;
      }
    }
    throw lastError || new Error("TTS service unavailable.");
  }

  async function fetchPuterNeuralSpeechBlob(text, lang, signal) {
    const token = getStoredPuterToken();
    if (!token || token.length < 12) return null;
    const base = String(lang || "ru").split(/[-_]/)[0].toLowerCase();
    const voiceName = base === "en" ? "alloy" : "nova";
    try {
      const res = await fetch("https://api.puter.com/drivers/call", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "audio/*, application/json",
        },
        body: JSON.stringify({
          auth_token: token,
          interface: "puter-tts",
          driver: "ai-tts",
          test_mode: false,
          method: "synthesize",
          args: {
            source: {
              text: text.slice(0, 2000),
              model: "gpt-4o-mini-tts",
              voice: voiceName,
            },
          },
        }),
        signal,
      });
      if (!res.ok) return null;
      const ct = (res.headers.get("Content-Type") || "").toLowerCase();
      if (ct.startsWith("audio/")) {
        const blob = await res.blob();
        return blob.size > 64 ? blob : null;
      }
      const data = await res.json().catch(() => null);
      const url = data?.result?.asset_url || data?.result?.url || data?.asset_url || data?.url;
      if (typeof url === "string" && /^https?:\/\//i.test(url)) {
        const audioRes = await fetch(url, { signal });
        if (audioRes.ok) {
          const blob = await audioRes.blob();
          return blob.size > 64 ? blob : null;
        }
      }
      return null;
    } catch (err) {
      if (err?.name === "AbortError") throw err;
      return null;
    }
  }

  async function playBlob(blob, onState, currentRun) {
    cleanupAudio();
    activeUrl = URL.createObjectURL(blob);
    activeAudio = new Audio(activeUrl);
    activeAudio.onplaying = () => {
      if (currentRun === runId) onState("playing");
    };
    activeAudio.onended = () => {
      if (currentRun === runId) {
        activeChannel = null;
        cleanupAudio();
        onState("ended");
      }
    };
    activeAudio.onerror = () => {
      if (currentRun === runId) {
        activeChannel = null;
        cleanupAudio();
        onState("error", new Error("Ошибка воспроизведения аудио."));
      }
    };
    await activeAudio.play();
  }

  async function speak(text, onState = () => {}, channel = "alice", options = {}) {
    stop();
    const currentRun = runId;
    activeChannel = typeof channel === "string" ? channel : "alice";
    const explicitLang = options?.lang || (typeof channel === "object" ? channel?.lang : null);
    const targetLang = explicitLang || (window.getBelarusLanguage ? window.getBelarusLanguage() : "ru");

    const clean = String(text || "")
      .replace(/https?:\/\/\S+/gi, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 2500);

    if (!clean) {
      activeChannel = null;
      onState("ended");
      return;
    }

    const cacheKey = `${targetLang}:${clean}`;
    const cachedBlob = cacheGet(cacheKey);
    if (cachedBlob) {
      onState("loading");
      try {
        await playBlob(cachedBlob, onState, currentRun);
        return;
      } catch {
        // fall through to fresh fetch
      }
    }

    onState("loading");
    const ctrl = new AbortController();
    activeRequest = ctrl;
    const timeoutId = setTimeout(() => ctrl.abort(), 22000);

    try {
      let blob = null;
      let primaryErr = null;
      try {
        blob = await fetchWorkerSpeechBlob(clean, targetLang, ctrl.signal);
      } catch (err) {
        if (err?.name === "AbortError") throw err;
        primaryErr = err;
      }

      if (!blob) {
        blob = await fetchPuterNeuralSpeechBlob(clean, targetLang, ctrl.signal);
      }

      if (!blob) {
        throw primaryErr || new Error("Сервис озвучки временно недоступен.");
      }
      if (currentRun !== runId) return;

      activeRequest = null;
      cacheSet(cacheKey, blob);
      await playBlob(blob, onState, currentRun);
    } catch (err) {
      if (currentRun !== runId || err?.name === "AbortError") return;
      activeRequest = null;
      cleanupAudio();
      try {
        await speakViaBrowserFallback(clean, onState, currentRun, targetLang);
      } catch {
        if (currentRun === runId) {
          activeChannel = null;
          onState("error", err instanceof Error ? err : new Error("Не удалось озвучить текст."));
        }
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  function pause() {
    if (activeAudio && !activeAudio.paused) {
      activeAudio.pause();
      return true;
    }
    if (window.speechSynthesis && window.speechSynthesis.speaking && !window.speechSynthesis.paused) {
      window.speechSynthesis.pause();
      return true;
    }
    return false;
  }

  function resume() {
    if (activeAudio && activeAudio.paused && activeAudio.currentTime > 0) {
      activeAudio.play().catch(() => {});
      return true;
    }
    if (window.speechSynthesis && window.speechSynthesis.paused) {
      window.speechSynthesis.resume();
      return true;
    }
    return false;
  }

  function isPaused() {
    return Boolean(
      (activeAudio && activeAudio.paused && activeAudio.currentTime > 0) ||
      (window.speechSynthesis && window.speechSynthesis.paused)
    );
  }

  function setEnabled(value, channel = "alice") {
    if (!(channel in enabled)) return;
    enabled[channel] = Boolean(value);
    const key = channel === "alice" ? STORAGE_KEY_ALICE : `${STORAGE_KEY_BASE}-${channel}`;
    localStorage.setItem(key, String(enabled[channel]));
    window.dispatchEvent(
      new CustomEvent("alice-voice-setting", { detail: { channel, enabled: enabled[channel] } }),
    );
    if (!enabled[channel] && activeChannel === channel) {
      stop();
    }
  }

  window.jarvisVoice = {
    speak,
    stop,
    pause,
    resume,
    isPaused,
    isPlaying: (channel = "") =>
      Boolean(activeRequest || (activeAudio && !activeAudio.paused) || (window.speechSynthesis?.speaking && !window.speechSynthesis?.paused)) &&
      (!channel || activeChannel === channel),
    isEnabled: (channel = "alice") => Boolean(enabled[channel]),
    setEnabled,
  };
})();
