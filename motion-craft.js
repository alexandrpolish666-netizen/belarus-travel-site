(() => {
  "use strict";

  // Lenis UMD binds window.L, overwriting Leaflet's global L; preserve Leaflet while keeping Lenis accessible
  if (
    typeof window !== "undefined" &&
    window.leaflet &&
    typeof window.leaflet.map === "function" &&
    (!window.L || typeof window.L.map !== "function")
  ) {
    window.L = window.leaflet;
  }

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

  const OVERLAY_SKIP_SELECTOR =
    ".leaflet-container, #belarus-map, .guide-panel, .ais-export-drawer, .thaleora-drawer, .tc-tool-sheet, .place-details-modal, .visit-modal, .guide-postcard-picker, textarea, select, [role='dialog']";

  function isInsideInteractiveOverlay(node) {
    const targetEl = node?.nodeType === 1 ? node : node?.parentElement;
    if (!targetEl) return false;
    if (targetEl.closest?.(OVERLAY_SKIP_SELECTOR)) return true;
    const mv = targetEl.closest?.("model-viewer");
    if (mv && !mv.hasAttribute("disable-zoom")) return true;
    let el = targetEl;
    while (el && el !== document.body && el !== document.documentElement) {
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

    let maxScroll = 1;
    const measureMax = () => {
      maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    };
    const update = () => {
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    };
    measureMax();
    if ("ResizeObserver" in window) {
      const ro = new ResizeObserver(() => {
        measureMax();
        update();
      });
      ro.observe(document.documentElement);
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", () => {
      measureMax();
      update();
    }, { passive: true });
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

  // 3. Crisp responsive Lenis smooth scrolling (fast lerp, immediate response on wheel & trackpad)
  function initLenisSmoothScroll() {
    if (reducedMotionQuery.matches || !finePointerQuery.matches) return;
    if (typeof window.Lenis !== "function") return;
    try {
      const lenis = new window.Lenis({
        lerp: 0.24,
        smoothWheel: true,
        syncTouch: false,
        wheelMultiplier: 1.1,
        prevent: (node) => isInsideInteractiveOverlay(node),
      });
      document.documentElement.classList.add("lenis");
      lenisInstance = lenis;
      window.__lenis = lenis;
      window.__lenisActive = true;
      window.dispatchEvent(new CustomEvent("lenis:ready"));

      if (window.gsap && window.ScrollTrigger) {
        lenis.on("scroll", window.ScrollTrigger.update);
        window.gsap.ticker.add((time) => {
          lenis.raf(time * 1000);
        });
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
        lenis.scrollTo(target, { offset: -78, duration: 0.72 });
        if (history.replaceState) history.replaceState(null, "", hash);
      });
    } catch {
      window.__lenisActive = false;
    }
  }

  // 3b. Let page wheel scroll past the 3D bison smoothly & throttle offscreen/background auto-rotate
  const visibleModelViewers = new Set();
  let modelVisibilityObserver = null;

  function isElementVisibleForOrbit(el) {
    if (!el || !el.isConnected) return false;
    const modal = document.getElementById("place-details-modal");
    if (modal && !modal.hidden) {
      return modal.contains(el);
    }
    const sheet = document.querySelector(".tc-tool-sheet:not([hidden])");
    if (sheet) {
      return sheet.contains(el) && !el.closest("[data-tool-pane][hidden]");
    }
    const drawer = document.querySelector(".thaleora-drawer.is-open");
    const visitModal = document.getElementById("visit-result-modal");
    if (drawer || (visitModal && !visitModal.hidden)) return false;
    return el.offsetParent !== null;
  }

  function syncModelAutoRotate() {
    if (reducedMotionQuery.matches) return;
    const viewers = document.querySelectorAll("model-viewer[data-auto-rotate]");
    if (modelVisibilityObserver) {
      viewers.forEach((v) => {
        if (v.dataset.mvObserved !== "1") {
          v.dataset.mvObserved = "1";
          modelVisibilityObserver.observe(v);
        }
      });
    }
    let gridRotators = 0;
    const maxGridRotators = 1;
    viewers.forEach((v) => {
      if (!isElementVisibleForOrbit(v)) {
        v.removeAttribute("auto-rotate");
        return;
      }
      const inPlaceModal = Boolean(v.closest("#place-details-modal"));
      const inBisonPane = Boolean(v.closest(".bison-viewer-wrap"));
      const isVisible = inPlaceModal || visibleModelViewers.has(v) || !modelVisibilityObserver;
      if (!isVisible) {
        v.removeAttribute("auto-rotate");
        return;
      }
      if (inPlaceModal || inBisonPane) {
        v.setAttribute("auto-rotate", "");
        return;
      }
      const inGrid = Boolean(v.closest("#creatures-grid"));
      if (inGrid) {
        const isActive = Boolean(v.closest(".companion-active"));
        if (isActive || gridRotators < maxGridRotators) {
          gridRotators += 1;
          v.setAttribute("auto-rotate", "");
        } else {
          v.removeAttribute("auto-rotate");
        }
      } else {
        v.setAttribute("auto-rotate", "");
      }
    });
  }
  window.__syncModelAutoRotate = syncModelAutoRotate;

  function initModelViewerMouseFeel() {
    const bisonViewer = document.getElementById("bison-model-viewer");
    if (bisonViewer && bisonViewer.dataset.wheelBound !== "1") {
      bisonViewer.dataset.wheelBound = "1";
      const activateZoom = () => {
        bisonViewer.removeAttribute("disable-zoom");
        bisonViewer.dataset.zoomActive = "1";
      };
      const deactivateZoom = () => {
        bisonViewer.setAttribute("disable-zoom", "");
        delete bisonViewer.dataset.zoomActive;
      };
      bisonViewer.addEventListener("pointerdown", activateZoom, { passive: true });
      bisonViewer.addEventListener("focus", activateZoom, { passive: true });
      bisonViewer.addEventListener("pointerleave", deactivateZoom, { passive: true });
      bisonViewer.addEventListener("blur", deactivateZoom, { passive: true });
    }

    if ("IntersectionObserver" in window && !modelVisibilityObserver) {
      modelVisibilityObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) visibleModelViewers.add(entry.target);
            else visibleModelViewers.delete(entry.target);
          });
          syncModelAutoRotate();
        },
        { threshold: 0.08 }
      );
    }

    document.addEventListener("pointerenter", (e) => {
      const card = e.target?.closest?.("#creatures-grid .creature");
      const mv = card?.querySelector?.("model-viewer[data-auto-rotate]");
      if (mv && isElementVisibleForOrbit(mv)) mv.setAttribute("auto-rotate", "");
    }, true);

    document.addEventListener("pointerleave", (e) => {
      const card = e.target?.closest?.("#creatures-grid .creature");
      if (card) syncModelAutoRotate();
    }, true);

    syncModelAutoRotate();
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
        const card = e.target?.closest?.(".places .place, .feature, .stop, .route-featured-banner, .questcard, .creature, .closing");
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

  // 6. Pause/resume Lenis, background winter snowfall & offscreen 3D rotation when overlays open
  function watchOverlaysForScrollLock() {
    if (!window.MutationObserver) return;
    let wasOpen = false;
    const sync = () => {
      const openOverlay = document.querySelector(
        '.thaleora-drawer.is-open, .tc-tool-sheet:not([hidden]), .place-details-modal:not([hidden]), .visit-modal:not([hidden])'
      );
      const isOpen = Boolean(openOverlay);
      if (lenisInstance) {
        if (isOpen) lenisInstance.stop();
        else lenisInstance.start();
      }
      if (isOpen !== wasOpen) {
        wasOpen = isOpen;
        if (isOpen) window.__winterVibe?.pause?.();
        else window.__winterVibe?.resume?.();
      }
      syncModelAutoRotate();
    };
    const OVERLAY_ROOT_SELECTOR =
      ".thaleora-drawer, #tc-tool-sheet, #place-details-modal, #visit-result-modal, #guide-postcard-picker, #lang-picker-backdrop";
    const observedOverlays = new WeakSet();
    const obs = new MutationObserver(() => requestAnimationFrame(sync));
    const bindOverlayRoots = () => {
      document.querySelectorAll(OVERLAY_ROOT_SELECTOR).forEach((el) => {
        if (observedOverlays.has(el)) return;
        observedOverlays.add(el);
        obs.observe(el, { attributes: true, attributeFilter: ["hidden", "class"] });
      });
    };
    bindOverlayRoots();
    window.addEventListener("belarus:drawer-toggle", () => { bindOverlayRoots(); sync(); });
    window.addEventListener("belarus:place-opened", () => { bindOverlayRoots(); requestAnimationFrame(syncModelAutoRotate); });
    window.addEventListener("click", (e) => {
      const t = e.target;
      if (!wasOpen && !t?.closest?.("[data-open-drawer], [data-tool-open], .tc-mobile-menu-btn, .place-details, #verify-visit-btn, .place-postcard, .lang-more-btn, [aria-controls]")) return;
      requestAnimationFrame(() => { bindOverlayRoots(); sync(); });
    }, { passive: true });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") requestAnimationFrame(sync); }, { passive: true });
  }

  // 7. DesignBookmark 'odometer' — crisp vertical rolling digit reels on live counters
  function initOdometerCounters() {
    if (!window.MutationObserver) return;
    const TARGET_SELECTOR =
      "#place-count, .collection .progress strong, #score-points, #score-visits, #score-reviews";

    const buildOdometerMarkup = (el, text, animateFromMap) => {
      const chars = [...text];
      let digitIdx = 0;
      const frag = document.createDocumentFragment();
      chars.forEach((ch) => {
        if (ch >= "0" && ch <= "9") {
          const targetDigit = Number(ch);
          const prevDigit = animateFromMap?.get(digitIdx);
          const col = document.createElement("span");
          col.className = "mc-odo-col";
          col.setAttribute("aria-hidden", "true");
          const strip = document.createElement("span");
          strip.className = "mc-odo-strip";
          for (let d = 0; d <= 9; d++) {
            const cell = document.createElement("i");
            cell.textContent = String(d);
            strip.appendChild(cell);
          }
          const startDigit =
            Number.isInteger(prevDigit) && prevDigit !== targetDigit ? prevDigit : targetDigit;
          strip.style.setProperty("--d", String(startDigit));
          if (startDigit !== targetDigit && !reducedMotionQuery.matches) {
            strip.style.transition = "none";
            col.appendChild(strip);
            frag.appendChild(col);
            requestAnimationFrame(() => {
              requestAnimationFrame(() => {
                strip.style.transition = "";
                strip.style.setProperty("--d", String(targetDigit));
              });
            });
          } else {
            col.appendChild(strip);
            frag.appendChild(col);
          }
          digitIdx += 1;
        } else {
          const lit = document.createElement("span");
          lit.className = "mc-odo-lit";
          lit.setAttribute("aria-hidden", "true");
          lit.textContent = ch;
          frag.appendChild(lit);
        }
      });
      el.setAttribute("aria-label", text);
      el.classList.add("mc-odo");
      el.replaceChildren(frag);
    };

    const extractDigits = (text) => {
      const map = new Map();
      let idx = 0;
      for (const ch of String(text || "")) {
        if (ch >= "0" && ch <= "9") {
          map.set(idx, Number(ch));
          idx += 1;
        }
      }
      return map;
    };

    const bindCounter = (el) => {
      if (!el || el.dataset.mcOdoBound === "1") return;
      el.dataset.mcOdoBound = "1";
      let lastText = (el.textContent || "").trim();
      let lastDigits = extractDigits(lastText);

      const obs = new MutationObserver(() => {
        const nextText = (el.textContent || "").trim();
        if (!nextText || nextText === lastText) return;
        const hasDigits = /\d/.test(nextText);
        if (!hasDigits) {
          lastText = nextText;
          el.classList.remove("mc-odo");
          el.removeAttribute("aria-label");
          return;
        }
        const prevMap = lastDigits;
        lastText = nextText;
        lastDigits = extractDigits(nextText);
        if (reducedMotionQuery.matches) return;
        obs.disconnect();
        buildOdometerMarkup(el, nextText, prevMap);
        el.classList.remove("is-bumped");
        void el.offsetWidth;
        el.classList.add("is-bumped");
        obs.observe(el, { childList: true, characterData: true, subtree: true });
      });
      obs.observe(el, { childList: true, characterData: true, subtree: true });
    };

    document.querySelectorAll(TARGET_SELECTOR).forEach(bindCounter);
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

  // 9. DesignBookmark 'tab-pill' — dual-spring asymmetric stretch pill inside switches & filters
  function initSlidingSegmentedControls() {
    if (!window.ResizeObserver) return;
    const TRACK_SELECTOR =
      ".route-mode-switch, .map-provider-switch, .lang-switcher-root, .filters, .tc-tool-tabs";
    const ACTIVE_SELECTOR = ".is-active, [aria-pressed='true'], [aria-selected='true']";
    const initialized = new WeakSet();

    function attach(track) {
      if (!track || initialized.has(track)) return;
      const items = [...track.querySelectorAll("button")].filter(
        (b) => b.offsetParent !== null || track.offsetParent !== null
      );
      if (items.length < 2) return;
      initialized.add(track);
      const isDarkPill =
        track.classList.contains("filters") || track.classList.contains("tc-tool-tabs");
      track.classList.add("mc-seg-track", "is-spring-driven");
      if (isDarkPill) track.classList.add("mc-seg-dark");

      const thumb = document.createElement("span");
      thumb.className = "mc-seg-thumb";
      thumb.setAttribute("aria-hidden", "true");
      track.insertBefore(thumb, track.firstChild);

      // Dual damped springs: leading edge moves stiffly, trailing edge chases for organic liquid stretch
      let placedOnce = false;
      let curL = 0, curR = 0, velL = 0, velR = 0;
      let tgtL = 0, tgtR = 0;
      let curTop = 0, curH = 0;
      let rafId = 0;
      let lastTs = 0;

      const renderThumb = (l, r, top, h) => {
        const w = Math.max(8, r - l);
        thumb.style.width = `${w.toFixed(1)}px`;
        thumb.style.height = `${h.toFixed(1)}px`;
        thumb.style.transform = `translate3d(${l.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
      };

      const stepSpring = (ts) => {
        const totalDt = lastTs ? Math.min(0.24, Math.max(0.004, (ts - lastTs) / 1000)) : 0.016;
        lastTs = ts;
        const movingRight = tgtL > curL || tgtR > curR;
        // Leading edge = stiff/snappy; trailing edge = softer/elastic
        const kL = movingRight ? 280 : 520;
        const dL = movingRight ? 27 : 34;
        const kR = movingRight ? 520 : 280;
        const dR = movingRight ? 34 : 27;

        let remaining = totalDt;
        while (remaining > 0) {
          const dt = Math.min(0.016, remaining);
          remaining -= dt;
          velL += ((tgtL - curL) * kL - velL * dL) * dt;
          velR += ((tgtR - curR) * kR - velR * dR) * dt;
          curL += velL * dt;
          curR += velR * dt;
        }

        // Prevent edge inversion on rapid flips
        if (curR < curL + 12) curR = curL + 12;
        renderThumb(curL, curR, curTop, curH);

        const settled =
          Math.abs(tgtL - curL) < 0.35 &&
          Math.abs(tgtR - curR) < 0.35 &&
          Math.abs(velL) < 1.5 &&
          Math.abs(velR) < 1.5;

        if (settled) {
          curL = tgtL;
          curR = tgtR;
          velL = 0;
          velR = 0;
          renderThumb(curL, curR, curTop, curH);
          rafId = 0;
          lastTs = 0;
        } else {
          rafId = requestAnimationFrame(stepSpring);
        }
      };

      const syncThumb = () => {
        const activeBtn = track.querySelector(ACTIVE_SELECTOR);
        if (!activeBtn || activeBtn.offsetParent === null) {
          thumb.style.opacity = "0";
          return;
        }
        const trackRect = track.getBoundingClientRect();
        const btnRect = activeBtn.getBoundingClientRect();
        if (!trackRect.width || !btnRect.width) return;
        const left = btnRect.left - trackRect.left - (track.clientLeft || 0) + (track.scrollLeft || 0);
        const top = btnRect.top - trackRect.top - (track.clientTop || 0) + (track.scrollTop || 0);
        const right = left + btnRect.width;
        const h = btnRect.height;

        const rowChanged = placedOnce && Math.abs(top - curTop) > 12;
        curTop = top;
        curH = h;
        tgtL = left;
        tgtR = right;
        thumb.style.opacity = "1";

        if (!placedOnce || rowChanged || reducedMotionQuery.matches) {
          placedOnce = true;
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = 0;
          }
          curL = tgtL;
          curR = tgtR;
          velL = 0;
          velR = 0;
          lastTs = 0;
          renderThumb(curL, curR, curTop, curH);
          return;
        }
        if (!rafId) {
          lastTs = 0;
          rafId = requestAnimationFrame(stepSpring);
        }
      };

      track.__mcSyncThumb = syncThumb;

      const obs = new MutationObserver(() => requestAnimationFrame(syncThumb));
      obs.observe(track, {
        attributes: true,
        subtree: true,
        childList: true,
        attributeFilter: ["class", "aria-pressed", "aria-selected", "hidden"],
      });
      const ro = new ResizeObserver(() => requestAnimationFrame(syncThumb));
      ro.observe(track);
      track.querySelectorAll("button").forEach((b) => ro.observe(b));
      requestAnimationFrame(syncThumb);
      window.addEventListener("belarus:language-applied", () => setTimeout(syncThumb, 60));
    }

    const attachAll = () => {
      document.querySelectorAll(TRACK_SELECTOR).forEach((t) => {
        attach(t);
        if (typeof t.__mcSyncThumb === "function") t.__mcSyncThumb();
      });
    };
    attachAll();
    window.addEventListener("load", attachAll, { once: true });
    window.addEventListener("belarus:i18n-mounted", () => requestAnimationFrame(attachAll));
    window.addEventListener("belarus:tool-sheet-opened", () => {
      requestAnimationFrame(attachAll);
      setTimeout(attachAll, 320);
    });
    window.addEventListener("belarus:map-provider-changed", attachAll);
    window.addEventListener("belarus:drawer-toggle", () => requestAnimationFrame(attachAll));
    window.addEventListener("belarus:language-applied", () => setTimeout(attachAll, 80));
    window.addEventListener("belarus:place-opened", () => requestAnimationFrame(attachAll));
    window.addEventListener("resize", () => requestAnimationFrame(attachAll), { passive: true });
  }

  // 10. DesignBookmark 'copy-button' tactile emerald checkmark morph on copy/share actions
  function initCopyButtonMorph() {
    const COPY_SELECTOR = "#copy, #bot-sync-copy, .tc-route-share-btn";
    const timers = new WeakMap();

    const trigger = (btn) => {
      if (!btn) return;
      const prev = timers.get(btn);
      if (prev) clearTimeout(prev);
      btn.classList.remove("is-copied");
      void btn.offsetWidth;
      btn.classList.add("is-copied");

      // Inject delicate SVG check badge once
      let check = btn.querySelector(".mc-copy-check");
      if (!check) {
        check = document.createElementNS("http://www.w3.org/2000/svg", "svg");
        check.setAttribute("class", "mc-copy-check");
        check.setAttribute("viewBox", "0 0 16 16");
        check.setAttribute("aria-hidden", "true");
        check.innerHTML = '<path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>';
        btn.appendChild(check);
      }

      timers.set(
        btn,
        window.setTimeout(() => {
          btn.classList.remove("is-copied");
          timers.delete(btn);
        }, 2150)
      );
    };

    document.addEventListener("click", (e) => {
      const btn = e.target?.closest?.(COPY_SELECTOR);
      if (!btn || btn.disabled) return;
      trigger(btn);
    });
  }

  // 11. DesignBookmark 'like-burst' heart squash, pop & radial dot ring on favorites
  function initFavoriteHeartBurst() {
    if (reducedMotionQuery.matches) return;

    const spawnBurst = (cx, cy) => {
      const ring = document.createElement("span");
      ring.className = "mc-heart-burst";
      ring.style.left = `${cx}px`;
      ring.style.top = `${cy}px`;
      ring.setAttribute("aria-hidden", "true");
      const count = 6;
      for (let i = 0; i < count; i++) {
        const dot = document.createElement("i");
        const angle = (i / count) * Math.PI * 2 + Math.PI / 6;
        dot.style.setProperty("--dx", `${(Math.cos(angle) * 24).toFixed(1)}px`);
        dot.style.setProperty("--dy", `${(Math.sin(angle) * 24).toFixed(1)}px`);
        dot.style.setProperty("--dot-delay", `${(i * 18)}ms`);
        ring.appendChild(dot);
      }
      document.body.appendChild(ring);
      window.setTimeout(() => ring.remove(), 560);
    };

    document.addEventListener(
      "click",
      (e) => {
        const btn = e.target?.closest?.(".place-favorite, #place-details-favorite");
        if (!btn) return;
        const willBeFav = btn.getAttribute("aria-pressed") !== "true";
        const rect = btn.getBoundingClientRect();
        const favId = btn.dataset?.favorite || "";
        if (willBeFav && rect.width) {
          spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2);
        }
        requestAnimationFrame(() => {
          const target = favId
            ? document.querySelector(`.place-favorite[data-favorite="${favId}"]`)
            : document.querySelector("#place-details-favorite");
          if (target) {
            target.classList.remove("is-heart-pop");
            void target.offsetWidth;
            target.classList.add("is-heart-pop");
            window.setTimeout(() => target.classList.remove("is-heart-pop"), 420);
          }
        });
      },
      true
    );
  }

  // 12. DesignBookmark 'magnetic-button' subtle cursor pull on primary editorial CTAs
  function initMagneticButtons() {
    if (!finePointerQuery.matches || isLowPowerDevice || reducedMotionQuery.matches) return;
    const MAGNET_SELECTOR = ".hero .actions .btn, .route-featured-actions .btn, .closing .btn";

    document.querySelectorAll(MAGNET_SELECTOR).forEach((btn) => {
      if (btn.dataset.mcMagnet === "1") return;
      btn.dataset.mcMagnet = "1";
      let rafId = 0;
      let tx = 0;
      let ty = 0;

      const apply = () => {
        rafId = 0;
        btn.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
      };

      btn.addEventListener(
        "pointermove",
        (e) => {
          if (btn.classList.contains("is-pressed")) return;
          const rect = btn.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const dx = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
          const dy = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
          tx = Math.max(-1, Math.min(1, dx)) * 4.2;
          ty = Math.max(-1, Math.min(1, dy)) * 3.2;
          if (!rafId) rafId = requestAnimationFrame(apply);
        },
        { passive: true }
      );

      const reset = () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        tx = 0;
        ty = 0;
        btn.style.transform = "";
      };
      btn.addEventListener("pointerleave", reset, { passive: true });
      btn.addEventListener("blur", reset, { passive: true });
    });
  }

  // 13. DesignBookmark 'vortex-clear' search UX (Cmd/Ctrl+K, swirling clear, reversible Undo chip)
  function initQuickSearchPolish() {
    const input = document.getElementById("place-search");
    if (!input) return;

    let lastClearedQuery = "";
    let undoTimer = 0;

    if (!input.parentElement?.classList.contains("mc-search-wrap")) {
      const wrap = document.createElement("div");
      wrap.className = "mc-search-wrap";
      input.parentNode.insertBefore(wrap, input);
      wrap.appendChild(input);

      const kbd = document.createElement("kbd");
      kbd.className = "mc-search-kbd";
      kbd.setAttribute("aria-hidden", "true");
      kbd.textContent = /Mac|iPhone|iPad/i.test(navigator.platform || navigator.userAgent || "")
        ? "⌘K"
        : "Ctrl K";

      const undoBtn = document.createElement("button");
      undoBtn.type = "button";
      undoBtn.className = "mc-search-undo";
      undoBtn.setAttribute("aria-label", "Вернуть прошлый поисковый запрос");
      undoBtn.textContent = "↩";
      undoBtn.title = "Вернуть запрос";
      undoBtn.hidden = true;

      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "mc-search-clear";
      clearBtn.setAttribute("aria-label", "Очистить поиск");
      clearBtn.textContent = "×";
      clearBtn.hidden = !input.value;

      const syncSearchUi = () => {
        const hasText = Boolean(input.value.trim());
        clearBtn.hidden = !hasText;
        if (hasText) {
          undoBtn.hidden = true;
          if (undoTimer) {
            clearTimeout(undoTimer);
            undoTimer = 0;
          }
        }
        kbd.hidden = hasText || !undoBtn.hidden || document.activeElement === input;
      };

      const restoreQuery = () => {
        if (!lastClearedQuery) return;
        input.value = lastClearedQuery;
        lastClearedQuery = "";
        undoBtn.hidden = true;
        if (undoTimer) {
          clearTimeout(undoTimer);
          undoTimer = 0;
        }
        input.dispatchEvent(new Event("input", { bubbles: true }));
        syncSearchUi();
        input.focus({ preventScroll: true });
      };

      clearBtn.addEventListener("click", () => {
        lastClearedQuery = input.value;
        wrap.classList.remove("is-vortex-clearing");
        void wrap.offsetWidth;
        wrap.classList.add("is-vortex-clearing");
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        if (lastClearedQuery.trim()) {
          undoBtn.hidden = false;
          if (undoTimer) clearTimeout(undoTimer);
          undoTimer = window.setTimeout(() => {
            undoBtn.hidden = true;
            lastClearedQuery = "";
            syncSearchUi();
          }, 4500);
        }
        syncSearchUi();
        input.focus({ preventScroll: true });
      });

      undoBtn.addEventListener("click", restoreQuery);
      input.addEventListener("input", syncSearchUi);
      input.addEventListener("focus", syncSearchUi);
      input.addEventListener("blur", syncSearchUi);
      input.addEventListener("keydown", (e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z" && !input.value && lastClearedQuery) {
          e.preventDefault();
          restoreQuery();
        }
      });

      wrap.append(kbd, undoBtn, clearBtn);
      syncSearchUi();
    }

    document.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        const tag = document.activeElement?.tagName;
        if (tag === "TEXTAREA") return;
        e.preventDefault();
        if (lenisInstance) {
          const sec = document.getElementById("places");
          if (sec) lenisInstance.scrollTo(sec, { offset: -76, duration: 0.72 });
        } else {
          document.getElementById("places")?.scrollIntoView({ behavior: "smooth", block: "start" });
        }
        window.setTimeout(() => input.focus({ preventScroll: true }), 140);
      } else if (e.key === "Escape" && document.activeElement === input && input.value) {
        e.preventDefault();
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
  }

  // 14. Subtle staggered lift when user switches region filters or favorites
  function initFilterCardCadence() {
    if (reducedMotionQuery.matches) return;
    document.addEventListener("click", (e) => {
      if (!e.target?.closest?.(".filter, #favorites-only")) return;
      requestAnimationFrame(() => {
        const cards = [...document.querySelectorAll("#places-grid .place")];
        cards.slice(0, 12).forEach((card, i) => {
          card.style.setProperty("--mc-card-delay", `${i * 26}ms`);
          card.classList.remove("mc-card-in");
          void card.offsetWidth;
          card.classList.add("mc-card-in");
        });
      });
    });
  }

  // 15. DesignBookmark 'roll-links' — vertical label roll on footer & drawer links
  function initRollLinks() {
    if (reducedMotionQuery.matches) return;
    const LINK_SELECTOR = ".atlas-footer-col li a, .atlas-footer-link-btn";
    const enhance = (el) => {
      if (!el || el.dataset.mcRoll === "1" || el.children.length > 0) return;
      const text = (el.textContent || "").trim();
      if (!text || text.length > 48) return;
      el.dataset.mcRoll = "1";
      el.classList.add("mc-roll-link");
      el.setAttribute("aria-label", text);
      el.innerHTML = "";
      const track = document.createElement("span");
      track.className = "mc-roll-track";
      track.setAttribute("aria-hidden", "true");
      const top = document.createElement("span");
      top.textContent = text;
      const bot = document.createElement("span");
      bot.textContent = text;
      track.append(top, bot);
      el.appendChild(track);
    };
    document.querySelectorAll(LINK_SELECTOR).forEach(enhance);
    window.addEventListener("belarus:drawer-toggle", () => {
      requestAnimationFrame(() => document.querySelectorAll(LINK_SELECTOR).forEach(enhance));
    });
  }

  // 16. DesignBookmark 'parallax-ticket' — subtle museum-folio 3D tilt on featured cards & hero map
  function initParallaxTickets() {
    if (!finePointerQuery.matches || isLowPowerDevice || reducedMotionQuery.matches) return;
    const TICKET_SELECTOR = ".route-featured-banner, .stops .stop, .hero .map";
    document.querySelectorAll(TICKET_SELECTOR).forEach((card) => {
      if (card.dataset.mcTicket === "1") return;
      card.dataset.mcTicket = "1";
      card.classList.add("mc-ticket");
      let rafId = 0;
      let rx = 0, ry = 0;
      const maxDeg = card.matches(".route-featured-banner") ? 1.8 : 2.6;

      const apply = () => {
        rafId = 0;
        card.style.transform = `perspective(920px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      };

      card.addEventListener(
        "pointermove",
        (e) => {
          const rect = card.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const px = (e.clientX - rect.left) / rect.width - 0.5;
          const py = (e.clientY - rect.top) / rect.height - 0.5;
          ry = px * maxDeg * 2;
          rx = -py * maxDeg * 2;
          if (!rafId) rafId = requestAnimationFrame(apply);
        },
        { passive: true }
      );

      const reset = () => {
        if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        rx = 0;
        ry = 0;
        card.style.transform = "";
      };
      card.addEventListener("pointerleave", reset, { passive: true });
      card.addEventListener("pointercancel", reset, { passive: true });
    });
  }

  // 17. DesignBookmark 'star-rating' — spring-popped interactive stars synced with #review-rating
  function initSpringStarRating() {
    const select = document.getElementById("review-rating");
    if (!select || select.dataset.mcStars === "1") return;
    select.dataset.mcStars = "1";
    const labels = ["", "Слабо", "Средне", "Хорошо", "Отлично", "Шедевр!"];

    const host = document.createElement("div");
    host.className = "mc-star-rating";
    host.setAttribute("role", "radiogroup");
    host.setAttribute("aria-label", "Оценка места от 1 до 5 звёзд");

    const stars = [];
    for (let i = 1; i <= 5; i++) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "mc-star-btn";
      btn.setAttribute("role", "radio");
      btn.setAttribute("aria-label", `${i} из 5`);
      btn.style.setProperty("--stagger", `${(i - 1) * 28}ms`);
      btn.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.7l2.8 5.67 6.26.91-4.53 4.41 1.07 6.23L12 16.98l-5.6 2.94 1.07-6.23-4.53-4.41 6.26-.91L12 2.7z"/></svg>';
      stars.push(btn);
      host.appendChild(btn);
    }

    const labelEl = document.createElement("span");
    labelEl.className = "mc-star-word";
    labelEl.setAttribute("aria-hidden", "true");
    host.appendChild(labelEl);

    const paint = (val, isHover) => {
      stars.forEach((btn, idx) => {
        const active = idx < val;
        btn.classList.toggle("is-lit", active);
        btn.classList.toggle("is-preview", isHover && active);
        btn.setAttribute("aria-checked", String(idx + 1 === (Number(select.value) || 5)));
      });
      const word = labels[val] || "";
      if (labelEl.textContent !== word) {
        labelEl.textContent = word;
        labelEl.classList.remove("is-rolling");
        void labelEl.offsetWidth;
        labelEl.classList.add("is-rolling");
      }
    };

    stars.forEach((btn, idx) => {
      const score = idx + 1;
      btn.addEventListener("pointerenter", () => paint(score, true));
      btn.addEventListener("focus", () => paint(score, true));
      btn.addEventListener("click", () => {
        select.value = String(score);
        select.dispatchEvent(new Event("change", { bubbles: true }));
        paint(score, false);
        btn.classList.remove("is-popped");
        void btn.offsetWidth;
        btn.classList.add("is-popped");
      });
    });
    host.addEventListener("pointerleave", () => paint(Number(select.value) || 5, false));
    select.addEventListener("change", () => paint(Number(select.value) || 5, false));

    select.classList.add("sr-only");
    select.parentNode.insertBefore(host, select.nextSibling);
    paint(Number(select.value) || 5, false);
  }

  // 18. DesignBookmark 'loading-success' — satin progress shimmer & emerald confirm flash on async actions
  function initLoadingSuccessButtons() {
    if (!window.MutationObserver) return;
    const SELECTOR = "#build-route, #confirm-photo-visit, #bot-sync-refresh, #check-visit-gps";
    document.querySelectorAll(SELECTOR).forEach((btn) => {
      if (btn.dataset.mcLoadBound === "1") return;
      btn.dataset.mcLoadBound = "1";
      let wasDisabled = btn.disabled;
      const obs = new MutationObserver(() => {
        const isDisabled = btn.disabled;
        btn.classList.toggle("mc-btn-loading", isDisabled);
        if (wasDisabled && !isDisabled) {
          btn.classList.remove("is-action-done");
          void btn.offsetWidth;
          btn.classList.add("is-action-done");
          window.setTimeout(() => btn.classList.remove("is-action-done"), 1550);
        }
        wasDisabled = isDisabled;
      });
      obs.observe(btn, { attributes: true, attributeFilter: ["disabled"] });
    });
  }

  // 19. DesignBookmark 'step-progress' — animated cadence hairline across curated route cards
  function initRouteStepProgress() {
    const stopsWrap = document.querySelector("#route .stops");
    if (!stopsWrap || stopsWrap.dataset.mcSteps === "1") return;
    stopsWrap.dataset.mcSteps = "1";
    const cards = [...stopsWrap.querySelectorAll(".stop")];
    if (cards.length < 2) return;

    const rail = document.createElement("div");
    rail.className = "mc-step-rail";
    rail.setAttribute("aria-hidden", "true");
    const fill = document.createElement("i");
    rail.appendChild(fill);
    stopsWrap.parentNode.insertBefore(rail, stopsWrap);

    const setStep = (idx) => {
      const ratio = Math.max(0.18, Math.min(1, (idx + 1) / cards.length));
      fill.style.transform = `scaleX(${ratio.toFixed(3)})`;
    };
    setStep(0);
    cards.forEach((card, idx) => {
      card.addEventListener("pointerenter", () => setStep(idx), { passive: true });
      card.addEventListener("focusin", () => setStep(idx), { passive: true });
    });
    stopsWrap.addEventListener("pointerleave", () => setStep(0), { passive: true });
  }

  // 20. DesignBookmark 'read-along' — warm ink illumination on Alice guide replies (UI-only, zero TTS edits)
  function initReadAlongGuide() {
    const msg = document.getElementById("guide-message");
    if (!msg || !window.MutationObserver || reducedMotionQuery.matches) return;
    let lastText = msg.textContent;
    const obs = new MutationObserver(() => {
      if (msg.textContent === lastText) return;
      lastText = msg.textContent;
      msg.classList.remove("mc-read-in");
      void msg.offsetWidth;
      msg.classList.add("mc-read-in");
    });
    obs.observe(msg, { childList: true, characterData: true, subtree: true });
  }

  function boot() {
    initScrollProgressBar();
    initHeroContourAnimation();
    initLenisSmoothScroll();
    initModelViewerMouseFeel();
    initGsapEditorialMotion();
    initWarmCardSheen();
    watchOverlaysForScrollLock();
    initOdometerCounters();
    initAppleButtonPress();
    initSlidingSegmentedControls();
    initCopyButtonMorph();
    initFavoriteHeartBurst();
    initMagneticButtons();
    initQuickSearchPolish();
    initFilterCardCadence();
    initRollLinks();
    initParallaxTickets();
    initSpringStarRating();
    initLoadingSuccessButtons();
    initRouteStepProgress();
    initReadAlongGuide();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
