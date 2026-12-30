(function () {
  "use strict";

  var prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -------------------------------------------------------------------------
     0. Theme toggle. Default is light; preference is stored locally.
     ------------------------------------------------------------------------- */
  var themeToggle = document.getElementById("theme-toggle");
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme) {
    var next = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", next);
    document.documentElement.style.colorScheme = next;
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", next === "dark" ? "#070B0C" : "#F4F8F7");
    }
    if (themeToggle) {
      var isDark = next === "dark";
      themeToggle.setAttribute("aria-pressed", String(isDark));
      themeToggle.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
      var label = themeToggle.querySelector(".theme-toggle-text");
      if (label) label.textContent = isDark ? "Light" : "Dark";
    }
    try {
      localStorage.setItem("saiconnects-theme", next);
    } catch (e) {}
  }

  applyTheme(currentTheme());

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      applyTheme(currentTheme() === "dark" ? "light" : "dark");
    });
  }

  /* -------------------------------------------------------------------------
     1. CES Notice Deadline Check (end of Jan 8, 2027 Las Vegas time / PST)
     ------------------------------------------------------------------------- */
  var cesNote = document.getElementById("ces-note");
  if (cesNote && Date.now() > Date.parse("2027-01-08T23:59:59-08:00")) {
    cesNote.remove();
  }

  /* -------------------------------------------------------------------------
     2. Hero Signal Line Traveling Amber Pulse (finishes within 1.5s)
     ------------------------------------------------------------------------- */
  function runHeroPulse() {
    if (prefersReducedMotion) return;
    var path = document.querySelector(".hero-signal-draw");
    var pulse = document.querySelector(".hero-signal-pulse");
    if (!path || !pulse || typeof path.getTotalLength !== "function") return;

    var totalLen = path.getTotalLength();
    var delay = 360;
    var duration = 980; // ends at 1340ms (< 1.5s)
    var start = null;

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function step(ts) {
      if (start === null) start = ts;
      var elapsed = ts - start;
      if (elapsed < delay) {
        requestAnimationFrame(step);
        return;
      }
      var raw = Math.min(1, (elapsed - delay) / duration);
      var progress = easeOutCubic(raw);
      var pt = path.getPointAtLength(totalLen * progress);
      pulse.setAttribute("cx", pt.x.toFixed(1));
      pulse.setAttribute("cy", pt.y.toFixed(1));

      // Quick fade in/out so dot appears cleanly along the line
      var alpha = raw < 0.08 ? raw / 0.08 : raw > 0.86 ? (1 - raw) / 0.14 : 1;
      pulse.style.opacity = String(Math.max(0, alpha));

      if (raw < 1) {
        requestAnimationFrame(step);
      } else {
        pulse.style.opacity = "0";
      }
    }

    requestAnimationFrame(step);
  }

  runHeroPulse();

  /* -------------------------------------------------------------------------
     4. Scroll Reveal (staggered 70ms, play once, zero blank sections on fast scroll)
     ------------------------------------------------------------------------- */
  var revealItems = Array.prototype.slice.call(document.querySelectorAll(".reveal"));

  function markVisible(el) {
    if (!el.classList.contains("is-visible")) {
      el.classList.add("is-visible");
    }
  }

  if (revealItems.length > 0) {
    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      revealItems.forEach(markVisible);
    } else {
      // Assign subtle 70ms stagger within parent containers (capped so fast scrolls feel snappy)
      var groups = new Map();
      revealItems.forEach(function (el) {
        var parent = el.parentElement;
        var count = groups.get(parent) || 0;
        var delay = Math.min(count * 70, 140);
        el.style.setProperty("--reveal-delay", delay + "ms");
        el.classList.add("reveal-ready");
        groups.set(parent, count + 1);
      });

      var revealObserver = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              markVisible(entry.target);
              revealObserver.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.01, rootMargin: "0px 0px -1% 0px" }
      );

      revealItems.forEach(function (el) {
        var rect = el.getBoundingClientRect();
        if (rect.top <= window.innerHeight * 1.08) {
          markVisible(el);
        } else {
          revealObserver.observe(el);
        }
      });
    }
  }

  function sweepPassedReveals() {
    if (prefersReducedMotion) return;
    var triggerY = window.innerHeight * 1.18;
    for (var i = 0; i < revealItems.length; i++) {
      var el = revealItems[i];
      if (!el.classList.contains("is-visible")) {
        var r = el.getBoundingClientRect();
        if (r.top <= triggerY) {
          markVisible(el);
        }
      }
    }
  }

  window.addEventListener("hashchange", function () {
    window.setTimeout(sweepPassedReveals, 40);
  });

  /* -------------------------------------------------------------------------
     5. Follow One Update — Interactive Signal Path (Desktop Tabs + Mobile Accordion)
     ------------------------------------------------------------------------- */
  var widget = document.getElementById("update-widget");
  var stepItems = widget
    ? Array.prototype.slice.call(widget.querySelectorAll(".step-item"))
    : [];
  var triggers = widget
    ? Array.prototype.slice.call(widget.querySelectorAll(".step-trigger"))
    : [];
  var desktopStage = document.getElementById("update-desktop-stage");
  var desktopRailActive = document.getElementById("desktop-rail-active");
  var desktopRailPulse = document.getElementById("desktop-rail-pulse");
  var mobileRailBase = document.getElementById("mobile-rail-base");
  var mobileRailActive = document.getElementById("mobile-rail-active");
  var mobileRailPulse = document.getElementById("mobile-rail-pulse");
  var announcer = document.getElementById("update-announcer");

  var desktopMQ = window.matchMedia("(min-width: 900px)");
  var activeIndex = 0; // Step 1 open by default
  var lastLitIndex = 0;
  var desktopPulseRaf = null;
  var mobilePulseRaf = null;
  var hasRunIntroSweep = false;

  // Desktop SVG rail geometry matches viewBox="0 0 1120 40" and line M 93 20 H 1027
  var RAIL_START_X = 93;
  var RAIL_END_X = 1027;
  var RAIL_LEN = RAIL_END_X - RAIL_START_X;

  function stepFraction(idx) {
    return stepItems.length > 1 ? idx / (stepItems.length - 1) : 0;
  }

  function triggerNodeRing(idx) {
    if (prefersReducedMotion || idx < 0 || idx >= stepItems.length) return;
    var item = stepItems[idx];
    item.classList.remove("is-pulsing");
    void item.offsetWidth;
    item.classList.add("is-pulsing");
    window.setTimeout(function () {
      item.classList.remove("is-pulsing");
    }, 660);
  }

  function animateDesktopPulse(fromIdx, toIdx, durationMs) {
    if (prefersReducedMotion || !desktopRailPulse) return;
    if (desktopPulseRaf) cancelAnimationFrame(desktopPulseRaf);
    var startX = RAIL_START_X + RAIL_LEN * stepFraction(Math.max(0, fromIdx));
    var endX = RAIL_START_X + RAIL_LEN * stepFraction(Math.max(0, toIdx));
    var startTime = null;
    var dur = durationMs || 320;

    function tick(ts) {
      if (startTime === null) startTime = ts;
      var raw = Math.min(1, (ts - startTime) / dur);
      var eased = 1 - Math.pow(1 - raw, 3);
      var x = startX + (endX - startX) * eased;
      desktopRailPulse.setAttribute("cx", x.toFixed(1));
      var alpha = raw < 0.1 ? raw / 0.1 : raw > 0.8 ? (1 - raw) / 0.2 : 1;
      desktopRailPulse.style.opacity = String(Math.max(0, alpha));
      if (raw < 1) {
        desktopPulseRaf = requestAnimationFrame(tick);
      } else {
        desktopRailPulse.style.opacity = "0";
      }
    }

    desktopPulseRaf = requestAnimationFrame(tick);
  }

  function getMobileNodeY(idx) {
    if (!widget || idx < 0 || idx >= stepItems.length) return 0;
    var widgetRect = widget.getBoundingClientRect();
    var node = stepItems[idx].querySelector(".step-node");
    if (!node) return 0;
    var nodeRect = node.getBoundingClientRect();
    return nodeRect.top - widgetRect.top + nodeRect.height / 2;
  }

  function updateMobileRail(litIdx, animatePulseFrom) {
    if (!mobileRailBase || !mobileRailActive || stepItems.length === 0) return;
    var firstY = getMobileNodeY(0);
    var lastY = getMobileNodeY(stepItems.length - 1);
    var span = Math.max(0, lastY - firstY);

    mobileRailBase.style.top = firstY.toFixed(1) + "px";
    mobileRailBase.style.height = span.toFixed(1) + "px";

    mobileRailActive.style.top = firstY.toFixed(1) + "px";
    mobileRailActive.style.height = span.toFixed(1) + "px";

    if (litIdx <= 0 || span === 0) {
      mobileRailActive.style.transform = "scaleY(0)";
    } else {
      var targetY = getMobileNodeY(litIdx);
      var ratio = Math.max(0, Math.min(1, (targetY - firstY) / span));
      mobileRailActive.style.transform = "scaleY(" + ratio.toFixed(4) + ")";
    }

    if (
      !prefersReducedMotion &&
      mobileRailPulse &&
      typeof animatePulseFrom === "number" &&
      litIdx >= 0 &&
      animatePulseFrom !== litIdx
    ) {
      if (mobilePulseRaf) cancelAnimationFrame(mobilePulseRaf);
      var fromY = getMobileNodeY(Math.max(0, animatePulseFrom));
      var toY = getMobileNodeY(litIdx);
      var startTs = null;
      var dur = 320;
      function mTick(ts) {
        if (startTs === null) startTs = ts;
        var raw = Math.min(1, (ts - startTs) / dur);
        var eased = 1 - Math.pow(1 - raw, 3);
        var y = fromY + (toY - fromY) * eased - 4;
        mobileRailPulse.style.transform = "translateY(" + y.toFixed(1) + "px)";
        var alpha = raw < 0.1 ? raw / 0.1 : raw > 0.8 ? (1 - raw) / 0.2 : 1;
        mobileRailPulse.style.opacity = String(Math.max(0, alpha));
        if (raw < 1) {
          mobilePulseRaf = requestAnimationFrame(mTick);
        } else {
          mobileRailPulse.style.opacity = "0";
        }
      }
      mobilePulseRaf = requestAnimationFrame(mTick);
    }
  }

  function renderDesktopStage(idx) {
    if (!desktopStage || idx < 0 || idx >= stepItems.length) return;
    var sourcePanel = stepItems[idx].querySelector(".step-mobile-panel .step-detail-grid");
    if (!sourcePanel) return;
    desktopStage.innerHTML = "";
    var clone = sourcePanel.cloneNode(true);
    desktopStage.appendChild(clone);
  }

  function syncStepUI(options) {
    var opts = options || {};
    var isDesktop = desktopMQ.matches;

    // On desktop, always keep one step selected
    if (isDesktop && activeIndex < 0) {
      activeIndex = 0;
    }

    stepItems.forEach(function (item, idx) {
      var trigger = triggers[idx];
      var isOpen = idx === activeIndex;
      var isLit = activeIndex >= 0 && idx <= activeIndex;

      item.classList.toggle("is-open", isOpen);
      item.classList.toggle("is-lit", isLit);

      trigger.setAttribute("aria-expanded", String(isOpen));
      trigger.setAttribute("aria-selected", String(isOpen));
      if (isDesktop) {
        trigger.setAttribute("tabindex", isOpen ? "0" : "-1");
      } else {
        trigger.setAttribute("tabindex", "0");
      }
    });

    if (isDesktop) {
      if (desktopRailActive) {
        var frac = stepFraction(Math.max(0, activeIndex));
        desktopRailActive.style.strokeDashoffset = String((1000 * (1 - frac)).toFixed(1));
      }
      renderDesktopStage(activeIndex);
      if (opts.animate) {
        animateDesktopPulse(opts.fromIndex, activeIndex, 320);
        triggerNodeRing(activeIndex);
      }
    } else {
      // Wait one frame after accordion display toggles so positions reflect new layout
      requestAnimationFrame(function () {
        updateMobileRail(activeIndex, opts.animate ? opts.fromIndex : null);
      });
      if (opts.animate && activeIndex >= 0) {
        triggerNodeRing(activeIndex);
      }
      if (opts.announce && announcer) {
        if (activeIndex >= 0) {
          var label = triggers[activeIndex].querySelector(".step-label").textContent;
          var q = stepItems[activeIndex].querySelector(".detail-question-text").textContent;
          announcer.textContent = label + ". " + q;
        } else {
          announcer.textContent = "";
        }
      }
    }

    if (activeIndex >= 0) {
      lastLitIndex = activeIndex;
    }
  }

  triggers.forEach(function (trigger, idx) {
    trigger.addEventListener("click", function () {
      var prev = lastLitIndex;
      if (!desktopMQ.matches && activeIndex === idx) {
        // Mobile accordion: tapping the open step closes it
        activeIndex = -1;
        syncStepUI({ animate: true, fromIndex: prev, announce: true });
      } else {
        activeIndex = idx;
        syncStepUI({ animate: true, fromIndex: prev, announce: true });
      }
    });

    trigger.addEventListener("keydown", function (e) {
      var count = triggers.length;
      var target = null;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        target = (idx + 1) % count;
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        target = (idx - 1 + count) % count;
      } else if (e.key === "Home") {
        target = 0;
      } else if (e.key === "End") {
        target = count - 1;
      }

      if (target !== null) {
        e.preventDefault();
        var prev = lastLitIndex;
        activeIndex = target;
        syncStepUI({ animate: true, fromIndex: prev, announce: true });
        triggers[target].focus();
      }
    });
  });

  if (desktopMQ.addEventListener) {
    desktopMQ.addEventListener("change", function () {
      syncStepUI({ animate: false, announce: false });
    });
  } else if (desktopMQ.addListener) {
    desktopMQ.addListener(function () {
      syncStepUI({ animate: false, announce: false });
    });
  }

  window.addEventListener("resize", function () {
    if (!desktopMQ.matches) {
      updateMobileRail(activeIndex, null);
    }
  });

  // One-time intro sweep pulse through all six nodes when section first appears
  function runIntroSweep() {
    if (hasRunIntroSweep || prefersReducedMotion || !widget) return;
    hasRunIntroSweep = true;

    if (desktopMQ.matches && desktopRailActive && desktopRailPulse) {
      var totalMs = 960;
      var startTs = null;
      var lastRingIdx = -1;

      function dSweep(ts) {
        if (startTs === null) startTs = ts;
        var raw = Math.min(1, (ts - startTs) / totalMs);
        var x = RAIL_START_X + RAIL_LEN * raw;
        desktopRailPulse.setAttribute("cx", x.toFixed(1));
        var alpha = raw < 0.08 ? raw / 0.08 : raw > 0.88 ? (1 - raw) / 0.12 : 1;
        desktopRailPulse.style.opacity = String(Math.max(0, alpha));

        var currentIdx = Math.min(5, Math.floor(raw * 6));
        if (currentIdx !== lastRingIdx) {
          lastRingIdx = currentIdx;
          triggerNodeRing(currentIdx);
        }

        if (raw < 1) {
          requestAnimationFrame(dSweep);
        } else {
          desktopRailPulse.style.opacity = "0";
        }
      }
      requestAnimationFrame(dSweep);
    } else if (!desktopMQ.matches && mobileRailPulse) {
      var firstY = getMobileNodeY(0);
      var lastY = getMobileNodeY(stepItems.length - 1);
      var span = Math.max(1, lastY - firstY);
      var mTotal = 960;
      var mStart = null;
      var mLastRing = -1;

      function mSweep(ts) {
        if (mStart === null) mStart = ts;
        var raw = Math.min(1, (ts - mStart) / mTotal);
        var y = firstY + span * raw - 4;
        mobileRailPulse.style.transform = "translateY(" + y.toFixed(1) + "px)";
        var alpha = raw < 0.08 ? raw / 0.08 : raw > 0.88 ? (1 - raw) / 0.12 : 1;
        mobileRailPulse.style.opacity = String(Math.max(0, alpha));

        var currentIdx = Math.min(stepItems.length - 1, Math.floor(raw * stepItems.length));
        if (currentIdx !== mLastRing) {
          mLastRing = currentIdx;
          triggerNodeRing(currentIdx);
        }

        if (raw < 1) {
          requestAnimationFrame(mSweep);
        } else {
          mobileRailPulse.style.opacity = "0";
        }
      }
      requestAnimationFrame(mSweep);
    }
  }

  if (widget) {
    syncStepUI({ animate: false, announce: false });
    if ("IntersectionObserver" in window && !prefersReducedMotion) {
      var sweepObs = new IntersectionObserver(
        function (entries) {
          if (entries[0].isIntersecting) {
            window.setTimeout(runIntroSweep, 220);
            sweepObs.disconnect();
          }
        },
        { threshold: 0.25 }
      );
      sweepObs.observe(widget);
    }
  }

  /* -------------------------------------------------------------------------
     6. Career Path Scroll-Driven Signal Line
     ------------------------------------------------------------------------- */
  var careerTimeline = document.getElementById("career-timeline");
  var careerTrackBar = document.getElementById("career-track-bar");
  var careerDrawBar = document.getElementById("career-draw-bar");
  var careerItems = careerTimeline
    ? Array.prototype.slice.call(careerTimeline.querySelectorAll(".career-item"))
    : [];

  function getNodeOffsetY(node) {
    var y = node.offsetHeight / 2;
    var el = node;
    while (el && el !== careerTimeline) {
      y += el.offsetTop;
      el = el.offsetParent;
    }
    return y;
  }

  function updateCareerLine() {
    if (!careerTimeline || !careerTrackBar || !careerDrawBar || careerItems.length === 0) return;

    var firstNode = careerItems[0].querySelector(".career-node");
    var lastNode = careerItems[careerItems.length - 1].querySelector(".career-node");
    if (!firstNode || !lastNode) return;

    var startTop = getNodeOffsetY(firstNode);
    var endTop = getNodeOffsetY(lastNode);
    var span = Math.max(1, endTop - startTop);

    careerTrackBar.style.top = startTop.toFixed(1) + "px";
    careerTrackBar.style.height = span.toFixed(1) + "px";
    careerDrawBar.style.top = startTop.toFixed(1) + "px";
    careerDrawBar.style.height = span.toFixed(1) + "px";

    if (prefersReducedMotion) {
      careerDrawBar.style.transform = "scaleY(1)";
      careerItems.forEach(function (item) {
        item.classList.add("is-reached");
      });
      return;
    }

    var timelineRect = careerTimeline.getBoundingClientRect();
    var viewH = window.innerHeight;
    var readingY = viewH * 0.72;
    var firstAbsY = timelineRect.top + startTop;
    var progress = (readingY - firstAbsY) / span;
    var clamped = Math.max(0, Math.min(1, progress));

    // Guarantee full line lit when scrolled near the bottom of the page
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40) {
      clamped = 1;
    }

    careerDrawBar.style.transform = "scaleY(" + clamped.toFixed(4) + ")";

    // Light every node whose rest center is at or above the exact drawn line tip
    var tipLocalY = startTop + span * clamped + 2;
    careerItems.forEach(function (item) {
      var node = item.querySelector(".career-node");
      if (!node) return;
      var nodeLocalY = getNodeOffsetY(node);
      item.classList.toggle("is-reached", nodeLocalY <= tipLocalY || clamped >= 0.99);
    });
  }

  /* -------------------------------------------------------------------------
     7. Unified Scroll Handler (rAF throttled)
     ------------------------------------------------------------------------- */
  var scrollTicking = false;

  function onScrollFrame() {
    sweepPassedReveals();
    updateCareerLine();
    scrollTicking = false;
  }

  function requestScrollFrame() {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(onScrollFrame);
    }
  }

  window.addEventListener("scroll", requestScrollFrame, { passive: true });
  window.addEventListener("resize", requestScrollFrame, { passive: true });

  // Initial pass
  onScrollFrame();
})();
