(function () {
  "use strict";

  var themeToggle = document.getElementById("theme-toggle");
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light";
  }

  function applyTheme(theme, persist) {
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
    if (persist) {
      try {
        localStorage.setItem("saiconnects-theme", next);
      } catch (e) {}
    }
  }

  applyTheme(currentTheme(), false);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      applyTheme(currentTheme() === "dark" ? "light" : "dark", true);
    });
  }

  var hashTargets = {
    "follow-one-update": "follow-one-update",
    path: "path",
    ai: "ai",
    "whats-next": "whats-next"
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

    if (target.tagName === "DETAILS") {
      target.open = true;
    }

    if (hashTargets[hash] || target.tagName === "DETAILS") {
      window.requestAnimationFrame(function () {
        scrollToTarget(target);
      });
    }
  }

  openHashTarget();
  window.addEventListener("hashchange", openHashTarget);
  window.addEventListener("load", openHashTarget);
})();
