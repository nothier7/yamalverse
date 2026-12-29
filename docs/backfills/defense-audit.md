# Defensive coverage audit · 26 December 2026

Read-only review of the 208-match public archive before defensive corrections. Match by date, team, opponent, competition and team-first score. The linked JSON files are evidence, not instructions to overwrite every stat.

## Total blocks

[FBref's defensive logs](../../scripts/backfills/blocks-fbref.json) explicitly report 90 blocks in 123 appearances, including 68 genuine zeros. For every reported row, total blocks equal blocked shots plus blocked passes. FotMob’s similarly labelled field is `shot_blocks` only.

- All 106 reported lines through #257 match the archive for tackles, interceptions and blocks.
- The 24 fixtures before #255 in [corrections 004](../../scripts/backfills/reviewed-corrections-004.json) have blank FBref total tackles and blocks. Twelve have positive tackles won, a different statistic. Only #172, #173 and #185 have blank interceptions.
- All 78 archive rows from #258 onward had zero blocks. FBref reported 17 totals in this period. Ten were positive: #261, #263, #266, #268, #269, #270 (3), #273, #275 (2), #277 and #278. All 13 were blocked passes.
- With no comparable source, treat the other 85 block counts as unavailable, not zero. This includes the 24 earlier gaps and 61 later fixtures. Never infer total tackles from tackles won.

Sources: [2022–23](https://web.archive.org/web/20250714184324/https://fbref.com/en/players/82ec26c1/matchlogs/2022-2023/defense/Lamine-Yamal-Match-Logs), [2023–24](https://web.archive.org/web/20250714184430/https://fbref.com/en/players/82ec26c1/matchlogs/2023-2024/defense/Lamine-Yamal-Match-Logs), [2024–25](https://web.archive.org/web/20250714123030/https://fbref.com/en/players/82ec26c1/matchlogs/2024-2025/defense/Lamine-Yamal-Match-Logs), [2025–26](https://web.archive.org/web/20251225092142/https://fbref.com/en/players/82ec26c1/matchlogs/2025-2026/defense/Lamine-Yamal-Match-Logs), [Espanyol #278](https://web.archive.org/web/20260116073121/https://fbref.com/en/matches/905c7a29/Espanyol-Barcelona-January-3-2026-La-Liga). The [July 2026 snapshot](https://web.archive.org/web/20260728080416/https://fbref.com/en/players/82ec26c1/matchlogs/2025-2026/defense/Lamine-Yamal-Match-Logs) omits even previously reported tackle and block totals. Do not erase earlier evidence based on it.

## Tackles and interceptions

[FotMob player 1467236](../../scripts/backfills/defense-fotmob.json) explicitly reports 33 tackles across those 24 older fixtures, including seven zeroes. The three missing interception counts are #172 Colombia 0, #173 Brazil 1 and #185 Northern Ireland 0. Keep #161 under review: the archive and FBref report one interception, FotMob two. Keep #258 and #259's nonzero tackles despite blank FBref totals.

- #263 Olympiacos: FBref and FotMob both report 1 tackle and 2 interceptions, versus 2 and 0 in the archive.
- #271 Atlético: both report 1 tackle versus 2 in the archive.
- #267 Celta: the December snapshot and FotMob report 3 interceptions, the July snapshot 2, the archive 0. Preserve the discrepancy in any correction record.
- #276 Guadalajara: FotMob reports 0 tackles and 0 interceptions. #298 Rayo: the July snapshot and FotMob both report 1 interception versus 0 in the archive.

These checks are metric-specific: use reported tackles, not tackles won. A blank at one provider does not invalidate an observation from another. Do not substitute shot blocks for total blocks or treat recovery counts as tackles.

## Applied changes

- [FotMob match reports](../../scripts/backfills/recoveries-fotmob.json) cover all 208 appearances: 733 recoveries (597 Barcelona, 136 Spain), including 14 reported zeroes. [Archived FBref figures](../../scripts/backfills/recoveries-fbref.json) agreed on 122/123 overlapping entries. Girona #262 on 2025-10-18 has three on FotMob vs two on FBref. Use FotMob throughout; the FBref file is a cross-check, not an alternate to combine.
- [Correction batch 005](../../scripts/backfills/reviewed-corrections-005.json) changed 19 tackle counts, four interception counts and ten block counts over 30 fixtures. Retained #161's one interception; used three for #267 per the two matching reports above. Do not change the 85 unknown block placeholders into observations: `presentBlocks` masks just those archived zeroes on read.
- [Supplement 006](../../scripts/backfills/supplemental-006.json) adds 18 big chances created across 16 Spain fixtures, with FotMob and Football Today as evidence. It does not change goal assists.

## Defensive actions · 29 December 2026

The [FotMob defensive lines](../../scripts/backfills/fotmob-defense-actions.json) cover 208 matches through 2 December. They report 413 actions: 278 tackles, 105 interceptions, 30 clearances and **zero shots blocked by Yamal**. Each match has an explicit integer zero for `shot_blocks`. The 85 fixtures without a comparable total block count have 166 defensive actions and nine clearances. Keep those 85 total block counts unavailable. For example, [Alavés #270](https://www.fotmob.com/match/4837246?player=1467236) has zero FotMob shot blocks but three FBref blocks, all passes.

To reproduce, follow each [recovery report](../../scripts/backfills/recoveries-fotmob.json) URL. Use [the existing extractor](../../scripts/fotmob-recoveries.mjs) for fixture and player identity, using `America/Mexico_City` for #309 and UTC elsewhere. Validate the recovery and [touch counts](../../scripts/backfills/fotmob-possession.json). In embedded `__NEXT_DATA__`, read `props.pageProps.content.playerStats[1467236].stats`, group key `defense`, then the unique field whose key matches each column (for tackles, `matchstats.headers.tackles`). Require `stat.type` equal to `integer` and a non-negative integer `stat.value`. A missing key is unknown. Never use `blocked_shots`, which refers to attempts **by** Yamal.

Six same-team controls show positive shot blocks in the same reports. All 29 prior FotMob and 123 FBref tackle/interception pairs agree with the new ledger. All 62 [UEFA defensive reports](../../scripts/backfills/uefa-defending.json) likewise have zero blocks; their attempted clearance counts differ at #192 (FotMob 1, UEFA 0), #259 (0, 1), #326 (1, 2), #329 and #336 (both 1, 0). Keep the provider series separate. No match-log correction is implied.

Run `node --test scripts/backfill-defense-actions.test.mjs` for the offline checks.

## Verification and future games

Run `npm run audit:archive`. Dry-run a batch with `node --env-file=.env scripts/apply-reviewed-corrections.mjs` and one of `--recoveries`, `--defense` or `--supplemental`. The optional `--write` flag requires service credentials. Exact fixture and previous values are checked, unchanged rows are skipped, and the result is re-read publicly.

Use `node scripts/fotmob-recoveries.mjs FOTMOB_ID FIXTURE_JSON [VENUE_TIMEZONE]` with the saved match HTML or JSON on standard input. Use the archive ID, date, team, opponent, competition and team-first score from the reviewed fixture. The result contains `ball_recoveries` and `url`. Pass these as `ball_recoveries` and `ball_recoveries_source_url` to the match importer. If the report is unavailable, omit both fields. The extractor does not fetch fixtures or schedule jobs.
