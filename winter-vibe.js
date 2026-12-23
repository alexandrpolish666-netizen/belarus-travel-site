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
    { hot: "#fff4ca", color: "#f2ba54", deep: "#be6f19", halo: "rgba(242, 186, 84, 0.78)" },
    { hot: "#fff8eb", color: "#fae1ae", deep: "#c79a49", halo: "rgba(250, 225, 174, 0.74)" },
    { hot: "#ffd8c7", color: "#dc5a3a", deep: "#962814", halo: "rgba(220, 90, 58, 0.68)" },
    { hot: "#d6f5e3", color: "#4da378", deep: "#215a3f", halo: "rgba(77, 163, 120, 0.65)" },
  ];

  // ---------------- 1. Silky Header, Smooth Anchor & Gentle Wheel Scroll ----------------
  function initSmoothScrollPolish() {
    const header = document.querySelector("header");
    const heroCopy = document.querySelector(".hero .hero-copy");
    const heroMap = document.querySelector(".hero .belarus-map-card, .hero .map-card");
    let headerRaf = 0;
    const syncHeader = () => {
      headerRaf = 0;
      const sy = window.scrollY;
      if (header) header.classList.toggle("is-scrolled", sy > 24);
      if (!reducedMotionQuery.matches && sy < 900) {
        const shift = Math.min(34, sy * 0.055);
        if (heroCopy) heroCopy.style.transform = `translate3d(0, ${(shift * 0.72).toFixed(2)}px, 0)`;
        if (heroMap) heroMap.style.transform = `translate3d(0, ${(shift * -0.45).toFixed(2)}px, 0)`;
      } else if (sy >= 900) {
        if (heroCopy && heroCopy.style.transform) heroCopy.style.transform = "";
        if (heroMap && heroMap.style.transform) heroMap.style.transform = "";
      }
    };
    window.addEventListener(
      "scroll",
      () => {
        if (!headerRaf) headerRaf = window.requestAnimationFrame(syncHeader);
      },
      { passive: true }
    );
    syncHeader();

    if (reducedMotionQuery.matches) return;

    let glideRaf = 0;
    const cancelGlide = () => {
      if (glideRaf) {
        window.cancelAnimationFrame(glideRaf);
        glideRaf = 0;
      }
    };

    document.addEventListener("click", (e) => {
      const link = e.target.closest?.('a[href^="#"]');
      if (!link) return;
      const hash = link.getAttribute("href");
      if (!hash || hash === "#" || hash.length < 2) return;
      const target = document.getElementById(hash.slice(1));
      if (!target) return;
      e.preventDefault();
      cancelGlide();
      const offset = 82;
      const startY = window.scrollY;
      const targetY = Math.max(
        0,
        Math.min(
          document.documentElement.scrollHeight - window.innerHeight,
          target.getBoundingClientRect().top + startY - offset
        )
      );
      const dist = targetY - startY;
      if (Math.abs(dist) < 4) return;
      const duration = Math.min(920, Math.max(460, Math.abs(dist) * 0.48));
      const t0 = performance.now();
      const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);

      const step = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        window.scrollTo({ top: startY + dist * easeOutQuint(p), behavior: "instant" });
        if (p < 1) {
          glideRaf = window.requestAnimationFrame(step);
        } else {
          glideRaf = 0;
          if (history.replaceState) history.replaceState(null, "", hash);
        }
      };
      glideRaf = window.requestAnimationFrame(step);
    });

    const canSmoothWheel =
      window.matchMedia && window.matchMedia("(pointer: fine)").matches;
    if (!canSmoothWheel) return;

    let wheelTarget = window.scrollY;
    let wheelCurrent = window.scrollY;
    let wheelRaf = 0;
    let wheelActive = false;

    const isInsideScrollableOrMap = (node) => {
      let el = node;
      while (el && el !== document.body && el !== document.documentElement) {
        if (
          el.classList?.contains("leaflet-container") ||
          el.classList?.contains("guide-panel") ||
          el.classList?.contains("ais-export-drawer") ||
          el.classList?.contains("place-details-modal") ||
          el.classList?.contains("visit-modal") ||
          el.classList?.contains("guide-postcard-picker") ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT" ||
          el.getAttribute?.("role") === "dialog"
        ) {
          return true;
        }
        if (el.scrollHeight > el.clientHeight + 4) {
          const ovY = getComputedStyle(el).overflowY;
          if (ovY === "auto" || ovY === "scroll") return true;
        }
        el = el.parentElement;
      }
      return false;
    };

    const runWheel = () => {
      const diff = wheelTarget - wheelCurrent;
      if (Math.abs(diff) < 0.45) {
        wheelCurrent = wheelTarget;
        window.scrollTo({ top: wheelCurrent, behavior: "instant" });
        wheelRaf = 0;
        wheelActive = false;
        return;
      }
      wheelCurrent += diff * 0.115;
      window.scrollTo({ top: wheelCurrent, behavior: "instant" });
      wheelRaf = window.requestAnimationFrame(runWheel);
    };

    window.addEventListener(
      "wheel",
      (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
        if (e.deltaX && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (isInsideScrollableOrMap(e.target)) return;
        const rawDelta =
          e.deltaMode === 1
            ? e.deltaY * 32
            : e.deltaMode === 2
              ? e.deltaY * window.innerHeight
              : e.deltaY;
        if (Math.abs(rawDelta) < 28 && !wheelActive) return;

        cancelGlide();
        e.preventDefault();
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        if (!wheelActive) {
          wheelCurrent = window.scrollY;
          wheelTarget = window.scrollY;
          wheelActive = true;
        }
        wheelTarget = Math.max(0, Math.min(maxScroll, wheelTarget + rawDelta * 0.96));
        if (!wheelRaf) wheelRaf = window.requestAnimationFrame(runWheel);
      },
      { passive: false }
    );

    window.addEventListener(
      "touchstart",
      () => {
        cancelGlide();
        if (wheelRaf) {
          window.cancelAnimationFrame(wheelRaf);
          wheelRaf = 0;
          wheelActive = false;
        }
      },
      { passive: true }
    );
  }

  // ---------------- 2. Silky Scroll Reveal ----------------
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
          const delay = Math.min(waveIdx, 6) * 58;
          el.style.setProperty("--reveal-delay", `${delay}ms`);
          el.dataset.reveal = "shown";
          waveIdx += 1;
          obs.unobserve(el);
        }
      },
      { threshold: 0.05, rootMargin: "0px 0px -24px 0px" }
    );

    for (const el of targets) {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.96) {
        el.dataset.reveal = "shown";
      } else {
        el.dataset.reveal = "pending";
        observer.observe(el);
      }
    }

    const placesGrid = document.querySelector(".places");
    if (placesGrid && "MutationObserver" in window) {
      const mo = new MutationObserver(() => {
        const cards = [...placesGrid.querySelectorAll(".place")];
        cards.forEach((card, idx) => {
          if (card.dataset.reveal) return;
          card.style.setProperty("--reveal-delay", `${Math.min(idx % 6, 4) * 48}ms`);
          card.dataset.reveal = "shown";
        });
        attachSnowCapsToPlaces();
      });
      mo.observe(placesGrid, { childList: true });
    }
  }

  // ---------------- 3. Sculpted Snow Drift Caps (thaleora.de style) ----------------
  function drawSnowCap(canvas, seed) {
    const host = canvas.parentElement;
    if (!host) return;
    const cssW = Math.max(120, Math.round(host.clientWidth || 360));
    const isFooter = canvas.classList.contains("winter-snow-cap--footer");
    const isHeader = canvas.classList.contains("winter-snow-cap--header");
    const cssH = isFooter ? 26 : isHeader ? 19 : 23;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);

    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const waves = Math.max(4, Math.round(cssW / 92));
    const baseY = isHeader ? 3.5 : cssH * 0.56;
    const pts = [];
    const steps = 44;

    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = t * cssW;
      const edgeTaper =
        Math.sin(Math.min(1, t * 8) * (Math.PI / 2)) *
        Math.sin(Math.min(1, (1 - t) * 8) * (Math.PI / 2));
      const bump =
        Math.sin(t * Math.PI * waves + seed) * (isHeader ? 3.1 : 4.5) +
        Math.cos(t * Math.PI * (waves * 1.7) + seed * 1.7) * (isHeader ? 1.9 : 2.5);
      const y = isHeader
        ? 4 + Math.max(0, 5.8 + bump) * edgeTaper
        : baseY - bump * 0.68 - edgeTaper * 4.0;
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
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.58, "rgba(246, 248, 251, 0.97)");
    grad.addColorStop(1, "rgba(225, 224, 220, 0.92)");

    ctx.shadowColor = "rgba(86, 56, 32, 0.2)";
    ctx.shadowBlur = 4.5;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.shadowColor = "transparent";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = 1.1;
    ctx.stroke();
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

  // ---------------- 4. Warm Festive Fairy-Light Garlands ----------------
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

  // ---------------- 5. Dense Varied 60fps Snowfall with Interactive Mouse Melting ----------------
  let snowRaf = 0;
  let snowWrap = null;
  let snowCanvas = null;
  let flakes = [];
  let droplets = [];
  let sprites = null;
  let meltedCount = 0;
  const warmthTrail = [];
  let lastWarmPoint = null;
  const MELT_RADIUS = 128;

  function buildSnowSprites() {
    const makeCanvas = (size) => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      return c;
    };

    const prepCtx = (c, shadowAlpha = 0.48) => {
      const ctx = c.getContext("2d");
      const mid = c.width / 2;
      ctx.save();
      ctx.translate(mid, mid);
      ctx.shadowColor = `rgba(68, 42, 16, ${shadowAlpha})`;
      ctx.shadowBlur = 3.6;
      ctx.strokeStyle = "rgba(255, 255, 255, 1)";
      ctx.fillStyle = "rgba(255, 255, 255, 1)";
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      return ctx;
    };

    const crystals = [];

    // 0: Classic 6-branch dendritic snowflake
    {
      const c = makeCanvas(48);
      const ctx = prepCtx(c);
      const r = 16;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.stroke();
        ctx.lineWidth = 1.35;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.46);
        ctx.lineTo(-5, -r * 0.68);
        ctx.moveTo(0, -r * 0.46);
        ctx.lineTo(5, -r * 0.68);
        ctx.moveTo(0, -r * 0.74);
        ctx.lineTo(-3.4, -r * 0.92);
        ctx.moveTo(0, -r * 0.74);
        ctx.lineTo(3.4, -r * 0.92);
        ctx.stroke();
        ctx.restore();
      }
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      crystals.push(c);
    }

    // 1: Lacy fern-branched snowflake
    {
      const c = makeCanvas(48);
      const ctx = prepCtx(c);
      const r = 16.5;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.stroke();
        ctx.lineWidth = 1.15;
        [0.32, 0.56, 0.78].forEach((frac, k) => {
          const y = -r * frac;
          const len = 6.2 - k * 1.4;
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(-len, y - len * 0.55);
          ctx.moveTo(0, y);
          ctx.lineTo(len, y - len * 0.55);
          ctx.stroke();
        });
        ctx.restore();
      }
      ctx.restore();
      crystals.push(c);
    }

    // 2: Geometric hexagonal plate crystal
    {
      const c = makeCanvas(48);
      const ctx = prepCtx(c);
      const drawHex = (rad, lw) => {
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3 - Math.PI / 6;
          const px = Math.cos(a) * rad;
          const py = Math.sin(a) * rad;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      };
      drawHex(7.5, 1.8);
      drawHex(12.5, 1.35);
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 16.5, Math.sin(a) * 16.5);
        ctx.stroke();
      }
      ctx.restore();
      crystals.push(c);
    }

    // 3: Sharp 6-point compass needle star
    {
      const c = makeCanvas(48);
      const ctx = prepCtx(c);
      ctx.beginPath();
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        const rad = i % 2 === 0 ? 17 : 5.2;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      crystals.push(c);
    }

    // 4: Delicate 8-point frosted rosette
    {
      const c = makeCanvas(48);
      const ctx = prepCtx(c);
      for (let i = 0; i < 8; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 4);
        ctx.lineWidth = i % 2 === 0 ? 1.85 : 1.35;
        const len = i % 2 === 0 ? 16 : 11.5;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -len);
        ctx.stroke();
        if (i % 2 === 0) {
          ctx.beginPath();
          ctx.moveTo(0, -len * 0.58);
          ctx.lineTo(-3.8, -len * 0.78);
          ctx.moveTo(0, -len * 0.58);
          ctx.lineTo(3.8, -len * 0.78);
          ctx.stroke();
        }
        ctx.restore();
      }
      ctx.restore();
      crystals.push(c);
    }

    // 5: Minimal pearl-tipped asterisk
    {
      const c = makeCanvas(48);
      const ctx = prepCtx(c);
      ctx.lineWidth = 1.6;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -13.5);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -14.8, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 2.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      crystals.push(c);
    }

    // 6: Tiny diamond frost glint (4-point sparkle)
    {
      const c = makeCanvas(32);
      const ctx = prepCtx(c, 0.36);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? 11.5 : 2.8;
        const px = Math.cos(a) * rad;
        const py = Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      crystals.push(c);
    }

    // 7: Crisp tiny Y-triad frost crystal
    {
      const c = makeCanvas(32);
      const ctx = prepCtx(c, 0.38);
      ctx.lineWidth = 1.9;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -10.5);
        ctx.stroke();
        ctx.restore();
      }
      ctx.restore();
      crystals.push(c);
    }

    // 2 soft frosted dot sprites for tiny micro-snow & bokeh puffs
    const dots = [0, 1].map((kind) => {
      const size = 28;
      const c = makeCanvas(size);
      const ctx = c.getContext("2d");
      const mid = size / 2;
      ctx.save();
      ctx.translate(mid, mid);
      const outer = ctx.createRadialGradient(0, 0, 0.8, 0, 0, 11);
      if (kind === 0) {
        outer.addColorStop(0, "rgba(255, 255, 255, 1)");
        outer.addColorStop(0.52, "rgba(250, 253, 255, 0.98)");
        outer.addColorStop(0.76, "rgba(138, 160, 182, 0.56)");
        outer.addColorStop(1, "rgba(96, 86, 76, 0)");
      } else {
        outer.addColorStop(0, "rgba(255, 255, 255, 1)");
        outer.addColorStop(0.46, "rgba(244, 249, 255, 0.96)");
        outer.addColorStop(0.76, "rgba(132, 122, 112, 0.36)");
        outer.addColorStop(1, "rgba(96, 86, 76, 0)");
      }
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return c;
    });

    return { crystals, dots };
  }

  function createFlake(w, h, startAtTop = false) {
    const roll = Math.random();
    const x = Math.random() * w;
    const y = startAtTop ? -18 - Math.random() * 40 : Math.random() * h;

    // 52% tiny micro-flakes & frost specks
    if (roll < 0.52) {
      const tinyCrystal = Math.random() < 0.42;
      return {
        layer: 0,
        x,
        y,
        size: tinyCrystal ? 6.6 + Math.random() * 4.0 : 4.0 + Math.random() * 3.8,
        vy: 18 + Math.random() * 20,
        vx: -8 + Math.random() * 16,
        swayAmp: 0.4 + Math.random() * 0.5,
        swayFreq: 0.6 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: tinyCrystal ? (Math.random() - 0.5) * 1.15 : 0,
        alpha: 0.72 + Math.random() * 0.26,
        crystal: tinyCrystal,
        spriteIdx: tinyCrystal ? (Math.random() < 0.5 ? 6 : 7) : Math.floor(Math.random() * 2),
        melt: 0,
        dropletSpawned: false,
      };
    }

    // 30% small ornate varied crystals (all 8 crystal sprites)
    if (roll < 0.82) {
      return {
        layer: 1,
        x,
        y,
        size: 9 + Math.random() * 5.2,
        vy: 29 + Math.random() * 25,
        vx: -11 + Math.random() * 22,
        swayAmp: 0.7 + Math.random() * 0.65,
        swayFreq: 0.72 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.05,
        alpha: 0.76 + Math.random() * 0.22,
        crystal: true,
        spriteIdx: Math.floor(Math.random() * 8),
        melt: 0,
        dropletSpawned: false,
      };
    }

    // 13% medium intricate snowflakes
    if (roll < 0.95) {
      return {
        layer: 2,
        x,
        y,
        size: 15 + Math.random() * 5.5,
        vy: 42 + Math.random() * 26,
        vx: -13 + Math.random() * 26,
        swayAmp: 0.9 + Math.random() * 0.7,
        swayFreq: 0.8 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.82,
        alpha: 0.82 + Math.random() * 0.16,
        crystal: true,
        spriteIdx: Math.floor(Math.random() * 6),
        melt: 0,
        dropletSpawned: false,
      };
    }

    // 5% soft close-foreground hero flakes
    const isCrystal = Math.random() < 0.65;
    return {
      layer: 2,
      x,
      y,
      size: isCrystal ? 21 + Math.random() * 6.5 : 10.5 + Math.random() * 4.5,
      vy: 56 + Math.random() * 30,
      vx: -15 + Math.random() * 30,
      swayAmp: 1.05 + Math.random() * 0.75,
      swayFreq: 0.85 + Math.random() * 0.7,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vrot: isCrystal ? (Math.random() - 0.5) * 0.65 : 0,
      alpha: 0.84 + Math.random() * 0.16,
      crystal: isCrystal,
      spriteIdx: isCrystal ? Math.floor(Math.random() * 5) : 0,
      melt: 0,
      dropletSpawned: false,
    };
  }

  const isLowPowerDevice = (() => {
    try {
      const cores = Number(navigator.hardwareConcurrency || 0);
      const mem = Number(navigator.deviceMemory || 0);
      return (cores > 0 && cores <= 4) || (mem > 0 && mem <= 4);
    } catch {
      return false;
    }
  })();

  function seedFlakes(w, h) {
    // ~290 flakes on modern 1440×900 desktop, ~105 on mobile; gentle cap on weak PCs
    const baseCount = Math.min(320, Math.max(95, Math.round((w * h) / 4450)));
    const count = isLowPowerDevice ? Math.min(130, Math.round(baseCount * 0.56)) : baseCount;
    flakes = Array.from({ length: count }, () => createFlake(w, h, false));
    droplets = [];
  }

  function spawnMeltDroplets(x, y, baseSize) {
    const num = baseSize > 11 ? 3 : 2;
    for (let k = 0; k < num; k++) {
      if (droplets.length > 140) droplets.shift();
      droplets.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: (Math.random() - 0.5) * 32,
        vy: 20 + Math.random() * 30,
        r: 1.5 + Math.random() * 1.6,
        life: 0,
        maxLife: 0.62 + Math.random() * 0.4,
      });
    }
  }

  function recordPointerWarmth(x, y, breakChain = false) {
    const now = performance.now();
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    if (!breakChain && lastWarmPoint && now - lastWarmPoint.t < 180) {
      const dx = x - lastWarmPoint.x;
      const dy = y - lastWarmPoint.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 36) {
        const steps = Math.min(8, Math.floor(dist / 36));
        for (let s = 1; s < steps; s++) {
          const frac = s / steps;
          warmthTrail.push({
            x: lastWarmPoint.x + dx * frac,
            y: lastWarmPoint.y + dy * frac,
            t: now,
          });
        }
      }
    }
    const pt = { x, y, t: now };
    warmthTrail.push(pt);
    lastWarmPoint = pt;
    while (warmthTrail.length > 28) warmthTrail.shift();
  }

  function renderSnowFrame(ctx, w, h, dt, tSec, nowMs) {
    ctx.clearRect(0, 0, w, h);

    // Expire old pointer trail points
    while (warmthTrail.length && nowMs - warmthTrail[0].t > 540) {
      warmthTrail.shift();
    }

    // Subtle warm golden glow around the latest active pointer point so melting feels tactile
    if (warmthTrail.length) {
      const latest = warmthTrail[warmthTrail.length - 1];
      const age = nowMs - latest.t;
      if (age < 420) {
        const auraAlpha = (1 - age / 420) * 0.14;
        const grad = ctx.createRadialGradient(latest.x, latest.y, 4, latest.x, latest.y, MELT_RADIUS * 0.9);
        grad.addColorStop(0, `rgba(255, 248, 224, ${auraAlpha})`);
        grad.addColorStop(0.55, `rgba(232, 244, 255, ${(auraAlpha * 0.42).toFixed(3)})`);
        grad.addColorStop(1, "rgba(255, 248, 224, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(latest.x, latest.y, MELT_RADIUS * 0.9, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const breeze = Math.sin(tSec * 0.26) * 18 + Math.cos(tSec * 0.11) * 9;
    const meltR2 = MELT_RADIUS * MELT_RADIUS;

    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const depthScale = f.layer === 0 ? 0.45 : f.layer === 1 ? 0.82 : 1.18;

      // Check proximity to pointer warmth trail -> melt smoothly
      let heat = 0;
      let pushX = 0;
      let pushY = 0;
      if (warmthTrail.length) {
        for (let p = 0; p < warmthTrail.length; p++) {
          const wp = warmthTrail[p];
          const ageFade = 1 - (nowMs - wp.t) / 560;
          if (ageFade <= 0) continue;
          const dx = f.x - wp.x;
          const dy = f.y - wp.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < meltR2) {
            const dist = Math.sqrt(d2) || 1;
            const localHeat = (1 - dist / MELT_RADIUS) * ageFade;
            if (localHeat > heat) {
              heat = localHeat;
              pushX = (dx / dist) * localHeat;
              pushY = (dy / dist) * localHeat;
            }
          }
        }
      }

      if (heat > 0.025) {
        // Warmth melts snowflake clearly & swiftly (closer = faster)
        f.melt += (2.4 + heat * 4.8) * dt;
        f.x += pushX * 56 * dt;
        f.y += pushY * 22 * dt;
        if (f.melt > 0.16 && !f.dropletSpawned) {
          f.dropletSpawned = true;
          spawnMeltDroplets(f.x, f.y, f.size);
        }
      } else if (f.melt > 0) {
        // Partially melted crystals continue dissolving softly
        f.melt += 1.75 * dt;
      }

      if (f.melt >= 1) {
        meltedCount += 1;
        flakes[i] = createFlake(w, h, true);
        continue;
      }

      const slowFactor = 1 - f.melt * 0.55;
      f.y += f.vy * slowFactor * dt;
      f.x +=
        (f.vx + breeze * depthScale + Math.sin(tSec * f.swayFreq + f.phase) * 19 * f.swayAmp) *
        dt;
      f.rot += f.vrot * (1 + f.melt * 1.4) * dt;

      if (f.y > h + 28) {
        f.y = -22;
        f.x = Math.random() * w;
        f.melt = 0;
        f.dropletSpawned = false;
      }
      if (f.x > w + 28) f.x = -22;
      if (f.x < -28) f.x = w + 22;

      const sprite = f.crystal ? sprites.crystals[f.spriteIdx] : sprites.dots[f.spriteIdx];
      const scale = 1 - f.melt * 0.68;
      const drawSize = f.size * scale;
      const half = drawSize / 2;
      const drawAlpha = Math.max(0, f.alpha * (1 - f.melt * 0.92));

      if (drawAlpha <= 0.01) continue;
      ctx.globalAlpha = drawAlpha;

      if (f.crystal) {
        ctx.save();
        ctx.translate(f.x, f.y);
        ctx.rotate(f.rot);
        ctx.drawImage(sprite, -half, -half, drawSize, drawSize);
        ctx.restore();
      } else {
        ctx.drawImage(sprite, f.x - half, f.y - half, drawSize, drawSize);
      }

      // Delicate glowing melt glint as crystal turns into dew
      if (f.melt > 0.18 && f.melt < 0.92) {
        const gAlpha = Math.sin(((f.melt - 0.18) / 0.74) * Math.PI) * 0.78;
        ctx.globalAlpha = gAlpha;
        ctx.fillStyle = "#cde8ff";
        ctx.beginPath();
        ctx.arc(f.x, f.y, Math.max(1.5, drawSize * 0.24), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Tiny evaporating melt droplets with crisp sky-dew tint
    for (let i = droplets.length - 1; i >= 0; i--) {
      const d = droplets[i];
      d.life += dt;
      if (d.life >= d.maxLife) {
        droplets.splice(i, 1);
        continue;
      }
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      const p = d.life / d.maxLife;
      const rad = Math.max(0.7, d.r * (1 - p * 0.5));
      ctx.globalAlpha = (1 - p) * 0.78;
      ctx.fillStyle = "#9ec8eb";
      ctx.beginPath();
      ctx.arc(d.x, d.y, rad + 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#edf7ff";
      ctx.beginPath();
      ctx.arc(d.x - 0.3, d.y - 0.3, rad * 0.78, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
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

    if (!sprites) sprites = buildSnowSprites();

    let ctx = snowCanvas.getContext("2d");
    const resize = () => {
      const dprCap = isLowPowerDevice ? 1 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      const w = window.innerWidth;
      const h = window.innerHeight;
      snowCanvas.width = Math.round(w * dpr);
      snowCanvas.height = Math.round(h * dpr);
      ctx = snowCanvas.getContext("2d");
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedFlakes(w, h);
      if (ctx && winterEnabled) renderSnowFrame(ctx, w, h, 0, performance.now() / 1000, performance.now());
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    // Universal passive pointer, mouse & touch listeners so sweeps melt snow everywhere without blocking clicks
    const onPointerInput = (x, y, breakChain = false) => {
      if (!winterEnabled || reducedMotionQuery.matches) return;
      recordPointerWarmth(x, y, breakChain);
    };
    window.addEventListener("pointermove", (e) => onPointerInput(e.clientX, e.clientY, false), { passive: true });
    window.addEventListener("pointerdown", (e) => onPointerInput(e.clientX, e.clientY, true), { passive: true });
    window.addEventListener("mousemove", (e) => onPointerInput(e.clientX, e.clientY, false), { passive: true });
    window.addEventListener("touchstart", (e) => {
      if (!e.touches) return;
      for (let i = 0; i < e.touches.length; i++) {
        onPointerInput(e.touches[i].clientX, e.touches[i].clientY, true);
      }
    }, { passive: true });
    window.addEventListener("touchmove", (e) => {
      if (!e.touches) return;
      for (let i = 0; i < e.touches.length; i++) {
        onPointerInput(e.touches[i].clientX, e.touches[i].clientY, false);
      }
    }, { passive: true });
    window.addEventListener("touchend", () => { lastWarmPoint = null; }, { passive: true });
    window.addEventListener("pointerleave", () => { lastWarmPoint = null; }, { passive: true });

    let lastTs = performance.now();
    let pausedForTest = false;
    const tick = (now) => {
      snowRaf = 0;
      if (!winterEnabled || reducedMotionQuery.matches || document.hidden || pausedForTest) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      if (ctx) {
        renderSnowFrame(ctx, window.innerWidth, window.innerHeight, dt, now / 1000, now);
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
        if (ctx && winterEnabled) {
          renderSnowFrame(ctx, window.innerWidth, window.innerHeight, 0, performance.now() / 1000, performance.now());
        }
      },
      resume: () => {
        pausedForTest = false;
        resume();
      },
      meltAt: (x, y) => {
        recordPointerWarmth(x, y, true);
        const now = performance.now();
        if (ctx && winterEnabled) renderSnowFrame(ctx, window.innerWidth, window.innerHeight, 0.08, now / 1000, now);
      },
      sweep: (x1, y1, x2, y2) => {
        recordPointerWarmth(x1, y1, true);
        recordPointerWarmth(x2, y2, false);
        const now = performance.now();
        if (ctx && winterEnabled) renderSnowFrame(ctx, window.innerWidth, window.innerHeight, 0.08, now / 1000, now);
      },
      stats: () => ({
        enabled: winterEnabled,
        flakeCount: flakes.length,
        crystalCount: flakes.filter((f) => f.crystal).length,
        smallFlakeCount: flakes.filter((f) => f.size <= 11).length,
        variantCount: sprites ? sprites.crystals.length + sprites.dots.length : 0,
        meltedCount,
        meltingActive: flakes.filter((f) => f.melt > 0).length,
        dropletCount: droplets.length,
      }),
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

  // ---------------- 6. Compact Festive Toggle Button ----------------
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
    initSmoothScrollPolish();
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
