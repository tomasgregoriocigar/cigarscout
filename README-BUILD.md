# Strip-down push set — BUILD RECORD (Nov 26, 2026)

**STAGING ONLY. Nothing pushed, nothing live.** Assembled Nov 26, 2026
under the go-live rulings of the same day. This is the set the cutover
seeds into the new PUBLIC repo when — and only when — the owner approves the
release. 10,120 files.

## Sources

- `hidden_files/site-clean-copy-2026-11-24/` (10,118 files copied; the
  95,690-byte upload-artifact ZIP was excluded — it is referenced by no
  page and is not needed to serve the site, per runbook v2).
- `hidden_files/front-door-staging-2026-11-26/` (front door, /scan,
  /escaner).
- About/privacy text: `files/about-privacy-APPROVED-final-v2-2026-11-26.md`.

## What was done

1. **the-charge.html and trust-index.html removed.** Every link to them
   stripped across the set: 50,434 anchors processed in 10,093 files —
   30,264 removed (nav/footer links, CTA buttons, the two /app/ cards),
   20,170 unwrapped where the anchor sat mid-sentence (anchor text kept,
   link dropped). Sitemap entries for both pages removed.
   **Verification: grep for `the-charge` and `trust-index` across the
   finished set (all file types) returns ZERO references.**
2. **Front door folded in** (index.html with the 21+ gate, /scan and
   /escaner gate routes). Approved line applied exactly: "Scan the band
   and see every verified price from every retailer we track — nothing
   is shown until it's verified." Same "every retailer we track"
   correction applied to the front-door meta description and, for
   consistency, to the /scan meta description and the /escaner meta
   description ("todas las tiendas que seguimos").
3. **about-privacy.html built** from the v2 approved text (sentence fix
   "the retailers we track", full commission line, affiliate paragraph,
   "linking your missed scans" edit, notifications sentence) in the
   standard.html page shell. "Last updated" left as the publish-day
   placeholder.
4. **Scanner (frozen file, md5 fd8c05888d82f29f907575e30f4645f2 — the one
   authorized edit):** the 30-day age gate (same `tc-age-ts` pass as the
   front door) added onto the scanner itself — overlay, styles, script.
   Diff against the frozen file is exactly four additions: gate CSS,
   gate markup, gate script, and the verdict lines in item 5. Matcher
   and all other code byte-identical.
5. **Commission line + shipping line beside the prices:** the verdict
   card now appends, after the price table — the approved SHORT
   commission line "We may earn a commission. It never changes which
   prices show or their order" as a link to /about-privacy.html (the
   full line lives on the About page), and the shipping line in item 6.
6. **Shipping disclaimer (approved Nov 26, 2026):** because
   the state ship-to rule is not built, the verdict also carries —
   "Shipping rules differ by retailer and by state, and some retailers
   cannot ship to every state — check the retailer's shipping page
   before you order." Approved on Nov 26, 2026. The state
   hiding rule follows after launch.
7. **404.html added** — catch-all page in the front-door shell sending
   visitors to the scanner (GitHub Pages serves it for every removed or
   unknown path).

## Tests run on this set (Nov 26, 2026)

- **Band regression harness** (`scanner-v2/regression/elmago_fix_cases.js`,
  El Mago battery + matcher cases) against the scanner page BEFORE the
  edits (clean-copy file): ALL PASS (17/17). Against the edited page in
  this set: **ALL PASS (17/17)** — identical result.
- **JS syntax:** every inline script in scanner/, index, about-privacy,
  404, scan, escaner passes `node --check`.
- **HTTP smoke test** (local server over this set): /, /scanner/,
  /about-privacy.html, /404.html, /scan/, /escaner/, /standard.html and
  a sample catalogue page all return 200 with expected content; scanner
  data files load and parse (12,295 records, 10,661 with prices).
- **Outbound-click re-verification** on this set: see the dated
  addendum in `files/click-verification-2026-11-26.md` — both claims
  still TRUE; zero sid/sub-ID/CJ-click patterns anywhere in the set.

## Trust-label removal pass (Nov 26, 2026 — the build-review rulings)

8. **Scanner trust labels OUT.** The TRUST_STANDING line under each
   retailer name is removed (map deleted); the verdict now reads
   "across N retailers"; the not-found verdict reads "no verified
   price for this exact cigar at a retailer we track" (the UPC
   no-price card likewise: "at a retailer we track yet"); the stats
   line ("Priced identities · Trust-cleared pairs · Single trust
   price · Catalogue cigars total") is removed entirely — div and
   script. Header blurb now: "TrustedCigar is a price-comparison
   resource for adults of legal smoking age." The empty HIDDEN_COST
   slot is untouched, exactly as ordered (its code comment still
   contains the words "trust-cleared retailer" — internal comment,
   not display text). The internal data field name `trust_prices`
   is unchanged. **Regression re-run after the edits: ALL PASS
   (16/16 checks printed by elmago_fix_cases.js; identical before
   and after — the earlier "17/17" figure counted the harness's own
   check() definition line).** Smoke test re-run: /, /scanner/,
   data files, /about-privacy.html, /app/ and a sample catalogue
   page all 200; scanner inline scripts pass node --check.
9. **Catalogue "Trust standing" column removed** from all 10,079
   cigars/*.html pages: 10,079 header cells and all 12,445 badge
   cells (6,099 "Approved — Trust Index", 4,400 "Approved —
   Validating pricing", 1,946 "Under review — comparison only")
   removed; tables verified at 4 columns (Retailer / Per-stick
   price / Verified / link) on spot-checked pages. **Left in place
   and flagged for a ruling** (governed by a separate
   Nov 4, 2026 questionable-vendor rule, outside this pass's
   ordered scope): the red ❓ qmark span beside each under-review
   retailer's name (1,946), the footnote "❓ = this price is from a
   questionable vendor — a retailer under review that has not met
   the TrustedCigar standard. Shown for comparison; buy with
   caution." (1,796 pages), and the "Not linked — see standing"
   cell text (1,946).
10. **/app/ line:** "Verified per-stick prices across the retailers
    we track, checked on the retailer's own page."
11. **Price verification sweep (Job 4) — ZERO removals.** Every
    price behind the "Validating pricing" (4,400 rows) and "Under
    review" (1,946 rows) badges was checked against price_history
    in ~/workspace/cigars/cigar_database.db and the fusion working
    copy: a price counts as verified iff a price_history record
    documents the first-hand retailer-page fetch of that exact
    per-stick price on the page's "Verified" date (records whose
    notes mark the attempt UNVERIFIED do not count). Result:
    Validating pricing 4,400/4,400 verified; Under review
    1,946/1,946 verified (1,897 by direct target match; 49 via
    evidence fallback — their first-hand records sit under
    sibling/duplicate target identities from the launch-sprint
    binder and sprint-blast lanes, matched on exact price + date +
    the product named in the record's note; 4 of the 49 judged
    manually from the named product). Control class, same test:
    "Approved — Trust Index" 6,099/6,099 verified. No price came
    out of the catalogue tables, and no scanner-data change was
    needed (scanner results carry only the four trust vendors;
    under-review prices were never in scanner data).
    **RELEASE NOTE for the Famous-load data rebuild:** no removal
    rule carries into the rebuild, BUT the rebuild must not drop
    the 49 fallback prices: in the live DB their verification
    records live under sibling target ids, so the rebuild from the
    working copy must resolve prices through the identity-merges
    map rather than by naive target-id joins. Affected pages are
    the 49 under-review rows listed in the Nov 26, 2026 sweep
    working papers (/tmp/trustjob during the pass; counts and
    method in this item).
12. **Unwrapped-anchor sentences — approved forms applied**
    (per files/unwrapped-sentences-census-2026-11-26.md):
    the 10,079-page sentence is now "Before you buy, check the
    retailer's final checkout total, including shipping and any
    fees." (10,079 pages); the 8-page sentence is now "A price
    here is not a recommendation of the retailer." (7 ask pages +
    chart/week-1); the four Ask Cubichi pages: Padrón — "A 1964
    Anniversary priced far under the verified range is a reason to
    slow down and check the retailer's final checkout total before
    you check out, not a reason to hurry."; Romeo y Julieta — the
    "Check the retailer on the Retailer Trust Index before you
    buy." sentence DELETED (both copies); ask/index — "Cigar Page
    and Neptune Cigar are both retailers we track."; under-$5 —
    "…then check the final checkout total before you buy." On the
    Padrón, RyJ and under-$5 pages the sibling "…Approved retailers
    on the index." sentences were likewise put in the approved
    "retailers we track" form (meta + body copies).
13. **About/privacy MERGED to one text of record:**
    files/about-privacy-OF-RECORD-2026-11-26.md = the v3
    APPROVED-final text + the three FINAL corrections (Scan logs
    bullet; Missed scans bullet in the FINAL wording with the
    member-storage sentence; analytics sentence corrected to name
    Cloudflare Web Analytics on the scanner). Commission line,
    affiliate paragraph, both pending privacy edits and the final
    About sentence all kept. about-privacy.html in this set now
    carries the merged text ("Last updated" still the publish-day
    placeholder). files/about-privacy-FINAL-2026-11-26.md is
    ARCHIVED (renamed .ARCHIVED-2026-11-26), not deleted; v1/v2/v3
    stay as lineage.
14. **Remaining trust-related display text in the set — reported,
    NOT changed** (outside the ordered scope; for a ruling):
    (a) ask RyJ page: "verified across two trust-cleared
    retailers" ×2 (JSON-LD answer text + visible short answer);
    (b) ask beginner and ask nicaraguan-maduro pages: "…Approved
    retailers on the Retailer Trust Index." ×2 each (JSON-LD +
    body); (c) the age-gate blurb "TrustedCigar is a price and
    retailer-rating resource…" still stands on 10,096 pages (the
    scanner's own copy was fixed in item 8; the shared gate text
    elsewhere was outside the order); (d) "Scores are never for
    sale" footer tagline on 10,085 files and in manifest.json,
    whose description also reads "…and the retailer's trust
    standing before you buy."; (e) standard.html (The Standard
    page) describes the Approved standard throughout, and the
    front-door Disclosures paragraph says "Some links to Approved
    retailers are affiliate links…" — the standard's own content,
    listed for completeness; (f) the questionable-vendor ❓ system
    in item 9. Internal only (not display): the `trust_prices`
    data field, data-meta.json keys (trust_vendors / trust_paired /
    trust_single), and the HIDDEN_COST code comment.

## Not in this set / still gated

- Famous prices: the scanner data here is the current clean-copy data.
  The Famous load (G2 counts approved: 2,090 rows / 1,421 identities)
  waits for CJ export 325525 + its delta, then a data rebuild — a
  separate step before seeding.
- The "Reported concerns" page: parked by the Nov 26 ruling; not in
  this set, no replacement pages for the two removed ones.

## Nov 26, 2026 (evening) — display + data rulings pass

- **Ruling A — 14-day price age limit** implemented in the pipeline:
  `~/workspace/cigars/build_scanner_data.py` (MAX_AGE_DAYS=14; stale
  observations excluded; identities with no in-age price excluded) and
  `hidden_files/seo/generate_cigar_pages.py` (verified-history CTE
  restricted to checked_at within 14 days of build). Famous follows the
  same rule via feed-stamped checked_at. NOT yet applied to this set's
  snapshot files: this set's scanner data-*.json (Nov 23 snapshot) and
  catalogue pages regenerate at the release data build.
- **Ruling B — all retailers in scanner data:** the builder now emits
  `prices` (every catalogue retailer, per-stick order); owner='catalogue'
  restriction unchanged. The scanner page and Ask index normalise
  `prices` onto the field their verdict code reads, so old and new data
  both work.
- **Ruling C — "Verified Oct 29" form:** scanner verdict rows render the
  date via tcVerDate() ("Verified Oct 29"); all 12,445 catalogue date
  cells rewritten literally to "Verified Oct 29" form (the "Verified"
  column header also remains — see the evening report). The generator
  emits the same form for future builds.
- **Ruling D — Ask:** prices removed from meta + og descriptions on the
  five priced answer pages (humidor page had none); the Ask index's one
  priced listing (Alec Bradley Double Broadleaf) now carries
  "Verified Nov 11" beside each figure, from the answer's own dated text.
- **Ruling E — chart week-1:** badge now "Week 1 — past week" plus a
  visible line "Week of November 10, 2026 — past week." (date = the
  page's own verified date, Nov 10, 2026).
- **Ruling F — scan history:** "As of <date>" → "Scanned <date>".
- **Harness:** El Mago 16/16 before and 16/16 after (B+C+F, age filter
  isolated off). With the 14-day filter ON against today's DB, 6 El Mago
  checks fail because El Mago's freshest price check is Nov 10, 2026 —
  16 days old — so no El Mago record survives the filter. A data-age
  consequence of Ruling A, not a matcher change (matcher byte-identical;
  scanner diff = 4 hunks: tcVerDate helper, prices normalisation,
  verdict date format, history label).

## Addendum — Nov 26, 2026 (second batch, rulings)

- **Catalogue date cells reverted to date-only:** all 12,445 cells across
  the 10,079 pages changed from "Verified Oct 29" back to "Oct 29"
  (month + day, no year); the "Verified" column header stays and carries
  the word. The generator (hidden_files/seo/generate_cigar_pages.py)
  emits date-only cells now too.
- **JSON-LD price audit (whole set):** JSON-LD exists ONLY in the six
  ask/*.html pages — zero blocks in all 10,079 catalogue pages and every
  other page type (no offers/price fields anywhere). Five Ask FAQ
  answers carried price figures; all five were rewritten without prices
  (visible body answers keep their dated prices). The humidor answer
  had none. Only remaining "$" strings in any JSON-LD block: the
  Question "name" fields of the under-$5 page ("under $5 a stick") and
  the maduro page ("in the $12 range") — the literal questions asked,
  not prices. Generator + template emit no JSON-LD at all; the
  generator's docstring now bars any future JSON-LD price not drawn
  from the same 14-day-filtered history as the tables.
- **Match set ≠ price set:** build_scanner_data.py no longer drops
  identities whose prices have all aged out. Every catalogue identity
  ships (17,678 at this build), with only in-age prices attached;
  unpriced records carry "prices": [] and "priced": false (14,371 at
  this build; the priced count moves as the re-check lane writes).
  This set's scanner data-*.json + data-meta.json are regenerated from
  the patched builder. Famous identities join the match set on load,
  same design.
- **Matched-but-unpriced verdict:** scanner/index.html showVerdict now
  splits the no-price branch. A MATCHED record with no in-age price
  shows the cigar's name, "No price verified in the last 14 days", a
  note that the cigar moved to the front of the re-check queue, and
  the existing notify-me offer (the miss prompt reportMiss already
  triggers). It logs through /miss with matched=1 and the matched
  identity (reportMiss gained a 6th parameter; missPromptSubmit's
  re-report carries the marker too). No record at all keeps the plain
  "Not found" verdict. Search status line now reads "cigar identities"
  (no longer "priced cigar identities"). Matcher functions untouched —
  the 13 matcher blocks the harness grabs hash identically before and
  after (sha256 48d975e1948027f424625faf5b2de45e8e276e3d24e8c5a9c933f10225abb684,
  10,700 bytes).
- **Worker source (NOT deployed):** scanner-v2/worker/src/index.js
  /miss now stores `matched: body.matched ? 1 : 0` on the miss entry
  (plus header-comment documentation). Deployment stays with the
  release. The daily missed-scan catcher gained step 0: entries with
  matched=1 are appended (deduped) under "Missed-scan promotions" in
  hidden_files/recheck/recheck_priority.txt — the exact file
  recheck_queue.py reads first (tier 0) on every run. That append is
  the front-of-queue promotion hand-off.
- **Band test, filter ON, before/after this change** (elmago_fix_cases.js,
  16 checks, page = this set's scanner, data from the live DB):
  BEFORE (pre-change builder: unpriced identities excluded; 3,303
  records) = 10/16 — battery3, scan1, scan2-top, scan3-top, merge x2
  FAIL, all El Mago absent. AFTER (patched builder: 17,678 records) =
  15/16 — scan1, scan2 (both), scan3-top and both merge checks PASS;
  battery3 still FAIL on a technicality: El Mago now resolves to a
  brand-level candidate (strong 0.92, top-ranked) but the check also
  requires the internal brandOnly flag, which is only set on the
  synthesized-fallback path; the full match set contains a real
  empty-line El Mago record, so the direct path absorbs the match and
  the flag stays unset. No check that passed before fails after.
  Separately: the "17/17" read earlier today was a counting artifact —
  elmago_fix_cases.js holds exactly 16 check('...') calls; a grep for
  "check(" also matches line 59, the harness's own definition
  "function check(name, cond, detail)", giving 17.
