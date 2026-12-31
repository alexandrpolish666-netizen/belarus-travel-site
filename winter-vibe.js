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

  // 1024-entry trig lookup table for sub-1ms (1000+ FPS headroom) particle physics & rotation
  const LUT_SIZE = 1024;
  const LUT_MASK = LUT_SIZE - 1;
  const LUT_SCALE = LUT_SIZE / (Math.PI * 2);
  const SIN_LUT = new Float32Array(LUT_SIZE);
  for (let i = 0; i < LUT_SIZE; i++) {
    SIN_LUT[i] = Math.sin((i / LUT_SIZE) * Math.PI * 2);
  }
  const sinFast = (rad) => SIN_LUT[((rad * LUT_SCALE) | 0) & LUT_MASK];
  const cosFast = (rad) => SIN_LUT[(((rad * LUT_SCALE) | 0) + 256) & LUT_MASK];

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
      if (dist >= 1 || bank.heights[i] <= 0.03) continue;
      const strength = dist < 0.62 ? 1 : Math.min(1, ((1 - dist) / 0.38) * 1.2);
      const take = bank.heights[i] * strength;
      bank.heights[i] = Math.max(0, bank.heights[i] - take);
      if (take > 0.12) puffs.push({ x: i * bank.step, amount: take });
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

  const bankGradCache = new WeakMap();
  function getBankGradient(ctx, bank, baselineY) {
    let map = bankGradCache.get(ctx);
    if (!map) {
      map = new Map();
      bankGradCache.set(ctx, map);
    }
    const key = `${Math.round(baselineY)}:${Math.round(bank.maximum * 10)}`;
    let grad = map.get(key);
    if (!grad) {
      grad = ctx.createLinearGradient(0, baselineY - bank.maximum, 0, baselineY + 1);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.58, "#f7fbff");
      grad.addColorStop(1, "#d5e4f0");
      if (map.size > 12) map.clear();
      map.set(key, grad);
    }
    return grad;
  }

  function drawBank(ctx, bank, offsetX, baselineY) {
    const len = bank.heights.length;
    const yAt = (i) => baselineY - bank.heights[i] * Math.min(1, i / 3.2, (len - 1 - i) / 3.2);

    const grad = getBankGradient(ctx, bank, baselineY);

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

      const traceSeg = (dy = 0) => {
        ctx.beginPath();
        ctx.moveTo(x0, baselineY + 0.8 + dy);
        for (let i = segStart; i <= segEnd; i++) {
          const px = offsetX + i * bank.step;
          const py = yAt(i) + dy;
          if (i === segStart) {
            ctx.quadraticCurveTo(x0, baselineY + dy, px, py);
          } else {
            const prevX = offsetX + (i - 1) * bank.step;
            const prevY = yAt(i - 1) + dy;
            ctx.quadraticCurveTo(prevX, prevY, (prevX + px) / 2, (prevY + py) / 2);
          }
        }
        ctx.quadraticCurveTo(x1, baselineY + dy, x1, baselineY + 0.8 + dy);
        ctx.closePath();
      };

      // Two-pass soft contact shadow (zero GPU shadowBlur cost, silky on Safari/mobile)
      traceSeg(1.5);
      ctx.fillStyle = "rgba(40, 32, 24, 0.14)";
      ctx.fill();

      traceSeg(0);
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = 0.7;
      ctx.strokeStyle = "rgba(204, 220, 236, 0.78)";
      ctx.stroke();
    }
  }

  function paintCapCanvas(hostRec, dpr, nowMs = performance.now()) {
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
    const ctx = hostRec.ctx || (hostRec.ctx = canvas.getContext("2d"));
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, hostRec.bank.width, cssH);
    drawBank(ctx, hostRec.bank, 0, bandH);
    hostRec.dirty = false;
    hostRec.forcePaint = false;
    hostRec.lastPaintAt = nowMs;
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
    const traceHeader = (dy = 0) => {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cssW, 0);
      ctx.lineTo(cssW, pts[pts.length - 1].y + dy);
      for (let i = pts.length - 2; i >= 0; i--) {
        const next = pts[i + 1];
        const curr = pts[i];
        ctx.quadraticCurveTo(next.x, next.y + dy, (curr.x + next.x) / 2, (curr.y + next.y) / 2 + dy);
      }
      ctx.lineTo(0, pts[0].y + dy);
      ctx.closePath();
    };
    // Two-pass contact shadow (zero GPU shadowBlur cost)
    traceHeader(1.5);
    ctx.fillStyle = "rgba(62, 36, 14, 0.14)";
    ctx.fill();

    traceHeader(0);
    const grad = ctx.createLinearGradient(0, 0, 0, cssH);
    grad.addColorStop(0, "rgba(255,255,255,0.98)");
    grad.addColorStop(0.62, "rgba(244,248,252,0.95)");
    grad.addColorStop(1, "rgba(220,230,238,0.88)");
    ctx.fillStyle = grad;
    ctx.fill();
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
    const backDrop = document.createElementNS(ns, "path");
    backDrop.setAttribute("class", "winter-cord-drop");
    backDrop.setAttribute("d", path);
    const backShadow = document.createElementNS(ns, "path");
    backShadow.setAttribute("class", "winter-cord-shadow");
    backShadow.setAttribute("d", path);
    const backHi = document.createElementNS(ns, "path");
    backHi.setAttribute("class", "winter-cord-highlight");
    backHi.setAttribute("d", path);
    gBack.appendChild(backDrop);
    gBack.appendChild(backShadow);
    gBack.appendChild(backHi);
    svg.appendChild(gBack);

    if (frontPath) {
      const gFront = document.createElementNS(ns, "g");
      const fDrop = document.createElementNS(ns, "path");
      fDrop.setAttribute("class", "winter-cord-drop");
      fDrop.setAttribute("d", frontPath);
      const fShadow = document.createElementNS(ns, "path");
      fShadow.setAttribute("class", "winter-cord-shadow winter-cord-front");
      fShadow.setAttribute("d", frontPath);
      const fHi = document.createElementNS(ns, "path");
      fHi.setAttribute("class", "winter-cord-highlight");
      fHi.setAttribute("d", frontPath);
      gFront.appendChild(fDrop);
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
    ".school",
    ".route",
    ".route-featured-banner",
    ".route-controls",
    ".map-panel",
    ".bison-feature",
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
  let shakenCount = 0;
  let currentDpr = 1;
  let viewW = 1;
  let viewH = 1;
  const shakeTrack = {
    hostId: 0,
    lastX: 0,
    dir: 0,
    reversals: 0,
    travel: 0,
    t0: 0,
    cooldownAt: 0,
  };
  let bottomBank = createSnowBank(1, 24, 4);
  let bottomCanvas = null;
  let bottomCtx = null;
  let bottomBankDirty = true;
  let bottomSweptAt = -1e4;
  let bottomBrushedCount = 0;
  let bottomSettledCount = 0;
  const warmthTrail = [];
  let lastWarmPoint = null;
  const MELT_RADIUS = 128;
  const MELT_R2 = MELT_RADIUS * MELT_RADIUS;
  const INV_MELT_R = 1 / MELT_RADIUS;
  const INV_560 = 1 / 560;
  const INV_420 = 1 / 420;
  const INV_074_PI = Math.PI / 0.74;
  const INV_07 = 1 / 0.7;
  const LAYER_DEPTH = [0.45, 0.82, 1.18];
  let warmAuraSprite = null;
  let glintSprite = null;
  let puffSprite = null;
  let dropletSprite = null;

  let cachedHeaderEl = null;
  let cachedHeaderBottom = 68;
  let lastSurfaceScrollY = -1;
  let lastMeasureScrollY = 0;
  let scrollDirty = false;
  let lastRegrowAt = 0;
  let lastFrameMs = 0;
  let avgFrameMs = 0;
  let frameSamples = 0;
  let dotBatch = [];
  let crystalBatch = [];
  let glintBatch = [];

  function scheduleSnowHostScan() {
    needsHostScan = true;
    needsSurfaceUpdate = true;
  }

  function scanSnowHosts() {
    needsHostScan = false;
    const isCompact = compactQuery.matches;
    const maxCapHeight = isCompact ? 37.5 : 56.25;
    const nodes = Array.from(document.querySelectorAll(HOST_SELECTOR));
    const seen = new Set();
    const nextList = [];
    const capDpr = Math.min(window.devicePixelRatio || 1, isLowPowerDevice ? 1 : 1.25);

    for (const el of nodes) {
      if (!(el instanceof HTMLElement)) continue;
      if (el.clientWidth < 70 || el.clientHeight < 35) continue;
      let rec = hostMap.get(el);
      if (!rec) {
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
            ctx: cap.getContext("2d"),
            trim,
            gifts,
            seed,
            edgeLeft: rLeft,
            edgeRight: rRight,
            lastTrimW: el.clientWidth,
            bank: createSnowBank(bankW, maxCapHeight, nextList.length * 0.85 + 0.7),
            dirty: true,
            forcePaint: false,
            lastPaintAt: 0,
            sweptAt: -1e4,
          };
        hostMap.set(el, rec);
        if (hostResizeObserver) hostResizeObserver.observe(el);
        paintCapCanvas(rec, capDpr);
        if (trim) renderGarlandTrim(trim, seed);
      } else {
        const bankW = Math.max(40, el.clientWidth - rec.edgeLeft - rec.edgeRight);
        if (Math.abs(rec.bank.width - bankW) > 2) {
          rec.bank = resizeBank(rec.bank, bankW, maxCapHeight);
          rec.dirty = true;
        }
        if (rec.trim && Math.abs(el.clientWidth - (rec.lastTrimW || 0)) > 4) {
          rec.lastTrimW = el.clientWidth;
          renderGarlandTrim(rec.trim, rec.seed);
        }
      }

      seen.add(el);
      nextList.push(rec);
      if (nextList.length >= 120) break;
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
    if (!cachedHeaderEl || !cachedHeaderEl.isConnected) {
      cachedHeaderEl = document.querySelector("header");
    }
    const scrollY = window.scrollY || window.pageYOffset || 0;
    if (cachedHeaderEl && (scrollY < 160 || Math.abs(scrollY - lastSurfaceScrollY) > 120 || lastSurfaceScrollY < 0)) {
      cachedHeaderBottom = cachedHeaderEl.getBoundingClientRect().bottom;
    }
    lastSurfaceScrollY = scrollY;

    const headerBottom = cachedHeaderBottom;
    const isCompact = compactQuery.matches;
    const capMax = isCompact ? 37.5 : 56.25;
    const maxSurfaces = isLowPowerDevice ? 36 : isCompact ? 42 : 80;
    const list = [];

    for (let i = 0; i < hostList.length; i++) {
      const rec = hostList[i];
      const el = rec.el;
      if (!el.isConnected) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width < 40 || rect.height < 30) continue;
      if (rect.bottom < headerBottom - 16 || rect.top > viewH - 12) continue;
      if (rect.top < headerBottom - 68) continue;
      if (rect.right <= 0 || rect.left >= viewW) continue;
      const bankW = Math.max(40, rect.width - rec.edgeLeft - rec.edgeRight);
      if (Math.abs(rec.bank.width - bankW) > 2.5) {
        rec.bank = resizeBank(rec.bank, bankW, capMax);
        rec.dirty = true;
      }
      list.push({
        x: rect.left + rec.edgeLeft,
        y: rect.top,
        baseY: rect.top,
        width: bankW,
        height: rect.height,
        sx: bankW / (rec.bank.width || 1),
        sy: 1,
        bank: rec.bank,
        rec,
      });
      if (list.length >= maxSurfaces) break;
    }

    list.sort((a, b) => a.y - b.y);
    list.push({
      x: 0,
      y: viewH + 0.5,
      baseY: viewH + 0.5,
      width: viewW,
      height: 24,
      sx: 1,
      sy: 1,
      bank: bottomBank,
      rec: null,
    });
    activeSurfaces = list;
    lastMeasureScrollY = scrollY;
    needsSurfaceUpdate = false;
  }

  function buildSnowSprites() {
    const makeCanvas = (size) => {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      return c;
    };

    const prepCtx = (c, shadowAlpha = 0.78) => {
      const ctx = c.getContext("2d");
      const mid = c.width / 2;
      ctx.save();
      ctx.translate(mid, mid);
      ctx.shadowColor = `rgba(42, 22, 8, ${shadowAlpha})`;
      ctx.shadowBlur = 4.4;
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
      const r = 17.2;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.lineWidth = 2.45;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.stroke();
        ctx.lineWidth = 1.85;
        ctx.beginPath();
        ctx.moveTo(0, -r * 0.44);
        ctx.lineTo(-5.4, -r * 0.68);
        ctx.moveTo(0, -r * 0.44);
        ctx.lineTo(5.4, -r * 0.68);
        ctx.moveTo(0, -r * 0.72);
        ctx.lineTo(-3.9, -r * 0.92);
        ctx.moveTo(0, -r * 0.72);
        ctx.lineTo(3.9, -r * 0.92);
        ctx.stroke();
        ctx.restore();
      }
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(0, 0, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      crystals.push(c);
    }

    // 1: Lacy fern-branched snowflake
    {
      const c = makeCanvas(48);
      const ctx = prepCtx(c);
      const r = 17.5;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.lineWidth = 2.15;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -r);
        ctx.stroke();
        ctx.lineWidth = 1.65;
        [0.32, 0.56, 0.78].forEach((frac, k) => {
          const y = -r * frac;
          const len = 6.6 - k * 1.4;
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
      drawHex(7.8, 2.25);
      drawHex(13.2, 1.85);
      ctx.lineWidth = 2.05;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 - Math.PI / 6;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 17.5, Math.sin(a) * 17.5);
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
        ctx.lineWidth = i % 2 === 0 ? 2.35 : 1.8;
        const len = i % 2 === 0 ? 17 : 12.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -len);
        ctx.stroke();
        if (i % 2 === 0) {
          ctx.beginPath();
          ctx.moveTo(0, -len * 0.56);
          ctx.lineTo(-4.2, -len * 0.78);
          ctx.moveTo(0, -len * 0.56);
          ctx.lineTo(4.2, -len * 0.78);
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
      ctx.lineWidth = 2.15;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -14.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(0, -15.6, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      crystals.push(c);
    }

    // 6: Tiny diamond frost glint
    {
      const c = makeCanvas(32);
      const ctx = prepCtx(c, 0.58);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const rad = i % 2 === 0 ? 12.4 : 3.4;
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
      const ctx = prepCtx(c, 0.62);
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -11.4);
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
      const outer = ctx.createRadialGradient(0, 0, 1.0, 0, 0, 11.8);
      if (kind === 0) {
        outer.addColorStop(0, "rgba(255, 255, 255, 1)");
        outer.addColorStop(0.58, "rgba(250, 253, 255, 0.99)");
        outer.addColorStop(0.8, "rgba(110, 134, 158, 0.72)");
        outer.addColorStop(1, "rgba(72, 56, 42, 0)");
      } else {
        outer.addColorStop(0, "rgba(255, 255, 255, 1)");
        outer.addColorStop(0.54, "rgba(246, 250, 255, 0.98)");
        outer.addColorStop(0.8, "rgba(104, 90, 78, 0.56)");
        outer.addColorStop(1, "rgba(72, 56, 42, 0)");
      }
      ctx.fillStyle = outer;
      ctx.beginPath();
      ctx.arc(0, 0, 11.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return c;
    });

    // Pre-rendered warm cursor aura sprite (eliminates per-frame radial gradient allocation at 240 Hz)
    const auraR = Math.round(MELT_RADIUS * 0.9);
    const auraC = makeCanvas(auraR * 2);
    const actx = auraC.getContext("2d");
    const ag = actx.createRadialGradient(auraR, auraR, 4, auraR, auraR, auraR);
    ag.addColorStop(0, "rgba(255, 248, 224, 1)");
    ag.addColorStop(0.55, "rgba(232, 244, 255, 0.42)");
    ag.addColorStop(1, "rgba(255, 248, 224, 0)");
    actx.fillStyle = ag;
    actx.beginPath();
    actx.arc(auraR, auraR, auraR, 0, Math.PI * 2);
    actx.fill();
    warmAuraSprite = auraC;

    // Pre-rendered particle sprites so glints, brushed puffs, and melt droplets use pure drawImage (zero path tessellation)
    {
      const gc = makeCanvas(16);
      const gctx = gc.getContext("2d");
      gctx.fillStyle = "#cde8ff";
      gctx.beginPath();
      gctx.arc(8, 8, 6.5, 0, Math.PI * 2);
      gctx.fill();
      glintSprite = gc;
    }
    {
      const pc = makeCanvas(12);
      const pctx = pc.getContext("2d");
      pctx.fillStyle = "#ffffff";
      pctx.beginPath();
      pctx.arc(6, 6, 5, 0, Math.PI * 2);
      pctx.fill();
      puffSprite = pc;
    }
    {
      const dc = makeCanvas(16);
      const dctx = dc.getContext("2d");
      dctx.fillStyle = "#9ec8eb";
      dctx.beginPath();
      dctx.arc(8, 8, 6.5, 0, Math.PI * 2);
      dctx.fill();
      dctx.fillStyle = "#edf7ff";
      dctx.beginPath();
      dctx.arc(7.1, 7.1, 4.6, 0, Math.PI * 2);
      dctx.fill();
      dropletSprite = dc;
    }

    return { crystals, dots };
  }

  function createFlake(w, h, startAtTop = false) {
    const roll = Math.random();
    const x = Math.random() * w;
    const y = startAtTop ? -20 - Math.random() * 48 : Math.random() * h;

    // 35% micro-flakes & frost crystals (clearly visible winter cadence)
    if (roll < 0.35) {
      const tinyCrystal = Math.random() < 0.65;
      return {
        layer: 0,
        x,
        y,
        size: tinyCrystal ? 8.2 + Math.random() * 4.4 : 5.4 + Math.random() * 3.8,
        vy: 34 + Math.random() * 24,
        vx: -8 + Math.random() * 16,
        swayAmp: 0.42 + Math.random() * 0.52,
        swayFreq: 0.65 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: tinyCrystal ? (Math.random() - 0.5) * 1.25 : 0,
        alpha: 0.86 + Math.random() * 0.14,
        crystal: tinyCrystal,
        spriteIdx: tinyCrystal ? (Math.random() < 0.5 ? 6 : 7) : Math.floor(Math.random() * 2),
        melt: 0,
        dropletSpawned: false,
        canSettle: Math.random() < 0.78,
      };
    }

    // 37% crisp small ornate varied crystals
    if (roll < 0.72) {
      return {
        layer: 1,
        x,
        y,
        size: 12.5 + Math.random() * 5.8,
        vy: 48 + Math.random() * 26,
        vx: -11 + Math.random() * 22,
        swayAmp: 0.72 + Math.random() * 0.68,
        swayFreq: 0.76 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.15,
        alpha: 0.9 + Math.random() * 0.1,
        crystal: true,
        spriteIdx: Math.floor(Math.random() * 8),
        melt: 0,
        dropletSpawned: false,
        canSettle: Math.random() < 0.9,
      };
    }

    // 20% medium intricate snowflakes
    if (roll < 0.92) {
      return {
        layer: 2,
        x,
        y,
        size: 19 + Math.random() * 6.5,
        vy: 60 + Math.random() * 28,
        vx: -13 + Math.random() * 26,
        swayAmp: 0.92 + Math.random() * 0.72,
        swayFreq: 0.84 + Math.random() * 0.72,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.9,
        alpha: 0.94 + Math.random() * 0.06,
        crystal: true,
        spriteIdx: Math.floor(Math.random() * 6),
        melt: 0,
        dropletSpawned: false,
        canSettle: true,
      };
    }

    // 8% close-foreground hero snowflakes
    const isCrystal = Math.random() < 0.82;
    return {
      layer: 2,
      x,
      y,
      size: isCrystal ? 26 + Math.random() * 8.5 : 13 + Math.random() * 4.5,
      vy: 74 + Math.random() * 32,
      vx: -15 + Math.random() * 30,
      swayAmp: 1.08 + Math.random() * 0.75,
      swayFreq: 0.9 + Math.random() * 0.72,
      phase: Math.random() * Math.PI * 2,
      rot: Math.random() * Math.PI * 2,
      vrot: isCrystal ? (Math.random() - 0.5) * 0.72 : 0,
      alpha: 0.96 + Math.random() * 0.04,
      crystal: isCrystal,
      spriteIdx: isCrystal ? Math.floor(Math.random() * 5) : 0,
      melt: 0,
      dropletSpawned: false,
      canSettle: true,
    };
  }

  function resetFlake(f, w, h, startAtTop = true) {
    const roll = Math.random();
    f.x = Math.random() * w;
    f.y = startAtTop ? -20 - Math.random() * 48 : Math.random() * h;
    f.phase = Math.random() * Math.PI * 2;
    f.rot = Math.random() * Math.PI * 2;
    f.melt = 0;
    f.dropletSpawned = false;

    if (roll < 0.35) {
      const tinyCrystal = Math.random() < 0.65;
      f.layer = 0;
      f.size = tinyCrystal ? 8.2 + Math.random() * 4.4 : 5.4 + Math.random() * 3.8;
      f.vy = 34 + Math.random() * 24;
      f.vx = -8 + Math.random() * 16;
      f.swayAmp = 0.42 + Math.random() * 0.52;
      f.swayFreq = 0.65 + Math.random() * 0.9;
      f.vrot = tinyCrystal ? (Math.random() - 0.5) * 1.25 : 0;
      f.alpha = 0.86 + Math.random() * 0.14;
      f.crystal = tinyCrystal;
      f.spriteIdx = tinyCrystal ? (Math.random() < 0.5 ? 6 : 7) : Math.floor(Math.random() * 2);
      f.canSettle = Math.random() < 0.78;
    } else if (roll < 0.72) {
      f.layer = 1;
      f.size = 12.5 + Math.random() * 5.8;
      f.vy = 48 + Math.random() * 26;
      f.vx = -11 + Math.random() * 22;
      f.swayAmp = 0.72 + Math.random() * 0.68;
      f.swayFreq = 0.76 + Math.random() * 0.85;
      f.vrot = (Math.random() - 0.5) * 1.15;
      f.alpha = 0.9 + Math.random() * 0.1;
      f.crystal = true;
      f.spriteIdx = Math.floor(Math.random() * 8);
      f.canSettle = Math.random() < 0.9;
    } else if (roll < 0.92) {
      f.layer = 2;
      f.size = 19 + Math.random() * 6.5;
      f.vy = 60 + Math.random() * 28;
      f.vx = -13 + Math.random() * 26;
      f.swayAmp = 0.92 + Math.random() * 0.72;
      f.swayFreq = 0.84 + Math.random() * 0.72;
      f.vrot = (Math.random() - 0.5) * 0.9;
      f.alpha = 0.94 + Math.random() * 0.06;
      f.crystal = true;
      f.spriteIdx = Math.floor(Math.random() * 6);
      f.canSettle = true;
    } else {
      const isCrystal = Math.random() < 0.82;
      f.layer = 2;
      f.size = isCrystal ? 26 + Math.random() * 8.5 : 13 + Math.random() * 4.5;
      f.vy = 74 + Math.random() * 32;
      f.vx = -15 + Math.random() * 30;
      f.swayAmp = 1.08 + Math.random() * 0.75;
      f.swayFreq = 0.9 + Math.random() * 0.72;
      f.vrot = isCrystal ? (Math.random() - 0.5) * 0.72 : 0;
      f.alpha = 0.96 + Math.random() * 0.04;
      f.crystal = isCrystal;
      f.spriteIdx = isCrystal ? Math.floor(Math.random() * 5) : 0;
      f.canSettle = true;
    }
    return f;
  }

  function seedFlakes(w, h) {
    const isCompact = compactQuery.matches;
    const baseCount = Math.min(isCompact ? 115 : 220, Math.max(82, Math.round((w * h) / 5800)));
    const count = isLowPowerDevice ? Math.min(95, Math.round(baseCount * 0.72)) : baseCount;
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

  function hasCardSnow(rec, minPeak = 0.85) {
    if (!rec || !rec.el || rec.el.tagName === "FOOTER" || !rec.bank || !rec.bank.heights) return false;
    const arr = rec.bank.heights;
    for (let i = 0; i < arr.length; i++) {
      if (arr[i] >= minPeak) return true;
    }
    return false;
  }

  function shakeCardSnow(rec, originX) {
    if (!winterEnabled || !rec || !rec.el || !rec.bank || !hasCardSnow(rec, 0.35)) return false;
    const now = performance.now();
    const el = rec.el;
    const rect = el.getBoundingClientRect();

    // Physical tactile shudder on the card itself
    if (!reducedMotionQuery.matches) {
      if (rec._shakeTimer) clearTimeout(rec._shakeTimer);
      el.classList.remove("winter-card-shaking");
      void el.offsetWidth;
      el.classList.add("winter-card-shaking");
      rec._shakeTimer = window.setTimeout(() => {
        el.classList.remove("winter-card-shaking");
        rec._shakeTimer = 0;
      }, 320);
    }

    const arr = rec.bank.heights;
    const len = arr.length;
    const sx = (Math.max(40, rect.width - rec.edgeLeft - rec.edgeRight)) / (rec.bank.width || 1);
    const originRatio = Number.isFinite(originX) && rect.width > 0
      ? Math.max(0, Math.min(1, (originX - rect.left) / rect.width))
      : 0.5;
    const baseCenterX = rect.left + rect.width * originRatio;
    const stride = Math.max(1, Math.ceil(len / 32));
    const maxPuffs = isLowPowerDevice ? 95 : compactQuery.matches ? 140 : 250;

    if (!reducedMotionQuery.matches && rect.bottom >= 0 && rect.top <= viewH) {
      for (let i = 0; i < len; i += stride) {
        const amt = arr[i];
        if (amt <= 0.25) continue;
        const px = rect.left + rec.edgeLeft + i * rec.bank.step * sx;
        const py = rect.top - Math.min(54, amt * 0.85) - 2;
        const burst = Math.min(3, Math.max(1, Math.ceil(amt / 14)));
        for (let k = 0; k < burst && loosePuffs.length < maxPuffs; k++) {
          const pushDir = px >= baseCenterX ? 1 : -1;
          loosePuffs.push({
            x: px + (Math.random() - 0.5) * 14,
            y: py + (Math.random() - 0.5) * 8,
            vx: pushDir * (28 + Math.random() * 75) + (Math.random() - 0.5) * 44,
            vy: -24 - Math.random() * 68,
            r: 1.4 + Math.random() * 2.6,
            life: 1.55,
          });
        }
      }
    }

    for (let i = 0; i < len; i++) arr[i] = 0;
    rec.dirty = true;
    rec.forcePaint = true;
    rec.sweptAt = now + 2600;
    rec.shakenUntil = now + 2600;
    brushedCount += len;
    shakenCount += 1;

    const capDpr = Math.min(window.devicePixelRatio || 1, isLowPowerDevice ? 1 : 1.25);
    paintCapCanvas(rec, capDpr, now);
    return true;
  }

  function findSurfaceCapAt(x, y) {
    let bestRec = null;
    let bestArea = Infinity;
    for (let i = 0; i < activeSurfaces.length; i++) {
      const surf = activeSurfaces[i];
      if (!surf.rec || !hasCardSnow(surf.rec, 0.45)) continue;
      if (x < surf.x - 14 || x > surf.x + surf.width + 14) continue;
      const pileH = sampleBank(surf.bank, Math.max(0, Math.min(surf.bank.width, (x - surf.x) / surf.sx))) * surf.sy;
      if (y >= surf.y - Math.max(54, pileH) - 18 && y <= surf.y + 18) {
        const area = surf.width * (surf.height || 200);
        if (area < bestArea) {
          bestArea = area;
          bestRec = surf.rec;
        }
      }
    }
    return bestRec;
  }

  function trackCardShakeGesture(rec, x, now) {
    if (!rec || !hasCardSnow(rec, 0.45)) {
      shakeTrack.hostId = 0;
      shakeTrack.reversals = 0;
      shakeTrack.travel = 0;
      return;
    }
    if (now < shakeTrack.cooldownAt) return;
    if (shakeTrack.hostId !== rec.id || now - shakeTrack.t0 > 600) {
      shakeTrack.hostId = rec.id;
      shakeTrack.lastX = x;
      shakeTrack.dir = 0;
      shakeTrack.reversals = 0;
      shakeTrack.travel = 0;
      shakeTrack.t0 = now;
      return;
    }
    const dx = x - shakeTrack.lastX;
    shakeTrack.lastX = x;
    if (Math.abs(dx) < 2.5) return;
    shakeTrack.travel += Math.abs(dx);
    const dir = dx > 0 ? 1 : -1;
    if (shakeTrack.dir !== 0 && dir !== shakeTrack.dir) {
      shakeTrack.reversals += 1;
    }
    shakeTrack.dir = dir;
    if (shakeTrack.reversals >= 2 && shakeTrack.travel >= 44) {
      shakeTrack.cooldownAt = now + 220;
      shakeTrack.hostId = 0;
      shakeTrack.reversals = 0;
      shakeTrack.travel = 0;
      shakeCardSnow(rec, x);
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
    if (winterEnabled) {
      if (needsHostScan) scanSnowHosts();
      if (needsSurfaceUpdate && now - lastSurfaceUpdateAt >= 80) {
        updateSurfaces();
        lastSurfaceUpdateAt = now;
        scrollDirty = false;
      } else if (scrollDirty && activeSurfaces.length > 1) {
        const sy = window.scrollY || window.pageYOffset || 0;
        const dy = sy - lastMeasureScrollY;
        scrollDirty = false;
        if (dy !== 0) {
          for (let i = 0; i < activeSurfaces.length - 1; i++) {
            activeSurfaces[i].y = activeSurfaces[i].baseY - dy;
          }
        }
      }
    }
    if (winterEnabled && activeSurfaces.length) {
      const brushRadius = compactQuery.matches ? 38 : 54;
      const speedBoost = Math.min(54, Math.abs(dxStep) * 1.8);
      const maxPuffs = isLowPowerDevice ? 85 : compactQuery.matches ? 130 : 220;
      const segStartX = prevWarm ? prevWarm.x : x;
      const segStartY = prevWarm ? prevWarm.y : y;
      const segDist = prevWarm ? Math.hypot(x - segStartX, y - segStartY) : 0;
      const brushSteps = Math.max(1, Math.min(18, Math.ceil(segDist / 16)));

      for (let i = 0; i < activeSurfaces.length; i++) {
        const surf = activeSurfaces[i];
        let touched = false;
        for (let bs = 0; bs < brushSteps; bs++) {
          const t = brushSteps === 1 ? 1 : (bs + 1) / brushSteps;
          const bx = segStartX + (x - segStartX) * t;
          const by = segStartY + (y - segStartY) * t;
          if (bx < surf.x - 28 || bx > surf.x + surf.width + 28) continue;
          const pileH = sampleBank(surf.bank, Math.max(0, Math.min(surf.bank.width, (bx - surf.x) / surf.sx))) * surf.sy;
          if (by >= surf.y - Math.max(48, pileH) - 24 && by <= surf.y + 34) {
            const removed = sweepBank(surf.bank, (bx - surf.x) / surf.sx, brushRadius / surf.sx);
            if (removed.length) {
              touched = true;
              brushedCount += removed.length;
              if (!surf.rec) bottomBrushedCount += removed.length;
              if (!reducedMotionQuery.matches) {
                for (const puff of removed) {
                  const count = Math.min(6, Math.ceil(puff.amount * 0.45));
                  for (let k = 0; k < count && loosePuffs.length < maxPuffs; k++) {
                    const px = surf.x + puff.x * surf.sx;
                    const dir = px >= bx ? 1 : -1;
                    loosePuffs.push({
                      x: px + (Math.random() - 0.5) * 9,
                      y: surf.y - Math.min(54, puff.amount * surf.sy) - 2,
                      vx: dir * (30 + Math.random() * 74) + Math.max(-175, Math.min(175, dxStep * 4.4)),
                      vy: -32 - Math.random() * 70 - speedBoost,
                      r: 1.2 + Math.random() * 2.4,
                      life: 1.45,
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
            surf.rec.forcePaint = true;
            surf.rec.sweptAt = now;
          } else {
            bottomBankDirty = true;
            bottomSweptAt = now;
          }
        }
      }
    }
  }

  function trySettleOnCard(x, prevY, currY, amount, isLoose, nowMs = performance.now()) {
    const len = activeSurfaces.length;
    for (let i = 0; i < len; i++) {
      const surf = activeSurfaces[i];
      if (currY < surf.y - 68) break; // activeSurfaces is sorted by y ascending
      if (surf.rec && (surf.y < cachedHeaderBottom - 8 || (surf.rec.shakenUntil && nowMs < surf.rec.shakenUntil))) continue;
      if (prevY > surf.y + 3) continue;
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

  let lastBottomPaintAt = 0;

  function renderSnowFrame(ctx, w, h, dt, tSec, nowMs) {
    const frameT0 = performance.now();
    const dpr = currentDpr;
    const surfs = activeSurfaces;
    const surfLen = surfs.length;
    if (needsHostScan) scanSnowHosts();
    if (needsSurfaceUpdate && nowMs - lastSurfaceUpdateAt >= 120) {
      updateSurfaces();
      lastSurfaceUpdateAt = nowMs;
      scrollDirty = false;
    } else if (scrollDirty && surfLen > 1) {
      // Zero-reflow delta-scroll sync only when scroll event actually fired
      const sy = window.scrollY || window.pageYOffset || 0;
      const dy = sy - lastMeasureScrollY;
      scrollDirty = false;
      if (dy !== 0) {
        for (let i = 0; i < surfLen - 1; i++) {
          surfs[i].y = surfs[i].baseY - dy;
        }
      }
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Zero-shift warmthTrail compaction
    let wtLen = warmthTrail.length;
    if (wtLen) {
      let wtWrite = 0;
      for (let i = 0; i < wtLen; i++) {
        const pt = warmthTrail[i];
        if (nowMs - pt.t <= 540) {
          warmthTrail[wtWrite++] = pt;
        }
      }
      warmthTrail.length = wtWrite;
      wtLen = wtWrite;
    }

    let lastAlpha = -1;
    if (wtLen && warmAuraSprite) {
      const latest = warmthTrail[wtLen - 1];
      const age = nowMs - latest.t;
      if (age < 420) {
        const auraR = MELT_RADIUS * 0.9;
        const aa = (1 - age * INV_420) * 0.14;
        ctx.globalAlpha = aa;
        lastAlpha = aa;
        ctx.drawImage(warmAuraSprite, (latest.x - auraR) | 0, (latest.y - auraR) | 0, (auraR * 2) | 0, (auraR * 2) | 0);
      }
    }

    const breeze = sinFast(tSec * 0.26) * 17 + cosFast(tSec * 0.11) * 9;
    const hasWarmth = wtLen > 0;
    const dotSprites = sprites.dots;
    const crySprites = sprites.crystals;
    const fArr = flakes;
    const fLen = fArr.length;
    const dotB = dotBatch;
    const cryB = crystalBatch;
    const gliB = glintBatch;
    dotB.length = 0;
    cryB.length = 0;
    gliB.length = 0;

    // 1. Update physics for all flakes & split into batched draw queues (zero GC allocation!)
    for (let i = 0; i < fLen; i++) {
      const f = fArr[i];
      const depthScale = LAYER_DEPTH[f.layer];

      let heat = 0;
      let pushX = 0;
      let pushY = 0;
      if (hasWarmth) {
        const fx = f.x;
        const fy = f.y;
        for (let p = 0; p < wtLen; p++) {
          const wp = warmthTrail[p];
          const dx = fx - wp.x;
          if (dx > MELT_RADIUS || dx < -MELT_RADIUS) continue;
          const dy = fy - wp.y;
          if (dy > MELT_RADIUS || dy < -MELT_RADIUS) continue;
          const ageFade = 1 - (nowMs - wp.t) * INV_560;
          if (ageFade <= 0) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 < MELT_R2) {
            const dist = Math.sqrt(d2) || 1;
            const localHeat = (1 - dist * INV_MELT_R) * ageFade;
            if (localHeat > heat) {
              const invDist = localHeat / dist;
              heat = localHeat;
              pushX = dx * invDist;
              pushY = dy * invDist;
            }
          }
        }
      }

      let melt = f.melt;
      if (heat > 0.025) {
        melt += (2.4 + heat * 4.8) * dt;
        f.x += pushX * 56 * dt;
        f.y += pushY * 22 * dt;
        if (melt > 0.16 && !f.dropletSpawned) {
          f.dropletSpawned = true;
          spawnMeltDroplets(f.x, f.y, f.size);
        }
      } else if (melt > 0) {
        melt += 1.75 * dt;
      }

      if (melt >= 1) {
        meltedCount += 1;
        resetFlake(f, w, h, true);
        continue;
      }
      f.melt = melt;

      const prevY = f.y;
      const slowFactor = melt > 0 ? 1 - melt * 0.55 : 1;
      const nextY = prevY + f.vy * slowFactor * dt;
      let nextX = f.x + (f.vx + breeze * depthScale + sinFast(tSec * f.swayFreq + f.phase) * 18 * f.swayAmp) * dt;
      f.y = nextY;
      if (f.crystal) f.rot += f.vrot * (melt > 0 ? 1 + melt * 1.4 : 1) * dt;

      if (f.canSettle && melt < 0.15 && dt > 0) {
        if (trySettleOnCard(nextX, prevY, nextY, 0.65 + (f.layer + 1) * 0.34, false, nowMs)) {
          resetFlake(f, w, h, true);
          continue;
        }
      }

      if (nextY > h + 28) {
        f.y = -22;
        f.x = Math.random() * w;
        f.melt = 0;
        f.dropletSpawned = false;
        continue;
      }
      if (nextX > w + 28) nextX = -22;
      else if (nextX < -28) nextX = w + 22;
      f.x = nextX;

      if (nextX < -30 || nextX > w + 30 || nextY < -30 || nextY > h + 30) continue;

      if (melt > 0) {
        if (f.alpha * (1 - melt * 0.92) * 0.98 <= 0.01) continue;
        if (melt > 0.18 && melt < 0.92) gliB.push(f);
      } else if (f.alpha * 0.98 <= 0.01) {
        continue;
      }

      if (f.crystal) cryB.push(f);
      else dotB.push(f);
    }

    // 1a. Dot pass — single identity transform for ALL soft dot flakes + alpha dedupe
    const dotLen = dotB.length;
    for (let i = 0; i < dotLen; i++) {
      const f = dotB[i];
      const melt = f.melt;
      const drawSize = melt > 0 ? f.size * (1 - melt * 0.68) : f.size;
      const half = drawSize * 0.5;
      const a = melt > 0 ? f.alpha * (1 - melt * 0.92) * 0.98 : f.alpha * 0.98;
      if (a - lastAlpha >= 0.025 || lastAlpha - a >= 0.025) {
        ctx.globalAlpha = a;
        lastAlpha = a;
      }
      ctx.drawImage(dotSprites[f.spriteIdx], f.x - half, f.y - half, drawSize, drawSize);
    }

    // 1b. Melt glint pass — sprite-based (zero path tessellation)
    const gliLen = gliB.length;
    if (gliLen && glintSprite) {
      for (let i = 0; i < gliLen; i++) {
        const f = gliB[i];
        const drawSize = f.size * (1 - f.melt * 0.68);
        const r = drawSize * 0.24;
        const rad = r > 1.5 ? r : 1.5;
        const a = sinFast((f.melt - 0.18) * INV_074_PI) * 0.78;
        if (a - lastAlpha >= 0.025 || lastAlpha - a >= 0.025) {
          ctx.globalAlpha = a;
          lastAlpha = a;
        }
        ctx.drawImage(glintSprite, f.x - rad, f.y - rad, rad * 2, rad * 2);
      }
    }

    // 1c. Crystal pass — direct 2x2 matrix transform with fast trig LUT & alpha dedupe
    const cryLen = cryB.length;
    for (let i = 0; i < cryLen; i++) {
      const f = cryB[i];
      const melt = f.melt;
      const drawSize = melt > 0 ? f.size * (1 - melt * 0.68) : f.size;
      const half = drawSize * 0.5;
      const cos = cosFast(f.rot) * dpr;
      const sin = sinFast(f.rot) * dpr;
      const a = melt > 0 ? f.alpha * (1 - melt * 0.92) * 0.98 : f.alpha * 0.98;
      if (a - lastAlpha >= 0.025 || lastAlpha - a >= 0.025) {
        ctx.globalAlpha = a;
        lastAlpha = a;
      }
      ctx.setTransform(cos, sin, -sin, cos, f.x * dpr, f.y * dpr);
      ctx.drawImage(crySprites[f.spriteIdx], -half, -half, drawSize, drawSize);
    }

    if (cryLen) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    // 2. Loose powdery snow puffs kicked up when brushing card snow caps (sprite drawImage)
    const puffLen = loosePuffs.length;
    if (puffLen && puffSprite) {
      let writeIdx = 0;
      const drag = Math.exp(-0.7 * dt);
      for (let i = 0; i < puffLen; i++) {
        const p = loosePuffs[i];
        const prevY = p.y;
        p.vy += 175 * dt;
        p.vx *= drag;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0 || p.y > h + 16 || trySettleOnCard(p.x, prevY, p.y, 0.28, true, nowMs)) {
          continue;
        }
        const a = p.life >= 0.7 ? 1 : p.life * INV_07;
        if (a - lastAlpha >= 0.025 || lastAlpha - a >= 0.025) {
          ctx.globalAlpha = a;
          lastAlpha = a;
        }
        const r = p.r;
        ctx.drawImage(puffSprite, p.x - r, p.y - r, r * 2, r * 2);
        loosePuffs[writeIdx++] = p;
      }
      loosePuffs.length = writeIdx;
    }

    // 3. Evaporating melt droplets (single cached sprite, zero-splice compaction)
    const dropLen = droplets.length;
    if (dropLen && dropletSprite) {
      let dWrite = 0;
      for (let i = 0; i < dropLen; i++) {
        const d = droplets[i];
        d.life += dt;
        if (d.life >= d.maxLife) continue;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        const p = d.life / d.maxLife;
        const r = d.r * (1 - p * 0.5);
        const rad = r > 0.7 ? r + 0.5 : 1.2;
        const a = (1 - p) * 0.78;
        if (a - lastAlpha >= 0.025 || lastAlpha - a >= 0.025) {
          ctx.globalAlpha = a;
          lastAlpha = a;
        }
        ctx.drawImage(dropletSprite, d.x - rad, d.y - rad, rad * 2, rad * 2);
        droplets[dWrite++] = d;
      }
      droplets.length = dWrite;
    }

    if (lastAlpha !== 1) ctx.globalAlpha = 1;

    // 4. Adaptive high-Hz budgeted regrow & repaint (regrow throttled to ~55ms batch so idle frames stay <0.2ms!)
    const capDpr = dpr > 1.25 ? 1.25 : dpr;
    const doRegrow = nowMs - lastRegrowAt >= 55 || dt === 0;
    const regrowDt = doRegrow ? (lastRegrowAt ? Math.min(0.25, (nowMs - lastRegrowAt) * 0.001) : dt) : 0;
    if (doRegrow) lastRegrowAt = nowMs;

    const passiveLimit = dt > 0 && dt < 0.009 ? 1 : 2;
    const passiveInterval = dt > 0 && dt < 0.009 ? 55 : 85;
    let passivePaints = 0;
    for (let i = 0; i < surfLen; i++) {
      const rec = surfs[i].rec;
      if (!rec) continue;
      if (doRegrow && nowMs - rec.sweptAt > 2200 && regrowBank(rec.bank, regrowDt, 4.2)) {
        rec.dirty = true;
      }
      if (!rec.dirty) continue;
      if (rec.forcePaint) {
        paintCapCanvas(rec, capDpr, nowMs);
      } else if (passivePaints < passiveLimit && nowMs - (rec.lastPaintAt || 0) >= passiveInterval) {
        paintCapCanvas(rec, capDpr, nowMs);
        passivePaints++;
      }
    }

    if (doRegrow && nowMs - bottomSweptAt > 3600 && regrowBank(bottomBank, regrowDt, 1.25)) {
      bottomBankDirty = true;
    }

    const bottomBand = Math.max(20, Math.ceil(bottomBank.maximum) + 4);
    const bottomCanvasH = bottomBand + 5;
    if (!bottomCanvas) {
      bottomCanvas = document.createElement("canvas");
      bottomCtx = bottomCanvas.getContext("2d");
    }
    if (bottomBankDirty && (nowMs - lastBottomPaintAt >= 75 || dt === 0 || nowMs - bottomSweptAt < 180)) {
      const bw = Math.round(w * capDpr);
      const bh = Math.round(bottomCanvasH * capDpr);
      if (bottomCanvas.width !== bw) bottomCanvas.width = bw;
      if (bottomCanvas.height !== bh) bottomCanvas.height = bh;
      if (bottomCtx) {
        bottomCtx.setTransform(capDpr, 0, 0, capDpr, 0, 0);
        bottomCtx.clearRect(0, 0, w, bottomCanvasH);
        drawBank(bottomCtx, bottomBank, 0, bottomBand);
      }
      bottomBankDirty = false;
      lastBottomPaintAt = nowMs;
    }
    if (bottomCanvas.width > 0 && bottomCanvas.height > 0) {
      ctx.globalAlpha = 0.42;
      ctx.drawImage(bottomCanvas, 0, Math.round(h - bottomBand), w, bottomCanvasH);
      ctx.globalAlpha = 1;
    }

    lastFrameMs = performance.now() - frameT0;
    frameSamples += 1;
    avgFrameMs = frameSamples <= 5 ? lastFrameMs : avgFrameMs * 0.92 + lastFrameMs * 0.08;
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
      const dprCap = isLowPowerDevice ? 1 : isCompact ? 1.25 : 1.5;
      const prevW = viewW;
      viewW = Math.max(1, window.innerWidth);
      viewH = Math.max(1, window.innerHeight);
      currentDpr = Math.min(window.devicePixelRatio || 1, dprCap);
      snowCanvas.width = Math.round(viewW * currentDpr);
      snowCanvas.height = Math.round(viewH * currentDpr);
      ctx = snowCanvas.getContext("2d");
      if (ctx) ctx.setTransform(currentDpr, 0, 0, currentDpr, 0, 0);

      const bottomMax = isCompact ? 5 : 8;
      if (prevW > 1) {
        bottomBank = resizeBank(bottomBank, viewW, bottomMax);
      } else {
        bottomBank = createSnowBank(viewW, bottomMax, 4);
        for (let i = 0; i < bottomBank.heights.length; i++) {
          bottomBank.heights[i] = Math.min(
            bottomBank.ceiling[i],
            2.6 + Math.sin(i * 0.17) * 1.1 + Math.sin(i * 0.7) * 0.5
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
        scrollDirty = true;
        needsSurfaceUpdate = true;
      },
      { capture: true, passive: true }
    );

    if ("MutationObserver" in window) {
      let moTimer = 0;
      const ignoreRe = /winter-decor|winter-card-trim|winter-snow-cap|leaflet-container/;
      const nodeTouchesHost = (node) => {
        if (!(node instanceof Element)) return false;
        if (ignoreRe.test(node.className || "")) return false;
        if (node.matches?.(HOST_SELECTOR)) return true;
        return Boolean(node.querySelector?.(HOST_SELECTOR));
      };
      const bodyMo = new MutationObserver((mutations) => {
        let relevant = false;
        for (let i = 0; i < mutations.length; i++) {
          const m = mutations[i];
          const t = m.target;
          if (!(t instanceof Element) || ignoreRe.test(t.className || "")) continue;
          if (t.closest?.(".winter-decor, .winter-card-trim, .leaflet-container, model-viewer, #atlas-footer-social-note")) continue;
          if (m.type === "attributes") {
            if (
              m.attributeName === "hidden" &&
              (t.matches?.(".tc-tool-sheet, .tc-tool-pane") || Boolean(t.querySelector?.(HOST_SELECTOR)) || t.matches?.(HOST_SELECTOR))
            ) {
              relevant = true;
              break;
            }
            continue;
          }
          const added = m.addedNodes;
          for (let j = 0; j < added.length; j++) {
            if (nodeTouchesHost(added[j])) { relevant = true; break; }
          }
          if (relevant) break;
          const removed = m.removedNodes;
          for (let j = 0; j < removed.length; j++) {
            if (nodeTouchesHost(removed[j])) { relevant = true; break; }
          }
          if (relevant) break;
        }
        if (!relevant || moTimer) return;
        moTimer = window.setTimeout(() => {
          moTimer = 0;
          scheduleSnowHostScan();
          if (needsHostScan) scanSnowHosts();
        }, 25);
      });
      bodyMo.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden"],
      });
    }

    document.addEventListener("load", () => {
      needsSurfaceUpdate = true;
    }, true);

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        needsSurfaceUpdate = true;
      });
    }

    const resolveInteractiveCard = (target, x, y) => {
      if (target instanceof Element) {
        const directEl = target.closest(".winter-snow-host");
        if (directEl) {
          const rec = hostMap.get(directEl);
          if (rec && hasCardSnow(rec, 0.45)) return rec;
        }
      }
      return findSurfaceCapAt(x, y);
    };

    const onPointerInput = (x, y, target, breakChain = false) => {
      if (!winterEnabled || reducedMotionQuery.matches) return;
      recordPointerWarmth(x, y, breakChain);

      if (needsHostScan || (target instanceof Element && target.closest?.(".tc-tool-pane:not([hidden])") && !target.closest?.(".winter-snow-host"))) {
        scanSnowHosts();
      }
      const cardRec = resolveInteractiveCard(target, x, y);
      if (cardRec) {
        trackCardShakeGesture(cardRec, x, performance.now());
      }
    };

    if ("PointerEvent" in window) {
      window.addEventListener(
        "pointermove",
        (e) => onPointerInput(e.clientX, e.clientY, e.target, false),
        { passive: true }
      );
      window.addEventListener(
        "pointerdown",
        (e) => onPointerInput(e.clientX, e.clientY, e.target, true),
        { passive: true }
      );
    } else {
      window.addEventListener("mousemove", (e) => onPointerInput(e.clientX, e.clientY, e.target, false), { passive: true });
    }
    window.addEventListener("touchstart", (e) => {
      if (!e.touches) return;
      for (let i = 0; i < e.touches.length; i++) {
        onPointerInput(e.touches[i].clientX, e.touches[i].clientY, e.target, true);
      }
    }, { passive: true });
    window.addEventListener("touchmove", (e) => {
      if (!e.touches) return;
      for (let i = 0; i < e.touches.length; i++) {
        onPointerInput(e.touches[i].clientX, e.touches[i].clientY, e.target, false);
      }
    }, { passive: true });
    window.addEventListener("touchend", () => { lastWarmPoint = null; }, { passive: true });
    window.addEventListener("pointerleave", () => {
      lastWarmPoint = null;
    }, { passive: true });

    // Direct tap/click on any card's top snow mound shakes snow off cleanly without blocking buttons/links
    document.addEventListener(
      "click",
      (e) => {
        if (!winterEnabled || !(e.target instanceof Element)) return;

        if (e.target.closest(".tc-tool-tab, .tc-tool-close, .filter, .favorite-filter, .guide-toggle, .tc-mobile-menu-link, [data-tc-open], .footer-sheet-btn, a[href='#quest']")) {
          window.setTimeout(() => {
            scanSnowHosts();
            updateSurfaces();
          }, 25);
          window.setTimeout(() => {
            scanSnowHosts();
            updateSurfaces();
          }, 160);
        }

        const x = e.clientX;
        const y = e.clientY;
        if (!Number.isFinite(x) || !Number.isFinite(y) || (x === 0 && y === 0)) return;
        const interactiveChild = e.target.closest("button, input, select, textarea, label, [role='button'], a:not(.feature)");
        if (interactiveChild) return;

        const capRec = resolveInteractiveCard(e.target, x, y);
        if (!capRec || !hasCardSnow(capRec, 0.45)) return;
        const rect = capRec.el.getBoundingClientRect();
        const maxTopHit = capRec.el.tagName === "A" ? rect.top + 6 : rect.top + 12;
        if (y >= rect.top - 58 && y <= maxTopHit && x >= rect.left - 8 && x <= rect.right + 8) {
          if (capRec.el.tagName === "A") {
            e.preventDefault();
            e.stopPropagation();
          }
          shakeCardSnow(capRec, x);
        }
      },
      true
    );

    let lastTs = performance.now();
    let pausedForTest = false;
    const tick = (now) => {
      snowRaf = 0;
      if (!winterEnabled || reducedMotionQuery.matches || document.hidden || pausedForTest) return;
      const dt = Math.min(0.05, Math.max(0.0005, (now - lastTs) / 1000));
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
      rescan: () => {
        scanSnowHosts();
        updateSurfaces();
        return hostList.length;
      },
      shakeCard: (target) => {
        if (needsHostScan) scanSnowHosts();
        let rec = null;
        if (typeof target === "number") {
          rec = hostList[target] || null;
        } else if (typeof target === "string") {
          const el = document.querySelector(target);
          rec = el ? hostMap.get(el) || null : null;
        } else if (target instanceof Element) {
          rec = hostMap.get(target) || null;
        }
        const ok = rec ? shakeCardSnow(rec) : false;
        const now = performance.now();
        if (ctx && winterEnabled) renderSnowFrame(ctx, viewW, viewH, 0.04, now / 1000, now);
        return ok;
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
        let snowyCardCount = 0;
        for (const h of cardHosts) {
          const arr = h.bank.heights;
          let cardPeak = 0;
          for (let i = 0; i < arr.length; i++) {
            sumH += arr[i];
            if (arr[i] > maxH) maxH = arr[i];
            if (arr[i] > cardPeak) cardPeak = arr[i];
          }
          if (cardPeak >= 0.85) snowyCardCount += 1;
          lenH += arr.length;
        }
        return {
          enabled: winterEnabled,
          flakeCount: flakes.length,
          crystalCount: flakes.filter((f) => f.crystal).length,
          smallFlakeCount: flakes.filter((f) => f.size <= 11).length,
          variantCount: sprites ? sprites.crystals.length + sprites.dots.length : 0,
          hostCount: hostList.length,
          snowyCardCount,
          activeSurfaceCount: activeSurfaces.length,
          garlandCount: hostList.filter((h) => !!h.trim).length,
          giftCount: hostList.filter((h) => !!h.gifts).length,
          meltedCount,
          settledCount,
          cardSettledCount,
          brushedCount,
          shakenCount,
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
          lastFrameMs: Number(lastFrameMs.toFixed(3)),
          avgFrameMs: Number(avgFrameMs.toFixed(3)),
          estMaxFps: Math.min(20000, Math.round(1000 / Math.max(0.05, avgFrameMs))),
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
