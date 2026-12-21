#!/usr/bin/env python3
"""Guarded single-row writer for the catalogue RE-CHECK lane (2026-11-26).

Values come only from the caller's in-context first-hand fetch evidence.
Guards, re-read at write time:
  - target is not marked EXCLUDED (notes opening 'Catalogue EXCLUDED') —
    refused outright with EXCLUDED_REFUSED in every mode (Tomás' L-1
    condition, Dec 5, 2026: the lane never writes or verifies a price
    for an EXCLUDED target);
  - target exists, owner='catalogue';
  - vendor is never 'Best Cigar Prices' (Tomás' ruling, Nov 26, 2026: the
    BCP browser lane stays off; no BCP fetches or writes in this lane);
  - target is not marked no-price-found (another lane resolved it first);
  - for 'priced': the target's latest verified per-stick still equals
    EXPECTED_PER (the displayed price this re-check set out to verify) —
    if it moved, another writer landed first: GUARD_SKIP;
  - one re-check attempt per target per day (priced or unverified);
  - SEARCH-CARD EVIDENCE GUARD (PROPOSED Dec 21, 2026 — Tomás, Cigars
    chat, Dec 21, 2026, 9:39 AM ET: "From now, no delegated fetcher
    writes a price. Only the lane's own search-card read writes."):
    for a Cigar Page 'priced' write, EVIDENCE must open with the
    search-card citation the lane's own search-card read emits, in this
    exact form:
      SEARCHCARD search_url="https://www.cigarpage.com/search.php?search_query=<exact child name>" card_title="<exact child card title incl. pack label>" card_price="$<card pack price, 2 decimals>"
    followed by any free-text evidence. The cited card price must
    equal the PACK_PRICE being written (to the cent). Any other
    evidence form — a parent page embedded-JSON citation, a delegated
    fetcher's handoff text, a bare price quote — is refused before any
    INSERT with EVIDENCE_NOT_SEARCH_CARD and counted as failed, never
    written. The check runs after the target-level refusals above and
    before the displayed-price and arithmetic guards. Scope: Cigar
    Page only, the one retailer read by the search-card method; priced
    writes for every other retailer keep the existing first-hand
    text-fetch evidence form, unchanged. Whether an equivalent
    citation form should be required for other retailers is an open
    question for Claude and Tomás, not settled by this change.
Lock discipline: busy timeout, retry 3x on SQLite lock (CATALOGUE_BUILD.md).

Rejection ledger (Tomás, Dec 6, 2026 — "Retry cap: yes to the writer
change as proposed"): GUARD_SKIP and ARITH_FAIL return before any
INSERT, so those validation rejections were recorded nowhere the queue
could read and the weekly retry cap could not bind them. Every
GUARD_SKIP / ARITH_FAIL outcome, and every binder rejection (the
'unverified' mode whose reason is a no-variant-binding failure, logged
when its UNVERIFIED row is written), now appends one dated line to
recheck_rejections.jsonl, which recheck_queue.py reads to hold a
rejected target for 7 days. The ledger is advisory: appending never
changes a return value or a database write. The proposed search-card
guard's EVIDENCE_NOT_SEARCH_CARD outcome returns before any INSERT
the same way and is logged the same way, so the queue can see it.

Usage:
  recheck_write.py priced TARGET_ID EXPECTED_PER PACK_PRICE PER_STICK IN_STOCK PACK_SIZE PACK_DESC EVIDENCE
  recheck_write.py unverified TARGET_ID REASON
  recheck_write.py terminal TARGET_ID REASON
"""
import json, re, sqlite3, sys, time
from datetime import datetime

DB = "/home/hatch/workspace/cigars/cigar_database.db"
LEDGER = "/home/hatch/workspace/cigars/recheck_rejections.jsonl"
TODAY = datetime.now().strftime("%Y-%m-%d")

# Search-card citation (see module docstring): the fixed opening form
# the lane's own Cigar Page search-card read emits as EVIDENCE. The
# pattern pins the search URL's shape, requires a non-empty exact
# child card title, and captures the cited card pack price so the
# guard can reconcile it against the pack price being written.
SEARCHCARD_RE = re.compile(
    r'^SEARCHCARD search_url="(?P<url>https://www\.cigarpage\.com/'
    r'search\.php\?search_query=[^"]+)"'
    r' card_title="(?P<title>[^"]+)"'
    r' card_price="\$(?P<price>[0-9]+\.[0-9]{2})"')

def searchcard_refusal(evidence, pack_price):
    """None when EVIDENCE is a search-card citation whose cited card
    price equals PACK_PRICE (to the cent); otherwise the refusal
    reason for an EVIDENCE_NOT_SEARCH_CARD outcome."""
    m = SEARCHCARD_RE.match(evidence or "")
    if not m:
        return "evidence does not open with the SEARCHCARD citation"
    if abs(float(m.group("price")) - pack_price) > 0.011:
        return ("cited card price $" + m.group("price")
                + " does not equal the pack price being written")
    return None

def log_rejection(tid, outcome, reason):
    """Append one rejection line to the ledger (see module docstring).
    Fields: ts (ISO, run date), target_id, outcome, reason. A ledger
    failure is swallowed: it must never change the writer's result."""
    try:
        with open(LEDGER, "a") as f:
            f.write(json.dumps({
                "ts": datetime.now().isoformat(timespec="seconds"),
                "target_id": tid, "outcome": outcome,
                "reason": reason}) + "\n")
    except Exception:
        pass

def attempt(fn):
    for i in range(3):
        try:
            con = sqlite3.connect(DB, timeout=30)
            con.execute("PRAGMA busy_timeout=30000")
            r = fn(con)
            con.commit()
            con.close()
            return r
        except sqlite3.OperationalError as e:
            if "locked" in str(e) and i < 2:
                time.sleep(3)
                continue
            raise

def marker_suffix(notes):
    # Trust-gate retirement (Tomás, Nov 26, 2026): VALIDATING PRICING /
    # UNDER REVIEW markers in existing notes are historical data only
    # and are never carried into new notes.
    return ""

def main():
    mode = sys.argv[1]
    tid = int(sys.argv[2])
    def work(con):
        row = con.execute(
            "SELECT vendor, owner, notes FROM price_targets WHERE id=?",
            (tid,)).fetchone()
        if row is None:
            return "MISSING"
        vendor, owner, notes = row[0], row[1], row[2] or ""
        if notes.startswith("Catalogue EXCLUDED"):
            return "EXCLUDED_REFUSED"
        if owner != "catalogue":
            return "GUARD_SKIP owner=" + owner
        if vendor == "Best Cigar Prices":
            return "BCP_REFUSED"
        if "no-price-found" in notes:
            return "GUARD_SKIP terminal notes=" + notes
        already = con.execute(
            "SELECT COUNT(*) FROM price_history WHERE target_id=? "
            "AND date(checked_at)=date('now','localtime') "
            "AND notes LIKE 'RECHECK%'", (tid,)).fetchone()[0]
        if already:
            return "GUARD_SKIP already attempted today"
        if mode == "priced":
            expected = float(sys.argv[3]); pack_price = float(sys.argv[4])
            per = float(sys.argv[5]); in_stock = int(sys.argv[6])
            pack_size = int(sys.argv[7]); pack_desc = sys.argv[8]
            evidence = sys.argv[9]
            if vendor == "Cigar Page":
                refusal = searchcard_refusal(evidence, pack_price)
                if refusal:
                    return "EVIDENCE_NOT_SEARCH_CARD " + refusal
            latest = con.execute(
                "SELECT price_per_stick FROM price_history WHERE target_id=? "
                "AND price_per_stick IS NOT NULL "
                "AND COALESCE(notes,'') NOT LIKE '%UNVERIFIED%' "
                "ORDER BY checked_at DESC, id DESC LIMIT 1", (tid,)).fetchone()
            if latest is None:
                return "GUARD_SKIP no verified record (not a displayed price)"
            if round(latest[0], 2) != round(expected, 2):
                return ("GUARD_SKIP displayed price moved: latest="
                        + str(round(latest[0], 2)) + " expected=" + str(expected))
            if pack_size > 0 and abs(per * pack_size - pack_price) > 0.02 * pack_size:
                return "ARITH_FAIL"
            con.execute(
                "INSERT INTO price_history (target_id, pack_price, price_per_stick, "
                "on_sale, in_stock, deal_alert, notes) VALUES (?,?,?,?,?,0,?)",
                (tid, pack_price, per, 0, in_stock,
                 f"RECHECK catalogue re-check {TODAY}: {evidence}"))
            new_notes = f"Catalogue market line {TODAY}" + marker_suffix(notes)
            con.execute(
                "UPDATE price_targets SET alert_threshold_per_stick=?, pack_size=?, "
                "pack_description=?, notes=? WHERE id=?",
                (per, pack_size, pack_desc, new_notes, tid))
            return "WRITTEN"
        elif mode == "unverified":
            reason = sys.argv[3]
            con.execute(
                "INSERT INTO price_history (target_id, pack_price, price_per_stick, "
                "on_sale, in_stock, deal_alert, notes) VALUES (?,NULL,NULL,0,0,0,?)",
                (tid, f"RECHECK {TODAY}: UNVERIFIED — {reason}"))
            return "UNVERIFIED_RECORDED"
        elif mode == "terminal":
            reason = sys.argv[3]
            new_notes = (f"Catalogue no-price-found {TODAY} — {reason}"
                         + marker_suffix(notes))
            con.execute("UPDATE price_targets SET notes=? WHERE id=?",
                        (new_notes, tid))
            return "TERMINAL"
        return "BADMODE"
    result = attempt(work)
    # Rejection ledger: one line per validation rejection outcome
    # (GUARD_SKIP / ARITH_FAIL return before any INSERT; the binder
    # rejection is identified by its reason at the point its UNVERIFIED
    # row has been written). No other outcome is logged, and logging
    # never changes the returned result.
    if result.startswith("GUARD_SKIP"):
        parts = result.split(" ", 1)
        log_rejection(tid, "GUARD_SKIP",
                      parts[1] if len(parts) > 1 else result)
    elif result == "ARITH_FAIL":
        log_rejection(tid, "ARITH_FAIL",
                      "per-stick x pack_size does not reconcile "
                      "with pack price")
    elif result.startswith("EVIDENCE_NOT_SEARCH_CARD"):
        parts = result.split(" ", 1)
        log_rejection(tid, "EVIDENCE_NOT_SEARCH_CARD",
                      parts[1] if len(parts) > 1 else result)
    elif (mode == "unverified" and result == "UNVERIFIED_RECORDED"
          and "no variant binding" in sys.argv[3].lower()):
        log_rejection(tid, "BINDER", sys.argv[3])
    print(result)

if __name__ == "__main__":
    main()
