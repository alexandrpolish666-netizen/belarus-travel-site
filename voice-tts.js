(() => {
  let run = 0;
  let audioEl = null;
  let objectUrl = "";
  let activeReq = null;
  let activeChannel = null;

  const STORAGE_KEY = "alice-speak-replies";
  const ALICE_KEY = STORAGE_KEY + "-alice-v2";
  if (localStorage.getItem(ALICE_KEY) === null) localStorage.setItem(ALICE_KEY, "true");
  localStorage.removeItem(STORAGE_KEY);

  const enabled = {
    alice: localStorage.getItem(ALICE_KEY) === "true",
    bison: localStorage.getItem(STORAGE_KEY + "-bison") === "true",
  };

  function cleanupAudio() {
    if (audioEl) {
      try {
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
    activeChannel = null;
    activeReq?.abort();
    activeReq = null;
    cleanupAudio();
    window.speechSynthesis?.cancel();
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
      pool = vs.filter((v) => /^ru(?:-|$)/i.test(v.lang));
    }
    return (
      pool
        .map((voice) => {
          const n = voice.name.toLowerCase();
          let score = /(neural|natural|online|google)/.test(n) ? 50 : 0;
          if (/microsoft/.test(n)) score += 20;
          if (/(svetlana|irina|arina|daria|elena|alena|oksana|natalia|natasha|anna|maria|yulia|galina|zofia|paulina|katja|hedda|amelie|denise|lucia|helena|elsa|joanna|aria|jenny|nanami|sunhi|xiaoxiao)/.test(n)) score += 80;
          if (/(dmitry|dmitriy|pavel|ivan|alexander|sergey|nikolai|marek|stefan|conrad|henri|pablo|diego|luca)/.test(n)) score -= 40;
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

  async function systemVoice(text, state, id) {
    const s = window.speechSynthesis;
    if (!s || typeof SpeechSynthesisUtterance === "undefined") {
      throw Error("Системный синтез речи недоступен.");
    }
    const activeLang = getActiveLang();
    const v = await russianVoice(activeLang);
    if (id !== run) return;
    const q = new SpeechSynthesisUtterance(text);
    if (v) q.voice = v;
    q.lang = v?.lang || toBcp47Lang(activeLang);
    q.rate = 0.96;
    q.pitch = 1;
    q.onstart = () => {
      if (id === run) state("playing");
    };
    q.onend = () => {
      if (id === run) {
        activeChannel = null;
        state("ended");
      }
    };
    q.onerror = (e) => {
      if (id === run && !["canceled", "interrupted"].includes(e.error)) {
        activeChannel = null;
        state("error", Error("Системный голос не смог произнести ответ."));
      }
    };
    s.speak(q);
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

  async function playHumanWorkerTts(clean, controller) {
    const endpoints = getTtsEndpoints();
    if (!endpoints.length) {
      throw Error("Сервис озвучки не настроен.");
    }
    const meta = getActiveLangMeta();
    let lastError = null;
    for (const url of endpoints) {
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "audio/*" },
          body: JSON.stringify({ mode: "tts", text: clean, lang: meta.code, langName: meta.enName || meta.code }),
          signal: controller.signal,
        });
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
        const blob = await r.blob();
        if (!blob.size) {
          lastError = Error("Сервис озвучки вернул пустую запись.");
          continue;
        }
        return blob;
      } catch (err) {
        if (err?.name === "AbortError") throw err;
        lastError = err;
      }
    }
    throw lastError || Error("Сервис озвучки временно недоступен.");
  }

  async function speak(text, state = () => {}, channel = "alice") {
    stop();
    const id = run;
    activeChannel = channel;
    const clean = String(text || "")
      .replace(/https?:\/\/\S+/gi, "")
      .replace(/[*_`#>~]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 3000);
    if (!clean) {
      activeChannel = null;
      state("ended");
      return;
    }
    state("loading");
    const c = new AbortController();
    activeReq = c;

    try {
      const blob = await playHumanWorkerTts(clean, c);
      if (id !== run) return;
      activeReq = null;
      objectUrl = URL.createObjectURL(blob);
      audioEl = new Audio(objectUrl);
      audioEl.onplaying = () => {
        if (id === run) state("playing");
      };
      audioEl.onended = () => {
        if (id === run) {
          activeChannel = null;
          cleanupAudio();
          state("ended");
        }
      };
      audioEl.onerror = () => {
        if (id === run) {
          activeChannel = null;
          cleanupAudio();
          state("error", Error("Не удалось воспроизвести голосовую запись."));
        }
      };
      try {
        await audioEl.play();
      } catch (playErr) {
        if (id === run) {
          activeChannel = null;
          cleanupAudio();
          state("error", playErr);
        }
      }
      return;
    } catch (workerErr) {
      if (id !== run || workerErr?.name === "AbortError") return;
      activeReq = null;
      cleanupAudio();

      try {
        if (typeof window.puterSpeakRussian === "function") {
          const puterAudio = await window.puterSpeakRussian(clean, getActiveLang());
          if (id !== run) return;
          if (puterAudio && typeof puterAudio.play === "function") {
            audioEl = puterAudio;
            audioEl.onplaying = () => {
              if (id === run) state("playing");
            };
            audioEl.onended = () => {
              if (id === run) {
                activeChannel = null;
                cleanupAudio();
                state("ended");
              }
            };
            audioEl.onerror = () => {
              if (id === run) {
                activeChannel = null;
                cleanupAudio();
                state("error", Error("Не удалось воспроизвести нейроголос Puter."));
              }
            };
            await audioEl.play();
            return;
          }
        }
      } catch {}

      if (id !== run) return;
      cleanupAudio();
      try {
        await systemVoice(clean, state, id);
      } catch {
        if (id === run) {
          activeChannel = null;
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
    isPlaying: (channel = "") =>
      Boolean(activeReq || (audioEl && !audioEl.paused) || window.speechSynthesis?.speaking) &&
      (!channel || activeChannel === channel),
    isEnabled: (channel = "alice") => Boolean(enabled[channel]),
    setEnabled,
  };
})();
