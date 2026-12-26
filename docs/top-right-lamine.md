# Top Right Lamine

The server reads a private Supabase Storage bucket, `top-right-lamine`. No frontend request calls PitchAPI. Each season contains two versioned objects: `v1/<start year>/matches.json.gz` (normalized match records) and `published.json.gz` (all five leagues and La Liga). These are separate from the Yamal match log. Data definitions: [PitchAPI metrics](https://pitchapi.dev/docs/metrics).

## Refresh and recovery

GitHub Actions → **Refresh Top Right Lamine** runs at 01:23, 13:23, 19:23 and 22:23 UTC. Use **Run workflow** for a manual refresh. It needs repository secrets `CRON_SECRET` and `PITCHAPI_KEY`. The production server needs the same `CRON_SECRET`, `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Never expose the provider key in a public variable, a URL or the client bundle.

The workflow checks all five fixture lists for 2026/27 and fetches new finishes, changed scores or fixtures, and corrections on the first and third days after a match date. Each pass attempts up to 110 fixtures, with an 18-second request timeout and an 80-second provider budget inside the 120-second route. The remaining time is for storage and cache invalidation.

If a report fails or the budget expires, the pass saves validated fixtures once in the private archive. Failed and unattempted fixtures remain due on the next pass. The public comparison stays unchanged until every pending fixture is resolved and both scopes pass validation. If publication fails after saving the archive, the next pass compares both complete snapshots with storage and repairs stale stats even when the match count hasn't changed.

The route reports `ok:false` with `remaining` (HTTP 202 for partial progress, 503 when stalled). The workflow makes up to three passes when fixtures remain, then fails if the backlog persists. Check the workflow counts and server logs for a delayed report, quota issue or storage failure. Rerun after the issue clears, or allow the next scheduled job to resume. Only HTTP 200 with `ok:true` and `remaining:0` means complete.

## Passing refresh

After a successful refresh the same job checks for up to four recent unlinked Yamal appearances. It spends at most 12 seconds on this step, skips provider calls when nothing is pending, and retries on future runs. A warning in the workflow and server logs indicates a deferred sync. Check for missing provider reports or unreviewed opponents. A healthy comparison snapshot can coexist with a pending passing sync.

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

For a new season, update the season labels, defaults, provider season names and refresh target together. Seed and validate before changing the public default; early-season groups may not yet meet the minimum playing time.
