(() => {
  const panel = document.getElementById("guide-panel");
  const toggle = document.getElementById("guide-toggle");
  const collapse = document.getElementById("guide-collapse");
  const message = document.getElementById("guide-message");
  const listen = document.getElementById("guide-listen");
  const avatarUrl = "alisa-avatar.jpg";
  const avatarFallbackUrl = "alisa-avatar.png";
  const welcomeAudio = new Audio("audio/alisa-welcome.mp3?v=20261122-greeting-v2");
  const placeAudio = document.getElementById("place-details-audio");
  const detailsModal = document.getElementById("place-details-modal");
  const detailsNarration = detailsModal?.querySelector(".narration");
  let currentPlace = null;
  let currentText = "Привет! Я Алиса, ученица гимназии № 2 города Минска имени О. В. Новицкого и юный гид по Беларуси.";

  function getActiveSiteLang() {
    try {
      const code = window.__belarusI18n?.getLanguage?.();
      if (code) return code;
    } catch {}
    return String(document.documentElement?.lang || "ru").trim() || "ru";
  }

  async function localizeGuideText(ruText, sourceLang = "ru") {
    const clean = String(ruText || "").trim();
    const lang = getActiveSiteLang();
    const src = String(sourceLang || "ru").trim().toLowerCase();
    if (!clean || lang === src) return clean;
    try {
      if (typeof window.__belarusI18n?.translateTextAsync === "function") {
        return await window.__belarusI18n.translateTextAsync(clean, lang, {
          sourceLang: src,
          allowFallback: true,
          skipAbortGroup: true,
        });
      }
      if (src === "ru") {
        const sync = window.__belarusI18n?.translateTextSync?.(clean, lang);
        if (sync) return sync;
      }
    } catch {}
    return clean;
  }

  const localizedControls = new Map();
  function translateRuStringSync(ruText, lang = getActiveSiteLang()) {
    const clean = String(ruText || "").trim();
    if (!clean || lang === "ru") return clean;
    try {
      return window.__belarusI18n?.translateTextSync?.(clean, lang) || "";
    } catch {
      return "";
    }
  }
  const translateRuSync = translateRuStringSync;
  const CHAT_SPEAK_LABELS = {
    "Озвучить": { ru: "Озвучить", be: "Агучыць", en: "Speak", pl: "Odsłuchaj", it: "Ascolta", de: "Vorlesen", fr: "Écouter", es: "Escuchar" },
    "Стоп": { ru: "Стоп", be: "Стоп", en: "Stop", pl: "Stop", it: "Stop", de: "Stopp", fr: "Stop", es: "Detener" },
    "Голос…": { ru: "Голос…", be: "Голас…", en: "Voice…", pl: "Głos…", it: "Voce…", de: "Stimme…", fr: "Voix…", es: "Voz…" },
    "Включить голос": { ru: "Включить голос", be: "Уключыць голас", en: "Enable voice", pl: "Włącz głos", it: "Attiva voce", de: "Stimme aktivieren", fr: "Activer la voix", es: "Activar voz" },
    "Послушать рассказ": { ru: "Послушать рассказ", be: "Паслухаць гісторыю", en: "Listen to Story", pl: "Posłuchaj opowieści", it: "Ascolta la storia", de: "Geschichte anhören", fr: "Écouter le récit", es: "Escuchar historia" },
    "Пауза": { ru: "Пауза", be: "Паўза", en: "Pause", pl: "Pauza", it: "Pausa", de: "Pause", fr: "Pause", es: "Pausa" },
  };
  function applyLocalizedControl(el, rec) {
    if (!el || !rec) return;
    const lang = getActiveSiteLang();
    const baseLang = String(lang || "ru").split("-")[0].toLowerCase();
    const resolveSync = (ru) => {
      if (ru == null) return "";
      if (lang === "ru") return ru;
      return CHAT_SPEAK_LABELS[ru]?.[baseLang] || translateRuStringSync(ru, lang) || ru;
    };
    if (rec.ruLabel !== undefined && rec.ruLabel !== null) {
      el.textContent = (rec.prefix || "") + resolveSync(rec.ruLabel);
    }
    if (rec.ruTitle !== undefined && rec.ruTitle !== null) {
      el.title = resolveSync(rec.ruTitle);
    }
    if (rec.ruAria !== undefined && rec.ruAria !== null) {
      el.setAttribute("aria-label", resolveSync(rec.ruAria));
    }
    if (rec.ruPlaceholder !== undefined && rec.ruPlaceholder !== null) {
      el.setAttribute("placeholder", resolveSync(rec.ruPlaceholder));
    }
    if (lang !== "ru" && typeof window.__belarusI18n?.translateTextsAsync === "function") {
      const missing = [];
      for (const s of [rec.ruLabel, rec.ruTitle, rec.ruAria, rec.ruPlaceholder]) {
        if (s && !CHAT_SPEAK_LABELS[s]?.[baseLang] && !translateRuStringSync(s, lang)) missing.push(s);
      }
      if (missing.length) {
        window.__belarusI18n.translateTextsAsync(missing, lang).then(() => {
          if (getActiveSiteLang() !== lang || localizedControls.get(el) !== rec || !el.isConnected) return;
          if (rec.ruLabel !== undefined && rec.ruLabel !== null) {
            el.textContent = (rec.prefix || "") + (CHAT_SPEAK_LABELS[rec.ruLabel]?.[baseLang] || translateRuStringSync(rec.ruLabel, lang) || rec.ruLabel);
          }
          if (rec.ruTitle !== undefined && rec.ruTitle !== null) {
            el.title = translateRuStringSync(rec.ruTitle, lang) || rec.ruTitle;
          }
          if (rec.ruAria !== undefined && rec.ruAria !== null) {
            el.setAttribute("aria-label", translateRuStringSync(rec.ruAria, lang) || rec.ruAria);
          }
          if (rec.ruPlaceholder !== undefined && rec.ruPlaceholder !== null) {
            el.setAttribute("placeholder", translateRuStringSync(rec.ruPlaceholder, lang) || rec.ruPlaceholder);
          }
        }).catch(() => {});
      }
    }
  }
  function setLocalizedControl(el, opts = {}) {
    if (!el) return;
    el.setAttribute("data-localized-control", "true");
    const rec = {
      prefix: opts.prefix ?? "",
      ruLabel: opts.ruLabel,
      ruTitle: opts.ruTitle,
      ruAria: opts.ruAria,
      ruPlaceholder: opts.ruPlaceholder,
    };
    localizedControls.set(el, rec);
    applyLocalizedControl(el, rec);
  }
  function refreshAllLocalizedControls() {
    for (const [el, rec] of localizedControls.entries()) {
      if (!el.isConnected) {
        localizedControls.delete(el);
        continue;
      }
      applyLocalizedControl(el, rec);
    }
  }
  window.addEventListener("belarus:language-changed", refreshAllLocalizedControls);
  window.addEventListener("belarus:language-applied", refreshAllLocalizedControls);
  document.addEventListener("DOMContentLoaded", refreshAllLocalizedControls, { once: true });

  const title = document.getElementById("guide-title");
  if (title) setLocalizedControl(title, { ruLabel: "Алиса · Юный гид" });
  const subtitle = panel?.querySelector(".guide-panel-head>div span");
  if (subtitle) setLocalizedControl(subtitle, { ruLabel: "Ученица гимназии № 2 города Минска имени О. В. Новицкого · юный гид" });
  const toggleLabel = toggle?.querySelector("span");
  if (toggleLabel) setLocalizedControl(toggleLabel, { ruLabel: "Алиса · Юный гид" });
  if (message) setLocalizedControl(message, { ruLabel: currentText });
  if (listen) setLocalizedControl(listen, { prefix: "▶ ", ruLabel: "Послушать рассказ" });
  if (collapse) {
    collapse.textContent = "−";
    setLocalizedControl(collapse, { ruAria: "Свернуть гида" });
  }

  function makePortrait(className, alt) {
    const image = document.createElement("img");
    image.className = className;
    image.decoding = "async";
    image.src = avatarUrl;
    image.alt = alt;
    image.addEventListener("error", () => {
      if (image.dataset.fallbackApplied) return;
      image.dataset.fallbackApplied = "1";
      image.src = avatarFallbackUrl;
    });
    return image;
  }

  panel?.querySelector(".guide-portrait")?.replaceWith(makePortrait("guide-portrait", "Алиса, юный гид по Беларуси"));
  toggle?.querySelector(".guide-toggle-portrait")?.replaceWith(makePortrait("guide-toggle-portrait", ""));

  const cardNote = document.createElement("aside");
  cardNote.className = "guide-card-note";
  cardNote.setAttribute("aria-live", "polite");
  const cardNoteTitle = document.createElement("strong");
  setLocalizedControl(cardNoteTitle, { ruLabel: "Алиса · Юный гид" });
  const cardQuote = document.createElement("p");
  cardQuote.setAttribute("data-no-translate", "true");
  cardNote.append(cardNoteTitle, cardQuote);
  document.getElementById("place-details-fact")?.after(cardNote);

  if (detailsNarration) {
    const portrait = document.createElement("div");
    portrait.className = "guide-modal-avatar";
    portrait.setAttribute("role", "img");
    setLocalizedControl(portrait, { ruAria: "Алиса рассказывает об этом месте" });
    const frame = document.createElement("span");
    frame.className = "guide-modal-portrait-frame";
    frame.append(makePortrait("guide-modal-portrait", ""));
    const name = document.createElement("strong");
    setLocalizedControl(name, { ruLabel: "Алиса" });
    const status = document.createElement("span");
    status.className = "guide-speaking-indicator";
    status.setAttribute("aria-hidden", "true");
    status.innerHTML = "<i></i><i></i><i></i>";
    portrait.append(frame, name, status);
    detailsNarration.prepend(portrait);
  }

  const tabMessages = {
    "#map-route": "Я сначала смотрю на карту: так проще понять, как города и памятники связаны дорогами.",
    "#places": "В карточках можно сравнить возраст зданий, материалы стен и форму башен.",
    "#route": "Я стараюсь соединять в маршруте памятники разных эпох.",
    "#collection": "Я собираю заметки о животных Беларуси и местах, связанных с их историями.",
    "#quest": "В квесте я проверяю, что запомнила об архитектуре."
  };

  function setListenUi(prefix, ruLabel) {
    if (listen) setLocalizedControl(listen, { prefix, ruLabel });
  }

  let messageSeq = 0;
  function setMessage(text, place = null) {
    const seq = ++messageSeq;
    currentText = text;
    currentPlace = place;
    if (message) {
      if (place) {
        localizedControls.delete(message);
        message.removeAttribute("data-localized-control");
        message.textContent = text;
      } else {
        setLocalizedControl(message, { ruLabel: text });
      }
    }
    setListenUi("▶ ", "Послушать рассказ");
    window.speechSynthesis?.cancel();
    welcomeAudio.pause();
    welcomeAudio.currentTime = 0;
    if (!place && placeAudio && !placeAudio.paused) {
      placeAudio.pause();
    }
    if (!place && getActiveSiteLang() !== "ru" && seq === messageSeq) {
      localizeGuideText(text).then((tr) => {
        if (seq === messageSeq && message && !localizedControls.has(message) && tr) {
          message.textContent = tr;
        }
      });
    }
  }

  function setExpanded(expanded, focusToggle = false) {
    if (!panel || !toggle) return;
    panel.hidden = !expanded;
    panel.closest(".guide-widget")?.classList.toggle("is-open", Boolean(expanded));
    toggle.setAttribute("aria-expanded", String(expanded));
    if (expanded && typeof chatLog !== "undefined" && chatLog) {
      scrollChatToBottom();
    }
    if (focusToggle) toggle.focus();
  }

  toggle?.addEventListener("click", () => setExpanded(panel.hidden));
  collapse?.addEventListener("click", () => setExpanded(false, true));
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !panel || panel.hidden) return;
    if (!document.getElementById("place-details-modal")?.hidden) return;
    if (!document.getElementById("visit-result-modal")?.hidden) return;
    const openDrawer = document.getElementById("ais-export-drawer");
    if (openDrawer && !openDrawer.hidden) return;
    const engineMenu = panel.querySelector(".guide-engine-menu[open]");
    if (engineMenu) {
      engineMenu.removeAttribute("open");
      return;
    }
    event.stopImmediatePropagation();
    event.stopPropagation();
    setExpanded(false, true);
  });

  document.querySelectorAll(".links a[href^='#']").forEach(link => {
    link.addEventListener("click", () => {
      const text = tabMessages[link.getAttribute("href")];
      if (text) {
        setMessage(text);
        setExpanded(window.matchMedia("(min-width: 651px)").matches);
      }
    });
  });

  let activePlaceQuoteData = null;
  let activePlaceQuoteSeq = 0;
  const QUOTE_INTRO_BY_LANG = {
    ru: "Я сейчас изучаю",
    be: "Я зараз вывучаю",
    pl: "Teraz poznaję:",
    en: "I am exploring",
  };
  const CARD_NOTE_BY_LANG = {
    ru: (loc) => `Изучаем ${loc}. Нажмите «Послушать рассказ», чтобы услышать историю места.`,
    be: (loc) => `Вывучаем ${loc}. Націсніце «Паслухаць аповед», каб пачуць гісторыю месца.`,
    pl: (loc) => `Poznajemy ${loc}. Kliknij «Posłuchaj opowieści», aby usłyszeć historię miejsca.`,
    en: (loc) => `Exploring ${loc}. Press “Listen to Story” below to hear the audio story.`,
    de: (loc) => `Wir erkunden ${loc}. Klicke auf „Geschichte anhören“, um mehr zu erfahren.`,
    fr: (loc) => `Découverte de ${loc}. Cliquez sur « Écouter le récit » pour entendre l'histoire.`,
    es: (loc) => `Explorando ${loc}. Pulsa «Escuchar historia» para oír el relato.`,
    it: (loc) => `Esplorando ${loc}. Premi «Ascolta la storia» per ascoltare il racconto.`,
  };
  function renderActivePlaceQuote() {
    if (!activePlaceQuoteData) return;
    const seq = ++activePlaceQuoteSeq;
    const { id, name, town, fact } = activePlaceQuoteData;
    const lang = getActiveSiteLang();
    const baseLang = lang.split("-")[0].toLowerCase();
    const syncPart = (txt) => {
      if (!txt || lang === "ru") return txt;
      return window.__belarusI18n?.translateTextSync?.(txt, lang) || "";
    };
    const formatQuote = (intro, tName, tTown, tFact) => {
      const loc = tTown ? `${tName} (${tTown})` : tName;
      return `${intro} ${loc}. ${tFact}`.trim();
    };
    const formatCardNote = (tName, tTown) => {
      const loc = tTown ? `${tName} (${tTown})` : tName;
      const fn = CARD_NOTE_BY_LANG[lang] || CARD_NOTE_BY_LANG[baseLang] || CARD_NOTE_BY_LANG.en;
      return fn(loc);
    };
    const introSync = QUOTE_INTRO_BY_LANG[lang] || QUOTE_INTRO_BY_LANG[baseLang] || syncPart("Я сейчас изучаю");
    const nameSync = syncPart(name);
    const townSync = syncPart(town);
    const factSync = syncPart(fact);
    const immediateCardNote = formatCardNote(nameSync || name, townSync || town);
    const immediateText = formatQuote(
      introSync || "Я сейчас изучаю",
      nameSync || name,
      townSync || town,
      factSync || fact,
    );
    if (cardQuote) cardQuote.textContent = immediateCardNote;
    if (currentPlace?.id === id && message && !localizedControls.has(message)) {
      currentText = immediateText;
      message.textContent = immediateText;
    }
    if (lang !== "ru" && typeof window.__belarusI18n?.translateTextsAsync === "function") {
      const missing = [];
      if (!introSync) missing.push("Я сейчас изучаю");
      if (!nameSync && name) missing.push(name);
      if (!townSync && town) missing.push(town);
      if (!factSync && fact) missing.push(fact);
      if (missing.length) {
        window.__belarusI18n.translateTextsAsync(missing, lang).then(() => {
          if (seq !== activePlaceQuoteSeq || getActiveSiteLang() !== lang) return;
          if (activePlaceQuoteData?.id !== id) return;
          const nextName = syncPart(name) || name;
          const nextTown = syncPart(town) || town;
          const nextText = formatQuote(
            QUOTE_INTRO_BY_LANG[lang] || QUOTE_INTRO_BY_LANG[baseLang] || syncPart("Я сейчас изучаю") || "Я сейчас изучаю",
            nextName,
            nextTown,
            syncPart(fact) || fact,
          );
          if (cardQuote) cardQuote.textContent = formatCardNote(nextName, nextTown);
          if (currentPlace?.id === id && message && !localizedControls.has(message)) {
            currentText = nextText;
            message.textContent = nextText;
          }
        }).catch(() => {});
      }
    }
  }

  const originalShowPlaceDetails = window.showPlaceDetails;
  if (typeof originalShowPlaceDetails === "function") {
    window.showPlaceDetails = function (id) {
      originalShowPlaceDetails(id);
      const audio = document.getElementById("place-details-audio");
      if (audio) {
        audio.pause();
        audio.removeAttribute("src");
        audio.hidden = true;
      }
      document.getElementById("place-details-stop")?.removeAttribute("data-alice-narration");
      const rawPlace = window.__belarusGuideHelpers?.getPlaceById?.(id) || null;
      const placeTitle = rawPlace?.name || document.getElementById("place-details-title").textContent.trim();
      const meta = document.getElementById("place-details-meta").textContent.trim();
      const fact = rawPlace?.fact || document.getElementById("place-details-fact").textContent.trim();
      if (!placeTitle) return;
      const town = rawPlace?.town || meta.split(" · ")[0];
      const place = { id, name: placeTitle, town };
      activePlaceQuoteData = { id, name: placeTitle, town, fact };
      const ruLine = town ? `Я сейчас изучаю ${placeTitle} (${town}). ${fact}` : `Я сейчас изучаю ${placeTitle}. ${fact}`;
      setMessage(ruLine, place);
      renderActivePlaceQuote();
    };
  }

  function setSpeaking(isSpeaking) {
    document.querySelector(".guide-modal-avatar")?.classList.toggle("speaking", isSpeaking);
  }
  placeAudio?.addEventListener("play", () => {
    setSpeaking(true);
    if (listen && currentPlace) setListenUi("Ⅱ ", "Пауза");
  });
  placeAudio?.addEventListener("pause", () => {
    setSpeaking(false);
    if (listen && currentPlace) setListenUi("▶ ", "Послушать рассказ");
  });
  placeAudio?.addEventListener("ended", () => {
    setSpeaking(false);
    if (listen && currentPlace) setListenUi("▶ ", "Послушать рассказ");
  });
  placeAudio?.addEventListener("error", () => {
    setSpeaking(false);
    if (listen && currentPlace) setListenUi("▶ ", "Послушать рассказ");
  });

  let activeChatSpeakBtn = null;
  function setChatSpeakUi(btn, prefix, ruLabel) {
    const safeLabel = String(ruLabel || "Озвучить").trim() || "Озвучить";
    if (btn) setLocalizedControl(btn, { prefix: prefix ?? "🔊 ", ruLabel: safeLabel });
  }
  function resetActiveChatSpeakButton() {
    if (!activeChatSpeakBtn) return;
    activeChatSpeakBtn.classList.remove("is-speaking");
    setChatSpeakUi(activeChatSpeakBtn, "🔊 ", "Озвучить");
    activeChatSpeakBtn = null;
  }

  function speakChatReply(text, speakBtn = null, { toggleIfSame = true } = {}) {
    window.jarvisVoice?.unlock?.();
    const row = speakBtn?.closest?.(".guide-chat-message");
    const activeLang = getActiveSiteLang();
    const domText = row?._chatTranslations?.[activeLang] || row?.querySelector?.("p")?.textContent?.trim() || row?.dataset?.fullText || "";
    let clean = domText || String(text || "").trim();
    if (!clean || typeof window.jarvisVoice?.speak !== "function") return;
    const isCyrLang = ["ru", "be", "bg", "sr", "mk", "kk", "ky", "tg", "mn", "tt"].includes(activeLang.split("-")[0].toLowerCase());
    if (activeLang !== "ru" && (!isCyrLang ? /[\u0400-\u04FF]/.test(clean) : true)) {
      const syncTr = window.__belarusI18n?.translateTextSync?.(clean, activeLang);
      if (syncTr && syncTr !== clean) clean = syncTr;
    }
    if (toggleIfSame && speakBtn && activeChatSpeakBtn === speakBtn && window.jarvisVoice.isPlaying?.("alice")) {
      window.jarvisVoice.stop();
      resetActiveChatSpeakButton();
      return;
    }
    welcomeAudio.pause();
    welcomeAudio.currentTime = 0;
    if (placeAudio && !placeAudio.paused) placeAudio.pause();
    resetActiveChatSpeakButton();
    if (speakBtn) {
      activeChatSpeakBtn = speakBtn;
    }
    window.jarvisVoice.speak(
      clean,
      (state, err) => {
        if (speakBtn && activeChatSpeakBtn !== speakBtn) return;
        if (state === "loading") {
          if (speakBtn) {
            speakBtn.classList.add("is-speaking");
            setChatSpeakUi(speakBtn, "⏳ ", "Голос…");
          }
        } else if (state === "playing") {
          if (speakBtn) {
            speakBtn.classList.add("is-speaking");
            setChatSpeakUi(speakBtn, "⏹ ", "Стоп");
          }
        } else if (state === "ended" || state === "error" || state === "stopped") {
          if (speakBtn) {
            speakBtn.classList.remove("is-speaking");
            if (state === "error" && err?.name === "NotAllowedError") {
              setChatSpeakUi(speakBtn, "▶ ", "Включить голос");
              setTimeout(() => {
                if (localizedControls.get(speakBtn)?.ruLabel === "Включить голос") {
                  setChatSpeakUi(speakBtn, "🔊 ", "Озвучить");
                }
              }, 2400);
            } else {
              setChatSpeakUi(speakBtn, "🔊 ", "Озвучить");
            }
          }
          if (activeChatSpeakBtn === speakBtn) activeChatSpeakBtn = null;
        }
      },
      "alice"
    );
  }

  if (listen && panel) {
    const actionsRow = document.createElement("div");
    actionsRow.className = "guide-panel-actions";
    listen.after(actionsRow);
    actionsRow.append(listen);

    const voiceToggleBtn = document.createElement("button");
    voiceToggleBtn.type = "button";
    voiceToggleBtn.className = "guide-voice-toggle";
    voiceToggleBtn.id = "guide-voice-toggle";
    const syncVoiceToggleUi = () => {
      const on = window.jarvisVoice?.isEnabled ? window.jarvisVoice.isEnabled("alice") : true;
      voiceToggleBtn.setAttribute("aria-pressed", String(on));
      setLocalizedControl(voiceToggleBtn, {
        prefix: on ? "🔊 " : "🔇 ",
        ruLabel: on ? "Голос: вкл" : "Голос: выкл",
        ruTitle: on
          ? "Алиса озвучивает ответы живым голосом автоматически"
          : "Автоматическая озвучка ответов выключена",
      });
    };
    actionsRow.append(voiceToggleBtn);
    syncVoiceToggleUi();
    voiceToggleBtn.addEventListener("click", () => {
      const cur = window.jarvisVoice?.isEnabled ? window.jarvisVoice.isEnabled("alice") : true;
      window.jarvisVoice?.setEnabled?.(!cur, "alice");
      if (cur) resetActiveChatSpeakButton();
      syncVoiceToggleUi();
    });
    window.addEventListener("alice-voice-setting", syncVoiceToggleUi);

    const cfSwitchBtn = document.createElement("button");
    cfSwitchBtn.type = "button";
    cfSwitchBtn.className = "guide-cf-switch";
    cfSwitchBtn.id = "guide-cf-switch";
    const syncCfSwitchUi = () => {
      const hasCustom = Boolean(window.getUserCloudflareWorkerUrl?.());
      cfSwitchBtn.classList.toggle("is-connected", hasCustom);
      setLocalizedControl(cfSwitchBtn, {
        prefix: "☁ ",
        ruLabel: hasCustom ? "Свой CF ✓" : "Свой Cloudflare",
        ruTitle: "Подключить свой бесплатный Cloudflare Worker (10 000 Neurons/день)",
      });
    };
    window.addEventListener("alice-cf-worker-changed", syncCfSwitchUi);
    cfSwitchBtn.addEventListener("click", async () => {
      if (typeof window.openCloudflareConnectModal !== "function") {
        setMessage("Модуль Cloudflare ещё загружается. Попробуй через секунду.");
        return;
      }
      const res = await window.openCloudflareConnectModal({ hideSkip: true });
      syncCfSwitchUi();
      if (res?.connected && res?.url) {
        addLocalizedAliceMessage(`Подключён личный Cloudflare Worker (${res.url}).`);
      }
    });

    const ecoSwitchBtn = document.createElement("button");
    ecoSwitchBtn.type = "button";
    ecoSwitchBtn.className = "guide-eco-switch";
    ecoSwitchBtn.id = "guide-eco-switch";
    const syncEcoSwitchUi = () => {
      const mode = typeof window.getAliceDrawEngineMode === "function" ? window.getAliceDrawEngineMode() : "cf";
      const on = mode === "weak_free" || Boolean(window.getAliceLightweightMode?.());
      ecoSwitchBtn.setAttribute("aria-pressed", String(on));
      ecoSwitchBtn.classList.toggle("is-connected", on);
      setLocalizedControl(ecoSwitchBtn, {
        prefix: "⚡ ",
        ruLabel: on ? "Слабые ИИ ✓" : "Слабые ИИ",
        ruTitle: "Временное переключение на слабые бесплатные модели (не Cloudflare) при исчерпании квот",
      });
    };
    window.addEventListener("alice-lightweight-mode-changed", syncEcoSwitchUi);
    window.addEventListener("alice-draw-engine-changed", syncEcoSwitchUi);
    window.addEventListener("alice-cf-worker-changed", syncEcoSwitchUi);
    ecoSwitchBtn.addEventListener("click", () => {
      const curMode = typeof window.getAliceDrawEngineMode === "function" ? window.getAliceDrawEngineMode() : "cf";
      const currentlyWeak = curMode === "weak_free" || Boolean(window.getAliceLightweightMode?.());
      const next = !currentlyWeak;
      window.setAliceLightweightMode?.(next);
      try {
        window.localStorage?.setItem?.("alice_draw_engine_mode_v1", next ? "weak_free" : "cf");
      } catch {}
      syncEcoSwitchUi();
      addLocalizedAliceMessage(
        next
          ? "Включены временные слабые бесплатные модели (без Cloudflare). Когда лимит Cloudflare обновится, движок вернётся автоматически."
          : "Переключено обратно на основной режим Cloudflare.",
      );
    });

    const engineMenu = document.createElement("details");
    engineMenu.className = "guide-engine-menu";
    const engineSummary = document.createElement("summary");
    engineSummary.className = "guide-engine-toggle";
    const engineList = document.createElement("div");
    engineList.className = "guide-engine-list";
    engineList.append(cfSwitchBtn, ecoSwitchBtn);
    engineMenu.append(engineSummary, engineList);
    actionsRow.append(engineMenu);
    syncCfSwitchUi();
    syncEcoSwitchUi();
    setLocalizedControl(engineSummary, {
      prefix: "⚙ ",
      ruLabel: "ИИ",
      ruTitle: "Выбор сервиса ИИ (Cloudflare, слабые модели)",
    });
  }

  const chat = document.createElement("section");
  chat.className = "guide-chat";
  chat.innerHTML = '<div class="guide-chat-log" role="log" aria-live="polite" aria-relevant="additions"></div><form class="guide-chat-form"><label class="visually-hidden" for="guide-chat-input">Сообщение Алисе</label><input id="guide-chat-input" name="message" maxlength="300" autocomplete="off" placeholder="Спроси о маршруте или месте…" required><button type="submit">Отправить</button></form>';
  panel?.append(chat);
  const chatLog = chat.querySelector(".guide-chat-log");
  const chatForm = chat.querySelector(".guide-chat-form");
  const chatInput = chat.querySelector("#guide-chat-input");
  const chatLabel = chat.querySelector("label[for='guide-chat-input']");
  const chatSubmit = chatForm?.querySelector("button[type='submit']");
  setLocalizedControl(chat, { ruAria: "Чат с Алисой" });
  setLocalizedControl(chatLabel, { ruLabel: "Сообщение Алисе" });
  setLocalizedControl(chatInput, { ruPlaceholder: "Спроси о маршруте или месте…" });
  setLocalizedControl(chatSubmit, { ruLabel: "Отправить" });
  let isSendingChat = false;

  const scrollChatToBottom = () => {
    if (!chatLog) return;
    chatLog.scrollTop = chatLog.scrollHeight;
    requestAnimationFrame(() => {
      chatLog.scrollTop = chatLog.scrollHeight;
    });
  };
  const scrollChatForRow = (row, options = {}) => {
    if (!chatLog || !row) return;
    const alignRow = () => {
      if (!row.isConnected) return;
      const tallReply = row.dataset.chatRole === "alice" && !options?.pending && row.offsetHeight > Math.max(80, chatLog.clientHeight - 16);
      if (tallReply) {
        chatLog.scrollTop = Math.max(0, row.offsetTop - 6);
      } else {
        chatLog.scrollTop = chatLog.scrollHeight;
      }
    };
    alignRow();
    requestAnimationFrame(alignRow);
  };
  // Keep the composer visible when a phone keyboard reduces the visual viewport.
  const updateMobileChatViewport = () => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const keyboardInset = Math.max(0, window.innerHeight - viewport.height - viewport.offsetTop);
    document.documentElement.style.setProperty("--guide-keyboard-inset", `${keyboardInset}px`);
    document.documentElement.style.setProperty("--guide-visible-height", `${viewport.height}px`);
  };
  updateMobileChatViewport();
  window.visualViewport?.addEventListener("resize", () => {
    updateMobileChatViewport();
    if (panel && !panel.hidden) scrollChatToBottom();
  });
  window.visualViewport?.addEventListener("scroll", updateMobileChatViewport);
  chatInput.addEventListener("focus", () => {
    updateMobileChatViewport();
    scrollChatToBottom();
  });

  function downloadGeneratedImage(imageDataUrl) {
    if (!imageDataUrl) return;
    const a = document.createElement("a");
    a.href = imageDataUrl;
    a.download = `alice-belarus-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function addChatMessage(role, text, link = "", imageDataUrl = "", imageMeta = null, options = {}) {
    const row = document.createElement("div");
    row.className = `guide-chat-message ${role}`;
    row.dataset.chatRole = role;
    if (options?.pending) row.dataset.pending = String(options.pending);

    const body = document.createElement("p");
    body.textContent = text;
    if (!options?.pending) row.dataset.fullText = text;
    row.append(body);

    const curLang = getActiveSiteLang();
    row._chatTranslations = row._chatTranslations || {};
    row._chatTranslations[curLang] = text;
    if (options?.ruText) {
      row._chatTranslations["ru"] = options.ruText;
    }
    if (options?.origText && options?.origLang) {
      row._chatTranslations[options.origLang] = options.origText;
      row.dataset.origText = options.origText;
      row.dataset.origLang = options.origLang;
    } else {
      row.dataset.origText = text;
      row.dataset.origLang = curLang;
    }
    if (link) {
      let safeLink = "";
      try {
        const parsedLink = new URL(String(link));
        if (
          parsedLink.protocol === "https:" &&
          /(?:^|\.)(?:wikipedia\.org|wikimedia\.org)$/i.test(parsedLink.hostname)
        ) {
          safeLink = parsedLink.toString();
        }
      } catch {}
      if (safeLink) {
        const source = document.createElement("a");
        source.href = safeLink;
        source.target = "_blank";
        source.rel = "noopener noreferrer";
        setLocalizedControl(source, { prefix: "", ruLabel: "Источник: Википедия" });
        row.append(source);
      }
    }
    if (imageDataUrl) {
      const image = document.createElement("img");
      image.src = imageDataUrl;
      image.alt = translateRuSync("Изображение, созданное Алисой", curLang) || "Изображение, созданное Алисой";
      image.loading = "lazy";
      image.style.cssText = "display:block;max-width:100%;max-height:420px;margin-top:8px;border-radius:8px";
      image.addEventListener("load", () => {
        if (imageDataUrl.startsWith("blob:")) URL.revokeObjectURL(imageDataUrl);
        scrollChatToBottom();
      }, { once: true });
      if (imageDataUrl.startsWith("blob:")) {
        image.addEventListener("error", () => URL.revokeObjectURL(imageDataUrl), { once: true });
      }
      row.append(image);

      if (imageMeta && (imageMeta.modelUsed || imageMeta.elapsedSec)) {
        const metaLine = document.createElement("div");
        metaLine.className = "guide-img-meta";
        row._imageMeta = imageMeta;
        metaLine.textContent = formatGuideImageMetaText(imageMeta, curLang);
        row.append(metaLine);
      }

      const actions = document.createElement("div");
      actions.className = "guide-img-actions";

      const dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "guide-img-btn";
      setLocalizedControl(dlBtn, { prefix: "⬇ ", ruLabel: "Скачать" });
      dlBtn.addEventListener("click", () => downloadGeneratedImage(imageDataUrl));
      actions.append(dlBtn);

      if (imageMeta?.request) {
        const redrawBtn = document.createElement("button");
        redrawBtn.type = "button";
        redrawBtn.className = "guide-img-btn";
        setLocalizedControl(redrawBtn, { prefix: "🔄 ", ruLabel: "Перерисовать" });
        redrawBtn.addEventListener("click", () => {
          if (isSendingChat) return;
          runLockedChatTask(async () => {
            await createImage(imageMeta.request, imageMeta.context || "", { fresh: true });
          });
        });
        actions.append(redrawBtn);
      }
      row.append(actions);
    } else if (role === "alice" && !options?.pending && String(text || "").trim().length >= 3) {
      const msgActions = document.createElement("div");
      msgActions.className = "guide-msg-actions";
      const speakBtn = document.createElement("button");
      speakBtn.type = "button";
      speakBtn.className = "guide-msg-speak";
      msgActions.append(speakBtn);
      row.append(msgActions);
      setChatSpeakUi(speakBtn, "🔊 ", "Озвучить");
      speakBtn.addEventListener("click", () => {
        const currentMsgText = row._chatTranslations?.[getActiveSiteLang()] || row.dataset.fullText || body.textContent || text;
        speakChatReply(currentMsgText, speakBtn, { toggleIfSame: true });
      });

      chatLog.append(row);
      scrollChatForRow(row, options);
      if (options?.autoSpeak && window.jarvisVoice?.isEnabled?.("alice")) {
        speakChatReply(text, speakBtn, { toggleIfSame: false });
      }
      return row;
    }
    chatLog.append(row);
    scrollChatForRow(row, options);
    return row;
  }

  const GUIDE_FOREIGN_FOR_RU_RE = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0402-\u040F\u0452-\u045F\u0490-\u0491\u0530-\u05FF\u0600-\u06FF\u0900-\u097F\u0E00-\u0E7F\u10A0-\u10FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;

  function detectGuideMessageLanguage(text, fallbackLang = getActiveSiteLang()) {
    const str = String(text || "").trim();
    const fallback = String(fallbackLang || "ru").trim() || "ru";
    if (!str) return fallback;
    if (/[ўЎ]/.test(str)) return "be";
    if (/[іІ]/.test(str)) return "be";
    if (/[єїґЄЇҐ]/.test(str)) return fallback;
    const cyrCount = (str.match(/[а-яА-ЯёЁ]/g) || []).length;
    const nonRuCount = (str.match(/[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0530-\u05FF\u0600-\u06FF\u0900-\u097F\u0E00-\u0E7F\u10A0-\u10FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/g) || []).length;
    if (cyrCount > 0 && cyrCount >= nonRuCount) {
      return ["be", "bg", "sr", "mk", "kk"].includes(fallback.split("-")[0]) ? fallback : "ru";
    }
    if (nonRuCount > 0) {
      return !["ru", "be", "bg", "sr", "mk", "kk"].includes(fallback.split("-")[0]) ? fallback : "auto";
    }
    return fallback;
  }

  function formatGuideImageMetaText(imageMeta, lang = getActiveSiteLang()) {
    const clean = String(lang || "ru").trim() || "ru";
    const base = clean.split("-")[0].toLowerCase();
    const rawModel = String(imageMeta?.modelUsed || "");
    const modelBase = rawModel ? rawModel : (clean === "ru" ? "ИИ Алисы" : (translateRuSync("ИИ Алисы", clean) || "Alice AI"));
    const engineWord = { ru: "Движок", be: "Рухавік", pl: "Silnik", en: "Engine", it: "Motore", de: "Engine", fr: "Moteur", es: "Motor" }[base] || translateRuSync("Движок", clean) || "Engine";
    const photoWord = { ru: "по фото", be: "па фота", pl: "ze zdjęcia", en: "from photo", it: "da foto", de: "nach Foto", fr: "d'après photo", es: "según foto" }[base] || translateRuSync("по фото", clean) || "from photo";
    const secWord = ["ru", "be", "sr", "mk", "kk"].includes(base) ? "с" : "s";
    const cleanModelLabel = base === "ru" ? modelBase : modelBase.replace(/по фото/gi, photoWord).replace(/\(кэш\)/gi, `(${translateRuSync("кэш", clean) || "cache"})`);
    const refTag = imageMeta?.usedReferencePhoto && !/по фото|from photo|ze zdjęcia|па фота/i.test(cleanModelLabel) ? ` · ${photoWord}` : "";
    const timeTag = imageMeta?.elapsedSec ? ` · ⏱\u00A0${imageMeta.elapsedSec}\u00A0${secWord}` : "";
    return `${engineWord}: ${cleanModelLabel}${refTag}${timeTag}`;
  }

  const initialGreetingRow = addChatMessage("alice", "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.", "", "", null, {
    origText: "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.",
    origLang: "ru",
    ruText: "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.",
  });
  if (initialGreetingRow) {
    initialGreetingRow._chatTranslations = {
      ru: "Привет! Я могу найти справку о месте, собрать автомобильный маршрут или ответить на вопрос.",
      be: "Прывіт! Я магу знайсці даведку аб месцы, сабраць аўтамабільны маршрут або адказаць на пытанне.",
      pl: "Cześć! Mogę znaleźć informacje o zabytku, wyznaczyć trasę samochodową lub odpowiedzieć na Twoje pytanie.",
      en: "Hello! I can find information about a place, build a road trip route, or answer questions.",
      it: "Ciao! Posso trovare informazioni su un luogo, creare un itinerario in auto o rispondere a una domanda.",
    };
    const activeCode = getActiveSiteLang();
    if (activeCode !== "ru") {
      if (initialGreetingRow._chatTranslations[activeCode]) {
        const p = initialGreetingRow.querySelector("p");
        if (p) p.textContent = initialGreetingRow._chatTranslations[activeCode];
      } else {
        setTimeout(() => translateAllChatMessages(getActiveSiteLang()), 30);
      }
    }
  }

  function isCyrillicChatTarget(lang) {
    const base = String(lang || "ru").split("-")[0].toLowerCase();
    return ["ru", "be", "bg", "sr", "mk", "kk", "ky", "tg", "mn", "tt"].includes(base);
  }

  function isValidChatTranslation(srcText, candidate, targetLang, srcLang = "") {
    const cleanSrc = String(srcText || "").trim();
    const cleanDst = String(candidate || "").trim();
    if (!cleanDst || /\[\[\[|\]\]\]|###\s*\d+\s*###/.test(cleanDst)) return false;
    const base = String(targetLang || "ru").split("-")[0].toLowerCase();
    const srcBase = String(srcLang || "").split("-")[0].toLowerCase();
    if (base === "be" && /[їєґЇЄҐ]/.test(cleanDst)) return false;
    const isCyrDst = isCyrillicChatTarget(targetLang);
    if (!isCyrDst && /[а-яё]{3,}/i.test(cleanDst)) return false;
    if (!isCyrDst && /[\u0400-\u04FF]/.test(cleanSrc) && cleanDst.toLowerCase() === cleanSrc.toLowerCase()) return false;
    if (base === "ru" && srcBase && srcBase !== "ru" && !/[\u0400-\u04FF]/.test(cleanSrc) && !/[\u0400-\u04FF]/.test(cleanDst) && cleanDst.toLowerCase() === cleanSrc.toLowerCase()) return false;
    if (base === "be" && srcBase === "ru" && /[а-яёА-ЯЁ]{4,}/.test(cleanSrc) && cleanDst.toLowerCase() === cleanSrc.toLowerCase()) return false;
    return true;
  }

  function stopRowStreamReveal(row) {
    if (row && row._streamRevealTimer) {
      clearInterval(row._streamRevealTimer);
      row._streamRevealTimer = null;
    }
  }

  function getLocalizedPendingText(kind, lang) {
    const base = String(lang || "ru").split("-")[0].toLowerCase();
    if (kind === "search") {
      return {
        ru: "Ищу справку в интернете…",
        be: "Шукаю даведку ў інтэрнэце…",
        en: "Searching online…",
        pl: "Szukam informacji w internecie…",
        it: "Cerco informazioni su internet…",
      }[base] || (translateRuSync("Ищу справку в интернете…", lang) || "Ищу справку в интернете…");
    }
    if (kind === "image") {
      return {
        ru: "Алиса подбирает сцену и создаёт изображение…",
        be: "Аліса падбірае сцэну і стварае выяву…",
        en: "Alice is selecting scene and creating image…",
        pl: "Alicja dobiera scenę i tworzy obraz…",
        it: "Alice sceglie la scena e crea l'immagine…",
      }[base] || (translateRuSync("Алиса подбирает сцену и создаёт изображение…", lang) || "Алиса подбирает сцену и создаёт изображение…");
    }
    return {
      ru: "Думаю…",
      be: "Думаю…",
      en: "Thinking…",
      pl: "Myślę…",
      it: "Sto pensando…",
    }[base] || (translateRuSync("Думаю…", lang) || "Думаю…");
  }

  let chatTranslateGen = 0;
  let chatTranslateRetryTimer = null;
  async function translateAllChatMessages(targetLang = getActiveSiteLang(), isRetry = false) {
    if (!chatLog) return;
    if (chatTranslateRetryTimer) {
      clearTimeout(chatTranslateRetryTimer);
      chatTranslateRetryTimer = null;
    }
    const thisGen = ++chatTranslateGen;
    const cleanLang = String(targetLang || "ru").trim() || "ru";
    const rows = Array.from(chatLog.querySelectorAll(".guide-chat-message"));
    if (!rows.length) return;

    const bucketsBySource = new Map();

    for (const row of rows) {
      if (row._imageMeta) {
        const metaEl = row.querySelector(".guide-img-meta");
        if (metaEl) metaEl.textContent = formatGuideImageMetaText(row._imageMeta, cleanLang);
      }
      if (row.dataset.pending) {
        const pPending = row.querySelector("p");
        if (pPending && !pPending.querySelector(".gpt-thinking-wrap")) {
          pPending.textContent = getLocalizedPendingText(row.dataset.pending, cleanLang);
        } else if (pPending) {
          const lbl = pPending.querySelector(".gpt-thinking-wrap strong");
          if (lbl) {
            const base = cleanLang.split("-")[0].toLowerCase();
            lbl.textContent = { ru: "Алиса думает", be: "Аліса думае", en: "Alice is thinking", pl: "Alicja myśli", it: "Alice sta pensando" }[base] || (translateRuSync("Алиса думает", cleanLang) || "Alice is thinking");
          }
        }
        continue;
      }
      const speakBtn = row.querySelector(".guide-msg-speak");
      if (speakBtn) {
        if (activeChatSpeakBtn === speakBtn && speakBtn.classList.contains("is-speaking")) {
          setChatSpeakUi(speakBtn, "⏹ ", "Стоп");
        } else {
          setChatSpeakUi(speakBtn, "🔊 ", "Озвучить");
        }
      }
      const p = row.querySelector("p");
      if (!p) continue;
      row._chatTranslations = row._chatTranslations || {};

      const origText = row.dataset.origText || p.textContent || "";
      const origLang = row.dataset.origLang || detectGuideMessageLanguage(origText, "ru");
      if (!row.dataset.origText && origText) {
        row.dataset.origText = origText;
        row.dataset.origLang = origLang;
      }

      const cached = row._chatTranslations[cleanLang];
      if (cached && (cleanLang === origLang || isValidChatTranslation(origText, cached, cleanLang, origLang))) {
        stopRowStreamReveal(row);
        row.dataset.translatedLang = cleanLang;
        row.dataset.fullText = cached;
        if (p.textContent !== cached) p.textContent = cached;
        continue;
      } else if (cached && cleanLang !== origLang) {
        delete row._chatTranslations[cleanLang];
      }

      if (cleanLang === origLang) {
        stopRowStreamReveal(row);
        row._chatTranslations[cleanLang] = origText;
        row.dataset.translatedLang = cleanLang;
        row.dataset.fullText = origText;
        p.textContent = origText;
        continue;
      }

      if (cleanLang === "ru" && origLang === "ru" && !GUIDE_FOREIGN_FOR_RU_RE.test(origText)) {
        stopRowStreamReveal(row);
        row._chatTranslations["ru"] = origText;
        row.dataset.translatedLang = "ru";
        row.dataset.fullText = origText;
        p.textContent = origText;
        continue;
      }

      const hasCachedRu = Boolean(row._chatTranslations["ru"]);
      const sourceText = hasCachedRu && cleanLang !== "ru" ? row._chatTranslations["ru"] : origText;
      const sourceLang = hasCachedRu && cleanLang !== "ru"
        ? "ru"
        : (origLang && origLang !== cleanLang ? origLang : "auto");

      if (sourceText.trim()) {
        if (!bucketsBySource.has(sourceLang)) bucketsBySource.set(sourceLang, []);
        bucketsBySource.get(sourceLang).push({ row, p, sourceText, origText, origLang });
      }
    }

    if (!bucketsBySource.size || !window.__belarusI18n?.translateTextsAsync) return;

    let unresolvedCount = 0;
    try {
      await Promise.all(
        Array.from(bucketsBySource.entries()).map(async ([srcLang, items]) => {
          const texts = items.map((it) => it.sourceText);
          const results = await window.__belarusI18n.translateTextsAsync(texts, cleanLang, {
            sourceLang: srcLang,
            allowFallback: true,
            skipAbortGroup: true,
            timeoutMs: 8500,
          });
          if (thisGen !== chatTranslateGen) return;
          items.forEach((item, idx) => {
            const tr = String(results?.[idx] || "").trim();
            if (tr && isValidChatTranslation(item.sourceText, tr, cleanLang, srcLang)) {
              stopRowStreamReveal(item.row);
              item.row._chatTranslations[cleanLang] = tr;
              item.row.dataset.translatedLang = cleanLang;
              item.row.dataset.fullText = tr;
              item.p.textContent = tr;
            } else {
              unresolvedCount += 1;
            }
          });
        }),
      );
    } catch (err) {
      unresolvedCount += 1;
      console.warn("Failed to translate chat history:", err);
    }
    if (unresolvedCount > 0 && !isRetry && thisGen === chatTranslateGen && getActiveSiteLang() === cleanLang) {
      chatTranslateRetryTimer = setTimeout(() => {
        if (getActiveSiteLang() === cleanLang) translateAllChatMessages(cleanLang, true);
      }, 1100);
    }
  }

  window.addEventListener("belarus:language-changed", (e) => {
    const code = e.detail?.code || getActiveSiteLang();
    translateAllChatMessages(code);
    renderActivePlaceQuote();
  });
  window.addEventListener("belarus:language-applied", (e) => {
    const code = e.detail?.code || getActiveSiteLang();
    translateAllChatMessages(code);
    renderActivePlaceQuote();
  });

  async function createImage(request, context = "", options = {}) {
    const activeLang = getActiveSiteLang();
    const imgPendingRu = "Алиса подбирает сцену и создаёт изображение…";
    const imgPendingText = activeLang === "pl"
      ? "Alicja dobiera scenę i tworzy obraz…"
      : activeLang === "en"
        ? "Alice is selecting scene and creating image…"
        : activeLang === "it"
          ? "Alice sceglie la scena e crea l'immagine…"
          : activeLang === "be"
            ? "Аліса падбірае сцэну і стварае выяву…"
            : (translateRuStringSync(imgPendingRu, activeLang) || imgPendingRu);
    const pendingImgRow = addChatMessage("alice", imgPendingText, "", "", null, { pending: "image" });
    if (activeLang !== "ru" && imgPendingText === imgPendingRu) {
      localizeGuideText(imgPendingRu).then((tr) => {
        const p = pendingImgRow?.querySelector?.("p");
        if (p && pendingImgRow.isConnected && getActiveSiteLang() === activeLang && tr) p.textContent = tr;
      }).catch(() => {});
    }
    const pending = chatLog.lastElementChild;
    try {
      if (typeof window.generateAliceImage !== "function") throw new Error("Генератор изображений не загрузился. Обнови страницу.");
      const result = await window.generateAliceImage(request, options);
      pending?.remove();
      const artwork = document.getElementById("bison-artwork-image");
      const imageSource = result.imageUrl || result.dataUrl;
      if (artwork) {
        artwork.src = imageSource;
        artwork.hidden = false;
        document.getElementById("bison-artwork")?.classList.add("has-image");
      }
      const lastMeta = typeof window.getLastAliceImageMeta === "function" ? window.getLastAliceImageMeta() : null;
      const meta = {
        request,
        context,
        modelUsed: result?.modelUsed || lastMeta?.modelUsed || "",
        elapsedSec: Number(result?.elapsedSec || lastMeta?.elapsedSec || 0),
        usedReferencePhoto: Boolean(result?.usedReferencePhoto ?? lastMeta?.usedReferencePhoto),
      };
      const doneText = meta.usedReferencePhoto ? "Готово — архитектура сохранена по реальному фото." : "Готово.";
      const localizedDone = activeLang === "pl"
        ? (meta.usedReferencePhoto ? "Gotowe — architektura zachowana według prawdziwego zdjęcia." : "Gotowe.")
        : activeLang === "en"
          ? (meta.usedReferencePhoto ? "Done — architecture preserved from real photo." : "Done.")
          : activeLang === "it"
            ? (meta.usedReferencePhoto ? "Fatto — architettura fedele alla foto reale." : "Fatto.")
            : activeLang === "be"
              ? (meta.usedReferencePhoto ? "Гатова — архітэктура захавана па рэальным фота." : "Гатова.")
              : await localizeGuideText(doneText);
      addChatMessage(
        "alice",
        localizedDone,
        "",
        imageSource,
        meta,
        {
          autoSpeak: false,
          origText: doneText,
          origLang: "ru",
          ruText: doneText,
        }
      );
    } catch (error) {
      pending?.remove();
      await addLocalizedAliceMessage(error.message || "Не удалось создать изображение. Попробуй уточнить описание.");
    }
  }

  const normalized = value => value.toLocaleLowerCase("ru-RU").replace(/[ё]/g, "е").replace(/[—–−]/g, "-");
  function isGenericQuestionQuery(text) {
    const clean = normalized(String(text || "")).replace(/[?!.,:;«»"'()]/g, " ").trim();
    const stripped = clean
      .replace(/^(?:сколько|какой|какая|какие|какое|когда|где|почему|зачем|кто|что|как|есть\s+ли|можно\s+ли|расскажи|подскажи|найди|поищи)\s+/gi, "")
      .trim();
    const words = stripped.split(/\s+/).filter(Boolean);
    if (!words.length || stripped.length < 4) return true;
    const genericArchWords = /^(?:башня|башни|башен|замок|замка|замков|дворец|дворца|храм|храма|костел|церковь|собор|высота|этаж|этажей|история|легенда|маршрут|место|здание|здания)$/;
    return words.length === 1 && genericArchWords.test(words[0]);
  }
  async function addLocalizedAliceMessage(ruText, link = "", imageDataUrl = "", imageMeta = null, options = {}) {
    const finalText = await localizeGuideText(ruText);
    const detectedLang = detectGuideMessageLanguage(ruText, "ru");
    return addChatMessage("alice", finalText, link, imageDataUrl, imageMeta, {
      ...options,
      origText: options?.origText || ruText,
      origLang: options?.origLang || detectedLang,
      ...(detectedLang === "ru" && !options?.ruText ? { ruText } : {}),
    });
  }

  async function findPlaceInfo(query) {
    if (isGenericQuestionQuery(query)) return null;
    const activeLang = getActiveSiteLang();
    const wikiBase = activeLang.split("-")[0].toLowerCase();
    const wikiHosts = wikiBase && wikiBase !== "ru" && /^[a-z]{2,3}$/.test(wikiBase) ? [wikiBase, "ru"] : ["ru"];

    for (const wikiLang of wikiHosts) {
      try {
        const url = new URL(`https://${wikiLang}.wikipedia.org/w/api.php`);
        url.search = new URLSearchParams({ action: "query", list: "search", srsearch: query, format: "json", origin: "*", utf8: "1", srlimit: "3" });
        const response = await fetch(url, { headers: { Accept: "application/json" } });
        if (!response.ok) continue;
        const data = await response.json();
        const result = data.query?.search?.[0];
        if (!result) continue;
        const qTokens = normalized(query)
          .split(/[^а-яёa-z0-9]+/)
          .filter(w => w.length >= 4 && !/^(?:сколько|когда|почему|зачем|какой|какая|какие|какое|башня|башен|башни)$/.test(w));
        const page = await fetch(`https://${wikiLang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(result.title.replace(/ /g, "_"))}`, { headers: { Accept: "application/json" } });
        if (!page.ok) {
          const snippet = result.snippet?.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#039;/g, "'") || "Нашлась статья, но её краткая справка сейчас недоступна.";
          const finalTitle = wikiLang !== activeLang ? await localizeGuideText(result.title, wikiLang) : result.title;
          const finalText = wikiLang !== activeLang ? await localizeGuideText(snippet, wikiLang) : snippet;
          return { title: finalTitle, text: finalText, rawTitle: result.title, rawText: snippet, rawLang: wikiLang, url: `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(result.title.replace(/ /g, "_"))}` };
        }
        const summary = await page.json();
        const hay = normalized(`${summary.title || result.title || ""} ${summary.extract || ""}`);
        if (qTokens.length && !qTokens.some(w => hay.includes(w.slice(0, Math.min(w.length, 5))))) {
          continue;
        }
        const rawTitle = summary.title || result.title;
        const rawText = summary.extract || result.snippet || "Краткая справка для этой статьи не найдена.";
        const finalTitle = wikiLang !== activeLang ? await localizeGuideText(rawTitle, wikiLang) : rawTitle;
        const finalText = wikiLang !== activeLang ? await localizeGuideText(rawText, wikiLang) : rawText;
        return { title: finalTitle, text: finalText, rawTitle, rawText, rawLang: wikiLang, url: summary.content_urls?.desktop?.page || `https://${wikiLang}.wikipedia.org/wiki/${encodeURIComponent(result.title.replace(/ /g, "_"))}` };
      } catch {}
    }
    return null;
  }

  function handleRouteRequest(text) {
    const isRouteIntent = /(?:маршрут|пролож|постро(?:й|ить)|состав(?:ь|ить)\s+(?:путь|поездк)|как\s+(?:доехать|добраться|проехать)|пракладз|пабуд|даехаць|build\s+route|plan\s+route|directions\s+to|trasa|wyznacz|itin[eé]raire|route\s+(?:from|to))/i.test(text);
    if (!isRouteIntent || typeof buildings === "undefined") return false;
    if (/^(?:почему|зачем|когда|кем|кто|из чего)\b/i.test(text.trim()) && !/маршрут|пролож|доехать|добраться/i.test(text)) return false;
    const source = document.getElementById("route-origin");
    const places = buildings.map(place => {
      const trName = window.__belarusI18n?.translateTextSync?.(place.name) || "";
      const trTown = window.__belarusI18n?.translateTextSync?.(place.town) || "";
      return {
        id: place.id,
        keys: [place.name, place.town, trName, trTown].filter(Boolean).map(normalized)
      };
    });
    const matches = [];
    places.forEach(place => place.keys.forEach(key => {
      if (key.length < 3) return;
      const position = normalized(text).indexOf(key);
      if (position >= 0 && !matches.some(match => match.id === place.id || match.position === position)) matches.push({ id: place.id, position });
    }));
    matches.sort((a, b) => a.position - b.position);
    if (!matches.length) {
      addLocalizedAliceMessage("Назови города или места из раздела «Карта», например: «Построй маршрут Минск — Несвиж».", "", "", null, { autoSpeak: true });
      return true;
    }
    const requested = matches.slice(0, 2);
    if (requested.length >= 2) source.value = requested[0].id;
    else if (/от\s+моего|от\s+меня|мое местоположение|моё местоположение|my location/i.test(text)) source.value = "me";
    if (typeof routeStops !== "undefined") routeStops.splice(0, routeStops.length);
    if (typeof clearBuiltRoute === "function") clearBuiltRoute();
    if (typeof renderRouteStops === "function") renderRouteStops();
    const destination = requested.length >= 2 ? requested[1].id : requested[0].id;
    if (typeof addStop === "function") addStop(destination);
    document.getElementById("map-route")?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (typeof buildRoute === "function") buildRoute();
    const labels = requested.map(item => {
      const p = buildings.find(place => place.id === item.id);
      return (p && window.__belarusI18n?.translateTextSync?.(p.name)) || p?.name;
    }).filter(Boolean);
    const navLabel = typeof window.getPreferredMapProvider === "function" && window.getPreferredMapProvider() === "google"
      ? "Google Maps"
      : "Яндекс Карты";
    addLocalizedAliceMessage(labels.length > 1
      ? `Добавила маршрут «${labels[0]} — ${labels[1]}» на карту. Если карта готова, путь уже строится; иначе воспользуйся ссылкой на ${navLabel} в блоке маршрута.`
      : `Добавила «${labels[0]}» как пункт маршрута. Выбери начало пути в блоке карты и нажми «Построить маршрут».`, "", "", null, { autoSpeak: true });
    return true;
  }

  let pendingImagePrompt = "";
  let lastDiscussedPlace = null;
  async function answerPrompt(text) {
    const activeLang = getActiveSiteLang();
    const affirmative = /^(да|ага|конечно|хочу|давай|покажи|показывай|сгенерируй|генерируй|нарисуй|yes|sure|ok|tak|ja|oui|sí)(?:[!.?, ]|$)/i.test(text.trim());
    const negative = /^(нет|не надо|не хочу|отмена|потом|no|nope|nie|nein|non)[!.?, ]*$/i.test(text.trim());
    if (pendingImagePrompt && affirmative) {
      const request = pendingImagePrompt.request;
      const context = pendingImagePrompt.context;
      pendingImagePrompt = "";
      await createImage(request, context);
      return;
    }
    if (pendingImagePrompt && negative) {
      pendingImagePrompt = "";
      await addLocalizedAliceMessage("Хорошо, изображение не создаю.", "", "", null, { autoSpeak: true });
      return;
    }
    if (pendingImagePrompt) pendingImagePrompt = "";
    if (/(?:^|\s)(?:сгенерируй|генерируй|создай\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац|открытк)|сделай\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац|открытк)|нарисуй|изобрази|покажи\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац|открытк)|хочу\s+увидеть|намалюй|ствары\s+(?:мне\s+)?(?:фота|карцін|выяв|паштоўк)|згенеруй|draw|paint|sketch|generate\s+(?:an?\s+)?(?:image|picture|photo|postcard)|create\s+(?:an?\s+)?(?:image|picture|photo|postcard)|zeichne|dessine|narysuj)/i.test(text)) {
      pendingImagePrompt = "";
      await createImage(text, currentText);
      return;
    }
    if (/^(привет|здравствуй|добрый день|доброе утро|добрый вечер|как дела|кто ты)[!.? ]*$/i.test(text.trim())) {
      await addLocalizedAliceMessage(/как дела/i.test(text) ? "Неплохо. Карта на месте, исторические здания тоже." : "Привет! Могу ответить на вопросы, найти справку о месте, нарисовать открытку или помочь собрать маршрут по Беларуси.", "", "", null, { autoSpeak: true });
      return;
    }
    if (handleRouteRequest(text)) return;
    const normText = normalized(text);
    const matchedPlaces = typeof buildings === "undefined" ? [] : buildings.filter(place => {
      const trName = window.__belarusI18n?.translateTextSync?.(place.name) || "";
      const trTown = window.__belarusI18n?.translateTextSync?.(place.town) || "";
      const tokens = `${place.name} ${place.town || ""} ${trName} ${trTown}`
        .toLocaleLowerCase("ru-RU")
        .replace(/ё/g, "е")
        .split(/[\s—–-]+/)
        .filter(w => w.length >= 4 && !/^(замок|дворец|церковь|собор|костел|башня|улица|монастырь|поселок|город|комплекс|ансамбль|усадьба|вокзал|castle|palace|church|cathedral|tower)$/.test(w));
      return tokens.some(w => normText.includes(w.slice(0, Math.min(w.length, 5))));
    });
    const local = matchedPlaces[0] || null;
    if (local) {
      lastDiscussedPlace = local;
    }
    const activeContextPlace = local
      || (currentPlace && typeof buildings !== "undefined" ? buildings.find(b => b.id === currentPlace.id) : null)
      || lastDiscussedPlace;
    const lookupOnly = /^(?:найди|поищи|справк[ау]|википеди|дополнительная информация)(?=$|[^а-яёa-z0-9])/i.test(text.trim());
    const hasRuQuestionWord = /(?:^|[^а-яёa-z0-9])(?:почему|зачем|как|когда|кто|что|где|сколько|какой|какая|какие|какое|совет|стоит|лучше|легенд|посоветуй|подскажи|расскажи|чем)(?=$|[^а-яёa-z0-9])/i.test(text);
    const conversational = !lookupOnly && (activeLang !== "ru" || text.includes("?") || hasRuQuestionWord || !local);
    if (conversational && typeof window.askAliceWithGemini === "function") {
      const thinkPendingRu = "Думаю…";
      const thinkPendingText = activeLang === "pl"
        ? "Myślę…"
        : activeLang === "en"
          ? "Thinking…"
          : activeLang === "it"
            ? "Sto pensando…"
            : activeLang === "be"
              ? "Думаю…"
              : (translateRuStringSync(thinkPendingRu, activeLang) || thinkPendingRu);
      const thinkPendingRow = addChatMessage("alice", thinkPendingText, "", "", null, { pending: "thinking" });
      if (activeLang !== "ru" && thinkPendingText === thinkPendingRu) {
        localizeGuideText(thinkPendingRu).then((tr) => {
          const p = thinkPendingRow?.querySelector?.("p");
          if (p && thinkPendingRow.isConnected && getActiveSiteLang() === activeLang && tr) p.textContent = tr;
        }).catch(() => {});
      }
      try {
        const contextSources = matchedPlaces.length ? matchedPlaces.slice(0, 2) : (activeContextPlace ? [activeContextPlace] : []);
        const contextLines = contextSources.map(place => {
          const factBrief = String(place.fact || "").slice(0, 140);
          return `${place.name} (${place.town}): ${factBrief}`;
        });
        const contextualPrompt = contextLines.length
          ? `Контекст:\n${contextLines.join("\n")}\n\nВопрос: ${text}`
          : text;
        const reply = await window.askAliceWithGemini(contextualPrompt);
        thinkPendingRow?.remove();
        if (/хочешь.{0,60}(увидеть|посмотреть|картин|изображен)|хотела бы.{0,40}(показать|сгенерировать)/i.test(reply || "")) {
          pendingImagePrompt = { request: text, context: reply };
        }
        if (reply) {
          const replyLang = detectGuideMessageLanguage(reply, activeLang);
          const nowLang = getActiveSiteLang();
          let finalReply = reply;
          if (nowLang !== replyLang && (nowLang !== "ru" ? (!isCyrillicChatTarget(nowLang) && /[\u0400-\u04FF]/.test(reply)) || (nowLang === "be" && replyLang === "ru") : false)) {
            const localized = await localizeGuideText(reply, replyLang);
            if (localized && isValidChatTranslation(reply, localized, nowLang, replyLang)) {
              finalReply = localized;
            }
          }
          const createdRow = addChatMessage("alice", finalReply, "", "", null, {
            autoSpeak: true,
            origText: reply,
            origLang: replyLang,
            ...(replyLang === "ru" ? { ruText: reply } : {}),
          });
          if (createdRow && nowLang !== replyLang && finalReply !== reply) {
            createdRow._chatTranslations[replyLang] = reply;
            createdRow._chatTranslations[nowLang] = finalReply;
            createdRow.dataset.translatedLang = nowLang;
          }
        } else {
          await addLocalizedAliceMessage("Не получилось подготовить ответ. Попробуй переформулировать.", "", "", null, { autoSpeak: true });
        }
        return;
      } catch (error) {
        thinkPendingRow?.remove();
        if (activeContextPlace && !lookupOnly) {
          await addLocalizedAliceMessage(`${activeContextPlace.name} (${activeContextPlace.town}): ${activeContextPlace.fact} ${placeStories?.[activeContextPlace.id] || activeContextPlace.magic || ""}`.trim(), "", "", null, { autoSpeak: true });
          return;
        }
        if (!local && !/расскажи|найди|поищи/i.test(text)) {
          await addLocalizedAliceMessage(error.message || "Не удалось связаться с сервисом Алисы. Попробуй ещё раз чуть позже.");
          return;
        }
      }
    }
    const query = local ? `${local.name} ${local.town}` : text.replace(/^(расскажи|найди|поищи|что ты знаешь|что интересного|дай информацию|дополнительная информация)\s*(об|про|о|по)?\s*/i, "").trim();
    if (!local && isGenericQuestionQuery(query)) {
      if (activeContextPlace) {
        await addLocalizedAliceMessage(`${activeContextPlace.name} (${activeContextPlace.town}): ${activeContextPlace.fact} ${placeStories?.[activeContextPlace.id] || activeContextPlace.magic || ""}`.trim(), "", "", null, { autoSpeak: true });
      } else {
        await addLocalizedAliceMessage("Уточни, пожалуйста, о каком именно памятнике или городе Беларуси ты спрашиваешь — например, «Сколько башен у Мирского замка?».", "", "", null, { autoSpeak: true });
      }
      return;
    }
    const searchPendingRu = "Ищу справку в интернете…";
    const searchPendingText = getLocalizedPendingText("search", activeLang);
    const searchPendingRow = addChatMessage("alice", searchPendingText, "", "", null, { pending: "search" });
    if (activeLang !== "ru" && searchPendingText === searchPendingRu) {
      localizeGuideText(searchPendingRu).then((tr) => {
        const p = searchPendingRow?.querySelector?.("p");
        if (p && searchPendingRow.isConnected && getActiveSiteLang() === activeLang && tr) p.textContent = tr;
      }).catch(() => {});
    }
    try {
      const result = await findPlaceInfo(query);
      searchPendingRow?.remove();
      if (result) {
        const combinedFinal = `${result.title}. ${result.text}`;
        const combinedRaw = `${result.rawTitle || result.title}. ${result.rawText || result.text}`;
        const wikiLang = result.rawLang || detectGuideMessageLanguage(combinedRaw, activeLang);
        addChatMessage("alice", combinedFinal, result.url, "", null, {
          autoSpeak: true,
          origText: combinedRaw,
          origLang: wikiLang,
          ...(wikiLang === "ru" ? { ruText: combinedRaw } : {}),
        });
      } else if (local) await addLocalizedAliceMessage(`${local.name} — ${local.fact} ${local.magic || ""}`.trim(), "", "", null, { autoSpeak: true });
      else if (activeContextPlace) await addLocalizedAliceMessage(`${activeContextPlace.name} — ${activeContextPlace.fact} ${placeStories?.[activeContextPlace.id] || activeContextPlace.magic || ""}`.trim(), "", "", null, { autoSpeak: true });
      else await addLocalizedAliceMessage("Не нашла подходящую статью. Попробуй указать название места точнее.", "", "", null, { autoSpeak: true });
    } catch (error) {
      searchPendingRow?.remove();
      if (local) await addLocalizedAliceMessage(`${local.name} — ${local.fact} ${local.magic || ""}`.trim(), "", "", null, { autoSpeak: true });
      else await addLocalizedAliceMessage("Не удалось связаться с онлайн-справочником. Проверь интернет и попробуй ещё раз.");
    }
  }
  async function runLockedChatTask(fn) {
    if (isSendingChat) return;
    isSendingChat = true;
    if (chatInput) chatInput.disabled = true;
    if (chatSubmit) chatSubmit.disabled = true;
    try {
      await fn();
    } finally {
      isSendingChat = false;
      if (chatInput) chatInput.disabled = false;
      if (chatSubmit) chatSubmit.disabled = false;
      if (panel && !panel.hidden) chatInput?.focus();
    }
  }

  chatForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (isSendingChat) return;
    const text = chatInput.value.trim();
    if (!text) return;
    const detectedLang = detectGuideMessageLanguage(text, getActiveSiteLang());
    addChatMessage("user", text, "", "", null, {
      origText: text,
      origLang: detectedLang,
      ...(detectedLang === "ru" ? { ruText: text } : {}),
    });
    chatInput.value = "";
    runLockedChatTask(() => answerPrompt(text));
  });

  const POSTCARD_STYLES = [
    { id: "real", label: "Как в жизни", icon: "📷", suffix: "реалистичная фотография без искажений" },
    { id: "instant", label: "Золотой час", icon: "✨", suffix: "золотой час и тёплый солнечный свет" },
    { id: "sunset", label: "Закат", icon: "🌅", suffix: "на золотом закате, тёплый вечерний свет" },
    { id: "winter", label: "Зима и снег", icon: "❄️", suffix: "зимой в пушистом снегу, морозное небо" },
    { id: "mist", label: "Утренний туман", icon: "🌫", suffix: "на рассвете в лёгком утреннем тумане" },
    { id: "night", label: "Сумерки и ночь", icon: "🌙", suffix: "в синий час и мягкой вечерней подсветке" },
  ];

  const ARCHIVE_POSTCARD_STYLE = {
    id: "archive",
    label: "Историческая",
    icon: "🕰",
    meta: "Отдельный архивный стиль · снимок прошлого века",
    suffix: "подлинный архивный снимок прошлого века",
  };

  const ALL_POSTCARD_STYLES = [...POSTCARD_STYLES, ARCHIVE_POSTCARD_STYLE];

  const MODERN_ANGLE_LABELS = [
    "1 · Классика",
    "2 · Другой вид",
    "3 · Деталь / угол",
  ];

  const ARCHIVE_TONE_LABELS = [
    "Оригинал архива",
    "Тёплая сепия",
    "Ч/б гравюра",
  ];

  const POSTCARD_ASSET_VER = "20261230a";

  const KNOWN_PLACE_IDS = new Set([
    "mir", "nesvizh", "lida", "grodno", "kolozha", "torhovaya", "gervyaty", "kossovo", "ruzhany", "kamenets",
    "brest", "polotsk", "euphrosyne", "minsk", "troitskoye", "gomel", "krasnybereg", "zhilichi", "vitebsk-station", "novogrudok",
  ]);

  function resolvePostcardPlaceId(rawId, placeName) {
    const cleanId = String(rawId || "").trim().toLowerCase();
    if (KNOWN_PLACE_IDS.has(cleanId)) return cleanId;
    if (typeof buildings !== "undefined" && Array.isArray(buildings)) {
      const target = String(placeName || "").toLocaleLowerCase("ru-RU").replace(/ё/g, "е").trim();
      const matched = buildings.find((b) => {
        const bn = String(b.name || "").toLocaleLowerCase("ru-RU").replace(/ё/g, "е");
        return target && (bn === target || bn.includes(target) || target.includes(bn));
      });
      if (matched && KNOWN_PLACE_IDS.has(matched.id)) return matched.id;
    }
    return "mir";
  }

  function getPostcardVariantUrl(placeId, styleId, variant) {
    return `postcards/${encodeURIComponent(placeId)}/${encodeURIComponent(styleId)}-${variant}.jpg?v=${POSTCARD_ASSET_VER}`;
  }

  const postcardPicker = document.createElement("div");
  postcardPicker.id = "guide-postcard-picker";
  postcardPicker.className = "guide-postcard-picker";
  postcardPicker.hidden = true;
  postcardPicker.setAttribute("role", "dialog");
  postcardPicker.setAttribute("aria-modal", "true");
  setLocalizedControl(postcardPicker, { ruAria: "Открытка — выбор стиля, ракурса и подписи" });

  const pickerCard = document.createElement("div");
  pickerCard.className = "guide-postcard-card";

  const pickerHead = document.createElement("div");
  pickerHead.className = "guide-postcard-head";
  const pickerTitleWrap = document.createElement("div");
  pickerTitleWrap.className = "guide-postcard-title-wrap";
  const pickerEyebrow = document.createElement("span");
  pickerEyebrow.className = "guide-postcard-eyebrow";
  setLocalizedControl(pickerEyebrow, { ruLabel: "Коллекционная открытка · 3 ракурса" });
  const pickerTitle = document.createElement("strong");
  setLocalizedControl(pickerTitle, { ruLabel: "Открытка" });
  pickerTitleWrap.append(pickerEyebrow, pickerTitle);
  const pickerClose = document.createElement("button");
  pickerClose.type = "button";
  pickerClose.className = "guide-postcard-close";
  setLocalizedControl(pickerClose, { ruAria: "Закрыть открытку" });
  pickerClose.textContent = "×";
  pickerHead.append(pickerTitleWrap, pickerClose);

  const previewCol = document.createElement("div");
  previewCol.className = "gp-col-preview";
  const previewWrap = document.createElement("div");
  previewWrap.className = "guide-postcard-preview-wrap";
  const previewCanvas = document.createElement("canvas");
  previewCanvas.className = "guide-postcard-canvas";
  previewCanvas.width = 800;
  previewCanvas.height = 600;
  previewWrap.append(previewCanvas);

  const captionBox = document.createElement("div");
  captionBox.className = "guide-postcard-caption-box";
  const captionLabel = document.createElement("label");
  captionLabel.htmlFor = "guide-postcard-caption-input";
  setLocalizedControl(captionLabel, { ruLabel: "Подпись на открытке" });
  const captionInput = document.createElement("input");
  captionInput.type = "text";
  captionInput.id = "guide-postcard-caption-input";
  captionInput.className = "guide-postcard-caption-input";
  captionInput.maxLength = 64;
  captionInput.autocomplete = "off";
  captionInput.placeholder = "Например: Привет из Беларуси · 2026";
  captionBox.append(captionLabel, captionInput);

  const actionsRow = document.createElement("div");
  actionsRow.className = "guide-postcard-actions";
  const downloadBtn = document.createElement("button");
  downloadBtn.type = "button";
  downloadBtn.className = "guide-postcard-download";
  setLocalizedControl(downloadBtn, { ruLabel: "⬇ Скачать открытку" });
  const sendBtn = document.createElement("button");
  sendBtn.type = "button";
  sendBtn.className = "guide-postcard-send";
  setLocalizedControl(sendBtn, { ruLabel: "Показать в чате" });
  actionsRow.append(downloadBtn, sendBtn);
  previewCol.append(previewWrap, captionBox, actionsRow);

  const controlsCol = document.createElement("div");
  controlsCol.className = "gp-col-controls";

  const stylesSectionLabel = document.createElement("p");
  stylesSectionLabel.className = "guide-postcard-section-label";
  setLocalizedControl(stylesSectionLabel, { ruLabel: "Атмосфера и свет" });

  const stylesRow = document.createElement("div");
  stylesRow.className = "guide-postcard-styles";

  const archiveSection = document.createElement("div");
  archiveSection.className = "guide-postcard-archive-row";
  const archiveBtn = document.createElement("button");
  archiveBtn.type = "button";
  archiveBtn.className = "guide-postcard-style guide-postcard-style--archive";
  const archiveIcon = document.createElement("span");
  archiveIcon.className = "gp-archive-icon";
  archiveIcon.setAttribute("aria-hidden", "true");
  archiveIcon.textContent = ARCHIVE_POSTCARD_STYLE.icon;
  const archiveText = document.createElement("span");
  archiveText.className = "gp-archive-text";
  const archiveLabelEl = document.createElement("b");
  setLocalizedControl(archiveLabelEl, { ruLabel: "Историческая открытка" });
  const archiveSubEl = document.createElement("small");
  setLocalizedControl(archiveSubEl, { ruLabel: "Подлинное старое фото · отдельный стиль" });
  archiveText.append(archiveLabelEl, archiveSubEl);
  const archiveBadge = document.createElement("span");
  archiveBadge.className = "gp-archive-kicker";
  setLocalizedControl(archiveBadge, { ruLabel: "Архив" });
  archiveBtn.append(archiveIcon, archiveText, archiveBadge);
  archiveSection.append(archiveBtn);

  const variantsLabel = document.createElement("p");
  variantsLabel.className = "guide-postcard-variants-label";
  setLocalizedControl(variantsLabel, { ruLabel: "Ракурс (3 разных фото)" });

  const variantsRow = document.createElement("div");
  variantsRow.className = "guide-postcard-variants";

  const hintEl = document.createElement("p");
  hintEl.className = "guide-postcard-hint";
  setLocalizedControl(hintEl, { ruLabel: "В каждом стиле — 3 разных ракурса места. Стрелки ← → переключают фото, Esc закрывает окно." });

  controlsCol.append(
    stylesSectionLabel,
    stylesRow,
    archiveSection,
    variantsLabel,
    variantsRow,
    hintEl
  );

  pickerCard.append(pickerHead, previewCol, controlsCol);
  postcardPicker.append(pickerCard);
  document.body.append(postcardPicker);

  let pickerPlace = null;
  let activePostcardStyle = POSTCARD_STYLES[0].id;
  let activePostcardVariant = 1;
  let loadedPreviewImg = null;
  let previewRenderSeq = 0;

  function drawPostcardCanvas() {
    const ctx = previewCanvas.getContext("2d");
    if (!ctx) return;
    const w = previewCanvas.width;
    const h = previewCanvas.height;
    const isArchive = activePostcardStyle === ARCHIVE_POSTCARD_STYLE.id;

    ctx.fillStyle = isArchive ? "#21160d" : "#1f150c";
    ctx.fillRect(0, 0, w, h);

    if (loadedPreviewImg && loadedPreviewImg.naturalWidth > 0) {
      const scale = Math.max(w / loadedPreviewImg.naturalWidth, h / loadedPreviewImg.naturalHeight);
      const dw = loadedPreviewImg.naturalWidth * scale;
      const dh = loadedPreviewImg.naturalHeight * scale;
      ctx.drawImage(loadedPreviewImg, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }

    // Museum-editorial postcard border (warm ivory outer + hairline bronze inner)
    ctx.strokeStyle = isArchive ? "rgba(244, 232, 206, 0.94)" : "rgba(255, 251, 242, 0.94)";
    ctx.lineWidth = 14;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.strokeStyle = isArchive ? "rgba(116, 76, 38, 0.62)" : "rgba(118, 72, 30, 0.36)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Subtle vintage postage mark for Historical Archive style
    if (isArchive) {
      ctx.save();
      ctx.translate(w - 78, 56);
      ctx.fillStyle = "rgba(249, 240, 218, 0.92)";
      ctx.strokeStyle = "rgba(104, 62, 26, 0.68)";
      ctx.lineWidth = 1.4;
      ctx.fillRect(-38, -22, 76, 44);
      ctx.strokeRect(-34, -18, 68, 36);
      ctx.fillStyle = "#5c3416";
      ctx.font = "bold 10px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("АРХИВ", 0, -5);
      ctx.font = "9px Georgia, serif";
      ctx.fillStyle = "#7c5230";
      ctx.fillText("БЕЛАРУСЬ", 0, 9);
      ctx.restore();
    }

    // Subtle bottom gradient scrim for legible editorial typography
    const userCaption = String(captionInput.value || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 64);
    const placeLine = pickerPlace ? `${pickerPlace.name}${pickerPlace.town ? ` · ${pickerPlace.town}` : ""}` : "Архитектура Беларуси";
    const scrim = ctx.createLinearGradient(0, h - 142, 0, h - 14);
    scrim.addColorStop(0, "rgba(18, 10, 4, 0)");
    scrim.addColorStop(0.55, "rgba(18, 10, 4, 0.4)");
    scrim.addColorStop(1, "rgba(18, 10, 4, 0.82)");
    ctx.fillStyle = scrim;
    ctx.fillRect(20, h - 142, w - 40, 122);

    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    if (userCaption) {
      ctx.font = "600 28px Georgia, serif";
      ctx.fillStyle = "#fff8e8";
      ctx.fillText(userCaption, w / 2, h - 56, w - 88);
      ctx.font = "12px Georgia, serif";
      ctx.fillStyle = "rgba(238, 212, 162, 0.94)";
      ctx.fillText(placeLine.slice(0, 60).toUpperCase(), w / 2, h - 30, w - 88);
    } else {
      ctx.font = "600 24px Georgia, serif";
      ctx.fillStyle = "#fff8e8";
      ctx.fillText(placeLine.slice(0, 56), w / 2, h - 48, w - 88);
      ctx.font = "11px Georgia, serif";
      ctx.fillStyle = "rgba(238, 212, 162, 0.9)";
      const subText = isArchive ? "ИСТОРИЧЕСКИЙ АРХИВ · БЕЛАРУСЬ" : "ПУТЕВОДИТЕЛЬ ПО БЕЛАРУСИ";
      ctx.fillText(subText, w / 2, h - 28, w - 88);
    }
  }

  function loadPostcardPreviewImage() {
    if (!pickerPlace) return;
    const seq = ++previewRenderSeq;
    const primaryUrl = getPostcardVariantUrl(pickerPlace.id, activePostcardStyle, activePostcardVariant);
    const fallbackUrl = activePostcardStyle === ARCHIVE_POSTCARD_STYLE.id
      ? `archive/${encodeURIComponent(pickerPlace.id)}.jpg`
      : getPostcardVariantUrl(pickerPlace.id, "real", activePostcardVariant);
    previewCanvas.classList.add("is-swapping");
    const im = new Image();
    im.crossOrigin = "anonymous";
    let triedFallback = false;
    im.onload = () => {
      if (seq !== previewRenderSeq) return;
      loadedPreviewImg = im;
      drawPostcardCanvas();
      previewCanvas.classList.remove("is-swapping");
    };
    im.onerror = () => {
      if (seq !== previewRenderSeq) return;
      if (triedFallback || primaryUrl === fallbackUrl) {
        previewCanvas.classList.remove("is-swapping");
        return;
      }
      triedFallback = true;
      im.src = fallbackUrl;
    };
    im.src = primaryUrl;
  }

  const styleButtons = new Map();
  POSTCARD_STYLES.forEach((style) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "guide-postcard-style";
    const ic = document.createElement("span");
    ic.className = "gp-style-icon";
    ic.setAttribute("aria-hidden", "true");
    ic.textContent = style.icon;
    const lb = document.createElement("span");
    setLocalizedControl(lb, { ruLabel: style.label });
    btn.append(ic, lb);
    btn.addEventListener("click", () => {
      activePostcardStyle = style.id;
      syncPostcardPickerSelection();
    });
    styleButtons.set(style.id, btn);
    stylesRow.append(btn);
  });

  archiveBtn.addEventListener("click", () => {
    activePostcardStyle = ARCHIVE_POSTCARD_STYLE.id;
    activePostcardVariant = 1;
    syncPostcardPickerSelection();
  });
  styleButtons.set(ARCHIVE_POSTCARD_STYLE.id, archiveBtn);

  function renderPostcardVariants() {
    variantsRow.replaceChildren();
    if (!pickerPlace) return;
    const isArchive = activePostcardStyle === ARCHIVE_POSTCARD_STYLE.id;
    const labels = isArchive ? ARCHIVE_TONE_LABELS : MODERN_ANGLE_LABELS;
    setLocalizedControl(variantsLabel, {
      ruLabel: isArchive ? "Обработка архива (3 тона)" : "Ракурс (3 разных фотографии)",
    });

    for (const v of [1, 2, 3]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `guide-postcard-var${v === activePostcardVariant ? " is-active" : ""}`;
      btn.setAttribute("aria-pressed", String(v === activePostcardVariant));
      const imgWrap = document.createElement("div");
      imgWrap.className = "guide-postcard-var-img-wrap";
      const img = document.createElement("img");
      img.src = getPostcardVariantUrl(pickerPlace.id, activePostcardStyle, v);
      img.alt = `${pickerPlace.name} — ${labels[v - 1]}`;
      img.loading = "eager";
      img.decoding = "async";
      img.referrerPolicy = "no-referrer";
      let triedThumbFallback = false;
      img.onerror = () => {
        if (triedThumbFallback) return;
        const fb = isArchive
          ? `archive/${encodeURIComponent(pickerPlace.id)}.jpg`
          : getPostcardVariantUrl(pickerPlace.id, "real", v);
        if (activePostcardStyle === "real" && !isArchive) return;
        triedThumbFallback = true;
        img.src = fb;
      };
      imgWrap.append(img);
      const label = document.createElement("span");
      label.textContent = labels[v - 1];
      btn.append(imgWrap, label);
      btn.addEventListener("click", () => {
        activePostcardVariant = v;
        syncPostcardPickerSelection();
      });
      variantsRow.append(btn);
    }
  }

  function syncPostcardPickerSelection() {
    const isArchive = activePostcardStyle === ARCHIVE_POSTCARD_STYLE.id;
    pickerCard.classList.toggle("is-archive-mode", isArchive);
    styleButtons.forEach((btn, id) => {
      const active = id === activePostcardStyle;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
    renderPostcardVariants();
    loadPostcardPreviewImage();
    if ((window.__belarusI18n?.getLanguage?.() || "ru") !== "ru") {
      window.__belarusI18n?.scheduleTranslate?.(20);
    }
  }

  function closePostcardPicker() {
    postcardPicker.hidden = true;
    pickerPlace = null;
  }

  document.addEventListener("keydown", (event) => {
    if (postcardPicker.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      event.stopPropagation();
      closePostcardPicker();
      return;
    }
    if (document.activeElement === captionInput) return;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      activePostcardVariant = activePostcardVariant === 3 ? 1 : activePostcardVariant + 1;
      syncPostcardPickerSelection();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      activePostcardVariant = activePostcardVariant === 1 ? 3 : activePostcardVariant - 1;
      syncPostcardPickerSelection();
    }
  });

  captionInput.addEventListener("input", () => {
    drawPostcardCanvas();
  });

  downloadBtn.addEventListener("click", () => {
    if (!pickerPlace) return;
    drawPostcardCanvas();
    try {
      const dataUrl = previewCanvas.toDataURL("image/jpeg", 0.92);
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `postcard-${pickerPlace.id}-${activePostcardStyle}-${activePostcardVariant}.jpg`;
      document.body.append(a);
      a.click();
      a.remove();
    } catch {}
  });

  sendBtn.addEventListener("click", async () => {
    if (!pickerPlace) return;
    const targetPlace = pickerPlace;
    const styleObj = ALL_POSTCARD_STYLES.find((s) => s.id === activePostcardStyle) || POSTCARD_STYLES[0];
    const isArchive = styleObj.id === ARCHIVE_POSTCARD_STYLE.id;
    const variantLabel = isArchive
      ? (ARCHIVE_TONE_LABELS[activePostcardVariant - 1] || `тон ${activePostcardVariant}`)
      : (MODERN_ANGLE_LABELS[activePostcardVariant - 1] || `ракурс ${activePostcardVariant}`);
    const cleanCaption = String(captionInput.value || "").replace(/[\r\n\t]+/g, " ").trim().slice(0, 64);
    drawPostcardCanvas();
    let dataUrl = "";
    try {
      dataUrl = previewCanvas.toDataURL("image/jpeg", 0.9);
    } catch {}
    closePostcardPicker();
    setExpanded(true);
    const artwork = document.getElementById("bison-artwork-image");
    if (artwork && dataUrl) {
      artwork.src = dataUrl;
      artwork.hidden = false;
      document.getElementById("bison-artwork")?.classList.add("has-image");
    }
    const labelText = `Открытка: ${targetPlace.name} (${styleObj.label} · ${variantLabel})${cleanCaption ? ` — «${cleanCaption}»` : ""}`;
    const localizedLabel = await localizeGuideText(labelText);
    addChatMessage("alice", localizedLabel, "", dataUrl || getPostcardVariantUrl(targetPlace.id, styleObj.id, activePostcardVariant), {
      request: labelText,
      modelUsed: `${styleObj.label} · ${variantLabel}`,
      usedReferencePhoto: true,
    }, {
      autoSpeak: false,
      origText: labelText,
      origLang: "ru",
      ruText: labelText,
    });
  });

  pickerClose.addEventListener("click", closePostcardPicker);
  postcardPicker.addEventListener("click", (event) => {
    if (event.target === postcardPicker) closePostcardPicker();
  });

  function openPostcardPicker(placeName, placeTown, _anchorEl = null, placeId = "") {
    const resolvedId = resolvePostcardPlaceId(placeId, placeName);
    pickerPlace = {
      id: resolvedId,
      name: placeName || "Памятник Беларуси",
      town: placeTown || "",
    };
    activePostcardStyle = POSTCARD_STYLES[0].id;
    activePostcardVariant = 1;
    captionInput.value = "";
    setLocalizedControl(pickerTitle, { ruLabel: pickerPlace.name });
    refreshAllLocalizedControls();
    postcardPicker.hidden = false;
    syncPostcardPickerSelection();
    window.__belarusI18n?.scheduleTranslate?.(20);
  }
  window.openAlicePostcardForPlace = openPostcardPicker;

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const postcardBtn = target.closest(".place-postcard");
    if (postcardBtn) {
      event.preventDefault();
      const pid = postcardBtn.getAttribute("data-postcard") || postcardBtn.closest(".place")?.id || "";
      const name = postcardBtn.getAttribute("data-place-name") || postcardBtn.closest(".place")?.querySelector("h3")?.textContent || "";
      const town = postcardBtn.getAttribute("data-place-town") || "";
      openPostcardPicker(name.trim(), town.trim(), postcardBtn, pid);
    }
  });

  welcomeAudio.addEventListener("play", () => { if (listen) setListenUi("Ⅱ ", "Пауза"); });
  welcomeAudio.addEventListener("pause", () => { if (listen && !currentPlace) setListenUi("▶ ", "Послушать рассказ"); });
  welcomeAudio.addEventListener("ended", () => { if (listen) setListenUi("▶ ", "Послушать рассказ"); });
  let listenSeq = 0;
  listen?.addEventListener("click", async () => {
    window.jarvisVoice?.unlock?.();
    resetActiveChatSpeakButton();
    const activeLang = getActiveSiteLang();
    welcomeAudio.pause();
    welcomeAudio.currentTime = 0;
    if (window.jarvisVoice?.isPlaying() || listen.dataset.preparing === "1") {
      listenSeq += 1;
      delete listen.dataset.preparing;
      window.jarvisVoice?.stop?.();
      setSpeaking(false);
      setListenUi("▶ ", "Послушать рассказ");
      return;
    }
    const mySeq = ++listenSeq;
    const rawSpeech = (message?.textContent || currentText || "").trim();
    let textToSpeak = rawSpeech;
    if (activeLang !== "ru" && rawSpeech === currentText.trim()) {
      listen.dataset.preparing = "1";
      setListenUi("⏳ ", "Голос…");
      textToSpeak = await localizeGuideText(rawSpeech);
      delete listen.dataset.preparing;
      if (mySeq !== listenSeq) return;
    }
    window.jarvisVoice?.speak(
      textToSpeak,
      (state) => {
        if (state === "loading") setListenUi("⏳ ", "Голос…");
        if (state === "playing") {
          if (currentPlace) setSpeaking(true);
          setListenUi("■ ", "Остановить");
        }
        if (state === "ended" || state === "error" || state === "stopped") {
          setSpeaking(false);
          setListenUi("▶ ", "Послушать рассказ");
        }
      },
      "alice"
    );
  });
})();
