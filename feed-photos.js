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

/* In stock first (Dec 30, 2026). What a price's date tells us about stock:
   2 = in stock that day. A store file is read every day and only in-stock listings get a new date, so its date must be
       at most 4 days old. A store page we read ourselves counts for 14 days.
   1 = the price is current, but the store's file does not say whether it is in stock (Gotham's keeps sold-out cigars in it).
   0 = sold out when read, or not checked lately. */
window.TC_FILE_STORES = { "Famous Smoke Shop": 1, "Thompson Cigar": 1, "Cigars International": 1, "Cigora": 1, "Cigars Direct": 1 };
window.TC_NO_STOCK = { "Gotham Cigars": 1 };
window.tcAge = function (iso) {
  var p = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ""); if (!p) { return 9999; }
  var q = (window.__TC_TODAY || new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())).split("-");
  return Math.round((Date.UTC(+q[0], q[1] - 1, +q[2]) - Date.UTC(+p[1], p[2] - 1, +p[3])) / 864e5);
};
window.tcStock = function (store, iso, tier) {
  if (!window.tcRecent(iso, tier)) { return 0; }
  if (window.TC_NO_STOCK[store]) { return 1; }
  return window.TC_FILE_STORES[store] && window.tcAge(iso) > 4 ? 0 : 2;
};
/* Every date beside a price says what it is (Tomás, Dec 30, 2026: a visitor took it for an inventory date). */
window.tcPriceDay = function (iso) { var d = window.tcDay(iso); return d ? "Price date: " + d : ""; };
window.tcFold = function (n) { return "Not in stock or not checked lately (" + n + ")"; };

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
        r.tcNew = window.tcStock((r.cells[0].textContent || "").replace(/\s+/g, " ").trim(), iso, r.getAttribute("data-tier")); r.tcAt = i;
        var raw = d.textContent.replace(/^\s*(Verified|Last seen|Price date:)\s+/, ""), sl = document.createElement("span"), pd = document.createElement("span");
        sl.className = "tc-in" + (r.tcNew === 2 ? " yes" : ""); sl.textContent = r.tcNew === 2 ? "In stock" : r.tcNew === 1 ? "Stock not listed" : "";
        pd.className = "tc-pd"; pd.textContent = iso ? window.tcPriceDay(iso) : raw ? "Price date: " + raw : "";
        d.textContent = ""; if (sl.textContent) { d.appendChild(sl); } d.appendChild(pd);
        d.className = ""; r.className = r.tcNew ? "" : "old"; if (!r.tcNew) { old++; }
      });
      if (rows[0].getAttribute("data-ps")) {
        rows.sort(function (a, b) { return (b.tcNew - a.tcNew) || (a.getAttribute("data-ps") - b.getAttribute("data-ps")) || (a.tcAt - b.tcAt); });
        rows.forEach(function (r) { r.parentNode.appendChild(r); });
        if (rows[0].tcNew === 2) { rows[0].className = "low"; }
        [].forEach.call(document.querySelectorAll("table.index th"), function (h) { if (/^\s*(Checked|Date)\s*$/.test(h.textContent)) { h.textContent = "Price date"; } });
        var tb = rows[0].closest("table"), top = rows[0].tcNew, vals = rows.filter(function (r) { return r.tcNew === top && top; }).map(function (r) { return Math.floor(r.getAttribute("data-ps") * 100 + 0.5 + 1e-9) / 100; });
        var pr = document.querySelector(".price-range"), usd = function (v) { return "$" + v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ","); };
        if (pr && vals.length) { var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals); pr.textContent = (lo === hi ? usd(lo) : usd(lo) + "–" + usd(hi)) + " per stick"; }
        var st = document.createElement("p"), n = {}; st.className = "tc-stock" + (top === 2 ? "" : " none");
        rows.forEach(function (r) { if (r.tcNew === 2) { n[r.cells[0].textContent.trim()] = 1; } }); n = Object.keys(n).length;
        st.textContent = top === 2 ? "In stock at " + n + (n === 1 ? " store" : " stores") + " when we last looked" : top === 1 ? "Gotham Cigars has a current price, but its file doesn’t say if it’s in stock" : "We can’t confirm any store has this right now. These are the last prices we have.";
        if (!pr || /^\s*\$/.test(pr.textContent)) { tb.parentNode.insertBefore(st, tb); }   /* not on pages that only show other sizes */
        if (top && old) {   /* everything else stays on the page, one tap away */
          var de = document.createElement("details"), t2 = tb.cloneNode(false), b2 = document.createElement("tbody"), su = document.createElement("summary");
          de.className = "tc-fold"; su.textContent = window.tcFold(old); t2.removeAttribute("data-expiry"); t2.style.marginTop = "22px";
          rows.forEach(function (r) { if (!r.tcNew) { b2.appendChild(r); } }); t2.appendChild(b2); de.appendChild(su); de.appendChild(t2);
          tb.parentNode.insertBefore(de, tb.nextSibling);
        }
      }
      var s = document.querySelector("p.sub"); if (s && /price per stick at each/.test(s.textContent)) { s.textContent = "The latest price per stick we have from each store. The price date is the day we read that price."; }
      [].forEach.call(document.querySelectorAll("p.ev"), function (e) {
        if (/reads Verified|Last seen/.test(e.textContent)) { e.textContent = "Every price comes from the store's own page or price file, on the day shown." + (old && old < rows.length ? " Gray prices are sold out, older or may have changed." : ""); }
      });
    }, 0);
  });
}
