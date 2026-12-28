# Cloudflare rehearsal

The normal Node/Vercel build remains supported. There are no configured production
routes, DNS changes, paid bindings or Cloudflare schedules. Automatic deployment
is opt-in and limited to the locked staging Worker described in Phases 7–10.
Do not move traffic based on a successful local build alone.

## Build and test locally

Use Node 22.19+ on the 22.x line, the lockfile and the two **public** Supabase
values `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Public reads
are required for prerendering. The public-only CI build also restores a fresh
[Top Right chart export](top-right-lamine.md#cloudflare-chart-inputs) from the
trusted runner. For local builds the wrapper exports the same file from the
published objects using existing local Supabase server settings in a separate
process. Keep the service key out of the build environment in CI. Do not
give this job production service credentials, Stripe keys or provider keys.

1. `npm ci`, then `npm run cf:build`. Allow several minutes for a cold image cache.
2. `npm run cf:check` runs Wrangler in dry-run mode only, then checks the emitted
   Worker and assets for known private files and credentials. Never publish the
   entire project, standalone directory, build directories or dry-run directory.
3. Run `npm run cf:preview`, then `npm run cf:smoke` in a second terminal.
   Preview binds to 127.0.0.1:8787. Leave local Wrangler `.dev.vars*` files absent
   for the test. The smoke test expects Studio billing, packs and authenticated jobs to be disabled.
   It compares the default and live versions of match 158 in every language and
   four reports, verifies all five homepages, chart redirects and preview bytes,
   compares match navigation with Next's original payload and rejects direct cache access.
4. `npm run build` restores the regular Next build. Do not run the two builds
   concurrently: both use `.next`. If switching targets, always rebuild.

Use the wrapper, not the raw adapter CLI. OpenNext's default env module includes
local development and test files. The wrapper replaces it with a public allowlist
and removes only byte-identical generated dotenv copies from the two intermediates.
Private settings remain runtime bindings. Avoid sharing raw build logs or caches.

## Phase 4: isolated staging

Start with `npm run cf:build` as above, without the optional Web Analytics token.
Use the wrapper commands below, not a raw deploy from the production config.

1. `npm run cf:stage:check` dry-runs the separate staging entry point and audits
   the Worker and assets. Both runners below repeat this before starting.
2. `npm run cf:stage:local` runs the gated Worker at 127.0.0.1:8788 and compares
   it to the public Vercel site. Leave the port free. This tests functionality,
   not relative hosting speed.
3. For a live run, use `npx wrangler login` and `npx wrangler whoami`. Wait
   for the terminal to confirm login; a browser prompt alone is not sufficient.
   A callback blocked on localhost can use `npx wrangler login --device` instead.
   The runner expects a single account in the active Wrangler OAuth profile. Confirm
   the intended account has a workers.dev subdomain and that
   `yamalverse-staging` is unused or belongs to this rehearsal. Stop if the
   account or ownership is unclear. No custom domain or plan upgrade is needed.
4. `npm run cf:stage:deploy` publishes **only the staging Worker**, then tests
   the exact workers.dev URL returned by Wrangler, checked against the signed-in
   account's subdomain. No URL or key is required.
   The runner verifies the current public archive against the reconciled match
   evidence and the build before upload. For a fresh build and staging rehearsal
   in one command, run `npm run cf:stage:refresh` instead.
   It leaves a locked Worker in place. A fresh run replaces its access digest;
   the random key lives in the runner and expires after 30 minutes at most.
5. To compare regional execution, run `npm run cf:stage:europe` and then
   `npm run cf:stage:deploy` **sequentially**. These replace the same staging
   Worker. The first requests a Frankfurt placement hint and requires remote
   placement headers on every probe. The second restores default placement.
   This is an execution-location test, not a visitor test from Europe.
6. For a real cache expiry sample, append `-- --expiry` to **each** manual
   deployment command. The runner leaves staging idle for 305 seconds after
   the last response. It then repeats the homepage, England browser link,
   crawler link and England PNG twice each. The first home must revalidate and
   the second must report a cache hit. Both batches must match the invocation
   logs. CI and local tests never add this wait.

Static files also require access. Only a disallow-all robots.txt is public.
Authenticated checks allow GET/HEAD only, exclude API and private paths, remove
credentials and cookies, and force noindex and no-store. Do not attach production
secrets, traffic routes, schedules, analytics or billing to this Worker.

After gate checks, the first two document requests are the homepage. This
measures the cost of verifying the archive before other reports can warm it.
The report compares six canonical pages (one initial request and five more per
host; 72 GETs in alternating pairs). It checks the main text, title, canonical,
social image links and prebuilt selection. The 54 **staging-only** probes include
the home pair, Top Right and both Studio chart types, filtered Big Games,
a chart redirect, a live match image,
the two versioned social images and a match navigation request for React Server
Components (RSC). They require both Teammates views, the England, Madrid and Pedri graphics,
the 2024/25 La Liga split for Pedri and its PNG, a tracked straight-red
foul map and the exact downloadable PNG advertised by both social cards,
separate browser and crawler checks for England, Real Madrid and a Ronaldo project, and two
empty 404s from the staging gate for the workspace endpoint. No member
credentials are sent. A mismatch or failed probe exits nonzero. If the archive
changed after build, refresh the build before interpreting a fast-path failure.

Client times are milliseconds; the first request is not necessarily cold and
p95 is only the slowest of five repeats. Manual deployments first use a
version-matched live tail (Phase 20). For a missing or partial stream they query the
[Workers Observability API](https://developers.cloudflare.com/workers/observability/query-builder/)
using the same Wrangler login or the optional local read-only credential, allowing up to 65 seconds for ingestion.
Only the staging script and test window are queried. Raw headers, bodies and
credentials stay out of the report. The 36 staging page requests and 54 probes
must each have one matching invocation; missing data, failed responses or CPU
overruns set a nonzero exit status. To review results or missing permissions, open
[Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/)
for `yamalverse-staging` and match invocation times and CF-Ray IDs to the report.
Compare `$workers.cpuTimeMs`, `$workers.wallTimeMs` and `$workers.outcome`
for initial and repeated requests. Check for `exceededCpu` and compare each
route with the [Free CPU limit](https://developers.cloudflare.com/workers/platform/limits/)
(currently 10 ms per request). Timings round down: treat a displayed 10 as
at budget, not a verified pass. Missing CPU data is not a pass. Rerun after
cache expiry before deciding whether any traffic can move.

### Live rehearsal — 27 December 2026, Workers Free

First run: `105b4f83-e465-4e27-9414-6aadb79c87e1`, version
`7fa1d914-5dc0-4110-b95e-b0b1812e4f9f`, 21:34:05–21:34:18 UTC.
All six documents matched production. Each row is one initial observation
followed by five serial repeats per host. Timings are milliseconds, one client,
Cloudflare EWR only. The first observation is not a guaranteed cold start.

| Page | First byte Vercel / CF (initial) | First byte Vercel / CF (repeat median) | CF CPU (all 6) |
| --- | ---: | ---: | --- |
| /matches/158 | 213.5 / 567.4 | 56.5 / 68.7 | 8, 1, 1, 1, 1, 1 |
| /big-games | 361.5 / 468.1 | 300.8 / 76.1 | 3, 1, 1, 0, 0, 0 |
| /matches | 194.6 / 163.4 | 103.0 / 56.6 | 0, 0, 1, 0, 0, 0 |
| /movement | 142.2 / 201.3 | 72.2 / 50.9 | 0, 0, 0, 0, 0, 0 |
| /passing | 436.6 / 294.4 | 281.6 / 49.7 | 0, 0, 1, 1, 0, 0 |
| /es/partidos/158 | 46.6 / 188.4 | 51.4 / 50.5 | 0, 0, 0, 0, 0, 0 |

The first run included ten staging-only probes. CPU (first / repeat):
homepage 408 / 0, Studio 88 / 41, filtered Big Games 121 / 65,
legacy chart redirect 41 / 143, and unversioned match PNG 967 / 786.
All returned expected HTTP results, but 9/10 exceeded the Free CPU budget.
The Wrangler session received HTTP 403 on telemetry. These are dashboard
invocation readings matched by route, timestamps and exact serial order
(53 events less four gate checks and three anonymous verification requests),
not automated Ray-ID joins. Zero means less than 1 ms.

Two intervening runs stopped on HTTP 401 following key rotation. The dashboard
showed requests still reaching the preceding script version 7.5 and 31.6 s
after deployment. These runs are excluded, not averaged into the timings. The
runner now allows 45 s for propagation and requires three authorized HEADs on
separate connections before timing pages. That is a precaution, not a
consistency guarantee. A failed response invalidates that route's timing
summary. Check the script version per request if any denial recurs.

Final run: `ef76edf4-3c3e-412a-8014-a8f44441be70`, version
`ae441910-866e-43b2-bc4d-e2ffd6f1960e`, 21:42:48–21:43:03 UTC.
Worker startup was 713 ms. All 52 timed requests in the dashboard matched
this version, order, time window, paths and expected statuses (59 events
less seven access checks). The CLI still lacked permission to query telemetry.
The first run's five-minute window had elapsed, but the interrupted tests may
have warmed caches, so do not treat this as an independent cold-start sample.

| Page | First byte Vercel / CF (initial) | First byte Vercel / CF (repeat median) | CF CPU (all 6) |
| --- | ---: | ---: | --- |
| /matches/158 | 172.3 / 153.8 | 58.1 / 63.2 | 1, 1, 1, 1, 1, 0 |
| /big-games | 466.4 / 54.3 | 456.2 / 59.3 | 1, 0, 0, 0, 0, 0 |
| /matches | 138.8 / 52.8 | 113.9 / 53.6 | 0, 0, 0, 0, 0, 0 |
| /movement | 97.8 / 54.6 | 75.8 / 57.5 | 0, 0, 0, 0, 0, 0 |
| /passing | 365.3 / 58.6 | 225.8 / 46.1 | 0, 0, 0, 0, 0, 0 |
| /es/partidos/158 | 83.5 / 51.0 | 61.9 / 47.1 | 0, 0, 0, 0, 0, 0 |

| Staging probe | CF CPU first / repeat (ms) |
| --- | ---: |
| Home | 354 / 1 |
| Studio | 64 / 31 |
| Filtered Big Games | 96 / 44 |
| Legacy chart redirect | 22 / 133 |
| Unversioned match PNG | 819 / 673 |
| Versioned chart from social metadata | 1 / 1 |
| Archived match PNG from social metadata | 0 / 0 |
| Match RSC navigation | 68 / 46 |

**Do not cut over.** Both runs matched production on public documents,
but the final run exceeded 10 ms on 11/16 additional probes. The successful
HTTP statuses do not establish sustained capacity. Prioritize serving the
versioned assets directly, then remove request-time rendering from the home
and common navigation paths. Keep dynamic fallbacks on the existing host
until tested under repeat traffic. No production routing, billing, or
authenticated Studio flows were changed or tested in this rehearsal.

## Phase 5: public fast paths

27 December 2026, 22:03:18–22:03:35 UTC. Run
`a212b6a2-ecd4-4bb4-86f4-7104ee704aea`, staging version
`e9cd4e79-680b-4573-a64b-d002eefb12be` against Vercel production
`bddeb08ea1e2c7533ca0356cf0eb266850c23161`. Worker startup: 324 ms.
All 36 document pairs matched on visible main text, title, canonical and
social images. All 16 staging probes returned the expected status and content.

| Page | First byte Vercel / CF (initial ms) | First byte Vercel / CF (repeat median ms) | CF CPU (all 6, ms) |
| --- | ---: | ---: | --- |
| /matches/158 | 301.1 / 455.9 | 49.7 / 61.6 | 4, 1, 1, 0, 1, 1 |
| /big-games | 332.6 / 394.8 | 434.4 / 46.5 | 2, 0, 0, 0, 0, 0 |
| /matches | 321.5 / 175.1 | 119.6 / 47.4 | 3, 0, 0, 0, 0, 0 |
| /movement | 102.8 / 185.2 | 99.8 / 49.6 | 1, 0, 0, 0, 0, 0 |
| /passing | 277.1 / 165.6 | 217.7 / 47.7 | 0, 0, 0, 0, 0, 0 |
| /es/partidos/158 | 138.1 / 186.4 | 52.8 / 50.8 | 0, 0, 0, 0, 0, 0 |

| Staging probe | CF CPU first / repeat (ms) |
| --- | ---: |
| Home | 7 / 1 |
| Studio (signed out) | 290 / 49 |
| Ranked Big Games, top 15 | 1 / 1 |
| Legacy chart redirect | 1 / 1 |
| Unversioned match PNG | 0 / 1 |
| Versioned chart | 0 / 0 |
| Archived match PNG | 0 / 0 |
| Match RSC navigation | 0 / 0 |

The API returned 403 so the automated command exited nonzero. The dashboard
showed 59 invocations for this version, seven gate checks and 52 timed requests,
all with outcome `ok`. Matched manually by timestamp, path, order and status,
not by Ray ID. Zero denotes less than 1 ms. One client and location (EWR),
not a load test. Home ran after other pages had warmed the archive check.
Cloudflare was slower on four of six initial document requests.

**No cutover:** all 50 non-Studio samples were under 10 ms, but both Studio
samples exceeded it. Rehearse a completely cold homepage, archive changes,
uncommon filter combinations, signed-in flows and multiple locations before
moving traffic. Keep private rendering off the public fast path.

## Phase 6: Studio and post-match rebuilds

Phase 6 packaged only the anonymous default `/studio` document, using public match
data and the editor's explicit public marker. Its build runs without Stripe or
service credentials. Changes to the archive, any query, cookies, authentication
and enabling either Studio billing or automatic downloads bypass this document.
Workspace, branding, memberships, private packs and payments remain separate.

After merging, set the GitHub Actions repository variable `CF_AUTO_REBUILD=true`
to enable the read-only rebuild job in the existing post-match workflow.
It uses the existing `NEXT_PUBLIC_SUPABASE_URL` and
`NEXT_PUBLIC_SUPABASE_ANON_KEY` secrets, not the service role or a deploy key.
The reconciliation job calls the reusable workflow directly on main, including
when there are no new matches (to pick up corrections). Video-only runs skip it.

The job compares the full public archive and committed post-match evidence with
the latest successful audit marker. The digest also covers both seasons and
league scopes of the public Top Right projection. First seed that handoff
with a successful Top Right refresh in runner mode on main. Missing or expired
exports stop the job before installation. A change or missing marker rebuilds the
candidate and runs the staging dry run. Incomplete or conflicting data, a new
main revision or a changed archive during generation prevent a successful mark.
For template, schedule or news changes use **Rebuild Cloudflare staging candidate**
on main with **force**. Only the digest marker persists; this audit workflow
alone does not publish the Worker. Use `npm run cf:stage:refresh` from a current checkout to publish and
measure a fresh gated build. Disabling the variable stops automated rebuilds.

### Live rehearsal — 27 December 2026, 22:19:19–22:19:37 UTC

Run `8019f6e6-33c9-470d-bb99-9f2ac3b4b774`, staging version
`61330905-d4f0-48b1-bffb-d7b6029a70ac`, production
`fb367719037bc521c134a851c42b0fa7958d5b5a`. Worker startup was 884 ms
against the [one-second startup limit](https://developers.cloudflare.com/workers/platform/limits/).
All 36 document pairs and 22 staging probes passed their HTTP assertions.
All measured requests went through EWR. The API returned 403 and the CLI
exited nonzero. The dashboard showed 65 invocations for this version:
seven gate checks and 58 timed requests, matched by time, path, status and
serial order, not by Ray ID. All outcomes were `ok`, but five CPU readings
exceeded the 10 ms Free limit. Zero indicates less than 1 ms.

| Page | First byte Vercel / CF (initial ms) | First byte Vercel / CF (repeat median ms) | CF CPU (all 6, ms) |
| --- | ---: | ---: | --- |
| /matches/158 | 227.9 / 167.5 | 61.1 / 45.9 | 0, 0, 0, 0, 0, 0 |
| /big-games | 426.5 / 198.1 | 247.9 / 62.6 | 0, 0, 0, 0, 0, 0 |
| /matches | 104.3 / 187.2 | 93.0 / 47.6 | 0, 0, 0, 0, 2, 0 |
| /movement | 74.4 / 179.1 | 79.4 / 51.1 | 0, 0, 0, 0, 0, 0 |
| /passing | 222.0 / 225.4 | 228.0 / 44.2 | 0, 0, 0, 0, 0, 0 |
| /es/partidos/158 | 54.3 / 156.5 | 53.8 / 53.1 | 0, 0, 0, 0, 0, 1 |

| Staging probe | CF CPU first / repeat (ms) |
| --- | ---: |
| Homepage before all other documents | 18 / 2 |
| Default Studio | 0 / 0 |
| Ranked Big Games, top 15 | 0 / 0 |
| Legacy chart redirect | 0 / 1 |
| Unversioned match PNG | 0 / 2 |
| Top 20 England search | 402 / 67 |
| Ronaldo project, goals at 100 games | 76 / 65 |
| Protected workspace (expected 404) | 0 / 0 |
| Versioned chart, archived PNG, match RSC (each) | 0 / 0 |

**No cutover.** The default editor now fits, but cold homepage verification
and both dynamic deep links exceeded budget. The homepage ran before archive
warmup, not before Worker startup or gate requests. These checks cover neither
live signed-in accounts nor another region. Test those separately before
moving traffic. Do not send the rehearsal key to third-party probes.

## Phase 7: deep links, schedules and optional staging releases

- The build verifies both ESPN schedules and saves only their digests, one
  parsed fixture and its check time. The Worker still checks the live bytes
  when the five-minute verdict expires. Outside the four-hour lineup window,
  byte-identical responses skip parsing. Any change, missing digest, clock
  reversal or approaching kickoff uses the original fixture/lineup parser.
  The archive and English news checks remain independent.
- An anonymous browser document request with a supported Big Games filter or
  Studio project can use a prebuilt shell (`X-YV-Shell`, private, no-store).
  The client applies the actual URL before showing results. The six shells
  contain only the public data needed for those controls. Unsupported or
  duplicate keys, credentials, Flight and automated previews use Next. Billing
  or pack downloads disable the public Studio fast path entirely. Default
  documents and the eight popular filter combinations still ship full HTML.
  With scripting disabled the shell offers a link to the unfiltered page.
- Smoke-test browser hydration separately: open
  `/big-games?q=England&view=ranked&top=20`, reset and go Back, then check
  `/studio?at=100&mode=games&stat=goals&rival=ronaldo`. Confirm the slider
  says 100 and the preview contains Ronaldo. On `/teammates`, select Spain
  and Pedri, reload, and check the same teammate remains selected.

### Enable only after the release reaches main

1. Keep `CF_AUTO_REBUILD=true` for audit-only behavior. To publish as well,
   protect main and restrict a GitHub environment named `cloudflare-staging`
   to main. Allow the post-match reconciliation job to commit its evidence;
   verify that job still succeeds before setting the staging flag. At the
   Phase 7 rehearsal main was unprotected; no staging automation was enabled.
   Verify the existing staging Worker is isolated and has no routes.
   The job checks the account, workers.dev hostname and custom domains; it
   does not have zone-wide permissions to inspect every route.
2. In that environment set variable `CLOUDFLARE_ACCOUNT_ID` and secret
   `CLOUDFLARE_API_TOKEN` (Workers Scripts write for the staging account, not a
   global key or local OAuth token). This permission can affect other Workers
   on the same account. Do not use it if that scope is inappropriate. No DNS,
   billing or telemetry credentials are needed for the HTTP-only CI gate.
3. Set repository variable `CF_AUTO_STAGE=true`. Manually run **Reconcile
   post-match reports** on main with **force** enabled and **video_match**
   empty to exercise the initial build. This runs the normal reconciliation
   too. Subsequent successful reconciliations skip unchanged verified data.
   Only a successful deployment and comparison can advance the staging
   marker. A manual **Rebuild Cloudflare staging candidate** remains audit-only.
4. Disable `CF_AUTO_STAGE` to return to audit-only mode; disable
   `CF_AUTO_REBUILD` to stop both. No schedule is added. CI verifies HTTP
   behavior, not CPU headroom. Use the manual rehearsal and read the
   dashboard before any production decision.

### Live rehearsal — 27 December 2026, 22:35:24–22:35:39 UTC

Run `b0e21645-80c1-4bcd-8955-96160e8a925a`, isolated staging version
`46715c64-f8ba-4943-acb0-a9f034c5e865` vs production
`4f55affe225623a59d22e04ead5adc732951d909`. Startup: 395 ms. All 36
pairs and 28 extra probes passed HTTP checks at EWR. The manual CLI exited
nonzero because Workers Logs returned 403. The dashboard showed all 71
invocations for this version (7 gate, 64 timed) with outcome `ok`. Matched
by version, timestamp, ordered request path and status, not by Ray ID.
Zero means under 1 ms; these are CPU readings, not download times.

| Page | First byte Vercel / CF (initial ms) | First byte Vercel / CF (repeat median ms) | CF CPU (all 6, ms) |
| --- | ---: | ---: | --- |
| /matches/158 | 206.2 / 175.4 | 61.4 / 61.1 | 0, 0, 0, 0, 0, 0 |
| /big-games | 341.6 / 163.7 | 452.5 / 63.3 | 0, 0, 0, 0, 0, 0 |
| /matches | 114.6 / 153.1 | 101.6 / 46.6 | 0, 0, 0, 0, 0, 0 |
| /movement | 271.6 / 177.6 | 130.8 / 45.7 | 0, 0, 0, 0, 0, 0 |
| /passing | 263.4 / 176.1 | 263.7 / 44.9 | 0, 0, 0, 0, 0, 0 |
| /es/partidos/158 | 79.9 / 148.9 | 54.6 / 41.6 | 0, 0, 0, 1, 0, 0 |

| Staging probe | CF CPU first / repeat (ms) |
| --- | ---: |
| Home before other documents | 10 / 2 |
| Browser: Top 20 England | 1 / 0 |
| Browser: Ronaldo at 100 games | 1 / 1 |
| Teammates, default Studio, ranked Top 15 (each) | 0 / 0 |
| Full HTML: Top 20 England | 255 / 64 |
| Full HTML: Ronaldo at 100 games | 61 / 51 |
| Legacy chart redirect | 1 / 2 |
| Unversioned match PNG | 0 / 4 |
| Versioned chart | 0 / 1 |
| Archived PNG, match RSC, workspace 404 (each) | 0 / 0 |

**No cutover.** Four full-HTML requests exceeded 10 ms and the first home
request was at the limit. Keep testing previews and non-browser requests
separately from browser shells. Check other regions, expired revisions, new
fixtures and signed-in flows before considering a move.

## Phase 8: selection-aware previews and shared minutes

- Anonymous Big Games and Studio links now serve the same document to
  browsers and crawlers. Each includes a filter-specific description, Open
  Graph image URL and non-script result. Big Games includes up to 20 localized
  match links. Studio uses cumulative public career totals and the generic
  site image; the interactive editor still renders the project in the browser.
  Credentialed requests, unknown keys, duplicate filters and Flight bypass
  this path. Never inject query text into script or hydration data.
- `X-YV-Result: prepared` selects one of 595 opponent reports from the
  208-match build. `indexed` means the Worker prepared the selection using
  the public index and a localized shell. Only the build's 645 registered
  Big Games poster links use pre-rendered 1200 × 630 PNGs. A working page
  does not imply a fast PNG for every combination of filters. For instance,
  the season-filtered Madrid URL tests the indexed document, not its image.
  Restore `.next/cache/ranking-cards` between builds and bump the seed in
  `prepare-social.mts` when changing the renderer.
- Home can use the time **remaining** from the build's five-minute schedule
  check, never beyond lineup time. A hit cannot restart the clock. A fresh
  archive verdict and a separate English insight check are still required.
- After expiry fetch both schedules. Unlike Phase 7, skip only ESPN's exact
  leading UTC envelope timestamp in the digest. The observed payloads were
  220,565 and 15,890 bytes. Across rotations the first timestamps changed
  while the rest of each response matched. An unfamiliar prefix hashes the
  entire feed in a different namespace. Fixture changes, nested timestamps,
  availability and lineup windows still trigger normal checks.
- Keep the exact `utm_source=statcard&utm_medium=share` pair in the address
  bar, but remove it when looking up the selection. The tagged response is
  private. Additional unsupported keys and duplicate tags bypass this path.
  The smoke check verifies the metadata of every prepared search against the
  ordinary explorer without its Worker index.
- For Teammates, test `/teammates?view=pitch&partner=250465` after hydration.
  The shared document is the public explorer, not a per-partner social card.
  In the 208-match build Pedri has 9,922 shared minutes. Check both modes,
  locale changes, and Share graphic → Save PNG. See [the evidence and minute
  convention](production-readiness.md#teammates-and-on-pitch-partnerships--phase-8).

### Live rehearsal — 27 December 2026, Workers Free

Run `f0801503-a7f2-42fb-bbf0-1fa789e94c6e`, version
`afcf942e-eb3f-4677-9ec9-32b606b485c1` against Vercel `89cbac2`,
23:23:01–23:23:14 UTC at EWR. Startup 318 ms. All 36 paired checks and 36
extra probes passed. The log query returned HTTP 403, so the command exited
nonzero. Dashboard: 79 invocations for that version, seven access checks and
72 timed requests, all outcomes `ok`. Matched by version, path, status and
serial order, **not** by Ray ID. A displayed zero means below 1 ms.

| Page | First byte Vercel / CF (initial ms) | First byte Vercel / CF (repeat median ms) | CF CPU (all 6, ms) |
| --- | ---: | ---: | --- |
| /matches/158 | 217 / 145.7 | 45.4 / 56.6 | 1, 0, 0, 0, 0, 1 |
| /big-games | 427.9 / 126.5 | 418.9 / 57.5 | 1, 1, 0, 1, 0, 0 |
| /matches | 127.6 / 171.1 | 94.8 / 47.7 | 0, 0, 0, 0, 0, 0 |
| /movement | 91.6 / 190.7 | 77.3 / 45.4 | 0, 0, 0, 1, 0, 0 |
| /passing | 211.2 / 156.9 | 395.7 / 45.2 | 0, 0, 0, 0, 0, 0 |
| /es/partidos/158 | 77.3 / 191 | 56.7 / 48.7 | 0, 0, 1, 0, 0, 0 |

| Staging probe | CF CPU first / repeat (ms) |
| --- | ---: |
| Home before other documents | 5 / 2 |
| Default Studio, ranked Top 15, browser England, versioned chart, match RSC (each) | 1 / 0 |
| Browser: Ronaldo at 100 games | 2 / 2 |
| Browser: Real Madrid, 2024/25 | 5 / 2 |
| Crawler: Top 20 England | 0 / 0 |
| Crawler: Ronaldo at 100 games | 4 / 2 |
| Crawler: Real Madrid, 2024/25 | 3 / 1 |
| England social PNG | 0 / 1 |
| Both Teammates views, archived match PNG, workspace 404 (each) | 0 / 0 |
| Legacy chart redirect | 1 / 1 |
| Unversioned match PNG | 2 / 3 |

The first homepage request made an archive and news check, but was only
232 seconds after fixture verification at build time (23:19:09 UTC). The
schedule verdict had 68 seconds remaining. The two home downloads took
562 and 673 ms end to end, not 5 and 2 ms. CPU isn't delivery time.

### Expired checks — 27 December 2026, 23:29:45–23:29:57 UTC

Run `cf8a8ec8-a58a-4876-b7b2-8357437f7bc1`, version
`0dc27af4-b66d-4542-9bbd-4573f6b32be6` (302 ms startup) repeated the
same EWR comparison, including a tagged teammate URL. All HTTP checks
passed. Same log API 403 and dashboard matching method. Of the 79 successful
invocations, the first homepage used **14 ms CPU**, then 1 ms (397 / 158 ms
end to end). All other measured requests used at most 5 ms. Both fixture
and archive verdicts had expired. This preceded envelope normalization.

### Expired checks after timestamp fix — 23:35:32–23:35:44 UTC

Run `c8724579-b79b-413c-806b-51eac0a05bf0`, version
`193fbd64-a7a2-46cb-946e-b6c824401b7f`, startup 418 ms. Only the two
schedule fingerprints were regenerated after checking that the full parsed
fixture still matched. The original 23:19:09 check time was retained.
Both schedule and archive checks had expired before the first document.
All 36 paired comparisons and 36 extra probes passed at EWR. The automatic
log query still exited nonzero with HTTP 403. Dashboard lookup by version,
path, status and serial order found all 79 invocations with outcome `ok`.

| Probe | First / repeat CPU (ms) |
| --- | ---: |
| Home, 311 / 156 ms end to end | 9 / 1 |
| Browser: England, Ronaldo, Real Madrid | 1 / 0, 3 / 1, 5 / 2 |
| Crawler: England, Ronaldo, Real Madrid | 1 / 1, 4 / 1, 2 / 1 |
| England PNG, tagged teammate share (each) | 0 / 1 |
| Unversioned match PNG | 1 / 3 |
| Legacy chart redirect | 1 / 1 |
| Other probes | 0 / 0 |

All 36 paired staging page reads were at most 1 ms CPU. Repeat median
time to first byte favored Cloudflare on five pages (Big Games 50.8 vs
442.9 ms); English match detail was slower (60.8 vs 49.7 ms).

**No cutover.** The observed 9 ms is a narrow margin, not a guarantee.
Repeat across locations, with actual schedule edits and during the lineup
window. Test unprepared posters and signed-in flows before moving traffic.

## Phase 9: player-specific links and regional checks

The current 208-match snapshot generates 865 localized Teammates documents
and matching 1200×630 PNGs: 79 starting-XI and 94 shared-minutes selections
in each of five languages. The isolated Next server uses the verified build
archive. The selected table, React state and social tags come from the same
report. The canonical stays on the localized Teammates page. Query order and
share tracking do not change the comparison. Unregistered combinations go to
Next, not to a similarly named player or the default page.

The 775 Big Games previews include 130 additional top-ten opponent and
period combinations (club seasons and national years). The smoke test checks
725 search documents and all teammate documents against the source reports.
Every staging run uses a new revision namespace and reads both live schedules
on its first home request. The Worker streams the public archive into a
[native digest](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/).
An unchanged fixture inside the four-hour lineup window still requires a
fresh event summary on revalidation. Schedule or archive drift, unavailable
origins and queries outside the prepared set still need Next capacity.

### Staging measurements — 28 December 2026 UTC

Each run starts with a fresh archive and fixture check. The probes share
one client location, not two visitor populations. Use
[`cf-placement`](https://developers.cloudflare.com/workers/configuration/placement/)
to distinguish execution from ingress. Dashboard CPU is in whole milliseconds
(0 means less than one). The separate Workers Logs query returned HTTP 403;
the automated CPU gate did **not** pass. Dashboard rows were matched by
deployment version, time, path, status and order, not by Ray ID.

**Frankfurt hint** · run `584209f4-3eb4-43dc-ba4e-070cf37644e6`, version
`1d00d716-0834-4ac0-a436-42e12b077956` (359 ms startup), 00:38:38–00:39:19.
EWR ingress, `remote-FRA` on all 40 probes. All 36 page comparisons and 40
probes passed HTTP checks. All 83 invocations including access checks had
outcome `ok`. First / repeat home CPU: **10 / 4 ms** (1170 / 1101 ms total
response time). Other timed requests peaked at 5 ms. Pedri document 2 / 1 ms,
Pedri PNG 1 / 0 ms; Madrid and England PNGs each 1 / 1 ms. This is at the
Free CPU limit on the first home request, not a safe margin.

**Default placement restored** · run `1574ba75-af77-444b-ad2c-5db57678045f`,
version `a11a3e00-d500-4f29-805f-9164087fe211` (277 ms startup),
00:41:47–00:42:02. EWR ingress, no placement override or placement header.
All 36 comparisons and 40 probes passed HTTP checks, 83/83 outcomes `ok`.
First / repeat home CPU: **10 / 2 ms** (447 / 643 ms total response time).
No other timed request exceeded 3 ms. Pedri document and PNG each 0 / 1 ms.

| Default placement · median of five repeats | Vercel TTFB (ms) | Cloudflare TTFB (ms) |
| --- | ---: | ---: |
| Match 158 | 77.8 | 58.8 |
| Big Games | 262.6 | 48.6 |
| Match log | 143.5 | 144.6 |
| Movement | 90.2 | 46.7 |
| Passing | 257.8 | 44.5 |
| Match 158 (Spanish) | 57.9 | 44.0 |

**No cutover.** Both runs miss the sub-7 ms target for cold home. Neither
proves live lineup-window CPU, actual users in Europe, or unprepared Next
rendering. Lineup changes and kickoff during revalidation are covered by
fixtures, not production observations. Measure the archive, schedules and
insight checks separately before deciding which work to move off the request.
Retain the five-minute ceiling and the earlier kickoff and lineup deadlines.

## Phase 10: compact archive checks and competition links

The optional [archive revision migration](../supabase/migrations/202612280001_archive_revision.sql)
adds a single UUID on a public read-only row. The private trigger rotates it
inside the match writer's transaction, including corrections to older games,
deletes and truncation. Rollbacks preserve the old value. It does not change
match rows, require a service key in the Worker or add a scheduled job.

1. Test the migration with `node scripts/check-archive-revision.mjs` if
   `@electric-sql/pglite` is installed, or pass its absolute ESM entry as
   the sole argument. It creates only an isolated in-memory test database.
2. Apply the reviewed migration to the intended Supabase project, **then**
   run `npm run cf:build`. A build made before migration keeps the old check.
   The build reads the marker before and after full archive validation and
   rendering. A changed marker aborts the build rather than certifying mixed
   data. After a database restore, disabled triggers, changes to public row
   visibility or schema changes, reinstall the migration and rebuild before
   using the fast path. The trigger covers ordinary DML, not DDL or policies.
3. Run `npm run cf:stage:local`. Expect `First home archive check: marker`
   after migration, `full` beforehand. The staging-only header reports the
   actual branch, not a build flag. A cache hit on the first request or a
   missing expected marker fails the rehearsal. Confirm live CPU separately;
   a smaller response does not prove the sub-7 ms goal.

If the live marker is missing, different, malformed or unreadable, the Worker
checks the complete ordered archive. This handles a no-op statement without
blessing unverified data. A different digest still requires Next. To revert
the optimization, restore a build without a marker. Keep the trigger in
place until all marker-enabled builds have been retired.

Season and competition now round-trip through Teammates navigation, share
links, server-rendered tables and PNGs. The 208-match build adds 170 prepared
documents and posters across five languages (1,035 partner pairs in total).
For each view and up to nine recent periods, the build selects the leading
partner overall and within the busiest competition. Other valid selections
are rendered on demand. The smoke test verifies every registered URL against
the Worker allowlist, source report and localized metadata.

## Phase 11: foul map links and archive rollout

The revision migration was applied on 28 December 2026. The preflight found
no conflicting objects. The same 208 public rows (266,437 bytes) had identical
SHA-256 fingerprints before and after. A read-only catalog check confirmed
one singleton, enabled RLS, SELECT without write or function execution by
anonymous and authenticated roles and the statement trigger for all four
operations. Trigger mutations were tested in isolated Postgres only.

The default Fouls Drawn link retains the scatter plot. With `view=map`, the
HTML, download, Open Graph and Twitter cards use the selected pitch. Eleven
common views per language cover La Liga, all club games, Spain, the three
card filters and the five zones. This adds 55 documents and 55 versioned
1200×630 charts. Unregistered combinations go to Next. A tracked link can
ignore only the share parameter pair for lookup; extra filters are never
discarded. The unversioned map image checks the parent report's revision.

### Staging measurements — 28 December 2026 UTC

Both runs used the same private staging artifact and one EWR client. Each
first home request used the 53-byte revision response, then the cache.
These are two fresh archive checks, not measurements from two populations.
The automated telemetry query returned HTTP 403 both times, so both commands
exited nonzero. Workers Logs showed all 91 invocations per version with
outcome `ok`: seven gate checks and 84 timed requests. We verified the
ordered Ray IDs of the 36 comparisons and 48 probes against the client
samples using the dashboard's `$workers.event.request.headers.cf-ray` field.
All HTTP checks passed. CPU is in whole milliseconds; 0 means under 1 ms.

| Placement | Startup | First / repeat home CPU | First / repeat home elapsed | Map HTML CPU | Map PNG CPU |
| --- | ---: | ---: | ---: | ---: | ---: |
| Frankfurt | 432 ms | 6 / 3 ms | 1070 / 731 ms | 1 / 1 ms | 0 / 1 ms |
| Default | 350 ms | 7 / 4 ms | 362 / 1037 ms | 1 / 0 ms | 0 / 0 ms |

- 02:10:11–02:10:51, run `6f271de3-2eca-4a70-b1f3-872ac6307587`,
  version `62588e73-8175-42aa-a499-298203079f9e`, `remote-FRA` on all
  probes. The repeat browser link for England in Top 20 Big Games was at
  budget (10 ms). All other non-home requests were at most 5 ms.
- 02:13:20–02:13:36, run `394b66f2-2cc4-4ec9-9e98-30561be7450a`,
  version `660332f8-d7ac-4dc7-ae38-1a18fe94b483`. Default placement
  restored, no placement override. England was 1 / 1 ms and all non-home
  requests were at most 4 ms.

Both improved on the previous 10 ms first home checks. Default still missed
the strict sub-7 target. Repeat the measurements after expiry and investigate
the England outlier before considering a traffic change. Production stays on Vercel.

## Phase 12: expiry and deep-link measurements

On 28 December 2026 UTC, both placements used the same Phase 11 content
artifact (matching Vercel main `82b06a2`) and the new Worker cache path.
It skips allocating a revision request on a warm isolate and avoids the
home-only parallel check on other pages. Both cold and expired homepage
requests checked the archive marker; both repeats reported a cache hit.
The `--expiry` batch started at least 305 seconds after the initial checks
finished. These are individual measurements from one EWR client, not p95s.

| Execution | Startup | Cold / repeat home CPU | Expired / repeat home CPU | England browser CPU before / after expiry |
| --- | ---: | ---: | ---: | ---: |
| Frankfurt | 482 ms | 7 / 2 ms | 7 / 1 ms | 1, 1 / 4, 0 ms |
| Default | 549 ms | 13 / 1 ms | 6 / 1 ms | 1, 1 / 1, 0 ms |

- Frankfurt, 02:23:27–02:29:10, version `ac91dd71-d365-4423-8741-07f35ece397e`.
  Runs `310a8831-c01e-4df5-a2ae-66543fcd2f99` and `024f1712-d1c3-42d5-b4a8-65aa8fbd1bf8`.
  All probes reported `remote-FRA`. Home elapsed: 992 / 695 ms, then 599 / 282 ms.
- Default, 02:31:03–02:36:23, version `9db35254-6dfb-4858-90ed-d2780764c1bb`.
  Runs `497615bb-705d-4ed5-8b69-69f4470d2810` and `65c49541-91ef-44d7-a60b-98f235b037f2`.
  No placement override. Home elapsed: 282 / 146 ms, then 751 / 69 ms.

Each placement passed 36 page comparisons, 48 staging probes and eight
post-expiry probes. The API returned HTTP 403 both times (nonzero exits).
Workers Logs showed seven gate checks and 92 timed invocations per version,
all with outcome `ok`. Ordered Ray ID checksums matched each client batch.
The England spike did not recur, but the first default homepage exceeded
10 ms despite a successful response. Neither placement met the strict cold
target below 7 ms. Keep production on Vercel. Next isolate first-request
initialization from schedule and insight verification; do not skip either
freshness check to improve a benchmark.

The Phase 12 candidate was built and checked **locally**, not used as the
reference for those live CPU figures. It adds the five Chance Creation
documents and ten charts. Only exact default shares take the prebuilt path.
Retest against the matching Vercel revision after release.

## Phase 13: homepage dependency isolation

On 28 December 2026 UTC (02:49:26–02:54:51), default staging version
`f8f385e0-5faf-467b-bbaa-adf4af908b46` used the Phase 12 content build
(`a6e052d`) and the new private profiler. Worker startup was 304 ms.
This is an EWR observation, not a percentile or a production cutover.

| Probe | CPU in ms | Elapsed time in ms |
| --- | --- | --- |
| First homepage / repeat | 8 / 1 | 854 / 142 |
| Expired homepage / repeat | 6 / 1 | 938 / 72 |

Both first reads checked the archive marker; repeats hit cache. The rest
of the initial sample peaked at 3 ms. After expiry the England link used
1 / 0 ms, its canonical order 0 / 0 ms and its preview 1 / 3 ms.

To repeat, use `npm run cf:stage:deploy -- --expiry --profile` only with
an audited build on private staging. This deploys a new staging version.
After the normal checks, five rounds rotate the starting dependency.
Each guarded GET returns an empty 204 on success. There is no production
profile handler. The results below include the staging gate, are rounded
by Workers Logs and cannot be added to predict full request cost.

| Isolated operation | Five warm CPU readings (ms) |
| --- | --- |
| Gate only | 0, 0, 1, 0, 0 |
| Read compressed homepage | 1, 0, 0, 0, 0 |
| Check archive marker | 1, 0, 0, 1, 1 |
| Read latest insight | 1, 1, 1, 1, 0 |
| Verify fixture schedule | 1, 1, 1, 1, 1 |

The logs API returned HTTP 403 (nonzero exit). Matched all three ordered
Ray ID sequences to the dashboard: 84 requests in
`9c39bfb6-41d8-4ae5-87c0-86dfef93bec0`, eight in
`de983cab-1a64-4c86-9968-d4aecd3804a2` and 25 in
`536fe2fa-ff9a-4e7b-b9ec-3c75108bc70b`. All 117 had outcome `ok`; seven
gate probes are separate. No single warm dependency explains the cold cost.
The homepage still exceeds the strict target below 7 ms. Keep Vercel and
the freshness checks. A cold attribution experiment needs a fresh isolate
for each first dependency, not another warm rotation.

The Phase 13 local build adds exact `?view=map` and `?view=finishing`
documents and both chart shapes for Chance Creation in five languages.
Other filters continue through Next.js.

## Phase 14: one homepage freshness check in cache

The marker-backed homepage keeps the original archive check timestamp
alongside its localized revision. Do not reset the archive clock on reuse.
The backend marker check, full archive fallback, schedule, kickoff and
insight deadlines still apply. A detected archive mismatch invalidates
both homepage keys and sends the request to Next.js. Other pages keep
their archive cache. Run `node --experimental-strip-types --test scripts/home-proof.test.mjs`
for cold, repeat, isolate replacement, exact expiry and correction cases.
On cold/expired requests the happy path now does one cache read and one
write rather than two of each; repeat requests do one read instead of two.

Private staging, default placement at EWR on 28 December 2026, 03:51:15–
03:56:40 UTC, Worker `2b7db654-44f4-4325-bd5b-fbbd05f61f3a`. Tested the
new cache code against the Phase 13 content for parity with production.
Startup was 342 ms; this is separate from request CPU.

| Homepage | Worker CPU, first / repeat (ms) | HTTP total, first / repeat (ms) |
| --- | --- | --- |
| Cold | 6 / 2 | 718 / 149 |
| After five minutes | 7 / 1 | 952 / 67 |

The first requests checked the marker and repeats hit cache. The logs
API returned HTTP 403 again. Matched all ordered Ray IDs in Workers Logs:
84 for `71ba73e6-9e01-4fbe-b7fa-af0f40011512`, eight for
`afe72e05-02a3-45d7-b30d-c7caee7431e2` and 25 for
`32382dda-cfbc-48e1-bc28-f5fe9b96bec6`, separate from seven gate probes.
All 117 had outcome `ok`. Other initial paths peaked at 4 ms. Four of
five isolated schedule checks used 1 ms; one used 6 ms. All other isolated
checks were at most 1 ms. One run is not evidence of a stable improvement:
expiry still missed the strict below-7-ms target. Repeat cold and expired
samples before considering a cutover. Production remains on Vercel.

The local Phase 14 build adds `?view=quality` and `?view=big` to the
prebuilt Chance Creation pages and both chart formats in all five languages.

## Phase 15: repeated cold and expired homepage measurements

Two private staging deployments of the same Phase 14 build (`374b886`),
default placement, EWR, 28 December 2026 UTC. Each upload got a new gate.
Startup was 281 ms and 471 ms respectively. No DNS or production changes.
These are measurements of the deployed cache implementation, not the
three new local Chance Creation views.

| Run | First request (UTC) | Homepage CPU first / repeat (ms) | HTTP total first / repeat (ms) |
| --- | --- | --- | --- |
| A cold | 04:22:50 | 7 / 2 | 369 / 617 |
| A expired | 04:28:09 | 12 / 1 | 467 / 84 |
| B cold | 04:30:01 | 10 / 2 | 265 / 642 |
| B expired | 04:35:20 | 7 / 0 | 835 / 64 |

All four pairs served the prebuilt homepage with a marker check followed
by a cache hit. The Workers Logs API returned 403, so neither CLI run
passed its automated metrics gate. Matched the ordered Ray IDs manually
in the dashboard (84 cold + eight expired per version, excluding seven
gate probes each). All 184 outcomes were `ok`; page comparisons passed.

- A: Worker `e9082675-f883-4f5b-92bc-d28f87e37675`, runs
  `31d51ab4-a22e-436d-a6e1-4f7ff64ea4b3` and `63301417-ca79-460b-9215-7c00a121e932`.
- B: Worker `9f4262f9-7b94-4701-9dfc-6a5b5a8dcd8c`, runs
  `9295f62c-eda8-40ba-bb6e-afde91319160` and `513a5732-cbac-4a94-9d43-b67b7e7b6ff3`.

Other initial paths peaked at 3 ms in A and 4 ms in B. The expired
England Big Games preview also hit 7 ms in B. All four homepage first
requests missed the strict below-7-ms target. The repeats used 0–2 ms.
Keep production on Vercel. Profile the marker/revalidation work and
retest the preview separately before a cutover. A fast HTTP response
does not imply a pass on CPU.

The local Phase 15 build adds `?view=keepers`, `?view=scatter` and
`?view=assists`: 15 new localized preset documents and 30 new chart PNGs.

**If only the English homepage misses the smoke check:** compare its
`data-yv-home` revision with `.open-next/pages.json` and the current
public insight. At 04:39:27 UTC a new insight arrived while local assets
were rendering. The Worker returned HTTP 200 through Next with the new
revision instead of serving the stale English preset. The other locales
still matched. This is the intended fallback, but it is not a prebuilt
pass. Run `npm run cf:build` again, then restart the preview and run
`npm run cf:smoke`. Preparing just the HTML archive reuses the older
Next prerender, including its Flight payload. Never edit the revision
in the manifest to force a match.

## Phase 16: prechecking the English homepage

`npm run cf:stage:deploy -- --expiry --background` runs two separate,
authenticated staging GETs to `/_yv-profile/refresh`: before the first
request and four minutes later. It is a bounded rehearsal timer, **not**
a permanent cron. Each request rereads the schedule and insight, bypasses
any previous homepage proof and waits for the new proof to be written.
The proof never extends its five-minute, schedule, kickoff or insight
deadline. It cannot certify the match archive: the first visitor must
still check the live archive marker. Mismatches fall through to Next.

Private rehearsal at EWR on 28 December 2026 UTC, using the Phase 15
archive (`da80d56`) with the new refresh code. Worker
`9330b608-d5d2-4eab-9029-32e3b9a88b8a`, startup 641 ms.

| Run | Refresh UTC | Refresh CPU | Homepage CPU first / repeat | HTTP total first / repeat |
| --- | --- | --- | --- | --- |
| Cold | 05:00:54 | 4 ms | 2 / 0 ms | 1058 / 47 ms |
| After original expiry | 05:04:54 | 4 ms | 3 / 0 ms | 935 / 63 ms |

Runs `ce455ab9-c373-43c1-aaee-612440c49374` and
`e0c2d806-0efb-4adc-8906-64e614cf328a`. Workers Logs API returned
403 (automated gate **not passed**). The dashboard matched all 94
ordered Ray IDs: two refreshes (204), 84 cold checks and eight expiry
checks, all outcomes ok and all below 7 ms CPU. Both homepage pairs
were prebuilt with a background proof and a marker check followed by
a cache hit. First-request wall time was still close to a second.

Keep Vercel serving production. This is one run in one data centre.
[Cache API writes are local](https://developers.cloudflare.com/workers/reference/how-the-cache-works/);
a single scheduled refresh cannot warm every region. Repeat with
another location and a missed refresh before proposing a cutover.
No production triggers, storage bindings or DNS were changed.

## Phase 17: placement and a missed background refresh

Rehearsals used the Phase 16 public archive (`5ec790b`), a separate
ephemeral authentication gate per run, and no public DNS changes. The
Workers Logs API was unavailable. Do not count a successful HTTP status
as an automated CPU pass.

### Frankfurt, 28 December 2026 UTC

`npm run cf:stage:europe -- --expiry --background`. EWR ingress;
all reported dynamic placements were `remote-FRA`. Version
`45c660b6-fe70-4ad6-8dea-d447a5eeb1f5`, startup 335 ms. Cold and expired
runs `efc830ce-a472-4d73-8310-2c96ec3db801` and
`2178dea4-714c-4934-9778-75789465226e`. Matched 94 ordered Ray IDs
against the dashboard. All outcomes ok, but **failed** the rollout gate:

- Both refreshes succeeded; CPU 6 / 7 ms. Both visitor pairs used the
  background proof, but each repeat read the archive marker again. CPU
  was 3 / 4 ms cold and 2 / 3 ms after expiry. These repeats are **not**
  cache-hit timings. The expired England Big Games page used 13 ms.
- A detached proof has no archive timestamp. Previously its positive
  archive verdict lived only in the isolate. Reuse the ordinary archive
  cache entry for this case. Keep schedule, insight and archive deadlines
  independent. The cross-isolate test in `scripts/home-proof.test.mjs`
  covers the first request, a new background proof and exact expiry.
  Repeat the Frankfurt measurement before approving this placement.

### Default placement, 28 December 2026 UTC

`npm run cf:stage:deploy -- --expiry --background --missed-refresh`
on the same archive with the shared archive-cache fix. EWR ingress,
Worker `a141e909-ea2e-4a3b-b481-54fa314bc720`, startup 426 ms. Runs
`dcd9f6cf-15ff-44ee-83f4-381eebd5d8da` and
`32d6f9dd-dc25-449d-9305-a922375bbaa9`. The logs API returned 403;
the CLI failed closed. The dashboard matched all 93 ordered Ray IDs
(one refresh, 84 cold and eight after expiry), all outcomes ok and
maximum CPU 4 ms.

| Run | First visit UTC | Home proof first / repeat | CPU first / repeat | HTTP total first / repeat |
| --- | --- | --- | --- | --- |
| Cold | 06:08:39 | background / background | 4 / 1 ms | 331 / 53 ms |
| Missed refresh | 06:13:56 | live / cache | 4 / 1 ms | 312 / 66 ms |

The first refresh returned 204 in 4 ms CPU. We deliberately skipped the
second. Both pairs served the prebuilt document, checking the archive
marker once and hitting cache on repeat. The first visitor after expiry
rechecked freshness; no expired proof was reused.

Treat a repeated marker read or any CPU reading at or above 7 ms as a
failed rehearsal. Default placement passed manual review for this run
only. Keep production on Vercel pending the Frankfurt retest and a
repeatable metrics check. EWR ingress with remote execution is not
evidence of browser latency from Europe.

Run `npm run cf:smoke` against the same `npm run cf:build` that
produced the running preview. A separate local `npm run build` replaces
`.next` without the Cloudflare match archive, invalidating the Flight
comparison even if the Worker still serves the original assets.

## Phase 18: Frankfurt retest with public Top Right data

28 December 2026, 06:49:17–06:55:06 UTC. Ran
`npm run cf:stage:europe -- --expiry --background` against the gated
`yamalverse-staging` Worker on base `8e9bc29` with the precomputed Big Games
lookup and public chart export. Version `9f9d4161-689c-484e-a06b-93d018e71526`,
438 ms startup, EWR ingress, reported placement `remote-FRA`. Cold and expiry
runs: `fa4e7e55-6dcf-4ab4-b721-1f2b1934315c` and
`a0b48c5c-40fe-42f7-8bfd-e10eb42085ed`.

All HTTP checks passed. The logs API returned 403 and the CLI exited nonzero.
The dashboard matched all 100 ordered Ray IDs (90 cold, eight after expiry,
two refreshes) to this version. All outcomes were ok, peak CPU 6 ms.
Both homepage pairs used background freshness, read the archive marker
once and hit the cache on repeat.

| Request | Cold CPU first / repeat | After expiry CPU first / repeat |
| --- | --- | --- |
| Homepage | 4 / 4 ms | 2 / 2 ms |
| England ranked top 20 | 0 / 2 ms | 1 / 2 ms |
| England reordered query | 1 / 0 ms | 2 / 1 ms |
| England preview PNG | 0 / 0 ms | 1 / 0 ms |
| Top Right report | 2 / 0 ms | Not tested |
| Studio scatter / radar | 0 / 0 ms and 1 / 1 ms | Not tested |

The refreshes returned 204 in 3 and 6 ms CPU. Homepage HTTP totals were
1012 / 929 ms cold and 495 / 274 ms after expiry. These are client timings
from EWR, not a European browser measurement. The 22 additional preset
share links were checked locally on the subsequent build, not timed here.
Custom chart filters and pins are not covered by these CPU results.

Manual CPU pass for this run only. Keep production on Vercel until automatic
metrics work and a fresh [chart export](top-right-lamine.md#cloudflare-chart-inputs)
has been exercised through the refresh workflow and next staging build.

## Phase 19: non-default traffic and rollback

Do not switch DNS on the strength of a default-page smoke test. Use
`npm run cf:stage:local -- --custom` on a fresh build, then
`npm run cf:stage:deploy -- --custom` on the gated staging Worker only.
These are read-only requests to staging, not a load test of the live domain.
The latter updates the staging deployment. Match the returned Ray IDs to
Workers Logs for that script version. A 200, client response time or
`prebuilt` marker alone is not evidence of CPU headroom.

28 December 2026 UTC, EWR. At 16:37 the first test of version
`2532189e-3d35-4117-820f-4140a6515100` returned 200 on all eight
requests. Workers Logs API access returned 403; dashboard matches for
all eight Rays exposed the following costs. These are samples, not averages.

| First / repeat CPU (ms) | Before expanding the archive | After |
| --- | --- | --- |
| 2025 La Liga radar, 900 minutes | 520 / 264 | 6 / 3 |
| Same selection in Studio | 112 / 38 | 4 / 1 |
| Left-foot goals map | 64 / 34 | 1 / 1 |
| Left-foot goals poster | 468 / 954 | 1 / 1 |
| Progression control (uncached) | Not tested | 319 / 49 |

At 16:49 UTC, EWR, version `a7776b00-d20a-421c-8daf-1fdd3f669240`
(341 ms startup), run `2393570e-8abf-44db-ad57-00f5f76a36db`:
all ten returned the correct content with HTTP 200. Eight used the archive;
two did not. The dashboard matched all ten Rays to this version, outcome
ok. The automatic check failed (Workers Logs API 403). The custom chart
still exceeds the [Free CPU limit](https://developers.cloudflare.com/workers/platform/limits/)
even on repeat. Do not route production to the Worker.

The expanded build adds a fifth pair of requests using `pair=progression`
as a control. Confirm that it really selects progression and never borrows a
dribbles chart. Test pins, uncached filters, expired data, signed-in Studio
and API calls separately. The historical Free target was below 7 ms for
each sample. For Paid use the budgets below. Restore automatic read access to Workers Logs
before treating a run as a release gate.

### Production handoff

Two independent checks precede a traffic change. The [production release
workflow](cloudflare-auto-release.md) verifies the build and can promote a
version **only on the existing Worker**. The [DNS preflight](dns-handoff.md)
checks a pending, DNS-only copy of the Vercel zone. Neither check authorizes a
nameserver change, creates a custom domain or substitutes for regional CPU
and cache-expiry tests.

1. Keep the existing Vercel project, domains, production alias, TLS and
   working schedules intact. Before changing anything, export the current
   zone (including mail and verification records), record TTLs, DNSSEC state,
   registrar delegation and exact host targets. At rehearsal the nameservers
   were `ns1.vercel-dns.com` and `ns2.vercel-dns.com`; `www` is canonical
   and the apex redirects to it. Recheck these values at cutover.
2. Require both protected runner jobs to have refreshed successfully and a
   subsequent staging build to have picked up the new public data. Verify
   correction, expiry and rollback with no service credentials on staging.
   Check the traffic budget as well as CPU. Complete the checks below.
3. Treat a nameserver migration and a hosting switch as separate changes.
   Verify the DNS copy and delegation with Vercel still serving the site.
   Only after approval and green gates, route the canonical host to the
   production Worker. Check both hosts, redirects, TLS, robots, sitemaps,
   key pages, charts, auth and data freshness from outside the account.
4. On CPU errors, broken authentication, stale data or redirects, remove
   the new Worker binding/route and restore the recorded Vercel host records
   in the authoritative zone. Verify HTTPS and the apex redirect again.
   For delegation failure restore the recorded delegation and compatible
   DNSSEC configuration at the registrar. Keep both origins available through
   propagation. Do not detach the Vercel project or start a second scheduler.

## Phase 20: Workers Paid and release checks

Use the following on the reviewed revision, with a clean terminal, authenticated
Wrangler and a fresh build. The paid flag selects **test budgets**, not a
subscription or a production deployment. Do not run deployments concurrently.

```sh
npm run cf:build
npm run cf:check
npm run cf:stage:deploy -- --paid --background --expiry
node scripts/refresh-readiness.mjs
```

- Run the local preview and smoke checks from the first section too. The paid
  rehearsal runs the standard comparisons, cold and repeated checks, two
  background refreshes and the expiry probes, then the ten custom checks on
  that same gated version. To isolate only the custom suite during diagnosis,
  use `npm run cf:stage:deploy -- --paid --custom`. That is not a release pass.
- Use `--paid` on both placements. The release targets are **below 10 ms**
  for ordinary requests (including cached home), **below 25 ms** for a
  verified live homepage check or successful background refresh, and
  **below 1,000 ms** for the uncached progression chart control. A refresh
  must report how it checked the schedules. A missing diagnostic, a Next
  fallback or an unrelated cache miss never receives the refresh budget.
  The deployed 2,000 ms CPU limit is unchanged. Historical results below
  retain their original thresholds; the Free rehearsal still targets 7 ms.
  Both control requests must render the expected chart and skip the archive; the other
  eight custom requests must use the archive. These are project thresholds,
  not provider quotas.
- Match live CPU, wall time and outcome using the Wrangler tail on
  `yamalverse-staging`, the script version of the final successful gate
  request, and the Ray ID of each unique probe. Never pipe raw tail output
  into a log or CI artifact. For absent or incomplete coverage, the existing
  read-only Workers Logs query is attempted. The deployed account can use
  `workers_tail:read` without direct REST query permission. No broad API
  key is necessary. An optional local environment variable, `YV_CF_OBSERVABILITY_TOKEN`,
  may supply account-scoped Workers Observability Read just to the logs query.
  It is excluded from Wrangler subprocesses. Store it outside the repository.
  The same Ray ID and version must agree across sources; missing, duplicate,
  contradictory or failed samples block the release.
- Require `runners-verified` from the [readiness check](ai-insight-ops.md#switch-both-scheduled-jobs-to-github-actions-runners),
  and verify the resulting public archive and a subsequent corrected build.
  A local cache check cannot establish that GitHub has published data.
  The default job still calls Vercel. Keep it running until preflight is green.
- Configure the live Worker separately. A Workers Paid subscription is not
  a DNS zone, a deploy, a refresh scheduler, or an authorization to publish
  a staging Worker on a public hostname. Never promote the staging access
  digest, disabled API routes or preview settings.

### Paid rehearsal, 28 December 2026 (blocked)

The EWR rehearsal on `66069cb` with the new test harness used Worker version
`3d9af6b1-6d65-4862-bf83-567d7f4a8167` (457 ms startup). All 110 HTTP
checks passed: 36 comparisons, 54 route probes including expected denials,
eight probes after 305 seconds, two refreshes and ten custom checks.

Stored dashboard logs matched all 110 requests by version and Ray ID, with
no failed outcomes. The 106 fast requests excluding the refreshes used
0–5 ms CPU. The two uncached chart controls used 420 and 66 ms. The two
background refreshes returned 204 but used 7 and 10 ms: both missed the
strict fast target. Profile those writes before retrying.

The automated run failed closed. Live tail supplied 38/100 standard and
10/10 custom samples. Direct stored-log queries returned 403; an account
token with [Workers Observability Read](https://developers.cloudflare.com/api/observability/telemetry/methods/query/)
is needed for that path. In a separate diagnostic, 13/18 rapid and 17/18
spaced requests appeared in the tail. The harness now waits 1.25 s outside
timed samples to reduce bursts. See the follow-up run below.
Manual dashboard reconciliation does not override the automated checks.

### Phase 21: live chart corrections

On 28 December 2026 both protected GitHub runners on `e45d278` published
and revalidated the canonical site. The [clean candidate](https://github.com/nothier7/yamalverse/actions/runs/52352605543)
matched the local Worker and live archive. The [unchanged-data run](https://github.com/nothier7/yamalverse/actions/runs/52355302702)
verified the archive and skipped the expensive build and marker write.
`CF_AUTO_REBUILD=true` enables that audit during post-match reconciliation.
`CF_AUTO_STAGE` remains unset. These checks precede the revision rollout below.

### Staging evidence — 28 December, 18:06 UTC

The first attempt returned 401 on the cold refresh after successful image
HEADs. Discard that attempt. The gate now checks both endpoints on fresh
connections, requiring a 404 on an authorized profile HEAD (no cache write).
No timed request is retried.

EWR, Worker `4e972534-8db4-4fe6-8297-022dafc98ce1`, startup 574 ms.
The paid rehearsal used the `e45d278` site build and local refresh and
monitoring patches. Not a test of production chart revisions or private APIs.
All 110 distinct Ray IDs matched the live stream; all HTTP checks and
invocation outcomes passed. No dropped, rejected or malformed records were
reported. Stored-log fallback was not needed and still needs separate access.

**CPU gate failed.** Across 108 fast samples the median was 1 ms and p95 was
8 ms. Seven missed the strict <7 ms target: Big Games (7), the first and
post-expiry homepage reads (8 and 10), two Studio Ronaldo links (9 and 8),
match 158 navigation (9), and the cold refresh (12). Only the last exceeded
the 10 ms project ceiling. The second refresh used 5 ms. The two deliberately
dynamic chart controls used 303 / 53 ms and all eight preset probes used
0–3 ms. These are individual observations, not evidence of a cold CPU win.
Keep Vercel serving production; isolate cold initialization from fixture
verification and repeat across regions before considering a switch.

### Chart revision rollout

A tag purge alone cannot replace a chart in the Worker's static assets.
Before enabling production traffic:

1. Apply [the revision migration](../supabase/migrations/202612280002_pitch_revision.sql)
   with the normal production migration process. It creates an empty singleton
   table. The public can read the digest and check time, not write them.
2. After shipping the publisher, set the GitHub Actions variable
   `PUBLISH_PITCH_REVISION=true`. Let **Refresh Top Right Lamine** publish
   once on protected main. It reads the two seasons and both scopes, hashes
   only validated public aggregates, persists the proof, checks public
   visibility and only then notifies the site. Do not seed the row manually.
3. Repeat **Check refresh runners** and **Rebuild Cloudflare staging candidate**
   with force on the same revision. With the flag on, both the build decision
   and final audit compare the restored export against the current public
   digest. For a local manual rehearsal export the same flag in the shell.
   A changed or expired proof requires a fresh publication and build.
4. Production requires `YV_ENVIRONMENT=production`, a runtime service binding
   for private Storage and the production notification secret. Keep previews
   and builds isolated. Check a corrected aggregate in both the report and
   its Studio editor, including custom selections. When a preset no longer
   matches, Next reads the current published season and validates the selected
   public projection; it must never load the private match archive.
5. Positive agreement is cached per build for at most five minutes, bounded
   by the proof's 24-hour lifetime. Successful publication evicts that proof
   locally. Other locations age out independently. A correction or outage
   disables the preset fast path; rebuild and release a current candidate
   to regain it. If the proof cannot be published, fix the marker first;
   do not rerun provider ingestion to repair a cache notification.

All writers, including manual corrections, require the revision migration.
Before overwriting a published season, the shared writer conditionally sets a
non-serving marker (64 zeroes), then marks a completed upload unverified
(64 f's). Neither authorizes a preset. A failed upload holds the marker for
five minutes before retry; a competing writer or an older export cannot
overwrite a changed row. Always set `PUBLISH_PITCH_REVISION=true` on manual
publication. To retry just the proof after checking the saved seasons, run
`node --experimental-strip-types --input-type=module -e 'import { publishPitchRevision } from "./scripts/publish-pitch-revision.mjs"; await publishPitchRevision()'`
in the trusted runner environment with that flag enabled. Do not edit the
digest directly. See the [isolated production audit](cloudflare-production.md).

The existing worker test is a private HTTP/CPU rehearsal, not proof of the
production Storage binding. No migration, public route or Worker deployment
is performed by a readiness check. Keep Vercel available throughout.

### Isolated release rehearsal — 28 December 2026

**Hold on Vercel.** The live data matched the public archive and pitch
revision. Both protected staging suites measured all 108 requests each,
including a real five-minute expiry and a separate paid dynamic control.
All HTTP checks passed. These were **different builds**, not repeat samples
of a single release. Times below are per-invocation Worker CPU, not latency.

| Staging version | Homepage first / repeat / expired / repeat | Outside target | Above ceiling |
| --- | --- | --- | --- |
| Frankfurt, `17653bed-54a5-46a6-aba0-4cfb778a61cd` | 15 / 13 / 13 / 4 ms | 8 | 3 |
| Default placement (EWR ingress), `4b289895-7576-4f91-af14-168a99b7e980` | 6 / 1 / 14 / 1 ms | 2 | 1 |

Frankfurt decompressed the page when inserting live news. The next build
split the public HTML and Flight shells at build time instead. Its first
upload was rejected for startup CPU (10021); the identical retry reported
285 ms startup. The local diagnostic did not reproduce the rejection.
After expiry the homepage correctly used live news and archive verification,
but exceeded the 10 ms ceiling. The 2025 La Liga radar also missed the
strict under-7 ms target at 9 ms. Do not discard either sample.

The separate analytics-enabled dry run incorporated three further assist
location corrections. Only the ten Chance Creation chart URLs changed.
Before any cutover, qualify the same final revision in both placements,
including startup, expiry and a missed refresh. Test the gated release
using a dedicated environment credential and keep the DNS-only copy
separate from the first traffic switch.

### Same-build rehearsal — 28 December 2026, `7ceebc20`

**Keep traffic on Vercel.** Both staging uploads used the same minified
build. All 217 HTTP checks passed. The separate analytics-enabled dry run
matched the public archive and pitch digests, page routes, home revisions,
Flight paths and chart URLs. This is not a production deployment.

| Placement and Worker version | Startup | Home first / repeat / expired / repeat | Uncached chart | Missed target / over ceiling |
| --- | ---: | --- | --- | ---: |
| Frankfurt `212d6374-5c91-410e-9933-beba9b45fc25` | 358 ms | 10 / 3 / 7 / 3 ms | 345 / 304 ms | 6 / 0 |
| Default `06270d4d-7c76-4f01-8371-fb0eeb28c3de` | 296 ms | 20 / 4 / 18 / 2 ms | 404 / 73 ms | 3 / 3 |

Times after startup are measured CPU, not HTTP latency. Frankfurt tested
a background refresh (9 ms), then a missed refresh. The tail lost the last
18 samples; the logs API denied access. Matched those 18 individually in
the dashboard by Ray ID and version, all outcomes OK. Do not treat the
interrupted stream as a clean automated pass. Both match #158 requests
took 7 ms and the repeat Studio comparison 10 ms. In default placement
all 108 samples came from the tail. The initial suite entered via EWR;
the expiry and custom suites entered via BOS. Besides the two live home
checks, the first Ronaldo Studio comparison took 11 ms.

Vercel reported about 259k CDN requests for the preceding 30 days. Using
that many Worker invocations and a hypothetical 1–5% uncached render
share, both observed mixes project to the $5 Workers base. CDN requests
are not a measure of billable Worker traffic. The render sample is only
two calls per placement. This excludes other services and account usage
and is not a spending cap. See [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/).

Requalify the subsequent cache, Studio, telemetry and evidence changes
before updating the protected release pin. Verify the owner-reviewed
release separately; approval of an isolated version is not a traffic switch.

### Same-build expiry checks — 28 December 2026, `32c50dc1`

**Hold traffic.** The same staging script bundle and public build ran in
both placements, with different gated deployments. All 217 HTTP samples
passed and both tails matched every sample. This is not a CPU pass.

| Placement / version | Startup | Home first / repeat / expired / repeat | Uncached chart | Outside target / above ceiling |
| --- | ---: | --- | --- | ---: |
| Frankfurt `7aaa6e0d-c54f-407d-a53b-9e35929fe175` | 607 ms | 7 / 3 / 4 / 3 ms | 291 / 257 ms | 2 / 0 |
| Default, EWR `a22d8a90-7f91-4f64-9c47-bef2f85fe4fb` | 314 ms | 4 / 1 / 17 / 2 ms | 459 / 54 ms | 1 / 1 |

Frankfurt fetched live data on first load and again after expiry. Its
first home request and one repeat of match 158 (8 ms) missed the target.
Default placement ran a background refresh (4 ms), deliberately skipped the
next refresh, then verified a live schedule and archive marker after five
minutes. That 17 ms request was the only ceiling miss. Values are per-request
CPU, not wall time. At the previous 259k-request assumption with 1–5% custom
renders, neither mix projected Workers overage, but only two dynamic renders
were measured per placement.

The subsequent homepage byte assembly, digest, image and location updates
require their own measurements. Do not change the protected pin on the
strength of a local build. Repeat the runner preflight and verify both
published jobs on that same revision before the protected release.

### Missed refresh — 28 December 2026, `84135350`

**Hold traffic.** Default placement (EWR ingress), gated version
`048bf900-05ed-470a-9e6b-39c4c7199cdf`, started in 546 ms. All 109
requests passed HTTP checks and had a matching invocation with outcome
`ok`. The background refresh used 10 ms CPU, at the project ceiling and
outside the strict sub-7 ms target. Home used 5 / 1 ms. With the next
refresh deliberately skipped, the first expired home verified the live
schedule and archive marker at 14 ms CPU, then served from cache at 2 ms.
Other fast paths stayed below target. The uncached chart used 323 / 63 ms.
At 259k monthly requests and 1–5% dynamic renders the model projects no
Workers overage. This is a sample, not a spending cap or a release pass.

The next rehearsal reports `scheduleCheck` on live staging checks only.
`build-digest` and `isolate-digest` mean both schedules were fetched and
matched a previously parsed fixture. `parse` means neither snapshot was
eligible, not necessarily that a fixture changed. Compare the label with
the same invocation's CPU, including on the background refresh. No schedule
diagnostic was available for the measurements above. Retest a corrected
build in both placements before changing the protected pin.

### DNS-only transition and recovery

Recheck the Vercel project domain settings and zone at the time of the move.
On 28 December the apex was an ALIAS and the wildcard had its own ALIAS.
Use Vercel's project-specific recommended A records at the apex, keeping
all CAA entries there. Use the wildcard's original target as a wildcard
CNAME and explicitly map www to the project's recommended CNAME. Reconcile
new TXT, MX, DKIM, verification or other records, if any, before importing.
Use DNS-only targets during the nameserver handoff. Verify the pending
nameservers directly before changing registrar delegation, including DNSSEC.
Compare configured CAA records separately from the effective policy:
[Universal SSL adds issuers](https://developers.cloudflare.com/ssl/edge-certificates/caa-records/)
to authoritative answers, including wildcard issuers not shown in the dashboard.
Confirm HTTPS on both hosts: the apex must return 308 and keep path and
query, e.g. `/chance-creation?view=zones`, and www must return the report.

After the zone is active, keep the apex redirect functioning independently.
A [Workers custom domain](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)
cannot share an existing www CNAME. Capture that exact record immediately
before replacing it. Revert by removing only the new Worker binding and
restoring the original explicit www CNAME as DNS-only. Keep the Vercel
domains attached. Re-run TLS, redirect, sitemap, reports and chart checks.
Use the delegation fallback in Phase 19 if the authoritative zone fails.

### Preserve open tabs across a hosting change

The two builds publish different Next asset paths. A tab opened on Vercel can
request `/_next/static/immutable/chunks/…` or `/_next/static/immutable/media/…`
long after the switch. A successful new homepage does not test those files.

1. Immediately before switching, run `node scripts/verify-handoff.mjs vercel`
   and save the JSON output outside the checkout. It contains only public asset
   paths and hashes, not credentials. Freeze the Vercel production deployment.
   A different deployment can change the set of files it serves.
2. Prefer a temporary [Worker Route](https://developers.cloudflare.com/workers/configuration/routing/routes/)
   over replacing the CNAME outright. Only after release approval, confirm Full
   (strict) TLS and the Vercel certificate; preserve the recorded www CNAME
   target and proxy only that record. Confirm HTTPS still reaches Vercel.
   Before adding the broad route, set more-specific **no Worker** exceptions
   for `https://www.yamalverse.com/_next/static/immutable/*` and
   `https://www.yamalverse.com/.well-known/vercel/*`. Keep HTTP reaching the
   origin, including uncached ACME challenges. Follow [Vercel's proxy requirements](https://vercel.com/docs/security/reverse-proxy).
   Do not bypass all Next files or send the apex through the Worker.
3. Route `https://www.yamalverse.com/*` to the qualified production Worker.
   Run `node scripts/verify-handoff.mjs worker /path/to/baseline.json`.
   Require the new prebuilt documents, unchanged bytes for **all** captured
   Vercel assets, correct JS/CSS/font MIME types and the apex redirect. Test
   `/_next/image?url=%2Fyamal-logo.png&w=96&q=75` too. Complete the live
   SEO, refresh, Storage and API checks above. Keep the old files available
   until old-tab traffic drains.
4. On failure remove the broad Worker route first. Confirm Vercel responds,
   restore www to DNS-only at the original TTL and remove just the temporary
   exceptions. Run `node scripts/verify-handoff.mjs vercel /path/to/baseline.json`
   and repeat the other public checks. This rollback does not require changing
   nameservers or publishing a new Worker.

## Cache behavior

- On Workers the browser loads small WebP logos generated during
  `cf:build`. The original PNGs remain available to renderers. The smoke
  test checks both homepage references, all six files and a legacy optimizer
  URL. Other hosts still use the original Next Image configuration.
- When inserting news, retain only the immutable UTF-8 HTML and Flight
  segments per template. Assemble new bytes for each response. Verify both
  the inline hydration payload and client navigation with `cf:smoke`.
  The homepage checksum has the same inputs and encoding as the original
  Web Crypto implementation.
- Vercel production and Cloudflare builds create localized match preview PNGs
  from a single public archive query. Restore `.next/cache/match-cards` between
  builds to avoid repeat renders. Only a matching data fingerprint can select a
  static preview. Revisions and new games fall back to the live route. Bump the
  revision in `matchPreview.ts` on template, crest, or translation changes.
- Canonical chart URLs include a report fingerprint. Only exact URLs get long
  cache headers. Public legacy URLs lead to the current version. Bump the
  revision in `chartCache.ts` after visual-only changes.
- The Worker maps 20 default charts to built assets in five languages (14 in
  both shapes and six landscape-only). With 11 landscape foul-map presets
  plus ten Chance Creation and seven additional shot-map views in both
  shapes, this totals 395 images.
  Exact versioned URLs select the image.
  Legacy chart shortcuts and unversioned match previews require a matching
  archive or row before redirecting or serving the PNG. A changed report,
  filter or new match still works through OpenNext. Studio designs stay private.
- Vercel builds also prepare 50 shot-map posters outside public assets.
  The route selects only a matching report, locale and shape. New data
  or an unsupported filter uses the live renderer. Chance Creation's
  11 unfiltered views in five languages use 300-second ISR; compound
  filters still render on demand.
- The same build snapshot seeds five localized Next routes per match. On Vercel,
  they use 300-second ISR with on-demand generation for new IDs. Failed database
  reads throw during regeneration so that a good document isn't replaced with
  an error page. The raw build input stays in `.next/cache`, outside static assets.
- On Workers, `scripts/prepare-pages.mjs` packages those documents and an explicit
  list of default reports as gzip. Its inputs are checked against the public
  archive before and after rendering. Each document keeps its own canonical
  URL, social image and hydration payload.
  `/_yv-pages/*` must remain Worker-first so these internal assets are not indexed.
- Before serving `X-YV-Page: prebuilt`, a revision check compares the public row
  (one match across all locales) or archive revision (all match-based reports)
  with the build. The digest, not the underlying data,
  is cached for five minutes per location. The two reports with only checked-in
  inputs need no database read. Without a verified Phase 10 marker, a cold
  aggregate check reads the archive even when only one report is requested.
- A matching archive also verifies its individual matches across languages
  until the original five-minute deadline. A cold instance compares shared
  archive and row timestamps; a newer archive mismatch requires a row check.
  A newer row correction wins over an older shared archive. A match requested
  before any archive check still uses the single-row query.
- A changed or unverifiable revision, a new game, or a missing asset falls back
  to Next. The next build restores the fast path for changed documents. A new
  match changes all archive-based reports, but not earlier match details.
  Do not rely on a Worker-only cache flush to generate new build artifacts.
- Home also checks the next scheduled fixture, partial coverage, availability
  and any current English insight. Checks are good for at most five minutes,
  shortened at lineup time, kickoff or insight expiry. The server prints the
  kickoff time and the browser starts the countdown from the current time.
  The English Cloudflare build starts with an archive form guide. The Worker
  inserts current news into the rendered HTML, embedded React payload and
  full navigation response from the same verified record. A new insight
  doesn't require a release. If the insight is missing, expired or predates
  the latest match, the form guide stays visible. Changes to the fixture or
  archive still require fresh rendering. Run `npm run cf:smoke` against the
  local preview to check HTML and navigation together after a Next upgrade.
- Big Games offers eight prebuilt query combinations per language. Selecting
  filters, comparing seasons and moving between results uses browser history.
  Supported links give browsers and crawlers the same filter-specific metadata
  and non-script summary. Other combinations use Next. See Phase 8.
- Shared Studio race links use a public template split at build time.
  Only the prefix containing metadata and the no-script preview is edited.
  The React payload is appended unchanged; responses stay private and
  no-store. The editor and Top Right chart selections have separate paths.
- For home and match pages, anonymous full navigations with `RSC: 1` and
  only the `_rsc` parameter can get Next's own Flight data after the same
  revision checks. These are private, no-store responses marked
  `X-YV-Navigation: prebuilt`, never HTML. Segment and prefetch requests,
  other parameters, cookies and authenticated requests go to Next.
- Only explicitly listed public documents are reusable across requests. No
  cookies, authorization, query strings, RSC, API, error or Set-Cookie responses
  enter the shared HTML cache. Publishing an insight
  clears local homepage entries. [Cache API eviction is local to a data centre](https://developers.cloudflare.com/workers/runtime-apis/cache/);
  other locations can still take up to five minutes. No persistent ISR store is provisioned.

## Before any cutover

- Verify `/studio?graphic=top-right` and `/studio?graphic=top-right&chart=radar`
  render a populated chart. The public-only local Worker returned HTTP 200
  with the unavailable state for Top Right in Phase 17, even though the
  standard smoke test passed. Next with the configured server-side reader
  rendered all four editors. Phase 18 uses the public projection for these
  pages. Test the automated runner-to-build handoff and a subsequent
  correction before switching. Do not bundle a service key or the raw
  match archive in public assets.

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
