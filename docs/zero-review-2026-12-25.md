# Review of 41 match records · 25 December 2026

**Follow-up:** [corrections 003](../scripts/backfills/reviewed-corrections-003.json) recovered all ten remaining touch counts. The audit now has 47 flags on 39 matches: 37 xG and 10 xA, with overlap. #149 and #172 have no remaining zero flags. The tables below preserve the original review after batch 002.

Of 208 appearances, 41 had at least one suspicious zero. Restoring 24 passing lines and 14 touch counts reduced the number of **field warnings from 95 to 57**. All 41 still have a question in at least one field. This is a dated investigation, not an instruction to suppress those warnings. Run `npm run audit:archive` for the current queue.

| Check | Before | After |
| --- | ---: | ---: |
| Zero pass attempts with involvement | 24 | 0 |
| Zero touches with involvement | 24 | 10 |
| Shots but zero xG | 37 | 37 |
| Assists but zero xA | 10 | 10 |

[Reviewed corrections 002](../scripts/backfills/reviewed-corrections-002.json) records each original value, replacement and source. Passing accuracy was calculated from completed/attempted counts. Do not interpret a dash in a provider table as zero. The provider did not report touches for the ten oldest affected games. For #238 the [dated Sofascore line](https://www.sport5.co.il/articles.aspx?FolderID=4454&docID=502072) takes precedence (55, not 57). For #254 [Stats Room](https://statsroom.com/player/lamine-yamal-37656179/950023189) and [StatEdge](https://statedge.pl/en/mecze/92033) report 44/50 passes, while [UEFA](https://www.uefa.com/newsfiles/UNL/2025/2044949_TPD.pdf) reports 44/51; keep numerator and denominator from the same convention.

The [club's match record](https://www.fcbarcelona.com/en/matches/132859/deportivo-guadalajara-fc-barcelona-copa-del-rey-2025-2026) confirms #276 was the round of 32. The round of 16 was #281. No score, goal, assist, rating or expected-stat value changed.

## Why the remaining zeros need different treatment

- **Liga:** [StatMuse 2023/24](https://www.statmuse.com/fc/player/lamine-yamal-8041/matches?seasonYear=2024) reports #135 0.02, #144 0.02, #147 0.03, #164 0.03, #168 0.01, #169 0.04, #176 0.05, #184 0.03 xG. [2024/25](https://www.statmuse.com/fc/player/lamine-yamal-8041/matches?seasonYear=2025) has #205 0.03 and [#224](https://www.statmuse.com/fc/ask/lamine-yamal-vs-alaves-passes) 0.05. Consistent with low precision, not proof of the original rounding rule. In a 64-game spot check all 64 shot counts matched, but four xG values differed by more than 0.05 (#237, #239, #244 and #249). Selectively raising zeros would bias season totals.
- **Euro:** [Italy, #187](https://statfinch.com/Euro/2024/player/11527/lamine-yamal) shows 0.02 xG for the match vs 0.03 for its only shot. Either rounds to 0.0.
- **UNL:** [Nations League match estimates](https://statfinch.com/NationsLeague/2024/player/11527/lamine-yamal) suggest missing coverage rather than ordinary rounding, particularly for #253 (two goals, including a penalty). Check xG and non-penalty xG together with the original provider. Do not subtract a generic penalty constant.
- **Bulgaria:** [365Scores](https://www.365scores.com/es/news/lamine-yamal-como-jugo-vs-bulgaria/) 0.84 xG and 0.49 xA vs [Tifolab](https://www.tifolab.com/matches/1366280) 0.88 xG for #258. No individual model selected.
- **Cup:** Shotify reports [#276 0.14](https://www.shotifystats.com/match/guadalajara-vs-barcelona-2025-12-16/report), [#281 0.47](https://www.shotifystats.com/match/real-racing-club-vs-barcelona-2026-01-15/report) and [#286 0.17](https://www.shotifystats.com/match/albacete-balompie-vs-barcelona-2026-02-03/report) xG. Tifolab gives [#281 0.76](https://www.tifolab.com/matches/1503645) and [#286 0.21](https://www.tifolab.com/matches/1509770).
- **No comparable model:** no conclusive same-provider player figures. Do not substitute team xG, xAG, actual goals or actual assists. For #149 and #172 only touches remain open.

## Fixture checklist

Passes and touches show only newly recovered counts. A dash means no change, not zero. The open columns identify what still needs a source; they do not assert the archived values are wrong.

| ID | Date · opponent | Passes added | Touches added | Open | Evidence group |
| --- | --- | ---: | ---: | --- | --- |
| [133](https://www.yamalverse.com/matches/133) | 2023-09-08 · Georgia | 19/24 | — | touches, xG | No comparable model |
| [134](https://www.yamalverse.com/matches/134) | 2023-09-12 · Cyprus | 39/43 | — | touches, xG | No comparable model |
| [135](https://www.yamalverse.com/matches/135) | 2023-09-16 · Betis | — | — | xG | Liga |
| [144](https://www.yamalverse.com/matches/144) | 2023-10-28 · Real Madrid | — | — | xG | Liga |
| [147](https://www.yamalverse.com/matches/147) | 2023-11-12 · Deportivo Alaves | — | — | xG | Liga |
| [148](https://www.yamalverse.com/matches/148) | 2023-11-16 · Cyprus | 33/36 | — | touches, xG | No comparable model |
| [149](https://www.yamalverse.com/matches/149) | 2023-11-19 · Georgia | 23/25 | — | touches | — |
| [158](https://www.yamalverse.com/matches/158) | 2024-01-11 · Osasuna | 30/34 | — | touches, xG | No comparable model |
| [159](https://www.yamalverse.com/matches/159) | 2024-01-14 · Real Madrid | 8/9 | — | touches, xG | No comparable model |
| [161](https://www.yamalverse.com/matches/161) | 2024-01-24 · Athletic Club | 23/30 | — | touches, xG | No comparable model |
| [164](https://www.yamalverse.com/matches/164) | 2024-02-03 · Deportivo Alaves | — | — | xG | Liga |
| [168](https://www.yamalverse.com/matches/168) | 2024-03-03 · Athletic Club | — | — | xG | Liga |
| [169](https://www.yamalverse.com/matches/169) | 2024-03-08 · Mallorca | — | — | xG | Liga |
| [172](https://www.yamalverse.com/matches/172) | 2024-03-22 · Colombia | 6/6 | — | touches | — |
| [173](https://www.yamalverse.com/matches/173) | 2024-03-26 · Brazil | 25/29 | — | touches, xA | No comparable model |
| [176](https://www.yamalverse.com/matches/176) | 2024-04-13 · Cadiz | — | — | xG | Liga |
| [184](https://www.yamalverse.com/matches/184) | 2024-05-26 · Sevilla | — | — | xG | Liga |
| [185](https://www.yamalverse.com/matches/185) | 2024-06-08 · Northern Ireland | 19/22 | — | touches, xA | No comparable model |
| [187](https://www.yamalverse.com/matches/187) | 2024-06-20 · Italy | — | — | xG | Euro |
| [197](https://www.yamalverse.com/matches/197) | 2024-09-05 · Serbia | 33/39 | 73 | xG | UNL |
| [198](https://www.yamalverse.com/matches/198) | 2024-09-08 · Switzerland | 9/12 | 29 | xG, xA | UNL |
| [205](https://www.yamalverse.com/matches/205) | 2024-10-06 · Deportivo Alaves | — | — | xG | Liga |
| [206](https://www.yamalverse.com/matches/206) | 2024-10-12 · Denmark | 37/44 | 69 | xG | UNL |
| [217](https://www.yamalverse.com/matches/217) | 2025-01-08 · Athletic Club | 10/18 | 37 | xG | No comparable model |
| [218](https://www.yamalverse.com/matches/218) | 2025-01-12 · Real Madrid | 21/23 | 42 | xG | No comparable model |
| [219](https://www.yamalverse.com/matches/219) | 2025-01-15 · Betis | 19/23 | 46 | xG, xA | No comparable model |
| [224](https://www.yamalverse.com/matches/224) | 2025-02-02 · Deportivo Alaves | — | — | xG | Liga |
| [225](https://www.yamalverse.com/matches/225) | 2025-02-06 · Valencia | 50/60 | 76 | xG | No comparable model |
| [229](https://www.yamalverse.com/matches/229) | 2025-02-25 · Atletico Madrid | 31/44 | 76 | xG, xA | No comparable model |
| [234](https://www.yamalverse.com/matches/234) | 2025-03-20 · Netherlands | 19/28 | 38 | xG | UNL |
| [235](https://www.yamalverse.com/matches/235) | 2025-03-23 · Netherlands | 35/45 | 74 | xG | UNL |
| [238](https://www.yamalverse.com/matches/238) | 2025-04-02 · Atletico Madrid | 26/35 | 55 | xG, xA | No comparable model |
| [245](https://www.yamalverse.com/matches/245) | 2025-04-26 · Real Madrid | 37/43 | 71 | xG, xA | No comparable model |
| [253](https://www.yamalverse.com/matches/253) | 2025-06-05 · France | 24/29 | 50 | xG | UNL |
| [254](https://www.yamalverse.com/matches/254) | 2025-06-08 · Portugal | 44/50 | 81 | xG | UNL |
| [258](https://www.yamalverse.com/matches/258) | 2025-09-04 · Bulgaria | — | — | xG, xA | Bulgaria |
| [259](https://www.yamalverse.com/matches/259) | 2025-09-07 · Turkey | — | — | xG, xA | No comparable model |
| [276](https://www.yamalverse.com/matches/276) | 2025-12-16 · Guadalajara | — | — | xG, xA | Cup |
| [279](https://www.yamalverse.com/matches/279) | 2026-01-07 · Athletic Club | — | — | xG | No comparable model |
| [281](https://www.yamalverse.com/matches/281) | 2026-01-15 · R. Racing Club | — | — | xG | Cup |
| [286](https://www.yamalverse.com/matches/286) | 2026-02-03 · Albacete | — | — | xG | Cup |
