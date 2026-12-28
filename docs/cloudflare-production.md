# Check the production Worker before routing traffic

Keep Vercel serving both hostnames. Use [wrangler.production.jsonc](../wrangler.production.jsonc)
only for the isolated `yamalverse-production` Worker. The production handler
does **not** require the staging password.

## Check the configuration locally

From the repository root, run:

```sh
node --test scripts/production-worker.test.mjs
```

For the production artifact only, supply the public site identifier from
**Web Analytics → www.yamalverse.com → JS Snippet** in the build environment
as `NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN`. Never put it in shared dotenv files:
staging rejects analytics-enabled builds. Use manual snippet mode only.
Run `npm run cf:build`, then `npm run cf:production:check`. The latter checks
the current public archive and chart marker, dry-runs this exact config,
and scans the resulting bundle and assets. It does not upload anything.

The tests check the local files without uploading code or contacting Cloudflare.
They reject public routes, extra bindings, scheduled triggers, and changes to
the production entry point. They also compare the asset rules against the local
preview. Keep [Worker-first routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/)
for `/_yv-pages/*` so requests for internal snapshots reach the app first.

## Verify isolation before adding secrets

1. Confirm the Cloudflare account and the exact Worker name. If an existing
   Worker has unexpected bindings, routes, domains, or triggers, stop.
2. Use the reviewed OpenNext build and audit the production bundle and assets.
   Pass the parsed config and repository filenames to `verifyProductionConfig`
   before invoking Wrangler. Use an explicit `--config wrangler.production.jsonc`
   with no overrides. Disable dotenv loading and exclude local credentials
   from the Wrangler process.
3. After provisioning, open **Settings** > **Domains & Routes** for
   `yamalverse-production`. Verify that [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)
   and [version URLs](https://developers.cloudflare.com/workers/versions-and-deployments/version-urls/)
   are off. Check for other preview or deployment URLs, custom domains,
   routes, and triggers. If you cannot confirm isolation, stop.
4. Keep `YV_ENVIRONMENT=production` as the only plain variable. Add
   `CRON_SECRET` and `SUPABASE_SERVICE_ROLE_KEY` only as production runtime
   secrets. Never copy them into the build, CI logs, or staging.
   Check binding names without printing values.
5. Verify the [CPU limit](https://developers.cloudflare.com/workers/platform/limits/)
   of 2,000 ms per request. This limit does not cap monthly spend.
   Confirm that [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)
   samples 1% of requests and redacts query strings. Keep tracing off.
   Use the staging rehearsal for complete CPU samples.

Leave DNS, public routes, and schedules unchanged. Follow the
[production handoff](cloudflare.md#production-handoff) for the separate traffic switch.
