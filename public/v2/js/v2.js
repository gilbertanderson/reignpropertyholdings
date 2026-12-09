// Design v2 enhancements. Progressive only: every page works without this file.
(function () {
  // Headline: wrap each word so it can rise in, as on gilbertanderson.com.
  // The h1 keeps its plain text for screen readers via aria-label.
  var headline = document.querySelector("[data-headline]");
  if (headline && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    headline.setAttribute("aria-label", headline.textContent.replace(/\s+/g, " ").trim());
    var i = 0;
    var wrap = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (child) {
        if (child.nodeType === 3) {
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var outer = document.createElement("span");
            outer.className = "w";
            outer.setAttribute("aria-hidden", "true");
            var inner = document.createElement("span");
            inner.textContent = part;
            inner.style.animationDelay = 150 + i++ * 60 + "ms";
            outer.appendChild(inner);
            frag.appendChild(outer);
          });
          node.replaceChild(frag, child);
        } else if (child.nodeType === 1) {
          wrap(child);
        }
      });
    };
    wrap(headline);
  }

  // Apply: highlight the step in view on the step rail.
  var links = Array.prototype.slice.call(document.querySelectorAll("[data-step-link]"));
  if (links.length && "IntersectionObserver" in window) {
    var byId = {};
    links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });
    var setActive = function (id) {
      links.forEach(function (a) {
        var on = a === byId[id];
        a.classList.toggle("is-active", on);
        if (on) a.setAttribute("aria-current", "step"); else a.removeAttribute("aria-current");
      });
    };
    setActive(links[0].getAttribute("href").slice(1));
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: "-30% 0px -60% 0px" });
    Object.keys(byId).forEach(function (id) {
      var el = document.getElementById(id);
      if (el) observer.observe(el);
    });
  }
})();

// Home hero 3D logo: lean toward the pointer, like the blocks on
// gilbertanderson.com. The turn itself is a CSS animation.
(function () {
  var tilt = document.querySelector("[data-logo3d-tilt]");
  if (!tilt || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!window.matchMedia("(pointer: fine)").matches) return;
  var frame = 0;
  window.addEventListener("pointermove", function (e) {
    if (frame) return;
    frame = requestAnimationFrame(function () {
      frame = 0;
      var x = e.clientX / window.innerWidth - 0.5;
      var y = e.clientY / window.innerHeight - 0.5;
      tilt.style.setProperty("--lean-y", (x * 24).toFixed(2) + "deg");
      tilt.style.setProperty("--lean-x", (-y * 14).toFixed(2) + "deg");
    });
  }, { passive: true });
})();

// Home / property hover: blue the header R + Reign (same as brand hover).
// On the home hero, also turn the 3D crown into the blue R. A click (or tap)
// on the 3D logo pins that turn until the next click.
(function () {
  var root = document.documentElement;
  var logo = document.querySelector("[data-logo3d]");
  // Reduced motion keeps hover and click; the CSS makes the change instant.
  var pinned = false;
  // any-hover, not hover: a touchscreen laptop reports its touch screen as
  // the primary pointer, but its mouse or trackpad can still hover.
  var hover = window.matchMedia("(any-hover: hover)").matches;

  var blueTargets = [];
  var blueLabel = /^(Browse homes)$/;
  document.querySelectorAll(".headline .hl, .now-leasing, .card").forEach(function (el) {
    if (el.classList.contains("hl") && !el.hasAttribute("tabindex")) {
      el.setAttribute("tabindex", "0");
    }
    blueTargets.push(el);
  });
  document.querySelectorAll("a.btn, button.btn").forEach(function (el) {
    var label = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (blueLabel.test(label)) blueTargets.push(el);
  });
  var syncBlue = function () {
    var active = document.activeElement;
    var on = blueTargets.some(function (el) {
      return el.matches(":hover") || el === active || (active && el.contains(active));
    });
    root.classList.toggle("is-logo-blue", on);
    if (logo) {
      if (on) logo.classList.add("is-r");
      else if (!pinned) logo.classList.remove("is-r");
    }
  };
  var blueOn = function () { syncBlue(); };
  var blueOff = function () { requestAnimationFrame(syncBlue); };
  if (hover && blueTargets.length) {
    blueTargets.forEach(function (el) {
      el.addEventListener("mouseenter", blueOn);
      el.addEventListener("mouseleave", blueOff);
      el.addEventListener("focusin", blueOn);
      el.addEventListener("focusout", blueOff);
    });
  }

  if (logo) {
    if (hover) logo.classList.add("is-hover-mode");
    logo.style.cursor = "pointer";
    logo.addEventListener("click", function () {
      logo.classList.add("is-hover-mode");
      pinned = !pinned;
      logo.classList.toggle("is-r", pinned);
    });
  }

  // New Orleans, apply/book CTAs: warm the header mark, Reign, and hero 3D logo.
  var warmLabel = /^(How applying works|Book|See the home)$/;
  var syncWarm = function () {
    var active = document.activeElement;
    var on = warmTargets.some(function (el) {
      return el.matches(":hover") || el === active || (active && el.contains(active));
    });
    root.classList.toggle("is-logo-warm", on);
  };
  var warmOn = function () { syncWarm(); };
  var warmOff = function () { requestAnimationFrame(syncWarm); };
  var warmTargets = [];
  document.querySelectorAll(".headline .hl-warm").forEach(function (el) {
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "0");
    warmTargets.push(el);
  });
  document.querySelectorAll("a.btn, button.btn").forEach(function (el) {
    var label = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (warmLabel.test(label)) warmTargets.push(el);
  });
  warmTargets.forEach(function (el) {
    el.addEventListener("mouseenter", warmOn);
    el.addEventListener("mouseleave", warmOff);
    el.addEventListener("focusin", warmOn);
    el.addEventListener("focusout", warmOff);
  });
})();
