# Spain: big chances created at EURO 2024 and World Cup 2026

Reviewed 2026-12-26 against `5f307b3045a525ec40f307d7bd80960978c54ea6`. [Batch 014](../../scripts/backfills/supplemental-014.json) covers seven previously null counts, not all 15 games.

[FútbolFantasy EURO 2024](https://www.futbolfantasy.com/jugadores/lamine-yamal/eurocopa-2024) and [World Cup 2026](https://www.futbolfantasy.com/jugadores/lamine-yamal/world-cup-2026) give a numeric `stat-ocasiones-claras-creadas` cell for each appearance, including seven explicit zeroes. Check one row per opponent and team-first score within each tournament. Match the fixture links below with [extractRecoveries](../../scripts/fotmob-recoveries.mjs) to check player, team, match ID, opponent, competition, date and score. Use America/Mexico_City for #309 and UTC otherwise. Look for Yamal's `big_chance_created_team_title`, not his missed chances or total chances created.

The second check uses FotMob's tournament totals (player 1467236, team 6720, `statValue.name = big_chance_created`). The [EURO total](https://www.fotmob.com/en-GB/leagues/50/stats/season/18307/players/big_chance_created/euro) is 8. Six explicit match counts sum to 2 + 1 + 1 + 1 + 1 + 2 = 8. The [World Cup total](https://www.fotmob.com/leagues/77/stats/season/24254/players/big_chance_created/team/6720/spain) is 2, and #313 and #314 each report one. No positive count remains unaccounted for in either tournament. A missing FotMob field **by itself** never confirms zero. Recheck the complete tournament if either publisher revises the data.

| FotMob match | Date | Opponent | Spain first | FútbolFantasy | FotMob match count |
| --- | --- | --- | --- | ---: | ---: |
| [186](https://www.fotmob.com/match/4043843?player=1467236) | 2024-06-15 | Croatia | 3-0 | 2 | 2 |
| [187](https://www.fotmob.com/match/4043846?player=1467236) | 2024-06-20 | Italy | 1-0 | 1 | 1 |
| [188](https://www.fotmob.com/match/4043848?player=1467236) | 2024-06-24 | Albania | 1-0 | 0 | not listed |
| [189](https://www.fotmob.com/match/4043972?player=1467236) | 2024-06-30 | Georgia | 4-1 | 1 | 1 |
| [190](https://www.fotmob.com/match/4043979?player=1467236) | 2024-07-05 | Germany | 2-1 | 1 | 1 |
| [191](https://www.fotmob.com/match/4043983?player=1467236) | 2024-07-09 | France | 2-1 | 1 | 1 |
| [192](https://www.fotmob.com/match/4043985?player=1467236) | 2024-07-14 | England | 2-1 | 2 | 2 |
| [307](https://www.fotmob.com/match/4667798?player=1467236) | 2026-06-15 | Cape Verde | 0-0 | 0 | not listed |
| [308](https://www.fotmob.com/match/4667801?player=1467236) | 2026-06-21 | Saudi Arabia | 4-0 | 0 | not listed |
| [309](https://www.fotmob.com/match/4667802?player=1467236) | 2026-06-26 | Uruguay | 1-0 | 0 | not listed |
| [310](https://www.fotmob.com/match/4653708?player=1467236) | 2026-07-02 | Austria | 3-0 | 0 | not listed |
| [311](https://www.fotmob.com/match/4653844?player=1467236) | 2026-07-06 | Portugal | 1-0 | 0 | not listed |
| [312](https://www.fotmob.com/match/4653853?player=1467236) | 2026-07-10 | Belgium | 2-1 | 0 | not listed |
| [313](https://www.fotmob.com/match/4653855?player=1467236) | 2026-07-14 | France | 2-0 | 1 | 1 |
| [314](https://www.fotmob.com/match/4653858?player=1467236) | 2026-07-19 | Argentina | 1-0 | 1 | 1 |
