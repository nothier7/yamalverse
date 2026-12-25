# AI Insight Operations

## Required Environment Variables

- `NEXT_PUBLIC_SUPABASE_URL`: existing Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: existing public read key.
- `SUPABASE_SERVICE_ROLE_KEY`: server-only key used by the cron route to store generated insights and private error records.
- `CRON_SECRET`: bearer token required by `/api/cron/generate-home-insight`.
- `OPENAI_API_KEY`: OpenAI API key for scheduled web search and generation.
- `OPENAI_MODEL`: optional model override. Defaults to `gpt-5.6`.

## Supabase Setup

The production schema is represented by:

- `supabase/migrations/202605030001_ai_insights.sql`
- `supabase/migrations/202607180001_ai_insight_news_freshness.sql`

The second migration was applied while Yamalverse used a separate news-discovery pipeline. Its additive `news_articles` columns remain harmless schema history, but daily insight generation no longer reads or writes that table.

## Eight-Hour Cron

`.github/workflows/refresh-ai-insight.yml` invokes `/api/cron/generate-home-insight` every eight hours at 00:00, 08:00, and 16:00 UTC. GitHub Actions sends the repository `CRON_SECRET` as a bearer token, and the route rejects requests without an exact match:

```text
Authorization: Bearer <CRON_SECRET>
```

The GitHub Actions scheduler is used because Vercel Hobby projects only support daily cron jobs. Do not also configure a Vercel cron for this route; one scheduler prevents duplicate generations. The workflow can also be started manually from the repository's Actions tab.

Do not create a second Supabase Cron schedule for this route. If the retired two-hour job still exists, remove it once:

```sql
select cron.unschedule(jobid)
from cron.job
where jobname = 'generate-home-insight-every-two-hours';
```

The route can be invoked manually for deployment verification with the same authorization header. It returns the stored insight ID, generation time, editorial angle, grounded source count, OpenAI attempt count, and homepage revalidation result.

The workflow makes one HTTP request per run and requires one JSON response with both `ok: true` and `revalidated: true`. If generation succeeds but revalidation fails, the new row is already stored. Inspect the route logs and homepage cache; do not rerun generation just to retry revalidation.

From the project directory, load the existing local secret and invoke production without printing the secret:

```bash
set -a
source .env
set +a
curl -sS \
  -H "Authorization: Bearer $CRON_SECRET" \
  https://www.yamalverse.com/api/cron/generate-home-insight
```

Do not replace `$CRON_SECRET` when `.env` already defines it; the shell expands the value.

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

A missing secret, OpenAI failure, two failed validation attempts, missing search call, uncited source, invalid structured response, contradictory match result, rejected editorial result, or database failure returns a non-success response. The route stores a private error row when possible and leaves the last successful public insight untouched.

If an insight is missing, expired, invalidly dated or predates the latest match day, the homepage replaces it with a dated **Form guide**. This uses up to five consecutive appearances with complete goals and assists; fewer than two suppresses the panel. It is not presented as news or saved to the AI table.

The workflow was disabled for inactivity at the December 2026 audit. After deploying the new route, verify the OpenAI budget and secrets, enable the existing workflow in Actions, and run it once. Confirm the job reports a saved ID and revalidation, then check the date and citations on the homepage. Each scheduled run can make up to two paid generation requests.
