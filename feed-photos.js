/* feed-photos.js — THE SINGLE SWITCH for Famous feed photos site-wide.
   Tomás' rulings, Dec 2, 2026: every catalogue page and the scanner
   page load this one file. FAIL-CLOSED design: catalogue pages hide
   feed photos in their own stylesheet (img.tc-feed-photo starts
   display:none) and this file, when the switch is ON, injects the
   rule that reveals them. If this file is missing, fails to load, or
   the switch is off, no photo is revealed — and the scanner renderer
   builds no photo element at all unless the flag reads exactly true.
   To turn ALL feed photos off at once, set TC_FEED_PHOTOS_ENABLED to
   false here — nothing else changes. Photos themselves are hotlinked
   from Famous's host by their feed links, unaltered, and are never
   hosted by TrustedCigar. */
window.TC_FEED_PHOTOS_ENABLED = true;
if (window.TC_FEED_PHOTOS_ENABLED) {
  var tcFeedPhotoStyle = document.createElement("style");
  tcFeedPhotoStyle.textContent = "img.tc-feed-photo{display:inline-block!important}";
  document.head.appendChild(tcFeedPhotoStyle);
}

/* Commission links (Dec 23, 2026). A retailer whose programme TrustedCigar has joined on Awin
   gets its Awin tracking link; the visitor lands on the same product page. Only the address of
   the click changes, never the price, the order or which retailers show. To stop, empty the list.
   Famous links already carry CJ tracking in the data and are left as they are. */
window.TC_AWIN = { "gothamcigars.com": "91119", "cigarsdirect.com": "131663" };
window.tcTrack = function (u) {
  var m = /^https?:\/\/(?:www\.)?([^\/?#]+)/i.exec(u || "");
  var id = m && window.TC_AWIN[m[1].toLowerCase()];
  return id ? "https://www.awin1.com/cread.php?awinmid=" + id + "&awinaffid=3185210&ued=" + encodeURIComponent(u) : u;
};

/* Pack size beside a price. The build's own wording (pack_label) wins. Without it the size alone is
   stated, because the data does not say whether 20 cigars are a box or a bundle. */
window.tcPack = function (p) {
  if (p.pack_label) { return String(p.pack_label); }
  var n = +p.pack_size;
  return !n ? "" : n === 1 ? "Single" : n < 10 ? n + "-pack" : n + " cigars";
};

/* One date rule everywhere (Dec 23, 2026). A price shows the day it was read, and nothing else: no "Verified",
   no "Last seen". Prices read in the last 14 days come first, cheapest at the top; older ones follow in gray. */
window.tcDay = function (iso) {
  var p = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!p) { return ""; }
  var y = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", year: "numeric" }).format(new Date());
  return ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][p[2] - 1] + " " + (+p[3]) + (p[1] === y ? "" : ", " + p[1]);
};
window.tcRecent = function (iso, tier) {
  var p = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!p || tier !== "verified") { return false; }
  var q = (window.__TC_TODAY || new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())).split("-");
  return Math.round((Date.UTC(+q[0], q[1] - 1, +q[2]) - Date.UTC(+p[1], p[2] - 1, +p[3])) / 864e5) < 14;
};

/* Cigar page look (Dec 23, 2026). Generated pages are not touched: this gives them the same
   header links as every other page, a white browser bar, plain dates, recent prices first and the
   Lowest pill. It never changes a price, a date or a link. */
if (/\/cigars\//.test(location.pathname)) {
  document.addEventListener("DOMContentLoaded", function () {
    var t = document.querySelector('meta[name="theme-color"]'); if (t) { t.content = "#ffffff"; }
    var n = document.querySelector("header.site nav.main");
    if (n) { n.innerHTML = '<a href="/scanner/">Scan</a><a href="/ask/">Ask</a><a href="/brands/">Brands</a>'; }
    var w = document.querySelector("header.site .name");
    if (w) { w.innerHTML = '<a href="/" style="color:inherit;text-decoration:none">TrustedCigar</a>'; }
    [].forEach.call(document.querySelectorAll("table.index td a[href]"), function (a) {
      var t = window.tcTrack(a.href);
      if (t !== a.href) { a.href = t; a.rel = "nofollow sponsored"; }
    });
    setTimeout(function () { /* after verified-expiry.js, which this replaces on screen */
      var rows = [].slice.call(document.querySelectorAll("table.index tr")).filter(function (r) { return r.cells.length > 2 && r.cells[0].tagName === "TD"; }), old = 0;
      if (!rows.length || !rows.some(function (r) { return /\$\d/.test(r.cells[1].textContent); })) { return; }
      rows.forEach(function (r, i) {
        var iso = r.getAttribute("data-checked"), d = r.cells[2];
        r.tcNew = window.tcRecent(iso, r.getAttribute("data-tier")); r.tcAt = i;
        d.textContent = iso ? window.tcDay(iso) : d.textContent.replace(/^\s*(Verified|Last seen)\s+/, "");
        d.className = r.tcNew ? "ok" : ""; r.className = r.tcNew ? "" : "old"; if (!r.tcNew) { old++; }
      });
      if (rows[0].getAttribute("data-ps")) {
        rows.sort(function (a, b) { return (b.tcNew - a.tcNew) || (a.getAttribute("data-ps") - b.getAttribute("data-ps")) || (a.tcAt - b.tcAt); });
        rows.forEach(function (r) { r.parentNode.appendChild(r); });
        if (rows[0].tcNew) { rows[0].className = "low"; }
      }
      var s = document.querySelector("p.sub"); if (s && /price per stick at each/.test(s.textContent)) { s.textContent = "The latest price per stick we have from each store, with the day we read it."; }
      [].forEach.call(document.querySelectorAll("p.ev"), function (e) {
        if (/reads Verified|Last seen/.test(e.textContent)) { e.textContent = "Every price comes from the store's own page or price file, on the day shown." + (old && old < rows.length ? " Gray prices are older or may have changed." : ""); }
      });
    }, 0);
  });
}
