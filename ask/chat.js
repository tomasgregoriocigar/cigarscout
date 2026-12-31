/* The chat window. Works with any "ask" function: the AI service on the site, or the viewer's own Claude on the test page. */
(function (root) {
"use strict";
var B = root.CubichiBrain, esc = B.esc;
var MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function day(iso) { var p = String(iso).split("-"); return p.length === 3 ? MON[+p[1] - 1] + " " + (+p[2]) : ""; }
/* Text from the AI: escaped first, then bold, lists, paragraphs and [[cigar]] marks. */
function render(text, base, done, same) {
  var used = []; text = String(text).replace(/\[\[[^\]]*$|\[$/, done ? "" : "").replace(/\s*—\s*/g, ", ");
  var h = esc(text).replace(/\*\*([^*\n]+)\*\*/g, "<b>$1</b>").replace(/(^|\s)\*([^*\n]+)\*/g, "$1$2").replace(/\[\[([a-z0-9-]+)\]\]/g, function (m, s) { var c = B.bySlug(s); if (!c) { return ""; } if (used.indexOf(s) < 0) { used.push(s); } return '<a class="nm" href="' + base + "/cigars/" + s + '.html"' + (same ? "" : ' target="_blank" rel="noopener"') + ">" + esc(c.name) + "</a>"; });
  var out = [], ul = [];
  function flush() { if (ul.length) { out.push("<ul>" + ul.join("") + "</ul>"); ul = []; } }
  h.split(/\n+/).forEach(function (l) { var m = /^\s*(?:[-•*]|\d+[.)])\s+(.*)$/.exec(l); if (m) { ul.push("<li>" + m[1] + "</li>"); } else if (l.trim()) { flush(); out.push("<p>" + l.replace(/^#+\s*/, "") + "</p>"); } }); flush();
  return { html: out.join(""), used: used };
}
function card(c, base, same) {
  var p = "";
  if (c.low) {
    p = '<span class="pr"><b>' + (c.stock ? "from " : "") + B.money(c.low) + "</b> a stick" + (c.buy > 1 ? " when you buy " + c.buy : "") + '</span><span class="pd">Price date: ' + day(c.day) + (c.stock ? "" : ", an older price") + "</span>";
    if (c.one) { p += '<span class="pd">One stick: ' + B.money(c.one) + ", price date " + day(c.oneDay) + "</span>"; }
    if (c.box && c.boxN !== c.buy) { p += '<span class="pd">Box of ' + c.boxN + ": " + B.money(c.box) + " a stick, about $" + c.boxSum + ", price date " + day(c.boxDay) + "</span>"; }
    if (c.stock) { p += '<span class="pd">In stock at ' + c.stock + " store" + (c.stock > 1 ? "s" : "") + " when we last looked</span>"; }
  }
  return '<a class="card" href="' + base + "/cigars/" + c.slug + '.html"' + (same ? "" : ' target="_blank" rel="noopener"') + '><span class="cn">' + esc(c.name) + "</span>" + (B.why(c) ? '<span class="cw">' + esc(B.why(c)) + "</span>" : "") + p + "</a>";
}
/* A dollar amount may only be said if it was in the records or in the visitor's own words. */
function money(text, seen) {
  var ok = {}; (seen.match(/\$?\d+(?:,\d{3})*(?:\.\d+)?/g) || []).forEach(function (x) { ok[+x.replace(/[$,]/g, "")] = 1; });
  return text.split(/((?<=[.!?])[ \t]+|\n+)/).filter(function (s) { return !(s.match(/\$\s?\d+(?:,\d{3})*(?:\.\d+)?/g) || []).some(function (x) { var v = +x.replace(/[$,\s]/g, ""); return !ok[v] && !Object.keys(ok).some(function (k) { return Math.abs(k - v) < 0.51 && v % 1 === 0; }) && !sumOK(v, s, text, seen); }); }).join("");
}
/* "Two boxes", "six of us": a known price of a cigar in this answer, times a number he or the visitor said; or those totals added up. */
var NW = { two: 2, both: 2, couple: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, dozen: 12, fifteen: 15, twenty: 20 };
function sumOK(v, part, text, seen) {
  var amt = function (t) { return (t.match(/\$\s?\d+(?:,\d{3})*(?:\.\d+)?/g) || []).map(function (x) { return +x.replace(/[$,\s]/g, ""); }); };
  var num = function (t) { return (t.toLowerCase().replace(/\$\s?[\d,.]+/g, " ").replace(/\[\[[^\]]*\]\]/g, " ").match(/\b(?:\d{1,3}|two|both|couple|three|four|five|six|seven|eight|nine|ten|dozen|fifteen|twenty)\b/g) || []).map(function (x) { return NW[x] || +x; }).filter(function (n) { return n > 1 && n <= 200; }); };
  var lines = seen.split("\n"), rec = lines.filter(function (l) { return /^\[\[/.test(l); }), said = lines.filter(function (l) { return !/^\[\[/.test(l); }).join("\n");
  var K = rec.filter(function (l) { return text.indexOf(l.slice(0, l.indexOf("]]") + 2)) >= 0; }).reduce(function (a, l) { return a.concat(amt(l)); }, []), all = amt(seen); if (!K.length) { K = amt(said); }
  var near = function (a, b) { return Math.abs(a - b) <= Math.max(0.51, b * 0.012); }, N = num(said.slice(-1500)).concat(num(part)), prod = function (x) { return K.some(function (k) { return N.some(function (n) { return near(k * n, x); }); }); };
  if (prod(v)) { return true; } N = N.concat(num(text));
  var T = amt(text).filter(function (x) { return x !== v && (prod(x) || all.indexOf(x) >= 0); }), t = T.reduce(function (a, b) { return a + b; }, 0); if (T.length > 1 && near(t, v)) { return true; }
  T = T.filter(prod); return T.length > 1 && near(T.reduce(function (a, b) { return a + b; }, 0), v);
}
/* A cigar he names must be one of ours: a sentence with a code we don't have is left out. */
function known(text) {
  return text.split(/((?<=[.!?])[ \t]+|\n+)/).filter(function (s) { return !(s.match(/\[\[([^\]]+)\]\]/g) || []).some(function (x) { return !B.bySlug(x.slice(2, -2)); }); }).join("");
}
/* o: log, form, input, button, base, ask(turns, tools) -> answer, ready (promise), onAsk(text) -> function(outcome), onProblem, save, down, size, same (links open in this tab) */
function Chat(o) {
  var log = o.log, form = o.form, input = o.input, hist = [], focus = [], seen = "", busy = false, note = null, self = this;
  function bubble(cls, html) { var d = document.createElement("div"); d.className = "m " + cls; d.innerHTML = html; log.appendChild(d); down(d); return d; }
  function down(el) { if (o.down) { o.down(el); return; } var s = o.scroll || document.scrollingElement; requestAnimationFrame(function () { s.scrollTop = s.scrollHeight; }); }
  function chips(L) { var old = log.querySelector(".chips"); if (old) { old.remove(); } if (!L || !L.length) { return; } var d = document.createElement("div"); d.className = "chips"; L.slice(0, 4).forEach(function (t) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.addEventListener("click", function () { say(t); }); d.appendChild(b); }); log.appendChild(d); }
  function cards(el, slugs) { var L = slugs.map(B.bySlug).filter(Boolean).slice(0, 4); if (L.length) { var d = document.createElement("div"); d.className = "cards"; d.innerHTML = L.map(function (c) { return card(c, o.base, o.same); }).join(""); el.appendChild(d); } }
  function remember(q, a) { hist.push({ role: "user", content: q }, { role: "assistant", content: a }); if (hist.length > 24) { hist = hist.slice(-24); } }
  function local(el, text) {
    var r; try { r = B.reply(text); } catch (e) { r = { ai: 1 }; }
    if (r.ai) { el.innerHTML = "<p>I can't answer that one right now. Ask me about a cigar by name, a taste or a budget, or try again in a few minutes.</p>"; return "NEEDS A REPLY: the AI did not answer"; }
    var tb = r.table ? "<table class=\"cmp\"><tr><td></td>" + r.table.h.map(function (x) { return "<th>" + esc(x.name) + "</th>"; }).join("") + "</tr>" + r.table.r.map(function (x) { return "<tr><th>" + esc(x[0]) + "</th><td>" + esc(x[1] || "-") + "</td><td>" + esc(x[2] || "-") + "</td></tr>"; }).join("") + "</table>" : "";
    el.innerHTML = "<p>" + r.html + "</p>" + tb + (tb && r.note ? "<p>" + r.note + "</p>" : ""); var L = (r.cards || []).concat(r.price ? [r.price] : []); cards(el, L.map(function (c) { return c.slug; })); if (L.length) { focus = L.slice(0, 5).map(function (c) { return c.slug; }); } chips(r.chips);
    if (/^Declined/.test(r.log || "")) { return r.log; }
    return "Answered: short answer, the AI was not reached" + (r.log ? " (" + r.log.replace(/^Answered: /, "") + ")" : "");
  }
  function idle(v) { busy = !v; if (o.button) { o.button.disabled = !v; } }
  async function say(text) {
    text = String(text || "").trim().slice(0, 1000); if (!text || busy) { return; } idle(false); chips(); input.value = ""; if (o.size) { o.size(); }
    bubble("you", "<p>" + esc(text).replace(/\n/g, "<br>") + "</p>"); var done = (o.onAsk && o.onAsk(text)) || function () {}, el;
    if (note) {
      var c = note; note = null; done("Smoker's note on " + c.name + " (" + c.slug + ")"); var t = "Thank you, that's saved. We read every note before we use one, and your name never goes with it.";
      el = bubble("him", "<p>" + t + "</p>"); focus = [c.slug]; remember("My note after smoking the " + c.name + ": " + text, t); chips(["What should I smoke next?", "What should I drink with it?"]); idle(true); if (o.save) { o.save(); } return;
    }
    el = bubble("him wait", '<span class="dots" role="img" aria-label="Cubichi is typing"><i></i><i></i><i></i></span>');
    try { if (o.ready) { await o.ready; } } catch (e) { /* the records did not load */ }
    var g; try { g = B.gather(text, focus); } catch (e) { g = { text: "", note: "" }; }
    seen += "\n" + text + "\n" + g.text;
    var turn = { role: "user", content: (g.text ? "<records>\n" + (g.note ? g.note + "\n" : "") + g.text + "\n</records>\n\n" : "") + text };
    try {
      if (!o.ask) { throw new Error("off"); }
      var ans = await o.ask(hist.concat([turn]), { search: function (q) { var t; try { t = B.search(q); } catch (e) { t = "The search did not work."; } seen += "\n" + t; return t; }, onText: function (t) { if (!t) { return; } el.classList.remove("wait"); el.innerHTML = render(t, o.base, false, o.same).html; } });
      ans = known(money(String(ans || "").trim(), seen)).trim(); seen += "\n" + ans; /* his own checked amounts count too: "and two boxes?" */ var r = render(ans, o.base, true, o.same); if (!r.html) { throw new Error("empty"); }
      el.classList.remove("wait"); el.innerHTML = r.html;
      /* a price in his words always comes with a card, because the card carries the price date */
      var show = r.used, usd = (ans.match(/\$\s?[\d,]+(?:\.\d+)?/g) || []).map(function (x) { return +x.replace(/[$,\s]/g, ""); });
      if (!show.length && usd.length) { show = focus.filter(function (s) { var c = B.bySlug(s); return c && usd.some(function (v) { return Math.abs(v - c.low) < 0.51 || Math.abs(v - c.one) < 0.51 || c.box && (Math.abs(v - c.box) < 0.51 || v === c.boxSum); }); }); }
      cards(el, show); if (r.used.length) { focus = r.used.slice(0, 5); } else if (g.slugs && g.slugs.length && g.slugs.length < 4) { focus = g.slugs.slice(); }
      remember(text, ans); done("Answered: by Cubichi (AI)");
    } catch (e) {
      el.classList.remove("wait");
      if (e && e.say) { el.innerHTML = "<p>" + esc(e.say) + "</p>"; done(e.log || "NEEDS A REPLY: held back"); }
      else { done(local(el, text)); }
      remember(text, el.textContent.slice(0, 900)); if (o.onProblem) { o.onProblem(e); }
    }
    down(el); idle(true); if (o.save) { o.save(); }
  }
  form.addEventListener("submit", function (e) { e.preventDefault(); say(input.value); });
  self.say = say; self.chips = chips; self.hello = function (h, c) { bubble("him", "<p>" + h + "</p>"); chips(c); };
  self.look = function (slug) { var c = B.bySlug(slug); if (!c) { return false; } focus = [slug]; B.look(c); bubble("him", "<p>You're looking at the <b>" + esc(c.name) + "</b>. What do you want to know about it?</p>"); chips(["What does it taste like?", "Is it strong?", "What should I drink with it?", "Anything similar?"]); return true; };
  self.tell = function (slug) { var c = B.bySlug(slug); if (!c) { return false; } note = c; focus = [slug]; bubble("him", "<p>You smoked the <b>" + esc(c.name) + "</b>? Tell me how it was: what you tasted, how strong it felt, how it burned, and whether you'd buy it again. A line or two is plenty.</p>"); return true; };
  self.state = function () { return { hist: hist, focus: focus, seen: seen.slice(-20000), html: log.innerHTML }; };
  self.restore = function (s) { if (s && s.html) { log.innerHTML = s.html; hist = s.hist || []; focus = s.focus || []; seen = s.seen || ""; [].forEach.call(log.querySelectorAll(".chips,.wait"), function (x) { x.remove(); }); return true; } return false; };
}
root.CubichiChat = Chat; Chat.render = render; Chat.money = money;
})(window);
