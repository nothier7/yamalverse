# AI Insight Operations

## Required Environment Variables

- `NEXT_PUBLIC_SUPABASE_URL`: existing Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: existing public read key.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only key used by the job to store generated insights and private error records.
- `CRON_SECRET`: shared by the production app and GitHub Actions.
- `OPENAI_API_KEY`: OpenAI API key for scheduled web search and generation. The Worker does not need this key.
- `OPENAI_MODEL`: optional model override. Defaults to `gpt-5.6`.

## Supabase Setup

The production schema is represented by:

- `supabase/migrations/202605030001_ai_insights.sql`
- `supabase/migrations/202607180001_ai_insight_news_freshness.sql`

The second migration was applied while Yamalverse used a separate news-discovery pipeline. Its additive `news_articles` columns remain harmless schema history, but daily insight generation no longer reads or writes that table.

## Switch both scheduled jobs to GitHub Actions runners

The existing GitHub workflows remain the only schedulers. Insight generation runs at 00:00, 08:00 and 16:00 UTC. [Top Right](top-right-lamine.md) keeps its four daily runs. Do not add hosting-provider cron triggers.

**28 December 2026:** Runner mode is enabled. On `e45d278` the [preflight](https://github.com/nothier7/yamalverse/actions/runs/52352252000),
[insight](https://github.com/nothier7/yamalverse/actions/runs/52352406993) and
[Top Right](https://github.com/nothier7/yamalverse/actions/runs/52352409307) jobs
passed. Both publishers revalidated the canonical site and skipped the legacy jobs.
The ruleset on main prevents deletion and force pushes; normal owner and post-match
bot pushes still work. These rules do **not** require reviews. Revisit the trust
boundary before granting write access to anyone else.

Protect `main` and restrict who can change its workflows before granting production access.
The new runner jobs fail before checkout on an unprotected branch. This runtime check
is not a replacement for repository access controls. Do not enable runner mode until
the project owner has configured the secrets below and the manual
[Check refresh runners](../.github/workflows/runner-preflight.yml) workflow passes
on the current main commit. Run that check **before** setting the repository variable:
it sets runner mode only for its own preflight step. Both `phase=check` requests must
return 200 with `revalidated: false`. It reads the published cohorts and public match
rows but never seeds the release cache or calls an AI or sports provider. It cannot
confirm provider balances, quotas or authorization for a subsequent write.

Run `node scripts/refresh-readiness.mjs` from the checkout with an owner-authorized
`gh` session. This is a read-only check of `nothier7/yamalverse`; it uses Actions
secret names and modification dates, never secret values, logs, or local .env files.
It does not dispatch workflows, switch modes or change DNS.

- `blocked`: fix the listed issues in order. Protect workflow changes without
  accidentally breaking the separate post-match reconciliation push to main.
  After any credential rotation, start a new preflight rather than rerunning
  an old attempt. A missing permission is not evidence of readiness.
- `ready-to-enable`: the latest manual preflight on the current protected main
  succeeded. The switch is still absent. Complete step 3 below.
- `runners-verified`: the latest run of **each** workflow on the same main SHA
  succeeded within 24 hours and after the switch and last secret change, with
  `refresh` successful and `legacy-vercel` skipped. Only this state exits zero.
  Still verify the published content, staging handoff and host tests separately.

1. Deploy the cache endpoint on production **before** switching runners. With the repository variable `RUN_REFRESH_JOBS_IN_ACTIONS` unset, the workflows continue calling the legacy Vercel endpoints. Those endpoints reject execution on Cloudflare.
2. Configure Actions repository secrets for both jobs: `CRON_SECRET`, `NEXT_PUBLIC_SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`. Add `OPENAI_API_KEY` for insights and `PITCHAPI_KEY` plus `NEXT_PUBLIC_SUPABASE_ANON_KEY` for Top Right. Match the production project and bearer secret. Set the optional Actions variable `OPENAI_MODEL` to preserve a model override. Never put provider or service keys in variables or public configuration.
3. Set the repository variable `RUN_REFRESH_JOBS_IN_ACTIONS` to exactly `true` before routing traffic to Cloudflare. Other nonempty values fail closed. Both jobs run only on `main`, with separate concurrency locks and no automatic HTTP fallback. Confirm that the existing workflows are enabled. Verify their next runs, or use **Run workflow** once on `main` if production writes and API spend are approved.
4. Check for `revalidated: true`, fresh homepage citations and the Top Right cutoff. If hosting rolls back to Vercel, runner mode can remain enabled while the cache endpoint is available. To revert to HTTP jobs, restore the legacy Vercel app and its generation credentials first, wait for active runs to finish, then delete the switch.

In runner mode, `scripts/refresh-scheduled.mjs` first verifies the production bearer token and Supabase project at `POST /api/cron/revalidate`. Processing and storage run on the runner. Only after success does a second POST expire the specific cache. No provider key, service key or dataset goes to this endpoint.

Do not create a second Supabase Cron schedule for this route. If the retired two-hour job still exists, remove it once:

```sql
select cron.unschedule(jobid)
from cron.job
where jobname = 'generate-home-insight-every-two-hours';
```

## Retry revalidation only

If a job reports that it saved the data but cache refresh failed, do **not** rerun generation. With production `CRON_SECRET` and `NEXT_PUBLIC_SUPABASE_URL` already loaded, retry only the cache POST. Use `target=top-right` for the comparison snapshot. For a non-mutating preflight, change `phase=publish` to `phase=check` (expect `revalidated: false`).

```bash
curl -fsS -X POST \
  -H "Authorization: Bearer ${CRON_SECRET:?}" \
  -H "X-Refresh-Project: ${NEXT_PUBLIC_SUPABASE_URL%/}" \
  'https://www.yamalverse.com/api/cron/revalidate?target=home-insight&phase=publish'
```

Check for HTTP 200, the intended target, `ok: true` and `revalidated: true` after publishing.

## Generation Behavior

- The public homepage never calls OpenAI or performs live web searches.
- Each authorized cron run calls the OpenAI Responses API with required `web_search` tool use.
- OpenAI search is the only current-news and current-match authority for the insight. Local career and match tables are not included in the prompt.
- The prompt selects one timely angle: meaningful recent performance, significant upcoming-match context, or another material current development.
- Career-stat recaps and generic praise are rejected. Statistics are allowed only when they explain why a current event matters.
- Each sentence of the headline, summary and bullets must match a cited evidence claim, and each claim must match published copy. Matching tolerates punctuation and limited shortening, not a change to the numbers.
- Displayed sources must match the URLs cited by evidence and match facts after tracking parameters and fragments are removed. All must exist in the OpenAI search results or citations. This checks citation coverage, not the truth of the linked articles.
- Every numeric score must match a normalized result in Yamal’s team-first order, even outside a recent-match angle. The server checks that the outcome agrees with the scores.
- A successful row expires after 12 hours. The route marks `/` for revalidation on the next visit.
- A response-validation failure triggers one fresh OpenAI request and web search. Both attempts use the same strict grounding and match-result validator.

## Failure Behavior

Missing settings or a failed preflight stop the runner before generation. OpenAI, validation and database errors fail the job. The job stores a private error row when possible and leaves the last successful public insight untouched.

If an insight is missing, expired, invalidly dated or predates the latest match day, the homepage replaces it with a dated **Form guide**. This uses up to five consecutive appearances with complete goals and assists; fewer than two suppresses the panel. It is not presented as news or saved to the AI table.

If GitHub disables the workflow for inactivity again, verify the OpenAI budget and secrets, enable the existing workflow in Actions, and check its next publication. Confirm the job reports a saved ID and revalidation, then check the date and citations on the homepage. Each scheduled run can make up to two paid generation requests.
