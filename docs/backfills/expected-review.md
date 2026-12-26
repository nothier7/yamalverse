# Expected stats review · 26 December 2026

[Evidence](expected-review.json) compares **208 appearances** through 2026-12-02 with the individual FotMob reports linked in [the recovery index](../../scripts/backfills/recoveries-fotmob.json). Each row pairs the raw public archive snapshot with a separate provider observation. The snapshot predates any changes based on this review. The file is not a list of replacements.

## Reproduce

At `fca4c65c5b3451bd92218366308819a48354cfb1`, read `yamal_matches` publicly in ascending ID order. Compare the ID, date, team, opponent, competition and team-first score (normalize en dashes) against the recovery index. Read each indexed report's embedded `__NEXT_DATA__` → `props.pageProps`. All 208 passed the [fixture and player checks](../../scripts/fotmob-recoveries.mjs), including finished status, match ID, Yamal's ID 1467236 and team. Use UTC except for #309 (2026-06-26 local date, midnight UTC the next day; use `America/Mexico_City`).

For example, save the [Spain–France report](https://www.fotmob.com/match/4679452?player=1467236) as HTML or JSON, then run:

```sh
node scripts/fotmob-expected.mjs 4679452 '{"id":253,"date":"2025-06-05","team":"Spain","opponent":"France","competition":"UEFA Nations League","score":"5-4"}' < report.html
node --test scripts/fotmob-expected.test.mjs scripts/fotmob-recoveries.test.mjs
```

Compare the result to the matching evidence row without `archive`. The extractor reads `content.playerStats[1467236].stats` by exact keys: `expected_goals`, `expected_goals_non_penalty`, `expected_assists`, `total_shots`, `goals`, `assists`. Missing fields stay null. Count `Penalty` events from the player's shotmap except `PenaltyShootout`; a missing map means unknown. Preserve the shootout event for #235 for inspection, but do not count it as an attempt. No penalty constant, shot sum, xGOT or team values were substituted.

## Import a future appearance

Run the extractor above with the new fixture and verified match ID. Copy its `url` and `fotmob.xg`, `fotmob.npxg`, `fotmob.xa` into the normal match JSON using these keys. For example, the Spain–France extraction produces this fragment:

```json
{
  "expected_source_url": "https://www.fotmob.com/match/4679452?player=1467236",
  "fotmob_xg": 0.95,
  "fotmob_npxg": 0.16,
  "fotmob_xa": 0.31
}
```

Leave unreported metrics null or omitted. If neither xG nor xA is available, omit all four keys. Do not copy the original `xg`, `npxg` or `xa` into these fields. The original match payload is still required. When also importing recoveries, use the same player URL for both sources.

Dry-run the complete JSON with `node scripts/import-yamal-match.mjs < match.json`. Check the output row against the extracted report. The importer accepts values from 0 to 30 inclusive. Non-penalty xG requires a reported xG and cannot exceed it. The importer never derives a missing FotMob metric.

## Published follow-up

The table below describes the pre-correction snapshot. The [reviewed shot corrections](../../scripts/backfills/reviewed-corrections-006.json) now reconcile all five shot totals, including the in-game penalty against Rayo. They also change shots on target for #257 and #265. No goals or assists changed.

The three Spain friendlies newly recorded with shots bring the zero-xG review to **40**; 33 have separate FotMob xG and seven remain unresolved (#158, #159, #172, #173, #185, #217, #218). Eight of ten zero-xA review cases have a separate estimate. The six repeated penalty xG values below are suppressed only in the archive's non-penalty column, not overwritten. The shooting comparison uses goals from the same 178 appearances as FotMob xG, never all 208.

## Findings before the shot corrections

| Player field | Explicit observations | Flagged observations recovered | Flagged IDs without an observation |
| --- | ---: | ---: | --- |
| xG | 178 | 33/37 | 158, 159, 217, 218 |
| Non-penalty xG | 177 | 33/37 on the same xG flags | 158, 159, 217, 218 |
| xA | 195 | 8/10 | 173, 185 |

The 47 field flags cover 39 fixtures. Both xG and xA are available for 176 of the full 208, all three fields for 175. The provider reports no explicit zero for these three fields. In 21 fixtures with zero archive shots, the player shotmap is empty and the provider omits xG. In nine others (#158, #159, #172, #173, #185, #217, #218, #300, #301), it lists shots but no xG or shotmap. #273's only shot was a penalty; non-penalty xG is absent, not a reported zero.

- #253 Spain–France: 0.95 xG, 0.16 non-penalty xG and 0.31 xA. All 11 in-game penalty attempts across the archive appear on the corresponding player shotmaps. #263, #273, #289, #294, #297 and #306 have equal archive xG and non-penalty xG despite a penalty. Compare the actual reported fields; even subtracting 0.79 from rounded xG is off by 0.01 on #323, #324 and #338.
- All reported goals and assists agree. Explicit shot counts differ on #172, #173, #185, #257 and #265 (archive → FotMob: 0 → 1, 0 → 3, 0 → 1, 2 → 3, 6 → 4). Check the shot convention, particularly penalties, before changing any archived count.
- For #128–260, 76 of 79 positive archive xG observations are within 0.05 of FotMob; exceptions are #231, #239 and #242. Only 18 of 71 positive archive xA observations are within 0.05. For #303–338, all 35 explicit xG and all 36 xA observations match exactly. This is evidence of different precision or conventions across periods, not proof of the original provider. Archived FBref logs could not be retrieved in this review (HTTP 429).

Keep a consistent provider series. The app labels `xa` as expected assists. [Opta's xA definition](https://theanalyst.com/articles/what-are-expected-assists-xa) values completed passes; [Sports Reference](https://info.sports-reference.com/migration/knowledge/soccer-advanced-stats-explained) distinguishes expected assists from expected assisted goals (xAG). The early archive's column provenance is unresolved. Do not relabel it xAG or selectively fill zeroes from another series. Show coverage alongside totals and use matching appearances for comparisons.
