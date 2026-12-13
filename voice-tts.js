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
  const storage = typeof localStorage !== "undefined" ? localStorage : null;
  if (storage) {
    try {
      if (storage.getItem(ALICE_KEY) === null) storage.setItem(ALICE_KEY, "true");
      storage.removeItem(STORAGE_KEY);
    } catch {}
  }

  const enabled = {
    alice: storage ? storage.getItem(ALICE_KEY) !== "false" : true,
    bison: storage ? storage.getItem(STORAGE_KEY + "-bison") === "true" : false,
  };

  const MALE_VOICE_RE = /(dmitr|pavel|ivan|alexander|aleksandr|sergey|nikolai|boris|mikhail|yuri|vladimir|david|george|mark|richard|james|john|paul|michael|guy|stefan|conrad|henri|pablo|diego|luca|ostap|marek|krzysztof|adam|piotr|pawel|jan|tomasz|marco|cosimo|matteo|alessandro|giorgio|daniel|ryan|kevin|brian|andrew|christopher|thomas|hans|karl|lukas|pierre|jean|nicolas|carlos|miguel|jorge|maxim|maksim|artem|fedor|oleg|anton|igor|taras|bohdan|\bmale\b|\bman\b|\bboy\b|\bmister\b)/i;

  function isMaleVoiceName(name) {
    const clean = String(name || "").trim();
    if (!clean) return false;
    return MALE_VOICE_RE.test(clean);
  }

  function romanToInt(roman) {
    const str = String(roman || "").toUpperCase().trim();
    if (!/^[IVXL]{1,7}$/.test(str)) return 0;
    const map = { I: 1, V: 5, X: 10, L: 50 };
    let total = 0;
    for (let i = 0; i < str.length; i += 1) {
      const cur = map[str[i]] || 0;
      const next = map[str[i + 1]] || 0;
      if (cur < next) total -= cur;
      else total += cur;
    }
    return total >= 1 && total <= 30 ? total : 0;
  }

  const RU_ORD_GEN = [
    "", "первого", "второго", "третьего", "четвёртого", "пятого", "шестого", "седьмого",
    "восьмого", "девятого", "десятого", "одиннадцатого", "двенадцатого", "тринадцатого",
    "четырнадцатого", "пятнадцатого", "шестнадцатого", "семнадцатого", "восемнадцатого",
    "девятнадцатого", "двадцатого", "двадцать первого",
  ];
  const RU_ORD_PREP = [
    "", "первом", "втором", "третьем", "четвёртом", "пятом", "шестом", "седьмом",
    "восьмом", "девятом", "десятом", "одиннадцатом", "двенадцатом", "тринадцатом",
    "четырнадцатом", "пятнадцатом", "шестнадцатом", "семнадцатом", "восемнадцатом",
    "девятнадцатом", "двадцатом", "двадцать первом",
  ];
  const BE_ORD_GEN = [
    "", "першага", "другога", "трэцяга", "чацвёртага", "пятага", "шостага", "сёмага",
    "восьмага", "дзявятага", "дзясятага", "адзінаццатага", "дванаццатага", "трынаццатага",
    "чатырнаццатага", "пятнаццатага", "шаснаццатага", "сямнаццатага", "васямнаццатага",
    "дзевятнаццатага", "дваццатага", "дваццаць першага",
  ];
  const PL_ORD_GEN = [
    "", "pierwszego", "drugiego", "trzeciego", "czwartego", "piątego", "szóstego", "siódmego",
    "ósmego", "dziewiątego", "dziesiątego", "jedenastego", "dwunastego", "trzynastego",
    "czternastego", "piętnastego", "szesnastego", "siedemnastego", "osiemnastego",
    "dziewiętnastego", "dwudziestego", "dwudziestego pierwszego",
  ];
  const PL_ORD_LOC = [
    "", "pierwszym", "drugim", "trzecim", "czwartym", "piątym", "szóstym", "siódmym",
    "ósmym", "dziewiątym", "dziesiątym", "jedenastym", "dwunastym", "trzynastym",
    "czternastym", "piętnastym", "szesnastym", "siedemnastym", "osiemnastym",
    "dziewiętnastym", "dwudziestym", "dwudziestym pierwszym",
  ];
  const EN_ORD = [
    "", "first", "second", "third", "fourth", "fifth", "sixth", "seventh",
    "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth",
    "fourteenth", "fifteenth", "sixteenth", "seventeenth", "eighteenth",
    "nineteenth", "twentieth", "twenty-first",
  ];
  const IT_ORD = [
    "", "primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo",
    "ottavo", "nono", "decimo", "undicesimo", "dodicesimo", "tredicesimo",
    "quattordicesimo", "quindicesimo", "sedicesimo", "diciassettesimo", "diciottesimo",
    "diciannovesimo", "ventesimo", "ventunesimo",
  ];

  function toOrdinalWord(table, n) {
    return (n >= 1 && n < table.length && table[n]) ? table[n] : String(n);
  }

  function phonetizeBelarusianForTts(raw) {
    let text = String(raw || "");
    text = text
      .replace(/([бвгджзклмнпрстфхцчш])['’ʼ]([еёюяі])/gi, "$1ъ$2")
      .replace(/['’ʼ]/g, "")
      .replace(/ў/g, "у")
      .replace(/Ў/g, "У")
      .replace(/і/g, "и")
      .replace(/І/g, "И")
      .replace(/(^|\s)некалькі/gi, "$1некальки")
      .replace(/([чжш]|шч|дж)ы/g, "$1и")
      .replace(/([ЧЖШ])Ы/g, "$1И");
    return text;
  }

  function normalizeTextForTts(rawText, lang = "ru") {
    const cleanLang = String(lang || "ru").trim().toLowerCase() || "ru";
    const base = cleanLang.split("-")[0];
    let text = String(rawText || "")
      .replace(/https?:\/\/\S+/gi, "")
      .replace(/[*_`#>]+/g, " ")
      .replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u23E9-\u23FA\u25A0-\u25FF]/gu, " ")
      .replace(/[🔊🔇⏳▶■⏹⬇🔄⚙☁⚡📍🛠✓✦♥♡↗▾▴]/g, " ")
      .replace(/\s*[·•→]\s*/g, ", ")
      .replace(/\s+[—–]\s+/g, ", ");

    if (base === "ru") {
      text = text
        .replace(/~/g, " около ")
        .replace(/№\s*/g, "номер ")
        .replace(/(?<!\p{L})ВКЛ(?!\p{L})/gu, "Великого Княжества Литовского")
        .replace(/(\d+)\s*гг\./giu, "$1 годов")
        .replace(/(\d+)\s*г\./giu, "$1 года")
        .replace(/(?<!\p{L})г\.\s+/giu, "города ")
        .replace(/(?<!\p{L})им\.\s+/giu, "имени ")
        .replace(/(?<!\p{L})ул\.\s+/giu, "улица ")
        .replace(/(?<!\p{L})бывш\.\s+/giu, "бывшая ")
        .replace(/(\d+(?:[.,]\d+)?)\s*км(?!\p{L})/giu, "$1 километров")
        .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, "$1 метров")
        .replace(/(\d+)\s*ч\s+(\d+)\s*мин(?!\p{L})/giu, "$1 часов $2 минут")
        .replace(/(\d+)\s*ч(?!\p{L})/giu, "$1 часов")
        .replace(/(\d+)\s*мин(?!\p{L})/giu, "$1 минут")
        .replace(/(?<!\p{L})(?:в|во)\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:вв\.|веках|веке)(?!\p{L})/giu, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `в ${toOrdinalWord(RU_ORD_PREP, n1)} — ${toOrdinalWord(RU_ORD_PREP, n2)} веках` : _;
        })
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:вв\.|веков|века|век)(?!\p{L})/giu, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `${toOrdinalWord(RU_ORD_GEN, n1)} — ${toOrdinalWord(RU_ORD_GEN, n2)} веков` : _;
        })
        .replace(/(?<!\p{L})(?:в|во)\s+([IVXL]{1,6})\s*(?:в\.|веке)(?!\p{L})/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `в ${toOrdinalWord(RU_ORD_PREP, n1)} веке` : _;
        })
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:в\.|века|век)(?!\p{L})/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${toOrdinalWord(RU_ORD_GEN, n1)} века` : _;
        })
        .replace(/(?<!\p{L})Немана(?!\p{L})/gu, "Нёмана")
        .replace(/(?<!\p{L})Неман(?!\p{L})/gu, "Нёман");
    } else if (base === "be") {
      text = text
        .replace(/~/g, " каля ")
        .replace(/№\s*/g, "нумар ")
        .replace(/(?<!\p{L})ВКЛ(?!\p{L})/gu, "Вялікага Княства Літоўскага")
        .replace(/(\d+)\s*гг\./giu, "$1 гадоў")
        .replace(/(\d+)\s*г\./giu, "$1 года")
        .replace(/(?<!\p{L})г\.\s+/giu, "горада ")
        .replace(/(?<!\p{L})імя\s+/giu, "імя ")
        .replace(/(?<!\p{L})ім\.\s+/giu, "імя ")
        .replace(/(?<!\p{L})вул\.\s+/giu, "вуліца ")
        .replace(/(?<!\p{L})стст\./giu, "стагоддзяў")
        .replace(/(\d+(?:[.,]\d+)?)\s*км(?!\p{L})/giu, "$1 кіламетраў")
        .replace(/(\d+(?:[.,]\d+)?)\s*м(?!\p{L})/giu, "$1 метраў")
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:стст\.|ст\.|стагоддзяў|стагоддзя|стагоддзі)(?!\p{L})/giu, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `${toOrdinalWord(BE_ORD_GEN, n1)} — ${toOrdinalWord(BE_ORD_GEN, n2)} стагоддзяў` : _;
        })
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:ст\.|стагоддзя|стагоддзі|стагоддзе)(?!\p{L})/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${toOrdinalWord(BE_ORD_GEN, n1)} стагоддзя` : _;
        });
    } else if (base === "pl") {
      text = text
        .replace(/~/g, " około ")
        .replace(/№\s*/g, "numer ")
        .replace(/(?<!\p{L})(?:WKL|WŁ)(?!\p{L})/gu, "Wielkiego Księstwa Litewskiego")
        .replace(/(?<!\p{L})św\.\s+(Zofii|Trójcy|Anny|Barbar\p{L}*|Elżbiet\p{L}*|Helen\p{L}*|Marii)/giu, "świętej $1")
        .replace(/(?<!\p{L})św\.\s+/giu, "świętego ")
        .replace(/(?<!\p{L})ok\.\s+/giu, "około ")
        .replace(/(?<!\p{L})tys\.\s+/giu, "tysięcy ")
        .replace(/(?<!\p{L})ul\.\s+/giu, "ulica ")
        .replace(/(?<!\p{L})nr\s+/giu, "numer ")
        .replace(/(\d{3,4})\s*r\./giu, "$1 roku")
        .replace(/(\d+)\s*w\./giu, "$1 wieku")
        .replace(/(\d+(?:[.,]\d+)?)\s*km(?!\p{L})/giu, "$1 kilometrów")
        .replace(/(\d+(?:[.,]\d+)?)\s*godz\./giu, "$1 godzin")
        .replace(/(?<!\p{L})w\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `w ${toOrdinalWord(PL_ORD_LOC, n1)} – ${toOrdinalWord(PL_ORD_LOC, n2)} wieku` : _;
        })
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `${toOrdinalWord(PL_ORD_GEN, n1)} – ${toOrdinalWord(PL_ORD_GEN, n2)} wieku` : _;
        })
        .replace(/(?<!\p{L})w\s+([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `w ${toOrdinalWord(PL_ORD_LOC, n1)} wieku` : _;
        })
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:w\.|wieku|wiek)(?!\p{L})/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${toOrdinalWord(PL_ORD_GEN, n1)} wieku` : _;
        });
    } else if (base === "en") {
      text = text
        .replace(/~/g, " about ")
        .replace(/№\s*/g, "number ")
        .replace(/\b([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*(?:centuries|century|c\.)/gi, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `${toOrdinalWord(EN_ORD, n1)} to ${toOrdinalWord(EN_ORD, n2)} centuries` : _;
        })
        .replace(/\b([IVXL]{1,6})\s*(?:century|centuries|c\.)/gi, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${toOrdinalWord(EN_ORD, n1)} century` : _;
        })
        .replace(/(\d+)\s*km\b/gi, "$1 kilometers")
        .replace(/(\d+)\s*m\b/gi, "$1 meters");
    } else if (base === "it") {
      text = text
        .replace(/~/g, " circa ")
        .replace(/№\s*/g, "numero ")
        .replace(/\bsecoli\s+([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\b/gi, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `secoli ${toOrdinalWord(IT_ORD, n1)} e ${toOrdinalWord(IT_ORD, n2)}` : _;
        })
        .replace(/\b([IVXL]{1,6})\s*[–—-]\s*([IVXL]{1,6})\s*secol[io]\b/gi, (_, r1, r2) => {
          const n1 = romanToInt(r1);
          const n2 = romanToInt(r2);
          return n1 && n2 ? `secoli ${toOrdinalWord(IT_ORD, n1)} e ${toOrdinalWord(IT_ORD, n2)}` : _;
        })
        .replace(/\b([IVXL]{1,6})\s*secolo\b/gi, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? `${toOrdinalWord(IT_ORD, n1)} secolo` : _;
        })
        .replace(/(\d+)\s*km\b/gi, "$1 chilometri")
        .replace(/(\d+)\s*m\b/gi, "$1 metri");
    } else {
      text = text
        .replace(/~/g, " ")
        .replace(/№\s*/g, " ")
        .replace(/(?<!\p{L})([IVXL]{1,6})\s*(?:century|secolo|siècle|siglo|Jahrhundert|Jh\.|ст\.|в\.|w\.)/giu, (_, r1) => {
          const n1 = romanToInt(r1);
          return n1 ? String(n1) : _;
        });
    }

    return text
      .replace(/[«»„“”"()[\]]/g, " ")
      .replace(/\s+/g, " ")
      .replace(/\s+([,.;:!?])/g, "$1")
      .trim()
      .slice(0, 3000);
  }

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
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    } catch {}
    if (typeof prevCb === "function") {
      try {
        prevCb("stopped");
      } catch {}
    }
  }

  function getActiveLangMeta() {
    try {
      const meta = typeof window !== "undefined" ? window.__belarusI18n?.getLanguageMeta?.() : null;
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
    const s = typeof window !== "undefined" ? window.speechSynthesis : null;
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
        setTimeout(finish, 180);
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

    const femaleOnly = pool.filter((v) => !isMaleVoiceName(v.name));
    if (!femaleOnly.length) return null;

    return (
      femaleOnly
        .map((voice) => {
          const n = voice.name.toLowerCase();
          let score = /(neural|natural|online|google)/.test(n) ? 60 : 0;
          if (/microsoft/.test(n)) score += 30;
          if (/(alisa|alice|polina|lesya|arina|daria|dasha|alena|alyona|victoria|vika|yulia|maria|masha|anna|anya|elena|irina|svetlana|aria|jenny|eva|sarah|emma|clara|samantha|zofia|paulina|maja|katja|hedda|amelie|denise|lucia|helena|elsa|joanna|nanami|sunhi|xiaoxiao|kore|zira|hazel|susan|catherine|helen|linda|agnieszka)/i.test(n)) score += 200;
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

  function splitSpeechSentences(text, maxLen = 190) {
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

  async function systemVoice(text, state, id, preNormalized = false) {
    const s = typeof window !== "undefined" ? window.speechSynthesis : null;
    if (!s || typeof SpeechSynthesisUtterance === "undefined") {
      throw Error("Системный синтез речи недоступен.");
    }
    const activeLang = getActiveLang();
    const v = await russianVoice(activeLang);
    if (id !== run) return;
    if (!v) {
      throw Error("Подходящий женский голос в браузере не найден.");
    }

    const baseText = preNormalized ? text : normalizeTextForTts(text, activeLang);
    const speakText = activeLang.toLowerCase().startsWith("be") && v && /^ru/i.test(v.lang || "")
      ? phonetizeBelarusianForTts(baseText)
      : baseText;
    const parts = splitSpeechSentences(speakText, 180);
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
        q.voice = v;
        q.lang = v?.lang || toBcp47Lang(activeLang);
        q.rate = 1.02;
        q.pitch = 1.16;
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

  async function fetchWithTimeout(url, options, parentSignal, timeoutMs = 4800) {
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

  async function playHumanWorkerTts(cleanChunk, controller, meta = getActiveLangMeta()) {
    const endpoints = getTtsEndpoints();
    if (!endpoints.length) {
      throw Error("Сервис озвучки не настроен.");
    }
    let lastError = null;
    for (const url of endpoints) {
      if (controller.signal.aborted) throw new DOMException("Aborted", "AbortError");
      try {
        const r = await fetchWithTimeout(
          url,
          {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "audio/*" },
            body: JSON.stringify({ mode: "tts", text: cleanChunk, lang: meta.code, langName: meta.enName || meta.code }),
          },
          controller.signal,
          4800,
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
        if (cleanLang !== "ru" && (ttsProvider.includes("neural voice (ru)") || ttsProvider === "google cloud tts")) {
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
    const meta = getActiveLangMeta();
    const clean = normalizeTextForTts(text, meta.code);
    if (!clean) {
      activeChannel = null;
      activeStateCb = null;
      state("ended");
      return;
    }
    state("loading");
    const c = new AbortController();
    activeReq = c;

    const chunks = splitSpeechSentences(clean, 190);
    let notifiedPlaying = false;
    try {
      // Primary: single female voice from Cloudflare / /api/alice-worker with pipelined chunks for 1–4s startup
      let nextPromise = chunks.length ? playHumanWorkerTts(chunks[0], c, meta) : Promise.resolve(null);
      for (let i = 0; i < chunks.length; i += 1) {
        if (id !== run || c.signal.aborted) return;
        const blob = await nextPromise;
        if (id !== run || c.signal.aborted) return;
        nextPromise = i + 1 < chunks.length ? playHumanWorkerTts(chunks[i + 1], c, meta) : null;
        await playBlobOnce(blob, id, () => {
          if (id === run && !notifiedPlaying) {
            notifiedPlaying = true;
            state("playing");
          }
        });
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
      if (workerErr?.name === "NotAllowedError") {
        activeReq = null;
        cleanupAudio();
        activeChannel = null;
        activeStateCb = null;
        state("error", workerErr);
        return;
      }
      // Offline-only strictly female browser fallback if Cloudflare / proxy cannot be reached
      try {
        await systemVoice(clean, state, id, true);
      } catch (fallbackErr) {
        if (id !== run || c.signal.aborted) return;
        activeReq = null;
        cleanupAudio();
        activeChannel = null;
        activeStateCb = null;
        state("error", workerErr || fallbackErr);
        return;
      }
    }
    if (id === run) {
      activeReq = null;
      activeChannel = null;
      activeStateCb = null;
      state("ended");
    }
  }

  function setEnabled(value, channel = "alice") {
    if (!(channel in enabled)) return;
    enabled[channel] = Boolean(value);
    const key = channel === "alice" ? ALICE_KEY : `alice-speak-replies-${channel}`;
    storage?.setItem?.(key, String(enabled[channel]));
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("alice-voice-setting", { detail: { channel, enabled: enabled[channel] } }));
    }
    if (!enabled[channel] && activeChannel === channel) stop();
  }

  if (typeof window !== "undefined") {
    window.jarvisVoice = {
      speak,
      stop,
      unlock,
      isPlaying: (channel = "") =>
        Boolean(activeReq || (audioEl && !audioEl.paused) || window.speechSynthesis?.speaking) &&
        (!channel || activeChannel === channel),
      isEnabled: (channel = "alice") => Boolean(enabled[channel]),
      setEnabled,
      _utils: { isMaleVoiceName, phonetizeBelarusianForTts, normalizeTextForTts, splitSpeechSentences },
    };
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { isMaleVoiceName, phonetizeBelarusianForTts, normalizeTextForTts, splitSpeechSentences };
  }
})();
