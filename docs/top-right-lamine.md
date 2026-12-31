# Top Right Lamine

The server reads a private Supabase Storage bucket, `top-right-lamine`. No frontend request calls PitchAPI. Each season contains two versioned objects: `v1/<start year>/matches.json.gz` (normalized match records) and `published.json.gz` (all five leagues and La Liga). These are separate from the Yamal match log. Data definitions: [PitchAPI metrics](https://pitchapi.dev/docs/metrics).

## Refresh and recovery

GitHub Actions → **Refresh Top Right Lamine** runs at 01:23, 13:23, 19:23 and 22:23 UTC. Use **Run workflow** on `main` for a manual production refresh. Follow the [shared runner cutover](ai-insight-ops.md#switch-both-scheduled-jobs-to-github-actions-runners) for both jobs before switching to Cloudflare. Runner mode requires the Actions secrets `CRON_SECRET`, `PITCHAPI_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. The production app still needs Supabase access and the same `CRON_SECRET`; the Worker does not need `PITCHAPI_KEY`.

The workflow checks all five fixture lists for 2026/27 and fetches new finishes, changed scores or fixtures, and corrections on the first and third days after a match date. Each pass attempts up to 110 fixtures, with an 18-second request timeout and an 80-second provider budget.

If a report fails or the budget expires, the pass saves validated fixtures once in the private archive. Failed and unattempted fixtures remain due on the next pass. The public comparison stays unchanged until every pending fixture is resolved and both scopes pass validation. If publication fails after saving the archive, the next pass compares both complete snapshots with storage and repairs stale stats even when the match count hasn't changed.

The workflow makes up to three passes when fixtures remain, then fails if the backlog persists. Check the workflow counts for a delayed report, quota issue or storage failure. Rerun after the issue clears, or allow the next scheduled job to resume. Runner mode requires `remaining: 0` before attempting passing sync and expiring the `top-right` tag. If only the final cache request fails, [retry revalidation](ai-insight-ops.md#retry-revalidation-only) with `target=top-right`.

## Monthly top-five races

These are dated snapshots, independent of the live scatter plot. Neither the
page nor its exports read raw match archives.

### Club & country — 2026 dribbles

The default 2026 dribbles race follows **the same five year-end finishers**
through 12 months, including the summer internationals. It does not claim
these were the overall top five each month. [The 60 cumulative scores](../src/app/lib/competitiveDribbles.ts)
come from the supplied Sofascore race `Jx4SGrClhfxK5xWk.mp4`, sampled at
3.74 seconds and every four seconds thereafter. Keep players keyed by ID,
not rank or club. Diomande changes club in August, when he ties Doku at 106.

To compare all 12 Yamal checkpoints with the match log, and reconcile each
league appearance against the local PitchAPI seed cache (read-only):

```sh
node --experimental-strip-types --env-file=.env --env-file=.env.local scripts/audit-dribbles-2026.mjs
```

All 57 competitive appearances sum to 229. Two friendlies (Serbia and Egypt)
add three and are excluded. Of the 229, 110 were outside La Liga. The other
119 in the archive compare with 115 in PitchAPI for the same 29 matches.
These are the only differences in **successful** take-ons:

| Date | Opponent | Archive ID | Archive | PitchAPI |
| --- | --- | ---: | ---: | ---: |
| 7 Feb | Mallorca | 287 | 2 | 1 |
| 31 Aug | Rayo Vallecano | 317 | 8 | 7 |
| 6 Sep | Valencia | 318 | 4 | 3 |
| 19 Sep | Sevilla | 325 | 5 | 4 |

Do not apply a Yamal-only correction to the league leaderboard. The reports
disagree on these four fixtures; the counts alone do not explain why.

For a fresh all-player calculation, supply two private, independently checked
inputs from **one source**. The [league feed](https://pitchapi.dev/leagues)
alone lacks full cup and international coverage.

```sh
node --experimental-strip-types scripts/competitive-dribbles.mjs manifest.json reports.json
```

The manifest lists the calendar year, source, fixtures and outfield participants
including substitutes. Reports contain the same match IDs, dates, competitions
and source, with one completed-dribble count per player. See [the input
schema](../scripts/competitive-dribbles.mjs). Any appearance in a top-five
domestic league qualifies a player for the full year's senior competitive
totals, including games before that appearance. The tool rejects incomplete
reports but cannot detect fixtures missing from both inputs. Review the
schedule and candidate output before replacing a snapshot. It never publishes.

### League only — all periods and metrics

[The league leaderboards](../src/app/lib/leagueRaceData.json) cover the 2026
calendar year and both league seasons. Unlike the scatter plot, the race compares raw
totals for every outfield player, without a minimum playing time. It includes
only league fixtures, not European cups, domestic cups or international games.
No player is pinned. A league race can finish without Yamal in the top five.

At each active month end, rank all players by their cumulative total. Ties keep
the previous order, then use the provider ID; only five rows are shown. The
previous total includes months outside the top five. Transfers preserve the ID
and totals but change the displayed club on the next appearance. Months without
fixtures are skipped; the final stop shows the actual cutoff. Use
[PitchAPI](https://pitchapi.dev/docs/metrics) completed take-ons, goals excluding
own goals, and inclusive chances created. Do not add assists again. We withhold
an assists leaderboard: PitchAPI's final-pass flag does not document the
[Opta](https://www.statsperform.com/opta-event-definitions/) deflection rules.

After **Refresh Top Right Lamine** succeeds, refresh this snapshot manually
from the repository root before a release. The first command reads each
normalized archive and its published check once using the existing local
Supabase credentials. It makes no provider calls or remote writes. It aborts on
unpublished totals, duplicate fixtures, malformed stats or a coverage rollback.

```sh
node --experimental-strip-types --env-file=.env --env-file=.env.local scripts/league-races.mjs --write
node --experimental-strip-types --test scripts/league-races.test.mjs
```

Review the date, match count and changed monthly leaders before including the
JSON in a release. Do not put raw match archives into the Actions cache.

## Passing refresh

After a successful refresh the same job checks for up to four recent unlinked Yamal appearances. It spends at most 12 seconds on this step, skips provider calls when nothing is pending, and retries on future runs. A warning in the workflow indicates a deferred sync. Check for missing provider reports or unreviewed opponents. A healthy comparison snapshot can coexist with a pending passing sync.

Use `node --experimental-strip-types scripts/sync-passing.mjs` for a full dry run, review the proposed fixtures, and add `--write` only to fill empty provider triplets. It uses the same local environment as the other commands below. Each write is conditional on unchanged fixture identity and blank provider fields, followed by a public readback. It never overwrites the historical columns.

Scope: 2025/26 and 2026/27 La Liga and Champions League, plus World Cup 2026. Maintain explicit provider IDs and names in syncPassing.ts when adding teams or seasons. The only date override is Uruguay–Spain #309, [26 June in Guadalajara](https://www.fifa.com/en/tournaments/mens/worldcup/canadamexicousa2026/articles/uruguay-spain-preview-live-stream-team-news-tickets) and 27 June UTC. Never apply a general one-day tolerance.

## Rebuild from scratch (not a routine refresh)

Run from the repo root with Node 22. The first command caches the two seasons under ignored `.superpowers/pitch-api/`. It resumes from previously downloaded files, so move affected files aside before rebuilding a corrected match. Budget three requests per uncached fixture plus league lists and occasional player reports to resolve missing shot identities.

```sh
node --experimental-strip-types --env-file=.env.local scripts/seed-pitchapi.mjs
node --experimental-strip-types --env-file=.env --env-file=.env.local scripts/publish-pitchapi.mjs 2025
node --experimental-strip-types --env-file=.env --env-file=.env.local scripts/publish-pitchapi.mjs 2026
```

The latter two commands are checks only. Review the coverage, cutoff, exclusions and Yamal totals. Append `--publish` to the appropriate command only to replace that season's archive and published snapshot. Avoid running this concurrently with the workflow. Manual publishes may take five minutes to appear in the page cache.

## Cloudflare chart inputs

Vercel reads the published season from private Storage. Cloudflare builds and
isolated previews read an exported public projection. **Production** Workers
serve prebuilt charts only while a current revision matches. Custom charts and
changed or unverified presets load the published season server-side and validate
the selected projection. Production needs the runtime Supabase service key, not
the PitchAPI token. Do not change Storage policies or put private credentials in
builds or staging.

1. Locally, `npm run cf:build` runs a separate export process with the local
   Supabase settings. In Actions, **Refresh Top Right Lamine** exports after a
   successful runner refresh on main. It reads the published object once per
   season, never the raw match archive. `publishedPitch` reconstructs only the
   season metadata and public player totals for both league scopes.
2. The handoff is **public data**. Only the projected `.yv-pitch.json` goes
   into the Actions cache. Never cache environment files, raw responses,
   signed download URLs, or the matches object. The cache is not a trust
   boundary; only trusted main workflows should produce these entries.
3. The Cloudflare plan, build and verification require an export less than
   24 hours old. They check all four cohorts and a digest of their contents.
   A corrected assist count changes this digest even when match counts and
   cutoff dates do not. A change between planning and building blocks staging.
4. For the first automated candidate, complete the runner cutover above and
   run **Refresh Top Right Lamine** successfully before enabling Cloudflare
   rebuilds. The legacy Vercel job does not seed the cache. Repeat the refresh
   if the cache is evicted or expires.
5. Follow [the revision rollout](cloudflare.md#phase-21-live-chart-corrections)
   before moving traffic. When enabled, the runner also verifies a public
   digest and timestamp before revalidation. After a manual Storage correction,
   refresh the proof as well. A new build restores the prebuilt fast path.

The Worker prebuilds the standard per-90 dribbles selection for both
seasons, both league scopes, four minute floors and two chart types across
five languages, for the report and the public Studio editor. A floor is
skipped when Yamal lacks the minutes. Other pairs and player pins are
not equivalent pages. Exercise the [non-default checks](cloudflare.md#phase-19-non-default-traffic-and-rollback)
before relying on prebuilt CPU measurements.

For a new season, update the season labels, defaults, provider season names,
refresh target, Cloudflare chart presets and smoke checks together. Seed and
validate before changing the public default; early-season groups may not yet
meet the minimum playing time.
