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
