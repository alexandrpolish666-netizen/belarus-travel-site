(() => {
  let run = 0;
  let audioEl = null;
  let sharedAudio = typeof Audio !== "undefined" ? new Audio() : null;
  let audioUnlocked = false;
  let objectUrl = "";
  let activeReq = null;
  let activeChannel = null;
  let activeStateCb = null;
  let speechKeepAlive = null;

  const SILENT_WAV =
    "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";

  const STORAGE_KEY = "alice-speak-replies";
  const ALICE_KEY = STORAGE_KEY + "-alice-v2";
  if (localStorage.getItem(ALICE_KEY) === null) localStorage.setItem(ALICE_KEY, "true");
  localStorage.removeItem(STORAGE_KEY);

  const enabled = {
    alice: localStorage.getItem(ALICE_KEY) === "true",
    bison: localStorage.getItem(STORAGE_KEY + "-bison") === "true",
  };

  function clearKeepAlive() {
    if (speechKeepAlive) {
      clearInterval(speechKeepAlive);
      speechKeepAlive = null;
    }
  }

  function unlock() {
    if (!sharedAudio || audioUnlocked) return;
    if (audioEl && !audioEl.paused) return;
    try {
      sharedAudio.muted = true;
      sharedAudio.src = SILENT_WAV;
      const p = sharedAudio.play();
      if (p && typeof p.then === "function") {
        p.then(() => {
          audioUnlocked = true;
          if (!audioEl) {
            try {
              sharedAudio.pause();
              sharedAudio.removeAttribute("src");
            } catch {}
          }
          sharedAudio.muted = false;
        }).catch(() => {
          sharedAudio.muted = false;
        });
      } else {
        sharedAudio.muted = false;
      }
    } catch {
      if (sharedAudio) sharedAudio.muted = false;
    }
  }

  function cleanupAudio() {
    if (audioEl) {
      try {
        audioEl.onplaying = null;
        audioEl.onended = null;
        audioEl.onerror = null;
        audioEl.pause();
        audioEl.removeAttribute?.("src");
        audioEl.load?.();
      } catch {}
      audioEl = null;
    }
    if (objectUrl) {
      try {
        URL.revokeObjectURL(objectUrl);
      } catch {}
      objectUrl = "";
    }
  }

  function stop() {
    run += 1;
    const prevCb = activeStateCb;
    activeStateCb = null;
    activeChannel = null;
    clearKeepAlive();
    activeReq?.abort();
    activeReq = null;
    cleanupAudio();
    try {
      window.speechSynthesis?.cancel();
    } catch {}
    if (typeof prevCb === "function") {
      try {
        prevCb("stopped");
      } catch {}
    }
  }

  function getActiveLangMeta() {
    try {
      const meta = window.__belarusI18n?.getLanguageMeta?.();
      if (meta?.code) return meta;
    } catch {}
    const code =
      typeof document !== "undefined" ? String(document.documentElement?.lang || "ru").trim() || "ru" : "ru";
    return { code, enName: code === "be" ? "Belarusian" : code === "en" ? "English" : code };
  }

  function getActiveLang() {
    return getActiveLangMeta().code;
  }

  async function russianVoice(targetLang = "ru") {
    const s = window.speechSynthesis;
    if (!s) return null;
    let vs = s.getVoices();
    if (!vs.length) {
      await new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          s.removeEventListener?.("voiceschanged", finish);
          resolve();
        };
        s.addEventListener?.("voiceschanged", finish, { once: true });
        setTimeout(finish, 900);
      });
      vs = s.getVoices();
    }
    const cleanTarget = String(targetLang || "ru").trim();
    const base = cleanTarget.split("-")[0].toLowerCase();
    const exactPool = vs.filter((v) => String(v.lang || "").toLowerCase() === cleanTarget.toLowerCase());
    const langRe = new RegExp(`^${base.replace(/[^a-z]/g, "")}(?:-|$)`, "i");
    let pool = exactPool.length ? exactPool : vs.filter((v) => langRe.test(v.lang));
    if (!pool.length && base === "be") {
      pool = vs.filter((v) => /^uk(?:-|$)/i.test(v.lang));
      if (!pool.length) pool = vs.filter((v) => /^ru(?:-|$)/i.test(v.lang));
    }

    const maleRe = /(dmitry|dmitriy|pavel|ivan|alexander|aleksandr|sergey|nikolai|boris|mikhail|yuri|vladimir|david|george|mark|richard|james|john|paul|michael|guy|stefan|conrad|henri|pablo|diego|luca|ostap|marek|krzysztof|\bmale\b)/i;
    const femaleOnly = pool.filter((v) => !maleRe.test(v.name));
    const activePool = femaleOnly.length ? femaleOnly : pool;

    return (
      activePool
        .map((voice) => {
          const n = voice.name.toLowerCase();
          let score = /(neural|natural|online|google)/.test(n) ? 50 : 0;
          if (/microsoft/.test(n)) score += 20;
          // Heavily prioritize young female maiden / girl voices
          if (/(alisa|alice|polina|lesya|arina|daria|dasha|alena|alyona|victoria|vika|yulia|maria|masha|anna|anya|elena|irina|svetlana|aria|jenny|eva|sarah|emma|clara|samantha|zofia|paulina|maja|katja|hedda|amelie|denise|lucia|helena|elsa|joanna|nanami|sunhi|xiaoxiao|kore)/i.test(n)) score += 120;
          if (maleRe.test(n)) score -= 200;
          return { voice, score: score + (voice.default ? 5 : 0) };
        })
        .sort((x, y) => y.score - x.score)[0]?.voice || null
    );
  }

  function toBcp47Lang(code) {
    const clean = String(code || "ru").trim();
    if (!clean || clean === "ru") return "ru-RU";
    const map = {
      be: "be-BY",
      en: "en-US",
      uk: "uk-UA",
      pl: "pl-PL",
      de: "de-DE",
      fr: "fr-FR",
      es: "es-ES",
      it: "it-IT",
      pt: "pt-PT",
      nl: "nl-NL",
      cs: "cs-CZ",
      sk: "sk-SK",
      lt: "lt-LT",
      lv: "lv-LV",
      et: "et-EE",
      ja: "ja-JP",
      ko: "ko-KR",
      ar: "ar-SA",
      he: "he-IL",
      hi: "hi-IN",
      tr: "tr-TR",
      sv: "sv-SE",
      no: "nb-NO",
      da: "da-DK",
      fi: "fi-FI",
      ro: "ro-RO",
      hu: "hu-HU",
      el: "el-GR",
      bg: "bg-BG",
      vi: "vi-VN",
      th: "th-TH",
      id: "id-ID",
      ka: "ka-GE",
      hy: "hy-AM",
      az: "az-AZ",
      kk: "kk-KZ",
      uz: "uz-UZ",
      "zh-cn": "zh-CN",
      "zh-tw": "zh-TW",
    };
    return map[clean.toLowerCase()] || clean;
  }

  function splitSpeechSentences(text, maxLen = 380) {
    const raw = String(text || "").trim();
    if (!raw || raw.length <= maxLen) return raw ? [raw] : [];
    const sentences = raw.match(/[^.!?…]+[.!?…]*\s*/g) || [raw];
    const chunks = [];
    let cur = "";
    const pushPiece = (piece) => {
      if (!piece) return;
      if (piece.length <= maxLen) {
        chunks.push(piece);
        return;
      }
      const words = piece.split(/\s+/).filter(Boolean);
      let sub = "";
      for (const w of words) {
        const next = sub ? `${sub} ${w}` : w;
        if (next.length > maxLen) {
          if (sub) chunks.push(sub);
          sub = w.slice(0, maxLen);
        } else {
          sub = next;
        }
      }
      if (sub) chunks.push(sub);
    };
    for (const part of sentences) {
      const p = part.trim();
      if (!p) continue;
      const next = cur ? `${cur} ${p}` : p;
      if (next.length > maxLen) {
        if (cur) pushPiece(cur);
        cur = p;
      } else {
        cur = next;
      }
    }
    if (cur) pushPiece(cur);
    return chunks;
  }

  async function systemVoice(text, state, id) {
    const s = window.speechSynthesis;
    if (!s || typeof SpeechSynthesisUtterance === "undefined") {
      throw Error("Системный синтез речи недоступен.");
    }
    const activeLang = getActiveLang();
    const v = await russianVoice(activeLang);
    if (id !== run) return;

    const parts = splitSpeechSentences(text, 180);
    if (!parts.length) {
      if (id === run) {
        activeChannel = null;
        activeStateCb = null;
        state("ended");
      }
      return;
    }

    try {
      s.cancel();
    } catch {}

    clearKeepAlive();
    speechKeepAlive = setInterval(() => {
      if (id !== run) {
        clearKeepAlive();
        return;
      }
      try {
        if (s.paused) s.resume();
      } catch {}
    }, 9000);

    let notifiedPlaying = false;
    for (let i = 0; i < parts.length; i += 1) {
      if (id !== run) {
        clearKeepAlive();
        return;
      }
      await new Promise((resolve, reject) => {
        let settled = false;
        const done = (fn, arg) => {
          if (settled) return;
          settled = true;
          clearTimeout(safetyTimer);
          fn(arg);
        };
        const safetyTimer = setTimeout(() => {
          done(resolve);
        }, Math.max(8000, parts[i].length * 145));

        const q = new SpeechSynthesisUtterance(parts[i]);
        if (v) q.voice = v;
        q.lang = v?.lang || toBcp47Lang(activeLang);
        // Strictly young female maiden pitch and lively youth speed
        q.rate = 1.02;
        q.pitch = 1.18;
        q.onstart = () => {
          if (id === run && !notifiedPlaying) {
            notifiedPlaying = true;
            state("playing");
          }
        };
        q.onend = () => done(resolve);
        q.onerror = (e) => {
          if (id !== run || ["canceled", "interrupted"].includes(e.error)) {
            done(resolve);
            return;
          }
          done(reject, Error("Системный голос не смог произнести ответ."));
        };
        s.speak(q);
      });
    }

    clearKeepAlive();
    if (id === run) {
      activeChannel = null;
      activeStateCb = null;
      state("ended");
    }
  }

  function getTtsEndpoints() {
    const endpoints = [];
    const host = typeof window !== "undefined" ? String(window.location?.hostname || "").toLowerCase() : "";
    const isGhPages = host === "alexandrpolish666-netizen.github.io";
    if (!isGhPages && typeof window !== "undefined" && /^https?:$/i.test(window.location?.protocol || "")) {
      endpoints.push("/api/alice-worker");
    }
    const candidates = [
      typeof window !== "undefined" && typeof window.getActiveAliceWorkerUrl === "function"
        ? window.getActiveAliceWorkerUrl()
        : "",
      typeof window !== "undefined" ? window.ALICE_IMAGE_WORKER_URL : "",
      "https://belarus-guide-image.alexandrpolish666.workers.dev",
    ];
    for (const u of candidates) {
      const clean = String(u || "").trim().replace(/\/+$/, "");
      if (clean && /^https:\/\//i.test(clean) && !endpoints.includes(clean)) {
        endpoints.push(clean);
      }
    }
    return endpoints;
  }

  async function fetchWithTimeout(url, options, parentSignal, timeoutMs = 30000) {
    const localCtrl = new AbortController();
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      localCtrl.abort();
    }, timeoutMs);
    const onParentAbort = () => localCtrl.abort(parentSignal?.reason);
    if (parentSignal) {
      if (parentSignal.aborted) {
        clearTimeout(timer);
        localCtrl.abort(parentSignal.reason);
      } else {
        parentSignal.addEventListener("abort", onParentAbort, { once: true });
      }
    }
    try {
      return await fetch(url, { ...options, signal: localCtrl.signal });
    } catch (err) {
      if (timedOut && !parentSignal?.aborted) {
        throw new Error("Превышено время ожидания сервиса озвучки.");
      }
      throw err;
    } finally {
      clearTimeout(timer);
      parentSignal?.removeEventListener?.("abort", onParentAbort);
    }
  }

  async function playHumanWorkerTts(clean, controller) {
    const endpoints = getTtsEndpoints();
    if (!endpoints.length) {
      throw Error("Сервис озвучки не настроен.");
    }
    const meta = getActiveLangMeta();
    let lastError = null;
    for (const url of endpoints) {
      if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
      try {
        const r = await fetchWithTimeout(
          url,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "audio/*" },
            body: JSON.stringify({ mode: "tts", text: clean, lang: meta.code, langName: meta.enName || meta.code }),
          },
          controller.signal,
          30000,
        );
        if (!r.ok) {
          let m = `Сервис озвучки временно недоступен (HTTP ${r.status}).`;
          try {
            m = (await r.json()).error || m;
          } catch {}
          lastError = Error(m);
          continue;
        }
        if (!(r.headers.get("Content-Type") || "").toLowerCase().startsWith("audio/")) {
          lastError = Error("Сервис озвучки вернул ответ без аудио.");
          continue;
        }
        const ttsProvider = (r.headers.get("X-TTS-Provider") || "").toLowerCase();
        const cleanLang = meta.code.toLowerCase();
        if (cleanLang !== "ru" && ttsProvider.includes("neural voice (ru)")) {
          // Stale Cloudflare Worker returned Russian phonetics for a foreign language — reject it!
          lastError = Error("Сервис вернул аудио с устаревшим языковым кодом.");
          continue;
        }
        const blob = await r.blob();
        if (!blob.size) {
          lastError = Error("Сервис озвучки вернул пустую запись.");
          continue;
        }
        return blob;
      } catch (err) {
        if (controller.signal.aborted) throw err;
        lastError = err;
      }
    }
    throw lastError || Error("Сервис озвучки временно недоступен.");
  }

  function playBlobOnce(blob, id, onFirstPlaying) {
    return new Promise((resolve, reject) => {
      cleanupAudio();
      objectUrl = URL.createObjectURL(blob);
      const el = sharedAudio || new Audio();
      sharedAudio = el;
      audioEl = el;
      el.muted = false;
      let started = false;
      el.onplaying = () => {
        if (id !== run) return;
        audioUnlocked = true;
        if (!started) {
          started = true;
          onFirstPlaying?.();
        }
      };
      el.onended = () => {
        cleanupAudio();
        resolve();
      };
      el.onerror = () => {
        cleanupAudio();
        reject(Error("Не удалось воспроизвести голосовую запись."));
      };
      el.src = objectUrl;
      el.play().catch((err) => {
        cleanupAudio();
        reject(err);
      });
    });
  }

  async function speak(text, state = () => {}, channel = "alice") {
    unlock();
    stop();
    const id = run;
    activeChannel = channel;
    activeStateCb = state;
    const clean = String(text || "")
      .replace(/https?:\/\/\S+/gi, "")
      .replace(/[*_`#>~]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 3000);
    if (!clean) {
      activeChannel = null;
      activeStateCb = null;
      state("ended");
      return;
    }
    state("loading");
    const c = new AbortController();
    activeReq = c;

    try {
      // Keep short chat/intro replies in 1 request (<=380 chars) so Cloudflare Worker never hits rate limits or Chatterbox's 420-char cutoff
      const chunks = splitSpeechSentences(clean, 380);
      let nextBlobPromise = playHumanWorkerTts(chunks[0], c);
      let notifiedPlaying = false;

      for (let i = 0; i < chunks.length; i += 1) {
        const blob = await nextBlobPromise;
        if (id !== run) return;
        if (i + 1 < chunks.length) {
          nextBlobPromise = playHumanWorkerTts(chunks[i + 1], c).catch((e) => {
            if (c.signal.aborted) throw e;
            return null;
          });
        } else {
          activeReq = null;
        }
        if (!blob) break;
        await playBlobOnce(blob, id, () => {
          if (!notifiedPlaying && id === run) {
            notifiedPlaying = true;
            state("playing");
          }
        });
        if (id !== run) return;
      }

      if (id === run) {
        activeReq = null;
        activeChannel = null;
        activeStateCb = null;
        state("ended");
      }
      return;
    } catch (workerErr) {
      if (id !== run || c.signal.aborted) return;
      activeReq = null;
      cleanupAudio();

      if (workerErr?.name === "NotAllowedError") {
        activeChannel = null;
        activeStateCb = null;
        state("error", workerErr);
        return;
      }

      // Fallback directly to browser speechSynthesis in target language (never Puter)
      try {
        await systemVoice(clean, state, id);
      } catch {
        if (id === run) {
          activeChannel = null;
          activeStateCb = null;
          state("error", workerErr);
        }
      }
    }
  }

  function setEnabled(value, channel = "alice") {
    if (!(channel in enabled)) return;
    enabled[channel] = Boolean(value);
    const key = channel === "alice" ? ALICE_KEY : `alice-speak-replies-${channel}`;
    localStorage.setItem(key, String(enabled[channel]));
    window.dispatchEvent(new CustomEvent("alice-voice-setting", { detail: { channel, enabled: enabled[channel] } }));
    if (!enabled[channel] && activeChannel === channel) stop();
  }

  window.jarvisVoice = {
    speak,
    stop,
    unlock,
    isPlaying: (channel = "") =>
      Boolean(activeReq || (audioEl && !audioEl.paused) || window.speechSynthesis?.speaking) &&
      (!channel || activeChannel === channel),
    isEnabled: (channel = "alice") => Boolean(enabled[channel]),
    setEnabled,
  };
})();
