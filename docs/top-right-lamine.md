# Top Right Lamine

The server reads a private Supabase Storage bucket, `top-right-lamine`. No frontend request calls PitchAPI. Each season contains two versioned objects: `v1/<start year>/matches.json.gz` (normalized match records) and `published.json.gz` (all five leagues and La Liga). These are separate from the Yamal match log. Data definitions: [PitchAPI metrics](https://pitchapi.dev/docs/metrics).

## Refresh and recovery

GitHub Actions → **Refresh Top Right Lamine** runs at 01:23, 13:23, 19:23 and 22:23 UTC. Use **Run workflow** for a manual refresh. It needs repository secrets `CRON_SECRET` and `PITCHAPI_KEY`. The production server needs the same `CRON_SECRET`, `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`. Never expose the provider key in a public variable, a URL or the client bundle.

The workflow checks all five fixture lists for 2026/27 and fetches new finishes, changed scores or fixtures, and corrections on the first and third days after a match date. If more than 110 are pending, the job checkpoints progress. Rerun until `remaining` reaches zero. Incomplete inputs fail validation before publishing. If a run fails, check the server logs for a delayed or inconsistent report and retry after the provider updates the data. The previous complete comparison remains available.

## Rebuild from scratch (not a routine refresh)

Run from the repo root with Node 22. The first command caches the two seasons under ignored `.superpowers/pitch-api/`. It resumes from previously downloaded files, so move affected files aside before rebuilding a corrected match. Budget three requests per uncached fixture plus league lists and occasional player reports to resolve missing shot identities.

```sh
node --experimental-strip-types --env-file=.env.local scripts/seed-pitchapi.mjs
node --experimental-strip-types --env-file=.env --env-file=.env.local scripts/publish-pitchapi.mjs 2025
node --experimental-strip-types --env-file=.env --env-file=.env.local scripts/publish-pitchapi.mjs 2026
```

The latter two commands are checks only. Review the coverage, cutoff, exclusions and Yamal totals. Append `--publish` to the appropriate command only to replace that season's archive and published snapshot. Avoid running this concurrently with the workflow. Manual publishes may take five minutes to appear in the page cache.

For a new season, update the season labels, defaults, provider season names and refresh target together. Seed and validate before changing the public default; early-season groups may not yet meet the minimum playing time.
