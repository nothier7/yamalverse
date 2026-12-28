# Top Right Lamine

The server reads a private Supabase Storage bucket, `top-right-lamine`. No frontend request calls PitchAPI. Each season contains two versioned objects: `v1/<start year>/matches.json.gz` (normalized match records) and `published.json.gz` (all five leagues and La Liga). These are separate from the Yamal match log. Data definitions: [PitchAPI metrics](https://pitchapi.dev/docs/metrics).

## Refresh and recovery

GitHub Actions → **Refresh Top Right Lamine** runs at 01:23, 13:23, 19:23 and 22:23 UTC. Use **Run workflow** on `main` for a manual production refresh. Follow the [shared runner cutover](ai-insight-ops.md#switch-both-scheduled-jobs-to-github-actions-runners) for both jobs before switching to Cloudflare. Runner mode requires the Actions secrets `CRON_SECRET`, `PITCHAPI_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY`. The production app still needs Supabase access and the same `CRON_SECRET`; the Worker does not need `PITCHAPI_KEY`.

The workflow checks all five fixture lists for 2026/27 and fetches new finishes, changed scores or fixtures, and corrections on the first and third days after a match date. Each pass attempts up to 110 fixtures, with an 18-second request timeout and an 80-second provider budget.

If a report fails or the budget expires, the pass saves validated fixtures once in the private archive. Failed and unattempted fixtures remain due on the next pass. The public comparison stays unchanged until every pending fixture is resolved and both scopes pass validation. If publication fails after saving the archive, the next pass compares both complete snapshots with storage and repairs stale stats even when the match count hasn't changed.

The workflow makes up to three passes when fixtures remain, then fails if the backlog persists. Check the workflow counts for a delayed report, quota issue or storage failure. Rerun after the issue clears, or allow the next scheduled job to resume. Runner mode requires `remaining: 0` before attempting passing sync and expiring the `top-right` tag. If only the final cache request fails, [retry revalidation](ai-insight-ops.md#retry-revalidation-only) with `target=top-right`.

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
