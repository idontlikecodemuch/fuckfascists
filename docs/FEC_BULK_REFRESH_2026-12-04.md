# FEC Bulk Refresh - 2026-12-04

Full refresh run 2026-12-04 ET on `data/fec-refresh-2026-12-04` (from `main` at `6743aa8`), fast-forwarded into `main` the same day. Follows `tools/fec-bulk/README.md`; the previous refresh is `FEC_BULK_REFRESH_2026-10-12.md`.

Unlike the last two refreshes this one is not data-only. It also carries a hydrator fix (double-counted rows) and the path change that lets the corpus live on an external drive. Both are described below.

## Archive refresh

- First refresh on the new Mac. The November 2026 migration copied only the `cm`/`cn`/`ccl` masters; the `pas2`/`oth`/`indiv` extracts (about 105 GB) were left out on purpose because FEC republishes them. So all 36 archives were downloaded again rather than only the changed ones.
- Against `manifests/2026-10-12.json`, 13 archives had changed size (FEC republished 2026-11-29 and 2026-12-04): `pas2`/`oth`/`indiv` for 2022, 2024 and 2026, plus `cm24`, `cm26`, `cn26`, `ccl26`. `indiv26.zip` grew from 2.27 GB to 2.70 GB.
- Downloaded 36 archives (`22.46 GB`) to `downloads-2026-12-04/` on the external drive. All passed `unzip -tq`; sizes match the remote `Content-Length`; SHA-256 recorded.
- Installed all six cycles with `scripts/install-fec-bulk-cycle.mjs --archive-dir=... --apply`, largest first, removing each cycle's archives after a clean install. By-date shards: 2016 12, 2018 13, 2020 38, 2022 34, 2024 32, 2026 22.
- New manifest: `tools/fec-bulk/manifests/2026-12-04.json` (36 archives, all with `downloadedOn`).
- Corpus: `107 GB` on the external drive (`FEC_BULK_DIR` in `.env`). Drive free space: 138 GB before, 32 GB after.
- After the merge to `main` the `indiv*`, `oth*` and `itpas2*` extracts were deleted at the owner's request (138 GB free again). The masters, manifests and reports remain. The next refresh must download all 36 archives again, not only the changed ones.

## Pipeline changes on this branch

### Data roots from the environment (`15c488d`)

`scripts/lib/paths.mjs` resolves `FEC_BULK_DIR`, `FEC_REPORTS_DIR`, `FEC_ARCHIVE_DIR`, `OFF_BULK_DIR` and `STORE_FEEDBACK_DIR`, falling back to the repo-relative defaults. Written during the Mac migration and committed here unchanged. Generated reports now land in `FEC_REPORTS_DIR`; the two tracked review files (`people-entity-review-queue.json`, `people-v2-deferred-entity-links.json`) stay under the repo's `tools/fec-bulk/reports/`.

### Double-counted rows in both hydrators (`9bde4bf`)

Both bulk hydrators scan in chunks of 100 ripgrep patterns. Ripgrep emits a line once per chunk it matches, and a pattern matches any field, so one contribution row could be handed to the aggregator two or more times. Example: a row for `MUSK, ELON` in `AUSTIN` was emitted again by the chunk holding another donor's `|AUSTIN` token. Which rows doubled depended on how people fell into chunks, so it shifted between refreshes.

- **People** (`hydrate-people-from-bulk.mjs`): rows are now attributed once per cycle, keyed by FEC `SUB_ID`. This run skipped `468,387` repeated lines. Pre-classification people totals fell from `$15.48B` to `$12.95B` (16.3%) on the same corpus; `902` of `1,114` people were affected, `73` of them linked to a live entity (`$1.26B` of overcount).
- **Entities** (`hydrate-entities-from-bulk.mjs`): same guard. `8` OTH lines were repeated; five entities change (DirecTV other -$622,716, Abbott other -$90,000, Hess R -$4,550, General Dynamics R -$1,000, Duke Energy R -$150).
- Every refresh through 2026-10-12 carried this error, so the live bundle overstates linked-people totals until this branch reaches `main`.
- Check: fixed 2026-cycle totals for Elon Musk ($322.67M), Richard Uihlein ($130.31M) and Reid Hoffman ($29.50M) equal a direct sum of their included FEC rows, committee by committee.
- `compare-people-bulk.mjs` uses the same chunked scan and was not changed (diagnostic only; it matches whole names, so repeats are rare).

## Entity results

- `verify:entities:bulk --dry-run`: 158 selected, 12,211 committees loaded, 0 auto-verified, 153 near misses, 5 no-matches. Nothing applied.
- Hydrated with rows: `231`; zero-row summaries: `11`. PAS2 matched rows `236,261` (10-12: 235,072); OTH `68,918` (68,549).
- 242 entities carry `lastVerifiedDate: 2026-12-04`, so bundled data stays fresh until about 2027-02-02.
- Classification preview (`entities-classification-preview-2026-12-04`), applied: R $502,986,266.23; D $330,147,306.84; O $21,475,161 (2.51%). 10-12: R $500.52M; D $328.42M; O $22.12M. Inherently partisan additions unchanged: 80 entities, $88,469,985.85.
- CEO names and ownership were not re-verified in this refresh (last done 2026-09-27).

## People results

- Top-donor match `980/1000` before the merge (16 missing, 4 ambiguous); 4 duplicate donor keys collapsed.
- Live people `1,114` (10-12: 1,099), hydrated `1,114/1,114`. The 15 additions are new top-1,000 donors; none is linked to an entity.
- Classification preview (`people-classification-preview-2026-12-04`), applied: pre-classification O $3,036,305,354 (23.44%); reclassified to R $1,280,781,505 and to D $949,957,531; inaugural Form 13 additions R $24,575,000 and D $6,435,283.20 (99 rows, unchanged). Final O $805,566,318 (6.20%); people totals R $6.94B, D $5.24B. Summary-vs-raw drift $0.
- 10-12 people totals were R $7.47B, D $5.96B. The drop is the double-count fix, which outweighs the new 2026-cycle giving.
- Linked people after reconciliation: `110` across `80` live entities, unchanged. Runtime bundle: `23,599` retained raw rows, `4,987,508` bytes.

### Links not applied

`sync:people:bulk-top` links a donor to an entity when the employer field equals an entity alias and the occupation looks executive. It produced two such links this run, with no role record. Both were removed before reconciliation because the matching standard does not accept employer-field inference alone:

- `john-stephens` → `stephens-inc` (employer "STEPHENS INC.", occupation "MANAGING DIRECTOR")
- `richard-masson` → `cigna` (employer "THE CIGNA GROUP", occupation "NETWORK OPERATIONS DIRECTOR")

The sync will propose them again next refresh. There is no way to record a rejected link in `scripts/data/people-entity-overrides.json` yet.

## What changes on the card

The business card and extension popup add linked people's totals to the entity PAC totals. Against the live 10-12 data, 32 entities move by more than $1M and 65 by more than $100K. Largest:

| Entity | R before → after | D before → after |
|---|---|---|
| bloomberg | $0.1M → $0.0M | $499.5M → $271.3M |
| uline | $433.1M → $500.5M | $7.4M → $7.4M |
| mountaire | $131.4M → $75.6M | $3.5M → $1.7M |
| stephens-inc | $111.0M → $59.1M | $5.3M → $2.7M |
| microsoft | $11.6M → $9.4M | $86.5M → $36.1M |
| elliott-management | $145.8M → $115.7M | $4.3M → $2.1M |
| netflix | $0.0M → $0.0M | $66.6M → $44.2M |
| td-ameritrade | $144.6M → $128.5M | $10.0M → $7.8M |
| meta | $34.0M → $18.4M | $13.4M → $11.4M |
| spacex / tesla / x-twitter | $516.7M → $522.5M | $2.1M → $2.2M |

The Musk-linked cards barely move because the correction (-$532M on this corpus) is offset by new 2026-cycle contributions.

## Classification

Committee-beneficiary map `committee-beneficiary-classification-2026-12-04`: `47,467` committee-cycle entries (R 17,448 / D 15,975 / O 14,044). 10-12: 46,892.

The Form 13 step called the FEC API with `FEC_API_KEY` for the F13 filings list, as in previous refreshes. It ran once, before the hydrator fix; the people and entity previews were rebuilt afterwards from that report.

## Verification

Command order as in `tools/fec-bulk/README.md`. `hydrate:people:bulk`, both previews, reconcile and strip were run again after the hydrator fix.

- `audit:aliases`: 0 exact duplicates, 0 parent/child overlap, 84 single-word substring collisions (pre-existing class), 13 FEC canonical-name drift notes.
- `verify-data-integrity`: live checks clean (4 declared forward refs, 0 invalid role links).
- Shape check against `main`: same entity IDs and field sets (761 entities; only `donationSummary` and `lastVerifiedDate` changed, on 242); same people and bundle field sets.
- Typecheck clean. Jest 51 suites: 522 of 523 pass. The failure is `cache hit › does not let an older lookup cache shadow fresher Git or bundled data`, a date-dependent test that already fails on `main` and is fixed on `feat/drop-alerts-permission` (`875377d`). `node --test scripts/__tests__/`: 20 of 20.
- Step timings on this Mac: download 12 min, archive validation 20 min, install 58 min, top-donor ranking about 45 min, people hydration 13 to 32 min, entity hydration 30 s.

## Machine notes

- `ripgrep` was missing on the new Mac; both hydrators spawn `rg`. Installed with Homebrew.
- The external drive was first attached at USB 2 speed (480 Mb/s, about 36 MB/s), which is why the install took 58 minutes. With a 10 Gb/s cable it reads at about 950 MB/s. Check `system_profiler SPUSBDataType` before a refresh.
- The top-donor ranking writes its sort files to the system temp directory on the internal disk (about 5.4 GB merged).
