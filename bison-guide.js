(() => {
  const form = document.getElementById("bison-form");
  const input = document.getElementById("bison-question");
  const answer = document.getElementById("bison-answer");
  if (!form || !input || !answer) return;

  answer.setAttribute("data-no-translate", "true");

  let requestNumber = 0;
  let lastImageRequest = "";
  let bisonTranslateGen = 0;
  let lastArtworkMeta = null;
  const imageRequest = /(?:сгенерируй|генерируй|создай|нарисуй|изобрази|сделай\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац)|покажи\s+(?:мне\s+)?(?:фото|картин|изображен|рисунок|иллюстрац)|намалюй|ствары\s+(?:мне\s+)?(?:фота|карцін|выяв|малюн)|згенеруй|draw|paint|sketch|generate\s+(?:an?\s+)?(?:image|picture|photo)|create\s+(?:an?\s+)?(?:image|picture|photo)|zeichne|dessine|narysuj|genera|dibuja)/i;

  function getActiveBisonLang() {
    try {
      const code = window.__belarusI18n?.getLanguage?.();
      if (code) return code;
    } catch {}
    return String(document.documentElement?.lang || "ru").trim() || "ru";
  }

  function translateBisonSync(ruText, lang = getActiveBisonLang()) {
    const clean = String(ruText || "").trim();
    if (!clean || lang === "ru") return clean;
    try {
      return window.__belarusI18n?.translateTextSync?.(clean, lang) || "";
    } catch {
      return "";
    }
  }

  const BISON_FOREIGN_FOR_RU_RE = /[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0402-\u040F\u0452-\u045F\u0490-\u0491\u0530-\u05FF\u0600-\u06FF\u0900-\u097F\u0E00-\u0E7F\u10A0-\u10FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/;

  function detectBisonTextLang(text, fallback = getActiveBisonLang()) {
    const str = String(text || "").trim();
    const fb = String(fallback || "ru").trim() || "ru";
    if (!str) return fb;
    if (/[ўЎ]/.test(str)) return "be";
    if (/[іІ]/.test(str)) return "be";
    if (/[єїґЄЇҐ]/.test(str)) return fb;
    const cyr = (str.match(/[а-яА-ЯёЁ]/g) || []).length;
    const nonRu = (str.match(/[A-Za-z\u00C0-\u024F\u0370-\u03FF\u0530-\u05FF\u0600-\u06FF\u0900-\u097F\u0E00-\u0E7F\u10A0-\u10FF\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF]/g) || []).length;
    if (cyr > 0 && cyr >= nonRu) {
      return ["be", "bg", "sr", "mk", "kk"].includes(fb.split("-")[0]) ? fb : "ru";
    }
    if (nonRu > 0) {
      return !["ru", "be", "bg", "sr", "mk", "kk"].includes(fb.split("-")[0]) ? fb : "auto";
    }
    return fb;
  }

  const initialAnswerText = String(answer.textContent || "").trim();
  let bisonAnswerState = {
    origText: initialAnswerText,
    origLang: "ru",
    translations: initialAnswerText ? { ru: initialAnswerText } : {},
  };

  function setBisonAnswerResolved(text, options = {}) {
    delete answer.dataset.pending;
    const curLang = getActiveBisonLang();
    const origText = options.origText || text;
    const origLang = options.origLang || detectBisonTextLang(origText, curLang);
    bisonAnswerState = {
      origText,
      origLang,
      translations: {
        ...(options.ruText ? { ru: options.ruText } : origLang === "ru" ? { ru: origText } : {}),
        [origLang]: origText,
        [curLang]: text,
      },
    };
    answer.textContent = text;
  }

  function formatBisonArtworkMeta(metaInfo, lang = getActiveBisonLang()) {
    const clean = String(lang || "ru").trim() || "ru";
    const base = clean.split("-")[0].toLowerCase();
    const rawModel = String(metaInfo?.modelLabel || "");
    const modelBase = rawModel || (clean === "ru" ? "ИИ Алисы" : (translateBisonSync("ИИ Алисы", clean) || "Alice AI"));
    const engineWord = { ru: "Движок", be: "Рухавік", pl: "Silnik", en: "Engine", it: "Motore", de: "Engine", fr: "Moteur", es: "Motor" }[base] || translateBisonSync("Движок", clean) || "Engine";
    const photoWord = { ru: "по фото", be: "па фота", pl: "ze zdjęcia", en: "from photo", it: "da foto", de: "nach Foto", fr: "d'après photo", es: "según foto" }[base] || translateBisonSync("по фото", clean) || "from photo";
    const secWord = ["ru", "be", "sr", "mk", "kk"].includes(base) ? "с" : "s";
    const cleanModelLabel = base === "ru" ? modelBase : modelBase.replace(/по фото/gi, photoWord).replace(/\(кэш\)/gi, `(${translateBisonSync("кэш", clean) || "cache"})`);
    const refTag = metaInfo?.usedRef && !/по фото|from photo|ze zdjęcia|па фота/i.test(cleanModelLabel) ? ` · ${photoWord}` : "";
    const timeTag = metaInfo?.elapsedSec > 0 ? ` · ⏱\u00A0${metaInfo.elapsedSec}\u00A0${secWord}` : "";
    return `${engineWord}: ${cleanModelLabel}${refTag}${timeTag}`;
  }

  async function refreshBisonAnswerForLanguage(targetLang = getActiveBisonLang()) {
    const cleanLang = String(targetLang || "ru").trim() || "ru";
    if (lastArtworkMeta) {
      const metaEl = document.querySelector(".bison-artwork-meta");
      if (metaEl) metaEl.textContent = formatBisonArtworkMeta(lastArtworkMeta, cleanLang);
    }
    if (answer.dataset.pending) return;

    const myGen = ++bisonTranslateGen;
    const cached = bisonAnswerState.translations?.[cleanLang];
    if (cached) {
      answer.textContent = cached;
      if (answer.parentElement?.querySelector(".bison-speak-btn")) {
        renderBisonVoiceButton(cached, { autoSpeak: false });
      }
      return;
    }

    const origText = bisonAnswerState.origText || String(answer.textContent || "").trim();
    const origLang = bisonAnswerState.origLang || detectBisonTextLang(origText, "ru");
    if (!origText) return;

    if (cleanLang === origLang || (cleanLang === "ru" && origLang === "ru" && !BISON_FOREIGN_FOR_RU_RE.test(origText))) {
      bisonAnswerState.translations[cleanLang] = origText;
      answer.textContent = origText;
      if (answer.parentElement?.querySelector(".bison-speak-btn")) {
        renderBisonVoiceButton(origText, { autoSpeak: false });
      }
      return;
    }

    const hasRu = Boolean(bisonAnswerState.translations?.ru);
    const srcText = hasRu && cleanLang !== "ru" ? bisonAnswerState.translations.ru : origText;
    const srcLang = hasRu && cleanLang !== "ru" ? "ru" : (origLang !== cleanLang ? origLang : "auto");

    try {
      let tr = "";
      if (srcLang === "ru" && cleanLang !== "ru") {
        tr = translateBisonSync(srcText, cleanLang);
      }
      if (!tr && typeof window.__belarusI18n?.translateTextsAsync === "function") {
        const res = await window.__belarusI18n.translateTextsAsync([srcText], cleanLang, { sourceLang: srcLang });
        tr = String(res?.[0] || "").trim();
      }
      if (myGen !== bisonTranslateGen || answer.dataset.pending) return;
      if (tr) {
        bisonAnswerState.translations[cleanLang] = tr;
        answer.textContent = tr;
        if (answer.parentElement?.querySelector(".bison-speak-btn")) {
          renderBisonVoiceButton(tr, { autoSpeak: false });
        }
      }
    } catch {}
  }

  const bisonControls = new Map();
  function applyBisonControl(el, rec) {
    if (!el || !el.isConnected || !rec) return;
    const lang = getActiveBisonLang();
    const tr = lang === "ru" ? rec.ruLabel : (translateBisonSync(rec.ruLabel, lang) || rec.ruLabel);
    el.textContent = (rec.prefix || "") + tr;
    if (lang !== "ru" && rec.ruLabel && !translateBisonSync(rec.ruLabel, lang) && typeof window.__belarusI18n?.translateTextsAsync === "function") {
      window.__belarusI18n.translateTextsAsync([rec.ruLabel], lang).then(() => {
        if (getActiveBisonLang() !== lang || bisonControls.get(el) !== rec || !el.isConnected) return;
        el.textContent = (rec.prefix || "") + (translateBisonSync(rec.ruLabel, lang) || rec.ruLabel);
      }).catch(() => {});
    }
  }
  function setBisonControl(el, prefix, ruLabel) {
    if (!el) return;
    el.setAttribute("data-localized-control", "true");
    const rec = { prefix: prefix || "", ruLabel };
    bisonControls.set(el, rec);
    applyBisonControl(el, rec);
  }
  function refreshBisonControls(e) {
    for (const [el, rec] of bisonControls.entries()) {
      if (!el.isConnected) {
        bisonControls.delete(el);
        continue;
      }
      applyBisonControl(el, rec);
    }
    const nextCode = e?.detail?.code || getActiveBisonLang();
    refreshBisonAnswerForLanguage(nextCode);
  }
  window.addEventListener("belarus:language-changed", refreshBisonControls);
  window.addEventListener("belarus:language-applied", refreshBisonControls);
  document.addEventListener("DOMContentLoaded", refreshBisonControls, { once: true });

  async function localizeBisonText(ruText) {
    const clean = String(ruText || "").trim();
    const lang = getActiveBisonLang();
    if (!clean || lang === "ru") return clean;
    const syncHit = translateBisonSync(clean, lang);
    if (syncHit) return syncHit;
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

  function renderBisonVoiceButton(replyText, { autoSpeak = true } = {}) {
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
    box.append(speakBtn);
    setBisonControl(speakBtn, "🔊 ", "Озвучить ответ");
    const play = () => {
      window.jarvisVoice?.unlock?.();
      const textToRead = bisonAnswerState.translations?.[getActiveBisonLang()] || answer.textContent || clean;
      if (speakBtn.classList.contains("is-speaking") && window.jarvisVoice.isPlaying?.("bison")) {
        window.jarvisVoice.stop();
        speakBtn.classList.remove("is-speaking");
        setBisonControl(speakBtn, "🔊 ", "Озвучить ответ");
        return;
      }
      window.jarvisVoice.speak(
        textToRead,
        (state) => {
          if (state === "loading") {
            speakBtn.classList.add("is-speaking");
            setBisonControl(speakBtn, "⏳ ", "Голос…");
          } else if (state === "playing") {
            speakBtn.classList.add("is-speaking");
            setBisonControl(speakBtn, "⏹ ", "Стоп");
          } else if (state === "ended" || state === "error" || state === "stopped") {
            speakBtn.classList.remove("is-speaking");
            setBisonControl(speakBtn, "🔊 ", "Озвучить ответ");
          }
        },
        "bison"
      );
    };
    speakBtn.addEventListener("click", play);
    if (autoSpeak && window.jarvisVoice?.isEnabled?.("bison")) {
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
    lastArtworkMeta = {
      modelLabel: result?.modelUsed || lastMeta?.modelUsed || "",
      usedRef: Boolean(result?.usedReferencePhoto ?? lastMeta?.usedReferencePhoto),
      elapsedSec: Number(result?.elapsedSec || lastMeta?.elapsedSec || 0),
    };

    controls.replaceChildren();
    const meta = document.createElement("div");
    meta.className = "bison-artwork-meta";
    meta.setAttribute("data-no-translate", "true");
    meta.textContent = formatBisonArtworkMeta(lastArtworkMeta);

    const downloadBtn = document.createElement("button");
    downloadBtn.type = "button";
    downloadBtn.className = "guide-img-btn";
    downloadBtn.addEventListener("click", () => triggerDownload(imageSource));

    const redrawBtn = document.createElement("button");
    redrawBtn.type = "button";
    redrawBtn.className = "guide-img-btn";
    redrawBtn.addEventListener("click", () => {
      if (originalRequest || lastImageRequest) {
        askBison(originalRequest || lastImageRequest, { fresh: true });
      }
    });

    controls.append(meta, downloadBtn, redrawBtn);
    setBisonControl(downloadBtn, "⬇ ", "Скачать");
    setBisonControl(redrawBtn, "🔄 ", "Перерисовать");
  }

  async function generateImage(request, number, options = {}) {
    const artwork = document.getElementById("bison-artwork");
    const artworkImage = document.getElementById("bison-artwork-image");
    lastImageRequest = request;
    try {
      if (typeof window.generateAliceImage !== "function") {
        throw new Error("Генератор изображений не загрузился. Обнови страницу и попробуй ещё раз.");
      }
      answer.dataset.pending = "image";
      answer.textContent = await localizeBisonText("Алиса создаёт изображение…");
      const result = await window.generateAliceImage(request, options);
      if (number !== requestNumber) return;
      const imageSource = result.imageUrl || result.dataUrl;
      artworkImage.src = imageSource;
      artworkImage.hidden = false;
      artwork?.classList.add("has-image");
      renderArtworkControls(artwork, imageSource, result, request);
      const ruDone = "Готово — изображение появилось рядом с моделью зубра.";
      const trDone = await localizeBisonText(ruDone);
      setBisonAnswerResolved(trDone, { origText: ruDone, origLang: "ru", ruText: ruDone });
    } catch (error) {
      if (number !== requestNumber) return;
      answer.dataset.error = "true";
      const ruErr = error.message || "Не удалось создать изображение. Попробуй уточнить описание.";
      const trErr = await localizeBisonText(ruErr);
      setBisonAnswerResolved(trErr, {
        origText: ruErr,
        origLang: detectBisonTextLang(ruErr, getActiveBisonLang()),
      });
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
    answer.dataset.pending = "thinking";
    answer.textContent = await localizeBisonText("Алиса ищет ответ…");
    try {
      if (typeof window.askAliceWithGemini !== "function") {
        throw new Error("ИИ Алиса пока не загрузилась. Обнови страницу и попробуй ещё раз.");
      }
      const langMeta = window.__belarusI18n?.getLanguageMeta?.();
      const activeLang = getActiveBisonLang();
      const langDirective =
        langMeta?.code === "be"
          ? "Answer in Belarusian"
          : langMeta?.code && langMeta.code !== "ru"
            ? `Answer in ${langMeta.enName || langMeta.code}`
            : "Answer in Russian";
      const prompt = `${langDirective} as a friendly guide to Belarusian wildlife. The user asks about the European bison (Bison bonasus). Give a brief, simple answer; do not invent facts or exact numbers. If uncertain, say so. Question: ` + text;
      const reply = await window.askAliceWithGemini(prompt);
      if (number !== requestNumber) return;
      if (reply) {
        let finalResponse = reply;
        if (activeLang !== "ru" && /[\u0400-\u04FF]/.test(reply) && !["be", "bg", "sr", "mk", "kk"].includes(activeLang)) {
          finalResponse = (await window.__belarusI18n?.translateTextAsync?.(reply, activeLang, { sourceLang: "ru" })) || reply;
        }
        const replyLang = detectBisonTextLang(reply, activeLang);
        setBisonAnswerResolved(finalResponse, {
          origText: reply,
          origLang: replyLang,
          ...(replyLang === "ru" ? { ruText: reply } : {}),
        });
        renderBisonVoiceButton(finalResponse);
      } else {
        const ruFallback = "Не получилось подготовить ответ. Попробуй спросить иначе.";
        const trFallback = await localizeBisonText(ruFallback);
        setBisonAnswerResolved(trFallback, { origText: ruFallback, origLang: "ru", ruText: ruFallback });
        renderBisonVoiceButton(trFallback);
      }
    } catch (error) {
      if (number !== requestNumber) return;
      delete answer.dataset.pending;
      answer.dataset.error = "true";
      clearBisonVoiceButton();
      const ruErr = error.message || "Не удалось получить ответ ИИ. Проверь подключение к интернету.";
      const trErr = await localizeBisonText(ruErr);
      setBisonAnswerResolved(trErr, {
        origText: ruErr,
        origLang: detectBisonTextLang(ruErr, getActiveBisonLang()),
      });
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

  window.addEventListener("belarus:artwork-updated", (event) => {
    const detail = event?.detail;
    const artwork = document.getElementById("bison-artwork");
    if (!detail?.imageUrl || !artwork) return;
    lastImageRequest = detail.request || "";
    renderArtworkControls(artwork, detail.imageUrl, detail.result || { modelUsed: "Готовая открытка", elapsedSec: 1 }, detail.request || "");
  });

  if (getActiveBisonLang() !== "ru") {
    refreshBisonAnswerForLanguage(getActiveBisonLang());
  }
})();

