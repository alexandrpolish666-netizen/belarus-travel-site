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
      title: "Обновлённые сейчас",
      items: [
        { path: "alice-ai.js", label: "alice-ai.js", hint: "Puter.js + HF + резервы для сайта" },
        { path: "bot.mjs", label: "bot.mjs", hint: "Telegram-бот (HF пул + Zhipu + G4F)" },
        { path: "cloudflare-worker/src/index.js", label: "cloudflare-worker/src/index.js", hint: "Cloudflare Worker (Zhipu + HF + FLUX)" },
        { path: "index.html", label: "index.html", hint: "Главная страница сайта" },
        { path: "export-drawer.js", label: "export-drawer.js", hint: "Боковая панель выгрузки (опц.)" },
      ],
    },
    {
      title: "Скрипты и стили сайта",
      items: [
        { path: "image-config.js", label: "image-config.js", hint: "URL Cloudflare Worker" },
        { path: "guide.js", label: "guide.js", hint: "Чат гида Алисы" },
        { path: "bison-guide.js", label: "bison-guide.js", hint: "Мастерская и вопрос зубру" },
        { path: "voice-tts.js", label: "voice-tts.js", hint: "Озвучка историй" },
        { path: "telegram-miniapp.js", label: "telegram-miniapp.js", hint: "Telegram Mini App" },
        { path: "guide.css", label: "guide.css", hint: "Стили гида" },
        { path: "bison-guide.css", label: "bison-guide.css", hint: "Стили блока с зубром" },
        { path: "telegram-miniapp.css", label: "telegram-miniapp.css", hint: "Стили Mini App" },
      ],
    },
    {
      title: "Деплой бота и воркера",
      items: [
        { path: "Dockerfile", label: "Dockerfile", hint: "Контейнер для Render / HF Spaces" },
        { path: "cloudflare-worker/wrangler.toml", label: "cloudflare-worker/wrangler.toml", hint: "Конфиг Cloudflare Worker" },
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
        left: 0;
        top: 46%;
        transform: translateY(-50%);
        z-index: 9990;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        padding: 11px 14px 11px 12px;
        border: 1px solid #c27117;
        border-left: 0;
        border-radius: 0 14px 14px 0;
        background: linear-gradient(135deg, #5c2b10, #713713);
        color: #f8e5bf;
        font: 600 13px/1.2 Georgia, "Times New Roman", serif;
        box-shadow: 0 8px 24px rgba(34, 15, 5, 0.34);
        cursor: pointer;
        transition: transform 0.18s ease, background 0.18s ease, padding 0.18s ease;
      }
      .ais-export-tab:hover {
        padding-left: 16px;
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
        left: 0;
        bottom: 0;
        z-index: 9992;
        width: min(390px, 92vw);
        background: linear-gradient(180deg, #f6deb0 0%, #ecc585 100%);
        color: #402311;
        border-right: 1px solid rgba(113, 55, 19, 0.35);
        box-shadow: 12px 0 36px rgba(34, 15, 5, 0.34);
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
    `;
    document.head.appendChild(style);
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

  function mountDrawer() {
    if (document.getElementById("ais-export-tab")) return;
    injectStyles();

    const tab = document.createElement("button");
    tab.id = "ais-export-tab";
    tab.type = "button";
    tab.className = "ais-export-tab";
    tab.setAttribute("aria-expanded", "false");
    tab.innerHTML = `<span aria-hidden="true">📥</span><span>Файлы сайта</span>`;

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
    headCopy.innerHTML = `<h2>Файлы проекта</h2><p>Скачайте обновлённые файлы для GitHub Pages, Cloudflare Worker и Render</p>`;
    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ais-export-close";
    closeBtn.setAttribute("aria-label", "Закрыть панель файлов");
    closeBtn.textContent = "×";
    head.append(headCopy, closeBtn);

    const bulk = document.createElement("div");
    bulk.className = "ais-export-bulk";
    const zipUpdated = document.createElement("a");
    zipUpdated.className = "ais-export-zip-btn";
    zipUpdated.href = "/api/download-zip?scope=updated";
    zipUpdated.download = "belarus-guide-updated.zip";
    zipUpdated.textContent = "⬇ Обновлённые (.zip)";

    const zipAll = document.createElement("a");
    zipAll.className = "ais-export-zip-btn alt";
    zipAll.href = "/api/download-zip?scope=site";
    zipAll.download = "belarus-guide-site.zip";
    zipAll.textContent = "⬇ Весь сайт (.zip)";
    bulk.append(zipUpdated, zipAll);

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

    const envNote = document.createElement("div");
    envNote.className = "ais-export-note";
    envNote.innerHTML =
      `<strong>Переменные для Render / Cloudflare (по желанию):</strong><br>` +
      `• <code>HF_TOKENS</code> — 5–8 токенов Hugging Face через запятую (или <code>HF_TOKEN_1</code>…<code>HF_TOKEN_8</code>)<br>` +
      `• <code>ZHIPU_API_KEY</code> — мгновенный резерв CogView-3-Flash (2–3 сек)<br>` +
      `• <code>G4F_API_URL</code> — прокси G4F для DALL-E 3 / Flux<br>` +
      `Все прежние ключи и резервы (Cloudflare, ModelScope/Qwen, SiliconFlow, Pollinations, AI Horde) сохранены.`;
    body.appendChild(envNote);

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
