# Release Yamalverse to Cloudflare

[Release verified Cloudflare data](../.github/workflows/auto-release.yml)
updates the existing `yamalverse-production` Worker. It does not change
DNS, routes, schedules, or billing. Use it only after the Worker serves
`https://www.yamalverse.com`. The release checks the live site before upload.
Before routing public traffic, use the [isolation check](../scripts/production-status.mjs)
instead. Run `node scripts/production-status.mjs <full-commit-sha> <public-data-digest>`
with the expected values from the build plan, not the deployed Worker.

## Set up reviewed releases

1. Protect `main` in `nothier7/yamalverse`. Confirm the [production bindings](cloudflare-production.md)
   and record the active Worker version. Keep `CRON_SECRET` and
   `SUPABASE_SERVICE_ROLE_KEY` in the Worker, outside both release environments.
2. Check the [refresh jobs](ai-insight-ops.md). Set the repository variables
   `RUN_REFRESH_JOBS_IN_ACTIONS=true` and `PUBLISH_PITCH_REVISION=true`.
   The planner needs the repository secrets `NEXT_PUBLIC_SUPABASE_URL`
   and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. In **Settings > Environments**, restrict `cloudflare-production` to
   the `main` branch, not tags. Require owner review. Set these values
   only in the environment:

   | Name | Kind | Value |
   | --- | --- | --- |
   | `CF_APPROVED_SHA` | Variable | Full 40-character SHA of the reviewed commit |
   | `CF_AUTO_PRODUCTION` | Variable | `true` |
   | `CLOUDFLARE_ACCOUNT_ID` | Variable | Production account ID |
   | `CLOUDFLARE_API_TOKEN` | Secret | Reviewed deployment credential without DNS, route, or billing permissions |

4. Set the public `NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN` as a repository
   variable for the build. Set the same value in each release environment.
   Follow [the GA4 opt-in guide](ga4.md) before adding
   `NEXT_PUBLIC_GA_MEASUREMENT_ID`. Either omit it everywhere or match the
   values. The release rejects IDs that differ from the build.
5. Leave `CF_ROUTINE_BASE` unset. Set the repository variable
   `CF_AUTO_RELEASE=true` last. Run **Release verified Cloudflare data**
   on `main`. A manual dispatch always uses `cloudflare-production` if
   the planner finds changes. Verify the commit and data before approval.

The reviewed release accepts the pinned commit and verified, append-only
match updates since that commit. For other changes, review the new commit
and update `CF_APPROVED_SHA`. Keep `main` stable during a release.
After the owner's push to protected main passes **Quality checks**, the
planner and public build can start immediately, even without a routine
base. The release job still requires the reviewed environment in that case.

## Opt in to routine releases

**Never copy the account-wide Workers Scripts Edit token into an unattended
environment.** It can modify unrelated Workers. Keep that token behind owner
review in `cloudflare-production`. If you cannot isolate a separate credential
to Yamalverse, leave routine releases off.

1. Review the deployment code, dependencies, workflows, and baseline commit.
   Set up `cloudflare-main` for the `main` branch only. Use the same variable
   names as above and a separate, independently authorized deployment secret.
   Keep a required reviewer until unattended deployment is authorized.
2. Set `CF_APPROVED_SHA` in `cloudflare-main` to the reviewed baseline.
   Set the repository variable `CF_ROUTINE_BASE` to that same full SHA
   to opt in. Remove the repository variable to stop new routine plans.
3. Push as `nothier7` to protected `main`. The `check` job in **Quality checks**
   must pass for that exact head commit. A pull request check or an older
   successful push cannot authorize a routine app release.

The [planner](../scripts/auto-release.mjs) compares the full change since
the baseline, not just the latest push. Routine changes can include:

- `.tsx` and `.css` files in `src/app/`, except `api/` and `lib/`.
- `.png`, `.webp`, `.jpg`, and `.woff2` files in `public/`.
- Markdown in `docs/`, `README.md`, and verified additions to
  `scripts/backfills/post-match.json`.

A successful **Refresh Top Right Lamine** or **Reconcile post-match reports**
run can start a data release. The planner checks the actual publication or
evidence step. AI refreshes, video-only runs, and legacy Vercel jobs do not qualify.
A routine data release also requires a successful production marker for an
ancestor of the current head. Since that marker, only documentation and
verified match evidence may differ. A data refresh cannot publish a pending
UI change without review. Route sensitive changes through `cloudflare-production`.
Review the baseline again before advancing both routine pins.

## Verify the build and release

1. Check the planner's export key and the latest successful marker,
   `yv-cf-production-v1-<sha>-<digest>-<run>-<attempt>`. The digest covers
   the full public match archive, committed evidence, and chart aggregates.
   If only documentation changed and the digest matches, the planner skips
   the build. To ship a new analytics ID, include a reviewed app change.
   The planner does not track variable changes.
2. Verify the Top Right export and published revision are both less than
   24 hours old and agree. Both jobs require the exact planned export key.
   Releases run one at a time. If the export expires before approval, cancel
   the waiting run. Run **Refresh Top Right Lamine** and verify the new plan's
   export key, `yv-pitch-v1-<refresh-run>-<attempt>`, before approval.
3. Check the build results. The build runs tests, type checks, lint, a
   dependency audit, and a production dry run without the deployment token.
   Only verified match, social, and chart PNGs enter the
   `.next/cache/public-graphics-v1` cache. The build renders misses and
   regenerates manifests. Never cache the entire `.next` directory.
4. Confirm the release uses the audited Worker artifact from this run by
   artifact ID. The workflow retains the listed OpenNext files for one day.
   It excludes `.env*` and `.dev.vars*` files. The release job rechecks
   the build ID, current `main`, and public data. It replays new bot
   evidence against ESPN and FotMob before installing dependencies.
   Only the final deployment command receives the Cloudflare token.

## Check the public site

Run `node scripts/production-health.mjs` or dispatch
[Check public Yamalverse](../.github/workflows/production-health.yml).
The monitor also runs at minutes 11 and 41 each hour. It reports failures
without deploying or rolling back any version.

The [health check](../scripts/production-health.mjs) requires Cloudflare
responses without redirects or a Vercel origin header. It checks canonicals
and indexing on `/`, `/big-games`, and `/studio`, the homepage Google
verification tag and insight, and the Studio preview. It checks that
`robots.txt` allows crawling and names the canonical sitemap.
The sitemap must contain at least 1,000 distinct on-site URLs, including
`/big-games`, with no duplicates. Submit `/sitemap.xml` to Search Console,
not the Big Games page. These checks do not confirm analytics delivery.

The scheduled CLI also checks both protocols at
`yamalverse.com/chance-creation?view=zones`. Expect a single Cloudflare
308 to the identical path and query on `https://www.yamalverse.com`.
The zone's **Yamalverse apex to HTTPS www** rule matches only
`http.host eq "yamalverse.com"`, appends `http.request.uri.path` to the
fixed HTTPS destination and preserves the query string. Both apex A
records must be proxied for this to work. A Vercel 402 means traffic
bypassed the rule. Check DNS and Universal SSL before changing anything
on www. This independent zone check does not trigger a Worker rollback.

For Web Analytics, inspect a full page load on the canonical site. Production
HTML uses [no-transform](https://developers.cloudflare.com/web-analytics/faq/)
to keep edge injection from replacing the manual site ID. Ensure HTML still
loads with and without gzip. After hydration check for a single Cloudflare
beacon with the **www** snippet ID. Check the bot-filtered report after
normal visits; a successful beacon request alone does not prove attribution.

## Recover a failed release

The [deployment script](../scripts/production-worker.mjs) requires one active
version at 100%. It checks the live site before replacing that version.
After promotion, the homepage must return the candidate build ID in
`x-yv-build` when the check sends `x-yv-check: release`.
Each health check tries immediately, then after 5, 10, 15, and 20 seconds.

If the candidate fails every attempt, the job rechecks the previous version
and confirms the candidate still owns all traffic. Only then can it restore
the previous version. It verifies the restored site and still fails the run.
If another deployment took over, inspect the active version before taking
action. A failed baseline check or an unchanged release never triggers rollback.

For an emergency stop, remove `CF_AUTO_RELEASE` and disable
`CF_AUTO_PRODUCTION` in both environments. Cancel queued and running releases.
Confirm which version is active. If you rolled back outside Actions, remove
stale `yv-cf-production-v1-` markers in **Actions > Caches** before resuming.
A canceled job can leave a new version active.
