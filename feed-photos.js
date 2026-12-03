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
