(function () {
  "use strict";

  var themeToggle = document.getElementById("theme-toggle");
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
    }
  }

  applyTheme(currentTheme());

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var next = currentTheme() === "dark" ? "light" : "dark";
      applyTheme(next);
      try {
        localStorage.setItem("saiconnects-theme", next);
      } catch (e) {}
    });
  }

  var backgroundDisclosure = document.getElementById("path");
  if (backgroundDisclosure) {
    var backgroundSummary = backgroundDisclosure.querySelector("summary");
    if (backgroundSummary) {
      backgroundSummary.addEventListener("click", function (event) {
        if (reduceMotion || !backgroundDisclosure.open) return;
        event.preventDefault();
        if (backgroundDisclosure.classList.contains("is-closing")) return;
        backgroundDisclosure.classList.add("is-closing");
        window.setTimeout(function () {
          backgroundDisclosure.open = false;
          backgroundDisclosure.classList.remove("is-closing");
        }, 180);
      });
    }
  }

  var hashTargets = {
    "follow-one-update": "work",
    path: "path",
    "whats-next": "exploring",
    ai: "ai"
  };

  function scrollToTarget(target) {
    var header = document.querySelector(".site-header");
    var offset = (header ? header.offsetHeight : 64) + 16;
    var top = target.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo(0, Math.max(0, top));
  }

  function openHashTarget() {
    var hash = (window.location.hash || "").replace(/^#/, "");
    if (!hash) return;
    var targetId = hashTargets[hash] || hash;
    var target = document.getElementById(targetId);
    if (!target) return;
    if (target.tagName === "DETAILS") target.open = true;
    if (hashTargets[hash]) {
      window.requestAnimationFrame(function () {
        scrollToTarget(target);
      });
    }
  }

  openHashTarget();
  window.addEventListener("hashchange", openHashTarget);
  window.addEventListener("load", openHashTarget);

  var heroHeading = document.getElementById("hero-heading");
  var signalTimer = null;

  function playSignal() {
    if (!heroHeading || reduceMotion) return;
    heroHeading.classList.remove("is-signaling");
    void heroHeading.offsetWidth;
    heroHeading.classList.add("is-signaling");
  }

  function scheduleSignal() {
    if (!heroHeading || reduceMotion) return;
    if (signalTimer) window.clearTimeout(signalTimer);
    signalTimer = window.setTimeout(playSignal, 400);
  }

  if (heroHeading && !reduceMotion) {
    if (document.readyState === "complete") scheduleSignal();
    else window.addEventListener("load", scheduleSignal);
    heroHeading.addEventListener("mouseenter", playSignal);
  }

  var numberReveals = Array.prototype.slice.call(document.querySelectorAll(".number-reveal"));
  var numbersSection = document.querySelector(".numbers-section");
  var numbersPlayed = false;

  function finishReveal(el) {
    if (!el) return;
    el.classList.remove("is-revealing");
    el.classList.add("is-revealed");
  }

  function playNumbers() {
    if (numbersPlayed || !numbersSection) return;
    numbersPlayed = true;
    numberReveals.forEach(function (el) {
      if (reduceMotion) {
        finishReveal(el);
        return;
      }
      el.classList.add("is-revealing");
      el.addEventListener("animationend", function onRevealEnd(event) {
        if (event.target !== el) return;
        el.removeEventListener("animationend", onRevealEnd);
        finishReveal(el);
      });
      window.setTimeout(function () { finishReveal(el); }, 1000);
    });
  }

  var fleet = document.getElementById("fleet-trucks");
  var fleetLabel = document.getElementById("fleet-label");
  var fleetPlayed = false;

  function playFleet() {
    if (fleetPlayed || !fleet) return;
    fleetPlayed = true;
    var trucks = fleet.querySelectorAll(".fleet-truck");
    if (reduceMotion) {
      trucks.forEach(function (truck) { truck.classList.add("is-lit"); });
      if (fleetLabel) fleetLabel.classList.add("is-visible");
      return;
    }
    trucks[0].classList.add("is-lit");
    trucks[1].classList.add("is-lit");
    if (fleetLabel) fleetLabel.classList.add("is-visible");
    window.setTimeout(function () {
      if (fleetLabel) fleetLabel.classList.remove("is-visible");
      for (var i = 2; i < trucks.length; i++) {
        (function (index) {
          window.setTimeout(function () {
            trucks[index].classList.add("is-lit");
          }, (index - 2) * 40);
        })(i);
      }
    }, 900);
  }

  var badges = Array.prototype.slice.call(document.querySelectorAll(".badge"));
  var badgesPlayed = false;

  function playBadges() {
    if (badgesPlayed) return;
    badgesPlayed = true;
    badges.forEach(function (badge, index) {
      if (reduceMotion) return;
      badge.style.animationDelay = index * 80 + "ms";
      badge.classList.add("is-swinging");
    });
  }

  var opinions = Array.prototype.slice.call(document.querySelectorAll(".opinion"));

  function updateThinking() {
    var mid = window.innerHeight / 2;
    opinions.forEach(function (opinion) {
      var rect = opinion.getBoundingClientRect();
      var center = rect.top + rect.height / 2;
      if (reduceMotion || Math.abs(center - mid) < window.innerHeight * 0.28 || center < mid) {
        opinion.classList.add("is-active");
      }
    });
  }

  function inView(el, ratio) {
    if (!el) return false;
    var rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight * (ratio || 0.85) && rect.bottom > 0;
  }

  function onScroll() {
    if (inView(numbersSection, 0.8)) playNumbers();
    if (inView(document.getElementById("fleet"), 0.85)) playFleet();
    if (inView(document.getElementById("badge-carousel"), 0.8)) playBadges();
    updateThinking();
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  var track = document.getElementById("badge-track");
  var prevBtn = document.getElementById("badge-prev");
  var nextBtn = document.getElementById("badge-next");
  var countLabel = document.getElementById("badge-count");

  function badgeStep() {
    if (!track || !badges.length) return track ? track.clientWidth : 0;
    var style = window.getComputedStyle(track);
    var gap = parseFloat(style.columnGap || style.gap) || 0;
    return badges[0].getBoundingClientRect().width + gap;
  }

  function currentBadgeIndex() {
    if (!track || !badges.length) return 0;
    var step = badgeStep() || 1;
    return Math.max(0, Math.min(badges.length - 1, Math.round(track.scrollLeft / step)));
  }

  function updateCarousel() {
    if (!track) return;
    var index = currentBadgeIndex();
    if (countLabel) countLabel.textContent = index + 1 + " / " + badges.length;
    var maxScroll = track.scrollWidth - track.clientWidth - 2;
    if (prevBtn) prevBtn.disabled = track.scrollLeft <= 2;
    if (nextBtn) nextBtn.disabled = track.scrollLeft >= maxScroll;
  }

  function scrollToBadge(index) {
    if (!track) return;
    var next = Math.max(0, Math.min(badges.length - 1, index));
    track.scrollTo({ left: next * badgeStep(), behavior: reduceMotion ? "auto" : "smooth" });
  }

  if (prevBtn) prevBtn.addEventListener("click", function () { scrollToBadge(currentBadgeIndex() - 1); });
  if (nextBtn) nextBtn.addEventListener("click", function () { scrollToBadge(currentBadgeIndex() + 1); });
  if (track) {
    track.addEventListener("scroll", updateCarousel, { passive: true });
    track.addEventListener("keydown", function (event) {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        scrollToBadge(currentBadgeIndex() + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        scrollToBadge(currentBadgeIndex() - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        scrollToBadge(0);
      } else if (event.key === "End") {
        event.preventDefault();
        scrollToBadge(badges.length - 1);
      }
    });
  }
  window.addEventListener("resize", updateCarousel);
  updateCarousel();
})();
