# Cloudflare rehearsal

The normal Node/Vercel build remains supported. There are no configured production
routes, DNS changes, paid bindings, Cloudflare schedules or automatic deployments.
Do not move traffic based on a successful local build alone.

## Build and test locally

Use Node 22.19+ on the 22.x line, the lockfile and the two **public** Supabase
values `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Public reads
are required for prerendering. Start from a clean checkout when possible. Do not
give this job production service credentials, Stripe keys or provider keys.

1. `npm ci`, then `npm run cf:build`. Allow several minutes for a cold image cache.
2. `npm run cf:check` runs Wrangler in dry-run mode only, then checks the emitted
   Worker and assets for known private files and credentials. Never publish the
   entire project, standalone directory, build directories or dry-run directory.
3. Run `npm run cf:preview`, then `npm run cf:smoke` in a second terminal.
   Preview binds to 127.0.0.1:8787. Leave local Wrangler `.dev.vars*` files absent
   for the test. The smoke test expects Studio and authenticated jobs to be disabled.
   It compares the default and live versions of match 158 in every language and
   four reports, checks non-HTML navigation and rejects direct cache access.
4. `npm run build` restores the regular Next build. Do not run the two builds
   concurrently: both use `.next`. If switching targets, always rebuild.

Use the wrapper, not the raw adapter CLI. OpenNext's default env module includes
local development and test files. The wrapper replaces it with a public allowlist
and removes only byte-identical generated dotenv copies from the two intermediates.
Private settings remain runtime bindings. Avoid sharing raw build logs or caches.

## Cache behavior

- Vercel production and Cloudflare builds create localized match preview PNGs
  from a single public archive query. Restore `.next/cache/match-cards` between
  builds to avoid repeat renders. Only a matching data fingerprint can select a
  static preview. Revisions and new games fall back to the live route. Bump the
  revision in `matchPreview.ts` on template, crest, or translation changes.
- Canonical chart URLs include a report fingerprint. Only exact URLs get long
  cache headers. Public legacy URLs lead to the current version. Bump the
  revision in `chartCache.ts` after visual-only changes.
- The Worker maps the most requested default charts to built assets, including
  five languages and both shapes. A changed report, filter or new match still
  works through OpenNext. Studio designs are private and never prebuilt.
- The same build snapshot seeds five localized Next routes per match. On Vercel,
  they use 300-second ISR with on-demand generation for new IDs. Failed database
  reads throw during regeneration so that a good document isn't replaced with
  an error page. The raw build input stays in `.next/cache`, outside static assets.
- On Workers, `scripts/prepare-pages.mjs` packages those documents and an explicit
  list of default reports as gzip. Its inputs are checked against the public
  archive before and after rendering. Only the public document is packaged;
  each page keeps its own canonical URL, social image and hydration payload.
  `/_yv-pages/*` must remain Worker-first so these internal assets are not indexed.
- Before serving `X-YV-Page: prebuilt`, a revision check compares the public row
  (one match across all locales) or the complete ordered public archive (all
  match-based reports) with the build. The digest, not the underlying data,
  is cached for five minutes per location. The two reports with only checked-in
  inputs need no database read. Monitor Supabase egress: a cold aggregate check
  reads the archive even when only one report is requested.
- A changed or unverifiable revision, a new game, or a missing asset falls back
  to Next. The next build restores the fast path for changed documents. A new
  match changes all archive-based reports, but not earlier match details.
  Do not rely on a Worker-only cache flush to generate new build artifacts.
- Only explicitly listed public documents are reusable across requests. No
  cookies, authorization, query strings, RSC, API, error or Set-Cookie responses
  enter the shared HTML cache. Publishing an insight
  clears local homepage entries. [Cache API eviction is local to a data centre](https://developers.cloudflare.com/workers/runtime-apis/cache/);
  other locations can still take up to five minutes. No persistent ISR store is provisioned.

## Before any cutover

- Keep production on Vercel until a non-production rehearsal measures cold and
  warm CPU, startup time, memory, request volumes, and the cost of dynamic
  Studio and chart renders. Local process CPU is not Workers billing data. Check
  [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
  and [static assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).
  A large CPU overrun on a single uncached request is a blocker regardless of traffic.
- On Workers the wrapper supplies the public Supabase settings and hosting flag.
  Only production should set `YV_ENVIRONMENT=production`. Set `CRON_SECRET`
  and `SUPABASE_SERVICE_ROLE_KEY` as runtime secrets for the corresponding APIs.
  Keep billing disabled until the separate Studio release checks are complete.
  Never use live credentials during preview.
- To replace Vercel Analytics/Speed Insights, set the optional public build
  token `NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN` for manual Cloudflare Web Analytics.
  Do not also turn on automatic injection. First-party engagement stays separate.
- Follow [the runner cutover checklist](ai-insight-ops.md#switch-both-scheduled-jobs-to-github-actions-runners)
  on the live Vercel version first. Confirm the workflows are enabled, check the
  Supabase project, validate an authorized preflight and check the resulting data.
  Do not activate duplicate schedulers. Recheck the canonical hostname, sitemaps,
  metadata, redirects, auth callbacks, webhook delivery and image parity before moving DNS.
- Keep the old deployment and DNS values for rollback. GitHub-hosted refresh jobs
  can stay enabled on either platform with the new cache endpoint installed.
