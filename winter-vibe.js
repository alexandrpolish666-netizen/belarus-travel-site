(() => {
  "use strict";

  const STORAGE_KEY = "belarus_winter_vibe_v1";
  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };
  const compactQuery = window.matchMedia
    ? window.matchMedia("(max-width: 700px), (pointer: coarse)")
    : { matches: false };

  let winterEnabled = true;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === "off") winterEnabled = false;
  } catch {}

  document.documentElement.dataset.winter = winterEnabled ? "on" : "off";

  const isLowPowerDevice = (() => {
    try {
      const cores = Number(navigator.hardwareConcurrency || 0);
      const mem = Number(navigator.deviceMemory || 0);
      return (cores > 0 && cores <= 4) || (mem > 0 && mem <= 4);
    } catch {
      return false;
    }
  })();

  if (isLowPowerDevice) {
    document.documentElement.dataset.winterLite = "true";
  }

  // Pastel-jewel fairytale bulb hues matching thaleora.de (gold, coral-pink, mint, ice-blue, lilac, amber, rose, aqua)
  const BULB_HUES = [44, 344, 152, 204, 272, 24, 356, 178];

  // Deterministic string hash (FNV-1a, matching thaleora.de)
  function hashSeed(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // ---------------- 1. Silky Header, Smooth Anchor & Gentle Wheel Scroll ----------------
  function initSmoothScrollPolish() {
    const header = document.querySelector("header");
    const heroCopy = document.querySelector(".hero .hero-copy");
    const heroMap = document.querySelector(".hero .belarus-map-card, .hero .map-card");
    let headerRaf = 0;

    const syncHeader = () => {
      headerRaf = 0;
      const sy = window.scrollY;
      if (header) header.classList.toggle("is-scrolled", sy > 20);
      if (!window.__gsapParallaxActive && !reducedMotionQuery.matches && !isLowPowerDevice && sy < 900) {
        const shift = Math.min(34, sy * 0.055);
        if (heroCopy) heroCopy.style.transform = `translate3d(0, ${(shift * 0.72).toFixed(2)}px, 0)`;
        if (heroMap) heroMap.style.transform = `translate3d(0, ${(shift * -0.45).toFixed(2)}px, 0)`;
      } else if (!window.__gsapParallaxActive && (sy >= 900 || isLowPowerDevice)) {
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
      if (window.__lenisActive) return;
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
      const duration = Math.min(900, Math.max(440, Math.abs(dist) * 0.46));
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

    // Native mouse-wheel scrolling is handled cleanly by compositor / Lenis (no competing wheel hijack)
    window.addEventListener(
      "touchstart",
      () => {
        cancelGlide();
      },
      { passive: true }
    );
  }

  // ---------------- 2. Silky Staggered Scroll Reveals ----------------
  function initSmoothReveals() {
    const targets = [
      ...document.querySelectorAll(
        "main > section:not(.hero), .feature, .places .place, .stop, .creature, .event-card, .questcard, .passport-shell, .closing"
      ),
    ];
    if (!targets.length) return;

    // Show all sections and cards immediately so rapid scrolling never lags or flashes blank space
    for (const el of targets) {
      el.dataset.reveal = "shown";
    }

    const placesGrid = document.querySelector(".places");
    if (placesGrid && "MutationObserver" in window) {
      const mo = new MutationObserver(() => {
        const cards = [...placesGrid.querySelectorAll(".place")];
        cards.forEach((card, idx) => {
          if (card.dataset.reveal) return;
          card.style.setProperty("--reveal-delay", `${Math.min(idx % 6, 4) * 44}ms`);
          card.dataset.reveal = "shown";
        });
        scheduleSnowHostScan();
      });
      mo.observe(placesGrid, { childList: true });
    }
  }

  // ---------------- 3. Height-Field Snow Bank Physics (thaleora.de exact model) ----------------
  function createSnowBank(width, maxHeight = 15, seed = 1) {
    const w = Math.max(1, width);
    const count = Math.max(3, Math.ceil(w / 7) + 1);
    const step = w / (count - 1);
    const restScale = maxHeight / 15;
    const ceiling = Float32Array.from({ length: count }, (_, i) => {
      const x = i * step;
      return (
        maxHeight *
        (0.57 +
          0.29 * (Math.sin(x / 34 + seed) * 0.5 + 0.5) +
          0.14 * (Math.sin(x / 15 + seed * 1.7) * 0.5 + 0.5))
      );
    });
    const heights = Float32Array.from({ length: count }, (_, i) =>
      Math.min(
        ceiling[i],
        (5.6 + Math.sin(i * 0.42 + seed) * 2.1 + Math.sin(i * 1.15 + seed * 2) * 0.85) * restScale
      )
    );
    return {
      width: w,
      step,
      heights,
      rest: heights.slice(),
      ceiling,
      maximum: maxHeight,
      seed,
    };
  }

  function sampleBank(bank, x) {
    if (x < 0 || x > bank.width) return 0;
    const pos = x / bank.step;
    const i = Math.floor(pos);
    const j = Math.min(bank.heights.length - 1, i + 1);
    const f = pos - i;
    return bank.heights[i] * (1 - f) + bank.heights[j] * f;
  }

  const DEPOSIT_KERNEL = [0.15, 0.55, 1, 0.55, 0.15];
  function depositSnow(bank, x, amount) {
    if (!Number.isFinite(x) || !Number.isFinite(amount) || amount <= 0 || x < 0 || x > bank.width) return;
    const center = Math.round(x / bank.step);
    for (let k = -2; k <= 2; k++) {
      const idx = center + k;
      if (idx >= 0 && idx < bank.heights.length) {
        bank.heights[idx] = Math.min(bank.ceiling[idx], bank.heights[idx] + amount * DEPOSIT_KERNEL[k + 2]);
      }
    }
  }

  function sweepBank(bank, x, radius) {
    if (!Number.isFinite(x) || !Number.isFinite(radius) || radius <= 0) return [];
    const puffs = [];
    const start = Math.max(0, Math.floor((x - radius) / bank.step));
    const end = Math.min(bank.heights.length - 1, Math.ceil((x + radius) / bank.step));
    for (let i = start; i <= end; i++) {
      const dist = Math.abs(i * bank.step - x) / radius;
      if (dist >= 1 || bank.heights[i] <= 0.05) continue;
      const strength = dist < 0.56 ? 1 : Math.min(1, ((1 - dist) / 0.44) * 1.15);
      const take = bank.heights[i] * strength;
      bank.heights[i] = Math.max(0, bank.heights[i] - take);
      if (take > 0.15) puffs.push({ x: i * bank.step, amount: take });
    }
    return puffs;
  }

  function resizeBank(bank, newWidth, newMax = bank.maximum) {
    const next = createSnowBank(newWidth, newMax, bank.seed);
    const ratio = newMax / bank.maximum;
    const oldCeil = { ...bank, heights: bank.ceiling };
    const oldRest = { ...bank, heights: bank.rest };
    for (let i = 0; i < next.heights.length; i++) {
      const ox = (i / (next.heights.length - 1)) * bank.width;
      next.ceiling[i] = sampleBank(oldCeil, ox) * ratio;
      next.heights[i] = Math.min(next.ceiling[i], sampleBank(bank, ox) * ratio);
      next.rest[i] = Math.min(next.ceiling[i], sampleBank(oldRest, ox) * ratio);
    }
    return next;
  }

  function regrowBank(bank, dt, rate = 0.9) {
    if (!Number.isFinite(dt) || dt <= 0) return false;
    let changed = false;
    const step = Math.min(dt, 1) * rate;
    for (let i = 0; i < bank.heights.length; i++) {
      const target = Math.min(bank.ceiling[i], bank.rest[i]);
      if (bank.heights[i] < target) {
        bank.heights[i] = Math.min(target, bank.heights[i] + step);
        changed = true;
      }
    }
    return changed;
  }

  function drawBank(ctx, bank, offsetX, baselineY) {
    const len = bank.heights.length;
    const yAt = (i) => baselineY - bank.heights[i] * Math.min(1, i / 2, (len - 1 - i) / 2);

    const grad = ctx.createLinearGradient(0, baselineY - bank.maximum, 0, baselineY + 1);
    grad.addColorStop(0, "#ffffff");
    grad.addColorStop(0.58, "#f6faff");
    grad.addColorStop(1, "#cfe0ee");

    // Split into contiguous non-empty snow segments so brushed gaps render completely bare
    let idx = 0;
    while (idx < len) {
      while (idx < len && bank.heights[idx] <= 0.22) idx++;
      if (idx >= len) break;
      const segStart = idx;
      while (idx < len && bank.heights[idx] > 0.22) idx++;
      const segEnd = idx - 1;
      if (segEnd <= segStart) continue;

      const x0 = Math.max(offsetX, offsetX + (segStart - 0.6) * bank.step);
      const x1 = Math.min(offsetX + bank.width, offsetX + (segEnd + 0.6) * bank.step);

      const traceSeg = () => {
        ctx.beginPath();
        ctx.moveTo(x0, baselineY + 0.8);
        for (let i = segStart; i <= segEnd; i++) {
          const px = offsetX + i * bank.step;
          const py = yAt(i);
          if (i === segStart) {
            ctx.quadraticCurveTo(x0, baselineY, px, py);
          } else {
            const prevX = offsetX + (i - 1) * bank.step;
            const prevY = yAt(i - 1);
            ctx.quadraticCurveTo(prevX, prevY, (prevX + px) / 2, (prevY + py) / 2);
          }
        }
        ctx.quadraticCurveTo(x1, baselineY, x1, baselineY + 0.8);
        ctx.closePath();
      };

      ctx.save();
      ctx.shadowColor = "rgba(28, 36, 44, 0.24)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetY = 1.4;
      traceSeg();
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.lineWidth = 0.75;
      ctx.strokeStyle = "rgba(205, 222, 238, 0.8)";
      traceSeg();
      ctx.stroke();
      ctx.restore();
    }
  }

  function paintCapCanvas(hostRec, dpr) {
    const canvas = hostRec.canvas;
    if (!canvas) return;
    const bandH = Math.max(20, Math.ceil(hostRec.bank.maximum) + 5);
    const cssH = bandH + 6;
    const w = Math.round(hostRec.bank.width * dpr);
    const h = Math.round(cssH * dpr);
    if (canvas.width !== w) canvas.width = w;
    if (canvas.height !== h) canvas.height = h;
    if (canvas._bandH !== bandH) {
      canvas._bandH = bandH;
      canvas.style.top = `${-(bandH - 1)}px`;
      canvas.style.height = `${cssH}px`;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, hostRec.bank.width, cssH);
    drawBank(ctx, hostRec.bank, 0, bandH);
    hostRec.dirty = false;
  }

  function drawHeaderCap(canvas, seed) {
    const host = canvas.parentElement;
    if (!host) return;
    const cssW = Math.max(120, Math.round(host.clientWidth || 360));
    const cssH = 18;
    const dpr = Math.min(window.devicePixelRatio || 1, isLowPowerDevice ? 1 : 2);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, cssW, cssH);

    const waves = Math.max(5, Math.round(cssW / 100));
    const steps = 48;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const edge =
        Math.sin(Math.min(1, t * 8) * (Math.PI / 2)) *
        Math.sin(Math.min(1, (1 - t) * 8) * (Math.PI / 2));
      const bump =
        Math.sin(t * Math.PI * waves + seed) * 2.8 +
        Math.cos(t * Math.PI * (waves * 1.7) + seed * 1.7) * 1.7;
      pts.push({ x: t * cssW, y: 3.5 + Math.max(0, 5.2 + bump) * edge });
    }
    ctx.save();
    ctx.beginPath();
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
    const grad = ctx.createLinearGradient(0, 0, 0, cssH);
    grad.addColorStop(0, "rgba(255,255,255,0.98)");
    grad.addColorStop(0.62, "rgba(244,248,252,0.95)");
    grad.addColorStop(1, "rgba(220,230,238,0.88)");
    ctx.shadowColor = "rgba(62, 36, 14, 0.2)";
    ctx.shadowBlur = 4;
    ctx.shadowOffsetY = 1.5;
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.restore();
  }

  // ---------------- 4. Full 4-Sided Winding Garland & Glowing Bulbs (thaleora.de) ----------------
  function buildGarlandGeometry(seed, width, height, maxWave, bulbDensityScale = 1) {
    let s = seed >>> 0;
    const rand = () => {
      s = (s + 1831565813) | 0;
      let t = Math.imul(s ^ (s >>> 15), s | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };

    const bulbs = [];
    const edgePt = (side, along, offset) => {
      const [x, y] =
        side === 0
          ? [along, offset]
          : side === 1
            ? [width - offset, along]
            : side === 2
              ? [width - along, height - offset]
              : [offset, height - along];
      return { x, y };
    };
    const corners = Array.from({ length: 4 }, () => Math.min(20 + rand() * 9, width / 5, height / 5));
    const fmt = (p) => `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
    const lerp = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    const splitCubic = (pts, t) => {
      const p01 = lerp(pts[0], pts[1], t);
      const p12 = lerp(pts[1], pts[2], t);
      const p23 = lerp(pts[2], pts[3], t);
      const p012 = lerp(p01, p12, t);
      const p123 = lerp(p12, p23, t);
      const p0123 = lerp(p012, p123, t);
      return { left: [pts[0], p01, p012, p0123], right: [p0123, p123, p23, pts[3]] };
    };

    let path = `M${fmt(edgePt(0, corners[0], 4))}`;
    let frontPath = "";
    const baseAngles = [180, -90, 0, 90];

    for (let side = 0; side < 4; side++) {
      const len = side % 2 ? height : width;
      const start = corners[side];
      const end = len - corners[(side + 1) % 4];
      const span = end - start;
      if (span <= 8) continue;

      const flip = rand() < 0.5 ? -1 : 1;
      const segs = Math.max(3, Math.min(6, Math.round(span / 100) + Math.floor(rand() * 2)));
      const waveAmp = Math.min(1, Math.min(width, height) / 300) * Math.max(0, Math.min(22, maxWave)) / 22;

      const knots = Array.from({ length: segs + 1 }, (_, k) => ({
        along: start + (k === 0 ? 0 : k === segs ? 1 : (k + (rand() - 0.5) * 0.4) / segs) * span,
        offset:
          k === 0 || k === segs
            ? 4
            : 4 + flip * (k % 2 ? 1 : -1) * (10 + rand() * 9) * waveAmp,
        front: rand() < 0.56,
      }));

      const curves = knots.slice(0, -1).map((a, idx) => {
        const b = knots[idx + 1];
        const prev = knots[Math.max(0, idx - 1)];
        const next = knots[Math.min(knots.length - 1, idx + 2)];
        const dx = (b.along - a.along) / 3;
        const c1 = { along: a.along + dx, offset: idx === 0 ? a.offset : a.offset + (b.offset - prev.offset) / 6 };
        const c2 = { along: b.along - dx, offset: idx === knots.length - 2 ? b.offset : b.offset - (next.offset - a.offset) / 6 };
        const pts = [
          edgePt(side, a.along, a.offset),
          edgePt(side, c1.along, c1.offset),
          edgePt(side, c2.along, c2.offset),
          edgePt(side, b.along, b.offset),
        ];
        const front = (a.offset > 4 ? a : b).front;
        path += ` C${pts.slice(1).map(fmt).join(" ")}`;

        const offAt = (t) => {
          const mt = 1 - t;
          return mt * mt * mt * a.offset + 3 * mt * mt * t * c1.offset + 3 * mt * t * t * c2.offset + t * t * t * b.offset;
        };

        if (front && (a.offset > 4 || b.offset > 4)) {
          let t0 = 0;
          let t1 = 1;
          if ((a.offset < 4 && b.offset > 4) || (a.offset > 4 && b.offset < 4)) {
            let lo = 0;
            let hi = 1;
            for (let it = 0; it < 20; it++) {
              const mid = (lo + hi) / 2;
              if (offAt(mid) < 4 === a.offset < 4) lo = mid;
              else hi = mid;
            }
            if (a.offset < 4) t0 = (lo + hi) / 2;
            else t1 = (lo + hi) / 2;
          }
          let seg = t0 ? splitCubic(pts, t0).right : pts;
          if (t1 < 1) seg = splitCubic(seg, (t1 - t0) / (1 - t0)).left;
          frontPath += ` M${fmt(seg[0])} C${seg.slice(1).map(fmt).join(" ")}`;
        }
        return { a, b, c1, c2, front };
      });

      const sideBulbs = Math.max(2, Math.min(6, Math.round((span / 122) * bulbDensityScale)));
      const weights = Array.from({ length: sideBulbs + 1 }, () => 0.65 + rand() * 1.25);
      const totalW = weights.reduce((acc, v) => acc + v, 0);
      let accW = 0;

      for (let bi = 0; bi < sideBulbs; bi++) {
        accW += weights[bi];
        const along = start + (accW / totalW) * span;
        const cv = curves.find((c) => along <= c.b.along) || curves[curves.length - 1];
        const u = Math.max(0, Math.min(1, (along - cv.a.along) / (cv.b.along - cv.a.along || 1)));
        const mu = 1 - u;
        const off =
          mu * mu * mu * cv.a.offset +
          3 * mu * mu * u * cv.c1.offset +
          3 * mu * u * u * cv.c2.offset +
          u * u * u * cv.b.offset;
        const pos = edgePt(side, along, off);
        const visible = off <= 4 || cv.front;
        if (!visible) continue;
        const baseHue = BULB_HUES[(bulbs.length + (seed % BULB_HUES.length)) % BULB_HUES.length];
        bulbs.push({
          x: pos.x,
          y: pos.y,
          angle: baseAngles[side] + (rand() - 0.5) * 18,
          hue: (baseHue + (rand() - 0.5) * 14 + 360) % 360,
          delay: -rand() * 4.8,
        });
      }

      const cornerCurve = ` Q${fmt(edgePt(side, len - 4, 4))} ${fmt(edgePt((side + 1) % 4, corners[(side + 1) % 4], 4))}`;
      path += cornerCurve;
      if (rand() < 0.35) frontPath += ` M${fmt(edgePt(side, end, 4))}${cornerCurve}`;
    }

    return { bulbs, path: `${path} Z`, frontPath };
  }

  let garlandSeq = 0;
  function renderGarlandTrim(trim, seed) {
    const parent = trim.parentElement;
    if (!parent) return;
    const width = Math.max(60, Math.round(trim.clientWidth || parent.clientWidth + 8));
    const height = Math.max(60, Math.round(trim.clientHeight || parent.clientHeight + 8));
    const radius = parseFloat(getComputedStyle(parent).borderTopLeftRadius) || 8;
    const isNarrow = compactQuery.matches;
    const maxWave = isNarrow ? 10 : 18;
    const density = isNarrow ? 0.72 : 1;

    const key = `${width}x${height}x${Math.round(radius)}x${maxWave}`;
    if (trim.dataset.garlandKey === key) return;
    trim.dataset.garlandKey = key;

    const maskId = trim.dataset.maskId || `winter-wire-${++garlandSeq}`;
    trim.dataset.maskId = maskId;

    const { bulbs, path, frontPath } = buildGarlandGeometry(seed, width, height, maxWave, density);
    const ns = "http://www.w3.org/2000/svg";

    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "winter-cord");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("focusable", "false");

    const defs = document.createElementNS(ns, "defs");
    const mask = document.createElementNS(ns, "mask");
    mask.setAttribute("id", maskId);
    mask.setAttribute("maskUnits", "userSpaceOnUse");
    mask.setAttribute("x", "-48");
    mask.setAttribute("y", "-48");
    mask.setAttribute("width", String(width + 96));
    mask.setAttribute("height", String(height + 96));

    const outerRect = document.createElementNS(ns, "rect");
    outerRect.setAttribute("x", "-48");
    outerRect.setAttribute("y", "-48");
    outerRect.setAttribute("width", String(width + 96));
    outerRect.setAttribute("height", String(height + 96));
    outerRect.setAttribute("fill", "white");

    const cutoutRect = document.createElementNS(ns, "rect");
    cutoutRect.setAttribute("x", "4");
    cutoutRect.setAttribute("y", "4");
    cutoutRect.setAttribute("width", String(Math.max(0, width - 8)));
    cutoutRect.setAttribute("height", String(Math.max(0, height - 8)));
    cutoutRect.setAttribute("rx", String(radius));
    cutoutRect.setAttribute("fill", "black");

    mask.appendChild(outerRect);
    mask.appendChild(cutoutRect);
    defs.appendChild(mask);
    svg.appendChild(defs);

    const gBack = document.createElementNS(ns, "g");
    gBack.setAttribute("mask", `url(#${maskId})`);
    const backShadow = document.createElementNS(ns, "path");
    backShadow.setAttribute("class", "winter-cord-shadow");
    backShadow.setAttribute("d", path);
    const backHi = document.createElementNS(ns, "path");
    backHi.setAttribute("class", "winter-cord-highlight");
    backHi.setAttribute("d", path);
    gBack.appendChild(backShadow);
    gBack.appendChild(backHi);
    svg.appendChild(gBack);

    if (frontPath) {
      const gFront = document.createElementNS(ns, "g");
      const fShadow = document.createElementNS(ns, "path");
      fShadow.setAttribute("class", "winter-cord-shadow winter-cord-front");
      fShadow.setAttribute("d", frontPath);
      const fHi = document.createElementNS(ns, "path");
      fHi.setAttribute("class", "winter-cord-highlight");
      fHi.setAttribute("d", frontPath);
      gFront.appendChild(fShadow);
      gFront.appendChild(fHi);
      svg.appendChild(gFront);
    }

    const frag = document.createDocumentFragment();
    frag.appendChild(svg);

    for (let i = 0; i < bulbs.length; i++) {
      const b = bulbs[i];
      const el = document.createElement("i");
      el.className = "winter-bulb";
      el.style.left = `${b.x.toFixed(1)}px`;
      el.style.top = `${b.y.toFixed(1)}px`;
      el.style.setProperty("--bulb-angle", `${b.angle.toFixed(1)}deg`);
      el.style.setProperty("--bulb-delay", `${b.delay.toFixed(2)}s`);
      el.style.setProperty("--bulb-color", `hsl(${b.hue.toFixed(0)} 76% 62%)`);
      el.style.setProperty("--bulb-hot", `hsl(${b.hue.toFixed(0)} 92% 91%)`);
      el.style.setProperty("--bulb-deep", `hsl(${b.hue.toFixed(0)} 56% 32%)`);
      el.style.setProperty("--bulb-halo", `hsl(${b.hue.toFixed(0)} 84% 62% / 0.42)`);
      el.style.setProperty("--bulb-spill", `hsl(${b.hue.toFixed(0)} 88% 62% / 0.34)`);
      const glass = document.createElement("b");
      glass.className = "winter-bulb-glass";
      el.appendChild(glass);
      frag.appendChild(el);
    }

    trim.replaceChildren(frag);
  }

  // ---------------- 5. Unified Snowfall + Card Accumulation + Cursor/Touch Melting ----------------
  const HOST_SELECTOR = [
    ".places .place",
    ".feature",
    ".stop",
    ".creature",
    ".event-card",
    ".questcard",
    ".map-workspace",
    ".collection",
    ".events-shell",
    ".passport-shell",
    ".closing",
  ].join(",");

  const GARLAND_SELECTOR = ".places .place, .closing";

  const GIFT_SELECTOR = ".closing";

  function createGiftPair() {
    const wrap = document.createElement("span");
    wrap.className = "winter-gift-pair";
    wrap.setAttribute("aria-hidden", "true");
    const img = document.createElement("img");
    img.src = "winter-gifts.webp";
    img.width = 380;
    img.height = 248;
    img.alt = "";
    img.loading = "lazy";
    img.decoding = "async";
    wrap.appendChild(img);
    return wrap;
  }

  const hostMap = new Map();
  let hostList = [];
  let activeSurfaces = [];
  let hostIdSeq = 0;
  let needsHostScan = true;
  let needsSurfaceUpdate = true;
  let lastSurfaceUpdateAt = 0;
  let hostResizeObserver = null;

  let snowRaf = 0;
  let snowWrap = null;
  let snowCanvas = null;
  let flakes = [];
  let loosePuffs = [];
  let droplets = [];
  let sprites = null;
  let meltedCount = 0;
  let settledCount = 0;
  let cardSettledCount = 0;
  let brushedCount = 0;
  let currentDpr = 1;
  let viewW = 1;
  let viewH = 1;
  let bottomBank = createSnowBank(1, 24, 4);
  let bottomCanvas = null;
  let bottomBankDirty = true;
  let bottomSweptAt = -1e4;
  let bottomBrushedCount = 0;
  let bottomSettledCount = 0;
  const warmthTrail = [];
  let lastWarmPoint = null;
  const MELT_RADIUS = 128;

  function scheduleSnowHostScan() {
    needsHostScan = true;
    needsSurfaceUpdate = true;
  }

  function scanSnowHosts() {
    needsHostScan = false;
    const isCompact = compactQuery.matches;
    const maxCapHeight = isCompact ? 15 : 22.5;
    const nodes = Array.from(document.querySelectorAll(HOST_SELECTOR));
    const seen = new Set();
    const nextList = [];

    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.clientWidth < 70 || el.clientHeight < 35) continue;
      if (!el.getClientRects().length) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === "hidden" || cs.display === "none") continue;

      el.classList.add("winter-snow-host");
      if (cs.overflowY === "hidden" || cs.overflowY === "clip") {
        el.classList.add("winter-snow-unclip");
      }

      const rLeft = parseFloat(cs.borderTopLeftRadius) || 0;
      const rRight = parseFloat(cs.borderTopRightRadius) || 0;
      const bankW = Math.max(40, el.clientWidth - rLeft - rRight);

      let rec = hostMap.get(el);
      if (!rec) {
        const seed = hashSeed(
          el.dataset.placeId ||
            el.getAttribute("href") ||
            (el.textContent || "").trim().slice(0, 80) ||
            String(++hostIdSeq)
        );
        const cap = document.createElement("canvas");
        cap.className = `winter-snow-cap${el.tagName === "FOOTER" ? " winter-snow-cap--footer" : ""}`;
        cap.setAttribute("aria-hidden", "true");
        cap.style.left = `${rLeft}px`;
        cap.style.width = `calc(100% - ${rLeft + rRight}px)`;
        el.appendChild(cap);

        let trim = null;
        if (el.matches(GARLAND_SELECTOR)) {
          trim = document.createElement("span");
          trim.className = "winter-card-trim";
          trim.setAttribute("aria-hidden", "true");
          el.appendChild(trim);
        }

        let gifts = null;
        if (el.matches(GIFT_SELECTOR)) {
          gifts = createGiftPair();
          el.appendChild(gifts);
        }

        rec = {
          id: ++hostIdSeq,
          el,
          canvas: cap,
          trim,
          gifts,
          seed,
          edgeLeft: rLeft,
          edgeRight: rRight,
          bank: createSnowBank(bankW, maxCapHeight, nextList.length * 0.85 + 0.7),
          dirty: true,
          sweptAt: -1e4,
        };
        hostMap.set(el, rec);
        if (hostResizeObserver) hostResizeObserver.observe(el);
        paintCapCanvas(rec, Math.min(window.devicePixelRatio || 1, isLowPowerDevice ? 1 : 1.5));
        if (trim) renderGarlandTrim(trim, seed);
      } else {
        if (rec.edgeLeft !== rLeft || rec.edgeRight !== rRight) {
          rec.edgeLeft = rLeft;
          rec.edgeRight = rRight;
          rec.canvas.style.left = `${rLeft}px`;
          rec.canvas.style.width = `calc(100% - ${rLeft + rRight}px)`;
        }
        if (Math.abs(rec.bank.width - bankW) > 1.5) {
          rec.bank = resizeBank(rec.bank, bankW, maxCapHeight);
          rec.dirty = true;
        }
        if (rec.trim) renderGarlandTrim(rec.trim, rec.seed);
      }

      seen.add(el);
      nextList.push(rec);
      if (nextList.length >= 96) break;
    }

    for (const [el, rec] of hostMap) {
      if (!seen.has(el)) {
        hostMap.delete(el);
        if (hostResizeObserver) hostResizeObserver.unobserve(el);
        rec.canvas?.remove();
        rec.trim?.remove();
        rec.gifts?.remove();
        el.classList.remove("winter-snow-host", "winter-snow-unclip");
      }
    }

    hostList = nextList;
    needsSurfaceUpdate = true;
  }

  function updateSurfaces() {
    const header = document.querySelector("header");
    const headerBottom = header ? header.getBoundingClientRect().bottom : 0;
    const isCompact = compactQuery.matches;
    const capMax = isCompact ? 15 : 22.5;
    const maxSurfaces = isLowPowerDevice ? 16 : isCompact ? 18 : 42;
    const list = [];

    for (let i = 0; i < hostList.length; i++) {
      const rec = hostList[i];
      const el = rec.el;
      if (!el.isConnected) continue;
      const bankW = Math.max(40, el.clientWidth - rec.edgeLeft - rec.edgeRight);
      if (Math.abs(rec.bank.width - bankW) > 1.5) {
        rec.bank = resizeBank(rec.bank, bankW, capMax);
        rec.dirty = true;
      }
      const rect = el.getBoundingClientRect();
      if (rect.top < headerBottom - 10 || rect.top > viewH - 22) {
        if (rec.dirty && rect.bottom > 0 && rect.top < viewH) {
          paintCapCanvas(rec, Math.min(currentDpr, 1.5));
        }
        continue;
      }
      if (rect.right <= 0 || rect.left >= viewW) continue;
      const sx = rect.width / (el.offsetWidth || 1);
      const sy = rect.height / (el.offsetHeight || 1);
      list.push({
        x: rect.left + (el.clientLeft + rec.edgeLeft) * sx,
        y: rect.top + el.clientTop * sy,
        width: rec.bank.width * sx,
        sx,
        sy,
        bank: rec.bank,
        rec,
      });
      if (list.length >= maxSurfaces) break;
    }

    list.sort((a, b) => a.y - b.y);
    list.push({
      x: 0,
      y: viewH + 0.5,
      width: viewW,
      sx: 1,
      sy: 1,
      bank: bottomBank,
      rec: null,
    });
    activeSurfaces = list;
    needsSurfaceUpdate = false;
  }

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

    // 6: Tiny diamond frost glint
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

    // 2 soft frosted dot sprites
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
    const y = startAtTop ? -18 - Math.random() * 44 : Math.random() * h;

    // 50% tiny micro-flakes & frost specks (brisk crisp winter cadence)
    if (roll < 0.5) {
      const tinyCrystal = Math.random() < 0.44;
      return {
        layer: 0,
        x,
        y,
        size: tinyCrystal ? 6.6 + Math.random() * 4.0 : 4.0 + Math.random() * 3.8,
        vy: 34 + Math.random() * 24,
        vx: -8 + Math.random() * 16,
        swayAmp: 0.42 + Math.random() * 0.52,
        swayFreq: 0.65 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: tinyCrystal ? (Math.random() - 0.5) * 1.25 : 0,
        alpha: 0.74 + Math.random() * 0.24,
        crystal: tinyCrystal,
        spriteIdx: tinyCrystal ? (Math.random() < 0.5 ? 6 : 7) : Math.floor(Math.random() * 2),
        melt: 0,
        dropletSpawned: false,
        canSettle: Math.random() < 0.78,
      };
    }

    // 32% small ornate varied crystals
    if (roll < 0.82) {
      return {
        layer: 1,
        x,
        y,
        size: 9 + Math.random() * 5.2,
        vy: 48 + Math.random() * 26,
        vx: -11 + Math.random() * 22,
        swayAmp: 0.72 + Math.random() * 0.68,
        swayFreq: 0.76 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.15,
        alpha: 0.8 + Math.random() * 0.19,
        crystal: true,
        spriteIdx: Math.floor(Math.random() * 8),
        melt: 0,
        dropletSpawned: false,
        canSettle: Math.random() < 0.9,
      };
    }

    // 13% medium intricate snowflakes
    if (roll < 0.95) {
      return {
        layer: 2,
        x,
        y,
        size: 15 + Math.random() * 5.5,
        vy: 62 + Math.random() * 28,
        vx: -13 + Math.random() * 26,
        swayAmp: 0.92 + Math.random() * 0.72,
        swayFreq: 0.84 + Math.random() * 0.72,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.9,
        alpha: 0.85 + Math.random() * 0.15,
        crystal: true,
        spriteIdx: Math.floor(Math.random() * 6),
        melt: 0,
        dropletSpawned: false,
        canSettle: true,
      };
    }

    // 5% close-foreground hero flakes
    const isCrystal = Math.random() < 0.68;
    return {
      layer: 2,
      x,
      y,
      size: isCrystal ? 21 + Math.random() * 6.0 : 10.5 + Math.random() * 4.2,
      vy: 78 + Math.random() * 32,
      vx: -15 + Math.random() * 30,
      swayAmp: 1.08 + Math.random() * 0.75,
      swayFreq: 0.9 + Math.random() * 0.72,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vrot: isCrystal ? (Math.random() - 0.5) * 0.72 : 0,
      alpha: 0.88 + Math.random() * 0.12,
      crystal: isCrystal,
      spriteIdx: isCrystal ? Math.floor(Math.random() * 5) : 0,
      melt: 0,
      dropletSpawned: false,
      canSettle: true,
    };
  }

  function seedFlakes(w, h) {
    const baseCount = Math.min(310, Math.max(92, Math.round((w * h) / 4500)));
    const count = isLowPowerDevice ? Math.min(125, Math.round(baseCount * 0.55)) : baseCount;
    flakes = Array.from({ length: count }, () => createFlake(w, h, false));
    loosePuffs = [];
    droplets = [];
  }

  function spawnMeltDroplets(x, y, baseSize) {
    const num = baseSize > 11 ? 3 : 2;
    for (let k = 0; k < num; k++) {
      if (droplets.length > 130) droplets.shift();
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
    let dxStep = 0;
    const prevWarm = !breakChain && lastWarmPoint && now - lastWarmPoint.t < 240 ? lastWarmPoint : null;
    if (prevWarm) {
      const dx = x - prevWarm.x;
      const dy = y - prevWarm.y;
      dxStep = dx;
      const dist = Math.hypot(dx, dy);
      if (dist > 34) {
        const steps = Math.min(8, Math.floor(dist / 34));
        for (let s = 1; s < steps; s++) {
          const frac = s / steps;
          warmthTrail.push({
            x: prevWarm.x + dx * frac,
            y: prevWarm.y + dy * frac,
            dx: dx / steps,
            t: now,
          });
        }
      }
    }
    const pt = { x, y, dx: dxStep, t: now };
    warmthTrail.push(pt);
    lastWarmPoint = pt;
    while (warmthTrail.length > 28) warmthTrail.shift();

    // Brush/scoop snow off any card cap along the entire swipe path
    if (winterEnabled && activeSurfaces.length) {
      const brushRadius = compactQuery.matches ? 32 : 44;
      const speedBoost = Math.min(48, Math.hypot(dxStep, 0) * 1.7);
      const maxPuffs = isLowPowerDevice ? 70 : compactQuery.matches ? 110 : 190;
      const segStartX = prevWarm ? prevWarm.x : x;
      const segStartY = prevWarm ? prevWarm.y : y;
      const segDist = prevWarm ? Math.hypot(x - segStartX, y - segStartY) : 0;
      const brushSteps = Math.max(1, Math.min(16, Math.ceil(segDist / 16)));

      for (let i = 0; i < activeSurfaces.length; i++) {
        const surf = activeSurfaces[i];
        let touched = false;
        for (let bs = 0; bs < brushSteps; bs++) {
          const t = brushSteps === 1 ? 1 : (bs + 1) / brushSteps;
          const bx = segStartX + (x - segStartX) * t;
          const by = segStartY + (y - segStartY) * t;
          if (bx < surf.x - 24 || bx > surf.x + surf.width + 24) continue;
          const pileH = sampleBank(surf.bank, Math.max(0, Math.min(surf.bank.width, (bx - surf.x) / surf.sx))) * surf.sy;
          if (by >= surf.y - Math.max(24, pileH) - 22 && by <= surf.y + 24) {
            const removed = sweepBank(surf.bank, (bx - surf.x) / surf.sx, brushRadius / surf.sx);
            if (removed.length) {
              touched = true;
              brushedCount += removed.length;
              if (!surf.rec) bottomBrushedCount += removed.length;
              if (!reducedMotionQuery.matches) {
                for (const puff of removed) {
                  const count = Math.min(4, Math.ceil(puff.amount * 0.9));
                  for (let k = 0; k < count && loosePuffs.length < maxPuffs; k++) {
                    const px = surf.x + puff.x * surf.sx;
                    const dir = px >= bx ? 1 : -1;
                    loosePuffs.push({
                      x: px + (Math.random() - 0.5) * 7,
                      y: surf.y - Math.min(24, puff.amount * surf.sy) - 2,
                      vx: dir * (28 + Math.random() * 68) + Math.max(-165, Math.min(165, dxStep * 4.2)),
                      vy: -28 - Math.random() * 64 - speedBoost,
                      r: 1.1 + Math.random() * 2.2,
                      life: 1.4,
                    });
                  }
                }
              }
            }
          }
        }
        if (touched) {
          if (surf.rec) {
            surf.rec.dirty = true;
            surf.rec.sweptAt = now;
          } else {
            bottomBankDirty = true;
            bottomSweptAt = now;
          }
        }
      }
    }
  }

  function trySettleOnCard(x, prevY, currY, amount, isLoose) {
    for (let i = 0; i < activeSurfaces.length; i++) {
      const surf = activeSurfaces[i];
      if (x < surf.x || x > surf.x + surf.width) continue;
      const localX = (x - surf.x) / surf.sx;
      const surfaceY = surf.y - sampleBank(surf.bank, localX) * surf.sy;
      if (prevY <= surfaceY + 3 && currY >= surfaceY) {
        const depositAmt = surf.rec ? (isLoose ? 0.84 : amount * 3) : (isLoose ? 0.28 : amount);
        depositSnow(surf.bank, localX, depositAmt);
        settledCount += 1;
        if (surf.rec) {
          surf.rec.dirty = true;
          cardSettledCount += 1;
        } else {
          bottomBankDirty = true;
          bottomSettledCount += 1;
        }
        return true;
      }
    }
    return false;
  }

  function renderSnowFrame(ctx, w, h, dt, tSec, nowMs) {
    if (needsHostScan) scanSnowHosts();
    if (needsSurfaceUpdate || nowMs - lastSurfaceUpdateAt >= 90) {
      updateSurfaces();
      lastSurfaceUpdateAt = nowMs;
    }

    ctx.clearRect(0, 0, w, h);

    while (warmthTrail.length && nowMs - warmthTrail[0].t > 540) {
      warmthTrail.shift();
    }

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

    const breeze = Math.sin(tSec * 0.26) * 17 + Math.cos(tSec * 0.11) * 9;
    const meltR2 = MELT_RADIUS * MELT_RADIUS;

    // 1. Falling snowflakes (interactive melting + landing on card tops!)
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const depthScale = f.layer === 0 ? 0.45 : f.layer === 1 ? 0.82 : 1.18;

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
        f.melt += (2.4 + heat * 4.8) * dt;
        f.x += pushX * 56 * dt;
        f.y += pushY * 22 * dt;
        if (f.melt > 0.16 && !f.dropletSpawned) {
          f.dropletSpawned = true;
          spawnMeltDroplets(f.x, f.y, f.size);
        }
      } else if (f.melt > 0) {
        f.melt += 1.75 * dt;
      }

      if (f.melt >= 1) {
        meltedCount += 1;
        flakes[i] = createFlake(w, h, true);
        continue;
      }

      const prevY = f.y;
      const slowFactor = 1 - f.melt * 0.55;
      f.y += f.vy * slowFactor * dt;
      f.x +=
        (f.vx + breeze * depthScale + Math.sin(tSec * f.swayFreq + f.phase) * 18 * f.swayAmp) *
        dt;
      f.rot += f.vrot * (1 + f.melt * 1.4) * dt;

      if (f.canSettle && f.melt < 0.15 && dt > 0) {
        const depositAmt = 0.65 + (f.layer + 1) * 0.34;
        if (trySettleOnCard(f.x, prevY, f.y, depositAmt, false)) {
          flakes[i] = createFlake(w, h, true);
          continue;
        }
      }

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
      const drawAlpha = Math.max(0, f.alpha * (1 - f.melt * 0.92) * 0.72);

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

      if (f.melt > 0.18 && f.melt < 0.92) {
        const gAlpha = Math.sin(((f.melt - 0.18) / 0.74) * Math.PI) * 0.78;
        ctx.globalAlpha = gAlpha;
        ctx.fillStyle = "#cde8ff";
        ctx.beginPath();
        ctx.arc(f.x, f.y, Math.max(1.5, drawSize * 0.24), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 2. Loose powdery snow puffs kicked up when brushing card snow caps
    if (loosePuffs.length) {
      let writeIdx = 0;
      ctx.fillStyle = "#ffffff";
      for (let i = 0; i < loosePuffs.length; i++) {
        const p = loosePuffs[i];
        const prevY = p.y;
        p.vy += 175 * dt;
        p.vx *= Math.exp(-0.7 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0 || p.y > h + 16 || trySettleOnCard(p.x, prevY, p.y, 0.28, true)) {
          continue;
        }
        ctx.globalAlpha = Math.min(1, p.life / 0.7);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        loosePuffs[writeIdx++] = p;
      }
      loosePuffs.length = writeIdx;
    }

    // 3. Evaporating melt droplets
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

    // 4. Regrow brushed card snow caps (3x faster) & bottom viewport drift
    for (let i = 0; i < activeSurfaces.length; i++) {
      const rec = activeSurfaces[i].rec;
      if (!rec) continue;
      if (nowMs - rec.sweptAt > 1800 && regrowBank(rec.bank, dt, 2.7)) {
        rec.dirty = true;
      }
      if (rec.dirty) {
        paintCapCanvas(rec, Math.min(currentDpr, 1.5));
      }
    }

    if (nowMs - bottomSweptAt > 3600 && regrowBank(bottomBank, dt, 1.25)) {
      bottomBankDirty = true;
    }

    const bottomBand = Math.max(20, Math.ceil(bottomBank.maximum) + 4);
    const bottomCanvasH = bottomBand + 5;
    if (!bottomCanvas) bottomCanvas = document.createElement("canvas");
    if (bottomBankDirty) {
      const bw = Math.round(w * currentDpr);
      const bh = Math.round(bottomCanvasH * currentDpr);
      if (bottomCanvas.width !== bw) bottomCanvas.width = bw;
      if (bottomCanvas.height !== bh) bottomCanvas.height = bh;
      const bctx = bottomCanvas.getContext("2d");
      if (bctx) {
        bctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);
        bctx.clearRect(0, 0, w, bottomCanvasH);
        drawBank(bctx, bottomBank, 0, bottomBand);
      }
      bottomBankDirty = false;
    }
    ctx.drawImage(bottomCanvas, 0, h - bottomBand + 0.5, w, bottomCanvasH);
  }

  function startSnowSystem() {
    const header = document.querySelector("header");
    let headerCap = null;
    if (header && !header.querySelector(":scope > .winter-snow-cap--header")) {
      header.classList.add("winter-snow-host");
      headerCap = document.createElement("canvas");
      headerCap.className = "winter-snow-cap winter-snow-cap--header";
      headerCap.setAttribute("aria-hidden", "true");
      header.appendChild(headerCap);
      drawHeaderCap(headerCap, 0.8);
    }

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

    if ("ResizeObserver" in window) {
      hostResizeObserver = new ResizeObserver(() => {
        needsSurfaceUpdate = true;
      });
    }

    let ctx = snowCanvas.getContext("2d");
    const resize = () => {
      const isCompact = compactQuery.matches;
      const dprCap = isLowPowerDevice ? 1 : isCompact ? 1.25 : 1.75;
      const prevW = viewW;
      viewW = Math.max(1, window.innerWidth);
      viewH = Math.max(1, window.innerHeight);
      currentDpr = Math.min(window.devicePixelRatio || 1, dprCap);
      snowCanvas.width = Math.round(viewW * currentDpr);
      snowCanvas.height = Math.round(viewH * currentDpr);
      ctx = snowCanvas.getContext("2d");
      if (ctx) ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);

      const bottomMax = isCompact ? 12 : 24;
      if (prevW > 1) {
        bottomBank = resizeBank(bottomBank, viewW, bottomMax);
      } else {
        bottomBank = createSnowBank(viewW, bottomMax, 4);
        for (let i = 0; i < bottomBank.heights.length; i++) {
          bottomBank.heights[i] = Math.min(
            bottomBank.ceiling[i],
            10 + Math.sin(i * 0.17) * 2.2 + Math.sin(i * 0.7)
          );
        }
        bottomBank.rest = bottomBank.heights.slice();
      }
      bottomBankDirty = true;

      if (headerCap) drawHeaderCap(headerCap, 0.8);
      scanSnowHosts();
      updateSurfaces();
      seedFlakes(viewW, viewH);
      if (ctx && winterEnabled) renderSnowFrame(ctx, viewW, viewH, 0, performance.now() / 1000, performance.now());
    };

    resize();

    let resizeTimer = 0;
    window.addEventListener(
      "resize",
      () => {
        clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(resize, 120);
      },
      { passive: true }
    );

    window.addEventListener(
      "scroll",
      () => {
        needsSurfaceUpdate = true;
      },
      { capture: true, passive: true }
    );

    if ("MutationObserver" in window) {
      let moTimer = 0;
      const ignoreRe = /winter-decor|winter-card-trim|winter-snow-cap|leaflet-container/;
      const bodyMo = new MutationObserver((mutations) => {
        let relevant = false;
        for (let i = 0; i < mutations.length; i++) {
          const t = mutations[i].target;
          if (!(t instanceof Element)) continue;
          if (ignoreRe.test(t.className || "")) continue;
          if (t.closest?.(".winter-decor, .winter-card-trim, .leaflet-container, model-viewer, #atlas-footer-social-note")) continue;
          relevant = true;
          break;
        }
        if (!relevant || moTimer) return;
        moTimer = window.setTimeout(() => {
          moTimer = 0;
          scheduleSnowHostScan();
        }, 240);
      });
      bodyMo.observe(document.body, { childList: true, subtree: true });
    }

    document.addEventListener("load", () => {
      needsSurfaceUpdate = true;
    }, true);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        needsSurfaceUpdate = true;
      });
    }

    const onPointerInput = (x, y, breakChain = false) => {
      if (!winterEnabled || reducedMotionQuery.matches) return;
      recordPointerWarmth(x, y, breakChain);
    };
    if ("PointerEvent" in window) {
      window.addEventListener("pointermove", (e) => onPointerInput(e.clientX, e.clientY, false), { passive: true });
      window.addEventListener("pointerdown", (e) => onPointerInput(e.clientX, e.clientY, true), { passive: true });
    } else {
      window.addEventListener("mousemove", (e) => onPointerInput(e.clientX, e.clientY, false), { passive: true });
    }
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
      if (ctx) renderSnowFrame(ctx, viewW, viewH, dt, now / 1000, now);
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
        if (ctx && winterEnabled) renderSnowFrame(ctx, viewW, viewH, 0, performance.now() / 1000, performance.now());
      },
      resume: () => {
        pausedForTest = false;
        resume();
      },
      meltAt: (x, y) => {
        recordPointerWarmth(x, y, true);
        const now = performance.now();
        if (ctx && winterEnabled) renderSnowFrame(ctx, viewW, viewH, 0.08, now / 1000, now);
      },
      sweep: (x1, y1, x2, y2) => {
        recordPointerWarmth(x1, y1, true);
        recordPointerWarmth(x2, y2, false);
        const now = performance.now();
        if (ctx && winterEnabled) renderSnowFrame(ctx, viewW, viewH, 0.08, now / 1000, now);
      },
      stats: () => {
        const cardHosts = hostList.filter((h) => h.el.tagName !== "FOOTER");
        let sumH = 0;
        let lenH = 0;
        let maxH = 0;
        for (const h of cardHosts) {
          const arr = h.bank.heights;
          for (let i = 0; i < arr.length; i++) {
            sumH += arr[i];
            if (arr[i] > maxH) maxH = arr[i];
          }
          lenH += arr.length;
        }
        return {
          enabled: winterEnabled,
          flakeCount: flakes.length,
          crystalCount: flakes.filter((f) => f.crystal).length,
          smallFlakeCount: flakes.filter((f) => f.size <= 11).length,
          variantCount: sprites ? sprites.crystals.length + sprites.dots.length : 0,
          hostCount: hostList.length,
          activeSurfaceCount: activeSurfaces.length,
          garlandCount: hostList.filter((h) => !!h.trim).length,
          giftCount: hostList.filter((h) => !!h.gifts).length,
          meltedCount,
          settledCount,
          cardSettledCount,
          brushedCount,
          bottomBrushedCount,
          bottomSettledCount,
          cardMaxCap: cardHosts[0]?.bank.maximum || 0,
          cardAvgHeight: Number((sumH / Math.max(1, lenH)).toFixed(2)),
          cardPeakHeight: Number(maxH.toFixed(2)),
          bottomAvgHeight: Number(
            (
              bottomBank.heights.reduce((sum, h) => sum + h, 0) /
              Math.max(1, bottomBank.heights.length)
            ).toFixed(2)
          ),
          avgVy: Number(
            (flakes.reduce((sum, f) => sum + f.vy, 0) / Math.max(1, flakes.length)).toFixed(1)
          ),
          meltingActive: flakes.filter((f) => f.melt > 0).length,
          dropletCount: droplets.length,
          puffCount: loosePuffs.length,
        };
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
    const snowCtrl = startSnowSystem();
    initWinterToggle(snowCtrl);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
