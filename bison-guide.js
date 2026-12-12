(() => {
  const form = document.getElementById("bison-form");
  const input = document.getElementById("bison-question");
  const answer = document.getElementById("bison-answer");
  const speakAnswerBtn = document.getElementById("bison-speak-answer");
  const artActions = document.getElementById("bison-art-actions");
  const artModelEl = document.getElementById("bison-art-model");
  const artDownloadBtn = document.getElementById("bison-art-download");
  const artRedrawBtn = document.getElementById("bison-art-redraw");
  if (!form || !input || !answer) return;

  let requestNumber = 0;
  let lastRequest = "";
  let lastImageUrl = "";
  let lastPlaceId = "";
  const imageRequest =
    /(?:сгенерируй|генерируй|создай|нарисуй|изобрази|сделай\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац|открытк)|покажи\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац|открытк)|ствары|намалюй|пакажы|generate|create|draw|paint|show\s+(?:me\s+)?(?:a\s+)?(?:photo|picture|image|painting|illustration|postcard)|wygeneruj|stwórz|narysuj|pokaż)/i;

  function getLang() {
    return typeof window.getBelarusLanguage === "function" ? window.getBelarusLanguage() : "ru";
  }

  function tr(key, fallback, lang = getLang()) {
    return typeof window.t === "function" ? window.t(key, lang) : fallback;
  }

  function setSpeakAvailable(text) {
    if (!speakAnswerBtn) return;
    const ready = Boolean(text && text.trim().length > 4);
    speakAnswerBtn.disabled = !ready;
    speakAnswerBtn.dataset.active = "false";
    speakAnswerBtn.textContent = tr("bisonSpeakBtn", "🔊 Озвучить ответ");
  }

  function updateArtToolbar({ imageUrl, request, meta }) {
    lastImageUrl = imageUrl || "";
    if (request) lastRequest = request;
    lastPlaceId = meta?.placeId || "";
    const lang = getLang();
    if (artModelEl) {
      const modelPrefix = tr("aliceImgModelPrefix", "Модель", lang);
      const refTag = tr("aliceImgRefTag", "по фото", lang);
      const modelName = meta?.modelUsed ? `${modelPrefix}: ${meta.modelUsed}` : tr("bisonModelReady", "Открытка готова", lang);
      artModelEl.textContent = meta?.usedReferencePhoto ? `${modelName} · ${refTag}` : modelName;
    }
    if (artActions) {
      artActions.hidden = !lastImageUrl;
    }
    if (artRedrawBtn) {
      artRedrawBtn.disabled = !lastRequest;
    }
  }

  window.addEventListener("alice-bison-artwork-updated", (ev) => {
    if (ev?.detail) updateArtToolbar(ev.detail);
  });

  window.addEventListener("belarus-language-changed", (ev) => {
    const lang = ev?.detail?.lang || getLang();
    if (speakAnswerBtn && speakAnswerBtn.dataset.active !== "true") {
      speakAnswerBtn.textContent = tr("bisonSpeakBtn", "🔊 Озвучить ответ", lang);
    }
    if (artDownloadBtn) {
      artDownloadBtn.textContent = tr("bisonDownloadBtn", "⬇ Скачать", lang);
    }
    if (artRedrawBtn) {
      artRedrawBtn.textContent = tr("bisonRedrawBtn", "🔄 Перерисовать", lang);
    }
    if (artModelEl && !lastImageUrl) {
      artModelEl.textContent = tr("bisonModelReady", "Открытка готова", lang);
    }
  });

  if (artDownloadBtn) {
    artDownloadBtn.addEventListener("click", () => {
      if (!lastImageUrl) return;
      const extMatch = String(lastImageUrl).match(/^data:image\/([a-z0-9+.-]+)/i);
      const ext = extMatch ? extMatch[1].replace("jpeg", "jpg") : "png";
      const a = document.createElement("a");
      a.href = lastImageUrl;
      a.download = `${lastPlaceId || "bison-workshop-art"}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    });
  }

  if (artRedrawBtn) {
    artRedrawBtn.addEventListener("click", () => {
      if (!lastRequest) return;
      askBison(lastRequest);
    });
  }

  if (speakAnswerBtn) {
    speakAnswerBtn.addEventListener("click", () => {
      const text = answer.textContent.trim();
      if (!text || speakAnswerBtn.disabled) return;
      const currentLang = getLang();
      if (window.jarvisVoice?.isPlaying?.("bison") && speakAnswerBtn.dataset.active === "true") {
        window.jarvisVoice.stop();
        speakAnswerBtn.dataset.active = "false";
        speakAnswerBtn.textContent = tr("bisonSpeakBtn", "🔊 Озвучить ответ", currentLang);
        return;
      }
      speakAnswerBtn.dataset.active = "true";
      window.jarvisVoice?.speak?.(
        text,
        (state) => {
          const langNow = getLang();
          if (state === "loading") speakAnswerBtn.textContent = tr("aliceVoiceLoading", "⏳ Готовлю голос…", langNow);
          else if (state === "playing") speakAnswerBtn.textContent = tr("aliceStopBtn", "■ Стоп", langNow);
          else {
            speakAnswerBtn.dataset.active = "false";
            speakAnswerBtn.textContent = tr("bisonSpeakBtn", "🔊 Озвучить ответ", langNow);
          }
        },
        "bison",
        { lang: currentLang },
      );
    });
  }

  async function generateImage(request, number) {
    const artwork = document.getElementById("bison-artwork");
    const artworkImage = document.getElementById("bison-artwork-image");
    const lang = getLang();
    setSpeakAvailable("");
    try {
      if (typeof window.generateAliceImage !== "function") {
        throw new Error(tr("bisonImgGenNotLoaded", "Image generator is not loaded yet. Please refresh the page.", lang));
      }
      answer.dataset.pending = "drawing";
      answer.textContent = tr("aliceDrawingPending", "Алиса создаёт изображение…", lang);
      if (artRedrawBtn) artRedrawBtn.disabled = true;
      const result = await window.generateAliceImage(request);
      if (number !== requestNumber) return;
      delete answer.dataset.pending;
      const imageUrl = result.imageUrl || result.dataUrl;
      if (artworkImage) {
        artworkImage.src = imageUrl;
        artworkImage.hidden = false;
      }
      artwork?.classList.add("has-image");
      updateArtToolbar({ imageUrl, request, meta: result });
      answer.textContent = tr("aliceDrawingDone", "Готово.", lang);
      setSpeakAvailable(answer.textContent);
    } catch (error) {
      if (number !== requestNumber) return;
      delete answer.dataset.pending;
      answer.dataset.error = "true";
      answer.textContent = error.message || tr("bisonImgGenFail", "Could not create the image. Try refining the prompt.", lang);
      if (artRedrawBtn) artRedrawBtn.disabled = !lastRequest;
    }
  }

  async function askBison(question) {
    const text = String(question || "").trim();
    if (!text) return;
    const number = ++requestNumber;
    const submit = form.querySelector("button[type=submit]");
    submit.disabled = true;
    input.disabled = true;
    answer.dataset.error = "false";
    delete answer.dataset.pending;
    window.jarvisVoice?.stop?.();
    setSpeakAvailable("");

    if (imageRequest.test(text)) {
      await generateImage(text, number);
      if (number === requestNumber) {
        submit.disabled = false;
        input.disabled = false;
        input.focus();
      }
      return;
    }

    const currentLang = getLang();
    answer.dataset.pending = "thinking";
    answer.textContent = tr("bisonThinkText", "Алиса ищет ответ…", currentLang);
    try {
      if (typeof window.askAliceWithGemini !== "function") {
        throw new Error(tr("bisonNotLoaded", "Alice AI is not loaded yet. Please refresh.", currentLang));
      }
      const targetLangName =
        typeof window.getLanguageEnglishName === "function"
          ? window.getLanguageEnglishName(currentLang)
          : ({ ru: "Russian", be: "Belarusian", en: "English", pl: "Polish" }[currentLang] || "English");
      const prompt =
        `Answer in ${targetLangName} as a friendly guide to Belarusian wildlife. The user asks about the European bison (Bison bonasus). Give a brief, simple answer; do not invent facts or exact numbers. If uncertain, say so. Question: ` +
        text;
      const reply = await window.askAliceWithGemini(prompt, { lang: currentLang });
      if (number !== requestNumber) return;
      delete answer.dataset.pending;
      const response = reply || tr("bisonReplyFail", "Could not prepare an answer. Try asking differently.", currentLang);
      answer.textContent = response;
      setSpeakAvailable(response);
      if (window.jarvisVoice?.isEnabled?.("bison")) {
        speakAnswerBtn?.click();
      }
    } catch (error) {
      if (number !== requestNumber) return;
      delete answer.dataset.pending;
      answer.dataset.error = "true";
      answer.textContent = error.message || tr("bisonNetworkFail", "Could not reach AI. Check your connection.", currentLang);
    } finally {
      if (number === requestNumber) {
        submit.disabled = false;
        input.disabled = false;
        input.focus();
      }
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const question = input.value;
    input.value = "";
    askBison(question);
  });

  document.querySelectorAll("[data-bison-prompt]").forEach((button) => {
    button.addEventListener("click", () => askBison(button.dataset.bisonPrompt));
  });
})();
