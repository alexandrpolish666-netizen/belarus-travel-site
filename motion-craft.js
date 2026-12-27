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

  // 9. DesignBookmark 'plan-switch' sliding active capsule inside segmented controls
  function initSlidingSegmentedControls() {
    if (!window.ResizeObserver) return;
    const TRACK_SELECTOR = ".route-mode-switch, .map-provider-switch, .lang-switcher-root";
    const ACTIVE_SELECTOR = ".is-active, [aria-pressed='true'], [aria-selected='true']";
    const initialized = new WeakSet();

    function attach(track) {
      if (!track || initialized.has(track)) return;
      const items = [...track.querySelectorAll("button")].filter((b) => b.offsetParent !== null || track.offsetParent !== null);
      if (items.length < 2) return;
      initialized.add(track);
      track.classList.add("mc-seg-track");

      const thumb = document.createElement("span");
      thumb.className = "mc-seg-thumb";
      thumb.setAttribute("aria-hidden", "true");
      track.insertBefore(thumb, track.firstChild);

      let placedOnce = false;
      const syncThumb = () => {
        const activeBtn = track.querySelector(ACTIVE_SELECTOR);
        if (!activeBtn || activeBtn.offsetParent === null) {
          thumb.style.opacity = "0";
          return;
        }
        const trackRect = track.getBoundingClientRect();
        const btnRect = activeBtn.getBoundingClientRect();
        if (!trackRect.width || !btnRect.width) return;
        const left = btnRect.left - trackRect.left - (track.clientLeft || 0);
        const top = btnRect.top - trackRect.top - (track.clientTop || 0);
        if (!placedOnce) {
          thumb.style.transition = "none";
          placedOnce = true;
        } else {
          thumb.style.transition = "";
        }
        thumb.style.width = `${btnRect.width.toFixed(1)}px`;
        thumb.style.height = `${btnRect.height.toFixed(1)}px`;
        thumb.style.transform = `translate3d(${left.toFixed(1)}px, ${top.toFixed(1)}px, 0)`;
        thumb.style.opacity = "1";
        if (thumb.style.transition === "none") {
          void thumb.offsetWidth;
          thumb.style.transition = "";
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
    window.addEventListener("belarus:map-provider-changed", attachAll);
    window.addEventListener("belarus:drawer-toggle", () => requestAnimationFrame(attachAll));
    window.addEventListener("belarus:language-applied", () => setTimeout(attachAll, 80));
    window.addEventListener("belarus:place-opened", () => requestAnimationFrame(attachAll));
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

  // 13. Lightweight quick-search UX (Cmd/Ctrl+K shortcut, clear × button, subtle count bump)
  function initQuickSearchPolish() {
    const input = document.getElementById("place-search");
    if (!input) return;

    // Wrap input inside a clean relative shell without breaking grid layout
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

      const clearBtn = document.createElement("button");
      clearBtn.type = "button";
      clearBtn.className = "mc-search-clear";
      clearBtn.setAttribute("aria-label", "Очистить поиск");
      clearBtn.textContent = "×";
      clearBtn.hidden = !input.value;

      const syncSearchUi = () => {
        const hasText = Boolean(input.value.trim());
        clearBtn.hidden = !hasText;
        kbd.hidden = hasText || document.activeElement === input;
      };

      clearBtn.addEventListener("click", () => {
        input.value = "";
        input.dispatchEvent(new Event("input", { bubbles: true }));
        syncSearchUi();
        input.focus();
      });
      input.addEventListener("input", syncSearchUi);
      input.addEventListener("focus", syncSearchUi);
      input.addEventListener("blur", syncSearchUi);

      wrap.append(kbd, clearBtn);
      syncSearchUi();
    }

    // Keyboard shortcut: Cmd/Ctrl + K jumps directly into place search; Escape clears when focused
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

    // Subtle animated bump on #place-count when count changes
    const countEl = document.getElementById("place-count");
    if (countEl && window.MutationObserver && !reducedMotionQuery.matches) {
      let lastText = countEl.textContent;
      const obs = new MutationObserver(() => {
        if (countEl.textContent === lastText) return;
        lastText = countEl.textContent;
        countEl.classList.remove("is-bumped");
        void countEl.offsetWidth;
        countEl.classList.add("is-bumped");
      });
      obs.observe(countEl, { childList: true, characterData: true, subtree: true });
    }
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

  function boot() {
    initScrollProgressBar();
    initHeroContourAnimation();
    initLenisSmoothScroll();
    initModelViewerMouseFeel();
    initGsapEditorialMotion();
    initWarmCardSheen();
    watchOverlaysForScrollLock();
    initCounterPolish();
    initAppleButtonPress();
    initSlidingSegmentedControls();
    initCopyButtonMorph();
    initFavoriteHeartBurst();
    initMagneticButtons();
    initQuickSearchPolish();
    initFilterCardCadence();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot, { once: true });
  } else {
    boot();
  }
})();
