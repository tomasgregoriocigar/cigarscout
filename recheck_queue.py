#!/usr/bin/env python3
"""Per-run worklist builder for the catalogue RE-CHECK lane (2026-11-26).

Reads the displayed-price map (recheck_queue_build.py) and the live DB,
and emits this run's worklist: per-retailer sub-queues in Tomás' priority
order, at the approved per-run caps.

Priority (Tomás, Nov 26, 2026; MC500 tier added Nov 29, 2026):
  0. Front of queue: identities listed in recheck_priority.txt (the
     band-test set, seeded Nov 26, 2026; the missed-scan catcher /
     scan-log review appends matched-but-unpriced cigars there). Every
     eligible displayed row of a listed identity, lead price first.
  M. Most-carried 500 (Tomás, Nov 29, 2026): every eligible displayed
     row of the 500 identities carried by the most retailers (distinct
     catalogue vendors in the live DB), oldest first, every retailer
     under the same rule (BCP still excluded entirely). During catch-up
     (any of the 500's displayed prices out-of-age and eligible), this
     tier may take up to HALF the run's total capacity; once the aged
     backlog is cleared it drops to a steady-state allotment of 21
     items per run. The summary prints the 500's in-age count.
  1. Each cigar's lowest displayed per-stick price (in-scope retailers
     only; a cigar whose lead price is Best Cigar Prices' has no tier-1
     candidate in this lane — BCP is excluded entirely — and is counted
     separately as tier1_blocked_bcp).
  2. Remaining displayed prices of the most-scanned cigars (Worker /stats
     hit log, top-20 per day aggregated over the days on file; if the
     read fails, this sub-order is empty and pair status governs), then
     pair status: cigars holding two or more displayed prices before
     single-price cigars.
  3. Everything else, oldest last-verified check first.

Eligibility: mapped target; vendor != 'Best Cigar Prices'; target not
marked no-price-found; target not marked EXCLUDED (price_targets.notes
opening 'Catalogue EXCLUDED' — never selected, Tomás' L-1 condition,
Dec 5, 2026); target not inside the weekly retry hold (latest
validation rejection — GUARD_SKIP / ARITH_FAIL / binder — less than
WEEKLY_RETRY_DAYS old, from the rejection ledger recheck_write.py
appends to and the dated 'no variant binding' UNVERIFIED rows; Tomás,
Dec 6, 2026: a rejected candidate is retried at most once a week);
latest verified check at least REENTRY_DAYS old;
no re-check attempt already today. EXEMPTION (Tomás, Nov 30, 2026): feed-dated prices (Famous Smoke Shop) skip the REENTRY_DAYS gate — a feed date is not a page check, so Famous targets are eligible immediately; the gate still applies to every page-checked price. A target whose latest verified record
is fresher than the map's displayed row (another lane landed first) is
judged by the fresher record.

Caps per run (the existing lanes' daily capacities spread over this
job's 3-hour cadence): Neptune 60 (500/day), Cigar Page 45 (360/day),
Gotham 30 (240/day), under-review group (The Cigar Store, BnB Tobacco,
I Heart Cigars, GT Cigars, Smoke Inn) 200 combined (1,600/day), Famous
Smoke Shop 30 (browser sub-queue, Tomás, Nov 29, 2026; inert until
live since the Dec 1, 2026 displayed-map rebuild put Famous rows in the map).

Neptune idle-fill (Tomás' ruling, Nov 29, 2026; implemented Nov 30):
after the caps and the MC500 allotment are applied, Neptune absorbs
the capacity the other buckets left unused — further eligible Neptune
items in normal priority order — up to a 335-item run total
(60+45+30+200). The Famous bucket is separate browser work and does
not count toward the 335. The summary states Neptune's base-cap and
idle-fill counts separately.

Browser-hold non-emission (Tomás, Dec 6, 2026): while the browser
sub-queue hold stands, targets that can ONLY be worked through a
held browser sub-queue — Famous Smoke Shop (its prices bind only
from the rendered page) and Smoke Inn (its prices render only in
the browser) — are NOT emitted as worklist items. No eligibility
rule changes: they stay in the tier lists exactly as before, but
selection skips them, counts them in the header as
browser_held_not_emitted by retailer, and leaves them for their
sub-queues. The emitted worklist is then plain-text-fetch work
under the existing priority order and caps, backfilled as usual
(Neptune idle-fill included). The switch is BROWSER_HELD_VENDORS
below: remove a retailer from the set — one line — the day Tomás
lifts the hold for that sub-queue.

Parked targets (Tomás, Dec 10, 2026): targets listed in
recheck_parked_targets.json — needs_browser (Cigar Page configurator
targets) and dead_url_first_encounter (Cigar Page home-page redirect
targets, first-encounter unverified only, NO terminal marks) — are
excluded from the text-fetch worklist and counted in the header as
parked_counts, until a browser lane passes its guard test after
Dec 18 and Tomás rules the park lifted. The park is data-driven
from that file, not a date check. A third set,
search_card_parked_dec20 (Tomás, Dec 20, 2026), holds the Cigar
Page targets that still failed the search-card dry run of
Dec 20, 2026; same exclusion and parked_counts treatment.

Lapse-first order (Tomás, Dec 10, 2026): within the existing tier
structure, eligible items are ordered by lapse proximity — days
since the displayed price's last check, oldest first (nearest to
or past the 14-day verified lapse first).

Worklist search URL (Tomás, Dec 21, 2026): every Cigar Page item in
the worklist also carries search_url — the exact Cigar Page search
URL for the target's exact child label, built here at queue time
(cp_child_label below: a stored pack text that already carries the
full child label is the label; otherwise the label is the cigar's
name plus its pack text; the label is URL-encoded with quote_plus,
spaces as '+'). The fetcher uses the worklist URL verbatim and
never builds a search URL of its own. A Cigar Page target whose
label cannot be formed from the data the queue holds is emitted
without search_url and counted in the header as
no_worklist_search_url (NO_WORKLIST_SEARCH_URL); the fetcher skips
such an item under that code. Non-Cigar-Page items are untouched.

Output: hidden_files/recheck/worklist_<YYYY-MM-DD>_<HHMM>.json + summary.
Nothing is written to the database.
"""
import html, json, os, sqlite3, sys, urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timedelta
from urllib.parse import quote_plus

DB = "/home/hatch/workspace/cigars/cigar_database.db"
BASE = ("/home/hatch/workspace/goals/cigar-database-and-price-monitoring"
        "/hidden_files/recheck")
MAP = os.path.join(BASE, "recheck_displayed_map.json")
PRIORITY = os.path.join(BASE, "recheck_priority.txt")
KEY_FILE = ("/home/hatch/workspace/goals/cigarscout-trusted-cigar-price-"
            "comparison-web-ios/hidden_files/miss_key.txt")
STATS_URL = "https://trustedcigar-band-vision.gregoriodigital.workers.dev/stats"
LEDGER = "/home/hatch/workspace/cigars/recheck_rejections.jsonl"
PARK_FILE = "/home/hatch/workspace/cigars/recheck_parked_targets.json"

def parked_targets():
    """Parked target ids by set, from recheck_parked_targets.json
    (Tomás, Dec 10, 2026). Missing file = no park."""
    out = {"needs_browser": set(), "dead_url_first_encounter": set(),
           "search_card_parked_dec20": set(), "gotham_parked_dec21": set()}
    try:
        d = json.load(open(PARK_FILE))
        for k in out:
            for e in d.get(k) or []:
                out[k].add(int(e["target_id"]))
    except FileNotFoundError:
        pass
    return out
WEEKLY_RETRY_DAYS = 7  # a rejected candidate is retried at most once
                       # a week (Tomás, Dec 6, 2026)
REENTRY_DAYS = 10
GROUP = {"The Cigar Store", "BnB Tobacco", "I Heart Cigars", "GT Cigars",
         "Smoke Inn"}
CAPS = {"Neptune Cigar": 60, "Cigar Page": 45, "Gotham Cigars": 30,
        "GROUP": 200, "FAMOUS": 30}
RUN_TOTAL = 335  # non-Famous run total (60+45+30+200) that the Neptune
                 # idle-fill tops up to (Tomás, Nov 29, 2026)
FAMOUS = "Famous Smoke Shop"
SMOKE_INN = "Smoke Inn"
# BROWSER HOLD (Tomás, Dec 6, 2026): while the browser sub-queue
# hold stands, these vendors' targets are never emitted as worklist
# items — they can only be worked through their held browser
# sub-queues. They are counted in the header as
# browser_held_not_emitted and left for the sub-queues. Remove a
# vendor from this set (one line per retailer) the day the hold
# lifts for its sub-queue.
BROWSER_HELD_VENDORS = {FAMOUS, SMOKE_INN}
MC500_STEADY = 21  # steady-state MC500 allotment per run (Tomás, Nov 29, 2026)

def bucket(vendor):
    if vendor in GROUP:
        return "GROUP"
    if vendor == FAMOUS:
        return "FAMOUS"
    return vendor

CP_SEARCH_BASE = "https://www.cigarpage.com/search.php?search_query="

def cp_child_label(name_parts, map_pack, pack_desc):
    """The target's exact child label for the Cigar Page search-card
    read, formed from the data the queue holds (Tomás, Dec 21, 2026):
    the cigar's brand/line/vitola from the cigars table, and its pack
    text (the displayed map's pack text, or price_targets'
    pack_description). A stored pack text that already carries the
    full child label — it opens with the brand and carries no
    annotation — IS the label (e.g. "Crowned Heads La Vereda No. 52
    10pk"); otherwise the label is the cigar's name plus the pack
    text. HTML entities in stored pack texts are decoded first (the
    map carries e.g. &#x27; for an apostrophe). Returns None when no
    label can be formed (no name, and no pack text to attach one
    to): the caller emits the item without a search_url and counts
    it under NO_WORKLIST_SEARCH_URL."""
    parts = []
    for p in name_parts:
        if p and p.strip():
            parts.append(" ".join(p.split()))
    name = " ".join(parts)
    cands = []
    for c in (map_pack, pack_desc):
        if c and c.strip():
            c = " ".join(html.unescape(c).split())
            if c not in cands:
                cands.append(c)
    if not name:
        return None
    brand = parts[0].lower() if parts else ""
    for c in cands:
        if (brand and c.lower().startswith(brand)
                and "spelling" not in c.lower()
                and "smallest" not in c.lower()):
            return c
    if cands:
        return name + " " + cands[0]
    return None

def cp_search_url(label):
    """The exact search URL for a child label: quote_plus encoding,
    spaces as '+', every other reserved character percent-encoded
    (UTF-8 for non-ASCII), so a decode of the query term returns the
    label character for character."""
    return CP_SEARCH_BASE + quote_plus(label)

def mc500_identities(con):
    """The 500 identities carried by the most retailers: distinct
    catalogue vendors per identity in the live DB, identity keys in the
    displayed map's format (brand|line|vitola, lowercase). Ties break
    by identity key ascending so the set is reproducible."""
    out = set()
    for b, l, v, _n in con.execute(
            "SELECT lower(c.brand), lower(c.line), lower(c.vitola), "
            "COUNT(DISTINCT pt.vendor) AS nv "
            "FROM cigars c JOIN price_targets pt ON pt.cigar_id = c.id "
            "AND pt.owner = 'catalogue' "
            "GROUP BY 1, 2, 3 ORDER BY nv DESC, 1, 2, 3 LIMIT 500"):
        out.add("|".join([b or "", l or "", v or ""]))
    return out

def priority_entries():
    """Front-of-queue identities (tier 0), in file order. Format per
    line: brand|line|vitola (lowercase). An identity matches when its
    brand equals the entry's, its line starts with the entry's line
    (empty matches all), and its vitola equals the entry's vitola
    (empty matches all)."""
    out = []
    try:
        for raw in open(PRIORITY):
            line = raw.strip()
            if not line or line.startswith("#"):
                continue
            parts = (line.split("|") + ["", "", ""])[:3]
            out.append(tuple(p.strip() for p in parts))
    except FileNotFoundError:
        pass
    return out

def priority_rank(identity, entries):
    b, l, v = (identity.split("|") + ["", "", ""])[:3]
    for i, (eb, el, ev) in enumerate(entries):
        if b == eb and l.startswith(el) and (not ev or v == ev):
            return i
    return None

def scan_ranking():
    """identity -> total scans across the days the Worker /stats returns.
    Returns (dict, note). Failure is not fatal: pair status still orders
    tier 2, and the note says the hit log could not be read."""
    try:
        key = open(KEY_FILE).read().strip()
        # curl, not urllib: Cloudflare bans the urllib client signature
        # (error 1010) on this Worker; curl passes, as the missed-scan
        # catcher's reads do.
        import subprocess
        out = subprocess.run(
            ["curl", "-s", "--max-time", "30", "-H",
             "Authorization: Bearer " + key, STATS_URL],
            capture_output=True, text=True, timeout=40)
        data = json.loads(out.stdout)
        rank = Counter()
        for day, d in (data.get("days") or {}).items():
            for e in d.get("top") or []:
                rank[e["cigar"]] += e["scans"]
        return dict(rank), f"hit log read: {len(data.get('days') or {})} days, {len(rank)} identities"
    except Exception as e:
        return {}, f"hit log NOT read ({type(e).__name__}); pair status governs tier 2"

def weekly_retry_held(con, tids, today_d):
    """Target ids whose latest validation rejection is less than
    WEEKLY_RETRY_DAYS old (Tomás, Dec 6, 2026). Two sources, latest
    date per target wins: the rejection ledger (recheck_write.py
    appends GUARD_SKIP / ARITH_FAIL / BINDER lines there) and the
    dated UNVERIFIED 'no variant binding' price_history rows the
    binder path wrote before the ledger existed."""
    latest = {}
    try:
        for raw in open(LEDGER):
            raw = raw.strip()
            if not raw:
                continue
            try:
                e = json.loads(raw)
                d = datetime.strptime(e["ts"][:10], "%Y-%m-%d").date()
                tid = int(e["target_id"])
            except Exception:
                continue
            if tid not in latest or d > latest[tid]:
                latest[tid] = d
    except FileNotFoundError:
        pass
    CH = 800
    for i in range(0, len(tids), CH):
        part = tids[i:i + CH]
        q = ",".join("?" * len(part))
        for tid, d in con.execute(
                "SELECT target_id, MAX(date(checked_at)) FROM price_history "
                f"WHERE target_id IN ({q}) AND notes LIKE '%UNVERIFIED%' "
                "AND lower(notes) LIKE '%no variant binding%' "
                "GROUP BY target_id", part):
            if d:
                dd = datetime.strptime(d, "%Y-%m-%d").date()
                if tid not in latest or dd > latest[tid]:
                    latest[tid] = dd
    return {tid for tid, d in latest.items()
            if 0 <= (today_d - d).days < WEEKLY_RETRY_DAYS}

def main():
    now = datetime.now()
    today = now.strftime("%Y-%m-%d")
    cutoff = (now - timedelta(days=REENTRY_DAYS)).strftime("%Y-%m-%d")
    m = json.load(open(MAP))
    rows = m["rows"]
    rank, rank_note = scan_ranking()

    con = sqlite3.connect(DB)
    con.execute("PRAGMA busy_timeout=30000")
    mc500 = mc500_identities(con)
    tids = [r["target_id"] for r in rows]
    latest, tinfo, attempted = {}, {}, set()
    CH = 800
    for i in range(0, len(tids), CH):
        part = tids[i:i + CH]
        q = ",".join("?" * len(part))
        for tid, per, cat in con.execute(
                "SELECT target_id, price_per_stick, checked_at FROM price_history "
                f"WHERE target_id IN ({q}) AND price_per_stick IS NOT NULL "
                "AND COALESCE(notes,'') NOT LIKE '%UNVERIFIED%' "
                "ORDER BY checked_at DESC, id DESC", part):
            if tid not in latest:
                latest[tid] = (per, (cat or "")[:10])
        chunk_info = {}
        for tid, url, notes, pdesc, cid in con.execute(
                "SELECT id, product_url, notes, pack_description, cigar_id "
                f"FROM price_targets WHERE id IN ({q})", part):
            chunk_info[tid] = (url, notes or "", pdesc or "", cid)
        cids = [v[3] for v in chunk_info.values() if v[3] is not None]
        names = {}
        if cids:
            cq = ",".join("?" * len(cids))
            for cid, brand, line, vitola in con.execute(
                    "SELECT id, brand, line, vitola FROM cigars "
                    f"WHERE id IN ({cq})", cids):
                names[cid] = (brand, line, vitola)
        for tid, (url, notes, pdesc, cid) in chunk_info.items():
            tinfo[tid] = (url, notes, pdesc,
                          names.get(cid, (None, None, None)))
        for (tid,) in con.execute(
                "SELECT DISTINCT target_id FROM price_history "
                f"WHERE target_id IN ({q}) AND date(checked_at)=date('now','localtime') "
                "AND notes LIKE 'RECHECK%'", part):
            attempted.add(tid)
    held = weekly_retry_held(con, tids, now.date())
    con.close()
    parked = parked_targets()
    parked_all = (parked["needs_browser"] | parked["dead_url_first_encounter"]
                  | parked["search_card_parked_dec20"] | parked["gotham_parked_dec21"])

    # current displayed state per mapped row (fresher DB record wins)
    state = []
    for r in rows:
        tid = r["target_id"]
        per, d = latest.get(tid, (r["price"], r["date"]))
        url, notes, pdesc, name_parts = tinfo.get(
            tid, (None, "", "", (None, None, None)))
        state.append({**r, "cur_price": round(per, 2), "cur_date": d,
                      "url": url,
                      "cp_label": (cp_child_label(name_parts, r["pack"],
                                                  pdesc)
                                   if r["vendor"] == "Cigar Page" else None),
                      "terminal": "no-price-found" in notes,
                      "excluded": notes.startswith("Catalogue EXCLUDED"),
                      "attempted_today": tid in attempted,
                      "parked": tid in parked_all,
                      "weekly_held": tid in held})
    by_ident = defaultdict(list)
    for s in state:
        if not s["terminal"] and not s["excluded"]:
            by_ident[s["identity"]].append(s)

    # Parked counts for the header: parked targets present in the map.
    parked_counts = {
        k: len({s["target_id"] for s in state if s["target_id"] in ids})
        for k, ids in parked.items()}

    def eligible_base(s):
        if (s["vendor"] == "Best Cigar Prices" or s["terminal"]
                or s["excluded"] or s["attempted_today"] or s["parked"]):
            return False
        if s["vendor"] == FAMOUS:
            # Feed-dated prices (Tomás, Nov 30, 2026): a feed date is
            # not a page check, so Famous targets are EXEMPT from the
            # 10-day re-entry gate and are eligible immediately. The
            # gate still applies to every page-checked price.
            return True
        return s["cur_date"] <= cutoff

    def eligible(s):
        # Weekly retry hold (Tomás, Dec 6, 2026): every other rule is
        # unchanged; a target inside the hold is simply not eligible.
        return eligible_base(s) and not s["weekly_held"]

    # Targets this rule alone keeps out of the run: inside the hold
    # but otherwise eligible. Reported in the worklist header.
    weekly_retry_held_count = len({s["target_id"] for s in state
                                   if s["weekly_held"]
                                   and eligible_base(s)})

    entries = priority_entries()
    tier0 = []
    tierm = []  # most-carried 500 (Tomás, Nov 29, 2026)
    tier1, tier1_blocked_bcp, tier2, tier3 = [], 0, [], []
    for ident, ss in by_ident.items():
        rk = priority_rank(ident, entries)
        if rk is not None:
            # tier 0: every eligible displayed row of a front-of-queue
            # identity, lead price first; the identity skips tiers 1-3.
            rows0 = sorted((s for s in ss if eligible(s)),
                           key=lambda s: s["cur_price"])
            for s in rows0:
                s["_rk"] = rk
                tier0.append(s)
            continue
        lead = min(ss, key=lambda s: s["cur_price"])
        rest = [s for s in ss if s is not lead]
        if lead["vendor"] == "Best Cigar Prices":
            tier1_blocked_bcp += 1
        if ident in mc500:
            # MC500 tier: every eligible displayed row of the identity,
            # oldest first (sorted after the loop); skips tiers 1-3.
            tierm.extend(s for s in ss if eligible(s))
            continue
        if lead["vendor"] != "Best Cigar Prices" and eligible(lead):
            tier1.append(lead)
        # remaining eligible rows fall to tier 2 / 3 by ranking + pair status
        for s in rest:
            if eligible(s):
                (tier2 if (ident in rank or len(ss) >= 2) else tier3).append(s)
        if lead["vendor"] != "Best Cigar Prices" and not eligible(lead):
            pass  # lead already fresh; nothing owed for this cigar in tier 1
        # in-scope non-lead rows of single-price cigars land in tier 3 above;
        # a BCP-led cigar's in-scope rows still get worked via tier 2/3.
    # Lapse-first order (Tomás, Dec 10, 2026): within each tier,
    # oldest displayed check first (nearest to / past the 14-day
    # verified lapse first); tier 0 keeps its file-rank grouping,
    # tier 2 keeps scan/pair status only as tie-breakers after lapse.
    tier2.sort(key=lambda s: (s["cur_date"],
                              -rank.get(s["identity"], 0),
                              0 if len(by_ident[s["identity"]]) >= 2 else 1))
    tier1.sort(key=lambda s: s["cur_date"])
    tier3.sort(key=lambda s: s["cur_date"])
    tier0.sort(key=lambda s: (s["_rk"], s["cur_date"], s["cur_price"]))
    tierm.sort(key=lambda s: s["cur_date"])

    # MC500 mode (Tomás, Nov 29, 2026): catch-up while any eligible
    # MC500 row is out-of-age (older than the 14-day display window);
    # the tier may then take up to half the run's total capacity. Once
    # the aged backlog is cleared, the steady-state allotment applies.
    age_cutoff = (now - timedelta(days=14)).strftime("%Y-%m-%d")
    mc500_backlog = sum(1 for s in tierm if s["cur_date"] <= age_cutoff)
    if mc500_backlog > 0:
        mc500_mode = "catch-up"
        # Half of this run: half the capacity of the buckets that
        # actually hold eligible work this run (bucket caps bind first,
        # so half of nominal capacity would overstate the run).
        live_caps = {bucket(s["vendor"]) for s in tierm + tier1 + tier2
                     + tier3 + tier0}
        mc500_allotment = max(1, sum(CAPS[b] for b in live_caps) // 2)
    else:
        mc500_mode = "steady state"
        mc500_allotment = MC500_STEADY
    mc500_state = [s for s in state
                   if s["identity"] in mc500 and not s["terminal"]
                   and not s["excluded"]]
    mc500_targets_total = len(mc500_state)
    mc500_in_age = sum(1 for s in mc500_state if s["cur_date"] >= age_cutoff)

    ordered = ([(0, s) for s in tier0] + [("M", s) for s in tierm]
               + [(1, s) for s in tier1]
               + [(2, s) for s in tier2] + [(3, s) for s in tier3])
    counts = Counter()
    worklist = []
    no_search_url = 0
    mc500_taken = 0
    held_not_emitted = Counter()
    elig_by_vendor = Counter(s["vendor"] for _, s in ordered)
    for tier, s in ordered:
        if s["vendor"] in BROWSER_HELD_VENDORS:
            # Browser hold (Tomás, Dec 6, 2026): never emitted while
            # the hold stands; counted for the header and left for
            # its sub-queue. Consumes no bucket cap and no MC500
            # allotment, so plain-read work backfills behind it.
            held_not_emitted[s["vendor"]] += 1
            continue
        if tier == "M":
            if mc500_taken >= mc500_allotment:
                continue
        b = bucket(s["vendor"])
        if counts[b] >= CAPS[b]:
            continue
        counts[b] += 1
        if tier == "M":
            mc500_taken += 1
        item = {
            "target_id": s["target_id"], "vendor": s["vendor"],
            "identity": s["identity"], "page": s["page"], "tier": tier,
            "mc500": tier == "M",
            "url": s["url"], "expected_per_stick": s["cur_price"],
            "displayed_date": s["cur_date"], "pack": s["pack"]}
        if s["vendor"] == "Cigar Page":
            # Worklist search URL (Tomás, Dec 21, 2026): the item
            # carries the exact search URL for its child label; an
            # unformable label emits no search_url and is counted
            # under NO_WORKLIST_SEARCH_URL.
            if s["cp_label"]:
                item["search_url"] = cp_search_url(s["cp_label"])
            else:
                no_search_url += 1
        worklist.append(item)
    # Neptune idle-fill (Tomás' ruling, Nov 29, 2026; implemented
    # Nov 30): with the caps and the MC500 allotment applied, Neptune
    # absorbs the capacity the other buckets left unused, up to a
    # RUN_TOTAL-item non-Famous run. Fill items are the next eligible
    # Neptune rows in normal priority order; tier M rows stay governed
    # by the MC500 allotment alone and are never used as fill.
    neptune_base = counts["Neptune Cigar"]
    non_famous = sum(v for b, v in counts.items() if b != "FAMOUS")
    idle_fill = 0
    if non_famous < RUN_TOTAL:
        selected = {w["target_id"] for w in worklist}
        for tier, s in ordered:
            if non_famous >= RUN_TOTAL:
                break
            if tier == "M" or s["vendor"] != "Neptune Cigar":
                continue
            if s["target_id"] in selected:
                continue
            counts["Neptune Cigar"] += 1
            non_famous += 1
            idle_fill += 1
            worklist.append({
                "target_id": s["target_id"], "vendor": s["vendor"],
                "identity": s["identity"], "page": s["page"], "tier": tier,
                "mc500": False, "idle_fill": True,
                "url": s["url"], "expected_per_stick": s["cur_price"],
                "displayed_date": s["cur_date"], "pack": s["pack"]})
    os.makedirs(BASE, exist_ok=True)
    out = os.path.join(BASE, "worklist_" + now.strftime("%Y-%m-%d_%H%M") + ".json")
    with open(out, "w") as f:
        json.dump({"built": now.strftime("%Y-%m-%d %H:%M"), "rank_note": rank_note,
                   "parked_counts": parked_counts,
                   "weekly_retry_held": weekly_retry_held_count,
                   "no_worklist_search_url": no_search_url,
                   "browser_held_not_emitted": dict(held_not_emitted),
                   "mc500_mode": mc500_mode,
                   "mc500_in_age": mc500_in_age,
                   "mc500_targets_total": mc500_targets_total,
                   "mc500_aged_backlog_eligible": mc500_backlog,
                   "neptune_base": neptune_base,
                   "neptune_idle_fill": idle_fill,
                   "run_total_target": RUN_TOTAL,
                   "items": worklist}, f, indent=1)
    print("rank:", rank_note)
    print("parked (Tomás, Dec 10, 2026; recheck_parked_targets.json):",
          parked_counts)
    print("weekly retry held (latest rejection <7 days old):",
          weekly_retry_held_count)
    print("Cigar Page items without a worklist search URL "
          "(NO_WORKLIST_SEARCH_URL):", no_search_url)
    print("browser-held not emitted (Tomás, Dec 6, 2026 hold):",
          dict(held_not_emitted))
    print("map rows:", len(rows), "| ambiguous excluded at build:",
          len(m.get("ambiguous") or []), "| unmatched:", len(m.get("unmatched") or []))
    print("MC500:", mc500_mode, "| in-age", mc500_in_age, "of",
          mc500_targets_total, "targets | aged backlog eligible:",
          mc500_backlog, "| allotted this run:", mc500_allotment,
          "| taken:", mc500_taken)
    print("eligible queue by tier: T0", len(tier0), "+ TM", len(tierm),
          "+ T1", len(tier1),
          "+ T2", len(tier2), "+ T3", len(tier3), "=", len(ordered))
    print("tier-1 blocked (lead price is BCP's):", tier1_blocked_bcp)
    print("eligible by vendor:", dict(elig_by_vendor))
    print("this run selected:", len(worklist), dict(counts))
    print("Neptune", neptune_base, "+", idle_fill, "idle-fill =",
          neptune_base + idle_fill)
    print("worklist:", out)

if __name__ == "__main__":
    main()
