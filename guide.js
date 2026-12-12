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
  const getLang = () => (typeof window.getBelarusLanguage === "function" ? window.getBelarusLanguage() : "ru");
  const tr = (key, fallback = "", lang = getLang()) => {
    if (typeof window.t === "function") {
      const val = window.t(key, lang);
      if (val && val !== key) return val;
    }
    return fallback;
  };
  const getTabMessage = (href, lang = getLang()) => {
    return window.BELARUS_I18N?.[lang]?.aliceTabs?.[href] || window.BELARUS_I18N?.ru?.aliceTabs?.[href] || "";
  };

  let currentPlace = null;
  let currentText = tr("aliceChatGreeting", "Привет! Я Алиса, ученица гимназии № 2 города Минска имени О. В. Новицкого и юный гид по Беларуси.");
  let inFlight = false;

  const title = document.getElementById("guide-title");
  if (title) title.textContent = tr("aliceTitle", "Алиса · Юный гид");
  const subtitle = panel?.querySelector(".guide-panel-head>div span");
  if (subtitle) subtitle.textContent = tr("aliceSubtitle", "Ученица гимназии № 2 города Минска имени О. В. Новицкого · юный гид");
  const toggleLabel = toggle?.querySelector("span");
  if (toggleLabel) toggleLabel.textContent = tr("aliceTitle", "Алиса · Юный гид");
  if (message) message.textContent = currentText;
  if (collapse) {
    collapse.textContent = "−";
    collapse.setAttribute("aria-label", tr("aliceCollapseAria", "Свернуть гида"));
  }

  function makePortrait(className, alt) {
    const image = document.createElement("img");
    image.className = className;
    image.src = avatarUrl;
    image.alt = alt;
    return image;
  }

  panel?.querySelector(".guide-portrait")?.replaceWith(makePortrait("guide-portrait", tr("aliceTitle", "Алиса, юный гид по Беларуси")));
  toggle?.querySelector(".guide-toggle-portrait")?.replaceWith(makePortrait("guide-toggle-portrait", ""));

  const cardNote = document.createElement("aside");
  cardNote.className = "guide-card-note";
  cardNote.setAttribute("aria-live", "polite");
  const cardNoteTitle = document.createElement("strong");
  cardNoteTitle.textContent = tr("aliceTitle", "Алиса · Юный гид");
  const cardQuote = document.createElement("p");
  cardNote.append(cardNoteTitle, cardQuote);
  document.getElementById("place-details-fact")?.after(cardNote);

  let modalPortraitNameEl = null;
  if (detailsNarration) {
    const portrait = document.createElement("div");
    portrait.className = "guide-modal-avatar";
    portrait.setAttribute("role", "img");
    portrait.setAttribute("aria-label", tr("aliceTitle", "Алиса рассказывает об этом месте"));
    const frame = document.createElement("span");
    frame.className = "guide-modal-portrait-frame";
    frame.append(makePortrait("guide-modal-portrait", ""));
    const name = document.createElement("strong");
    name.textContent = tr("aliceShortName", "Алиса");
    modalPortraitNameEl = name;
    const status = document.createElement("span");
    status.className = "guide-speaking-indicator";
    status.setAttribute("aria-hidden", "true");
    status.innerHTML = "<i></i><i></i><i></i>";
    portrait.append(frame, name, status);
    detailsNarration.prepend(portrait);
  }

  // Controls row: Listen + Auto-Voice Toggle
  const controlsRow = document.createElement("div");
  controlsRow.className = "guide-controls-row";
  if (listen && listen.parentElement === panel) {
    listen.before(controlsRow);
    controlsRow.append(listen);
  }
  const autoVoiceBtn = document.createElement("button");
  autoVoiceBtn.type = "button";
  autoVoiceBtn.id = "guide-auto-voice";
  autoVoiceBtn.className = "guide-auto-voice";
  const syncAutoVoiceButton = () => {
    const on = Boolean(window.jarvisVoice?.isEnabled?.("alice"));
    autoVoiceBtn.setAttribute("aria-pressed", String(on));
    autoVoiceBtn.textContent = on ? tr("aliceAutoVoiceOn", "🔊 Автоозвучка: вкл") : tr("aliceAutoVoiceOff", "🔇 Автоозвучка: выкл");
  };
  syncAutoVoiceButton();
  autoVoiceBtn.addEventListener("click", () => {
    const current = Boolean(window.jarvisVoice?.isEnabled?.("alice"));
    window.jarvisVoice?.setEnabled?.(!current, "alice");
    syncAutoVoiceButton();
  });
  window.addEventListener("alice-voice-setting", syncAutoVoiceButton);
  controlsRow.append(autoVoiceBtn);

  // Puter Account Status Bar inside Alice Panel
  const puterBar = document.createElement("div");
  puterBar.className = "guide-puter-bar";
  const puterStatusEl = document.createElement("span");
  puterStatusEl.className = "guide-puter-status";
  puterStatusEl.id = "guide-puter-status";
  puterStatusEl.textContent = tr("alicePuterNotConnected", "Puter: проверка…");
  const puterActionBtn = document.createElement("button");
  puterActionBtn.type = "button";
  puterActionBtn.className = "guide-puter-btn";
  puterActionBtn.id = "guide-puter-btn";
  puterActionBtn.textContent = tr("alicePuterLoginBtn", "Войти");
  puterBar.append(puterStatusEl, puterActionBtn);
  controlsRow.after(puterBar);

  let puterSignedInState = false;
  async function refreshPuterBar() {
    if (typeof window.getAlicePuterStatus !== "function") {
      puterStatusEl.textContent = tr("alicePuterNotConnected", "Puter: не подключён");
      puterActionBtn.textContent = tr("alicePuterLoginBtn", "Войти");
      return;
    }
    const st = await window.getAlicePuterStatus();
    puterSignedInState = Boolean(st?.signedIn);
    if (st?.signedIn) {
      const namePart = st.username ? `@${st.username}` : tr("alicePuterConnected", "подключён");
      puterStatusEl.textContent = st.quotaPaused
        ? `Puter: ${namePart} · ${tr("alicePuterQuotaPaused", "лимит на паузе")}`
        : `Puter: ${namePart}`;
      puterActionBtn.textContent = tr("alicePuterSwitchBtn", "Сменить аккаунт");
    } else {
      puterStatusEl.textContent = tr("alicePuterNotConnected", "Puter: не подключён (нужен для ИИ-рисунков)");
      puterActionBtn.textContent = tr("alicePuterLoginBtn", "Войти");
    }
  }

  puterActionBtn.addEventListener("click", async () => {
    puterActionBtn.disabled = true;
    try {
      if (puterSignedInState && typeof window.switchAlicePuterAccount === "function") {
        await window.switchAlicePuterAccount();
      } else if (typeof window.loginAlicePuterAccount === "function") {
        await window.loginAlicePuterAccount();
      }
    } catch {
      // cancelled
    } finally {
      puterActionBtn.disabled = false;
      refreshPuterBar().catch(() => {});
    }
  });
  window.addEventListener("alice-puter-changed", () => {
    refreshPuterBar().catch(() => {});
  });

  function setMessage(text, place = null) {
    currentText = text;
    currentPlace = place;
    if (message) message.textContent = text;
    if (listen) listen.textContent = tr("aliceListenBtn", "▶ Послушать рассказ");
    window.jarvisVoice?.stop?.();
    welcomeAudio.pause();
    welcomeAudio.currentTime = 0;
    if (!place && placeAudio && !placeAudio.paused) {
      placeAudio.pause();
    }
  }

  function setExpanded(expanded, focusToggle = false) {
    if (!panel || !toggle) return;
    panel.hidden = !expanded;
    toggle.setAttribute("aria-expanded", String(expanded));
    if (expanded) {
      refreshPuterBar().catch(() => {});
      if (typeof chatLog !== "undefined" && chatLog) scrollChatToBottom();
    }
    if (focusToggle) toggle.focus();
  }

  toggle?.addEventListener("click", () => setExpanded(panel.hidden));
  collapse?.addEventListener("click", () => setExpanded(false, true));

  document.querySelectorAll(".links a[href^='#']").forEach(link => {
    link.addEventListener("click", () => {
      const text = getTabMessage(link.getAttribute("href"), getLang());
      if (text) {
        setMessage(text);
        setExpanded(window.matchMedia("(min-width: 651px)").matches);
      }
    });
  });

  const originalShowPlaceDetails = window.showPlaceDetails;
  if (typeof originalShowPlaceDetails === "function") {
    window.showPlaceDetails = function (id) {
      originalShowPlaceDetails(id);
      const audio = document.getElementById("place-details-audio");
      const statusEl = document.getElementById("speech-status");
      const speakBtn = document.getElementById("place-details-speak");
      const artBtn = document.getElementById("place-details-ai-art");
      if (audio) {
        audio.hidden = true;
        audio.style.display = "none";
      }
      document.getElementById("place-details-stop")?.removeAttribute("data-alice-narration");
      const placeTitle = document.getElementById("place-details-title").textContent.trim();
      const meta = document.getElementById("place-details-meta").textContent.trim();
      const fact = document.getElementById("place-details-fact").textContent.trim();
      const magic = document.getElementById("place-details-magic")?.textContent?.trim() || "";
      if (!placeTitle) return;
      const town = meta.split(" · ")[0];
      const currentLang = getLang();
      const place = { id, name: placeTitle, town };
      const studyPrefix = tr("aliceStudyPrefix", "Я сейчас изучаю", currentLang);
      const line = `${studyPrefix} ${placeTitle} (${town}). ${fact}`;
      setMessage(line, place);
      cardQuote.textContent = line;

      const loc = typeof window.getLocalizedPlace === "function" ? window.getLocalizedPlace(id, currentLang) : null;
      const fullVoiceStory = loc?.story || `${placeTitle}, ${town}. ${fact} ${magic}`.trim();
      const speakViaNeural = () => {
        if (!window.jarvisVoice?.speak) return;
        const langNow = getLang();
        window.jarvisVoice.speak(fullVoiceStory, (state) => {
          const stLang = getLang();
          if (state === "loading") {
            if (statusEl) statusEl.textContent = tr("modalSpeechLoading", "Готовлю живую озвучку…", stLang);
            if (speakBtn) speakBtn.textContent = tr("aliceVoiceLoading", "⏳ Голос…", stLang);
          } else if (state === "playing") {
            setSpeaking(true);
            if (statusEl) statusEl.textContent = tr("modalSpeechPlaying", "Читает диктор Алиса (нейронный голос).", stLang);
            if (speakBtn) speakBtn.textContent = tr("modalListenPause", "⏸ Пауза", stLang);
          } else if (state === "ended") {
            setSpeaking(false);
            if (speakBtn) speakBtn.textContent = tr("modalListenBtn", "▶ Послушать рассказ", stLang);
            if (statusEl) statusEl.textContent = tr("modalSpeechEnded", "Рассказ завершён.", stLang);
          } else {
            setSpeaking(false);
            if (speakBtn) speakBtn.textContent = tr("modalListenBtn", "▶ Послушать рассказ", stLang);
            if (statusEl) statusEl.textContent = tr("modalSpeechError", "Озвучка временно недоступна.", stLang);
          }
        }, "place", { lang: langNow });
      };

      if (speakBtn) {
        speakBtn.onclick = () => {
          const curL = getLang();
          if (window.jarvisVoice?.isPaused?.()) {
            window.jarvisVoice.resume();
            setSpeaking(true);
            speakBtn.textContent = tr("modalListenPause", "⏸ Пауза", curL);
            if (statusEl) statusEl.textContent = tr("modalSpeechPlaying", "Читает диктор Алиса (нейронный голос).", curL);
            return;
          }
          if (window.jarvisVoice?.isPlaying?.("place")) {
            window.jarvisVoice.pause();
            setSpeaking(false);
            speakBtn.textContent = tr("modalListenResume", "▶ Продолжить рассказ", curL);
            if (statusEl) statusEl.textContent = tr("modalSpeechPaused", "Пауза рассказа.", curL);
            return;
          }
          speakViaNeural();
        };
      }

      const stopBtn = document.getElementById("place-details-stop");
      if (stopBtn) {
        stopBtn.onclick = () => {
          window.jarvisVoice?.stop?.();
          setSpeaking(false);
          const langNow = getLang();
          if (speakBtn) speakBtn.textContent = tr("modalListenBtn", "▶ Послушать рассказ", langNow);
          if (statusEl) statusEl.textContent = tr("modalSpeechReady", "", langNow);
        };
      }

      if (artBtn) {
        artBtn.onclick = () => {
          const modal = document.getElementById("place-details-modal");
          if (modal) modal.hidden = true;
          window.stopPlaceNarration?.();
          window.aliceOpenAndDraw?.(`${loc?.name || placeTitle}, ${loc?.town || town}, realistic architectural landmark`);
        };
      }
    };
  }

  function setSpeaking(isSpeaking) {
    document.querySelector(".guide-modal-avatar")?.classList.toggle("speaking", isSpeaking);
    document.getElementById("narrator")?.classList.toggle("speaking", isSpeaking);
  }
  placeAudio?.addEventListener("play", () => {
    setSpeaking(true);
    if (listen && currentPlace) listen.textContent = tr("alicePauseBtn", "⏸ Пауза");
  });
  placeAudio?.addEventListener("pause", () => {
    setSpeaking(false);
    if (listen && currentPlace) listen.textContent = tr("aliceListenBtn", "▶ Послушать рассказ");
  });
  placeAudio?.addEventListener("ended", () => {
    setSpeaking(false);
    if (listen && currentPlace) listen.textContent = tr("aliceListenBtn", "▶ Послушать рассказ");
  });
  placeAudio?.addEventListener("error", () => {
    setSpeaking(false);
    if (listen && currentPlace) listen.textContent = tr("aliceListenBtn", "▶ Послушать рассказ");
  });

  const chat = document.createElement("section");
  chat.className = "guide-chat";
  chat.setAttribute("aria-label", tr("aliceChatAria", "Чат с Алисой"));
  chat.innerHTML =
    '<div class="guide-chat-log" role="log" aria-live="polite" aria-relevant="additions"></div>' +
    `<form class="guide-chat-form"><label class="visually-hidden" for="guide-chat-input">${tr("aliceInputAria", "Сообщение Алисе")}</label>` +
    `<input id="guide-chat-input" name="message" maxlength="300" autocomplete="off" placeholder="${tr("aliceInputPlaceholder", "Например: нарисуй Мирский замок на закате").replace(/"/g, "&quot;")}" required>` +
    `<button type="submit">${tr("aliceSendBtn", "Отправить")}</button></form>`;
  panel?.append(chat);
  const chatLog = chat.querySelector(".guide-chat-log");
  const chatForm = chat.querySelector(".guide-chat-form");
  const chatInput = chat.querySelector("#guide-chat-input");
  const chatLabel = chat.querySelector('label[for="guide-chat-input"]');
  const chatSubmit = chatForm.querySelector("button[type=submit]");

  const scrollChatToBottom = () => {
    if (!chatLog) return;
    chatLog.scrollTop = chatLog.scrollHeight;
    requestAnimationFrame(() => {
      chatLog.scrollTop = chatLog.scrollHeight;
    });
  };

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

  function setBusyState(busy) {
    inFlight = busy;
    chatInput.disabled = busy;
    chatSubmit.disabled = busy;
  }

  function triggerImageDownload(dataUrl, fileBase = "belarus-alice-postcard") {
    const extMatch = String(dataUrl || "").match(/^data:image\/([a-z0-9+.-]+)/i);
    const ext = extMatch ? extMatch[1].replace("jpeg", "jpg") : "png";
    const a = document.createElement("a");
    a.href = dataUrl;
    a.download = `${fileBase}.${ext}`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function addChatMessage(role, text, link = "", imageDataUrl = "", options = {}) {
    const row = document.createElement("div");
    row.className = `guide-chat-message ${role}`;
    if (options?.pending) row.dataset.pending = options.pending;
    const body = document.createElement("p");
    body.textContent = text;
    if (options?.pending) body.dataset.pending = options.pending;
    row.append(body);

    if (link) {
      const source = document.createElement("a");
      source.href = link;
      source.target = "_blank";
      source.rel = "noopener noreferrer";
      source.textContent = tr("aliceSourceWiki", "Источник: Википедия");
      row.append(source);
    }

    if (role === "alice" && options?.speakable && text && !imageDataUrl) {
      const speakMsgBtn = document.createElement("button");
      speakMsgBtn.type = "button";
      speakMsgBtn.className = "guide-msg-speak";
      speakMsgBtn.textContent = tr("aliceSpeakBtn", "🔊 Озвучить");
      speakMsgBtn.setAttribute("aria-label", tr("aliceSpeakAria", "Озвучить ответ Алисы"));
      speakMsgBtn.addEventListener("click", () => {
        if (window.jarvisVoice?.isPlaying?.("alice") && speakMsgBtn.dataset.active === "true") {
          window.jarvisVoice.stop();
          speakMsgBtn.dataset.active = "false";
          speakMsgBtn.textContent = tr("aliceSpeakBtn", "🔊 Озвучить");
          return;
        }
        document.querySelectorAll(".guide-msg-speak[data-active='true']").forEach((el) => {
          el.dataset.active = "false";
          el.textContent = tr("aliceSpeakBtn", "🔊 Озвучить");
        });
        speakMsgBtn.dataset.active = "true";
        window.jarvisVoice?.speak?.(text, (st) => {
          if (st === "loading") speakMsgBtn.textContent = tr("aliceVoiceLoading", "⏳ Голос…");
          else if (st === "playing") speakMsgBtn.textContent = tr("aliceStopBtn", "Ⅱ Стоп");
          else {
            speakMsgBtn.dataset.active = "false";
            speakMsgBtn.textContent = tr("aliceSpeakBtn", "🔊 Озвучить");
          }
        }, "alice", { lang: getLang() });
      });
      row.append(speakMsgBtn);

      if (options.autoSpeak && window.jarvisVoice?.isEnabled?.("alice")) {
        speakMsgBtn.click();
      }
    }

    if (imageDataUrl) {
      const image = document.createElement("img");
      image.src = imageDataUrl;
      image.alt = tr("aliceTitle", "Изображение, созданное Алисой");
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

      const imgMeta = options?.imageMeta;
      if (imgMeta) {
        const metaLine = document.createElement("div");
        metaLine.className = "guide-img-meta";
        const modelText = imgMeta.modelUsed ? `${tr("aliceImgModelPrefix", "Модель:")} ${imgMeta.modelUsed}` : tr("aliceDrawingDone", "Готово");
        metaLine.textContent = imgMeta.usedReferencePhoto ? `${modelText} · ${tr("aliceImgRefTag", "по реальному фото")}` : modelText;
        row.append(metaLine);
      }

      const actionBar = document.createElement("div");
      actionBar.className = "guide-img-actions";
      const dlBtn = document.createElement("button");
      dlBtn.type = "button";
      dlBtn.className = "guide-img-btn";
      dlBtn.textContent = tr("aliceImgDownload", "⬇ Скачать");
      dlBtn.addEventListener("click", () => triggerImageDownload(imageDataUrl, imgMeta?.placeId || "alice-postcard"));
      actionBar.append(dlBtn);

      if (options?.requestText) {
        const retryBtn = document.createElement("button");
        retryBtn.type = "button";
        retryBtn.className = "guide-img-btn";
        retryBtn.textContent = tr("aliceImgRedraw", "🔄 Ещё вариант");
        retryBtn.addEventListener("click", () => {
          if (inFlight) return;
          setBusyState(true);
          createImage(options.requestText).finally(() => {
            setBusyState(false);
            chatInput.focus();
          });
        });
        actionBar.append(retryBtn);
      }
      row.append(actionBar);
    }

    if (options?.isInitialGreeting) {
      row.dataset.initialGreeting = "true";
    }

    chatLog.append(row);
    scrollChatToBottom();
    return row;
  }

  addChatMessage("alice", tr("aliceChatGreeting", "Привет! Я могу найти справку о месте, собрать автомобильный маршрут, нарисовать открытку или ответить на вопрос."), "", "", { isInitialGreeting: true });

  async function createImage(request) {
    const pendingRow = addChatMessage("alice", tr("aliceDrawingPending", "Алиса подбирает сцену и создаёт изображение…"), "", "", { pending: "drawing" });
    try {
      if (typeof window.generateAliceImage !== "function") {
        throw new Error(tr("bisonImgGenNotLoaded", "Image generator unavailable. Reload the page."));
      }
      const result = await window.generateAliceImage(request);
      pendingRow?.remove();
      const artwork = document.getElementById("bison-artwork-image");
      const imageSource = result.imageUrl || result.dataUrl;
      if (artwork) {
        artwork.src = imageSource;
        artwork.hidden = false;
        document.getElementById("bison-artwork")?.classList.add("has-image");
        window.dispatchEvent(new CustomEvent("alice-bison-artwork-updated", {
          detail: { imageUrl: imageSource, request, meta: result },
        }));
      }
      addChatMessage("alice", tr("aliceDrawingDone", "Готово."), "", imageSource, {
        requestText: request,
        imageMeta: {
          modelUsed: result.modelUsed || "",
          usedReferencePhoto: Boolean(result.usedReferencePhoto),
          placeId: result.placeId || "",
        },
      });
    } catch (error) {
      pendingRow?.remove();
      addChatMessage("alice", error.message || tr("bisonImgGenFail", "Не удалось создать изображение. Попробуй уточнить описание."));
    }
  }

  window.aliceOpenAndDraw = async function (prompt) {
    const req = String(prompt || "").trim();
    if (!req) return;
    setExpanded(true);
    if (inFlight) return;
    setBusyState(true);
    addChatMessage("user", `${tr("aliceImgDrawPrefix", "Нарисуй:")} ${req}`);
    try {
      await createImage(req);
    } finally {
      setBusyState(false);
    }
  };

  const normalized = value => String(value || "").toLowerCase().replace(/[ё]/g, "е").replace(/[ў]/g, "у").replace(/[—–−]/g, "-");
  async function findPlaceInfo(query) {
    const langNow = getLang();
    const baseLang = (langNow || "ru").split("-")[0].toLowerCase().replace(/[^a-z]/g, "") || "en";
    const wikiSubs = baseLang === "en" ? ["en"] : [baseLang, "en"];
    for (const wikiSub of wikiSubs) {
      try {
        const url = new URL(`https://${wikiSub}.wikipedia.org/w/api.php`);
        url.search = new URLSearchParams({ action: "query", list: "search", srsearch: query, format: "json", origin: "*", utf8: "1", srlimit: "3" });
        const response = await fetch(url, { headers: { Accept: "application/json" } });
        if (!response.ok) continue;
        const data = await response.json();
        const result = data.query?.search?.[0];
        if (!result) continue;
        const page = await fetch(`https://${wikiSub}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(result.title.replace(/ /g, "_"))}`, { headers: { Accept: "application/json" } });
        if (!page.ok) return { title: result.title, text: result.snippet?.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#039;/g, "'") || "", url: `https://${wikiSub}.wikipedia.org/wiki/${encodeURIComponent(result.title.replace(/ /g, "_"))}` };
        const summary = await page.json();
        return { title: summary.title || result.title, text: summary.extract || result.snippet || "", url: summary.content_urls?.desktop?.page || `https://${wikiSub}.wikipedia.org/wiki/${encodeURIComponent(result.title.replace(/ /g, "_"))}` };
      } catch {}
    }
    return null;
  }

  function handleRouteRequest(text) {
    if (!/(?:маршрут|пролож|постро(?:й|ить)|состав(?:ь|ить)\s+(?:путь|поездк)|как\s+(?:доехать|добраться|проехать)|пракладз|пабудуй|route|directions|itinerary|trasa|wyznacz|dojecha)/i.test(text) || typeof buildings === "undefined") return false;
    if (/^(?:почему|зачем|когда|кем|кто|из чего|why|when|who|чаму|калі|dlaczego|kiedy)\b/i.test(text.trim()) && !/маршрут|пролож|доехать|добраться|route|trasa/i.test(text)) return false;
    const langNow = getLang();
    const source = document.getElementById("route-origin");
    const dictKeys = Array.from(new Set(["ru", "be", "en", "pl", langNow]));
    const places = buildings.map(place => {
      const keySet = new Set([place.name, place.town]);
      dictKeys.forEach(l => {
        const loc = window.BELARUS_I18N?.[l]?.places?.[place.id];
        if (loc?.name) keySet.add(loc.name);
        if (loc?.town) keySet.add(loc.town);
      });
      return { id: place.id, keys: Array.from(keySet).filter(Boolean).map(normalized) };
    });
    const matches = [];
    places.forEach(place => place.keys.forEach(key => {
      if (key.length < 3) return;
      const position = normalized(text).indexOf(key);
      if (position >= 0 && !matches.some(match => match.id === place.id || match.position === position)) matches.push({ id: place.id, position });
    }));
    matches.sort((a, b) => a.position - b.position);
    if (!matches.length) {
      addChatMessage("alice", tr("aliceRouteHint", "Назови города или места из раздела «Карта», например: «Построй маршрут Минск — Несвиж».", langNow), "", "", { speakable: true });
      return true;
    }
    const requested = matches.slice(0, 2);
    if (requested.length >= 2) source.value = requested[0].id;
    else if (/от\s+моего|от\s+меня|мое местоположение|моё местоположение|from my location|gps|ад мяне|z mojej lokalizacji/i.test(text)) source.value = "me";
    if (typeof routeStops !== "undefined") routeStops.splice(0, routeStops.length);
    if (typeof clearBuiltRoute === "function") clearBuiltRoute();
    if (typeof renderRouteStops === "function") renderRouteStops();
    const destination = requested.length >= 2 ? requested[1].id : requested[0].id;
    if (typeof addStop === "function") addStop(destination);
    document.getElementById("map-route")?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (typeof buildRoute === "function") buildRoute();
    const labels = requested.map(item => {
      const loc = typeof window.getLocalizedPlace === "function" ? window.getLocalizedPlace(item.id, langNow) : null;
      return loc?.name || buildings.find(place => place.id === item.id)?.name;
    }).filter(Boolean);
    const routeConfirm = labels.length > 1
      ? tr("aliceRouteConfirmTwo", "Добавила маршрут «{a} — {b}» на карту.", langNow).replace("{a}", labels[0]).replace("{b}", labels[1])
      : tr("aliceRouteConfirmOne", "Добавила «{a}» как пункт маршрута.", langNow).replace("{a}", labels[0]);
    addChatMessage("alice", routeConfirm, "", "", { speakable: true, autoSpeak: true });
    return true;
  }

  let pendingImagePrompt = "";
  async function answerPrompt(text) {
    const langNow = getLang();
    const affirmative = /^(да|ага|конечно|хочу|давай|покажи|показывай|сгенерируй|генерируй|нарисуй|yes|sure|ok|tak|ага|канешне|давай|ja|oui|sí|si)(?:[!.?, ]|$)/i.test(text.trim());
    const negative = /^(нет|не надо|не хочу|отмена|потом|no|nope|cancel|nie|не|nein|non)(?:[!.?, ]*)$/i.test(text.trim());
    if (pendingImagePrompt && affirmative) {
      const request = pendingImagePrompt.request;
      pendingImagePrompt = "";
      await createImage(request);
      return;
    }
    if (pendingImagePrompt && negative) {
      pendingImagePrompt = "";
      addChatMessage("alice", tr("aliceNoImageConfirm", "Хорошо, изображение не создаю.", langNow));
      return;
    }
    if (pendingImagePrompt) pendingImagePrompt = "";
    if (/(?:^|\s)(?:сгенерируй|генерируй|создай\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац|открытк)|сделай\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац|открытк)|нарисуй|изобрази|намалюй|ствары|narysuj|wygeneruj|draw|paint|generate\s+(?:an?\s+)?(?:image|picture|postcard)|покажи\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац|открытк)|хочу\s+увидеть)/i.test(text)) {
      pendingImagePrompt = "";
      await createImage(text);
      return;
    }
    if (/^(привет|здравствуй|добрый день|доброе утро|добрый вечер|как дела|кто ты|прывітанне|вітаю|як справы|hello|hi|hey|how are you|who are you|cześć|dzień dobry|jak się masz|kim jesteś|hallo|bonjour|hola|ciao)[!.? ]*$/i.test(text.trim())) {
      const greetingText = /как дела|як справы|how are you|jak się masz/i.test(text)
        ? tr("aliceHowAreYouReply", "Неплохо! Карта на месте, исторические здания тоже.", langNow)
        : tr("aliceChatGreeting", "Привет! Могу ответить на вопросы, найти справку о месте, нарисовать открытку или помочь собрать маршрут по Беларуси.", langNow);
      addChatMessage("alice", greetingText, "", "", { speakable: true, autoSpeak: true });
      return;
    }
    if (handleRouteRequest(text)) return;
    const normText = normalized(text);
    const matchedPlaces = typeof buildings === "undefined" ? [] : buildings.filter(place => {
      const loc = window.BELARUS_I18N?.[langNow]?.places?.[place.id];
      const rawWords = `${place.name} ${place.town || ""} ${loc?.name || ""} ${loc?.town || ""}`;
      const tokens = normalized(rawWords)
        .split(/[\s—–-]+/)
        .filter(w => w.length >= 4 && !/^(замок|дворец|церковь|собор|костел|башня|улица|монастырь|поселок|город|комплекс|ансамбль|усадьба|вокзал|castle|palace|church|cathedral|tower|street|zamek|pałac)$/.test(w));
      return tokens.some(w => normText.includes(w.slice(0, Math.min(w.length, 5))));
    });
    const local = matchedPlaces[0] || null;
    const lookupOnly = /^(?:найди|поищи|справк[ау]|википеди|дополнительная информация|знайдзі|пашукай|wikipedia|search|znajdź)\b/i.test(text.trim());
    const conversational = !lookupOnly && (text.includes("?") || /\b(?:почему|зачем|как|когда|кто|что|где|сколько|какой|какая|какие|совет|стоит|лучше|легенд|посоветуй|подскажи|расскажи|чаму|калі|раскажы|why|how|when|where|what|which|tell|explain|dlaczego|jak|kiedy|gdzie|opowiedz)\b/i.test(text) || !local);
    if (conversational && typeof window.askAliceWithGemini === "function") {
      const pendingThinking = addChatMessage("alice", tr("aliceThinking", "Думаю…", langNow), "", "", { pending: "thinking" });
      try {
        const contextLines = matchedPlaces.slice(0, 3).map(place => {
          const loc = typeof window.getLocalizedPlace === "function" ? window.getLocalizedPlace(place.id, langNow) : place;
          return `${loc.name || place.name} (${loc.town || place.town}): ${loc.fact || place.fact} ${loc.story || loc.magic || place.magic || ""}`;
        });
        const contextualPrompt = contextLines.length
          ? `Catalog context:\n${contextLines.join("\n")}\n\nUser question: ${text}`
          : text;
        const reply = await window.askAliceWithGemini(contextualPrompt, { lang: langNow });
        pendingThinking?.remove();
        if (/хочешь.{0,60}(увидеть|посмотреть|картин|изображен)|хотела бы.{0,40}(показать|сгенерировать)/i.test(reply || "")) {
          pendingImagePrompt = { request: text, context: reply };
        }
        const finalText = reply || tr("modalSpeechError", "Не получилось подготовить ответ.", langNow);
        addChatMessage("alice", finalText, "", "", { speakable: true, autoSpeak: true });
        return;
      } catch (error) {
        pendingThinking?.remove();
        if (!local && !/расскажи|найди|поищи|tell|opowiedz|раскажы/i.test(text)) {
          addChatMessage("alice", error.message || tr("modalSpeechError", "Не удалось связаться с сервисом Алисы.", langNow));
          return;
        }
      }
    }
    const localLoc = local && typeof window.getLocalizedPlace === "function" ? window.getLocalizedPlace(local.id, langNow) : local;
    const query = local ? `${localLoc.name || local.name} ${localLoc.town || local.town}` : text.replace(/^(расскажи|найди|поищи|что ты знаешь|что интересного|дай информацию|дополнительная информация|раскажы|znajdź|opowiedz|tell me about)\s*(об|про|о|по|about)?\s*/i, "").trim();
    const pendingSearch = addChatMessage("alice", tr("aliceSearchingWiki", "Ищу справку в интернете…", langNow));
    try {
      const result = await findPlaceInfo(query);
      pendingSearch?.remove();
      if (result) {
        addChatMessage("alice", `${result.title}. ${result.text}`, result.url, "", { speakable: true, autoSpeak: true });
      } else if (localLoc) {
        addChatMessage("alice", `${localLoc.name} — ${localLoc.fact} ${localLoc.magic || ""}`.trim(), "", "", { speakable: true, autoSpeak: true });
      } else {
        addChatMessage("alice", tr("aliceWikiNotFound", "Не нашла подходящую статью. Попробуй указать название места точнее.", langNow));
      }
    } catch {
      pendingSearch?.remove();
      if (localLoc) {
        addChatMessage("alice", `${localLoc.name} — ${localLoc.fact} ${localLoc.magic || ""}`.trim(), "", "", { speakable: true, autoSpeak: true });
      } else {
        addChatMessage("alice", tr("modalSpeechError", "Не удалось связаться с онлайн-справочником.", langNow));
      }
    }
  }

  chatForm.addEventListener("submit", event => {
    event.preventDefault();
    if (inFlight) return;
    const text = chatInput.value.trim();
    if (!text) return;
    addChatMessage("user", text);
    chatInput.value = "";
    setBusyState(true);
    answerPrompt(text).finally(() => {
      setBusyState(false);
      chatInput.focus();
    });
  });

  welcomeAudio.addEventListener("play", () => { if (listen) listen.textContent = tr("alicePauseBtn", "⏸ Пауза"); });
  listen?.addEventListener("click", () => {
    const currentLang = getLang();
    if (window.jarvisVoice?.isPlaying?.("alice")) {
      window.jarvisVoice.stop("alice");
      listen.textContent = tr("aliceListenBtn", "▶ Послушать рассказ", currentLang);
      return;
    }
    window.jarvisVoice?.speak?.(currentText, (state) => {
      const langNow = getLang();
      if (state === "loading") listen.textContent = tr("aliceVoiceLoading", "⏳ Голос…", langNow);
      if (state === "playing") listen.textContent = tr("aliceStopBtn", "Ⅱ Стоп", langNow);
      if (state === "ended" || state === "error") listen.textContent = tr("aliceListenBtn", "▶ Послушать рассказ", langNow);
    }, "alice", { lang: currentLang });
  });

  function syncGuideTranslations(lang = getLang()) {
    if (title) title.textContent = tr("aliceTitle", "Алиса · Юный гид", lang);
    if (subtitle) subtitle.textContent = tr("aliceSubtitle", "Юный гид", lang);
    if (toggleLabel) toggleLabel.textContent = tr("aliceTitle", "Алиса · Юный гид", lang);
    if (collapse) collapse.setAttribute("aria-label", tr("aliceCollapseAria", "Свернуть гида", lang));
    if (cardNoteTitle) cardNoteTitle.textContent = tr("aliceTitle", "Алиса · Юный гид", lang);
    if (modalPortraitNameEl) modalPortraitNameEl.textContent = tr("aliceShortName", "Алиса", lang);
    if (chat) chat.setAttribute("aria-label", tr("aliceChatAria", "Чат с Алисой", lang));
    if (chatLabel) chatLabel.textContent = tr("aliceInputAria", "Сообщение Алисе", lang);
    if (chatInput) chatInput.placeholder = tr("aliceInputPlaceholder", "Спроси Алису…", lang);
    if (chatSubmit) chatSubmit.textContent = tr("aliceSendBtn", "Отправить", lang);
    if (autoVoiceBtn) syncAutoVoiceButton();
    refreshPuterBar().catch(() => {});

    const initialBubbleText = chatLog?.querySelector('[data-initial-greeting="true"] p');
    if (initialBubbleText) {
      initialBubbleText.textContent = tr("aliceChatGreeting", initialBubbleText.textContent, lang);
    }
    document.querySelectorAll(".guide-msg-speak").forEach((btn) => {
      if (btn.dataset.active !== "true") {
        btn.textContent = tr("aliceSpeakBtn", "🔊 Озвучить", lang);
        btn.setAttribute("aria-label", tr("aliceSpeakAria", "Озвучить ответ Алисы", lang));
      }
    });

    if (!currentPlace) {
      setMessage(tr("aliceChatGreeting", currentText, lang));
    } else if (!window.jarvisVoice?.isPlaying?.("alice")) {
      if (listen) listen.textContent = tr("aliceListenBtn", "▶ Послушать рассказ", lang);
    }
  }

  window.addEventListener("belarus-language-changed", (ev) => {
    const lang = ev?.detail?.lang || getLang();
    window.jarvisVoice?.stop?.();
    syncGuideTranslations(lang);
  });

  syncGuideTranslations(getLang());
})();
