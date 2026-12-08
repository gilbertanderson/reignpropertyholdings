// Dark mode: three states — system (default, no stored preference), or an
// explicit light/dark override. Persisted in localStorage; the CSS handles
// system via `@media (prefers-color-scheme)` on its own, so this file's job
// is only to (a) apply an explicit override before first paint, avoiding a
// flash of the wrong theme, and (b) drive the theme toggles.
//
// Split from main.js because that script is `defer`red — it runs after the
// page has already painted, which is too late to prevent the flash. This
// file is loaded synchronously in <head>, before <body>, and must stay tiny.

(function () {
  var STORAGE_KEY = "theme";
  var root = document.documentElement;

  function stored() {
    try {
      var value = window.localStorage.getItem(STORAGE_KEY);
      return value === "light" || value === "dark" ? value : null;
    } catch (err) {
      // Private browsing / disabled storage: fall back to system, silently.
      return null;
    }
  }

  function apply(theme) {
    if (theme) {
      root.setAttribute("data-theme", theme);
    } else {
      root.removeAttribute("data-theme");
    }
  }

  // Runs synchronously, before <body> — this is the line that prevents the
  // flash. Everything else in this file can safely wait for DOMContentLoaded.
  // Pages built with the switch turned off say so with data-theme-auto: follow
  // the system setting and drop any override a visitor saved earlier.
  // The rebuilt toggle ([data-theme-flip]): one click listener on the
  // document, bound now, before <body> exists, so it can't miss its button.
  // Its icon and knob are drawn by CSS from data-theme / the system setting.
  function shownTheme() {
    var value = stored();
    if (value) return value;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  function syncFlips() {
    var dark = shownTheme() === "dark";
    var flips = document.querySelectorAll("[data-theme-flip]");
    for (var i = 0; i < flips.length; i++) {
      flips[i].setAttribute("aria-pressed", dark ? "true" : "false");
      flips[i].setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
    }
  }
  document.addEventListener("click", function (event) {
    var target = event.target;
    var flip = target && target.closest ? target.closest("[data-theme-flip]") : null;
    if (!flip) return;
    var next = shownTheme() === "dark" ? "light" : "dark";
    try { window.localStorage.setItem(STORAGE_KEY, next); } catch (err) {}
    apply(next);
    syncFlips();
  });
  document.addEventListener("DOMContentLoaded", syncFlips);

  if (root.hasAttribute("data-theme-auto")) {
    apply(null);
    return;
  }
  apply(stored());

  // Run once the DOM is parsed. If this script ever runs late (deferred, or
  // re-ordered by an optimizer), DOMContentLoaded has already fired and a
  // plain listener would never bind the toggles, so check readyState too.
  function whenReady(fn) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", fn);
    } else {
      fn();
    }
  }

  whenReady(function () {
    var toggles = document.querySelectorAll("[data-theme-toggle]");
    if (!toggles.length) return;
    var media = window.matchMedia
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

    function current() {
      return stored() || "system";
    }
    function effective() {
      var value = stored();
      if (value) return value;
      return media && media.matches ? "dark" : "light";
    }
    function save(next) {
      try {
        if (next === "system") {
          window.localStorage.removeItem(STORAGE_KEY);
        } else {
          window.localStorage.setItem(STORAGE_KEY, next);
        }
      } catch (err) {
        // Storage unavailable: theme still applies for this load via apply()
        // below, it just won't persist across page views.
      }
      apply(next === "system" ? null : next);
    }

    // Two kinds of toggle:
    // - [data-theme-switch]: a sun/moon icon button, as on gilbertanderson.com.
    //   It flips between light and dark from whatever is showing now.
    // - otherwise: the older footer toggle that cycles system -> light -> dark.
    var ORDER = ["system", "light", "dark"];
    var COPY = {
      system: { icon: "🖥️", text: "Theme: System" },
      light: { icon: "☀️", text: "Theme: Light" },
      dark: { icon: "🌙", text: "Theme: Dark" },
    };

    function render() {
      Array.prototype.forEach.call(toggles, function (toggle) {
        var label = toggle.querySelector("[data-theme-toggle-label]");
        if (toggle.hasAttribute("data-theme-switch")) {
          var shown = effective();
          var text = shown === "dark" ? "Switch to light mode" : "Switch to dark mode";
          toggle.setAttribute("data-theme-state", shown);
          toggle.setAttribute("aria-label", text);
          if (label) label.textContent = text;
          return;
        }
        var state = current();
        var copy = COPY[state];
        var icon = toggle.querySelector(".theme-toggle-icon");
        toggle.setAttribute("data-theme-state", state);
        toggle.setAttribute(
          "aria-label",
          copy.text + ". Click to change the site's color theme."
        );
        if (icon) icon.textContent = copy.icon;
        if (label) {
          label.textContent = copy.text;
        } else {
          toggle.textContent = copy.icon + " " + copy.text;
        }
      });
    }

    Array.prototype.forEach.call(toggles, function (toggle) {
      toggle.addEventListener("click", function () {
        if (toggle.hasAttribute("data-theme-switch")) {
          save(effective() === "dark" ? "light" : "dark");
        } else {
          save(ORDER[(ORDER.indexOf(current()) + 1) % ORDER.length]);
        }
        render();
      });
    });

    // Another tab changing the theme, or (for "system") the OS theme itself
    // changing while this page is open.
    window.addEventListener("storage", function (event) {
      if (event.key === STORAGE_KEY) render();
    });
    if (media && media.addEventListener) {
      media.addEventListener("change", function () {
        if (current() === "system") render();
      });
    }

    render();
  });
})();
