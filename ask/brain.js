/* Cubichi, the chat (Tomas, December 30, 2026, 8:25 PM ET: "I also think he should be a chat bot").
   Knows every cigar in ask/know.json (built by cigarfacts.py) and reads the live prices from the cigar's own page.
   Everything from our records is answered here in the browser. General questions he cannot answer go to the AI service, one question at a time, as before. */
(function (root) {
"use strict";
var K = null, V = {}, DF = {}, N = 0, BYSLUG = {};
/* ---------- words ---------- */
var REPL = [[/sun[ -]grown/g, "sungrown"], [/box[ -]press(ed)?/g, "boxpressed"], [/san andr[eé]s/g, "sanandres"], [/petite/g, "petit"], [/tubos/g, "tubo"], [/grande/g, "grand"], [/panetela/g, "panatela"], [/piramide/g, "pyramid"], [/series/g, "serie"], [/anniversario|anniversary/g, "aniversario"],
  [/\bopus ?x\b/g, "opus x"], [/\blfd\b/g, "la flor dominicana"], [/\bryj\b|\bromeo (?:and|&|y) juliet(?:te|ta)?\b/g, "romeo y julieta"], [/\bpadron (?:19)?64\b/g, "padron 1964"], [/\bpadron (?:19)?26\b/g, "padron 1926"], [/\bliga (?:privada )?(?:no\.? ?)?9\b/g, "liga privada no 9"], [/\bliga t ?52\b/g, "liga privada t52"], [/\bvsg\b/g, "virgin sungrown"], [/\bmonte ?cristo\b|\bmonte\b/g, "montecristo"], [/\bhemm?ingway\b/g, "hemingway"], [/\bconnie\b|\bct\b/g, "connecticut"], [/\bh\.? ?upmann?\b/g, "h upmann"], [/\bfuente fuente\b/g, "fuente"], [/\bep carrillo\b/g, "e p carrillo"], [/\brp\b/g, "rocky patel"], [/\bdon pepin\b/g, "don pepin garcia"], [/\bacids?\b/g, "acid"]];
function fold(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[\u2019']/g, "").replace(/&/g, " and ").replace(/~/g, " "); }
function toks(s) { s = fold(s); REPL.forEach(function (r) { s = s.replace(r[0], r[1]); }); s = s.replace(/\bno\.? ?(\d)/g, "no$1").replace(/(\d) ?x ?(\d\d)\b/g, "$1x$2"); return s.split(/[^a-z0-9]+/).filter(function (w) { return w && !/^(the|by|and|cigars?)$/.test(w); }); }
var SIZE = {}; "robusto robustos toro toros gordo gordos churchill churchills corona coronas gorda torpedo torpedos belicoso belicosos lancero lanceros perfecto perfectos lonsdale rothschild figurado gigante magnum epicure tubo tube salomon pyramid petit gran grand double doble short long extra boxpressed panatela cigarillo cigarillos tin tins mini minis presidente toothpick robustito minutos minuto junior culebra diadema imperial royal cetro senior gordito sixty nub half trabuco".split(" ").forEach(function (w) { SIZE[w] = 1; });
function isSize(t) { return !!SIZE[t] || /^(\dx\d\d|no\d{1,2}|[3-7]\d|[4-7]\d\d)$/.test(t); }
var SHAPES = ["robusto", "toro", "gordo", "churchill", "corona", "torpedo", "belicoso", "lancero", "perfecto", "lonsdale", "rothschild", "gigante", "cigarillo", "panatela", "petit corona", "short", "figurado", "double corona", "tubo"];
var WRAPS = { maduro: /maduro|broadleaf|san andr|oscuro|mata fina|arapiraca/i, connecticut: /connecticut(?! broadleaf| river| and maduro)/i, broadleaf: /broadleaf/i, habano: /habano|havana/i, corojo: /corojo/i, cameroon: /cameroon/i, sumatra: /sumatra/i, criollo: /criollo/i, candela: /candela/i, sungrown: /sun ?grown/i, sanandres: /san andr/i, oscuro: /oscuro/i, rosado: /rosado/i };
var LANDS = { nicaragua: "Nicaragua", nicaraguan: "Nicaragua", honduras: "Honduras", honduran: "Honduras", dominican: "Dominican Republic", dr: "Dominican Republic", costa: "Costa Rica", american: "United States", usa: "United States" };
var FLAV = { chocolate: ["chocolate", "dark chocolate", "milk chocolate", "cocoa", "mocha"], chocolatey: ["chocolate", "dark chocolate", "milk chocolate", "cocoa", "mocha"], cocoa: ["cocoa", "chocolate", "dark chocolate"], coffee: ["coffee", "espresso", "mocha"], espresso: ["espresso", "coffee"], pepper: ["pepper", "black pepper", "white pepper", "red pepper"], peppery: ["pepper", "black pepper", "white pepper", "red pepper"], spice: ["spice", "baking spice", "cinnamon", "nutmeg", "pepper", "black pepper"], spicy: ["spice", "baking spice", "pepper", "black pepper", "red pepper"], cream: ["cream", "butter"], creamy: ["cream", "butter"], nutty: ["nuts", "almond", "walnut", "cashew", "hazelnut", "peanut"], nuts: ["nuts", "almond", "walnut", "cashew", "hazelnut", "peanut"], cedar: ["cedar"], woody: ["wood", "cedar", "oak"], leather: ["leather"], earthy: ["earth"], earth: ["earth"], vanilla: ["vanilla"], sweet: ["sweetness", "caramel", "honey", "vanilla", "molasses", "toffee", "brown sugar"], caramel: ["caramel", "toffee"], honey: ["honey"], citrus: ["citrus", "orange peel"], fruity: ["fruit", "dried fruit", "dark fruit", "cherry", "raisin", "fig"], cherry: ["cherry"], floral: ["flowers"], smoky: ["smoke"] };
var ORDER = ["mild", "mild to medium", "medium", "medium to full", "full"];
var STOPQ = {}; "a an is it its of for me my i do does what whats which who how much about tell can could you your should would are was were this that these those with from have has had get got any or to in on at be am im one ones like just really please know find where when why will smoke smoking smoked taste tastes flavor flavors notes note strong strength mild medium full bodied body wrapper wrappers binder filler made make makes country origin size sizes length ring gauge long big price prices priced cost costs cheap cheaper cheapest deal deals buy store stores stock sell sells shop under over less than around dollars dollar bucks each per stick sticks box pair pairs pairing pairings drink drinks go goes good best great nice better recommend recommendation suggest suggestion looking something someone want need show give new beginner beginners first time similar similiar alternative alternatives instead compare compared versus vs difference between or not no yes ok okay thanks thank hi hello hey try think thinking more other others another same also too very pretty so if there some all every most many few old use used using type types kind kinds mean means come comes does did dont doesnt isnt whats hows wheres lets let see look brand brands line lines name named called cigar cigars right now today tonight day evening morning night dinner after before while during birthday gift dad father husband wife friend boss guy girl man woman budget pack packs available currently stronger milder lighter smoother smooth bigger smaller longer shorter leaf leaves tobacco tobaccos band ash draw burn quick last lasts minutes hour hours information info detail details fact facts number everything anything expensive pricey affordable worth rate rated rating review reviews out up down off into".split(" ").forEach(function (w) { STOPQ[w] = 1; });
function esc(t) { return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;"); }
function cap(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }
function list(L, last) { return L.length < 2 ? L.join("") : L.length === 2 ? L.join(" " + (last || "and") + " ") : L.slice(0, -1).join(", ") + " " + (last || "and") + " " + L[L.length - 1]; }
function money(n) { return "$" + Number(n).toFixed(2); }
/* ---------- the cigars ---------- */
function pretty(s) { return s.replace(/~/g, " ").replace(/\s+/g, " ").replace(/(\d)(Th|St|Nd|Rd)\b/g, function (m, a, b) { return a + b.toLowerCase(); }).replace(/\b(\d+) X (\d+)\b/g, "$1x$2").replace(/\bCao\b/g, "CAO").replace(/\bJfr\b/g, "JFR").replace(/\bVsg\b/g, "VSG").replace(/\bHvc\b/g, "HVC").replace(/\bAj\b/g, "AJ").replace(/([a-z]+o)1$/, "$1").trim(); }
function load(k) {
  K = []; V = {}; DF = {}; BYSLUG = {}; N = 0; var T = k.t, g = function (a, i) { return i < 0 ? "" : a[i]; };
  k.c.forEach(function (c, i) {
    var o = { i: i, slug: c[0], name: pretty(c[1]), w: g(T.w, c[2]), b: g(T.b, c[3]), f: g(T.f, c[4]), m: g(T.m, c[5]), s: g(T.s, c[6]), len: c[7], ring: c[8], n: c[9].map(function (x) { return T.n[x]; }), src: g(T.q, c[10]), low: c[11] ? c[11][0] / 100 : 0, day: c[11] ? c[11][1] : "", stock: c[11] ? c[11][2] : 0, buy: c[11] ? c[11][3] || 0 : 0, one: c[11] && c[11][4] ? c[11][4] / 100 : 0, oneDay: c[11] && c[11][5] || "", box: c[11] && c[11][6] > 0 ? c[11][6] / 100 : 0, boxDay: c[11] && c[11][7] || "", boxN: c[11] && c[11][8] || 0, boxSum: c[11] && c[11][9] || 0, boxMay: !!(c[11] && c[11][6] === -1), tc: c[12], w2: g(T.w, c[13]), story: c[14], x: c[15] };
    o.tk = {}; toks(o.name).forEach(function (w) { o.tk[w] = 1; }); o.base = Object.keys(o.tk).filter(function (w) { return !isSize(w); }).sort().join(" ");
    o.wrapText = o.name + " " + o.w; K.push(o); BYSLUG[o.slug] = o; N++;
    Object.keys(o.tk).forEach(function (w) { (V[w] = V[w] || []).push(i); });
  });
  Object.keys(V).forEach(function (w) { DF[w] = Math.log(1 + N / V[w].length); });
}
function lev(a, b) { var m = a.length, n = b.length, p = [], i, j; for (j = 0; j <= n; j++) { p[j] = j; } for (i = 1; i <= m; i++) { var c = [i]; for (j = 1; j <= n; j++) { c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)); } p = c; } return p[n]; }
var PLAIN = {}; "joke jokes smell smells hate hates love loves house home porch patio yard work works working job office football baseball basketball hockey golf team teams play plays playing music song movie weather rain sunny summer winter spring week weekend month year years money life live lives people person friends kids child son daughter mother mom brother sister uncle family party wedding travel trip vacation hotel restaurant food dinner lunch breakfast steak water sleep tired happy sad angry funny weird crazy wrong true false question questions answer answers help write poem story read book phone computer website site page email call talk chat speak hear heard tell told said says went going been being only never always often maybe probably because though through again until since still even much many both enough half hard easy fast slow high open close start stop turn keep left hand hands head face back front side place thing things stuff kidding".split(" ").forEach(function (w) { PLAIN[w] = 1; });
function near(w) { if (!/^[a-z]{4,}$/.test(w) || PLAIN[w]) { return null; } var best = null, bd = w.length > 7 ? 3 : 2, bn = 0; Object.keys(V).forEach(function (v) { if (v.charAt(0) !== w.charAt(0) || Math.abs(v.length - w.length) > 2 || !/^[a-z]+$/.test(v)) { return; } var d = lev(w, v); if (d < bd || (d === bd - 0 && best && d === lev(w, best) && V[v].length > bn)) { bd = d; best = v; bn = V[v].length; } }); return best && bd <= (w.length > 7 ? 2 : 1) ? best : null; }
/* Which cigars does this text name? Returns {q: words, hits: [cigars], full: bool, fuzzy: bool} */
function named(text) {
  var T = toks(text), q = [], fuzzy = false, seen = {};
  T.forEach(function (w, i) {
    if (seen[w]) { return; } seen[w] = 1;
    if (STOPQ[w]) { return; }
    if (V[w]) { q.push(w); return; }
    if (WRAPS[w] || LANDS[w] || FLAV[w]) { return; }
    var v = near(w); if (v && !STOPQ[w] && !seen[v]) { q.push(v); seen[v] = 1; fuzzy = true; }
  });
  /* words that are only a size, wrapper, country or flavor do not name a cigar */
  var strong = q.filter(function (w) { return !isSize(w) && !WRAPS[w] && !LANDS[w] && !FLAV[w] && !/^(natural|classic|black|blue|red|gold|white|green|silver|limited|edition|reserve|reserva|special|sweet|sweets|vintage|dark|original|anniversario|aniversario|serie|la|el|de|del|don|y|x|e|s|p|j|i|v|d|c|m|o|r|\d{1,2})$/.test(w); });
  var pairs = q.filter(function (w) { return !isSize(w) && !WRAPS[w] && !LANDS[w]; });
  if (!strong.length && pairs.length < 2) { return { q: q, hits: [], fuzzy: fuzzy }; }
  var sc = {}; q.forEach(function (w) { V[w].forEach(function (i) { sc[i] = (sc[i] || 0) + DF[w]; }); });
  var tot = 0; q.forEach(function (w) { tot += DF[w]; });
  var best = 0; Object.keys(sc).forEach(function (i) { if (sc[i] > best) { best = sc[i]; } });
  var full = best > tot - 1e-6; if (!full && best < tot * 0.6) { return { q: q, hits: [], fuzzy: fuzzy }; }
  var must = strong.length ? strong : pairs;
  var hits = Object.keys(sc).filter(function (i) { return sc[i] > best - 1e-6; }).map(function (i) { return K[i]; });
  if (!full) { hits = hits.filter(function (c) { return must.filter(function (w) { return c.tk[w]; }).length > 1; }); }   /* one shared word is not a match */
  hits.sort(function (a, b) { return cover(b, q) - cover(a, q) || b.stock - a.stock || b.tc - a.tc || a.name.length - b.name.length; });
  return { q: q, hits: hits, full: full, fuzzy: fuzzy };
}
function cover(c, q) { var h = 0, t = 0; Object.keys(c.tk).forEach(function (w) { t += DF[w]; if (q.indexOf(w) >= 0) { h += DF[w]; } }); return Math.round(h / t * 1000) / 1000; }
function uniq(L) { var s = {}, o = []; L.forEach(function (c) { var k = Object.keys(c.tk).sort().join(" "); if (!s[k]) { s[k] = 1; o.push(c); } }); return o; }
/* one cigar, one line in several sizes, or several lines */
function resolve(text) {
  var r = named(text); if (!r.hits.length) { return null; } var H = uniq(r.hits), top = H[0], q = r.q;
  var asked = q.slice().sort().join(" ");
  var ex = H.filter(function (c) { return Object.keys(c.tk).sort().join(" ") === asked; });
  if (H.length === 1 || (ex.length === 1 && H.length < 2)) { return { kind: "cigar", c: ex[0] || top, fuzzy: r.fuzzy, full: r.full }; }
  if (ex.length && q.some(isSize)) { return { kind: "cigar", c: ex[0], fuzzy: r.fuzzy, full: r.full }; }
  var b = {}; H.forEach(function (c) { (b[c.base] = b[c.base] || []).push(c); }); var L = Object.keys(b).map(function (k) { return b[k]; });
  var qb = q.filter(function (w) { return !isSize(w); }).sort().join(" ");
  L.sort(function (x, y) { return (y[0].base === qb) - (x[0].base === qb) || cover(y[0], q) - cover(x[0], q) || sum(y) - sum(x) || y.length - x.length; });
  if (L.length === 1) { return L[0].length === 1 ? { kind: "cigar", c: L[0][0], fuzzy: r.fuzzy, full: r.full } : { kind: "line", l: L[0], fuzzy: r.fuzzy, full: r.full }; }
  if (L[0][0].base === qb && L[0].length > 1 && !q.some(function (w) { return isSize(w); })) { return { kind: "line", l: L[0], more: L.slice(1), fuzzy: r.fuzzy, full: r.full }; }
  if (q.some(isSize) && L[0][0].base === qb && L[0].length === 1) { return { kind: "cigar", c: L[0][0], fuzzy: r.fuzzy, full: r.full }; }
  return { kind: "lines", L: L, fuzzy: r.fuzzy, full: r.full };
}
function sum(l) { return l.reduce(function (a, c) { return a + c.stock; }, 0); }
function lineName(l) { var T = l[0].name.split(" "), keep = T.filter(function (w) { var t = toks(w); return !t.length || !t.every(isSize); }).join(" ").replace(/\s+No\.?$/i, ""); return keep || l[0].name; }
function rep(l) { return l.slice().sort(function (a, b) { return (b.w ? 1 : 0) + (b.f ? 1 : 0) + (b.n.length ? 1 : 0) + (b.s ? 1 : 0) - (a.w ? 1 : 0) - (a.f ? 1 : 0) - (a.n.length ? 1 : 0) - (a.s ? 1 : 0) || b.stock - a.stock; })[0]; }
/* ---------- what he says ---------- */
function mins(c) { var L = c.len, R = c.ring; if (!L) { return ""; } var v = L * Math.pow(R / 50, 2) * 9.5; var a = Math.max(10, Math.round(v * 0.85 / 5) * 5), b = Math.round(v * 1.2 / 5) * 5; return a + " to " + Math.max(b, a + 5) + " minutes"; }
function inch(v) { var w = Math.floor(v), q = Math.round((v - w) * 8); if (q === 8) { w++; q = 0; } return w + ["", " 1/8", " 1/4", " 3/8", " 1/2", " 5/8", " 3/4", " 7/8"][q]; }
var FEEL = { "mild": "easygoing, good for a first cigar or a slow morning", "mild to medium": "friendly, with enough flavor to stay interesting", "medium": "plenty to taste and nothing to fight", "medium to full": "one for after a meal", "full": "a big one, so eat something first" };
var SAY = {
  wrapper: function (c) { if (c.w2) { return "The stores disagree on this one: one says the wrapper is <b>" + esc(c.w) + "</b>, another says <b>" + esc(c.w2) + "</b>. I would check the store page before you buy for the wrapper."; } return !c.w ? null : /^Kept/.test(c.w) ? "The maker keeps the wrapper a secret." : "The wrapper is <b>" + esc(c.w) + "</b>." + (leafNote(c.w) ? " " + leafNote(c.w) : ""); },
  binder: function (c) { return !c.b ? null : /^Kept/.test(c.b) ? "The maker keeps the binder a secret." : "The binder is <b>" + esc(c.b) + "</b>."; },
  filler: function (c) { return !c.f ? null : /^Kept/.test(c.f) ? "The maker keeps the filler a secret." : "The filler is <b>" + esc(c.f) + "</b>."; },
  made: function (c) { return c.m ? "It is made in " + (/Rep|States|Baha/.test(c.m) ? "the " : "") + "<b>" + esc(c.m) + "</b>." : null; },
  strength: function (c) { return c.s ? "It smokes <b>" + c.s + "</b>: " + FEEL[c.s] + "." : null; },
  size: function (c) { return c.len ? "It is <b>" + inch(c.len) + " inches</b> long with a <b>" + c.ring + " ring gauge</b>" + ringNote(c.ring) + "." : null; },
  time: function (c) { return c.len ? "At " + inch(c.len) + " by " + c.ring + ", figure on roughly <b>" + mins(c) + "</b>. Puff slower and it lasts longer." : null; },
  flavor: function (c) { return c.n.length ? "Expect <b>" + esc(list(c.n)) + "</b>." + (c.x ? " It is a flavored or sweetened cigar." : "") : c.x ? "It is a flavored or sweetened cigar. I don't have finer notes than that." : null; }
};
function ringNote(r) { return r >= 60 ? ", a very thick cigar" : r >= 54 ? ", on the thick side" : r <= 38 ? ", a slim cigar" : ""; }
function leafNote(w) { var L = [[/San Andr/i, "That is a thick, dark leaf from Mexico's volcanic soil."], [/Connecticut Broadleaf|Broadleaf/i, "That is the heavy, dark leaf behind many maduros, a little sweet."], [/Connecticut/i, "That is the golden, silky leaf people pick for a smooth smoke."], [/Cameroon/i, "A thin, toothy leaf known for its sweet spice."], [/Corojo/i, "An old Cuban seed, usually with some pepper."], [/Habano/i, "Cuban-seed leaf, reddish brown, with color and spice."], [/Sumatra/i, "A brown leaf with a gentle spice."], [/Candela/i, "That is the bright green one."], [/Maduro|Oscuro/i, "Dark from a long fermentation, which brings out the sweetness."]]; for (var i = 0; i < L.length; i++) { if (L[i][0].test(w)) { return L[i][1]; } } return ""; }
var DARKW = /Broadleaf|Maduro|San Andr|Oscuro|Mata Fina|Arapiraca/i;
function drink(c) {
  var n = c.n, has = function (L) { return L.filter(function (x) { return n.indexOf(x) >= 0; })[0]; }, s = c.s, d = DARKW.test(c.w || c.name), P, why, x;
  if (c.x) { P = ["bourbon", "bourbon"]; why = "it keeps up with the sweetness"; }
  else if (has(["dark fruit", "raisin", "fig", "cherry", "dried fruit"])) { P = ["cognac", "cognac"]; why = "it picks up the fruit in the smoke"; }
  else if (/^mild/.test(s) && !d) { P = ["a cold lager", "beer"]; why = "it keeps things light and lets the cigar talk"; }
  else if ((x = has(["leather", "earth", "smoke"])) && /full/.test(s)) { P = ["Scotch", "scotch"]; why = "it stands up to the " + x; }
  else if (d || (x = has(["cocoa", "chocolate", "dark chocolate", "coffee", "espresso", "mocha", "caramel"]))) { P = ["bourbon", "bourbon"]; why = x ? "it brings out the " + x : "it brings out the sweet side of a dark leaf"; }
  else if ((x = has(["pepper", "black pepper", "spice", "baking spice", "cinnamon", "nutmeg"]))) { P = ["rye whiskey", "whiskey"]; why = "it answers spice with spice"; }
  else { P = ["an old fashioned", "old-fashioned"]; why = "it gets along with almost any cigar"; }
  var soft = /^mild/.test(s) ? "coffee with a little milk" : has(["coffee", "espresso", "mocha"]) && d ? "hot chocolate" : "black coffee";
  return "With this one I would pour <a href=\"/pairings/" + P[1] + "/\"><b>" + P[0] + "</b></a>: " + why + ". Skipping the alcohol? <b>" + cap(soft) + "</b>. That is my suggestion, not the maker's.";
}
function about(c) { var a = [], s = ""; if (c.w && !c.w2 && !/^Kept/.test(c.w)) { s = (/^[AEIO]/.test(c.w) ? "an " : "a ") + "<b>" + esc(c.w) + "</b> wrapper"; } var ins = []; if (c.b && !/^Kept/.test(c.b)) { ins.push("<b>" + esc(c.b) + "</b> binder"); } if (c.f && !/^Kept/.test(c.f)) { ins.push("<b>" + esc(c.f) + "</b> filler"); }
  if (s || ins.length) { a.push("It has " + (s || "") + (ins.length ? (s ? " over " : "") + ins.join(" and ") : "") + "."); } if (c.w2) { a.push(SAY.wrapper(c)); }
  if (c.m) { a.push(SAY.made(c)); } if (c.s) { a.push(SAY.strength(c)); } if (c.n.length) { a.push(SAY.flavor(c)); } if (c.len) { a.push(SAY.size(c)); } return a.join(" "); }
/* ---------- general cigar knowledge, written for this page ---------- */
var KB = [
 [/\b(cut|cutter|cutting|guillotine|v ?cut|punch)\b/, "Cut just above the line where the cap ends, about <b>1/16 of an inch</b> off the tip. Go deeper and the wrapper can come loose. A straight cut opens the draw the most, a V cut is a middle ground, and a punch works best on thicker cigars. One quick motion beats a slow squeeze."],
 [/\b(how (do|to|should).*\b(light|lit)|lighting|toast(ing)? the foot|what (should i|to) light|matches|torch)\b/, "Hold the foot near the flame without touching it and turn it slowly until the edge glows. That is called <b>toasting</b>. Then take a few gentle puffs while you keep turning. Use a butane flame, a wooden match or a cedar strip. Skip candles and lighter fluid: you will taste them."],
 [/\b(ligero|seco|volado|viso|priming|primings)\b/, "Those names come from where the leaf sits on the plant. <b>Volado</b> at the bottom burns easily, <b>seco</b> brings aroma, <b>viso</b> sits above it, and <b>ligero</b> near the top gets the most sun, so it is thick, strong and slow to burn. Blenders put ligero in the middle of the filler. More ligero, bigger cigar."],
 [/\b(humidity|humid|rh|store (my |a |the )?cigars|storing|storage|keep (my |the )?cigars|humidor|fresh)\b/, "Aim for <b>65 to 70 percent</b> humidity at about <b>65 to 70 degrees</b>. Many people settle around 65 to 68, because the cigars burn better a little drier. Too wet and they burn crooked and can swell. Too dry and they burn hot and crack. No humidor? A sealed plastic box with a two-way humidity pack does the job."],
 [/\b(beetles?|worms?|holes? in)\b/, "Small round holes mean <b>tobacco beetles</b>. They hatch when a humidor gets warm, usually above the mid 70s. Take out the damaged cigars, put the rest in sealed bags in the freezer for about three days, then a day in the refrigerator before they go back. Clean the humidor and keep it cooler."],
 [/\b(mold|mould|plume|bloom|white (spots?|dust|stuff))\b/, "White, fuzzy or spotty growth is <b>mold</b>, and it is far more common than people like to admit. If it is on the foot, throw the cigar away. A light trace on the wrapper can be wiped off, but dry out the humidor and look for the cause. Old hands talk about harmless 'plume', but when in doubt, treat it as mold."],
 [/\b(tunnel(l?ing|s)?|canoe(ing|s)?|uneven|burns? (crooked|sideways|one side)|run(s|ning)? down)\b/, "A crooked burn usually fixes itself if you let it rest a minute with the long side down. If not, touch up the slow side with a flame. When one side races ahead that is <b>canoeing</b>; when the middle burns out first that is <b>tunneling</b>. The usual causes are a rushed light, wind, or a cigar that is too wet."],
 [/\b(plugged|tight draw|hard to (draw|pull|puff)|won'?t draw|draw is (tight|hard)|can'?t draw)\b/, "A tight draw is often a cigar that is a bit too wet. Try cutting a little more off the head, then roll it gently between your fingers to loosen the filler. A draw tool or a thin skewer can clear a knot. If it still won't pull, it is a bad roll: many stores replace those if you ask."],
 [/\b(goes? out|going out|keeps going out|relight|re-?light)\b/, "It happens to everyone. Knock off the ash, toast the foot again, then <b>blow out</b> gently through the cigar before you draw, to clear the stale smoke. A puff every minute or so keeps it going. If it was out for more than an hour or two, it will taste harsh."],
 [/\b(bitter|harsh|tastes? (bad|awful|burnt|like ash))\b/, "Bitter usually means hot. Slow down to about <b>one puff a minute</b>. If it already turned, let it rest, then purge it: blow out through the cigar once before the next draw. Near the end every cigar gets stronger, so there is no shame in putting it down."],
 [/\b(ash)\b/, "A long, firm ash is a good sign: it means long filler and a careful roll. Let it build about an inch and it will drop by itself when you rest it. White or gray is mostly about the minerals in the soil, not the quality."],
 [/\b(ring ?gauge)\b/, "Ring gauge is the thickness, counted in <b>64ths of an inch</b>. A 50 is 50/64, a bit over three quarters of an inch. Thicker cigars burn cooler and slower and let the filler talk. Slim ones give the wrapper more say."],
 [/\b(maduro)\b.*\b(what|mean|is|different|stronger|strong)\b|\b(what|whats|is|are)\b.*\bmaduros?\b/, "<b>Maduro</b> means ripe. The leaf is fermented longer and warmer until it turns dark brown and a little sweet: think cocoa, coffee, dried fruit. It looks strong, but dark does not mean strong. Plenty of maduros smoke medium."],
 [/\b(connecticut)\b.*\b(what|mean|is|different)\b|\b(what|whats|is)\b.*\bconnecticut\b/, "A <b>Connecticut Shade</b> wrapper is grown under cloth or clouds, so it comes out golden, thin and smooth. It is the usual choice for a milder cigar. <b>Connecticut Broadleaf</b> is a different leaf from the same valley: thick, dark and sweet, and used for maduros."],
 [/\b(habano)\b.*\b(what|mean|is)\b|\b(what|whats|is)\b.*\bhabano\b/, "On a wrapper, <b>Habano</b> means Cuban-seed tobacco, mostly grown in Ecuador or Nicaragua. Reddish brown, a bit oily, with more spice than a Connecticut."],
 [/\b(corojo|criollo)\b.*\b(what|mean|is|difference)\b|\b(what|whats|is)\b.*\b(corojo|criollo)\b/, "<b>Corojo</b> and <b>Criollo</b> are two old Cuban seeds. Corojo made its name as a wrapper and tends to bring pepper. Criollo is a bit rounder and is used all through the cigar. Today most of it grows in Honduras and Nicaragua."],
 [/\b(cameroon)\b.*\b(what|mean|is)\b|\b(what|whats|is)\b.*\bcameroon\b/, "<b>Cameroon</b> is a thin, bumpy leaf from West Africa, hard to grow and hard to roll. Smokers love it for a sweet, toasty spice. Arturo Fuente's Hemingway is the one most people try first."],
 [/\b(wrapper|wrappers)\b.*\b(types?|kinds?|colors?|difference|explain|matter|mean)\b|\b(explain|types? of|kinds? of|difference between)\b.*\bwrappers?\b|\bwhat('?s| is)? (a|the) wrapper\b/, "The wrapper is the outside leaf, and it gives a big share of the flavor. The quick map: <b>Connecticut</b> is golden and smooth, <b>Cameroon</b> sweet and toasty, <b>Sumatra</b> brown with a gentle spice, <b>Habano</b> and <b>Corojo</b> spicy, <b>San Andrés</b> and <b>Broadleaf</b> dark and a little sweet, and <b>Maduro</b> is any leaf fermented until it is dark."],
 [/\b(what('?s| is)? (a |the )?(binder|filler)|difference between.*(binder|filler))\b/, "The <b>filler</b> is the bundle of leaves in the middle, where most of the strength comes from. The <b>binder</b> is the tough leaf that holds it together. The <b>wrapper</b> goes on last. Three layers, often from three countries."],
 [/\b(long ?filler|short ?filler|mixed ?filler)\b/, "<b>Long filler</b> means whole leaves that run the length of the cigar: slow burn, firm ash. <b>Short filler</b> is chopped leaf: cheaper, burns faster, drops more ash. A mixed filler, sometimes called a Cuban sandwich, is a bit of both."],
 [/\bpuro\b/, "A <b>puro</b> is a cigar with every leaf from one country: wrapper, binder and filler. An all-Nicaraguan cigar is a Nicaraguan puro."],
 [/\b(sizes?|vitolas?|shapes?)\b.*\b(what|explain|types?|difference|mean|guide|chart|different)\b|\b(what|explain|types? of|kinds? of|different)\b.*\b(sizes|vitolas?|shapes)\b|\bwhat('?s| is) an? (robusto|toro|churchill|corona|lancero|gordo|torpedo|belicoso|perfecto)\b/, "The common ones: <b>Robusto</b>, about 5 by 50, 45 minutes to an hour. <b>Toro</b>, 6 by 50, over an hour. <b>Churchill</b>, 7 by 48, the long evening. <b>Corona</b>, about 5 1/2 by 42, the classic size. <b>Gordo</b>, 6 by 60, thick and cool. <b>Lancero</b>, 7 by 38, slim and all about the wrapper. <b>Torpedo</b> and <b>Belicoso</b> have a pointed head, a <b>Perfecto</b> tapers at both ends."],
 [/\bhow (often|fast|slow|many puffs|do i (puff|smoke))\b|\binhale\b/, "Slow. About <b>one puff a minute</b>, hold the smoke in your mouth, taste it, let it go. Cigar smoke is not meant to be inhaled."],
 [/\b(band|label)\b.*\b(remove|take off|leave|on or off|off)\b|\b(remove|take off|leave)\b.*\bband\b/, "Either is fine. If you take it off, wait until the cigar has warmed up for ten minutes or so. The glue softens and you won't tear the wrapper."],
 [/\b(etiquette|manners|rude|put (it|a cigar) out|stub)\b/, "Don't stub it out: lay it in the ashtray and it goes out by itself, without the smell. Ask before you light up near others, don't lick someone else's cutter clean, and if a friend hands you a cigar, smoke it before you judge it."],
 [/\b(lounge|cigar (bar|club|shop)s?|near me)\b/, "I can't see where you are, so I can't point you to a lounge. In a good one, buy your cigar there, ask what they would smoke today, and tell them two cigars you liked. That gets you further than any ranking."],
 [/\b(cuban|cubans|cuba|havana)\b/, "Cuban cigars are not sold legally in the United States, so I don't list them or help find them. If you like that style, look at Nicaraguan and Dominican cigars rolled with Cuban-seed leaf. Want me to pull up a few?"],
 [/\b(age|aging|aged|rest(ing)?)\b.*\b(cigars?|how long|better|humidor)\b|\bhow long (can|do|should).*\b(keep|age|store|rest)\b/, "Kept at a steady 65 to 70 percent, a good cigar keeps for years and usually gets rounder and smoother. Full cigars gain the most, very mild ones can fade. After shipping, give them a week or two of rest before you light one."],
 [/\b(true cost|shipping|real price|fees?|tax(es)?)\b/, "The price per stick is only half of it. Add shipping and taxes, then divide by the number of sticks. A five-pack at a low price with $10 shipping costs you $2 more a cigar. Stores differ, so check the total in the cart before you pay."],
 [/\b(tcid|tc id|tc number)\b/, "It is our own number for a cigar, one per cigar, so the same stick is the same stick at every store."],
 [/\b(limited|rare|hard to find)\b.*\b(cigars?|list|release)\b/, "We keep a page just for those, with the stock we last saw: <a href=\"/limited/\"><b>Limited cigars</b></a>. Name one and I will look it up here too."]
];
/* ---------- small talk ---------- */
var pickn = 0; function pick(L) { return L[(pickn++) % L.length]; }
function small(low) {
  var t = low.replace(/[^a-z' ]+/g, " ").replace(/\s+/g, " ").trim(), w = t.split(" ").length;
  if (/^(hi+|hey+|hello+|yo|hiya|howdy|hola|sup|wass?up|greetings|good (morning|afternoon|evening|day)|hi there|hey there|hello there|what'?s up|buenas( (tardes|noches))?|buenos dias|bonjour|ciao)( (there|cubichi|tito|buddy|man|bro|friend|sir|my friend|everyone|all))*$/.test(t)) { return { h: pick(["Hey, good to see you. What are you in the mood for: something mild, something big, or a price on a cigar you already like?", "Hi there. Tell me a cigar you enjoyed and I will find you its cousin. Or just tell me your budget.", "Hello. Pull up a chair. Are you buying, or just curious?"]), chips: ["Something mild under $10", "A good maduro", "I'm new to cigars", "Price of a Padron 1964"] }; }
  if (/^(how are you|how'?s it going|how are you doing|how do you do|how you doing|how have you been|you ok|you good)( (today|cubichi|man|buddy))*$/.test(t)) { return { h: "Doing well, thanks for asking. Better if we find you a good smoke. What do you usually like?", chips: ["I'm new to cigars", "Something full", "Surprise me"] }; }
  if (/\b(who|what) are you\b|\bare you (real|human|a (bot|robot|person|human|machine)|ai|an ai|alive)\b|\byour name\b|\bwho is cubichi\b|\bwho (made|built) you\b/.test(t)) { return { h: "I'm <b>Cubichi</b>, TrustedCigar's cigar assistant. I'm software, not a person, so I have never smoked one. What I do have is " + N.toLocaleString("en-US") + " cigars with their blends, sizes and prices, and where each fact came from.", chips: ["What can you do?", "Surprise me"] }; }
  if (/^(what can you do|help|help me|what do you (do|know)|what can i ask( you)?|how does this work|options|menu|start)$/.test(t)) { return { h: "Ask me about any cigar: the wrapper, the strength, what it tastes like, how long it lasts, what to drink with it, and what it costs today. Tell me what you like and I will suggest some. I can compare two, find something similar, or explain how to cut, light and store them.", chips: ["Compare Padron 1964 and Oliva Melanio", "Something like Liga Privada No 9", "How do I light a cigar?", "Something mild under $10"] }; }
  if (w < 9 && /\b(thanks?|thank you|thx|ty|appreciate it|gracias|cheers)\b/.test(t) && !/\b(what|which|how|any|find|show)\b/.test(t)) { return { h: pick(["Any time. Enjoy the smoke.", "My pleasure. Come back and tell me how it was.", "You're welcome. I'm here if you need another."]) }; }
  if (/^(bye|goodbye|good night|goodnight|see (you|ya)( later)?|later|take care|have a good (one|day|night))( cubichi)?$/.test(t)) { return { h: "Take care. May your draw be easy and your ash be long." }; }
  if (/^(ok|okay|cool|nice|great|awesome|perfect|got it|good|lol|haha+|ha|sweet|wow|alright|sure|yes|yeah|yep|yup|no|nope|nah|hmm+|k|test|testing)$/.test(t)) { return { ack: t }; }
  if (/\b(joke|funny)\b/.test(t)) { return { h: "A man asked for a cigar that would last through a visit from his mother-in-law. I told him they don't make a ring gauge that big. Now, what are you smoking?" }; }
  if (/\b(you'?re (great|awesome|the best|good|funny|smart)|i love you|good (bot|job)|nice job|well done)\b/.test(t)) { return { h: "Kind of you. Let's keep it going: what should we look at next?" }; }
  if (/\b(stupid|idiot|dumb|useless|suck|sucks|worst|shut up|f+u+c+k|wtf|bullshit)\b/.test(t)) { return { h: "Fair enough, I missed. Tell me what you were after in a few words, a cigar name or a budget, and I will try again." }; }
  return null;
}
/* ---------- finding cigars that fit ---------- */
function filters(low, prev) {
  var f = {}, m, T = toks(low);
  if ((m = low.match(/(?:under|below|less than|up to|max(?:imum)?|no more than|cheaper than|within|budget(?: is| of)?)\s*\$?\s*(\d+(?:\.\d+)?)/))) { f.max = +m[1]; }
  else if ((m = low.match(/\$?\s*(\d+)\s*(?:-|to|and)\s*\$?\s*(\d+)\s*(?:dollars|bucks|range|a stick|each)?/)) && +m[2] < 100 && /\$|dollar|buck|range|a stick|each|between/.test(low)) { f.min = +m[1]; f.max = +m[2]; }
  else if ((m = low.match(/(?:around|about|roughly|close to)\s*\$\s*(\d+(?:\.\d+)?)|(?:around|about)\s*(\d+)\s*(?:dollars|bucks)/))) { var p = +(m[1] || m[2]); f.min = p * 0.75; f.max = p * 1.2; }
  else if ((m = low.match(/(?:over|above|more than|at least)\s*\$\s*(\d+)/))) { f.min = +m[1]; }
  else if ((m = low.match(/\$\s*(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:dollars?|bucks)\b/))) { f.max = +(m[1] || m[2]); }
  else if (/\b(cheap|inexpensive|affordable|budget|value|everyday|bargain)\b/.test(low)) { f.max = 7; }
  else if (/\b(expensive|high ?end|luxury|fancy|splurge|special occasion|top shelf|premium one)\b/.test(low)) { f.min = 20; }
  if (/\bmild\b.{0,4}(to|-).{0,3}medium/.test(low)) { f.s = ["mild to medium"]; } else if (/\bmedium\b.{0,4}(to|-).{0,3}full/.test(low)) { f.s = ["medium to full"]; }
  else if (/\b(mild|light|mellow|smooth|gentle|easy)\b/.test(low)) { f.s = ["mild", "mild to medium"]; } else if (/\b(full|strong|powerful|bold|heavy|big)\b/.test(low) && !/\bhow (strong|full|big)\b/.test(low)) { f.s = ["full", "medium to full"]; } else if (/\bmedium\b/.test(low)) { f.s = ["medium"]; }
  if (/\b(beginner|beginners|new to|first (?:cigar|time)|my first|never smoked|newbie|starter|start with|novice|just starting)\b/.test(low)) { f.s = f.s || ["mild", "mild to medium"]; f.max = f.max || 13; f.first = 1; }
  if (/\b(morning|breakfast)\b/.test(low) || /\bwith (my )?coffee\b/.test(low)) { f.s = f.s || ["mild", "mild to medium"]; f.when = "the morning"; }
  if (/\b(after dinner|after a (big )?(meal|steak)|steak)\b/.test(low)) { f.s = f.s || ["medium to full", "full"]; f.when = "after dinner"; }
  if (/\b(golf|golfing|the course|round of)\b/.test(low)) { f.minLen = 6; f.s = f.s || ["mild to medium", "medium"]; f.max = f.max || 12; f.when = "the golf course"; }
  if (/\b(quick|short smoke|20 minutes|30 minutes|half an hour|not much time|lunch break)\b/.test(low)) { f.maxLen = 4.6; }
  if (/\b(gift|present|birthday|father'?s day|christmas|for my (dad|father|husband|boss|friend|brother|son|wife|uncle|grandfather))\b/.test(low)) { f.gift = 1; f.s = f.s || ["mild to medium", "medium"]; f.min = f.min || (f.max ? 0 : 10); f.max = f.max || 25; }
  Object.keys(WRAPS).forEach(function (w) { if (T.indexOf(w) >= 0) { (f.w = f.w || []).push(w); } });
  if (f.w && f.w.length > 1 && f.w.indexOf("connecticut") >= 0 && f.w.indexOf("broadleaf") >= 0) { f.w = ["broadleaf"]; }
  Object.keys(LANDS).forEach(function (w) { if (T.indexOf(w) >= 0) { f.m = LANDS[w]; } });
  Object.keys(FLAV).forEach(function (w) { if (T.indexOf(w) >= 0 && !(w === "coffee" && f.when)) { f.n = (f.n || []).concat([FLAV[w]]); (f.nw = f.nw || []).push(w); } });
  SHAPES.forEach(function (s) { if (new RegExp("\\b" + s + "s?\\b").test(fold(low))) { f.z = s; } });
  if (/\b(flavou?red|infused)\b/.test(low)) { f.x = 1; }
  if (/\b(not|no|without|don'?t (like|want)|hate)\b[^.]{0,18}\b(flavou?red|infused|sweetened)\b/.test(low)) { f.x = 0; }
  return f;
}
function empty(f) { return !Object.keys(f).length; }
function fits(c, f) {
  if (!c.stock || !c.low) { return false; } if (f.max && c.low > f.max + 0.004) { return false; } if (f.min && c.low < f.min) { return false; }
  if (f.s && f.s.indexOf(c.s) < 0) { return false; } if (f.w && !f.w.every(function (w) { return WRAPS[w].test(c.wrapText); })) { return false; } if (f.m && c.m !== f.m) { return false; }
  if (f.n && !f.n.every(function (L) { return L.some(function (x) { return c.n.indexOf(x) >= 0; }); })) { return false; }
  if (f.z && !new RegExp("\\b" + f.z + "s?\\b", "i").test(fold(c.name))) { return false; } if (f.minLen && !(c.len >= f.minLen)) { return false; } if (f.maxLen && !(c.len && c.len <= f.maxLen)) { return false; }
  if (f.brand && !f.brand.every(function (w) { return c.tk[w]; })) { return false; }
  if (f.x === 1 && !c.x) { return false; } if (f.x !== 1 && c.x) { return false; }
  if ((f.first || f.gift || f.when) && (/swisher|dutch|backwoods|phillies|black and mild|garcia y vega|white owl|game |al capone|cigarillo/i.test(c.name) || c.low < 3)) { return false; }
  return true;
}
function find(f, skip) {
  var L = K.filter(function (c) { return fits(c, f) && !(skip && skip[c.base]); }); var seen = {}, br = {}, out = [];
  var sc = function (c) { return c.stock * 2 + (c.n.length ? 2 : 0) + (c.w ? 1 : 0) + (c.f ? 1 : 0) + (/robusto|toro/i.test(c.name) ? 1 : 0) - (/cigarillo|tins?\b|small|mini/i.test(c.name) && f.z !== "cigarillo" && !f.maxLen ? 6 : 0); };
  L.sort(function (a, b) { return sc(b) - sc(a) || a.low - b.low || (a.slug < b.slug ? -1 : 1); });
  L.forEach(function (c) { var b = c.name.split(" ").slice(0, 2).join(" "); if (seen[c.base] || (br[b] || 0) >= (f.brand ? 9 : 1)) { return; } seen[c.base] = 1; br[b] = (br[b] || 0) + 1; out.push(c); });
  return { n: L.length, l: out };
}
function why(c) { var a = []; if (c.s) { a.push(c.s); } if (c.w && !/^Kept/.test(c.w) && !c.w2) { a.push(c.w + " wrapper"); } if (c.n.length) { a.push(list(c.n.slice(0, 3))); } return cap(a.join(", ")); }
function similar(c, up) {
  var S = ORDER.indexOf(c.s), fam = Object.keys(WRAPS).filter(function (w) { return WRAPS[w].test(c.w || c.name); });
  var L = K.filter(function (d) { return d.stock && d.base !== c.base && d.name.split(" ")[0] !== c.name.split(" ")[0] && !d.x === !c.x && !(up && c.low && d.low >= c.low * 0.9); }).map(function (d) {
    var p = 0, s = ORDER.indexOf(d.s); if (S >= 0 && s >= 0) { p += [3, 1.5, -1, -3, -4][Math.abs(S - s)]; }
    fam.forEach(function (w) { if (WRAPS[w].test(d.w || "")) { p += 1.5; } }); if (c.m && c.m === d.m) { p += 1; }
    if (c.f && d.f) { var x = c.f.split(/, | and /), y = d.f.split(/, | and /); p += x.filter(function (z) { return y.indexOf(z) >= 0; }).length / Math.max(x.length, y.length) * 2; }
    c.n.forEach(function (z) { if (d.n.indexOf(z) >= 0) { p += 1.2; } }); if (!d.w || !d.n.length) { p -= 2; } return [p + Math.min(d.stock, 5) * 0.12, d]; });
  L.sort(function (a, b) { return b[0] - a[0] || a[1].low - b[1].low; }); var seen = {}, br = {}, o = [];
  L.some(function (z) { var d = z[1], b = d.name.split(" ").slice(0, 2).join(" "); if (seen[d.base] || br[b] || z[0] < 3) { return z[0] < 3; } seen[d.base] = br[b] = 1; o.push(d); return o.length > 7; }); return o;
}
/* ---------- the conversation ---------- */
var S; function fresh() { S = { cur: null, line: null, list: [], seen: {}, f: null, ask: null }; } fresh();
function want(low) {
  var a = []; var t = function (k, r) { if (r.test(low)) { a.push(k); } };
  t("price", /\b(price|prices|priced|cost|costs|how much|cheapest|where (can|do) (i|you) (buy|get|find)|where to (buy|get)|buy|in stock|available|for sale|who (has|sells|carries)|best deal|deals?)\b/);
  t("wrapper", /\bwrappers?\b/); t("binder", /\bbinder\b/); t("filler", /\bfiller\b/); if (/\bblend\b|\btobaccos?\b|\bwhat'?s in (it|this|that)\b/.test(low)) { a.push("wrapper", "binder", "filler"); }
  t("made", /\bwhere\b.*\b(made|from|rolled)\b|\b(country|origin)\b|\bmade in\b/); t("strength", /\bhow (strong|mild|full|bold)\b|\bstrength\b|\b(is|are) (it|this|that|they|the|a)?\b.*\b(strong|mild|full|medium|heavy|light|smooth)\b|\bbod(y|ied)\b/);
  t("flavor", /\b(tastes?|flavou?rs?|notes|profile)\b/); t("time", /\bhow long (does|do|will|is|to|would)\b.*\b(last|smoke|take|burn)\b|\bsmok(e|ing) time\b|\bhow many minutes\b/); t("size", /\b(sizes?|dimensions?|ring ?gauge|how (long|big|thick) is)\b/);
  t("drink", /\b(drinks?|pair|pairs|pairing|pairings|goes? with|go well)\b/); t("like", /\b(similar|something like|anything like|alternatives?|instead of|comparable|like (it|this|that|this one|that one|these))\b|\blike an?\b/); t("cmp", /\b(vs\.?|versus|compared?|difference between|better than)\b|\bor\b.*\bwhich\b|\bwhich\b.*\bor\b/);
  if (a.indexOf("time") >= 0) { a = a.filter(function (x) { return x !== "size"; }); } return a;
}
function lead(c) { return "The <b>" + esc(c.name) + "</b>: "; }
function pricelook(c) { return { price: c.slug }; }
function answerCigar(c, W, fuzzy) {
  S.cur = c; S.line = null; var P = [], miss = [], o = { parts: [], topic: c.name };
  var F = W.filter(function (k) { return SAY[k]; });
  F.forEach(function (k) { var x = SAY[k](c); if (x) { P.push(x); } else { miss.push({ wrapper: "wrapper", binder: "binder", filler: "filler", made: "country", strength: "strength", size: "size", time: "size", flavor: "flavor notes" }[k]); } });
  if (W.indexOf("drink") >= 0) { P.push(drink(c)); }
  var all = !F.length && W.indexOf("drink") < 0 && W.indexOf("price") < 0;
  if (all) { var a = about(c); P.push(a || "I have its price, but not the blend yet. Nobody I trust has written it down for me."); if (c.x) { P.push("It is a flavored or sweetened cigar."); } }
  var h = (fuzzy ? "I think you mean this one. " : "") + (P.length ? lead(c) + P.join(" ").replace(/^It /, "it ") : lead(c).replace(/: $/, ""));
  if (miss.length) { h += (P.length ? " " : ": ") + "I don't have the " + list(miss.filter(function (x, i) { return miss.indexOf(x) === i; }), "or") + " on record, and I would rather say so than guess."; }
  if (P.length && c.src && (F.length || all)) { o.src = c.src; }
  o.html = h; if (W.indexOf("price") >= 0 || all) { o.price = c; }
  o.link = c; o.chips = [];
  if (W.indexOf("drink") < 0) { o.chips.push("What should I drink with it?"); } if (W.indexOf("like") < 0) { o.chips.push("Anything similar?"); } if (!o.price) { o.chips.push("What does it cost?"); } if (c.len && W.indexOf("time") < 0) { o.chips.push("How long does it last?"); }
  o.log = "Answered: " + (o.price ? "price and facts" : "facts") + " for " + c.name; return o;
}
function sizes(l) { return uniq(l).sort(function (a, b) { return b.stock - a.stock || a.low - b.low; }); }
function answerLine(l, W, more, fuzzy) {
  var c = rep(l), nm = lineName(l), Z = sizes(l); S.line = l; S.cur = null; S.list = Z.slice(0, 6);
  var F = W.filter(function (k) { return SAY[k] && k !== "size" && k !== "time"; }), P = [];
  if (W.indexOf("drink") >= 0) { P.push(drink(c)); }
  F.forEach(function (k) { var x = SAY[k](c); if (x) { P.push(x); } });
  if (!F.length && W.indexOf("drink") < 0) { var d = Object.assign({}, c, { len: 0 }); var a = about(d); if (a) { P.push(a); } }
  var st = Z.filter(function (z) { return z.stock; }), h = (fuzzy ? "I think you mean this one. " : "") + "The <b>" + esc(nm) + "</b> comes in " + Z.length + " sizes that I track" + (st.length ? ", " + (st.length === Z.length ? "all" : st.length) + " of them in stock somewhere when we last looked" : "") + ". " + P.join(" ") + " Which size are you after?";
  if (more && more.length) { S.more = more; }
  return { html: h, cards: Z.slice(0, 5), src: P.length ? c.src : "", chips: Z.length > 5 ? ["Show the other sizes"] : more && more.length ? ["Other " + nm + " versions"] : [], topic: nm, log: "Answered: line " + nm + ", " + Z.length + " sizes" };
}
function cards(L, intro, chips, log) { S.list = L; S.cur = null; S.line = null; L.forEach(function (c) { S.seen[c.base] = 1; }); return { html: intro, cards: L, reasons: true, chips: chips, log: log }; }
function answerFind(f, low) {
  var r = find(f, S.seen), note = ""; if (!r.l.length && !empty(S.seen)) { S.seen = {}; r = find(f); }
  var g = Object.assign({}, f), drop = [["n", "those flavor notes"], ["z", "that size"], ["minLen", "a long cigar"], ["maxLen", "a short cigar"], ["m", "that country"], ["min", "that price floor"], ["w", "that wrapper"], ["s", "that strength"]];
  while (!r.l.length && drop.length) { var d = drop.shift(); if (g[d[0]] !== undefined) { delete g[d[0]]; if (d[0] === "n") { delete g.nw; } r = find(g); if (r.l.length) { note = "Nothing in stock matches all of that, so I let go of " + d[1] + ". "; } } }
  if (!r.l.length) { return { html: "I looked, and nothing in stock fits that right now. Give me a little more room on the price and I will try again.", chips: ["Something under $10", "Surprise me"], log: "Answered: nothing in stock fits" }; }
  S.f = g; var L = r.l.slice(0, 4), d2 = [];
  if (g.s) { d2.push(g.s.length > 1 ? (g.s[0] === "full" || g.s[1] === "full" ? "fuller" : "milder") : g.s[0]); } if (g.w) { d2.push(g.w.map(function (w) { return w === "sanandres" ? "San Andrés" : w === "sungrown" ? "sun grown" : cap(w); }).join(" ")); } if (g.x) { d2.push("flavored"); }
  var what = "cigars" + (g.z ? " in " + (g.z === "petit corona" ? "petit corona" : g.z) + " size" : "") + (g.m ? " from " + (/Rep|States/.test(g.m) ? "the " : "") + g.m : "") + (g.nw ? " with " + list(g.nw) : "") + (g.max && g.min > 1 ? " between " + money(g.min) + " and " + money(g.max) : g.max ? " at " + money(g.max) + " or less" : g.min ? " from " + money(g.min) : "");
  var intro = note + (g.first ? "Welcome. For a first one I would stay on the gentle side and not spend much. " : g.gift ? "For a gift, stay in the middle: not too strong, and a name people know. " : g.when ? "For " + g.when + ", I would look at these. " : "") + "I know " + r.n.toLocaleString("en-US") + " " + (d2.length ? d2.join(" ") + " " : "") + what + " in stock. " + (r.n > 4 ? "These four are sold at the most stores:" : "Here they are:");
  return cards(L, intro, ["Show me more"].concat(g.max ? ["Cheaper"] : ["Under $10"], g.s && /full/.test(g.s.join()) ? ["Milder"] : ["Stronger"]), "Answered: " + L.length + " suggestions");
}
function compare(a, b) {
  S.cur = null; S.line = null; S.list = [a, b]; var R = [["Wrapper", a.w, b.w], ["Binder", a.b, b.b], ["Filler", a.f, b.f], ["Made in", a.m, b.m], ["Strength", cap(a.s), cap(b.s)], ["Flavor", cap(list(a.n)), cap(list(b.n))], ["Size", a.len ? inch(a.len) + " x " + a.ring : "", b.len ? inch(b.len) + " x " + b.ring : ""], ["Low price", a.low ? money(a.low) + (a.stock ? "" : " (older price)") : "", b.low ? money(b.low) + (b.stock ? "" : " (older price)") : ""]].filter(function (r) { return r[1] || r[2]; });
  var i = ORDER.indexOf(a.s), j = ORDER.indexOf(b.s), v = []; if (i >= 0 && j >= 0) { v.push(i === j ? "They sit at the same strength." : "The " + esc((i > j ? a : b).name) + " is the stronger of the two."); } if (a.low && b.low && a.stock && b.stock && Math.abs(a.low - b.low) > 0.5) { v.push("The " + esc((a.low < b.low ? a : b).name) + " costs " + money(Math.abs(a.low - b.low)) + " less a stick."); }
  return { html: "Side by side. " + v.join(" "), table: { h: [a, b], r: R }, note: "A dash means I don't have it on record.", chips: ["What should I drink with the first one?", "Anything similar to the second one?"], log: "Answered: compared " + a.name + " and " + b.name };
}
function one(r) { return !r ? null : r.kind === "cigar" ? r.c : r.kind === "line" ? rep(r.l) : rep(r.L[0]); }
var NTH = { first: 0, "1st": 0, one: 0, second: 1, "2nd": 1, third: 2, "3rd": 2, fourth: 3, "4th": 3, last: -1 };
function reply(text) {
  var low = fold(text).trim(), raw = String(text).toLowerCase(); if (!low) { return { html: "Go ahead, I'm listening.", nolog: 1 }; }
  /* a note from a smoker about one cigar */
  if (S.tell) { var tc = S.tell; S.tell = null; if (!/^(no|nope|nah|cancel|never ?mind|skip)\b/.test(low)) { S.cur = tc; return { html: "Thank you, that helps the next person. We read every note before anything goes on the page, and your name stays off it. Anything else on the " + esc(tc.name) + "?", chips: ["Anything similar?", "What does it cost?"], log: "SMOKER NOTE for " + tc.slug }; } return { html: "No problem. What can I do for you?", nolog: 1 }; }
  if (/\b(i'?m|i am|im) (1[0-9]|20)( years old)?\b|\bunder ?age\b|\bminor\b/.test(low) && !/\$/.test(low)) { return { html: "This site is for adults 21 and over, so I have to stop there.", log: "Declined: under 21" }; }
  if (/\bcubans?\b|\bcuba\b/.test(low) && /\b(buy|get|find|order|ship|source|import|bring|where|sell|price|cost)\b/.test(low) && !/\b(new cuba|cuban rounds|cuban twist|cuban blend|cuban rejects|cuban aristocrat|aroma de cuba|estrella cubana|gloria cubana|rosa cuba|cuban legends|cuban seed)\b/.test(low)) { return { html: KB.filter(function (k) { return k[0].test("cuban"); })[0][1], chips: ["Something Nicaraguan and full", "A good Dominican"], log: "Declined: Cuban cigars" }; }
  if (/\b(health|healthy|safe|safer|cancer|lungs?|doctor|medical|medication|pregnan\w*|disease|addict\w*|nicotine (poison|sick)|heart|blood pressure|quit)\b/.test(low)) { return { html: "That one belongs with a doctor, not with me. I stay with the cigars themselves: the leaf, the making, the price and the smoke.", log: "Declined: health" }; }
  if (/\b(marijuana|weed|cannabis|thc|cocaine|vapes?|vaping)\b/.test(low)) { return { html: "Not my shelf. I only do cigars.", log: "Declined: not about cigars" }; }
  var sm = small(raw); if (sm) { if (sm.ack) { if (/^(no|nope|nah)$/.test(sm.ack)) { return { html: "Fair. What would you like instead?", chips: ["Surprise me", "Something cheaper"], nolog: 1 }; } return { html: S.list.length || S.cur ? "Good. Want to go further with that one, or look at something else?" : "Good. What are you looking for?", chips: S.cur ? ["What should I drink with it?", "Anything similar?"] : ["Surprise me", "Something mild under $10"], nolog: 1 }; } return { html: sm.h, chips: sm.chips || [], nolog: 1 }; }
  var W = want(low), m;
  if (/^(surprise me|you (pick|choose|decide)|anything|dealer'?s choice|whatever you like|random)\b/.test(low)) { var sf = [{ s: ["medium"], max: 14, min: 7 }, { s: ["medium to full"], w: ["maduro"], max: 15, min: 7 }, { s: ["mild to medium"], max: 12, min: 6 }][pickn++ % 3]; return answerFind(sf, low); }
  /* which of the ones on the screen */
  if (S.list.length && (m = low.match(/\b(first|1st|second|2nd|third|3rd|fourth|4th|last)( one| cigar)?\b/)) && !/\bfirst (cigar|time)\b/.test(low) && low.split(" ").length < 13) { var ix = NTH[m[1]]; var pc = S.list[ix < 0 ? S.list.length - 1 : ix]; if (pc) { return W.indexOf("like") >= 0 ? likes(pc, low) : answerCigar(pc, W); } }
  if (/\b(show|see)?\b.*\b(other|more|all|rest of the) (sizes?|vitolas?)\b/.test(low) && S.line) { var z = sizes(S.line).slice(5); if (z.length) { S.list = z.slice(0, 8); return { html: "The other sizes:", cards: z.slice(0, 8), chips: [], nolog: 1 }; } }
  if (/^other .* versions$/.test(low) && S.more) { var ml = S.more.slice(0, 5).map(rep); S.list = ml; return { html: "The same name also comes as:", cards: ml, reasons: true, chips: [], nolog: 1 }; }
  if (/^(show me |give me |any |got )?(more|others?|another( one)?|something else|next|different ones?|keep going|show me more|more please)( ones| options| cigars| please)?$/.test(low)) { if (S.f) { return answerFind(S.f, low); } if (S.sim) { return likes(S.sim, low); } }
  if (S.f && !toks(low).filter(function (w) { return V[w] && !STOPQ[w]; }).length) {
    if (/\b(cheaper|less expensive|lower price|too expensive|too much)\b/.test(low)) { var lo = Math.min.apply(null, S.list.map(function (c) { return c.low; }).concat([S.f.max || 12])); S.f.max = Math.max(2, Math.min(lo, (S.f.max || 12) * 0.7)); delete S.f.min; S.seen = {}; return answerFind(S.f, low); }
    if (/\b(stronger|fuller|bolder|more body|bigger)\b/.test(low) || /\b(milder|lighter|smoother|less strong)\b/.test(low)) { var up = /\b(stronger|fuller|bolder|more body|bigger)\b/.test(low), at = ORDER.indexOf((S.f.s || ["medium"])[up ? (S.f.s || [1]).length - 1 : 0]); at = Math.max(0, Math.min(4, at + (up ? 1 : -1))); S.f.s = at === 4 ? ["medium to full", "full"] : at === 0 ? ["mild", "mild to medium"] : [ORDER[at]]; S.seen = {}; return answerFind(S.f, low); }
  }
  /* two cigars side by side */
  if (W.indexOf("cmp") >= 0 || / (vs\.?|versus) /.test(low)) {
    var cut = low.replace(/^.*?\b(compare|difference between|which is (better|stronger|milder|cheaper)[,:]?|what'?s better[,:]?)\b/, " ").replace(/\?/g, ""), sp = cut.split(/\s+(?:vs\.?|versus|or|to|with|and|against|than)\s+/).filter(function (x) { return x.trim(); });
    for (var c1 = 1; c1 < sp.length; c1++) { var A = resolve(sp.slice(0, c1).join(" and ")), B = resolve(sp.slice(c1).join(" and ")); if (A && B) { var a = one(A), b = one(B); if (a.slug !== b.slug) { return compare(a, b); } } }
    if (S.list.length > 1 && !named(low).hits.length) { return compare(S.list[0], S.list[1]); }
  }
  var gen = !/\b(this|that|it|its)\b/.test(low) && /\b(how (do|to|should|often|long (can|do|should))|what('?s| is| are| does)|why|explain|difference|types? of|kinds? of|mean)\b/.test(low);
  var r = resolve(low);
  /* "price of the toro" or "in a robusto" after a line; "it" after a cigar */
  var T = toks(low), sizesaid = T.filter(isSize), rest = T.filter(function (w) { return !STOPQ[w] && !isSize(w) && V[w] && !FLAV[w]; });
  if (S.line && sizesaid.length && !rest.filter(function (w) { return !S.line[0].tk[w]; }).length) { var hit = S.line.filter(function (c) { return sizesaid.every(function (w) { return c.tk[w] || c.tk[w.replace(/s$/, "")]; }); }); if (hit.length) { return answerCigar(hit.sort(function (a, b) { return Object.keys(a.tk).length - Object.keys(b.tk).length || b.stock - a.stock; })[0], W); } }
  if (S.cur && !rest.length && sizesaid.length && /\b(in|the|a|as|come|have|about)\b/.test(low) && !/\$|under|recommend|suggest/.test(low)) { var sib = K.filter(function (c) { return c.base === S.cur.base && sizesaid.every(function (w) { return c.tk[w]; }); }); if (sib.length) { return answerCigar(sib[0], W); } return { html: "I don't have the " + esc(lineName([S.cur])) + " in that size.", chips: ["Anything similar?"], log: "Answered: size not on record for " + S.cur.name }; }
  if (gen && !(r && r.full && r.kind !== "lines")) { for (var k0 = 0; k0 < KB.length; k0++) { if (KB[k0][0].test(low)) { return { html: KB[k0][1], chips: kbchips(low), log: "Answered: cigar basics" }; } } }
  var ref = /\b(it|its|this|that|this one|that one|they|them|these|those)\b/.test(low);
  var tgt = S.cur || (S.line && rep(S.line)) || null;
  if (tgt && !(r && r.full) && (W.length || ref) && (ref || !rest.length) && empty(minus(filters(low), W))) { if (W.indexOf("like") >= 0) { return likes(tgt, low); } if (S.cur && ref || W.length) { return S.cur || W.indexOf("price") < 0 ? answerCigar(tgt, W.length ? W : []) : answerLine(S.line, W); } }
  if (tgt && W.indexOf("like") >= 0 && !(r && r.full)) { return likes(tgt, low); }
  if (tgt && /\b(cheaper|less expensive)\b/.test(low) && !(r && r.full)) { return likes(tgt, low, true); }
  if (r && W.indexOf("like") >= 0) { return likes(one(r), low, /\bcheap/.test(low)); }
  var f = filters(low), rec = /\b(recommend\w*|suggest\w*|what should i|looking for|something|anything|show me|find me|give me|any good|good|best|top|which cigar|want|need|cigars? (for|with|from|under)|options|ideas)\b/.test(low);
  if (r && r.kind === "cigar") { return answerCigar(r.c, W, r.fuzzy || !r.full); }
  if (r && r.kind === "line" && !(rec && (f.max || f.s))) { return answerLine(r.l, W, r.more, r.fuzzy || !r.full); }
  if (r && r.kind === "lines") {
    var qn = named(low).q.filter(function (w) { return !isSize(w) && !WRAPS[w] && !LANDS[w] && !FLAV[w]; });
    if (rec && !empty(minus(f, W)) && r.full) { f.brand = qn; var bf = find(f); if (bf.l.length) { S.f = f; return cards(bf.l.slice(0, 4), "From that name, in stock and matching what you said, I have " + bf.n + ". Start with these:", ["Show me more"], "Answered: suggestions within a brand"); } delete f.brand; }
    var LL = r.L.slice().sort(function (x, y) { return sum(y) - sum(x); }).slice(0, 5).map(function (l) { return l.slice().sort(function (a, b) { return b.stock - a.stock; })[0]; }); S.more = null;
    return cards(LL, (r.full ? "I know " + r.L.length + " different cigars by that name. " : "I don't know that exact one. The closest I have, ") + (r.full ? "The ones you find at the most stores:" : "with the most stores first:"), ["Which is the mildest?", "Which is the strongest?"], "Answered: " + LL.length + " cigars to pick from");
  }
  if (S.list.length > 1 && (m = low.match(/\bwhich (one )?(is|are|has)?\b.*\b(mildest|strongest|cheapest|best|longest)\b/))) { var P0 = S.list.slice(), key = m[3], v = { mildest: function (c) { return ORDER.indexOf(c.s) < 0 ? 9 : ORDER.indexOf(c.s); }, strongest: function (c) { return -ORDER.indexOf(c.s); }, cheapest: function (c) { return c.low || 999; }, best: function (c) { return -c.stock; }, longest: function (c) { return -c.len; } }[key]; P0.sort(function (a, b) { return v(a) - v(b); }); var w0 = P0[0]; if (key === "best") { var ob = answerCigar(w0, []); ob.html = "Best is yours to decide. This is the one the most stores carry. " + ob.html; return ob; } if (/mild|strong/.test(key) && !w0.s) { return { html: "I don't have the strength for those on record.", chips: ["Surprise me"], log: "Answered: strength not on record" }; } var oa = answerCigar(w0, key === "cheapest" ? ["price"] : key === "longest" ? ["size"] : ["strength"]); oa.html = "Of those, the " + key + ". " + oa.html; return oa; }
  for (var k = 0; k < KB.length; k++) { if (KB[k][0].test(low) && (gen || empty(f) || !rec)) { return { html: KB[k][1], chips: kbchips(low), log: "Answered: cigar basics" }; } }
  if (!empty(f) && (rec || low.split(" ").length < 9 || f.first || f.gift || f.when)) { S.seen = {}; return answerFind(f, low); }
  if (rec && /\bcigars?\b|\bsmoke\b/.test(low)) { return { html: "Happy to. Two quick things: do you like them mild or strong, and what do you want to spend on one?", chips: ["Mild, under $10", "Medium, under $15", "Strong, under $15", "I'm new to cigars"], nolog: 1 }; }
  if (/\b(homework|essay|code|python|javascript|weather|stock market|election|president|recipe|math|translate|poem|lyrics|football|movie)\b/.test(low)) { return { html: "I would only embarrass myself there. Cigars are my one subject. Want to talk about one?", chips: ["Surprise me", "How do I light a cigar?"], log: "Declined: not about cigars" }; }
  /* nothing in our records: the AI service gets the question, with the cigar's name when the question says "it" */
  return { ai: ref && tgt ? "About the " + tgt.name + " cigar: " + text : text, about: tgt };
}
function minus(f, W) { var g = Object.assign({}, f); if (W.indexOf("strength") >= 0) { delete g.s; } if (W.indexOf("wrapper") >= 0) { delete g.w; } if (W.indexOf("flavor") >= 0) { delete g.n; delete g.nw; } if (W.indexOf("drink") >= 0) { delete g.n; delete g.nw; delete g.when; delete g.s; } if (W.indexOf("made") >= 0) { delete g.m; } if (W.indexOf("size") >= 0 || W.indexOf("time") >= 0) { delete g.z; delete g.maxLen; } return g; }
function kbchips(low) { return /cut|light/.test(low) ? ["How often should I puff?", "I'm new to cigars"] : /humid|stor|mold|beetle/.test(low) ? ["How long can I keep them?"] : /wrapper|maduro|connecticut|habano|corojo/.test(low) ? ["A good maduro", "Something with a Connecticut wrapper"] : ["Surprise me"]; }
function likes(c, low, cheap) { cheap = cheap || /\bcheap|less\b/.test(low || ""); S.sim = c; S.f = null; if (!c.w && !c.s && !c.n.length) { return { html: "I don't have the blend of the " + esc(c.name) + " on record, so I can't honestly say what is close to it. Tell me what you like about it: the strength, the flavor?", chips: ["Something mild", "Something full", "Sweet and chocolatey"], log: "Answered: no blend to compare for " + c.name }; }
  var L = similar(c, cheap).filter(function (d) { return !S.seen[d.base]; }).slice(0, 4); if (!L.length) { S.seen = {}; L = similar(c, cheap).slice(0, 4); } if (!L.length) { return { html: "Nothing in stock comes close enough to the " + esc(c.name) + " for me to say so with a straight face.", chips: ["Surprise me"], log: "Answered: nothing similar" }; }
  var o = cards(L, "Close to the <b>" + esc(c.name) + "</b>" + (cheap && c.low ? " and cheaper than its " + money(c.low) : "") + ", going by wrapper, filler, strength and flavor:", ["Show me more"].concat(cheap ? [] : ["Cheaper"]), "Answered: similar to " + c.name); S.sim = c; S.cur = c; return o; }
/* ---------- records for Claude ---------- */
function rec(c) { var a = ["[[" + c.slug + "]] " + c.name]; var p = function (k, v) { if (v) { a.push(k + ": " + v); } };
  p("wrapper", c.w ? c.w + (c.w2 ? " (another store says " + c.w2 + ")" : "") : ""); p("binder", c.b); p("filler", c.f); p("made in", c.m); p("strength", c.s); p("size", c.len ? inch(c.len) + " x " + c.ring + " (about " + mins(c) + ")" : ""); p("flavor notes", c.n.join(", ")); if (c.x) { a.push("flavored or sweetened"); }
/* every amount stands alone with its own price date: the service only lets him say amounts it can read here */
  if (!c.low) { p("price", "none on record"); } else {
    p("price", "from " + money(c.low) + " a stick" + (c.buy > 1 ? " when you buy " + c.buy : c.buy === 1 ? " for a single" : "") + ", price date " + c.day + (c.stock ? "" : ", an older price; no store confirmed in stock"));
    if (c.buy > 1 && c.buy !== c.boxN) { p("those " + c.buy + " together", "about $" + Math.round(c.low * c.buy) + ", price date " + c.day); }
    if (c.stock) { a.push("in stock at " + c.stock + " store" + (c.stock > 1 ? "s" : "") + " when last checked"); }
    if (c.one) { p("one single stick", "from " + money(c.one) + ", price date " + c.oneDay); }
    if (c.box) { p("a box of " + c.boxN, "from " + money(c.box) + " a stick, price date " + c.boxDay); p("that whole box of " + c.boxN, "about $" + c.boxSum + ", price date " + c.boxDay); }
    else if (c.boxMay) { a.push("box price: listed on the cigar's page, not in this record"); } else if (c.stock) { a.push("no box in stock when last checked"); }
  }
  p("facts from", c.src); return a.join(" | "); }
function gather(text, focus) {
  var out = [], got = {}, note = [], add = function (L, n) { L.slice(0, n || 8).forEach(function (c) { if (c && !got[c.slug] && out.length < 22) { got[c.slug] = 1; out.push(c); } }); };
  var low = fold(text), W = want(low), r = resolve(low), F = (focus || []).map(function (s) { return BYSLUG[s]; }).filter(Boolean), t = F[0];
  if (W.indexOf("cmp") >= 0 || / (vs\.?|versus|or|and) /.test(low)) { low.split(/\s+(?:vs\.?|versus|or|and|to|with|than)\s+/).forEach(function (x) { var q = resolve(x); if (q && q.full) { add(q.kind === "cigar" ? [q.c] : q.kind === "line" ? [rep(q.l)].concat(sizes(q.l)) : q.L.map(rep), 3); } }); }
  if (r) { if (r.kind === "cigar") { add([r.c]); add(sizes(K.filter(function (c) { return c.base === r.c.base; })), 6); t = r.c; } else if (r.kind === "line") { add([rep(r.l)]); add(sizes(r.l), 8); if (r.more) { add(r.more.map(rep), 4); } t = rep(r.l); } else { add(r.L.slice().sort(function (x, y) { return sum(y) - sum(x); }).map(rep), 9); t = rep(r.L[0]); note.push("There are " + r.L.length + " cigars by that name; these are the best known."); } if (r.fuzzy || !r.full) { note.push("The name was not an exact match, so check with the visitor."); } }
  add(F, 5);
  if (t && (W.indexOf("like") >= 0 || /\b(cheaper|instead)\b/.test(low))) { add(similar(t, /\bcheap/.test(low)), 8); }
  var f = minus(filters(low), F.length || (r && r.kind === "cigar") ? W : []); if (!empty(f)) { if (r && r.kind !== "cigar") { f.brand = named(low).q.filter(function (w) { return !isSize(w) && !WRAPS[w] && !LANDS[w] && !FLAV[w]; }); } var q = find(f); if (!q.l.length && f.brand) { delete f.brand; q = find(f); } if (q.l.length) { note.push(q.n + " cigars in stock fit what was asked; these are among the ones sold at the most stores."); add(q.l, 10); } }
  return { text: out.map(rec).join("\n"), note: note.join(" "), slugs: out.map(function (c) { return c.slug; }) };
}
function search(q) {
  q = q || {}; var f = {}, L;
  if (q.similar_to) { var c = BYSLUG[String(q.similar_to).replace(/[\[\]]/g, "")] || one(resolve(String(q.similar_to))); if (!c) { return "No cigar by that name on record."; } L = similar(c, !!q.cheaper); if (q.max_price) { L = L.filter(function (x) { var one = x.buy > 1 && x.one ? Math.min(x.one, x.low) : x.low; return x.low && one <= +q.max_price * 1.02; }); } if (q.min_price) { L = L.filter(function (x) { return x.low >= +q.min_price; }); } return L.length ? L.slice(0, 10).map(rec).join("\n") : "Nothing in stock is close enough."; }
  if (q.name) { var g = gather(String(q.name), []); if (!q.strength && !q.wrapper && !q.max_price && !q.flavor && !q.size) { return g.text ? (g.note ? g.note + "\n" : "") + g.text : "No cigar by that name on record."; } f.brand = named(String(q.name)).q.filter(function (w) { return !isSize(w); }); }
  if (q.strength) { f.s = [].concat(q.strength).map(function (s) { return String(s).toLowerCase(); }).filter(function (s) { return ORDER.indexOf(s) >= 0; }); if (!f.s.length) { delete f.s; } }
  var g2 = filters(fold([q.wrapper || "", q.country || "", q.flavor || "", q.size || ""].join(" "))); ["w", "m", "n", "z"].forEach(function (k) { if (g2[k]) { f[k] = g2[k]; } });
  if (+q.max_price) { f.max = +q.max_price; } if (+q.min_price) { f.min = +q.min_price; } if (q.flavored === true) { f.x = 1; } if (+q.max_length) { f.maxLen = +q.max_length; } if (+q.min_length) { f.minLen = +q.min_length; }
  var r = find(f); return r.l.length ? r.n + " in stock fit. The ones sold at the most stores:\n" + r.l.slice(0, 12).map(rec).join("\n") : "Nothing in stock fits all of that. Loosen one of the filters.";
}
var API = { gather: gather, search: search, rec: rec, prettyName: pretty, load: load, reply: reply, fresh: fresh, state: function () { return S; }, bySlug: function (s) { return BYSLUG[s]; }, tell: function (c) { S.tell = c; }, look: function (c) { S.cur = c; }, esc: esc, money: money, why: why, resolve: resolve, count: function () { return N; } };
if (typeof module !== "undefined" && module.exports) { module.exports = API; } else { root.CubichiBrain = API; }
})(typeof window !== "undefined" ? window : this);
