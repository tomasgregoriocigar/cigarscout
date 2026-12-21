#!/usr/bin/env python3
"""Build the TrustedCigar scanner data files from cigar_database.db.

Rebuilt 2026-11-08 (the Nov 6 production script was ephemeral and lost).
Follows the Nov 5/6 spec recorded in scanner-production-launch-2026-11-06.md,
as amended by Tomás' rulings of Nov 26, 2026:

- RULING B (Nov 26, 2026) — ALL retailers, not just the four former trust
  vendors: a record's `prices` list carries the chosen observation from
  EVERY catalogue retailer that holds one (Best Cigar Prices, Cigar Page,
  Neptune Cigar, Smoke Inn, BnB Tobacco, Gotham Cigars, I Heart Cigars,
  GT Cigars, The Cigar Store, and Famous Smoke once loaded), sorted by
  per_stick ascending. (The field was `trust_prices`, trust vendors only,
  before this ruling; the scanner page normalises `prices` back onto the
  name its verdict code reads.) vendor_count: distinct vendors with an
  in-age observation. The owner='catalogue' restriction is UNCHANGED:
  Tomás' own tracked targets (owner='tomas-gregorio') never enter.
- RULING A (Nov 26, 2026) — 14-DAY PRICE AGE LIMIT: SUPERSEDED.
  Tomás' Dec 2/3, 2026 standing rule governs: a price is NEVER removed
  for age — every cigar shows its most recent recorded price however
  old, as "Last seen [date]"; the 14-day window sets the Verified tier
  only (VERIFIED_WINDOW_DAYS below), never display. The age cutoff that
  implemented the old ruling (AGE_CUTOFF = build date − 14 days, e.g.
  Nov 30 for a Dec 14 build) was removed from this builder on
  Dec 15, 2026 (job dec15-scanner-fix-dec15, on Claude's correction
  under Tomás' Dec 14, 2026 rulebook rule). data-meta.json therefore
  ships max_price_age_days: null and age_cutoff: null.
- MATCH SET ≠ PRICE SET (Tomás, Nov 26, 2026, second batch — supersedes
  the exclusion clause above): EVERY catalogue identity stays in the
  scanner match set, priced or not, so a cigar whose prices have all
  aged out is still RECOGNISED when scanned. Only its in-age prices
  attach. A record with no in-age price carries "prices": [] and
  "priced": false; the scanner page answers it with the cigar's name,
  "No price verified in the last 14 days", the notify-me signup, and a
  missed-scan-flow log entry that promotes the cigar to the front of
  the re-check queue. Famous identities join the match set on load,
  same design.
- MATCH SET LIMIT (Tomás, Nov 26, 2026, evening — narrows the clause
  above): the match set is limited to (a) identities that already have
  a catalogue page in the current published catalogue, plus (b) the
  Famous additions resolved through the identity-merges map. The
  qualifying keys live in match_set_allowlist.json (built by
  build_match_set_allowlist.py; regenerate it after any new catalogue
  publication or Famous load). Never-priced identities with no page
  and duplicate/scrambled filings (e.g. "E | P Carrillo Pledge Copy")
  stay OUT. An identity excluded by the limit that nevertheless holds
  in-age prices is REPORTED (stdout + match-set-exclusions.json in the
  output dir), never silently dropped. vitolas_by_line is limited to
  qualifying identities too, so an out-of-set filing contributes
  nothing to the scanner data.
- Famous Smoke: Famous rows load as ordinary owner='catalogue' targets
  whose checked_at is stamped from the CJ feed at load time, so the same
  14-day filter governs them — a feed price ages out 14 days after its
  feed verification unless the daily feed refresh re-stamps it first.
- CJ TRACKED LINK (Tomás, Nov 27, 2026): a price row whose target carries
  a non-NULL `tracked_url` (Famous Smoke Shop, from the CJ feed's LINK
  column, stored verbatim) publishes `tracked_url` as its `url`; every
  other row publishes `product_url`. The CJ `sid` field is never
  populated — nothing in the link identifies the visitor. `product_url`
  remains the canonical product identifier in storage. See
  CATALOGUE_BUILD.md, "Famous CJ tracked link".
- TWIN SAFETY NET (Tomás, Nov 28, 2026): after the records are built,
  an UNPRICED record whose identity is the same cigar as a PRICED
  record's — under the identity_merges resolution, composed with
  whole-token alias canon on line and vitola ("connecticut" -> "ct";
  trailing "." stripped from tokens, so "no." -> "no") — inherits the
  priced twin's in-age prices (union across priced twins, lowest
  per-stick per vendor, the identity-merge convention) and is marked
  priced, with `twin_prices_from` naming the source filing(s). The
  matcher and the page are untouched: the net lives entirely in this
  data build. Prices are only ever copied from a record that carries
  verified in-age prices in the same build. Rescues are reported
  (stdout + twin-report.json in the output dir).
- PAGE PATH (Tomás, Nov 28, 2026): every record carries `page`, the
  identity's catalogue page path ("/cigars/<slug>.html"), resolved from
  the catalogue build's OWN page map — the published build's gate
  report (name -> slug), each page name mapped to its snapshot identity
  via generate_cigar_pages.py's display-name construction, then carried
  to the canonical identity through the identity_merges map — the same
  resolution build_match_set_allowlist.py uses. Never a re-derived slug
  guess. A priced record that still resolves to no page is REPORTED
  (stdout + page-path-report.json in the output dir) with its reason,
  never silently shipped pathless.
- Per (identity, vendor): take each target's LATEST in-age price_history
  observation; keep the lowest per-stick among that vendor's targets
  (documented choice where multiple pack-size targets exist).
- SOLD-OUT RULE (Tomás, Nov 30, 2026: "sold-out observations never
  count as Verified prices"; builder change Dec 4, 2026): a price
  backed by an in_stock = 0 observation never carries the Verified
  tier. Per target, the newest in-stock priced observation inside the
  fixed 14-day Verified window supersedes a newer sold-out check; a
  price with no in-stock in-window backing ships with verified=false
  and can only display as "Last seen [date]". Every price entry carries
  "verified" (in-window AND not sold-out-backed); the raw stock state
  is never emitted. in_stock NULL keeps its long-standing treatment.
- vitolas_by_line: from ALL cigars rows, key norm(brand)||norm(line),
  values the distinct stored vitola names under a deterministic
  canonical-casing rule (Dec 4, 2026: majority casing per normalized
  vitola, ties to the casing on the lowest cigar id), sorted by
  (lowercase, exact string) — byte-identical across builds from
  identical DB state.
- Records carry the profile layer (strength/origin/wrapper/rating/msrp/
  notes/profile_source) so a no-price verdict can still describe the cigar.
Outputs data-meta.json + data-0/1/2.json (3 byte-balanced shards) into the
scanner push source directory.

Options: --out DIR (default: the production push source),
--as-of YYYY-MM-DD (default: today, America/New_York) — exists so tests
can isolate scope from the Verified window. (--max-age-days is still
accepted for compatibility but IGNORED: there is no price age cutoff.)
"""
import json, os, sqlite3, sys, unicodedata, re
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

DB = "/home/hatch/workspace/cigars/cigar_database.db"
OUT = "/home/hatch/workspace/goals/cigarscout-trusted-cigar-price-comparison-web-ios/hidden_files/scanner-prod-push-src/scanner"
MAX_AGE_DAYS = None   # no price age cutoff (see RULING A note above)

_args = sys.argv[1:]
def _opt(name, default):
    return _args[_args.index(name) + 1] if name in _args else default
OUT = _opt("--out", OUT)
DB = _opt("--db", DB)
_opt("--max-age-days", None)  # accepted, ignored — no age cutoff exists
_as_of = _opt("--as-of", None)
_build_date = (datetime.strptime(_as_of, "%Y-%m-%d").date() if _as_of
               else datetime.now(ZoneInfo("America/New_York")).date())
AGE_CUTOFF = None

# MATCH SET LIMIT (Tomás, Nov 26, 2026): qualifying identity keys from
# build_match_set_allowlist.py. If the allowlist file is absent the
# build proceeds unlimited but says so loudly — never silently.
ALLOWLIST = _opt("--allowlist", "/home/hatch/workspace/cigars/match_set_allowlist.json")
allow_keys = None
if os.path.exists(ALLOWLIST):
    allow_keys = set(json.load(open(ALLOWLIST))["keys"])
    print(f"match-set limit ACTIVE: {len(allow_keys)} qualifying identities ({ALLOWLIST})")
else:
    print(f"WARNING: no match-set allowlist at {ALLOWLIST} — building the "
          f"UNLIMITED match set (Tomás' Nov 26, 2026 limit not applied)",
          file=sys.stderr)

def norm(s):
    s = (s or "").lower()
    s = "".join(ch for ch in unicodedata.normalize("NFD", s) if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", s).strip()

# PAGE MAP (Tomás, Nov 28, 2026): canonical identity key -> catalogue page
# path, built from the catalogue build's own sources, exactly as
# build_match_set_allowlist.py resolves published pages: the published
# build's gate report (display name -> slug), page names mapped to
# snapshot identities through generate_cigar_pages.py's display-name
# construction, snapshot identities carried to canonical keys through
# the identity_merges map in the working copy. Inputs mirror the
# allowlist builder's and are overridable so a release run can point at
# refreshed inputs. If any input is missing the build proceeds with an
# empty map but says so loudly — never silently pathless.
GOAL_DIR = "/home/hatch/workspace/goals/cigarscout-trusted-cigar-price-comparison-web-ios"
GATE_REPORT = _opt("--gate-report", f"{GOAL_DIR}/hidden_files/seo/prod_build/gate_report.csv")
SNAP_DB = _opt("--snapshot-db", f"{GOAL_DIR}/hidden_files/fusion-2026-11-24/duplicates-work/pre-merge-snapshot-2026-11-24.db")
WORK_DB = _opt("--working-db", f"{GOAL_DIR}/hidden_files/fusion-2026-11-24/duplicates-work/cigar_database_working_2026-11-26.db")

page_map = {}
page_map_notes = {}
famous_resolved_keys = set()
if all(os.path.exists(p) for p in (GATE_REPORT, SNAP_DB, WORK_DB)):
    import csv as _csv
    _work = sqlite3.connect(f"file:{WORK_DB}?mode=ro", uri=True)
    _merges = {}
    for _ob, _ol, _ov, _nb, _nl in _work.execute(
            "SELECT old_brand, old_line, old_vitola, new_brand, new_line FROM identity_merges"):
        _merges[norm(_ob) + "|" + norm(_ol) + "|" + norm(_ov)] = norm(_nb) + "|" + norm(_nl)

    def _resolve(k):
        seen = set()
        while k in _merges and k not in seen:
            seen.add(k)
            _b, _l, _v = k.split("|", 2)
            _nb, _nl = _merges[k].split("|", 1)
            k = _nb + "|" + _nl + "|" + _v
        return k

    for _b, _l, _v in _work.execute(
            "SELECT c.brand, c.line, c.vitola FROM cigars c "
            "WHERE c.id IN (SELECT DISTINCT cigar_id FROM price_targets "
            "WHERE owner='catalogue' AND vendor='Famous Smoke Shop')"):
        famous_resolved_keys.add(_resolve(norm(_b) + "|" + norm(_l) + "|" + norm(_v)))
    _work.close()

    def _joined_name(brand, line, vitola):
        # Replicates generate_cigar_pages.py's display-name construction.
        name = " ".join(x for x in [brand, line] if x)
        return norm(f"{name} {(vitola or '').strip()}".strip())

    _snap = sqlite3.connect(f"file:{SNAP_DB}?mode=ro", uri=True)
    _snap_name_to_keys = {}
    for _b, _l, _v in _snap.execute("SELECT brand, line, vitola FROM cigars"):
        _snap_name_to_keys.setdefault(_joined_name(_b, _l, _v), set()).add(
            norm(_b) + "|" + norm(_l) + "|" + norm(_v))
    _snap.close()

    _candidates = {}   # canonical key -> {slug: page's snapshot keys}
    _unmatched_names = 0
    for _row in _csv.DictReader(open(GATE_REPORT)):
        _nm = norm(_row["name"])
        _ks = _snap_name_to_keys.get(_nm)
        if not _ks:
            _unmatched_names += 1
            continue
        for _k in _ks:
            _candidates.setdefault(_resolve(_k), {})[_row["slug"]] = _ks
    _collisions = 0
    for _ck, _slugs in _candidates.items():
        if len(_slugs) > 1:
            _collisions += 1
            # Prefer the page whose own filing IS the canonical identity
            # (the filing that holds the catalogue page); else the first
            # slug alphabetically — deterministic either way.
            _own = [s for s, ks in _slugs.items() if _ck in ks]
            _chosen = sorted(_own)[0] if _own else sorted(_slugs)[0]
        else:
            _chosen = next(iter(_slugs))
        page_map[_ck] = f"/cigars/{_chosen}.html"
    page_map_notes = {
        "gate_report_names_unmatched_to_snapshot": _unmatched_names,
        "canonical_keys_with_multiple_page_candidates": _collisions,
        "page_map_entries": len(page_map),
    }
    print(f"page map ACTIVE: {len(page_map)} canonical identities -> page paths "
          f"({GATE_REPORT}); notes: {page_map_notes}")
else:
    print("WARNING: page-map inputs missing (gate report / snapshot DB / "
          "working DB) — building WITHOUT catalogue page paths "
          "(Tomás' Nov 28, 2026 page-path rule not applied)", file=sys.stderr)

con = sqlite3.connect(DB)
con.row_factory = sqlite3.Row

# ORDER BY id: a fixed filing order, so every choice below that depends
# on filing order (representative rows, canonical vitola casing) is
# deterministic — two builds from identical DB state are byte-identical.
cigars = {r["id"]: r for r in con.execute("SELECT * FROM cigars ORDER BY id")}
# Latest observation per target, AT ANY AGE: observations with no price
# never count; a price is never excluded for age (Tomás, Dec 2/3, 2026 —
# it displays as "Last seen [date]"; only the Verified tier below is
# age-gated, by the fixed 14-day window).
#
# SOLD-OUT RULE (Tomás, Nov 30, 2026, kept in his words: "sold-out
# observations never count as Verified prices"; Dec 1, 2026: code keeps
# sold-out prices out of Verified; builder change Dec 4, 2026): the
# Verified window is the fixed 14-day display window — the ONLY age
# gate left in this builder (there is no price age cutoff). Per target, latest_verified holds the newest priced
# observation that may carry the Verified tier: checked inside the
# window with in_stock != 0 (in_stock NULL — stock never recorded —
# keeps its long-standing treatment and may carry Verified). When a
# target's newest in-age observation is sold out but an in-stock
# in-window observation exists, that in-stock observation backs the
# target's price instead (it is the target's Verified price); when no
# in-stock in-window observation exists, the newest observation still
# backs the price, emitted with verified=false so it can only ever
# display as "Last seen [date]".
VERIFIED_WINDOW_DAYS = 14
VERIFIED_CUTOFF = (_build_date - timedelta(days=VERIFIED_WINDOW_DAYS)).isoformat()

def _is_verified_tier(obs):
    return (obs["in_stock"] != 0
            and obs["checked_at"][:10] >= VERIFIED_CUTOFF)

latest = {}
latest_verified = {}
# ROW-LEVEL EXCLUSION (Tomás, Dec 20, 2026, 6:02 PM ET, Cigars chat;
# build approved 6:08 PM ET the same day): a price_history row whose
# notes carry the token ROW_EXCLUDED was ruled out individually (the
# row is never deleted or blanked). Such a row never backs a displayed
# price: it is filtered out of this selection, so the target falls
# back to its previous priced observation in both `latest` and
# `latest_verified`. The target itself is NOT excluded — its other
# rows still count and display. First use: price_history ids
# 63870-63874 (Dec 20, 2026, 2:41 PM ET re-check rows priced from a
# parent page's embedded product JSON, not the search-card read).
for r in con.execute(
    "SELECT target_id, price_per_stick, checked_at, in_stock FROM price_history "
    "WHERE price_per_stick IS NOT NULL "
    "AND COALESCE(notes, '') NOT LIKE '%ROW_EXCLUDED%' "
    "ORDER BY checked_at, id"
):
    latest[r["target_id"]] = r  # later rows overwrite -> latest wins
    if _is_verified_tier(r):
        latest_verified[r["target_id"]] = r

def _backing_obs(target_id):
    """The observation backing a target's displayed price (sold-out
    rule, above): the newest in-age observation, superseded by the
    newest in-stock in-window observation when the newest is a
    sold-out in-window check."""
    obs = latest.get(target_id)
    if obs is None:
        return None
    if obs["in_stock"] == 0 and obs["checked_at"][:10] >= VERIFIED_CUTOFF:
        ver = latest_verified.get(target_id)
        if ver is not None:
            return ver
    return obs

# Identities are normalized (brand|line|vitola) triples: the same cigar can
# exist as several cigars rows (one per contributing lane), and its prices
# and pairs only materialize when those rows merge. (Learned 2026-11-08 by
# reconciling against the Nov 6 build: 9,650 identities vs 12,408 priced
# rows, and pairs that exist only across duplicate rows.)
def ikey(c):
    return norm(c["brand"]) + "|" + norm(c["line"]) + "|" + norm(c["vitola"])

groups = {}
for c in cigars.values():
    groups.setdefault(ikey(c), []).append(c)

# per row -> vendor -> chosen observation
row_vendors = {}
for t in con.execute("SELECT * FROM price_targets WHERE owner='catalogue'"):
    # BUILD-ENGINE PARITY (Tomás, Dec 17, 2026): Catalogue EXCLUDED
    # targets never emit a scanner price — the builder honours the
    # database exclusion itself.
    if (t["notes"] or "").startswith("Catalogue EXCLUDED"):
        continue
    obs = _backing_obs(t["id"])
    if obs is None:
        continue
    vend = row_vendors.setdefault(t["cigar_id"], {})
    cur = vend.get(t["vendor"])
    cand = {
        "vendor": t["vendor"],
        "per_stick": obs["price_per_stick"],
        "checked_at": obs["checked_at"],
        # Sold-out rule (above): the tier this price may carry —
        # verified only when its backing observation is not a sold-out
        # check and was checked inside the 14-day window. The raw stock
        # state itself is never emitted: no stock information appears
        # anywhere in the scanner data.
        "verified": _is_verified_tier(obs),
        # CJ tracked link (Tomás, Nov 27, 2026): tracked_url wins when
        # present; product_url is the fallback and stays canonical.
        "url": (t["tracked_url"] if "tracked_url" in t.keys() else None)
               or t["product_url"],
        "pack_size": t["pack_size"],
    }
    if cur is None or cand["per_stick"] < cur["per_stick"]:
        vend[t["vendor"]] = cand

records = []
excluded_priced, excluded_unpriced = [], 0
no_page_priced = []
for key, rows_ in groups.items():
    vend = {}
    for c in rows_:
        for name, cand in row_vendors.get(c["id"], {}).items():
            cur = vend.get(name)
            if cur is None or cand["per_stick"] < cur["per_stick"]:
                vend[name] = cand
    # Match set limit (Tomás, Nov 26, 2026): only qualifying identities
    # ship. A priced identity excluded by the limit is recorded for the
    # exclusions report, never silently dropped.
    if allow_keys is not None and key not in allow_keys:
        if vend:
            excluded_priced.append({
                "identity": key,
                "prices": sorted(vend.values(), key=lambda x: x["per_stick"]),
            })
        else:
            excluded_unpriced += 1
        continue
    # Match set ≠ price set (Nov 26, 2026): no qualifying identity is
    # dropped here, priced or not.
    # An identity whose prices have all aged out ships with an empty
    # price list and priced=false, so the scanner still recognises it.
    # representative row: the profiled row if any, else the first row
    rep = next((c for c in rows_ if c["profile_source"]), rows_[0])
    # PERSONAL-LAYER RULE (Tomás, Nov 29, 2026): profile fields are taken
    # from CATALOGUE filings only — a cigars row contributed by
    # 'tomas-gregorio' is Tomás' personal layer and its profile fields
    # (rating, strength, origin, wrapper, notes, ...) must never reach
    # public scanner data. (Every rating in the DB sits on a personal
    # row.) Display names still come from rep; only the profile-field
    # aggregation below is restricted. Matcher logic unchanged.
    profile_rows = [c for c in rows_
                    if (c["contributed_by"] or "") != "tomas-gregorio"]
    rep_profile = next((c for c in profile_rows if c["profile_source"]),
                       profile_rows[0] if profile_rows else None)
    def first_nonnull(field):
        if rep_profile is not None:
            v = rep_profile[field]
            if v is not None:
                return v
        for c in profile_rows:
            if c[field] is not None:
                return c[field]
        return None
    # Ruling B: every retailer's in-age price, sorted by per-stick only.
    prices = sorted(vend.values(), key=lambda x: x["per_stick"])
    # Page path (Tomás, Nov 28, 2026): from the catalogue build's own
    # page map. A priced identity with no page in the current published
    # catalogue is reported with its reason, never silently pathless.
    page = page_map.get(key)
    if vend and page is None:
        if key in famous_resolved_keys:
            _reason = ("Famous addition resolved through the merges map; "
                       "no page in the current published catalogue — its "
                       "page comes with the release catalogue build")
        else:
            _reason = ("identity has no page in the current published "
                       "catalogue (not in the published build's gate report)")
        no_page_priced.append({"identity": key, "reason": _reason,
                               "vendors": sorted(vend)})
    records.append({
        "brand": rep["brand"], "line": rep["line"], "vitola": rep["vitola"],
        "length_in": first_nonnull("length_in"), "ring_gauge": first_nonnull("ring_gauge"),
        "strength": first_nonnull("strength"), "origin": first_nonnull("origin"),
        "wrapper": first_nonnull("wrapper"),
        # RATINGS GATE (Tomás, Nov 29, 2026): records carry NO rating
        # keys at all — the rating / rating_source fields that stood
        # here (always null after the personal-layer rule) are not
        # emitted, so public scanner data holds no rating field.
        "msrp": first_nonnull("msrp_per_stick"), "upc": first_nonnull("upc"),
        "notes": first_nonnull("tasting_notes"), "profile_source": first_nonnull("profile_source"),
        "prices": prices, "vendor_count": len(vend),
        "priced": bool(vend),
        "page": page,
    })

records.sort(key=lambda r: (norm(r["brand"]), norm(r["line"]), norm(r["vitola"])))

# TWIN SAFETY NET (Tomás, Nov 28, 2026): an unpriced record whose
# identity is the same cigar as a priced record's inherits the twin's
# prices. Sameness is decided by the identity_merges resolution (the
# working copy's map, the same one the page map uses) composed with
# whole-token alias canon on the line and vitola: "connecticut" ->
# "ct", and trailing "." stripped from every token ("no." -> "no").
# Brand must match exactly after norm/resolution — the sub-line guard
# is absolute: nothing here can equate two different lines, only two
# filings of one line. Prices are copied only from records that carry
# verified in-age prices in this same build; a priced record is never
# modified.
_twin_resolve = globals().get("_resolve")
if _twin_resolve is None and os.path.exists(WORK_DB):
    _wk = sqlite3.connect(f"file:{WORK_DB}?mode=ro", uri=True)
    _mg = {}
    for _ob, _ol, _ov, _nb, _nl in _wk.execute(
            "SELECT old_brand, old_line, old_vitola, new_brand, new_line FROM identity_merges"):
        _mg[norm(_ob) + "|" + norm(_ol) + "|" + norm(_ov)] = norm(_nb) + "|" + norm(_nl)
    _wk.close()

    def _twin_resolve(k, _mg=_mg):
        seen = set()
        while k in _mg and k not in seen:
            seen.add(k)
            _b, _l, _v = k.split("|", 2)
            _nb, _nl = _mg[k].split("|", 1)
            k = _nb + "|" + _nl + "|" + _v
        return k

def _alias_canon(text):
    out = []
    for t in text.split(" "):
        t = t.rstrip(".")
        if t == "connecticut":
            t = "ct"
        out.append(t)
    return " ".join(out)

def _twin_key(key):
    if _twin_resolve is not None:
        key = _twin_resolve(key)
    _b, _l, _v = key.split("|", 2)
    return _b + "|" + _alias_canon(_l) + "|" + _alias_canon(_v)

def _rkey(r):
    return norm(r["brand"]) + "|" + norm(r["line"]) + "|" + norm(r["vitola"])

_twin_groups = {}
for _r in records:
    _twin_groups.setdefault(_twin_key(_rkey(_r)), []).append(_r)
twin_rescued = []
for _tk, _grp in _twin_groups.items():
    _priced_twins = [r for r in _grp if r["priced"]]
    if not _priced_twins:
        continue
    _vend = {}
    for _p in _priced_twins:
        for _cand in _p["prices"]:
            _cur = _vend.get(_cand["vendor"])
            if _cur is None or _cand["per_stick"] < _cur["per_stick"]:
                _vend[_cand["vendor"]] = _cand
    _merged_prices = sorted(_vend.values(), key=lambda x: x["per_stick"])
    for _r in _grp:
        if _r["priced"]:
            continue
        _r["prices"] = [dict(p) for p in _merged_prices]
        _r["vendor_count"] = len(_merged_prices)
        _r["priced"] = True
        _r["twin_prices_from"] = [
            f"{p['brand']} | {p['line']} | {p['vitola']}" for p in _priced_twins]
        twin_rescued.append({
            "identity": _rkey(_r),
            "twin_prices_from": _r["twin_prices_from"],
            "prices": [(p["vendor"], p["per_stick"]) for p in _merged_prices],
        })
print(f"twin safety net: {len(twin_rescued)} unpriced records inherited "
      f"a priced twin's prices")
for _t in twin_rescued:
    print("  TWIN RESCUED:", _t["identity"], "<-", _t["twin_prices_from"],
          _t["prices"])

# CANONICAL VITOLA CASING (Dec 4, 2026): filings of one line sometimes
# disagree on a vitola's casing ("petit panetela" vs "Petit Panetela"),
# and the old set-plus-sort let build order decide which casing shipped
# — data-meta differed between builds from identical DB state. Rule:
# group the stored vitola strings by their norm() form; the canonical
# casing is the MAJORITY casing among the group's qualifying filings,
# ties broken by the casing carried on the LOWEST cigar id. One casing
# per normalized vitola is emitted, and the list is sorted by
# (lowercase, exact string) — a total order — so vitolas_by_line is
# byte-identical across builds from identical DB state.
vit_groups = {}
for c in cigars.values():
    if not c["vitola"]:
        continue
    # Match set limit (Nov 26, 2026): only qualifying identities
    # contribute vitolas to the scanner data.
    if allow_keys is not None and ikey(c) not in allow_keys:
        continue
    k = norm(c["brand"]) + "||" + norm(c["line"])
    casings = vit_groups.setdefault(k, {}).setdefault(norm(c["vitola"]), {})
    entry = casings.setdefault(c["vitola"], [0, c["id"]])
    entry[0] += 1
    if c["id"] < entry[1]:
        entry[1] = c["id"]
vitolas_by_line = {}
for k, by_norm in vit_groups.items():
    canon = []
    for casings in by_norm.values():
        canon.append(sorted(
            casings.items(),
            key=lambda kv: (-kv[1][0], kv[1][1], kv[0]))[0][0])
    vitolas_by_line[k] = sorted(canon, key=lambda s: (s.lower(), s))

# BUILD-ENGINE PARITY (Tomás, Dec 17, 2026 — "Fix that first"): three
# pieces of live state that used to live only in page/scanner post-steps
# now live in the DATABASE and are applied here, inside the builder:
#  (1) SAMPLER GATE: sampler/pack/set/assortment identities never carry
#      prices in the scanner (standing sampler vocabulary; the four named
#      one-cigar three-pack pages are the only exceptions, plus the
#      one-cigar taster save: stated count == pack_size).
#  (2) scanner_record_overrides: per-page record overrides (the Padron
#      1964 Anniversary Corona emptying, Dec 15 post-step carried in).
#  (3) scanner_restore_20261214: the Dec 14 scanner-restore carry-over —
#      class (c) records missing from a DB rebuild are appended from
#      their stored corrected payloads; class (b) merges are the twin
#      safety net's job (already above); class (a) stands removed.
_PARITY_EXC_PAGES = {
    "/cigars/drew-estate-de30-6-54-supremas-3-cigar-pack.html",
    "/cigars/nub-nuance-354-3pk-taster.html",
    "/cigars/nub-nuance-460-3pk-taster.html",
    "/cigars/my-father-flor-de-las-antillas-tubo.html",
}
_PARITY_WORD = re.compile(r"\b(samplers?|sets?|assortments?|assortiment|tasting|taster|subscription|variety)\b", re.I)
_PARITY_SLUG = re.compile(r"samplers?|assortments?|assortiment|tasting|taster|variety|subscription", re.I)
def _parity_sampler_hit(r):
    if r.get("page") in _PARITY_EXC_PAGES:
        return False
    nm = " ".join(str(r.get(k) or "") for k in ("brand", "line", "vitola"))
    if _PARITY_WORD.search(nm) or re.match(r"Gift\s+Selection\b", nm):
        return True
    return bool(_PARITY_SLUG.search(r.get("page") or ""))
def _parity_taster_save(r):
    nm = " ".join(str(r.get(k) or "") for k in ("brand", "line", "vitola"))
    if not re.search(r"taster", nm, re.I):
        return False
    if re.search(r"sampler|assortment|assortiment|variety|tasting", nm, re.I):
        return False
    m = re.search(r"(\d+)\s*pk\b", nm, re.I) or re.search(r"(\d+)\s*[- ]?pack\b", nm, re.I)
    if not m:
        return False
    return any(p.get("pack_size") == int(m.group(1)) for p in r.get("prices") or [])
_parity_sampler_cleared = 0
for _r in records:
    if _r.get("priced") and _parity_sampler_hit(_r) and not _parity_taster_save(_r):
        _r["prices"] = []; _r["vendor_count"] = 0; _r["priced"] = False
        _r["msrp"] = None; _parity_sampler_cleared += 1
print(f"parity sampler gate: {_parity_sampler_cleared} sampler-identity records unpriced")
try:
    _ov = {row[0]: row[1] for row in con.execute(
        "SELECT page, action FROM scanner_record_overrides")}
except Exception:
    _ov = {}
_parity_override_cleared = 0
for _r in records:
    if _ov.get(_r.get("page")) == "empty_prices" and _r.get("priced"):
        _r["prices"] = []; _r["vendor_count"] = 0; _r["priced"] = False
        _parity_override_cleared += 1
print(f"parity record overrides: {_parity_override_cleared} records emptied")
try:
    _restore_rows = con.execute(
        "SELECT brand, line, vitola, page, class, record_json "
        "FROM scanner_restore_20261214 WHERE record_json IS NOT NULL").fetchall()
except Exception:
    _restore_rows = []
_have = {(r.get("brand") or "", r.get("line") or "", r.get("vitola") or "",
           r.get("page") or "") for r in records}
_parity_restored = 0
for _b, _l, _v, _p, _cls, _rj in _restore_rows:
    if (_b, _l, _v, _p) not in _have:
        records.append(json.loads(_rj)); _parity_restored += 1
print(f"parity Dec 14 restore carry: {_parity_restored} records appended from DB")

stats = {
    "identities_in_match_set": len(records),
    "identities_priced": sum(1 for r in records if r["priced"]),
    "identities_unpriced": sum(1 for r in records if not r["priced"]),
    "priced_with_page": sum(1 for r in records if r["priced"] and r["page"]),
    "priced_without_page": sum(1 for r in records if r["priced"] and not r["page"]),
    "identities_excluded_by_limit": (len(excluded_priced) + excluded_unpriced)
        if allow_keys is not None else 0,
    "priced_identities_excluded_by_limit": len(excluded_priced)
        if allow_keys is not None else 0,
    "twin_rescued_records": len(twin_rescued),
    "paired": sum(1 for r in records if len(r["prices"]) >= 2),
    "single": sum(1 for r in records if len(r["prices"]) == 1),
    "any_paired": sum(1 for r in records if r["vendor_count"] >= 2),
    "catalogue_cigars": len(cigars),
    # price_history_rows is a census of ALL history rows for catalogue
    # targets (priced and NULL-price alike). ROW_EXCLUDED rows (Tomás,
    # Dec 20, 2026) still count here on purpose: exclusion removes a
    # row from price selection and the public counter, never from
    # history — the row itself is never deleted or blanked.
    "price_history_rows": con.execute(
        "SELECT COUNT(*) FROM price_history ph JOIN price_targets pt ON pt.id=ph.target_id WHERE pt.owner='catalogue'"
    ).fetchone()[0],
}
meta = {
    "generated_at": datetime.now(ZoneInfo("America/New_York")).isoformat(timespec="seconds"),
    "vendors": sorted({p["vendor"] for r in records for p in r["prices"]}),
    "max_price_age_days": MAX_AGE_DAYS,
    "age_cutoff": AGE_CUTOFF,
    "stats": stats,
    "vitolas_by_line": vitolas_by_line,
}

# 3 byte-balanced shards
blobs = [json.dumps(r, ensure_ascii=False) for r in records]
total = sum(len(b) for b in blobs)
shards, cur, cur_sz = [], [], 0
for r, b in zip(records, blobs):
    if cur and cur_sz + len(b) > total / 3 and len(shards) < 2:
        shards.append(cur); cur, cur_sz = [], 0
    cur.append(r); cur_sz += len(b)
shards.append(cur)
while len(shards) < 3:
    shards.append([])

if allow_keys is not None:
    with open(f"{OUT}/match-set-exclusions.json", "w") as f:
        json.dump({
            "ruling": "Tomás, Nov 26, 2026 — match set limited to published-"
                      "catalogue identities + Famous additions (merges map).",
            "excluded_unpriced_identities": excluded_unpriced,
            "excluded_priced_identities": excluded_priced,
        }, f, ensure_ascii=False, indent=1)
    print(f"match-set limit: excluded {excluded_unpriced} unpriced identities "
          f"and {len(excluded_priced)} PRICED identities (reported in "
          f"match-set-exclusions.json, not silently dropped)")
    for e in excluded_priced:
        print("  EXCLUDED PRICED:", e["identity"],
              [(p["vendor"], p["per_stick"]) for p in e["prices"]])

with open(f"{OUT}/twin-report.json", "w") as f:
    json.dump({
        "ruling": "Tomás, Nov 28, 2026 — twin safety net: an unpriced "
                  "record inherits the in-age prices of a priced twin "
                  "(identity_merges resolution + whole-token aliases: "
                  "connecticut -> ct, trailing '.' stripped, e.g. "
                  "no. -> no). Data build only; matcher untouched.",
        "twin_rescued_records": twin_rescued,
    }, f, ensure_ascii=False, indent=1)

with open(f"{OUT}/page-path-report.json", "w") as f:
    json.dump({
        "ruling": "Tomás, Nov 28, 2026 — every priced record carries its "
                  "catalogue page path, resolved from the catalogue "
                  "build's own page map (gate report + snapshot + "
                  "identity_merges), never a re-derived slug guess.",
        "page_map_notes": page_map_notes,
        "priced_with_page": stats["priced_with_page"],
        "priced_without_page": no_page_priced,
    }, f, ensure_ascii=False, indent=1)
print(f"page paths: {stats['priced_with_page']} priced records carry a page "
      f"path; {len(no_page_priced)} priced records have none (reported in "
      f"page-path-report.json, not silently shipped pathless)")
for e in no_page_priced:
    print("  NO PAGE (priced):", e["identity"], "—", e["reason"])

with open(f"{OUT}/data-meta.json", "w") as f:
    json.dump(meta, f, ensure_ascii=False)
for i, sh in enumerate(shards):
    with open(f"{OUT}/data-{i}.json", "w") as f:
        json.dump(sh, f, ensure_ascii=False)

profiles = sum(1 for r in records if r["profile_source"])
print("records:", len(records), "| shards:", [len(s) for s in shards])
print("stats:", stats)
print("records with profile:", profiles)
rc = [r for r in records if r["line"] == "1875 Romeos Court"]
print("Romeos Court record:", json.dumps(rc[0], ensure_ascii=False) if rc else "MISSING")
