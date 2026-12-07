// Apply page: the "get ready" checklist and the optional TurboTenant extras.
// Both are progressive enhancement; the page works fully without this file.
(function () {
  var KEY = "apply-ready";

  // Checklist: ticks are kept on this device only, never sent anywhere.
  var list = document.querySelector("[data-ready-list]");
  var status = document.querySelector("[data-ready-status]");
  if (list) {
    var boxes = Array.prototype.slice.call(list.querySelectorAll("input[type=checkbox]"));
    var saved = [];
    try { saved = JSON.parse(window.localStorage.getItem(KEY) || "[]"); } catch (err) { saved = []; }
    boxes.forEach(function (box) { box.checked = saved.indexOf(box.value) !== -1; });

    var update = function () {
      var done = boxes.filter(function (b) { return b.checked; });
      try { window.localStorage.setItem(KEY, JSON.stringify(done.map(function (b) { return b.value; }))); } catch (err) {}
      if (status) {
        status.textContent = done.length === boxes.length
          ? "You're ready. Pick your home above and start the application."
          : done.length + " of " + boxes.length + " ready";
      }
    };
    list.addEventListener("change", update);
    update();
  }

  // TurboTenant extras, each switched on by a Pages environment variable.
  if (!window.fetch) return;
  fetch("/api/turbotenant", { headers: { Accept: "application/json" } })
    .then(function (res) { return res.ok ? res.json() : null; })
    .then(function (cfg) {
      if (!cfg) return;
      var extras = document.querySelector("[data-tt-extras]");
      ["showings", "prescreen"].forEach(function (name) {
        var a = document.querySelector('[data-tt-link="' + name + '"]');
        if (a && typeof cfg[name] === "string" && cfg[name].indexOf("https://") === 0) {
          a.href = cfg[name];
          a.hidden = false;
          if (extras) extras.hidden = false;
        }
      });
      var box = document.querySelector("[data-tt-embed]");
      if (box && typeof cfg.embed === "string" && cfg.embed.indexOf("https://rental.turbotenant.com/") === 0) {
        var frame = document.createElement("iframe");
        frame.src = cfg.embed;
        frame.title = "Homes listed on TurboTenant";
        frame.loading = "lazy";
        frame.referrerPolicy = "strict-origin-when-cross-origin";
        box.appendChild(frame);
        box.hidden = false;
      }
    })
    .catch(function () { /* extras stay hidden */ });
})();
