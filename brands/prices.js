/* Brand pages: each cigar's price is read from that cigar's own page when its row scrolls
   into view, so a brand page never holds a price of its own. Needs feed-photos.js (tcRecent, tcDay). */
(function () {
  "use strict";
  var LIMIT = 6, busy = 0, queue = [];
  function best(html) {
    var doc = new DOMParser().parseFromString(html, "text/html"), out = [];
    [].forEach.call(doc.querySelectorAll("table.index tbody tr"), function (r, i) {
      if (r.cells.length < 3) { return; }
      var ps = parseFloat(r.getAttribute("data-ps")), iso = r.getAttribute("data-checked"), tier = r.getAttribute("data-tier");
      if (!(ps > 0) || !iso) {   /* older pages carry no data attributes: read the cells */
        var p = /\$([\d,]+\.\d\d)/.exec(r.cells[1].textContent), d = /([A-Z][a-z]{2}) (\d+), (\d{4})/.exec(r.cells[2].textContent);
        if (!p || !d) { return; }
        ps = parseFloat(p[1].replace(/,/g, ""));
        iso = d[3] + "-" + ("0" + ("JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(d[1]) / 3 + 1)).slice(-2) + "-" + ("0" + d[2]).slice(-2);
        tier = /^\s*Last seen/.test(r.cells[2].textContent) ? "lastseen" : "verified";
      }
      out.push({ at: i, ps: ps, iso: iso, shop: r.cells[0].textContent.trim(), held: tier === "held", isNew: window.tcRecent(iso, tier) });
    });
    out.sort(function (a, b) { return (b.isNew - a.isNew) || (a.held - b.held) || (a.ps - b.ps) || (a.at - b.at); });
    return out[0];
  }
  function show(li, x) {
    var s = li.querySelector(".pr"), m = document.createElement("small");
    if (!x) { return; }
    s.textContent = "$" + (Math.floor(x.ps * 100 + 0.5 + 1e-9) / 100).toFixed(2);
    m.textContent = x.shop + " · " + window.tcDay(x.iso); s.appendChild(m);
    s.className = x.isNew ? "pr" : "pr old";
  }
  function next() {
    while (busy < LIMIT && queue.length) {
      (function (li) {
        busy++;
        fetch(li.getAttribute("data-from")).then(function (r) { if (!r.ok) { throw new Error(r.status); } return r.text(); })
          .then(function (t) { show(li, best(t)); }).catch(function () {}).then(function () { busy--; next(); });
      })(queue.shift());
    }
  }
  function run() {
    var rows = [].slice.call(document.querySelectorAll("li[data-from]"));
    if (!("IntersectionObserver" in window)) { queue = rows.slice(0, 40); next(); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); queue.push(e.target); } });
      next();
    }, { rootMargin: "200px 0px" });
    rows.forEach(function (li) { io.observe(li); });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", run); } else { run(); }
})();
