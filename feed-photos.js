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
window.TC_AWIN = { "gothamcigars.com": "91119" };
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

/* Cigar page look (Dec 23, 2026). Generated pages are not touched: this gives them the same
   header links as every other page, a white browser bar, green Verified dates and the Lowest
   pill. It never changes a price, a date, a link or the row order. */
if (/\/cigars\//.test(location.pathname)) {
  document.addEventListener("DOMContentLoaded", function () {
    var t = document.querySelector('meta[name="theme-color"]'); if (t) { t.content = "#ffffff"; }
    var n = document.querySelector("header.site nav.main");
    if (n) { n.innerHTML = '<a href="/scanner/">Scan</a><a href="/ask/">Ask</a><a href="/chart/">Chart</a>'; }
    var w = document.querySelector("header.site .name");
    if (w) { w.innerHTML = '<a href="/" style="color:inherit;text-decoration:none">TrustedCigar</a>'; }
    [].forEach.call(document.querySelectorAll("table.index td a[href]"), function (a) {
      var t = window.tcTrack(a.href);
      if (t !== a.href) { a.href = t; a.rel = "nofollow sponsored"; }
    });
    setTimeout(function () { /* after verified-expiry.js has set the labels */
      var low = null;
      [].forEach.call(document.querySelectorAll("table.index tr[data-ps]"), function (r) {
        var d = r.cells[2];
        if (!d || !/^Verified /.test(d.textContent)) { return; }
        d.className = "ok";
        if (!low || +r.getAttribute("data-ps") < +low.getAttribute("data-ps")) { low = r; }
      });
      if (low) { low.className = "low"; }
    }, 0);
  });
}
