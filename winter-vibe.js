(() => {
  "use strict";

  const STORAGE_KEY = "belarus_winter_vibe_v1";
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };

  let winterEnabled = true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "off") winterEnabled = false;
  } catch {}

  document.documentElement.dataset.winter = winterEnabled ? "on" : "off";

  const BULB_PALETTE = [
    { hot: "#fff4ca", color: "#f2ba54", deep: "#be6f19", halo: "rgba(242, 186, 84, 0.72)" }, // warm honey gold
    { hot: "#fff8eb", color: "#fae1ae", deep: "#c79a49", halo: "rgba(250, 225, 174, 0.7)" }, // champagne ivory
    { hot: "#ffd8c7", color: "#dc5a3a", deep: "#962814", halo: "rgba(220, 90, 58, 0.65)" },  // festive cranberry
    { hot: "#d6f5e3", color: "#4da378", deep: "#215a3f", halo: "rgba(77, 163, 120, 0.62)" }, // pine emerald
  ];

  // ---------------- 1. Silky Scroll Reveal ----------------
  function initSmoothReveals() {
    const targets = [
      ...document.querySelectorAll(
        "main > section:not(.hero), .places .place, .stop, .creature, .event-card, .questcard, .passport-shell, .closing"
      ),
    ];
    if (!targets.length) return;

    if (reducedMotionQuery.matches || !("IntersectionObserver" in window)) {
      targets.forEach((el) => {
        el.dataset.reveal = "shown";
      });
      return;
    }

    const vh = window.innerHeight || 900;
    const observer = new IntersectionObserver(
      (entries, obs) => {
        let waveIdx = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          const delay = Math.min(waveIdx, 5) * 55;
          el.style.setProperty("--reveal-delay", `${delay}ms`);
          el.dataset.reveal = "shown";
          waveIdx += 1;
          obs.unobserve(el);
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -32px 0px" }
    );

    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.94) {
        el.dataset.reveal = "shown";
      } else {
        el.dataset.reveal = "pending";
        observer.observe(el);
      }
    }

    // Re-observe newly rendered cards when filters or region tabs change
    const placesGrid = document.querySelector(".places");
    if (placesGrid && "MutationObserver" in window) {
      const mo = new MutationObserver(() => {
        const cards = [...placesGrid.querySelectorAll(".place")];
        cards.forEach((card, idx) => {
          if (card.dataset.reveal) return;
          card.style.setProperty("--reveal-delay", `${Math.min(idx % 6, 4) * 45}ms`);
          card.dataset.reveal = "shown";
        });
        attachSnowCapsToPlaces();
      });
      mo.observe(placesGrid, { childList: true });
    }
  }

  // ---------------- 2. Sculpted Snow Drift Caps (thaleora.de style) ----------------
  function drawSnowCap(canvas, seed) {
    const host = canvas.parentElement;
    if (!host) return;
    const cssW = Math.max(120, Math.round(host.clientWidth || 360));
    const cssH = canvas.classList.contains("winter-snow-cap--footer") ? 24 : canvas.classList.contains("winter-snow-cap--header") ? 18 : 22;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const isHeader = canvas.classList.contains("winter-snow-cap--header");
    const waves = Math.max(4, Math.round(cssW / 95));
    const baseY = isHeader ? 3 : cssH * 0.56;
    const pts = [];
    const steps = 40;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = t * cssW;
      const edgeTaper = Math.sin(Math.min(1, t * 8) * (Math.PI / 2)) * Math.sin(Math.min(1, (1 - t) * 8) * (Math.PI / 2));
      const bump =
        Math.sin(t * Math.PI * waves + seed) * (isHeader ? 2.8 : 4.2) +
        Math.cos(t * Math.PI * (waves * 1.7) + seed * 1.7) * (isHeader ? 1.8 : 2.3);
      const y = isHeader
        ? 4 + Math.max(0, 5.5 + bump) * edgeTaper
        : baseY - bump * 0.65 - edgeTaper * 3.5;
      pts.push({ x, y });
    }

    ctx.save();
    ctx.beginPath();
    if (isHeader) {
      ctx.moveTo(0, 0);
      ctx.lineTo(cssW, 0);
      ctx.lineTo(cssW, pts[pts.length - 1].y);
      for (let i = pts.length - 2; i >= 0; i--) {
        const next = pts[i + 1];
        const curr = pts[i];
        ctx.quadraticCurveTo(next.x, next.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
      }
      ctx.lineTo(0, pts[0].y);
      ctx.closePath();
    } else {
      ctx.moveTo(0, baseY + 5);
      for (let i = 0; i < pts.length - 1; i++) {
        const curr = pts[i];
        const next = pts[i + 1];
        ctx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) / 2, (curr.y + next.y) / 2);
      }
      ctx.lineTo(cssW, baseY + 5);
      ctx.quadraticCurveTo(cssW * 0.5, cssH + 2, 0, baseY + 5);
      ctx.closePath();
    }

    const grad = ctx.createLinearGradient(0, 0, 0, cssH);
    grad.addColorStop(0, "rgba(255, 253, 248, 0.98)");
    grad.addColorStop(0.65, "rgba(248, 242, 229, 0.95)");
    grad.addColorStop(1, "rgba(232, 223, 206, 0.9)");

    ctx.shadowColor = "rgba(86, 52, 24, 0.16)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  function ensureSnowCap(el, extraClass = "", seedOffset = 0) {
    if (!el || el.querySelector(":scope > .winter-snow-cap")) return;
    el.classList.add("winter-snow-host");
    const c = document.createElement("canvas");
    c.className = `winter-snow-cap ${extraClass}`.trim();
    c.setAttribute("aria-hidden", "true");
    c.dataset.snowSeed = String(1.3 + seedOffset * 0.9);
    el.appendChild(c);
    drawSnowCap(c, Number(c.dataset.snowSeed));
  }

  function attachSnowCapsToPlaces() {
    document.querySelectorAll(".places .place").forEach((card, idx) => {
      ensureSnowCap(card, "", idx + 1);
    });
  }

  function initSnowCaps() {
    const header = document.querySelector("header");
    if (header) ensureSnowCap(header, "winter-snow-cap--header", 0.4);

    const staticTargets = [
      { sel: ".map-workspace", cls: "", seed: 1.2 },
      { sel: ".route-featured-banner", cls: "", seed: 2.1 },
      { sel: ".collection", cls: "", seed: 3.4 },
      { sel: ".events-shell", cls: "", seed: 4.5 },
      { sel: ".passport-shell", cls: "", seed: 5.2 },
      { sel: ".closing", cls: "", seed: 6.1 },
      { sel: "footer", cls: "winter-snow-cap--footer", seed: 7.3 },
    ];
    staticTargets.forEach(({ sel, cls, seed }) => {
      const el = document.querySelector(sel);
      if (el) ensureSnowCap(el, cls, seed);
    });
    attachSnowCapsToPlaces();

    let resizeTimer = 0;
    window.addEventListener(
      "resize",
      () => {
        clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(() => {
          document.querySelectorAll(".winter-snow-cap").forEach((c) => {
            drawSnowCap(c, Number(c.dataset.snowSeed || 1));
          });
        }, 140);
      },
      { passive: true }
    );
  }

  // ---------------- 3. Warm Festive Fairy-Light Garlands ----------------
  function attachGarland(container, bulbCount = 14) {
    if (!container || container.querySelector(":scope > .winter-card-trim")) return;
    container.classList.add("winter-snow-host");

    const trim = document.createElement("div");
    trim.className = "winter-card-trim";
    trim.setAttribute("aria-hidden", "true");

    const loops = Math.max(3, Math.round(bulbCount / 4));
    let d = "";
    for (let i = 0; i < loops; i++) {
      const x1 = (i / loops) * 100;
      const x2 = ((i + 1) / loops) * 100;
      const xm = (x1 + x2) / 2;
      d += i === 0 ? `M ${x1.toFixed(2)},4 ` : "";
      d += `Q ${xm.toFixed(2)},22 ${x2.toFixed(2)},4 `;
    }

    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "winter-cord");
    svg.setAttribute("viewBox", "0 0 100 36");
    svg.setAttribute("preserveAspectRatio", "none");

    const pShadow = document.createElementNS(ns, "path");
    pShadow.setAttribute("class", "winter-cord-shadow");
    pShadow.setAttribute("d", d.trim());

    const pHi = document.createElementNS(ns, "path");
    pHi.setAttribute("class", "winter-cord-highlight");
    pHi.setAttribute("d", d.trim());

    svg.appendChild(pShadow);
    svg.appendChild(pHi);
    trim.appendChild(svg);

    for (let i = 0; i < bulbCount; i++) {
      const t = (i + 0.5) / bulbCount;
      const xPct = t * 100;
      const loopPos = (t * loops) % 1;
      const sag = 4 + Math.sin(loopPos * Math.PI) * 9.5;
      const angle = (loopPos - 0.5) * -14;
      const pal = BULB_PALETTE[i % BULB_PALETTE.length];

      const bulb = document.createElement("span");
      bulb.className = "winter-bulb";
      bulb.style.left = `${xPct.toFixed(2)}%`;
      bulb.style.top = `${sag.toFixed(1)}px`;
      bulb.style.setProperty("--bulb-angle", `${angle.toFixed(1)}deg`);
      bulb.style.setProperty("--bulb-delay", `${((i * 0.43) % 3.8).toFixed(2)}s`);
      bulb.style.setProperty("--bulb-hot", pal.hot);
      bulb.style.setProperty("--bulb-color", pal.color);
      bulb.style.setProperty("--bulb-deep", pal.deep);
      bulb.style.setProperty("--bulb-halo", pal.halo);

      const cap = document.createElement("span");
      cap.className = "winter-bulb-cap";
      const glass = document.createElement("span");
      glass.className = "winter-bulb-glass";
      bulb.appendChild(cap);
      bulb.appendChild(glass);
      trim.appendChild(bulb);
    }

    container.appendChild(trim);
  }

  function initGarlands() {
    const grandTour = document.querySelector(".route-featured-banner");
    const closing = document.querySelector(".closing");
    if (grandTour) attachGarland(grandTour, 16);
    if (closing) attachGarland(closing, 14);
  }

  // ---------------- 4. Delicate Crystal Snowfall Canvas ----------------
  let snowRaf = 0;
  let snowWrap = null;
  let snowCanvas = null;
  let flakes = [];

  function drawCrystal(ctx, x, y, r, rot, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.strokeStyle = `rgba(255, 251, 242, ${alpha.toFixed(3)})`;
    ctx.shadowColor = `rgba(110, 74, 40, ${(alpha * 0.45).toFixed(3)})`;
    ctx.shadowBlur = 2.5;
    ctx.lineWidth = 1.05;
    ctx.lineCap = "round";
    for (let a = 0; a < 3; a++) {
      ctx.beginPath();
      ctx.moveTo(-r, 0);
      ctx.lineTo(r, 0);
      ctx.stroke();
      ctx.rotate(Math.PI / 3);
    }
    ctx.restore();
  }

  function seedFlakes(w, h) {
    const count = Math.min(72, Math.max(28, Math.round((w * h) / 22000)));
    flakes = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1.6 + Math.random() * 2.9,
      vy: 14 + Math.random() * 24,
      vx: -6 + Math.random() * 12,
      swayAmp: 0.35 + Math.random() * 0.55,
      swayFreq: 0.5 + Math.random() * 0.9,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI,
      vrot: (Math.random() - 0.5) * 0.45,
      alpha: 0.28 + Math.random() * 0.48,
      crystal: i % 3 === 0,
    }));
  }

  function startSnowfall() {
    if (!snowWrap) {
      snowWrap = document.createElement("div");
      snowWrap.className = "winter-decor";
      snowWrap.setAttribute("aria-hidden", "true");
      snowCanvas = document.createElement("canvas");
      snowCanvas.className = "winter-canvas";
      snowWrap.appendChild(snowCanvas);
      document.body.appendChild(snowWrap);
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      snowCanvas.width = Math.round(w * dpr);
      snowCanvas.height = Math.round(h * dpr);
      const ctx = snowCanvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedFlakes(w, h);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    let lastTs = performance.now();
    let lastDraw = 0;
    let pausedForTest = false;
    const tick = (now) => {
      snowRaf = 0;
      if (!winterEnabled || reducedMotionQuery.matches || document.hidden || pausedForTest) return;
      if (now - lastDraw < 32) {
        snowRaf = window.requestAnimationFrame(tick);
        return;
      }
      lastDraw = now;
      const dt = Math.min(0.06, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;

      const w = window.innerWidth;
      const h = window.innerHeight;
      const ctx = snowCanvas.getContext("2d");
      if (!ctx) return;

      ctx.clearRect(0, 0, w, h);
      const tSec = now / 1000;

      for (const f of flakes) {
        f.y += f.vy * dt;
        f.x += (f.vx + Math.sin(tSec * f.swayFreq + f.phase) * 14 * f.swayAmp) * dt;
        f.rot += f.vrot * dt;

        if (f.y > h + 12) {
          f.y = -12;
          f.x = Math.random() * w;
        }
        if (f.x > w + 12) f.x = -12;
        if (f.x < -12) f.x = w + 12;

        if (f.crystal) {
          drawCrystal(ctx, f.x, f.y, f.r * 1.45, f.rot, f.alpha);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.r * 0.72, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 250, 240, ${f.alpha.toFixed(3)})`;
          ctx.shadowColor = `rgba(110, 74, 40, ${(f.alpha * 0.4).toFixed(3)})`;
          ctx.shadowBlur = 2;
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      snowRaf = window.requestAnimationFrame(tick);
    };

    const resume = () => {
      if (winterEnabled && !reducedMotionQuery.matches && !document.hidden && !pausedForTest && !snowRaf) {
        lastTs = performance.now();
        snowRaf = window.requestAnimationFrame(tick);
      }
    };

    window.__winterVibe = {
      pause: () => {
        pausedForTest = true;
        if (snowRaf) {
          window.cancelAnimationFrame(snowRaf);
          snowRaf = 0;
        }
      },
      resume: () => {
        pausedForTest = false;
        resume();
      },
    };

    document.addEventListener("visibilitychange", resume);
    resume();

    return {
      syncState: () => {
        if (winterEnabled && !reducedMotionQuery.matches) {
          resume();
        } else if (snowRaf) {
          window.cancelAnimationFrame(snowRaf);
          snowRaf = 0;
        }
      },
    };
  }

  // ---------------- 5. Compact Festive Toggle Button ----------------
  function initWinterToggle(snowCtrl) {
    const nav = document.querySelector("header nav.nav");
    if (!nav || nav.querySelector("#winter-vibe-toggle")) return;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "winter-vibe-toggle";
    btn.className = "winter-toggle-btn";
    btn.innerHTML =
      '<span class="winter-toggle-flake" aria-hidden="true">❄</span><span class="winter-toggle-label">Зима</span>';

    const syncLabel = () => {
      const lang =
        document.documentElement.getAttribute("lang") ||
        window.__belarusActiveLang ||
        "ru";
      const labelEl = btn.querySelector(".winter-toggle-label");
      const map = {
        ru: { txt: "Зима", on: "Выключить зимнюю атмосферу", off: "Включить зимнюю атмосферу" },
        be: { txt: "Зіма", on: "Выключыць зімовы настрой", off: "Уключыць зімовы настрой" },
        en: { txt: "Winter", on: "Turn off winter vibe", off: "Turn on winter vibe" },
      };
      const cfg = map[lang] || map.ru;
      if (labelEl) labelEl.textContent = cfg.txt;
      btn.setAttribute("aria-pressed", winterEnabled ? "true" : "false");
      btn.setAttribute("aria-label", winterEnabled ? cfg.on : cfg.off);
      btn.title = winterEnabled ? cfg.on : cfg.off;
    };

    btn.addEventListener("click", () => {
      winterEnabled = !winterEnabled;
      document.documentElement.dataset.winter = winterEnabled ? "on" : "off";
      try {
        localStorage.setItem(STORAGE_KEY, winterEnabled ? "on" : "off");
      } catch {}
      syncLabel();
      snowCtrl?.syncState();
    });

    const cta = nav.querySelector("a.btn[href='#map-route']");
    if (cta && cta.parentElement) cta.parentElement.insertBefore(btn, cta);
    else nav.appendChild(btn);

    syncLabel();
    window.addEventListener("belarus:language-changed", syncLabel);
    window.addEventListener("belarus:language-applied", syncLabel);
  }

  function boot() {
    initSmoothReveals();
    initSnowCaps();
    initGarlands();
    const snowCtrl = startSnowfall();
    initWinterToggle(snowCtrl);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
