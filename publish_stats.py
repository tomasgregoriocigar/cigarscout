#!/usr/bin/env python3
"""The single source of the TrustedCigar public counter (Tomás' rule, Nov 29, 2026).

The counter is computed ONLY from the live database
(~/workspace/cigars/cigar_database.db), by this one shared query:
    SELECT COUNT(*) FROM price_history ph
    JOIN price_targets pt ON pt.id = ph.target_id
    WHERE pt.owner = 'catalogue'
    AND COALESCE(pt.notes, '') NOT LIKE 'Catalogue EXCLUDED%'
    AND COALESCE(ph.notes, '') NOT LIKE '%ROW_EXCLUDED%'
    AND ph.price_per_stick IS NOT NULL
It counts catalogue-layer price observations only (Tomás' ruling,
Nov 30, 2026); personal-layer rows are excluded. Rows on EXCLUDED
targets are excluded too (Tomás, Dec 11, 2026, 10:22 PM ET): an
EXCLUDED target is recorded by price_targets.notes opening with
'Catalogue EXCLUDED' — the same marker the lanes test with
notes.startswith("Catalogue EXCLUDED") (recheck_write.py,
surge_write.py, recheck_queue.py). Rows on EXCLUDED targets never
display anywhere, so they do not count as price checks.
ROW-LEVEL EXCLUSION (Tomás, Dec 20, 2026, 6:02 PM ET, Cigars chat;
build approved 6:08 PM ET the same day): a single price_history row
can be ruled out without excluding its target. The row's notes carry
the token ROW_EXCLUDED, appended with the ruling's date and reason;
the row itself is never deleted or blanked (price-history rows never
are). The counter skips ROW_EXCLUDED rows: a ruled-out check does not
count, while the target's other priced rows still count and display.
First use: the five Dec 20, 2026, 2:41 PM ET re-check rows priced
from a parent page's embedded product JSON instead of the search-card
standard read (price_history ids 63870-63874).
It counts only checks that RETURNED A PRICE (Tomás' ruling, Dec 17,
2026): a check that came back unverified returned no price and does
not count. Unverified attempts are recorded in price_history by
recheck_write.py as rows with pack_price and price_per_stick NULL
(notes 'RECHECK <date>: UNVERIFIED — <reason>'), and a handful of
Famous feed rows also carry a NULL price; the price_per_stick
IS NOT NULL condition excludes every no-price row, whatever its
notes say, while keeping every row that carries an actual price
(including priced correction rows whose notes mention an earlier
unverified row).

Every lane and the release build publish stats.json using THIS script's
output at publish time, verbatim. No lane computes, carries, or reuses a
count of its own, and a publish never sets a number higher than this
script returns at that moment. If the script's count is lower than the
currently published number, the script's count is published (the counter
tells the truth, up or down).

Usage: python3 publish_stats.py
Prints one line of JSON: {"count": N, "stats_json": {...}} and appends a
line to counter_publish_log.txt beside this script.
"""
import json
import os
import sqlite3
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(HERE, "cigar_database.db")
LOG_PATH = os.path.join(HERE, "counter_publish_log.txt")
QUERY = ("SELECT COUNT(*) FROM price_history ph "
         "JOIN price_targets pt ON pt.id = ph.target_id "
         "WHERE pt.owner = 'catalogue' "
         "AND COALESCE(pt.notes, '') NOT LIKE 'Catalogue EXCLUDED%' "
         # ROW_EXCLUDED: row-level exclusion (Tomás, Dec 20, 2026,
         # 6:02 PM ET) — a ruled-out row does not count; see docstring.
         "AND COALESCE(ph.notes, '') NOT LIKE '%ROW_EXCLUDED%' "
         "AND ph.price_per_stick IS NOT NULL")


def main():
    con = sqlite3.connect(f"file:{DB_PATH}?mode=ro", uri=True)
    try:
        count = con.execute(QUERY).fetchone()[0]
    finally:
        con.close()
    today = datetime.now(ZoneInfo("America/New_York")).strftime("%Y-%m-%d")
    stats = {"verified_per_stick_prices": count, "updated": today}
    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    with open(LOG_PATH, "a", encoding="utf-8") as fh:
        fh.write(f"{stamp} count={count} via publish_stats.py\n")
    print(json.dumps({"count": count, "stats_json": stats}))


if __name__ == "__main__":
    main()
