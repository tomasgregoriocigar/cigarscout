/* TrustedCigar — verified-label expiry (Tomás' ruling, Dec 7, 2026).
 *
 * Each price row on a catalogue page carries its check date, its
 * shipped tier and its per-stick price as data attributes. A price
 * reads "Verified" only while its check date is within 14 days of
 * the visitor's date. Pages ship fail-safe: a Verified-tier row's
 * cell shows the bare date, and the headline, title, meta and lede
 * ship in the last-seen forms — the word "verified" appears only
 * where this script confirms a price is in-window at view time.
 * If this script cannot run, the page shows dates without
 * "verified". The script only ever demotes: it never promotes a
 * Last seen row and never changes a price.
 */
(function () {
  "use strict";
  var WIN_DAYS = 14;
  var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun",
             "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  function todayMs() {
    if (typeof window !== "undefined" && window.__TC_TODAY) {
      var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(window.__TC_TODAY);
      if (p) { return Date.UTC(+p[1], +p[2] - 1, +p[3]); }
    }
    var p2 = new Intl.DateTimeFormat("en-US", {timeZone: "America/New_York",
      year: "numeric", month: "2-digit", day: "2-digit"}).format(new Date()).split("/");
    return Date.UTC(+p2[2], +p2[0] - 1, +p2[1]);
  }

  function parseISO(s) {
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || "");
    if (!p) { return null; }
    return Date.UTC(+p[1], +p[2] - 1, +p[3]);
  }

  function fmtDate(ms) {
    var d = new Date(ms);
    return MON[d.getUTCMonth()] + " " + d.getUTCDate() + ", " +
           d.getUTCFullYear();
  }

  function money(v) {
    var s = Math.abs(v).toFixed(2).split(".");
    s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return (v < 0 ? "-$" : "$") + s.join(".");
  }

  function rangeStr(vals) {
    var lo = Math.min.apply(null, vals);
    var hi = Math.max.apply(null, vals);
    return lo === hi ? money(lo) : money(lo) + "–" + money(hi);
  }

  function rword(n) { return n === 1 ? "retailer" : "retailers"; }

  function run() {
    var table = document.querySelector("table.index[data-expiry]");
    if (!table) { return; }
    var rows = table.querySelectorAll("tr[data-checked]");
    if (!rows.length) { return; }
    var today = todayMs();
    var plan = [];
    var survivors = [];
    var latest = null;
    var i, tr, ms, rec;
    for (i = 0; i < rows.length; i++) {
      tr = rows[i];
      ms = parseISO(tr.getAttribute("data-checked"));
      var tds = tr.querySelectorAll("td");
      rec = {
        tier: tr.getAttribute("data-tier"),
        ps: parseFloat(tr.getAttribute("data-ps")),
        ms: ms,
        vendor: tds.length ? tds[0].textContent.replace(/\s+/g, " ").trim() : "",
        cell: tds.length >= 3 ? tds[2] : null,
        survives: false
      };
      if (ms !== null && (latest === null || ms > latest)) { latest = ms; }
      if (rec.tier === "verified" && ms !== null) {
        rec.survives = Math.round((today - ms) / 86400000) < WIN_DAYS;
      }
      plan.push(rec);
      if (rec.survives) { survivors.push(rec); }
    }
    for (i = 0; i < plan.length; i++) {
      rec = plan[i];
      if (rec.cell && rec.ms !== null && rec.tier === "verified") {
        rec.cell.textContent =
          fmtDate(rec.ms);
      }
    }
    if (table.getAttribute("data-headline") !== "priced") { return; }
    var nameEl = document.querySelector("h1");
    var name = nameEl ? nameEl.textContent.replace(/\s+/g, " ").trim()
      .replace(/(\d)(Th|St|Nd|Rd)\b/g, function (m, d, e) { return d + e.toLowerCase(); }) : "";
    if (!survivors.length) {
      /* Only old prices: the title names no price (Tomás, Dec 28, 2026). */
      if (name) { document.title = name + ": price and stores | TrustedCigar"; }
      return;
    }
    var rng = rangeStr(survivors.map(function (r) { return r.ps; }));
    var seen = {};
    survivors.forEach(function (r) { seen[r.vendor] = 1; });
    var vn = Object.keys(seen).length;
    var h1 = document.querySelector("h1");
    var full = h1 ? h1.textContent.replace(/\s+/g, " ").trim() : "";
    var rangeEl = document.querySelector(".price-range");
    if (rangeEl) { rangeEl.textContent = rng + " per stick"; }
    var lede = document.querySelector(".sub");
    if (lede) {
      lede.textContent =
        "TrustedCigar has checked this cigar's per-stick price at " +
        vn + " " + rword(vn) + ". Prices below are the latest checked " +
        "price per stick at each retailer — no estimates, no scraped " +
        "list prices.";
    }
    if (full) {
      /* Same words as the title the page ships with (titles.py). */
      document.title = name + " price: " + (rng.indexOf("–") < 0 ? rng : "from " + rng.split("–")[0]) +
        " a stick | TrustedCigar";
    }
    var meta = document.querySelector('meta[name="description"]');
    if (meta && full && latest !== null) {
      var cur = meta.getAttribute("content") || "";
      var mm = /(\. MSRP \$[0-9,]+\.[0-9]{2} per stick\.)/.exec(cur);
      meta.setAttribute("content",
        full + ": per-stick prices " + rng + " at " + vn +
        " " + rword(vn) + ", checked on each retailer's own page, " +
        "most recently " + fmtDate(latest) + (mm ? mm[1] : "") +
        " Compare the true cost — shipping and checkout fees change " +
        "the real per-stick price.");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", run);
  } else {
    run();
  }
})();
