# Yamalverse release and archive checks

## Before releasing

Use current Node 22 with the project’s Supabase environment. Do not put a service key in the client or PR workflow.

1. Run `npm ci`, `npm test`, `npm run typecheck`, `npm run lint` and `npm audit --omit=dev --audit-level=high`.
2. Run `npm run audit:archive` with the **public** Supabase URL and anon key. This reads all rows. It fails on invalid counts, inconsistent results, duplicate fixture dates, or evidence mismatches. A pass is not proof all fixtures or values are present. Review `missingByColumn`, `unrated`, `noProviderRating`, and `reviewZeroXgWithShots` separately.
3. Run `npm run build` and `npm run start`, then `node scripts/verify-seo.mjs http://localhost:3000` in another terminal. Repeat the SEO check against the canonical origin after deployment. Verify a head-to-head share card, a correction link, and a per-game breakdown on a phone.
4. Before using Supabase CLI migrations on the existing project, reconcile its migration history with the actual schema. On 2026-12-19 the SQL editor applied **202612030001** directly, and the four fixtures in **202612030002** were populated via the guarded enrichment script. Do not rerun the column additions blindly. The pilot SQL's literal hyphen check can miss scores with en dashes. Confirm IDs 331, 320, 322 and 338 before treating the pilot as complete.

## Source and review policy

- Confirm the date, club or country, opponent, competition, and team-first score. Shootout wins and losses can have a tied score. Record appearances, not fixtures in which the player was absent. Cross-check the [club's results](https://www.fcbarcelona.com/en/football/first-team/results) and actual lineups.
- The read-only archive audit checks the 2 December 2026 baseline by competition: [Barcelona](https://theanalyst.com/players/1403/lamine-yamal/career) 60 and [Spain competitive games](https://theanalyst.com/players/1403/lamine-yamal/national/career) 10. The friendly assists are one for Olmo [against Brazil](https://en.as.com/resultados/futbol/amistosos/2023/directo/amistosos_a_1_470793/) and two for Ruiz and Oyarzabal [against Northern Ireland](https://www.fotmob.com/matches/spain-vs-northern-ireland/2dttcu). The [Messi assist index](https://www.messivsronaldo.app/messi-all-assists/) distinguishes 106 qualifying assists from 38 excluded events through 2011. The USA match listed on 29 June 2007 there was played 28 June locally.
- Always use [Opta Goal Assist](https://www.statsperform.com/opta-event-definitions/) for assists, G+A, rates and comparisons. Check the final teammate touch on each scoring play. Exclude second assists, penalties or free kicks won, forced own goals and shot rebounds. Only count a deflection if the ball was already headed to the scorer. Never import a fantasy count. New import payloads should specify `assistDefinition: "opta"`; existing untagged counts have the same meaning. Resolve conflicting credits from the event report before importing. Don't add a penalty won to assists or add assists to an already inclusive chances-created total.
- Store new rating evidence in a numbered JSON batch like [007](../scripts/backfills/sofascore-ratings-007.json). Only use direct Sofascore evidence or a reviewed report explicitly quoting its rating. Never substitute the publisher's own grade. Import the batch in [ratingEvidence.ts](../src/app/lib/ratingEvidence.ts) for on-page attribution.
- Dry-run `node --env-file=.env scripts/backfill-yamal-ratings.mjs scripts/backfills/sofascore-ratings-007.json` with the intended batch path. Only after checking every eligible record should an authorized operator append `--write`. The script updates null ratings one by one and reads them back publicly. Recheck after any interruption. Use the [advanced stats guide](match-advanced-stats.md) for individual fields. An unreported value is not a zero. Do not substitute ground duels for all duels or a rating for a WhoScored award.
- To complete history at scale, obtain a permitted fixture-level export with provider identifiers, definitions, source timestamps and display rights. Match IDs to the archive before importing. Preserve source conflicts for human review rather than preferring a newer scrape.

### Open review queue, 19 December 2026

The [RFEF report](https://rfef.es/es/node/112427) supports the corrected Spain–Uruguay team-first 1–0 on #309. These other differences remain unresolved; keep existing non-null values until a finalized source settles them.

| ID | Stored | Published comparison |
| --- | --- | --- |
| 195 | 45/59 passes, 7/11 dribbles | [AS quoting Sofascore](https://as.com/us/futbol/lamine-yamal-esta-inspirado-en-el-inicio-de-laliga-n/): 41/54 and 6/10. Four key passes need a direct source. |
| 317 | 10 rating | [Rayo report](https://www.sofascore.com/news/barcelona-5-2-rayo-vallecano-yamal-leads-a-five-star-show): 9.8 |
| 318 | 66/79 passes | [Valencia report](https://www.sofascore.com/news/valencia-0-5-barcelona-yamal-runs-the-show-at-mestalla): 65/79 |
| 319 | 41/44 passes, 74 touches | [Feyenoord report](https://www.sofascore.com/news/barcelona-5-1-feyenoord-yamal-shines-in-ucl-opener): 44/47 and 77 |
| 327 | 9.8 rating | [Croatia report](https://www.sofascore.com/news/uefa-nations-league-spain-beats-croatia): 9.9 |

Review the 37 zero-xG records with shots, starting with the 13 scoring appearances. The data alone cannot distinguish rounded values from historical placeholders. Do not convert them all to null or reconstruct xG from goals.

### Competition release follow-up

Ratings 008–011 added 55 previously empty ratings, with a public readback on all four batches. In Comuniate, use only the value in parentheses when the report explicitly labels it “Nota Sofascore”, never the adjacent fantasy points. Hold #194 and #224 for conflicting values. For #151 the provider records N/A. Run the audit to refresh the remaining queue. Some third-party reports may be revised later; keep links, not screenshots or full copies.

Advanced batch 002 added 36 observations on 18 previously empty fixtures. The reads for #294 and #323 use the sum of explicitly reported duel wins and losses, not an estimated denominator. Several reports differ from the match archive in other columns: review #303, #308, #325, #326, #330 and #333 for rating differences, #305 for dribbles, and #306 for round and minutes. The backfill did not overwrite those fields. Do not treat historical zero touches and pass attempts as reliable indicators of involvement without checking sources.

### El Clásico archive review

Rating batches 012–013 filled eight La Liga ratings and one Champions League rating. The latter is [Sofascore via Terrikon](https://terrikon.com/posts/459753). Advanced batch 003 records seven observations for #144, #249 and #264. Each source is the archived Sofascore fixture URL. The accompanying report links document where the Sofascore numbers were quoted. Preserve #144's minutes for review (14 in the archive, 18 in the report); do not infer a total from the one reported duel win.

Keep #178 on hold: the secondary account also differs on touches and pass counts. Review #336's stored 8.0 versus the [7.9 in the Aston Villa report](https://www.sofascore.com/news/barcelona-3-0-aston-villa-raphinha-brace-cancelo-stars). For #327, the [Nations League team of the week](https://www.sofascore.com/news/nations-league-totw-yamal-shines-costa-stands-tall) supports the stored 9.8. Do not resolve discrepancies by automatically preferring the match report.

### December 25 maintenance

- UEFA's official reports for [Frankfurt](https://www.uefa.com/newsfiles/UCL/2026/2045995_FR.pdf) and [Copenhagen](https://www.uefa.com/newsfiles/UCL/2026/2046033_FR.pdf) confirm Yamal was booked in each match (#274 and #284). The audit checks those rows.
- [Batch 014](../scripts/backfills/sofascore-ratings-014.json) added Monaco and Young Boys from a report quoting Sofascore. [Batch 015](../scripts/backfills/sofascore-ratings-015.json) added Spain–Albania from the explicit Sofascore column, not fantasy points.
- [Advanced batch 004](../scripts/backfills/advanced-004.json) added ten observations on #215, #233 and #246. Keep existing non-null fields pending final evidence: compare passes and touches on #215, passes and dribbles on #233 and #246, and #246's rating (8.4 stored, 8.5 in the secondary report). Do not convert ground duel splits to total duels.

### Match cards and Spanish release

- [Ratings 016](../scripts/backfills/sofascore-ratings-016.json) adds seven Barcelona grades. This resolves the holds above: [Athletic #194](https://www.sofascore.com/football/match/athletic-club-fc-barcelona/rgbsAgb#id:12437652) was 7.4 and [Alavés #224](https://www.sofascore.com/football/match/deportivo-alaves-fc-barcelona/rgbsKhb#id:12437743) was 7.9. Use the dated Sofascore calendar, wait until the event ID, date and final score agree, then inspect Yamal's own rating under Lineups → Performance. A substitute's rating may be adjacent to the player replaced. Do not use an aggregate or a live grade.
- [Advanced 005](../scripts/backfills/advanced-005.json) and [006](../scripts/backfills/advanced-006.json) added 18 previously unreported fields across nine matches. The reports are linked alongside the fixture data in both languages. The sources differ on other metrics for #248, #283, #284 and #285; do not overwrite those ratings, touches, passes or dribble counts. The penalty won in #253 is not an assist.
- Those six Spain fixtures were verified on 26 December in [ratings 017](../scripts/backfills/sofascore-ratings-017.json). #151 remains provider N/A.
- Match pages link to a public 1200 × 630 preview in each language. Check both `/matches/253` and `/es/partidos/253` with a crawler user agent. Inspect their returned PNGs and an unrated appearance. Page links and image URLs are distinct; social platforms may cache existing previews. The three downloadable formats load on demand. Test save, image copy and the native share sheet on a supporting phone.
- The Spanish launch includes the home, opponents, honours, match archive, season archive and their individual matches/seasons. Keep English-only destinations marked. The SEO verifier checks both directions of each translation pair, including pagination, and decodes both preview headers.

### Grandes partidos and Yamal vs Messi

- Check `/es/grandes-partidos` with a translated search such as “Inglaterra” and a knockout round. On `/es/yamal-vs-messi`, check both age and appearance cutoffs. Switch languages after changing the slider, then copy the link and download the chart. Filters and numbers must survive the switch; number formatting, match links and labels should follow the destination language. The SEO verifier compares the server-rendered match IDs and comparison totals in both languages.
- [Advanced 007](../scripts/backfills/advanced-007.json) and [008](../scripts/backfills/advanced-008.json) filled 21 blank fields across seven matches, including Spain against Croatia and Georgia at Euro 2024. After public readback, 52 of 208 matches have at least one advanced field and 201 have a rating. The six outstanding Spain ratings and one N/A above are unchanged.
- #148 reports six duels won without an attempt count. Keep the denominator unknown. Keep the existing minutes and passing data on #219, final grade on #224 and dribbles on #186 pending reconciliation with the primary reports. Ground duels on #219, #224 and #266 are not all duels. No changes to Opta assists.

### Additional match evidence

- [009](../scripts/backfills/advanced-009.json), [010](../scripts/backfills/advanced-010.json) and [011](../scripts/backfills/advanced-011.json) added eight observations across Chelsea, Brazil, Frankfurt and Real Sociedad. Public readback and the archive audit confirmed 56 matches with advanced stats, 201 rated, 208 total. No ratings or assist credits changed.
- #173 has one penalty won, not an extra assist. For #274 and #282 the Sofascore matchday reviews confirm the fixtures, and the linked reports quote the player numbers. The Frankfurt article's “big chance” does not specify creation, so only the three key passes were recorded. The 15 duels won against Real Sociedad were ground duels, not all duels.
- Keep #230 and #259 on hold for dated primary evidence. The Turkey–Spain head-to-head page opens a different fixture. Check the score and date before relying on links with an event fragment.

### Spanish head-to-head and competition pages

- The Spanish opponent index links to the Real Madrid, Atlético, PSG, Bayern and France profiles. The competition index links to finals, knockouts and all seven tournament records. Match pages link back to the applicable records. Keep the five-minute cache window and check both language versions together.
- Stage and group keys stay stable across languages. Check `/es/rivales/real-madrid?stage=Finals`, `/es/eliminatorias?split=Stage&group=Quarter-final` and `/es/champions-league?split=Season&group=2024%2F25`. The unfiltered pages are canonical. The SEO verifier checks paired server-rendered summaries, result counts and match IDs; verify selected filters, share links and PNGs in the browser.
- [Advanced 012](../scripts/backfills/advanced-012.json) added three key passes and nine duels won in 14 attempts against Deportivo (#321). The report does not distinguish chances created from chances received. The big-chance field remains unknown.

### Yamal vs Cristiano Ronaldo

- The English and Spanish comparisons use [the first 236 senior appearances](../src/app/lib/ronaldoArchive.ts) through 30 December 2006. [Match history](https://www.messivsronaldo.app/match-histories/ronaldo-match-history/) uses the [Opta definition](https://www.messivsronaldo.app/assist-faqs/), not fantasy assists. [RSSSF](https://www.rsssf.org/miscellaneous/cronaldo-intlg.html) corroborates Portugal dates and goals. Totals: 193 club games (44 goals, 31 assists) and 43 caps (15 goals, 10 assists). No Olympics, reserves or club friendlies.
- Extend the archive before Yamal reaches the shortest remaining window: 43 caps, 193 club appearances or 236 combined. Reconcile the appended dates, minutes, goals and assists, then update the dated source notes and tests. If either archive runs out, the chart caps both careers at the common cutoff.
- Check both rivals and languages at the same age and after the same number of games. Ages use completed years plus days since the last birthday, not days since birth. Yamal on 2 December 2026 and Ronaldo on 26 June 2004 were both 19 years and 142 days old.
- [Advanced 013](../scripts/backfills/advanced-013.json) adds two key passes each for #261 and #271, and 10 of 19 duels won for #271. The PSG report gives 7.5 vs the archived 7.6. The later review of Atlético #271 is documented below; this batch only filled missing fields.
- [Advanced 014](../scripts/backfills/advanced-014.json) records one penalty won against Villarreal (#201) from LaLiga’s match log. It was missed and is not an assist. Public readback confirmed 60 of 208 appearances with advanced stats and 201 rated.

### UEFA reports and archive review

- [015](../scripts/backfills/advanced-015.json), [016](../scripts/backfills/advanced-016.json) and [017](../scripts/backfills/advanced-017.json) added 16 observations across 13 matches. Public before/after comparison: 73 of 208 matches have an advanced field; all existing values were preserved. UEFA's full-match player summary lists fouls suffered under FS, not FC (fouls committed). Leave blank cells unknown. The dated UEFA sheet is the lasting source for Albania (#188); the Sofascore pairing showed 24 June 2024 at review time and can change.
- **Applied and read back:** LaLiga played [Barcelona–Atlético, matchday 19](https://www.laliga.com/partido/temporada-2025-2026-laliga-ea-sports-fc-barcelona-atletico-de-madrid-19) early. The archive numbered these fixtures in date order. Five linked corrections: #271 15 → 19, [#273 Betis](https://www.laliga.com/partido/temporada-2025-2026-laliga-ea-sports-real-betis-fc-barcelona-15) 16 → 15, [#275 Osasuna](https://www.laliga.com/partido/temporada-2025-2026-laliga-ea-sports-fc-barcelona-ca-osasuna-16) 17 → 16, [#277 Villarreal](https://www.laliga.com/partido/temporada-2025-2026-laliga-ea-sports-villarreal-cf-fc-barcelona-17) 18 → 17 and [#278 Espanyol](https://www.laliga.com/partido/temporada-2025-2026-laliga-ea-sports-rcd-espanyol-de-barcelona-fc-barcelona-18) 19 → 18.
- [Reviewed corrections 001](../scripts/backfills/reviewed-corrections-001.json) preserves sources and before/after values for all nine matches, including Celta (#306, week 33). To verify without writing use `node --env-file=.env scripts/apply-reviewed-corrections.mjs`. A clean rerun lists no pending IDs. With `--write` it checks all fixtures, conditionally updates only reviewed fields, and verifies public readback. The updates are per fixture, not one transaction.
- #271: 87 completed minutes (substituted in the 88th), 3 shots, none on target, 85 touches, [9/16 dribbles](https://magazine.comunio.es/barcelona-atletico-analisis-de-las-notas-en-sofascore/). [37/54 passes](https://footholics.com/jugador.php?eq=83&j=Lamine+Yamal&t=2025/2026) includes 1/2 crosses; do not mix that with the 36/52 excluding crosses. Two key passes, 10/19 duels and 7.0 rating unchanged.
- #263: 28/31 passes per UEFA, three shots and 57 touches. #264: away at Real Madrid, 44/55 (80%). #259: only the derived pass percentage changed (23/27 = 85.19%); keep the underlying counts under review. The repeated xG, non-penalty xG and xA values on #262, #263 and #271 still need like-for-like evidence. No expected values, assists or ratings were changed.

### Three-player comparisons

- Use /yamal-vs-messi-vs-ronaldo and /es/yamal-vs-messi-vs-ronaldo. Check that switching language or player tabs retains the team, metric, mode and selected cutoff. Share links and downloaded PNGs must use the same selection. A tied endpoint uses concentric colors.
- Compare to the youngest common age cutoff or the shortest filtered archive, not the date today. At 208 appearances the current totals are 148 (Yamal), 148 (Messi) and 80 (Ronaldo) goals plus assists. At 19 years and 142 days the comparison instead spans 208, 61 and 82 appearances. Extend Ronaldo's 43 internationals before Yamal's 44th cap.

### Match integrity and publication

- [Advanced 018](../scripts/backfills/advanced-018.json) added 14 stats across seven games, including five UEFA reports, Atlético (#238) and Dortmund (#242). Readback: 80/208 matches with advanced data; 201 rated. Count explicit zeroes only; missing evidence is not zero.
- [Advanced 019](../scripts/backfills/advanced-019.json) added fouls drawn in 11 La Liga matches, including two confirmed zeros. Totals: 91/208 with advanced stats; 201 rated.
- [Review of 41 flagged games](zero-review-2026-12-25.md): [corrections 002](../scripts/backfills/reviewed-corrections-002.json) recovered 24 passing lines and 14 touch counts and fixed Guadalajara's cup round. Public readback of both batches confirmed 109 field changes across 36 fixtures. Run `npm run audit:archive` after changes. Errors block the audit. At that stage there were 57 review flags, including ten missing touch counts subsequently recovered in corrections 003.
- Run the match importer without `--write` first. Check `archiveChecked: true` and inspect the review codes. An offline dry run cannot detect copied lines. Fix incorrect values; only if the source confirms a flagged anomaly, provide a dated explanation per code, e.g. `"integrityReview":{"zero-xg":{"date":"YYYY-MM-DD","reason":"Provider rounds the single attempt to zero."}}`. The importer rechecks history before writing; notes cannot override math or matchweek errors. Keep the output with the source evidence.

### Match coverage and comparison previews

- [Advanced 020](../scripts/backfills/advanced-020.json) filled 65 previously empty stats (20 duels won/attempted pairs, 12 key-pass counts, 12 fouls drawn and one big-chances-created count) plus 21 source URLs. Public readback: 112/208 appearances with at least one advanced stat (89/170 Barcelona, 23/38 Spain); 201 rated. No goals, assists or ratings changed.
- Review /methodology#coverage and /es/metodologia#coverage for live totals. All 208 appearances now have touches, including 44 for #133. There are 47 open flags across 39 appearances: 37 with shots but zero xG and 10 with assists but zero xA. The match sheets mark those unresolved zeros and corresponding non-penalty xG as unavailable. When confirming a genuine zero, update the relevant set in matchConfidence.ts and retain the evidence. Check #209 for zero fouls drawn.
- Run `node scripts/verify-seo.mjs http://localhost:3000 --all-matches` against a production build. Comparison links must preserve the selected stat, scope, mode and cutoff in their social previews in both languages. Search canonicals omit the filters; image URLs must not include campaign tracking.

### Advanced coverage and recovered touches

- Batches [021](../scripts/backfills/advanced-021.json), [022](../scripts/backfills/advanced-022.json), [023](../scripts/backfills/advanced-023.json), [024](../scripts/backfills/advanced-024.json), [025](../scripts/backfills/advanced-025.json) and [026](../scripts/backfills/advanced-026.json) added 474 individual counts plus 96 source links. Public readback: 208/208 with at least one advanced stat, not six complete categories. There are 156 key-pass counts, 143 fouls drawn, 111 complete duel pairs, 80 crossing pairs and 21 big-chances-created counts.
- League sources: date and score matched to RWE-Portal and Footholics. Held conflicting duel pairs on #141, #164, #166, #195, #196, #202, #203, #205, #227, #228, #236, #239, #247 and #287. Also held #196 key passes and #295's ambiguous duels. Only use paired cross counts. The penalties against Celta and Girona were won, not assists. Unanchored Sofascore pairings are head-to-head context, not dated evidence.
- [Colombia #172](https://www.fotmob.com/match/4414345): 0/1 ground and 0/0 aerial duels, one lost; RWE lists one attempt. Do not infer any fouls drawn from an empty cell. [Reviewed corrections 003](../scripts/backfills/reviewed-corrections-003.json) replaced the ten remaining touch placeholders using FotMob's individual player totals. The public archive comparison confirmed only the 580 intended field changes across 101 fixtures. Review #172, #173 and #185 shot counts and #173 passing separately; no shot, pass, minute, assist or rating changes here.
- Applied and checked: [Elche #315](https://www.laliga.com/partido/temporada-2026-2027-laliga-ea-sports-elche-cf-fc-barcelona-2) was matchweek 2, played 23 August 2026. [Athletic Club #316](https://www.laliga.com/partido/temporada-2026-2027-laliga-ea-sports-fc-barcelona-athletic-club-1) was matchweek 1, played 27 August. Only those two round fields changed. The importer uses the reviewed order independently of appearance dates.

### Playmaking and big-game comparison

- [Supplemental evidence 001](../scripts/backfills/supplemental-001.json) adds 100 La Liga big-chance counts (47 positive, 53 explicit zeros). Footholics’ “Ocasiones claras creadas” and StatMuse’s BCC column agree for all 100. Held #145 without corroboration, plus disagreements on #181, #184, #196, #302 and #318. Retained all existing figures, including #338 where StatMuse agrees with the stored count. Public readback: 121/208 appearances have this field, 110/116 in La Liga. These are partial samples, not career totals.
- [Supplemental evidence 002](../scripts/backfills/supplemental-002.json) adds 108 previously null fields across 50 matches: 8 big-chance counts (including an explicit zero in [Real Sociedad #145](https://www.statmuse.com/fc/ask?l=laliga&q=Lamine+Yamal+BCC+vs+Real+Sociedad+on+November+4+2023)), 13 key-pass counts, 21 fouls-drawn counts and 35 duel totals, 31 with wins. The seven Champions League entries have explicit figures in both reports. Missing rows on FotMob are not zeros. Do not extrapolate that sample to all European games.
- Outstanding La Liga big-chance counts (StatMuse vs Footholics): #181 Sociedad 0/1, #184 Sevilla 0/1, #196 Valladolid 2/3, #302 Atlético 0/1, #318 Valencia 0/1. [ESPN](https://www.espn.com/soccer/lineups/_/gameId/401882888) and [GoalSoon](https://goalsoon.com/mec/2026090631963.html) also disagree for #318. Leave these null until the exact event and definition can be verified. Hold key passes #131, #196, #201, #207 and #277; do not add assists to reconcile providers. For #317, the pair of reports disagrees with the archived duel wins, so attempts remain null.
- Compare /playmaking and /es/creacion-de-juego with club seasons, Spain calendar years and partial coverage. Per-90 denominators use only the minutes of matches with a recorded value for that stat. /big-games and /es/grandes-partidos compare the qualifying sample with its complement inside the selected team, period and opponent search. Named rank bands exclude unknowns. The SEO check requests actual 1200×630 previews with filters in both languages.

### Dribbles, fouls and shooting

- [Supplemental evidence 003](../scripts/backfills/supplemental-003.json): public readback confirmed 195 new fields in 88 appearances. Added 46 crossing pairs (41 league, five Champions League), 38 duel totals (34 with new wins, four with existing wins verified), 17 fouls-drawn counts, 11 key-pass counts and three penalties won. These are two-publisher checks; publishers can share a data supplier.
- Current coverage out of 208: fouls drawn 181, complete duels 184, key passes 180, complete crosses 126, penalties won 14. Keep #250, #251 and #285 crossing attempts open due to conflicting counts, #303 for conflicting duel wins and #309 for a date discrepancy. For source rechecks, the RotoWire summary for #331 (1/4) was indexed by date but redirects; the FOX Sports archive pages for #211 and #248 can shift as more stories are published.
- Initial progression review: 47 of 48 populated records from #261 onward were zero. See the dated correction and independent provider series below.
- Test /fouls-drawn and /es/faltas-recibidas with opponent selection and minimum minutes. Test /shooting and /es/remates with the rolling ten-match chart and filters. Compare goals to xG only for matching covered appearances.

### Passing and ball progression — 26 December 2026

- [Corrections 004](../scripts/backfills/reviewed-corrections-004.json) records the previous and corrected values with dated FBref links. All 107 nonblank earlier pass counts matched the archive; 26 other appearances and Guadalajara #276 had blank cells for both measures. Restore those blanks as null, not zero. The missing October–December block predates FBref’s January 2026 data change. The exact earlier import mechanism is unknown.
- Restored 15 pairs and the Espanyol pass count, and corrected Real Sociedad #260 from six to five carries (two archived reports). This batch changed 86 fields across 44 games. Thirty later zero pass counts without confirmation remain in storage but are excluded from match sheets and calculations. Confirmed earlier zeros remain, e.g. #135. An incoming zero with completed passes now requires an explicit review at import.
- [Migration 202612260001](../supabase/migrations/202612260001_passing.sql) applied in the SQL editor. Verify migration history before using the CLI. It adds a separate PitchAPI fixture ID and paired counts plus the passing analytics surface. No historical counters were reassigned.
- Public readback: 124 usable archival pairs and 65 PitchAPI pairs (43 La Liga, 14 Champions League, eight World Cup), with 21 in common. Use the union of 168/208 to measure coverage, never to calculate a blended rate. See [provider sync](top-right-lamine.md#passing-refresh). Both language versions use match-log minutes and the same complete pairs for both per-90 values. Pass accuracy is the ratio of summed completions and attempts on the full valid sample.
- [Supplemental 004](../scripts/backfills/supplemental-004.json) and [005](../scripts/backfills/supplemental-005.json) added 90 fields across 42 games: 33 crossing pairs, 10 big-chance counts, five duel pairs and four explicit zero fouls drawn. Public totals: 159 crossing pairs, 139 big-chance counts, 189 duel pairs and 185 fouls-drawn counts. Hold crossing disputes #250, #251, #274, #285, #312 and #336. FOX player report page numbers can change.
- Verify /passing and /es/pases, including the source toggle, no-data competitions, a period drilldown and shared PNGs. Run `npm run audit:archive` to enumerate uncovered fixtures.

### Defense, additional languages and archive review — 26 December 2026

- See the [defensive evidence and import guide](backfills/defense-audit.md). All 208 appearances have recoveries, but only 123 have verified total blocks. A second review of 30 older gaps found no comparable totals. Keep the other 85 values unavailable; shot blocks alone are insufficient.
- [Ratings 017](../scripts/backfills/sofascore-ratings-017.json) filled six empty Spain ratings using dated Sofascore lineups and the final score. Preserve each URL's event fragment: a pairing page can show a different match before it loads. Public readback: 207/208 rated; only [Porto #151](../scripts/backfills/sofascore-ratings-unavailable.json) has no provider grade.
- [Supplement 007](../scripts/backfills/supplemental-007.json) added five Champions League key-pass counts and eight explicit Spain fouls-drawn zeroes. Match ESPN's FA (fouls suffered) to the second number in L’Alerte Foot's fouls committed/suffered column or TheFootballTube’s fouls drawn. Never treat a dash as zero. Public readback: 185/208 key-pass counts and 193/208 fouls drawn. No assists changed. Register new numbered files in [one shared list](../scripts/backfills/supplements.mjs) for the importer, audit and match pages.
- Outstanding: no corroborating fouls-drawn values for Spain #133, #134, #172, #192, #308 and #328. Cup chances created on #229, #245, #276, #281 and #286 have only one reporting source. Do not backfill these from omissions.
- Use `node scripts/verify-seo.mjs http://localhost:3000 --all-matches` to check all match URLs. The home, archive, match details, defense, Big Games, Top Right Lamine and three comparisons support English, Spanish, French, Brazilian Portuguese and Catalan. Check a chart pin across languages, and compare the downloaded image, share URL and link preview with the selected period. G+A per 90 on Big Games uses only rows with goals, assists and positive minutes.
- To test the support prompt, use a fresh browsing session with storage enabled. After two distinct content pages, the third is eligible after three seconds. Language switches, filters and reloads do not count as new pages. A display starts a 30-day cooldown.

### Expected stats and public coverage — 26 December 2026

- [Migration 202612260003](../supabase/migrations/202612260003_expected_and_prompts.sql) was applied in the Supabase SQL editor. It preserved the 208 appearances and 96 prior engagement events. Reconcile migration history before using the CLI; do not reapply the SQL.
- See the [expected stats review and import instructions](backfills/expected-review.md). Public readback confirmed 197 source-linked rows: 178 xG, 177 non-penalty xG, 195 xA. The archive is a separate series. Run `npm run audit:archive` for remaining flags, then `node --env-file=.env scripts/apply-reviewed-corrections.mjs --expected` for the expected-stats dry run or omit `--expected` for the basic corrections. An up-to-date archive returns an empty plan for both.
- Compare `/coverage` with a season and a Spain calendar year. The dashboard shows 26 measures, counts verified zeroes, and links to the last observation and up to three recent gaps per measure. Coverage, shooting, playmaking, dribbles, fouls drawn and passing support all five site languages. The local SEO verifier checks both filtered and unfiltered coverage across translations.

## Search and funding experiment

Search Console baseline (Web, 26 Nov–23 Dec 2026): 55 clicks / 9,107 impressions. Big Games 18/811, opponents 15/1,935, honours 5/1,712, Real Madrid 2/1,450, Atlético 0/391. The December 20 indexing report listed 39 URLs, including four matches. The last inspected crawls for honours, Real Madrid and Atlético preceded the December 19 title release. This is a baseline, not a result.

After deployment, check the live sitemap against `/matches` and inspect a new season, a match beyond page one and the three title changes in Search Console. The optional local command `node scripts/verify-seo.mjs http://localhost:3000 --all-matches` checks metadata on every fixture in addition to following the complete archive without JavaScript.

### Engagement reporting

For the private report, run `npm run report:donations` with the server credentials configured locally. The default window includes today (partial) and the preceding 27 UTC dates. To see seven days, run `npm run report:donations -- --days 7`. Read prompt views, clicks, dismissals and click-through rate by section. Ordinary support clicks are separate. A navigation away is not a dismissal, and a click is not a confirmed donation. Prompt-specific counts begin at application deployment; do not reconstruct them from historical support clicks.

Migration [202612250002](../supabase/migrations/202612250002_engagement_reports.sql) was applied in the Supabase SQL editor on 2026-12-25. The surface constraint now accepts Playmaking, Shooting, Fouls Drawn and both additional Ronaldo comparisons. All 22 previous events and row-level security were preserved. New categories start when the application deploys; historical `other` counts cannot be reassigned.

Migration [202612250001](../supabase/migrations/202612250001_engagement_daily.sql) was applied directly in the Supabase SQL editor. Reconcile migration history before using the CLI. On the canonical production site, the engagement endpoint counts only predefined surface/action pairs by UTC day. No search terms, addresses or visitor identifiers are stored in this table. Use the SQL editor for the last 28 complete days:

```sql
select surface, action, sum(total) as events
from public.engagement_daily
where day >= (now() at time zone 'UTC')::date - 28
  and day < (now() at time zone 'UTC')::date
group by surface, action
order by surface, events desc;
```

These are best-effort interactions, not unique visitors. A tagged link load (including a reload) is an arrival. Copying a link does not prove it was shared, and a support click is not a donation. Compare them with Web Analytics visits and Speed Insights field measurements separately. Verify both Vercel scripts and a successful 204 response to a real engagement on deployment. Preview and local builds intentionally skip analytics.

### Follow-up

- Prioritize the existing honours, opponents, Real Madrid, Atlético Madrid and per-game pages. Use the first paragraph to answer the question and offer something to click through for: finals, dated match logs, comparable periods or a downloadable card. [Google's CTR guidance](https://support.google.com/webmasters/answer/17010961) and [snippet guidance](https://developers.google.com/search/docs/appearance/snippet) support matching titles and visible copy to real queries. Google can rewrite snippets.
- Note the release and recrawl dates. Compare 28 complete days after recrawl to the prior equivalent window. Export Web and AI reports separately, never adding totals. Break down each page by query, country, device and similar position. Track clicks and CTR (total clicks divided by total impressions). Record match-day spikes and avoid calling a one-click change a trend. Compare Big Games as context, not a randomized control.
- [StatMuse](https://www.statmuse.com/fc/player/lamine-yamal-8041/career-stats?seasonYear=2023) gives a useful benchmark for season splits. [Messi vs Ronaldo](https://www.messivsronaldo.app/articles/read-football-statistics-beyond-scoreline/) pairs numbers with interpretation. Publish an original analysis only when the archive can answer a repeated question with a reproducible comparison and links to the matches. Avoid a generated news feed or pages for every filter.
- Compare visits to /support with actual contributions in Buy Me a Coffee over the same period. These are separate measures, not attributed conversions. Never count a page view as a payment.
- Donations fit the [Vercel Hobby guidance](https://vercel.com/docs/limits/fair-use-guidelines). Before selling subscriptions, sponsorships or ads, confirm commercial hosting and permission for data and visual assets, including [Sofascore terms](https://www.sofascore.com/terms-and-conditions). [FootyStats](https://footystats.org/premium/) offers deeper analysis as a paid product. Test demand for saved comparisons or custom reports through feedback first. Keep the match facts freely accessible.
