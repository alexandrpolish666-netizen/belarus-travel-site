(() => {
  const panel = document.getElementById("guide-panel");
  const toggle = document.getElementById("guide-toggle");
  const collapse = document.getElementById("guide-collapse");
  const message = document.getElementById("guide-message");
  const listen = document.getElementById("guide-listen");
  const avatarUrl = "alisa-avatar.jpg";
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

  async function localizeGuideText(ruText) {
    const clean = String(ruText || "").trim();
    const lang = getActiveSiteLang();
    if (!clean || lang === "ru") return clean;
    try {
      if (typeof window.__belarusI18n?.translateTextAsync === "function") {
        return await window.__belarusI18n.translateTextAsync(clean, lang);
      }
      const sync = window.__belarusI18n?.translateTextSync?.(clean, lang);
      if (sync) return sync;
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
  function applyLocalizedControl(el, rec) {
    if (!el || !el.isConnected || !rec) return;
    const lang = getActiveSiteLang();
    const resolveSync = (ru) => {
      if (ru == null) return "";
      if (lang === "ru") return ru;
      return translateRuStringSync(ru, lang) || ru;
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
        if (s && !translateRuStringSync(s, lang)) missing.push(s);
      }
      if (missing.length) {
        window.__belarusI18n.translateTextsAsync(missing, lang).then(() => {
          if (getActiveSiteLang() !== lang || localizedControls.get(el) !== rec || !el.isConnected) return;
          if (rec.ruLabel !== undefined && rec.ruLabel !== null) {
            el.textContent = (rec.prefix || "") + (translateRuStringSync(rec.ruLabel, lang) || rec.ruLabel);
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
  if (collapse) {
    collapse.textContent = "−";
    setLocalizedControl(collapse, { ruAria: "Свернуть гида" });
  }

  function makePortrait(className, alt) {
    const image = document.createElement("img");
    image.className = className;
    image.src = avatarUrl;
    image.alt = alt;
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
    const introSync = QUOTE_INTRO_BY_LANG[lang] || QUOTE_INTRO_BY_LANG[baseLang] || syncPart("Я сейчас изучаю");
    const nameSync = syncPart(name);
    const townSync = syncPart(town);
    const factSync = syncPart(fact);
    const immediateText = formatQuote(
      introSync || "Я сейчас изучаю",
      nameSync || name,
      townSync || town,
      factSync || fact,
    );
    if (cardQuote) cardQuote.textContent = immediateText;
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
          const nextText = formatQuote(
            QUOTE_INTRO_BY_LANG[lang] || QUOTE_INTRO_BY_LANG[baseLang] || syncPart("Я сейчас изучаю") || "Я сейчас изучаю",
            syncPart(name) || name,
            syncPart(town) || town,
            syncPart(fact) || fact,
          );
          if (cardQuote) cardQuote.textContent = nextText;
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
    if (btn) setLocalizedControl(btn, { prefix, ruLabel });
  }
  function resetActiveChatSpeakButton() {
    if (!activeChatSpeakBtn) return;
    activeChatSpeakBtn.classList.remove("is-speaking");
    setChatSpeakUi(activeChatSpeakBtn, "🔊 ", "Озвучить");
    activeChatSpeakBtn = null;
  }

  function speakChatReply(text, speakBtn = null, { toggleIfSame = true } = {}) {
    window.jarvisVoice?.unlock?.();
    const domText = speakBtn?.closest?.(".guide-chat-message")?.querySelector("p")?.textContent?.trim() || "";
    const activeLang = getActiveSiteLang();
    let clean = domText || String(text || "").trim();
    if (!clean || typeof window.jarvisVoice?.speak !== "function") return;
    if (activeLang !== "ru") {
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

    const switchPuterBtn = document.createElement("button");
    switchPuterBtn.type = "button";
    switchPuterBtn.className = "guide-puter-switch";
    switchPuterBtn.id = "guide-puter-switch";
    const syncPuterBtnUi = (busy = false) => {
      const label = busy
        ? "Открываю Puter…"
        : (window.puter?.auth?.isSignedIn?.() ? "Сменить Puter" : "Войти в Puter");
      setLocalizedControl(switchPuterBtn, {
        ruLabel: label,
        ruTitle: "Войти или сменить аккаунт Puter (для моделей Qwen / FLUX Puter)",
      });
    };
    switchPuterBtn.addEventListener("click", async () => {
      if (typeof window.switchPuterAccountForBrowser !== "function") {
        setMessage("Модуль Puter ещё загружается. Попробуй через секунду.");
        return;
      }
      switchPuterBtn.disabled = true;
      syncPuterBtnUi(true);
      try {
        const res = await window.switchPuterAccountForBrowser();
        if (res?.signedIn) {
          const accMsg = res.username
            ? `Подключён основной аккаунт Puter: ${res.username}. Доступны модели Qwen-Image и FLUX!`
            : "Аккаунт Puter успешно переключён и выбран основным!";
          addLocalizedAliceMessage(accMsg);
        } else {
          addLocalizedAliceMessage("Вход в Puter не завершён. Для первой генерации нужна регистрация в Puter.");
        }
      } catch {
        addLocalizedAliceMessage("Окно Puter было закрыто или заблокировано браузером. Разреши всплывающие окна для входа в Puter.");
      } finally {
        switchPuterBtn.disabled = false;
        syncPuterBtnUi(false);
      }
    });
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
        addLocalizedAliceMessage(`Подключён личный Cloudflare Worker (${res.url}). Как только лимит Puter восстановится, я автоматически верну основной аккаунт!`);
      }
    });

    const ecoSwitchBtn = document.createElement("button");
    ecoSwitchBtn.type = "button";
    ecoSwitchBtn.className = "guide-eco-switch";
    ecoSwitchBtn.id = "guide-eco-switch";
    const syncEcoSwitchUi = () => {
      const mode = typeof window.getAliceDrawEngineMode === "function" ? window.getAliceDrawEngineMode() : "puter";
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
      const curMode = typeof window.getAliceDrawEngineMode === "function" ? window.getAliceDrawEngineMode() : "puter";
      const currentlyWeak = curMode === "weak_free" || Boolean(window.getAliceLightweightMode?.());
      if (!currentlyWeak && !window.puter?.auth?.isSignedIn?.()) {
        addLocalizedAliceMessage(
          "Сначала нужно зарегистрироваться или войти в Puter при первой генерации. Слабые бесплатные модели включаются временно, если кончились лимиты Puter и Cloudflare.",
        );
        return;
      }
      const next = !currentlyWeak;
      window.setAliceLightweightMode?.(next);
      try {
        window.localStorage?.setItem?.("alice_draw_engine_mode_v1", next ? "weak_free" : "puter");
      } catch {}
      syncEcoSwitchUi();
      addLocalizedAliceMessage(
        next
          ? "Включены временные слабые бесплатные модели (без Cloudflare). Когда лимит Puter или Cloudflare обновится, движок вернётся автоматически."
          : "Переключено обратно на основной режим Puter.",
      );
    });

    const engineMenu = document.createElement("details");
    engineMenu.className = "guide-engine-menu";
    const engineSummary = document.createElement("summary");
    engineSummary.className = "guide-engine-toggle";
    const engineList = document.createElement("div");
    engineList.className = "guide-engine-list";
    engineList.append(switchPuterBtn, cfSwitchBtn, ecoSwitchBtn);
    engineMenu.append(engineSummary, engineList);
    actionsRow.append(engineMenu);
    syncPuterBtnUi(false);
    syncCfSwitchUi();
    syncEcoSwitchUi();
    setLocalizedControl(engineSummary, {
      prefix: "⚙ ",
      ruLabel: "ИИ",
      ruTitle: "Выбор сервиса ИИ (Puter, Cloudflare, слабые модели)",
    });
  }

  const chat = document.createElement("section");
  chat.className = "guide-chat";
  chat.innerHTML = '<div class="guide-chat-log" role="log" aria-live="polite" aria-relevant="additions"></div><form class="guide-chat-form"><label class="visually-hidden" for="guide-chat-input">Сообщение Алисе</label><input id="guide-chat-input" name="message" maxlength="300" autocomplete="off" placeholder="Например: маршрут Минск — Несвиж" required><button type="submit">Отправить</button></form>';
  panel?.append(chat);
  const chatLog = chat.querySelector(".guide-chat-log");
  const chatForm = chat.querySelector(".guide-chat-form");
  const chatInput = chat.querySelector("#guide-chat-input");
  const chatLabel = chat.querySelector("label[for='guide-chat-input']");
  const chatSubmit = chatForm?.querySelector("button[type='submit']");
  setLocalizedControl(chat, { ruAria: "Чат с Алисой" });
  setLocalizedControl(chatLabel, { ruLabel: "Сообщение Алисе" });
  setLocalizedControl(chatInput, { ruPlaceholder: "Например: маршрут Минск — Несвиж" });
  setLocalizedControl(chatSubmit, { ruLabel: "Отправить" });
  let isSendingChat = false;

  const scrollChatToBottom = () => {
    if (!chatLog) return;
    chatLog.scrollTop = chatLog.scrollHeight;
    requestAnimationFrame(() => {
      chatLog.scrollTop = chatLog.scrollHeight;
    });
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
      const source = document.createElement("a");
      source.href = link;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      setLocalizedControl(source, { prefix: "", ruLabel: "Источник: Википедия" });
      row.append(source);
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
        const currentMsgText = row._chatTranslations?.[getActiveSiteLang()] || body.textContent || text;
        speakChatReply(currentMsgText, speakBtn, { toggleIfSame: true });
      });

      if (options?.autoSpeak && window.jarvisVoice?.isEnabled?.("alice")) {
        speakChatReply(text, speakBtn, { toggleIfSame: false });
      }
    }
    chatLog.append(row);
    scrollChatToBottom();
    return row;
  }

  const GUIDE_FOREIGN_FOR_RU_RE = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0402-\u040F\u0452-\u045F\u0490-\u0491\u0530-\u05FF\u0600-\u06FF\u0900-\u097F\u0E00-\u0E7F\u10A0-\u10FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;

  function detectGuideMessageLanguage(text, fallbackLang = getActiveSiteLang()) {
    const str = String(text || "").trim();
    const fallback = String(fallbackLang || "ru").trim() || "ru";
    if (!str) return fallback;
    if (/[ўЎ]/.test(str)) return "be";
    if (/[єїґЄЇҐ]/.test(str)) return "uk";
    if (/[іІ]/.test(str)) return fallback.startsWith("uk") ? "uk" : "be";
    const cyrCount = (str.match(/[а-яА-ЯёЁ]/g) || []).length;
    const nonRuCount = (str.match(/[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0530-\u05FF\u0600-\u06FF\u0900-\u097F\u0E00-\u0E7F\u10A0-\u10FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/g) || []).length;
    if (cyrCount > 0 && cyrCount >= nonRuCount) {
      return ["be", "uk", "bg", "sr", "mk", "kk"].includes(fallback.split("-")[0]) ? fallback : "ru";
    }
    if (nonRuCount > 0) {
      return !["ru", "be", "uk", "bg", "sr", "mk", "kk"].includes(fallback.split("-")[0]) ? fallback : "auto";
    }
    return fallback;
  }

  function formatGuideImageMetaText(imageMeta, lang = getActiveSiteLang()) {
    const clean = String(lang || "ru").trim() || "ru";
    const base = clean.split("-")[0].toLowerCase();
    const rawModel = String(imageMeta?.modelUsed || "");
    const modelBase = rawModel ? rawModel : (clean === "ru" ? "ИИ Алисы" : (translateRuSync("ИИ Алисы", clean) || "Alice AI"));
    const engineWord = { ru: "Движок", be: "Рухавік", uk: "Рушій", pl: "Silnik", en: "Engine", it: "Motore", de: "Engine", fr: "Moteur", es: "Motor" }[base] || translateRuSync("Движок", clean) || "Engine";
    const photoWord = { ru: "по фото", be: "па фота", uk: "за фото", pl: "ze zdjęcia", en: "from photo", it: "da foto", de: "nach Foto", fr: "d'après photo", es: "según foto" }[base] || translateRuSync("по фото", clean) || "from photo";
    const secWord = ["ru", "be", "uk", "sr", "mk", "kk"].includes(base) ? "с" : "s";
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
    if (activeCode !== "ru" && initialGreetingRow._chatTranslations[activeCode]) {
      const p = initialGreetingRow.querySelector("p");
      if (p) p.textContent = initialGreetingRow._chatTranslations[activeCode];
    }
  }

  let chatTranslateGen = 0;
  async function translateAllChatMessages(targetLang = getActiveSiteLang()) {
    if (!chatLog) return;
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
        if (row.dataset.pending === "search") {
          const pPending = row.querySelector("p");
          if (pPending) {
            pPending.textContent = cleanLang === "ru"
              ? "Ищу справку в интернете…"
              : (translateRuSync("Ищу справку в интернете…", cleanLang) || pPending.textContent);
          }
        }
        continue;
      }
      const p = row.querySelector("p");
      if (!p) continue;
      row._chatTranslations = row._chatTranslations || {};

      if (row._chatTranslations[cleanLang]) {
        p.textContent = row._chatTranslations[cleanLang];
        continue;
      }

      const origText = row.dataset.origText || p.textContent || "";
      const origLang = row.dataset.origLang || detectGuideMessageLanguage(origText, "ru");
      if (cleanLang === origLang) {
        row._chatTranslations[cleanLang] = origText;
        p.textContent = origText;
        continue;
      }

      if (cleanLang === "ru" && origLang === "ru" && !GUIDE_FOREIGN_FOR_RU_RE.test(origText)) {
        row._chatTranslations["ru"] = origText;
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
        bucketsBySource.get(sourceLang).push({ row, p, sourceText });
      }
    }

    if (!bucketsBySource.size || !window.__belarusI18n?.translateTextsAsync) return;

    try {
      await Promise.all(
        Array.from(bucketsBySource.entries()).map(async ([srcLang, items]) => {
          const texts = items.map((it) => it.sourceText);
          const results = await window.__belarusI18n.translateTextsAsync(texts, cleanLang, { sourceLang: srcLang });
          if (thisGen !== chatTranslateGen) return;
          items.forEach((item, idx) => {
            const tr = results?.[idx];
            if (tr && tr.trim()) {
              item.row._chatTranslations[cleanLang] = tr;
              item.p.textContent = tr;
            }
          });
        }),
      );
    } catch (err) {
      console.warn("Failed to translate chat history:", err);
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
    const imgPendingText = activeLang === "pl"
      ? "Alicja dobiera scenę i tworzy obraz…"
      : activeLang === "en"
        ? "Alice is selecting scene and creating image…"
        : activeLang === "it"
          ? "Alice sceglie la scena e crea l'immagine…"
          : activeLang === "be"
            ? "Аліса падбірае сцэну і стварае выяву…"
            : "Алиса подбирает сцену и создаёт изображение…";
    addChatMessage("alice", imgPendingText, "", "", null, { pending: "image" });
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
              : doneText;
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
      const thinkPendingText = activeLang === "pl"
        ? "Myślę…"
        : activeLang === "en"
          ? "Thinking…"
          : activeLang === "it"
            ? "Sto pensando…"
            : activeLang === "be"
              ? "Думаю…"
              : "Думаю…";
      addChatMessage("alice", thinkPendingText, "", "", null, { pending: "thinking" });
      try {
        const contextSources = matchedPlaces.length ? matchedPlaces.slice(0, 3) : (activeContextPlace ? [activeContextPlace] : []);
        const contextLines = contextSources.map(place => `${place.name} (${place.town}): ${place.fact} ${placeStories?.[place.id] || place.magic || ""}`);
        const contextualPrompt = contextLines.length
          ? `Контекст памятников из каталога:\n${contextLines.join("\n")}\n\nВопрос пользователя: ${text}`
          : text;
        const reply = await window.askAliceWithGemini(contextualPrompt);
        chatLog.lastElementChild?.remove();
        if (/хочешь.{0,60}(увидеть|посмотреть|картин|изображен)|хотела бы.{0,40}(показать|сгенерировать)/i.test(reply || "")) {
          pendingImagePrompt = { request: text, context: reply };
        }
        if (reply) {
          let finalReply = reply;
          if (activeLang !== "ru" && /[\u0400-\u04FF]/.test(reply) && !["be", "uk", "bg", "sr", "mk", "kk"].includes(activeLang)) {
            finalReply = (await localizeGuideText(reply)) || reply;
          }
          const replyLang = detectGuideMessageLanguage(reply, activeLang);
          addChatMessage("alice", finalReply, "", "", null, {
            autoSpeak: true,
            origText: reply,
            origLang: replyLang,
            ...(replyLang === "ru" ? { ruText: reply } : {}),
          });
        } else {
          await addLocalizedAliceMessage("Не получилось подготовить ответ. Попробуй переформулировать.", "", "", null, { autoSpeak: true });
        }
        return;
      } catch (error) {
        chatLog.lastElementChild?.remove();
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
    const searchPendingText = activeLang === "pl"
      ? "Szukam informacji w internecie…"
      : activeLang === "en"
        ? "Searching online…"
        : activeLang === "it"
          ? "Cerco informazioni su internet…"
          : activeLang === "be"
            ? "Шукаю даведку ў інтэрнэце…"
            : (translateRuSync("Ищу справку в интернете…", activeLang) || "Ищу справку в интернете…");
    addChatMessage("alice", searchPendingText, "", "", null, { pending: "search" });
    try {
      const result = await findPlaceInfo(query);
      const pending = chatLog.lastElementChild;
      pending?.remove();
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
      chatLog.lastElementChild?.remove();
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
    { id: "sunset", label: "☀️ Золотой закат", suffix: "на золотом закате, тёплый вечерний свет" },
    { id: "winter", label: "❄️ Зима и снег", suffix: "зимой в пушистом снегу, морозное небо" },
    { id: "mist", label: "🌫 Утренний туман", suffix: "на рассвете в лёгком утреннем тумане" },
    { id: "night", label: "🌌 Звёздная ночь", suffix: "ночью под звёздным небом и тёплой подсветкой" },
    { id: "real", label: "📸 Как в жизни", suffix: "солнечный день, реалистичная фотография без искажений" },
  ];

  const postcardPicker = document.createElement("div");
  postcardPicker.id = "guide-postcard-picker";
  postcardPicker.className = "guide-postcard-picker";
  postcardPicker.hidden = true;
  postcardPicker.setAttribute("role", "dialog");
  postcardPicker.setAttribute("aria-label", "Выбор стиля открытки");

  const pickerHead = document.createElement("div");
  pickerHead.className = "guide-postcard-head";
  const pickerTitle = document.createElement("strong");
  pickerTitle.textContent = "Открытка с памятником";
  const pickerClose = document.createElement("button");
  pickerClose.type = "button";
  pickerClose.className = "guide-postcard-close";
  pickerClose.setAttribute("aria-label", "Закрыть выбор стиля");
  pickerClose.textContent = "×";
  pickerHead.append(pickerTitle, pickerClose);

  const pickerGrid = document.createElement("div");
  pickerGrid.className = "guide-postcard-grid";
  let pickerPlace = null;

  function closePostcardPicker() {
    postcardPicker.hidden = true;
    pickerPlace = null;
  }

  const instantBtn = document.createElement("button");
  instantBtn.type = "button";
  instantBtn.className = "guide-postcard-style guide-postcard-instant";
  instantBtn.textContent = "⚡ По фото мгновенно (без лимита)";
  instantBtn.addEventListener("click", async () => {
    if (!pickerPlace) return;
    const targetPlace = pickerPlace;
    closePostcardPicker();
    if (isSendingChat) return;
    setExpanded(true);
    const userLabel = `⚡ Открытка по фото: ${targetPlace.name}`;
    const promptReq = `Сделай открытку: ${targetPlace.name}, ${targetPlace.town}, золотой час и тёплый солнечный свет`;
    const localizedLabel = await localizeGuideText(userLabel);
    addChatMessage("user", localizedLabel, "", "", null, {
      origText: userLabel,
      origLang: "ru",
      ruText: userLabel,
    });
    runLockedChatTask(() => createImage(promptReq, "", {
      mode: "instant-photo",
      styleLabel: "золотой час",
      placeName: targetPlace.name,
      placeTown: targetPlace.town,
    }));
  });
  pickerGrid.append(instantBtn);

  POSTCARD_STYLES.forEach((style) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "guide-postcard-style";
    btn.textContent = style.label;
    btn.addEventListener("click", async () => {
      if (!pickerPlace) return;
      const targetPlace = pickerPlace;
      closePostcardPicker();
      if (isSendingChat) return;
      setExpanded(true);
      const userLabel = `🎨 Открытка: ${targetPlace.name} (${style.label})`;
      const promptReq = `Нарисуй открытку: ${targetPlace.name}, ${targetPlace.town}, ${style.suffix}`;
      const localizedLabel = await localizeGuideText(userLabel);
      addChatMessage("user", localizedLabel, "", "", null, {
        origText: userLabel,
        origLang: "ru",
        ruText: userLabel,
      });
      runLockedChatTask(() => createImage(promptReq, "", {
        styleLabel: style.label,
        placeName: targetPlace.name,
        placeTown: targetPlace.town,
      }));
    });
    pickerGrid.append(btn);
  });

  postcardPicker.append(pickerHead, pickerGrid);
  document.body.append(postcardPicker);

  pickerClose.addEventListener("click", closePostcardPicker);

  function openPostcardPicker(placeName, placeTown, anchorEl = null) {
    pickerPlace = { name: placeName || "Памятник Беларуси", town: placeTown || "" };
    const ruHeader = `Открытка: ${pickerPlace.name}`;
    const activeLang = getActiveSiteLang();
    pickerTitle.textContent = activeLang === "ru" ? ruHeader : (translateRuSync(ruHeader, activeLang) || ruHeader);
    postcardPicker.hidden = false;
    window.__belarusI18n?.scheduleTranslate?.(20);
    if (anchorEl && typeof anchorEl.getBoundingClientRect === "function") {
      const rect = anchorEl.getBoundingClientRect();
      const left = Math.max(12, Math.min(window.innerWidth - 322, rect.left));
      const top = Math.max(12, Math.min(window.innerHeight - 280, rect.top - 10));
      postcardPicker.style.left = `${Math.round(left)}px`;
      postcardPicker.style.top = `${Math.round(top)}px`;
    }
  }
  window.openAlicePostcardForPlace = openPostcardPicker;

  document.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const postcardBtn = target.closest(".place-postcard");
    if (postcardBtn) {
      event.preventDefault();
      const name = postcardBtn.getAttribute("data-place-name") || postcardBtn.closest(".place")?.querySelector("h3")?.textContent || "";
      const town = postcardBtn.getAttribute("data-place-town") || "";
      openPostcardPicker(name.trim(), town.trim(), postcardBtn);
      return;
    }
    if (!postcardPicker.hidden && !postcardPicker.contains(target)) {
      closePostcardPicker();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !postcardPicker.hidden) {
      closePostcardPicker();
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
    if (activeLang !== "ru") {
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
