(() => {
  "use strict";

  const reducedMotionQuery = window.matchMedia
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : { matches: false };
  const finePointerQuery = window.matchMedia
    ? window.matchMedia("(hover: hover) and (pointer: fine)")
    : { matches: false };
  const isLowPowerDevice = (() => {
    try {
      const cores = Number(navigator.hardwareConcurrency || 0);
      const mem = Number(navigator.deviceMemory || 0);
      return (cores > 0 && cores <= 4) || (mem > 0 && mem <= 4);
    } catch {
      return false;
    }
  })();

  let lenisInstance = null;
  let progressBarEl = null;

  function isInsideInteractiveOverlay(node) {
    let el = node;
    while (el && el !== document.body && el !== document.documentElement) {
      if (
        el.classList?.contains("leaflet-container") ||
        el.id === "belarus-map" ||
        el.classList?.contains("guide-panel") ||
        el.classList?.contains("ais-export-drawer") ||
        el.classList?.contains("thaleora-drawer") ||
        el.classList?.contains("tc-tool-sheet") ||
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
  }

  // 1. Museum-editorial reading progress hairline along top edge of viewport
  function initScrollProgressBar() {
    if (document.querySelector(".mc-scroll-progress")) return;
    const track = document.createElement("div");
    track.className = "mc-scroll-progress";
    track.setAttribute("aria-hidden", "true");
    const fill = document.createElement("i");
    track.appendChild(fill);
    document.body.appendChild(track);
    progressBarEl = fill;

    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const ratio = Math.min(1, Math.max(0, window.scrollY / max));
      fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    update();
  }

  // 2. Living Belarus contour SVG draw + gentle pin pulse rings (Anime.js with pure SVG fallback)
  function initHeroContourAnimation() {
    const mapSvg = document.querySelector(".hero .map svg");
    if (!mapSvg) return;

    // Add delicate hover pulse ring to each pin (pure SVG, zero DOM noise)
    mapSvg.querySelectorAll(".pin").forEach((pin) => {
      if (pin.querySelector(".pin-pulse-ring")) return;
      const dot = pin.querySelector("circle");
      if (!dot) return;
      const cx = dot.getAttribute("cx");
      const cy = dot.getAttribute("cy");
      const r = dot.getAttribute("r") || "6";
      const ring = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      ring.setAttribute("class", "pin-pulse-ring");
      ring.setAttribute("cx", cx);
      ring.setAttribute("cy", cy);
      ring.setAttribute("r", r);
      pin.insertBefore(ring, dot);
    });

    if (reducedMotionQuery.matches) return;

    const contourPaths = [...mapSvg.querySelectorAll("path.country")];
    const linePaths = [...mapSvg.querySelectorAll("path.river, path.route")];
    const pins = [...mapSvg.querySelectorAll(".pin")];

    if (window.anime && typeof window.anime.animate === "function") {
      // Anime.js v4 API
      try {
        contourPaths.forEach((p) => {
          const len = p.getTotalLength ? p.getTotalLength() : 0;
          if (!len) return;
          p.style.strokeDasharray = `${len}`;
          p.style.strokeDashoffset = `${len}`;
          window.anime.animate(p, {
            strokeDashoffset: [len, 0],
            duration: 1550,
            ease: "inOutCubic",
            onComplete: () => {
              p.style.strokeDasharray = "";
              p.style.strokeDashoffset = "";
            },
          });
        });
        if (pins.length) {
          window.anime.animate(pins, {
            opacity: [0, 1],
            scale: [0.55, 1],
            delay: window.anime.stagger(55, { start: 320 }),
            duration: 560,
            ease: "outBack(1.4)",
          });
        }
        return;
      } catch {
        // fall through to v3 or native fallback
      }
    }

    if (typeof window.anime === "function") {
      // Anime.js v3 API
      try {
        contourPaths.forEach((p) => {
          if (!p.getTotalLength) return;
          const len = p.getTotalLength();
          p.style.strokeDasharray = `${len}`;
          p.style.strokeDashoffset = `${len}`;
          window.anime({
            targets: p,
            strokeDashoffset: [len, 0],
            duration: 1500,
            easing: "easeInOutCubic",
            complete: () => {
              p.style.strokeDasharray = "";
              p.style.strokeDashoffset = "";
            },
          });
        });
        if (linePaths.length) {
          window.anime({
            targets: linePaths,
            opacity: [0.15, 1],
            duration: 1100,
            delay: 420,
            easing: "easeOutQuad",
          });
        }
        if (pins.length) {
          window.anime({
            targets: pins,
            opacity: [0, 1],
            scale: [0.6, 1],
            delay: window.anime.stagger(52, { start: 340 }),
            duration: 520,
            easing: "easeOutBack",
          });
        }
      } catch {
        pins.forEach((el) => { el.style.opacity = ""; });
      }
    }
  }

  // 3. Lenis inertial smooth scrolling synced with GSAP ScrollTrigger
  function initLenisSmoothScroll() {
    if (reducedMotionQuery.matches || !finePointerQuery.matches) return;
    if (typeof window.Lenis !== "function") return;
    try {
      const lenis = new window.Lenis({
        duration: 1.08,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 0.94,
        prevent: (node) => isInsideInteractiveOverlay(node),
      });
      lenisInstance = lenis;
      window.__lenis = lenis;
      window.__lenisActive = true;

      if (window.gsap && window.ScrollTrigger) {
        lenis.on("scroll", window.ScrollTrigger.update);
        window.gsap.ticker.add((time) => {
          lenis.raf(time * 1000);
        });
        window.gsap.ticker.lagSmoothing(0);
      } else {
        const raf = (time) => {
          lenis.raf(time);
          requestAnimationFrame(raf);
        };
        requestAnimationFrame(raf);
      }

      // Sync top reading bar smoothly with Lenis scroll value
      lenis.on("scroll", ({ progress }) => {
        if (progressBarEl && Number.isFinite(progress)) {
          progressBarEl.style.transform = `scaleX(${Math.min(1, Math.max(0, progress)).toFixed(4)})`;
        }
      });

      // Intercept internal anchor links for silky Lenis navigation
      document.addEventListener("click", (e) => {
        const link = e.target.closest?.('a[href^="#"]');
        if (!link) return;
        const hash = link.getAttribute("href");
        if (!hash || hash === "#" || hash.length < 2) return;
        const target = document.getElementById(hash.slice(1));
        if (!target) return;
        e.preventDefault();
        lenis.scrollTo(target, { offset: -78, duration: 1.05 });
        if (history.replaceState) history.replaceState(null, "", hash);
      });
    } catch {
      window.__lenisActive = false;
    }
  }

  // 4. GSAP + ScrollTrigger editorial motion (depth parallax, crisp heading cadence, no AI-slop bounce)
  function initGsapEditorialMotion() {
    if (reducedMotionQuery.matches) return;
    if (!window.gsap) return;
    const gsap = window.gsap;
    const hasST = Boolean(window.ScrollTrigger);
    if (hasST) {
      try {
        gsap.registerPlugin(window.ScrollTrigger);
      } catch {}
    }

    // Subtle crisp hero micro-lift at full instant visibility (zero fade-in delay)
    const heroItems = document.querySelectorAll(
      ".hero .eyebrow, .hero h1, .hero .lead, .hero .actions, .hero .note"
    );
    if (heroItems.length) {
      gsap.from(heroItems, {
        y: 10,
        duration: 0.5,
        stagger: 0.04,
        ease: "power3.out",
        clearProps: "transform",
      });
    }

    if (!hasST || isLowPowerDevice) return;
    window.__gsapParallaxActive = true;

    // Gentle scroll parallax between hero editorial column & Belarus map card
    const heroSection = document.querySelector(".hero");
    const heroCopy = document.querySelector(".hero .hero-copy");
    const heroMap = document.querySelector(".hero .belarus-map-card, .hero .map");
    if (heroSection && heroCopy && heroMap) {
      gsap.to(heroCopy, {
        y: 26,
        ease: "none",
        scrollTrigger: {
          trigger: heroSection,
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });
      gsap.to(heroMap, {
        y: -22,
        ease: "none",
        scrollTrigger: {
          trigger: heroSection,
          start: "top top",
          end: "bottom top",
          scrub: 0.6,
        },
      });
    }

    // Editorial subtle lift on Grand Tour dark banner when scrolling into view
    const banner = document.querySelector(".route-featured-banner");
    if (banner) {
      gsap.fromTo(
        banner,
        { y: 18 },
        {
          y: 0,
          duration: 0.85,
          ease: "power3.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: banner,
            start: "top 90%",
            once: true,
          },
        }
      );
    }

    // Instant-readability cadence on section headings (never hides content behind opacity: 0)
    document.querySelectorAll(".sectionhead").forEach((head) => {
      gsap.from(head, {
        y: 8,
        duration: 0.48,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: head,
          start: "top 96%",
          once: true,
        },
      });
    });

    // Subtle lift on the dark editorial footer while keeping full contrast immediately
    const footer = document.querySelector("footer");
    if (footer) {
      gsap.from(footer, {
        y: 10,
        duration: 0.52,
        ease: "power2.out",
        clearProps: "transform",
        scrollTrigger: {
          trigger: footer,
          start: "top 98%",
          once: true,
        },
      });
    }
  }

  // 5. Tactile warm-paper specular highlight tracking pointer on cards (desktop fine pointer)
  function initWarmCardSheen() {
    if (!finePointerQuery.matches || isLowPowerDevice || reducedMotionQuery.matches) return;
    let activeCard = null;
    let pendingEvent = null;
    let rafId = 0;

    const flush = () => {
      rafId = 0;
      if (!activeCard || !pendingEvent) return;
      const rect = activeCard.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = ((pendingEvent.clientX - rect.left) / rect.width) * 100;
      const y = ((pendingEvent.clientY - rect.top) / rect.height) * 100;
      activeCard.style.setProperty("--mx", `${x.toFixed(1)}%`);
      activeCard.style.setProperty("--my", `${y.toFixed(1)}%`);
    };

    document.addEventListener(
      "pointermove",
      (e) => {
        const card = e.target?.closest?.(".places .place, .feature");
        if (!card) {
          activeCard = null;
          return;
        }
        activeCard = card;
        pendingEvent = e;
        if (!rafId) rafId = requestAnimationFrame(flush);
      },
      { passive: true }
    );
  }

  // 6. Pause/resume Lenis cleanly when modal dialogs or side drawer open
  function watchOverlaysForScrollLock() {
    if (!window.MutationObserver) return;
    const sync = () => {
      if (!lenisInstance) return;
      const openOverlay = document.querySelector(
        '.thaleora-drawer.is-open, .tc-tool-sheet:not([hidden]), .place-details-modal:not([hidden]), .visit-modal:not([hidden])'
      );
      if (openOverlay) lenisInstance.stop();
      else lenisInstance.start();
    };
    const obs = new MutationObserver(sync);
    obs.observe(document.body, {
      attributes: true,
      subtree: true,
      attributeFilter: ["hidden", "class"],
    });
    window.addEventListener("belarus:drawer-toggle", sync);
  }

  // 7. Gentle numeric tween helper for collection/route progress counters
  function initCounterPolish() {
    if (reducedMotionQuery.matches) return;
    const counter = document.querySelector(".collection .progress strong");
    if (!counter || !window.MutationObserver) return;
    let lastVal = null;
    const parseLead = (text) => {
      const m = String(text || "").match(/^(\d+)/);
      return m ? Number(m[1]) : null;
    };
    lastVal = parseLead(counter.textContent);
    const obs = new MutationObserver(() => {
      const raw = counter.textContent || "";
      const m = raw.match(/^(\d+)(.*)$/);
      if (!m) return;
      const nextVal = Number(m[1]);
      const suffix = m[2];
      if (!Number.isFinite(nextVal) || lastVal === null || nextVal === lastVal) {
        lastVal = nextVal;
        return;
      }
      const from = lastVal;
      lastVal = nextVal;
      obs.disconnect();
      const t0 = performance.now();
      const dur = 480;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        const cur = Math.round(from + (nextVal - from) * eased);
        counter.textContent = `${cur}${suffix}`;
        if (p < 1) requestAnimationFrame(tick);
        else obs.observe(counter, { childList: true, characterData: true, subtree: true });
      };
      requestAnimationFrame(tick);
    });
    obs.observe(counter, { childList: true, characterData: true, subtree: true });
  }

  // 8. Apple-grade tactile press feedback (instant depress on pointerdown, minimum 75ms hold for quick taps)
  function initAppleButtonPress() {
    if (reducedMotionQuery.matches) return;
    const PRESS_SELECTOR = [
      ".btn",
      ".copy",
      ".filter",
      ".favorite-filter",
      ".place-details",
      ".place-postcard",
      ".discover",
      ".place-favorite",
      ".route-mode-btn",
      ".start-route",
      ".route-nearest-btn",
      ".tc-route-share-btn",
      ".tc-install-btn",
      ".map-provider-btn",
      ".tc-tool-tab",
      ".winter-toggle-btn",
      ".stop-preset-btn",
      ".route-more-link",
      ".companion-select",
      ".option",
      ".visit-modal-action",
      ".visit-modal-close",
      ".map-popup-action",
      ".guide-toggle",
      ".guide-collapse",
      ".guide-listen",
      ".tc-back-top",
      ".tc-tool-close",
      ".tc-mobile-menu-btn",
      ".ais-export-tab",
      ".lang-chip-btn",
      ".lang-more-btn",
    ].join(",");

    const pressTimers = new WeakMap();
    const pressedAt = new WeakMap();
    let activeBtn = null;

    const release = (btn) => {
      if (!btn) return;
      const elapsed = performance.now() - (pressedAt.get(btn) || 0);
      const wait = Math.max(0, 72 - elapsed);
      const prev = pressTimers.get(btn);
      if (prev) clearTimeout(prev);
      if (wait === 0) {
        btn.classList.remove("is-pressed");
      } else {
        pressTimers.set(
          btn,
          window.setTimeout(() => {
            btn.classList.remove("is-pressed");
            pressTimers.delete(btn);
          }, wait)
        );
      }
      if (activeBtn === btn) activeBtn = null;
    };

    document.addEventListener(
      "pointerdown",
      (e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        const btn = e.target?.closest?.(PRESS_SELECTOR);
        if (!btn || btn.disabled || btn.getAttribute("aria-disabled") === "true") return;
        const prev = pressTimers.get(btn);
        if (prev) {
          clearTimeout(prev);
          pressTimers.delete(btn);
        }
        if (activeBtn && activeBtn !== btn) release(activeBtn);
        activeBtn = btn;
        pressedAt.set(btn, performance.now());
        btn.classList.add("is-pressed");
      },
      { passive: true, capture: true }
    );

    const releaseActive = () => {
      if (activeBtn) release(activeBtn);
    };
    window.addEventListener("pointerup", releaseActive, { passive: true, capture: true });
    window.addEventListener("pointercancel", releaseActive, { passive: true, capture: true });
    window.addEventListener("blur", releaseActive, { passive: true });
    document.addEventListener(
      "pointerleave",
      (e) => {
        if (activeBtn && e.target === activeBtn) release(activeBtn);
      },
      { passive: true, capture: true }
    );
  }

  function boot() {
    initScrollProgressBar();
    initHeroContourAnimation();
    initLenisSmoothScroll();
    initGsapEditorialMotion();
    initWarmCardSheen();
    watchOverlaysForScrollLock();
    initCounterPolish();
    initAppleButtonPress();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
