/* Ask articles: prices come from the cigar's own page when the article opens, so they
   stay the same as that page. If that fails, the prices written in the article stay up,
   each with the day it was read. Needs feed-photos.js (tcRecent, tcDay, tcTrack). */
(function () {
  "use strict";
  /* Older cigar pages carry no data attributes: the price, date and state are read from the cells. */
  function fill(x) {
    if (x.getAttribute("data-ps") || x.cells.length < 4) { return x; }
    var p = /\$([\d,]+\.\d\d)/.exec(x.cells[1].textContent), d = /([A-Z][a-z]{2}) (\d+), (\d{4})/.exec(x.cells[2].textContent);
    if (!p || !d) { return x; }
    var m = "JanFebMarAprMayJunJulAugSepOctNovDec".indexOf(d[1]) / 3 + 1;
    x.setAttribute("data-ps", p[1].replace(/,/g, "")); x.setAttribute("data-checked", d[3] + "-" + ("0" + m).slice(-2) + "-" + ("0" + d[2]).slice(-2));
    x.setAttribute("data-tier", /^\s*Last seen/.test(x.cells[2].textContent) ? "lastseen" : "verified");
    return x;
  }
  function rowsOf(doc) {
    var r = [].slice.call(doc.querySelectorAll("table.index tr")).map(fill).filter(function (x) {
      return x.getAttribute("data-ps") && x.getAttribute("data-tier") !== "held" && x.cells.length > 3;
    }).map(function (x, i) {
      var per = x.querySelector(".per"), a = x.querySelector("a[href]"), shop = x.cells[0].textContent.trim();
      return { at: i, shop: shop, ps: +x.getAttribute("data-ps"), iso: x.getAttribute("data-checked"),
        pack: per ? per.textContent.replace(/^per stick\s*·?\s*/, "").trim() : "",
        url: a ? window.tcTrack(a.getAttribute("href")) : "", isNew: window.tcRecent(x.getAttribute("data-checked"), x.getAttribute("data-tier")) };
    });
    r.sort(function (a, b) { return (b.isNew - a.isNew) || (a.ps - b.ps) || (a.at - b.at); });
    return r;
  }
  function cash(v) { return "$" + (Math.floor(v * 100 + 0.5 + 1e-9) / 100).toFixed(2); }
  function packWords(p) {
    var n = (p.match(/\d+/g) || []), k = n.length ? n[n.length - 1] : "";
    if (/box\s*-\s*\d+ total/i.test(p) || /box of/i.test(p)) { return "box of " + n[0]; }
    if (/bundle|mazo|25 cigars/i.test(p)) { return "bundle of " + n[0]; }
    if (/single/i.test(p)) { return "single"; }
    if (/pack/i.test(p) && k) { return n[0] + "-pack"; }
    return p.length < 24 ? p.toLowerCase() : "";
  }
  function cell(tr, text, cls) { var d = document.createElement("td"); if (cls) { d.className = cls; } d.textContent = text; tr.appendChild(d); return d; }
  function line(tr, first, r, linkText, href, paid) {
    while (tr.firstChild) { tr.removeChild(tr.firstChild); }
    cell(tr, first);
    var p = cell(tr, cash(r.ps), "price"), s = document.createElement("span"), w = packWords(r.pack);
    s.className = "per"; s.textContent = "per stick" + (w ? " · " + w : ""); p.appendChild(s);
    cell(tr, window.tcPriceDay(r.iso), r.isNew ? "ok" : "");
    var l = cell(tr, ""), a = document.createElement("a");
    if (href) { a.href = href; a.textContent = linkText; if (paid) { a.rel = "nofollow sponsored"; } l.appendChild(a); }
    tr.className = r.isNew ? "" : "old";
  }
  function get(url) {
    return fetch(url).then(function (x) { if (!x.ok) { throw new Error(x.status); } return x.text(); })
      .then(function (t) { return rowsOf(new DOMParser().parseFromString(t, "text/html")); });
  }
  function run() {
    [].forEach.call(document.querySelectorAll("tbody[data-from]"), function (b) {
      get(b.getAttribute("data-from")).then(function (r) {
        if (!r.length) { return; }
        b.textContent = "";
        r.forEach(function (x) { var tr = document.createElement("tr"); line(tr, x.shop, x, "See it at " + x.shop, x.url, true); b.appendChild(tr); });
        if (r[0].isNew) { b.rows[0].className = "low"; }
        var s = document.querySelector("[data-lowest]"), w = packWords(r[0].pack);
        if (s) { s.textContent = "The lowest " + (r[0].isNew ? "recent " : "") + "price we have is " + cash(r[0].ps) + " a stick at " + r[0].shop + (w ? " (" + w + ")" : "") + ", price date " + window.tcDay(r[0].iso) + "."; }
      }).catch(function () {});
    });
    [].forEach.call(document.querySelectorAll("tr[data-from]"), function (tr) {
      var u = tr.getAttribute("data-from"), name = tr.cells[0].textContent;
      get(u).then(function (r) { if (r.length) { line(tr, name, r[0], "See every price", u, false); tr.cells[1].lastChild.textContent += " · " + r[0].shop; } }).catch(function () {});
    });
  }
  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", run); } else { run(); }
})();
