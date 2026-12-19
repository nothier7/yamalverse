# Yamalverse release and archive checks

## Before releasing

Use current Node 22 with the project’s Supabase environment. Do not put a service key in the client or PR workflow.

1. Run `npm ci`, `npm test`, `npm run typecheck`, `npm run lint` and `npm audit --omit=dev --audit-level=high`.
2. Run `npm run audit:archive` with the **public** Supabase URL and anon key. This reads all rows. It fails on invalid counts, inconsistent results, duplicate fixture dates, or evidence mismatches. A pass is not proof all fixtures or values are present. Review `missingByColumn`, `unrated`, `noProviderRating`, and `reviewZeroXgWithShots` separately.
3. Run `npm run build` and `npm run start`, then `node scripts/verify-seo.mjs http://localhost:3000` in another terminal. Repeat the SEO check against the canonical origin after deployment. Verify a head-to-head share card, a correction link, and a per-game breakdown on a phone.
4. Before using Supabase CLI migrations on the existing project, reconcile its migration history with the actual schema. On 2026-12-19 the SQL editor applied **202612030001** directly, and the four fixtures in **202612030002** were populated via the guarded enrichment script. Do not rerun the column additions blindly. The pilot SQL's literal hyphen check can miss scores with en dashes. Confirm IDs 331, 320, 322 and 338 before treating the pilot as complete.

## Source and review policy

- Confirm the date, club or country, opponent, competition, and team-first score. Shootout wins and losses can have a tied score. Record appearances, not fixtures in which the player was absent. Cross-check the [club's results](https://www.fcbarcelona.com/en/football/first-team/results) and actual lineups.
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

## Search and funding experiment

- Prioritize the existing honours, opponents, Real Madrid, Atlético Madrid and per-game pages. Use the first paragraph to answer the question and offer something to click through for: finals, dated match logs, comparable periods or a downloadable card. [Google's CTR guidance](https://support.google.com/webmasters/answer/17010961) and [snippet guidance](https://developers.google.com/search/docs/appearance/snippet) support matching titles and visible copy to real queries. Google can rewrite snippets.
- Note the release and recrawl dates. Compare 28 complete days after recrawl to the prior equivalent window. Export Web and AI reports separately, never adding totals. Break down each page by query, country, device and similar position. Track clicks and CTR (total clicks divided by total impressions). Record match-day spikes and avoid calling a one-click change a trend. Compare Big Games as context, not a randomized control.
- [StatMuse](https://www.statmuse.com/fc/player/lamine-yamal-8041/career-stats?seasonYear=2023) gives a useful benchmark for season splits. [Messi vs Ronaldo](https://www.messivsronaldo.app/articles/read-football-statistics-beyond-scoreline/) pairs numbers with interpretation. Publish an original analysis only when the archive can answer a repeated question with a reproducible comparison and links to the matches. Avoid a generated news feed or pages for every filter.
- Compare visits to /support with actual contributions in Buy Me a Coffee over the same period. These are separate measures, not attributed conversions. Never count a page view as a payment.
- Donations fit the [Vercel Hobby guidance](https://vercel.com/docs/limits/fair-use-guidelines). Before selling subscriptions, sponsorships or ads, confirm commercial hosting and permission for data and visual assets, including [Sofascore terms](https://www.sofascore.com/terms-and-conditions). [FootyStats](https://footystats.org/premium/) offers deeper analysis as a paid product. Test demand for saved comparisons or custom reports through feedback first. Keep the match facts freely accessible.
