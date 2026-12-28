# Release verified data to the production Worker

[Release verified Cloudflare data](../.github/workflows/auto-release.yml) is **off by default**.
Enabling it lets GitHub Actions promote a Worker version to 100% of the traffic
already assigned to `yamalverse-production`. It does not provision the Worker,
move a domain, change DNS, add a trigger, or enable a paid service.

## Before enabling

1. Finish [production isolation and checks](cloudflare-production.md). Confirm
   the active Worker, its bindings, the CPU limit and the rollback version.
   Qualify the exact code on protected `main` before allowing automated releases.
2. Verify [the refresh runners](ai-insight-ops.md) and a fresh public Top Right
   export. The repository variables `RUN_REFRESH_JOBS_IN_ACTIONS` and
   `PUBLISH_PITCH_REVISION` must both be `true`. The planner uses the existing
   repository secrets `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. In GitHub Settings → Environments, create
   [a protected environment](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)
   named `cloudflare-production`. Allow **only the main branch**, not tags.
   Require a reviewer for the first rollout. A required reviewer must approve
   each changed release, including scheduled ones.
4. Set these **environment-only** values. Never put them in repository or
   organization defaults. Do not use a staging token or put Worker runtime
   secrets in this environment.

   | Kind | Name | Value |
   | --- | --- | --- |
   | Variable | `CF_APPROVED_SHA` | Full 40-character SHA of the qualified main commit |
   | Variable | `CF_AUTO_PRODUCTION` | `true` |
   | Variable | `CLOUDFLARE_ACCOUNT_ID` | Production account ID |
   | Variable | `NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN` | Public production site ID for manual snippet mode |
   | Secret | `CLOUDFLARE_API_TOKEN` | Dedicated Workers Scripts edit token scoped to that account, without DNS, routes or billing permissions |

5. Set the repository variable `CF_AUTO_RELEASE=true` last. In Actions, run
   **Release verified Cloudflare data** on `main` and verify the resulting
   version, archive and charts. A manual run does not bypass any checks.
   Staging is independent. Turn off `CF_AUTO_REBUILD` and `CF_AUTO_STAGE` when
   their separate rehearsals are no longer needed.

## What happens on each refresh

- A successful Top Right publication or post-match reconciliation on main
  starts a [workflow_run](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#workflow_run)
  check. The planner checks the actual job and step for that attempt. A
  video-only run, legacy Vercel job or AI refresh cannot authorize a release.
- The planner reads the latest public chart export and checks its digest and
  expiration against the published revision. It also verifies the complete
  public archive and the committed evidence. A matching latest production
  marker (commit plus data digest) skips installation, build and approval.
  Only public chart data and successful digest markers enter the cache.
- The protected job accepts the approved commit or a linear sequence of
  reconciliation commits by the configured Actions bot. Each may only append
  appearances to the regular file `scripts/backfills/post-match.json`. It
  checks both Git identities, changed paths, and verification timestamps.
  Because Git identities alone do not prove provenance, the runner also
  reproduces every addition since approval from ESPN and FotMob **before**
  installing packages. Provider downtime or disagreement stops the release;
  no new provider credential or GitHub permission is required. An edited
  historical entry, merge, code or configuration change requires new
  qualification and a new `CF_APPROVED_SHA`.
- The job runs tests, type checking, lint and a clean build using the planned
  chart export. Only the final command receives Cloudflare credentials. It
  audits a dry run, rechecks the current data and main, verifies the uploaded
  version and confirms activation. Replays of an already active version skip
  the upload even if GitHub evicts the cache. Releases are serialized.

## Confirm the isolated release

Keep the approved branch head fixed until the job has finished. Outside CI,
sign in to Wrangler for the deployment account and run:

```sh
node scripts/production-status.mjs <full-commit-sha> <public-data-digest>
```

Replace both placeholders. Use the workflow's commit and the 64-character
digest from its successful `yv-cf-production-v1-<sha>-<digest>-…` cache key
or the independently verified build plan. Do not derive the expected
values from the deployed Worker's annotation. A failed job can leave a
new version active before the cache marker is saved.

This read-only check requires one active version at 100%, the expected
release annotation, approved bindings and CPU limit, private endpoints,
no schedules or custom domains, redacted 1% invocation logs and no traces.
It checks the active version again at the end. When the API omits routes,
check **Domains & Routes** in the dashboard separately. Once a domain is
attached, this *isolation* check should fail; use public host checks instead.

## Recovery

If data changes during a run, wait for the next verified refresh or dispatch
again. If the export is missing, expired or inconsistent, run **Refresh Top
Right Lamine** first. Correct disputed evidence at the source.

For an emergency stop, remove `CF_AUTO_RELEASE` and `CF_AUTO_PRODUCTION`,
cancel pending and running releases, and check the active version in Cloudflare.
If needed restore the previous verified version. Before re-enabling, resolve
the cause and delete stale `yv-cf-production-v1-` markers in Actions → Caches
after any out-of-band rollback. Never assume a canceled upload left traffic
unchanged.
