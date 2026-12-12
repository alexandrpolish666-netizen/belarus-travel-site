(() => {
  const form = document.getElementById("bison-form");
  const input = document.getElementById("bison-question");
  const answer = document.getElementById("bison-answer");
  if (!form || !input || !answer) return;

  let requestNumber = 0;
  let lastImageRequest = "";
  const imageRequest = /(?:сгенерируй|генерируй|создай|нарисуй|изобрази|сделай\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац)|покажи\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац)|намалюй|ствары\s+(?:мне\s+)?(?:фота|карцін|выяв|малюн)|згенеруй|draw|paint|sketch|generate\s+(?:an?\s+)?(?:image|picture|photo)|create\s+(?:an?\s+)?(?:image|picture|photo)|zeichne|dessine|narysuj|genera|dibuja)/i;

  async function localizeBisonText(ruText) {
    const clean = String(ruText || "").trim();
    const lang = window.__belarusI18n?.getLanguage?.() || document.documentElement?.lang || "ru";
    if (!clean || lang === "ru") return clean;
    try {
      if (typeof window.__belarusI18n?.translateTextAsync === "function") {
        return await window.__belarusI18n.translateTextAsync(clean, lang);
      }
    } catch {}
    return clean;
  }

  function ensureBisonAnswerActions() {
    let box = answer.parentElement?.querySelector(".bison-answer-actions");
    if (!box) {
      box = document.createElement("div");
      box.className = "bison-answer-actions";
      answer.after(box);
    }
    return box;
  }

  function clearBisonVoiceButton() {
    const box = answer.parentElement?.querySelector(".bison-answer-actions");
    if (box) box.replaceChildren();
  }

  function renderBisonVoiceButton(replyText) {
    const clean = String(replyText || "").trim();
    if (!clean || typeof window.jarvisVoice?.speak !== "function") {
      clearBisonVoiceButton();
      return;
    }
    const box = ensureBisonAnswerActions();
    box.replaceChildren();
    const speakBtn = document.createElement("button");
    speakBtn.type = "button";
    speakBtn.id = "bison-speak-btn";
    speakBtn.className = "guide-img-btn bison-speak-btn";
    speakBtn.textContent = "🔊 Озвучить ответ";
    const play = () => {
      window.jarvisVoice?.unlock?.();
      if (speakBtn.classList.contains("is-speaking") && window.jarvisVoice.isPlaying?.("bison")) {
        window.jarvisVoice.stop();
        speakBtn.classList.remove("is-speaking");
        speakBtn.textContent = "🔊 Озвучить ответ";
        return;
      }
      window.jarvisVoice.speak(
        clean,
        (state) => {
          if (state === "loading") {
            speakBtn.classList.add("is-speaking");
            speakBtn.textContent = "⏳ Голос…";
          } else if (state === "playing") {
            speakBtn.classList.add("is-speaking");
            speakBtn.textContent = "⏹ Стоп";
          } else if (state === "ended" || state === "error") {
            speakBtn.classList.remove("is-speaking");
            speakBtn.textContent = "🔊 Озвучить ответ";
          }
        },
        "bison"
      );
    };
    speakBtn.addEventListener("click", play);
    box.append(speakBtn);
    if (window.jarvisVoice?.isEnabled?.("bison")) {
      play();
    }
  }

  function triggerDownload(imageUrl) {
    if (!imageUrl) return;
    const link = document.createElement("a");
    link.href = imageUrl;
    link.download = `bison-belarus-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function renderArtworkControls(artwork, imageSource, result, originalRequest) {
    if (!artwork || !imageSource) return;
    let controls = artwork.parentElement?.querySelector(".bison-artwork-controls");
    if (!controls) {
      controls = document.createElement("div");
      controls.className = "bison-artwork-controls";
      artwork.after(controls);
    }
    const lastMeta = typeof window.getLastAliceImageMeta === "function" ? window.getLastAliceImageMeta() : null;
    const modelLabel = result?.modelUsed || lastMeta?.modelUsed || "ИИ Алисы";
    const usedRef = Boolean(result?.usedReferencePhoto ?? lastMeta?.usedReferencePhoto);
    const elapsedSec = Number(result?.elapsedSec || lastMeta?.elapsedSec || 0);

    controls.replaceChildren();
    const meta = document.createElement("div");
    meta.className = "bison-artwork-meta";
    const refTag = usedRef && !/по фото/i.test(String(modelLabel)) ? " · по фото" : "";
    meta.textContent = `Движок: ${modelLabel}${refTag}${elapsedSec > 0 ? ` · ⏱\u00A0${elapsedSec}\u00A0с` : ""}`;

    const downloadBtn = document.createElement("button");
    downloadBtn.type = "button";
    downloadBtn.className = "guide-img-btn";
    downloadBtn.textContent = "⬇ Скачать";
    downloadBtn.addEventListener("click", () => triggerDownload(imageSource));

    const redrawBtn = document.createElement("button");
    redrawBtn.type = "button";
    redrawBtn.className = "guide-img-btn";
    redrawBtn.textContent = "🔄 Перерисовать";
    redrawBtn.addEventListener("click", () => {
      if (originalRequest || lastImageRequest) {
        askBison(originalRequest || lastImageRequest, { fresh: true });
      }
    });

    controls.append(meta, downloadBtn, redrawBtn);
  }

  async function generateImage(request, number, options = {}) {
    const artwork = document.getElementById("bison-artwork");
    const artworkImage = document.getElementById("bison-artwork-image");
    lastImageRequest = request;
    try {
      if (typeof window.generateAliceImage !== "function") {
        throw new Error("Генератор изображений не загрузился. Обнови страницу и попробуй ещё раз.");
      }
      answer.textContent = "Алиса создаёт изображение…";
      const result = await window.generateAliceImage(request, options);
      if (number !== requestNumber) return;
      const imageSource = result.imageUrl || result.dataUrl;
      artworkImage.src = imageSource;
      artworkImage.hidden = false;
      artwork?.classList.add("has-image");
      renderArtworkControls(artwork, imageSource, result, request);
      answer.textContent = await localizeBisonText("Готово — изображение появилось рядом с моделью зубра.");
    } catch (error) {
      if (number !== requestNumber) return;
      answer.dataset.error = "true";
      answer.textContent = await localizeBisonText(error.message || "Не удалось создать изображение. Попробуй уточнить описание.");
    }
  }

  async function askBison(question, options = {}) {
    const text = question.trim();
    if (!text) return;
    const number = ++requestNumber;
    const submit = form.querySelector("button[type=submit]");
    submit.disabled = true;
    input.disabled = true;
    answer.dataset.error = "false";
    clearBisonVoiceButton();
    if (imageRequest.test(text)) {
      try {
        await generateImage(text, number, options);
      } finally {
        if (number === requestNumber) {
          submit.disabled = false;
          input.disabled = false;
          input.focus();
        }
      }
      return;
    }
    answer.textContent = "Алиса ищет ответ…";
    try {
      if (typeof window.askAliceWithGemini !== "function") {
        throw new Error("ИИ Алиса пока не загрузилась. Обнови страницу и попробуй ещё раз.");
      }
      const langMeta = window.__belarusI18n?.getLanguageMeta?.();
      const langDirective =
        langMeta?.code === "be"
          ? "Answer in Belarusian"
          : langMeta?.code && langMeta.code !== "ru"
            ? `Answer in ${langMeta.enName || langMeta.code}`
            : "Answer in Russian";
      const prompt = `${langDirective} as a friendly guide to Belarusian wildlife. The user asks about the European bison (Bison bonasus). Give a brief, simple answer; do not invent facts or exact numbers. If uncertain, say so. Question: ` + text;
      const reply = await window.askAliceWithGemini(prompt);
      if (number !== requestNumber) return;
      const response = reply || await localizeBisonText("Не получилось подготовить ответ. Попробуй спросить иначе.");
      answer.textContent = response;
      renderBisonVoiceButton(response);
    } catch (error) {
      if (number !== requestNumber) return;
      answer.dataset.error = "true";
      clearBisonVoiceButton();
      answer.textContent = await localizeBisonText(error.message || "Не удалось получить ответ ИИ. Проверь подключение к интернету.");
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
