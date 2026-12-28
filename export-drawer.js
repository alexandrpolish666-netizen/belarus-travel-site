(() => {
  if (typeof window === "undefined" || typeof document === "undefined") return;

  const host = String(window.location?.hostname || "").toLowerCase();
  const search = String(window.location?.search || "");
  const isTelegramMiniApp = Boolean(
    window.Telegram?.WebApp?.initData ||
      document.documentElement.classList.contains("tg-miniapp") ||
      document.body?.classList.contains("tg-miniapp"),
  );
  const isProductionGhPages = host === "alexandrpolish666-netizen.github.io";
  const isPreviewHost =
    !isProductionGhPages &&
    !isTelegramMiniApp &&
    (host.endsWith(".run.app") ||
      host.includes("googleusercontent") ||
      host === "localhost" ||
      host === "127.0.0.1" ||
      /[?&]export=1\b/.test(search));

  if (!isPreviewHost) return;

  const DEV_RESTRICTED_PATHS = new Set([
    "server.js",
    "bot.mjs",
    "cloudflare-worker/index.js",
    "cloudflare-worker-index.js",
    "cloudflare-worker/README.md",
    "Dockerfile",
    "package.json",
  ]);
  let devExportEnabled = false;
  let healthChecked = false;
  async function checkDevExportCapability() {
    if (healthChecked) return devExportEnabled;
    healthChecked = true;
    try {
      const res = await fetch("/api/health", { credentials: "same-origin", cache: "no-store" });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        devExportEnabled = Boolean(data?.devExport);
      }
    } catch {
      devExportEnabled = false;
    }
    return devExportEnabled;
  }

  const FILE_GROUPS = [
    {
      title: "Обновить в Cloudflare Worker (озвучка + хаб генерации фото)",
      items: [
        { path: "cloudflare-worker/src/index.js", label: "cloudflare-worker/src/index.js", hint: "Основной воркер (#1): Fish Audio (1–10), R2 кэш и авто-переключение на запасные воркеры #2–#10 при лимите" },
        { path: "cloudflare-worker/relay-worker.js", label: "cloudflare-worker/relay-worker.js", hint: "Короткий код для 9 запасных аккаунтов Cloudflare (#2–#10, без секретов — только AI binding)" },
        { path: "cloudflare-worker/wrangler.toml", label: "cloudflare-worker/wrangler.toml", hint: "Конфигурация воркера (если деплоите через Wrangler)" },
      ],
    },
    {
      title: "Обновлённые файлы сайта",
      items: [
        { path: "voice-tts.js", label: "voice-tts.js", hint: "Защита от сбоев предзагрузки и чистая озвучка через Cloudflare / Gemini Kore / be-BY - soft" },
        { path: "tts-hydrogen.js", label: "tts-hydrogen.js", hint: "Беларуская арфаэпія (мінская норма, націскі U+0301 праз Gemini) и фонетика be-BY - soft" },
        { path: "real-road-routing.js", label: "real-road-routing.js", hint: "Безопасное переключение карт Яндекс ↔ Google ↔ OpenFreeMap без ошибок" },
        { path: "motion-craft.js", label: "motion-craft.js", hint: "Интерактивная подсветка карточек и плавная анимация интерфейса" },
        { path: "winter-vibe.css", label: "winter-vibe.css", hint: "Антикварное оформление, стеклянная шапка, музейная типографика и сетка карточек" },
        { path: "index.html", label: "index.html", hint: "Обновлённые версии скриптов, чистые карточки и оптимизированная загрузка (v20261227-4)" },
        { path: "sw.js", label: "sw.js", hint: "Актуальная версия кэша Service Worker (v20261227-9)" },
        { path: "i18n.js", label: "i18n.js", hint: "Отмена старых переводов при быстром переключении языков без ошибок 429" },
        { path: "export-drawer.js", label: "export-drawer.js", hint: "Выгрузка актуального кода Cloudflare Worker и обновлённых файлов сайта" },
        { path: "server.js", label: "server.js", hint: "Кэш tts:v12-hydrogen, ударения Gemini U+0301 -> Cloudflare TTS" },
        { path: "cloudflare-worker/index.js", label: "cloudflare-worker/index.js", hint: "Дополнительная копия Cloudflare Worker" },
        { path: "cloudflare-worker-index.js", label: "cloudflare-worker-index.js", hint: "Компактная версия Cloudflare Worker" },
        { path: "bot.mjs", label: "bot.mjs", hint: "Голосовая озвучка бота без чтения инструкций вслух" },
      ],
    },
    {
      title: "Остальные скрипты и стили сайта",
      items: [
        { path: "site-polish.css", label: "site-polish.css", hint: "Оформление макета и карточек" },
        { path: "winter-vibe.js", label: "winter-vibe.js", hint: "Снегопад, сугробы на карточках и стряхивание мышкой" },
        { path: "travel-enhancements.js", label: "travel-enhancements.js", hint: "Локальные архивные фото 19 мест в «Было / Стало»" },
        { path: "travel-enhancements.css", label: "travel-enhancements.css", hint: "Отображение архивных снимков" },
        { path: "travel-companion-ui.js", label: "travel-companion-ui.js", hint: "Паспорт, маршруты по дням и конструктор" },
        { path: "travel-companion-ui.css", label: "travel-companion-ui.css", hint: "Стили маршрутов по дням" },
        { path: "route-geometries.js", label: "route-geometries.js", hint: "Геометрии дорожных маршрутов" },
        { path: "alice-ai.js", label: "alice-ai.js", hint: "Чистые ответы Алисы и актуальная логика мини-чата" },
        { path: "i18n.css", label: "i18n.css", hint: "Контраст активной кнопки языка и адаптивная шапка" },
        { path: "i18n-dicts.js", label: "i18n-dicts.js", hint: "Мгновенные словари (BE, EN, PL)" },
        { path: "i18n-data.js", label: "i18n-data.js", hint: "Локализованные данные 19 мест и маршрутов (BE, EN, PL)" },
        { path: "guide.js", label: "guide.js", hint: "Логика гида и мультиязычная озвучка" },
        { path: "guide.css", label: "guide.css", hint: "Стили чата Алисы" },
        { path: "bison-guide.js", label: "bison-guide.js", hint: "Озвучка и кнопки зубра" },
        { path: "bison-guide.css", label: "bison-guide.css", hint: "Стили блока зубра" },
        { path: "image-config.js", label: "image-config.js", hint: "Пул из 10 Cloudflare Workers и 3 API-ключей Яндекс Карт" },
        { path: "telegram-miniapp.js", label: "telegram-miniapp.js", hint: "Telegram Mini App" },
        { path: "telegram-miniapp.css", label: "telegram-miniapp.css", hint: "Стили Mini App" },
      ],
    },
    {
      title: "Деплой бота",
      items: [
        { path: "Dockerfile", label: "Dockerfile", hint: "Контейнер для Render / HF Spaces" },
      ],
    },
  ];

  function injectStyles() {
    if (document.getElementById("aistudio-export-style")) return;
    const style = document.createElement("style");
    style.id = "aistudio-export-style";
    style.textContent = `
      .ais-export-tab {
        position: fixed;
        left: max(18px, env(safe-area-inset-left));
        bottom: max(18px, env(safe-area-inset-bottom));
        top: auto;
        transform: none;
        z-index: 850;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        height: 38px;
        padding: 0 14px;
        border: 1px solid var(--green-deep, #3f1e0e);
        border-radius: 999px;
        background: linear-gradient(135deg, #6a3519, #47210e);
        color: #fbf1da;
        font: 600 12.5px/1 var(--font-body, "Lora", Georgia, serif);
        box-shadow: 0 8px 22px rgba(34, 15, 5, 0.28);
        cursor: pointer;
        transition: transform 0.16s ease, background 0.16s ease, box-shadow 0.16s ease;
      }
      .ais-export-tab:hover {
        transform: translateY(-1px);
        background: linear-gradient(135deg, #7a3e1e, #542812);
        box-shadow: 0 10px 26px rgba(34, 15, 5, 0.34);
      }
      @media (max-width: 650px) {
        .ais-export-tab {
          bottom: max(14px, env(safe-area-inset-bottom));
          left: max(14px, env(safe-area-inset-left));
          width: 40px;
          height: 40px;
          justify-content: center;
          padding: 0;
          border-radius: 50%;
        }
        .ais-export-tab-label {
          display: none;
        }
      }
      .ais-export-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9991;
        background: rgba(24, 12, 5, 0.48);
        backdrop-filter: blur(3px);
      }
      .ais-export-drawer {
        position: fixed;
        top: 0;
        left: 0;
        bottom: 0;
        z-index: 9992;
        width: min(440px, 94vw);
        background: linear-gradient(180deg, #faf1dc 0%, #f1dfb5 100%);
        color: var(--ink, #2f1b0f);
        border-right: 1px solid var(--line-strong, rgba(88, 44, 22, 0.34));
        box-shadow: 12px 0 36px rgba(24, 12, 5, 0.32);
        display: flex;
        flex-direction: column;
        font-family: var(--font-body, "Lora", Georgia, serif);
      }
      .ais-export-drawer[hidden],
      .ais-export-backdrop[hidden] {
        display: none;
      }
      .ais-export-head {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 12px;
        padding: 16px 16px 12px;
        border-bottom: 1px solid var(--line, rgba(88, 44, 22, 0.18));
        background: rgba(88, 44, 22, 0.06);
      }
      .ais-export-head h2 {
        margin: 0;
        font: 700 20px/1.2 var(--font-display, "Cormorant Garamond", Georgia, serif);
        color: var(--ink, #2f1b0f);
      }
      .ais-export-head p {
        margin: 4px 0 0;
        font-size: 12px;
        line-height: 1.35;
        color: #6b4628;
      }
      .ais-export-close {
        width: 32px;
        height: 32px;
        flex: 0 0 auto;
        border-radius: 999px;
        border: 1px solid rgba(113, 55, 19, 0.3);
        background: rgba(255, 248, 232, 0.72);
        color: #402311;
        font-size: 18px;
        line-height: 1;
        cursor: pointer;
      }
      .ais-export-close:hover {
        background: #713713;
        color: #f8e5bf;
      }
      .ais-export-bulk {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px;
        padding: 12px 16px;
        border-bottom: 1px solid rgba(113, 55, 19, 0.16);
      }
      .ais-export-zip-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        text-align: center;
        min-height: 40px;
        padding: 7px 10px;
        border-radius: 10px;
        border: 1px solid #713713;
        background: #713713;
        color: #f8e5bf;
        font-size: 12px;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
      }
      .ais-export-zip-btn:hover {
        background: #55280c;
      }
      .ais-export-zip-btn.alt {
        background: rgba(255, 248, 232, 0.75);
        color: #402311;
      }
      .ais-export-zip-btn.alt:hover {
        background: #fff5e1;
      }
      .ais-export-body {
        flex: 1 1 auto;
        overflow-y: auto;
        padding: 12px 16px 18px;
      }
      .ais-export-group {
        margin-bottom: 14px;
      }
      .ais-export-group-title {
        margin: 0 0 8px;
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.08em;
        color: #843d14;
      }
      .ais-export-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .ais-export-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        border-radius: 10px;
        background: rgba(255, 248, 234, 0.72);
        border: 1px solid rgba(113, 55, 19, 0.18);
      }
      .ais-export-meta {
        min-width: 0;
        flex: 1 1 auto;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .ais-export-meta strong {
        font-size: 12.5px;
        font-weight: 600;
        color: #3a1f0e;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .ais-export-meta span {
        font-size: 11px;
        color: #725033;
      }
      .ais-export-actions {
        flex: 0 0 auto;
        display: flex;
        align-items: center;
        gap: 5px;
      }
      .ais-export-dl {
        flex: 0 0 auto;
        padding: 6px 9px;
        border-radius: 8px;
        border: 1px solid rgba(113, 55, 19, 0.35);
        background: #f5dcb0;
        color: #402311;
        font-size: 11.5px;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
        white-space: nowrap;
      }
      .ais-export-dl.copy {
        background: #713713;
        color: #f8e5bf;
        border-color: #713713;
      }
      .ais-export-dl:hover {
        background: #55280c;
        color: #f8e5bf;
      }
      .ais-export-code-modal {
        position: fixed;
        inset: 0;
        z-index: 9998;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 18px;
        background: rgba(24, 12, 5, 0.72);
        backdrop-filter: blur(4px);
      }
      .ais-export-code-box {
        width: min(760px, 100%);
        max-height: 86vh;
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 16px;
        border-radius: 16px;
        border: 1.5px solid #c27117;
        background: #f8e5bf;
        color: #402311;
        box-shadow: 0 24px 60px rgba(18, 8, 3, 0.45);
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      }
      .ais-export-code-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .ais-export-code-top strong {
        font-size: 14px;
        word-break: break-all;
      }
      .ais-export-code-area {
        width: 100%;
        height: 360px;
        max-height: 56vh;
        padding: 10px;
        border-radius: 10px;
        border: 1px solid rgba(113, 55, 19, 0.35);
        background: #fffaf0;
        color: #2b180b;
        font: 12px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        resize: vertical;
      }
      .ais-export-code-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        font-size: 12px;
      }
      .ais-export-note {
        margin-top: 10px;
        padding: 10px 12px;
        border-radius: 10px;
        background: rgba(113, 55, 19, 0.09);
        border: 1px dashed rgba(113, 55, 19, 0.28);
        font-size: 11.5px;
        line-height: 1.45;
        color: #4f2c16;
      }
      .ais-export-note code {
        background: rgba(255, 248, 232, 0.8);
        padding: 1px 4px;
        border-radius: 4px;
        font-size: 11px;
      }
    `;
    document.head.appendChild(style);
  }

  async function fetchFileText(filePath) {
    const cleanPath = String(filePath || "").replace(/^\/+/, "");
    const apiUrl = `/api/download?file=${encodeURIComponent(cleanPath)}`;
    let res = await fetch(apiUrl);
    if (!res.ok) {
      res = await fetch(`/${cleanPath}`);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res.text();
  }

  async function tryWriteClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // fallback below (e.g. iframe clipboard restriction)
      }
    }
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.top = "-9999px";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return Boolean(ok);
    } catch {
      return false;
    }
  }

  function openCodeCopyModal(filePath, content) {
    document.getElementById("ais-export-code-modal")?.remove();
    const modal = document.createElement("div");
    modal.id = "ais-export-code-modal";
    modal.className = "ais-export-code-modal";
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");

    const box = document.createElement("div");
    box.className = "ais-export-code-box";

    const top = document.createElement("div");
    top.className = "ais-export-code-top";
    const title = document.createElement("strong");
    title.textContent = `Код файла: ${filePath}`;
    const close = document.createElement("button");
    close.type = "button";
    close.className = "ais-export-close";
    close.textContent = "×";
    close.setAttribute("aria-label", "Закрыть окно кода");
    top.append(title, close);

    const area = document.createElement("textarea");
    area.className = "ais-export-code-area";
    area.readOnly = true;
    area.value = content;

    const foot = document.createElement("div");
    foot.className = "ais-export-code-foot";
    const tip = document.createElement("span");
    tip.textContent = "Код выделен: нажмите Ctrl+C (или кнопку справа), чтобы скопировать целиком.";
    const copyAgainBtn = document.createElement("button");
    copyAgainBtn.type = "button";
    copyAgainBtn.className = "ais-export-dl copy";
    copyAgainBtn.textContent = "Копировать всё";
    foot.append(tip, copyAgainBtn);

    const dismiss = () => modal.remove();
    close.addEventListener("click", dismiss);
    modal.addEventListener("click", (ev) => {
      if (ev.target === modal) dismiss();
    });
    copyAgainBtn.addEventListener("click", async () => {
      area.focus();
      area.select();
      const ok = await tryWriteClipboard(content);
      copyAgainBtn.textContent = ok ? "✓ Скопировано" : "Нажмите Ctrl+C";
    });

    box.append(top, area, foot);
    modal.appendChild(box);
    document.body.appendChild(modal);
    area.focus();
    area.select();
  }

  async function copySingleFile(filePath, buttonEl) {
    const cleanPath = String(filePath || "").replace(/^\/+/, "");
    if (buttonEl) buttonEl.textContent = "⏳";
    try {
      const content = await fetchFileText(cleanPath);
      const copied = await tryWriteClipboard(content);
      if (!copied) {
        openCodeCopyModal(cleanPath, content);
      }
      if (buttonEl) {
        buttonEl.textContent = copied ? "✓ Скопировано" : "Открыто";
        setTimeout(() => {
          buttonEl.textContent = "Копировать";
        }, 1800);
      }
    } catch {
      if (buttonEl) {
        buttonEl.textContent = "Ошибка";
        setTimeout(() => {
          buttonEl.textContent = "Копировать";
        }, 1800);
      }
    }
  }

  async function downloadSingleFile(filePath, buttonEl) {
    const cleanPath = String(filePath || "").replace(/^\/+/, "");
    const fileName = cleanPath.split("/").pop() || "file.txt";
    if (buttonEl) buttonEl.textContent = "⏳";
    try {
      const apiUrl = `/api/download?file=${encodeURIComponent(cleanPath)}`;
      let res = await fetch(apiUrl);
      if (!res.ok) {
        res = await fetch(`/${cleanPath}`);
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 2500);
      if (buttonEl) {
        buttonEl.textContent = "✓";
        setTimeout(() => {
          buttonEl.textContent = "Скачать";
        }, 1600);
      }
    } catch {
      if (buttonEl) {
        buttonEl.textContent = "Ошибка";
        setTimeout(() => {
          buttonEl.textContent = "Скачать";
        }, 1800);
      }
    }
  }

  const CLIENT_CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      t[i] = c >>> 0;
    }
    return t;
  })();

  function crc32Bytes(u8) {
    let c = 0xffffffff;
    for (let i = 0; i < u8.length; i++) {
      c = CLIENT_CRC_TABLE[(c ^ u8[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  }

  function isValidZipBytes(u8) {
    if (!(u8 instanceof Uint8Array) || u8.length < 22) return false;
    // Local file header PK\x03\x04
    if (u8[0] !== 0x50 || u8[1] !== 0x4b || u8[2] !== 0x03 || u8[3] !== 0x04) return false;
    // End of central directory signature PK\x05\x06 within last 65KB
    const minPos = Math.max(0, u8.length - 65558);
    for (let i = u8.length - 22; i >= minPos; i--) {
      if (u8[i] === 0x50 && u8[i + 1] === 0x4b && u8[i + 2] === 0x05 && u8[i + 3] === 0x06) {
        return true;
      }
    }
    return false;
  }

  function buildClientZipBlob(entries) {
    const encoder = new TextEncoder();
    const now = new Date();
    const yr = Math.max(1980, now.getFullYear());
    const dosTime = (((now.getHours() & 0x1f) << 11) | ((now.getMinutes() & 0x3f) << 5) | ((now.getSeconds() >> 1) & 0x1f)) >>> 0;
    const dosDate = ((((yr - 1980) & 0x7f) << 9) | (((now.getMonth() + 1) & 0x0f) << 5) | (now.getDate() & 0x1f)) >>> 0;

    const localParts = [];
    const centralParts = [];
    let offset = 0;

    for (const entry of entries) {
      const nameBytes = encoder.encode(entry.path);
      const data = entry.bytes;
      const crc = crc32Bytes(data);
      const hasNonAscii = /[^\x00-\x7f]/.test(entry.path);
      const flags = hasNonAscii ? 0x0800 : 0;

      const lfh = new Uint8Array(30);
      const lv = new DataView(lfh.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, flags, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, dosTime, true);
      lv.setUint16(12, dosDate, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, nameBytes.length, true);
      lv.setUint16(28, 0, true);
      localParts.push(lfh, nameBytes, data);

      const cdh = new Uint8Array(46);
      const cv = new DataView(cdh.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, flags, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, dosTime, true);
      cv.setUint16(14, dosDate, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, nameBytes.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0x20, true);
      cv.setUint32(42, offset, true);
      centralParts.push(cdh, nameBytes);

      offset += lfh.length + nameBytes.length + data.length;
    }

    let cdSize = 0;
    for (const p of centralParts) cdSize += p.length;

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, entries.length, true);
    ev.setUint16(10, entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);

    return new Blob([...localParts, ...centralParts, eocd], { type: "application/zip" });
  }

  async function fetchFileBytesForZip(filePath) {
    const cleanPath = String(filePath || "").replace(/^\/+/, "");
    const urls = [`/api/download?file=${encodeURIComponent(cleanPath)}`, `/${cleanPath}`];
    for (const url of urls) {
      try {
        const res = await fetch(url, { credentials: "same-origin", cache: "no-store" });
        if (!res.ok) continue;
        const ct = String(res.headers.get("content-type") || "").toLowerCase();
        if (!/\.html?$/i.test(cleanPath) && ct.includes("text/html")) continue;
        const buf = new Uint8Array(await res.arrayBuffer());
        if (buf.length === 0) continue;
        return buf;
      } catch {
        // try next URL
      }
    }
    return null;
  }

  function triggerBlobDownload(blob, fileName) {
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
  }

  async function downloadZipArchive(scope, archiveName, buttonEl) {
    const prevText = buttonEl ? buttonEl.textContent : "";
    if (buttonEl) {
      buttonEl.disabled = true;
      buttonEl.textContent = "⏳ Собираю…";
    }
    try {
      let zipBlob = null;
      try {
        const res = await fetch(`/api/download-zip?scope=${encodeURIComponent(scope)}`, {
          credentials: "same-origin",
          cache: "no-store",
        });
        const ct = String(res.headers.get("content-type") || "").toLowerCase();
        if (res.ok && !ct.includes("text/html")) {
          const bytes = new Uint8Array(await res.arrayBuffer());
          if (isValidZipBytes(bytes)) {
            zipBlob = new Blob([bytes], { type: "application/zip" });
          }
        }
      } catch {
        // fallback to client-side ZIP assembly below
      }

      if (!zipBlob) {
        const rawPaths =
          scope === "updated"
            ? [...FILE_GROUPS[0].items.map((x) => x.path), ...FILE_GROUPS[1].items.map((x) => x.path)]
            : Array.from(
                new Set([
                  ...FILE_GROUPS.flatMap((g) => g.items.map((x) => x.path)),
                  "belarus-fallback.svg",
                  "alisa-avatar.jpg",
                  "alisa-avatar.png",
                  "firebase-config.js",
                  "cloudflare-worker/README.md",
                  "package.json",
                ]),
              );
        const paths = devExportEnabled ? rawPaths : rawPaths.filter((p) => !DEV_RESTRICTED_PATHS.has(p));
        const fetched = await Promise.all(
          paths.map(async (p) => ({ path: p, bytes: await fetchFileBytesForZip(p) })),
        );
        const validEntries = fetched.filter((x) => x.bytes instanceof Uint8Array && x.bytes.length > 0);
        if (!validEntries.length) throw new Error("Не удалось загрузить файлы для архива.");
        zipBlob = buildClientZipBlob(validEntries);
      }

      triggerBlobDownload(zipBlob, archiveName);
      if (buttonEl) {
        buttonEl.textContent = "✓ Готово";
        setTimeout(() => {
          buttonEl.textContent = prevText;
        }, 1800);
      }
    } catch {
      if (buttonEl) {
        buttonEl.textContent = "Ошибка";
        setTimeout(() => {
          buttonEl.textContent = prevText;
        }, 2000);
      }
    } finally {
      if (buttonEl) buttonEl.disabled = false;
    }
  }

  function mountDrawer() {
    if (document.getElementById("ais-export-tab")) return;
    injectStyles();

    const tab = document.createElement("button");
    tab.id = "ais-export-tab";
    tab.type = "button";
    tab.className = "ais-export-tab";
    tab.setAttribute("data-open-export-drawer", "1");
    tab.setAttribute("aria-expanded", "false");
    const getActiveExportLang = () =>
      (typeof window.__belarusI18n?.getLanguage === "function"
        ? window.__belarusI18n.getLanguage()
        : typeof window.getBelarusLanguage === "function"
          ? window.getBelarusLanguage()
          : document.documentElement?.lang || "ru") || "ru";
    const TAB_LABEL_FALLBACK = {
      ru: "Файлы сайта",
      be: "Файлы сайта",
      en: "Site files",
      pl: "Pliki strony",
      it: "File del sito",
      de: "Website-Dateien",
      fr: "Fichiers du site",
      es: "Archivos del sitio",
    };
    const getTabLabel = () => {
      const l = String(getActiveExportLang()).trim() || "ru";
      if (l === "ru") return "Файлы сайта";
      const synced = window.__belarusI18n?.translateTextSync?.("Файлы сайта", l);
      if (synced) return synced;
      return TAB_LABEL_FALLBACK[l] || "Файлы сайта";
    };
    const iconSpan = document.createElement("span");
    iconSpan.setAttribute("aria-hidden", "true");
    iconSpan.textContent = "📥";
    const labelSpanInit = document.createElement("span");
    labelSpanInit.className = "ais-export-tab-label";
    labelSpanInit.textContent = getTabLabel();
    tab.replaceChildren(iconSpan, labelSpanInit);
    tab.setAttribute("aria-label", getTabLabel());
    tab.title = getTabLabel();
    const syncExportTabLabel = () => {
      const l = String(getActiveExportLang()).trim() || "ru";
      const txt = getTabLabel();
      const labelSpan = tab.querySelector(".ais-export-tab-label");
      if (labelSpan) labelSpan.textContent = txt;
      tab.setAttribute("aria-label", txt);
      tab.title = txt;
      if (
        l !== "ru" &&
        !TAB_LABEL_FALLBACK[l] &&
        !window.__belarusI18n?.translateTextSync?.("Файлы сайта", l) &&
        typeof window.__belarusI18n?.translateTextAsync === "function"
      ) {
        window.__belarusI18n
          .translateTextAsync("Файлы сайта", l)
          .then((tr) => {
            if (!tr || String(getActiveExportLang()).trim() !== l) return;
            if (labelSpan) labelSpan.textContent = tr;
            tab.setAttribute("aria-label", tr);
            tab.title = tr;
          })
          .catch(() => {});
      }
    };
    window.addEventListener("belarus:language-changed", syncExportTabLabel);
    window.addEventListener("belarus:language-applied", syncExportTabLabel);
    window.addEventListener("belarus-language-changed", syncExportTabLabel);

    const backdrop = document.createElement("div");
    backdrop.className = "ais-export-backdrop";
    backdrop.hidden = true;

    const drawer = document.createElement("aside");
    drawer.id = "ais-export-drawer";
    drawer.className = "ais-export-drawer";
    drawer.setAttribute("aria-label", "Скачать файлы проекта");
    drawer.hidden = true;

    const head = document.createElement("div");
    head.className = "ais-export-head";
    const headCopy = document.createElement("div");
    headCopy.innerHTML = `<h2>Файлы проекта</h2><p>Копируйте код или скачивайте файлы для Cloudflare Worker, GitHub и Render</p>`;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ais-export-close";
    closeBtn.setAttribute("aria-label", "Закрыть панель файлов");
    closeBtn.textContent = "×";
    head.append(headCopy, closeBtn);

    const bulk = document.createElement("div");
    bulk.className = "ais-export-bulk";
    const zipUpdated = document.createElement("button");
    zipUpdated.type = "button";
    zipUpdated.id = "ais-zip-updated";
    zipUpdated.className = "ais-export-zip-btn";
    zipUpdated.textContent = "📥 Обновлённые (.zip)";
    zipUpdated.addEventListener("click", () => downloadZipArchive("updated", "belarus-guide-updated.zip", zipUpdated));

    const zipAll = document.createElement("button");
    zipAll.type = "button";
    zipAll.id = "ais-zip-site";
    zipAll.className = "ais-export-zip-btn alt";
    zipAll.textContent = "📥 Весь сайт (.zip)";
    zipAll.addEventListener("click", () => downloadZipArchive("site", "belarus-guide-site.zip", zipAll));
    bulk.append(zipUpdated, zipAll);

    const body = document.createElement("div");
    body.className = "ais-export-body";

    const renderFileGroups = () => {
      body.replaceChildren();
      for (const group of FILE_GROUPS) {
        const visibleItems = devExportEnabled
          ? group.items
          : group.items.filter((item) => !DEV_RESTRICTED_PATHS.has(item.path));
        if (!visibleItems.length) continue;

        const section = document.createElement("section");
        section.className = "ais-export-group";
        const h3 = document.createElement("h3");
        h3.className = "ais-export-group-title";
        h3.textContent = group.title;
        const list = document.createElement("div");
        list.className = "ais-export-list";

        for (const item of visibleItems) {
          const row = document.createElement("div");
          row.className = "ais-export-row";
          const meta = document.createElement("div");
          meta.className = "ais-export-meta";
          const nameEl = document.createElement("strong");
          nameEl.textContent = item.label;
          nameEl.title = item.path;
          const hintEl = document.createElement("span");
          hintEl.textContent = item.hint;
          meta.append(nameEl, hintEl);

          const actions = document.createElement("div");
          actions.className = "ais-export-actions";

          const copyBtn = document.createElement("button");
          copyBtn.type = "button";
          copyBtn.className = "ais-export-dl copy";
          copyBtn.textContent = "Копировать";
          copyBtn.addEventListener("click", () => copySingleFile(item.path, copyBtn));

          const dlBtn = document.createElement("button");
          dlBtn.type = "button";
          dlBtn.className = "ais-export-dl";
          dlBtn.textContent = "⬇ Скачать";
          dlBtn.addEventListener("click", () => downloadSingleFile(item.path, dlBtn));

          actions.append(copyBtn, dlBtn);
          row.append(meta, actions);
          list.appendChild(row);
        }

        section.append(h3, list);
        body.appendChild(section);
      }

      const envNote = document.createElement("div");
      envNote.className = "ais-export-note";
      envNote.innerHTML =
        `<strong>Схема «1 главный Cloudflare Worker (#1) + 9 запасных (#2–#10)»:</strong><br>` +
        `1. <strong>Главный воркер (#1)</strong> (<code>cloudflare-worker/src/index.js</code>): хранит R2-кэш, секреты <code>FISH_API_1</code> … <code>FISH_API_10</code> и ссылки на 9 запасных воркеров (в коде <code>DEFAULT_CF_RELAY_WORKERS</code> или в секретах <code>CF_RELAY_URL_2</code> … <code>CF_RELAY_URL_10</code>). Когда лимит 10 000 Neurons закончится, #1 сам передаст генерацию на #2 → #3 … → #10, сохранит фото в свой R2 и вернётся к #1 после сброса квоты.<br>` +
        `2. <strong>9 запасных воркеров (#2–#10)</strong>: вставьте код <code>cloudflare-worker/relay-worker.js</code> в другие аккаунты Cloudflare и подключите только биндинг <code>AI</code> (<em>Workers AI</em>) — секреты там не нужны. Затем пришлите мне их <code>workers.dev</code> ссылки.<br>` +
        `3. <strong>3 ключа Яндекс Карт</strong>: впишите до 3 ключей в <code>image-config.js</code> (<code>YANDEX_MAPS_API_KEYS</code>). При лимите система сама перейдёт на #2 → #3 и вернётся к #1 после сброса.`;
      body.appendChild(envNote);
    };

    renderFileGroups();
    checkDevExportCapability().then((allowed) => {
      if (allowed) renderFileGroups();
    });

    drawer.append(head, bulk, body);

    let lastTriggerEl = null;
    const setOpen = (open, restoreFocus = false, triggerEl = null) => {
      drawer.hidden = !open;
      backdrop.hidden = !open;
      if (triggerEl) lastTriggerEl = triggerEl;
      document.querySelectorAll("[data-open-export-drawer]").forEach((el) => {
        el.setAttribute("aria-expanded", open ? "true" : "false");
      });
      if (open) closeBtn.focus();
      else if (restoreFocus && lastTriggerEl?.isConnected) lastTriggerEl.focus();
    };

    window.openBelarusExportDrawer = (triggerEl = null) => setOpen(true, false, triggerEl);
    window.addEventListener("belarus:open-export-drawer", (e) => {
      setOpen(true, false, e?.detail?.trigger || null);
    });
    document.addEventListener("click", (e) => {
      const trigger = e.target?.closest?.("[data-open-export-drawer]");
      if (!trigger) return;
      e.preventDefault();
      setOpen(drawer.hidden, false, trigger);
    });

    closeBtn.addEventListener("click", () => setOpen(false, true));
    backdrop.addEventListener("click", () => setOpen(false, true));
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      const codeModal = document.getElementById("ais-export-code-modal");
      if (codeModal) {
        codeModal.remove();
        return;
      }
      if (!drawer.hidden) setOpen(false, true);
    });

    document.body.append(tab, backdrop, drawer);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountDrawer);
  } else {
    mountDrawer();
  }
})();
