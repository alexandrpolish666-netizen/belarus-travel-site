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

  const FILE_GROUPS = [
    {
      title: "Обновлённые и новые для GitHub",
      items: [
        { path: "index.html", label: "index.html", hint: "Реальные дороги на карте, синхронизация, PWA" },
        { path: "real-road-routing.js", label: "real-road-routing.js", hint: "Маршруты по трассам (OSRM + карта Leaflet + этапы)" },
        { path: "route-geometries.js", label: "route-geometries.js", hint: "Предзагруженные реальные трассы по Беларуси (офлайн)" },
        { path: "site-polish.css", label: "site-polish.css", hint: "Общий музейно-книжный дизайн, шрифты, радиусы и кнопки" },
        { path: "travel-companion-ui.js", label: "travel-companion-ui.js", hint: "Кликабельные города на карте, шеринг, чек-лист, бюджет, PWA" },
        { path: "travel-companion-ui.css", label: "travel-companion-ui.css", hint: "Стили карты маршрутов и блоков поездки" },
        { path: "travel-enhancements.js", label: "travel-enhancements.js", hint: "Голосовой микрофон как в Gemini, афиша, паспорт" },
        { path: "travel-enhancements.css", label: "travel-enhancements.css", hint: "Стили микрофона и доп. разделов" },
        { path: "guide.js", label: "guide.js", hint: "Чат гида Алисы (настройки ИИ свернуты в кнопку «ИИ»)" },
        { path: "guide.css", label: "guide.css", hint: "Единые стили кнопок в окне гида Алисы" },
        { path: "bison-guide.css", label: "bison-guide.css", hint: "Убран дубликат правил блока «Спроси зубра»" },
        { path: "alice-ai.js", label: "alice-ai.js", hint: "Вход и автонастройка Cloudflare в 1 клик + ИИ-открытки" },
        { path: "image-config.js", label: "image-config.js", hint: "URL Worker + автосинхронизация с ботом" },
        { path: "manifest.webmanifest", label: "manifest.webmanifest", hint: "Манифест установки как приложения (PWA)" },
        { path: "sw.js", label: "sw.js", hint: "Офлайн-кэш карточек, аудио и фото" },
        { path: "icon.svg", label: "icon.svg", hint: "Векторная иконка сайта" },
        { path: "pwa-192x192.png", label: "pwa-192x192.png", hint: "Иконка приложения 192×192" },
        { path: "pwa-512x512.png", label: "pwa-512x512.png", hint: "Иконка приложения 512×512" },
        { path: "pwa-maskable-512x512.png", label: "pwa-maskable-512x512.png", hint: "Адаптивная иконка Android (maskable)" },
        { path: "apple-touch-icon.png", label: "apple-touch-icon.png", hint: "Иконка для iPhone / iPad (180×180)" },
        { path: "bot.mjs", label: "bot.mjs", hint: "Двусторонняя синхронизация избранного и профиля" },
        { path: "cloudflare-worker/src/index.js", label: "cloudflare-worker/src/index.js", hint: "Cloudflare Worker (корректное удаление из избранного)" },
        { path: "cloudflare-worker/index.js", label: "cloudflare-worker/index.js", hint: "Зеркало кода Cloudflare Worker" },
        { path: "telegram-miniapp.js", label: "telegram-miniapp.js", hint: "Авто-обновление при возврате в Mini App" },
        { path: "export-drawer.js", label: "export-drawer.js", hint: "Правая панель выгрузки (скрыта на GitHub Pages)" },
      ],
    },
    {
      title: "Остальные скрипты и стили",
      items: [
        { path: "alice-ai.js", label: "alice-ai.js", hint: "Puter.js + HF + резервы для сайта" },
        { path: "image-config.js", label: "image-config.js", hint: "URL Cloudflare Worker" },
        { path: "guide.js", label: "guide.js", hint: "Чат гида Алисы" },
        { path: "bison-guide.js", label: "bison-guide.js", hint: "Мастерская и вопрос зубру" },
        { path: "voice-tts.js", label: "voice-tts.js", hint: "Озвучка историй" },
        { path: "travel-enhancements.js", label: "travel-enhancements.js", hint: "Афиша, паспорт, фото-бинго" },
        { path: "guide.css", label: "guide.css", hint: "Стили гида" },
        { path: "bison-guide.css", label: "bison-guide.css", hint: "Стили блока с зубром" },
        { path: "telegram-miniapp.css", label: "telegram-miniapp.css", hint: "Стили Mini App" },
        { path: "travel-enhancements.css", label: "travel-enhancements.css", hint: "Стили доп. разделов" },
      ],
    },
    {
      title: "Деплой бота и воркера",
      items: [
        { path: "Dockerfile", label: "Dockerfile", hint: "Контейнер для Render / HF Spaces" },
        { path: "cloudflare-worker/wrangler.toml", label: "cloudflare-worker/wrangler.toml", hint: "Конфиг Cloudflare Worker" },
        { path: ".env.example", label: ".env.example", hint: "Шаблон переменных окружения" },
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
        right: 0;
        left: auto;
        top: 42%;
        transform: translateY(-50%);
        z-index: 9990;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 11px 12px 11px 14px;
        border: 1px solid #c27117;
        border-right: 0;
        border-radius: 14px 0 0 14px;
        background: linear-gradient(135deg, #5c2b10, #713713);
        color: #f8e5bf;
        font: 600 13px/1.2 Georgia, "Times New Roman", serif;
        box-shadow: -6px 8px 24px rgba(34, 15, 5, 0.34);
        cursor: pointer;
        transition: transform 0.18s ease, background 0.18s ease, padding 0.18s ease;
      }
      .ais-export-tab:hover {
        padding-right: 16px;
        background: linear-gradient(135deg, #713713, #8b4519);
      }
      .ais-export-backdrop {
        position: fixed;
        inset: 0;
        z-index: 9991;
        background: rgba(28, 14, 6, 0.42);
        backdrop-filter: blur(2px);
      }
      .ais-export-drawer {
        position: fixed;
        top: 0;
        right: 0;
        left: auto;
        bottom: 0;
        z-index: 9992;
        width: min(400px, 92vw);
        background: linear-gradient(180deg, #f6deb0 0%, #ecc585 100%);
        color: #402311;
        border-left: 1px solid rgba(113, 55, 19, 0.35);
        box-shadow: -12px 0 36px rgba(34, 15, 5, 0.34);
        display: flex;
        flex-direction: column;
        font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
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
        border-bottom: 1px solid rgba(113, 55, 19, 0.2);
        background: rgba(113, 55, 19, 0.08);
      }
      .ais-export-head h2 {
        margin: 0;
        font: 700 17px/1.25 Georgia, "Times New Roman", serif;
        color: #402311;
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
      .ais-export-zip-btn:disabled {
        opacity: 0.65;
        cursor: wait;
      }
      .ais-export-zip-btn.alt {
        background: rgba(255, 248, 232, 0.78);
        color: #402311;
      }
      .ais-export-zip-btn.alt:hover {
        background: #fff5e1;
      }
      .ais-export-zip-btn.wide {
        grid-column: 1 / -1;
        min-height: 34px;
        font-size: 11.5px;
      }
      .ais-export-status {
        grid-column: 1 / -1;
        margin: 0;
        font-size: 11px;
        color: #5d3519;
        text-align: center;
      }
      .ais-export-status:empty {
        display: none;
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
        gap: 10px;
        padding: 8px 10px;
        border-radius: 10px;
        background: rgba(255, 248, 234, 0.72);
        border: 1px solid rgba(113, 55, 19, 0.18);
      }
      .ais-export-meta {
        min-width: 0;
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
      .ais-export-dl {
        flex: 0 0 auto;
        padding: 6px 10px;
        border-radius: 8px;
        border: 1px solid rgba(113, 55, 19, 0.35);
        background: #f5dcb0;
        color: #402311;
        font-size: 12px;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
      }
      .ais-export-dl:hover {
        background: #713713;
        color: #f8e5bf;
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
      @media (max-width: 650px) {
        .ais-export-tab span:last-child {
          display: none;
        }
        .ais-export-tab {
          padding: 11px 10px 11px 12px;
        }
      }
    `;
    document.head.appendChild(style);
  }

  function triggerBlobDownload(blob, fileName) {
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(blobUrl), 3000);
  }

  async function downloadArchive(scope, fileName, buttonEl, statusEl) {
    const origText = buttonEl.textContent;
    buttonEl.disabled = true;
    buttonEl.textContent = "⏳ Собираю…";
    if (statusEl) statusEl.textContent = "Формирую ZIP-архив…";
    try {
      const res = await fetch(`/api/download-zip?scope=${encodeURIComponent(scope)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      triggerBlobDownload(blob, fileName);
      buttonEl.textContent = "✓ Скачано";
      if (statusEl) statusEl.textContent = `Архив ${fileName} готов.`;
      setTimeout(() => {
        buttonEl.textContent = origText;
      }, 2200);
    } catch {
      buttonEl.textContent = "Ошибка";
      if (statusEl) statusEl.textContent = "Не удалось скачать архив. Попробуйте ещё раз.";
      setTimeout(() => {
        buttonEl.textContent = origText;
      }, 2200);
    } finally {
      buttonEl.disabled = false;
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
      triggerBlobDownload(blob, fileName);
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

  function mountDrawer() {
    if (document.getElementById("ais-export-tab")) return;
    injectStyles();

    const tab = document.createElement("button");
    tab.id = "ais-export-tab";
    tab.type = "button";
    tab.className = "ais-export-tab";
    tab.setAttribute("aria-expanded", "false");
    tab.setAttribute("aria-label", "Открыть панель скачивания файлов для обновления");
    tab.innerHTML = `<span aria-hidden="true">📥</span><span>Архив / Файлы</span>`;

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
    headCopy.innerHTML = `<h2>Файлы для обновления</h2><p>Скачайте ZIP-архив или отдельные файлы, чтобы залить в GitHub, Render и Cloudflare Worker</p>`;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ais-export-close";
    closeBtn.setAttribute("aria-label", "Закрыть панель файлов");
    closeBtn.textContent = "×";
    head.append(headCopy, closeBtn);

    const bulk = document.createElement("div");
    bulk.className = "ais-export-bulk";
    const statusEl = document.createElement("p");
    statusEl.className = "ais-export-status";
    statusEl.setAttribute("aria-live", "polite");

    const zipUpdated = document.createElement("button");
    zipUpdated.type = "button";
    zipUpdated.className = "ais-export-zip-btn";
    zipUpdated.textContent = "⬇ Обновлённые (.zip)";
    zipUpdated.addEventListener("click", () =>
      downloadArchive("updated", "belarus-guide-updated.zip", zipUpdated, statusEl),
    );

    const zipCode = document.createElement("button");
    zipCode.type = "button";
    zipCode.className = "ais-export-zip-btn alt";
    zipCode.textContent = "⬇ Весь код (.zip)";
    zipCode.addEventListener("click", () =>
      downloadArchive("site", "belarus-guide-code.zip", zipCode, statusEl),
    );

    const zipFull = document.createElement("button");
    zipFull.type = "button";
    zipFull.className = "ais-export-zip-btn alt wide";
    zipFull.textContent = "📦 Полный бэкап с аудио и 3D-моделями (.zip)";
    zipFull.addEventListener("click", () =>
      downloadArchive("full", "belarus-guide-full.zip", zipFull, statusEl),
    );

    bulk.append(zipUpdated, zipCode, zipFull, statusEl);

    const body = document.createElement("div");
    body.className = "ais-export-body";

    for (const group of FILE_GROUPS) {
      const section = document.createElement("section");
      section.className = "ais-export-group";
      const h3 = document.createElement("h3");
      h3.className = "ais-export-group-title";
      h3.textContent = group.title;
      const list = document.createElement("div");
      list.className = "ais-export-list";

      for (const item of group.items) {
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

        const dlBtn = document.createElement("button");
        dlBtn.type = "button";
        dlBtn.className = "ais-export-dl";
        dlBtn.textContent = "Скачать";
        dlBtn.addEventListener("click", () => downloadSingleFile(item.path, dlBtn));

        row.append(meta, dlBtn);
        list.appendChild(row);
      }

      section.append(h3, list);
      body.appendChild(section);
    }

    const note = document.createElement("div");
    note.className = "ais-export-note";
    note.innerHTML =
      `<strong>Как обновить репозиторий:</strong><br>` +
      `1. Нажмите <code>Обновлённые (.zip)</code> и распакуйте архив.<br>` +
      `2. Замените файлы в корне репозитория GitHub (папку <code>cloudflare-worker</code> тоже).<br>` +
      `3. После пуша GitHub Pages и бот обновятся, а для воркера выполните деплой <code>cloudflare-worker/src/index.js</code>.<br>` +
      `На основном сайте GitHub Pages и в Telegram Mini App эта кнопка скрыта автоматически.`;
    body.appendChild(note);

    drawer.append(head, bulk, body);

    const setOpen = (open) => {
      drawer.hidden = !open;
      backdrop.hidden = !open;
      tab.setAttribute("aria-expanded", open ? "true" : "false");
    };

    tab.addEventListener("click", () => setOpen(drawer.hidden));
    closeBtn.addEventListener("click", () => setOpen(false));
    backdrop.addEventListener("click", () => setOpen(false));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !drawer.hidden) setOpen(false);
    });

    document.body.append(tab, backdrop, drawer);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountDrawer);
  } else {
    mountDrawer();
  }
})();
