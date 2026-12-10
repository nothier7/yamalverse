# Search discovery first pass

## Scope

Fix the search metadata for pages that already exist. Protect `/opponents`, the established entry point, and give `/big-games` a distinct role. Do not change the database, stats job, AI insight workflow, or navigation structure in this pass.

The alternatives are to build new landing pages first or to add separate markup for AI discovery. New pages are a larger change and the Search Console query export gives stronger evidence for the existing big-game and per-90 topics. [Google's AI search guidance](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide) does not call for special markup for AI Overviews or AI Mode.

## Canonical URLs

- Use the existing local `SITE_ORIGIN` value, `https://www.yamalverse.com`. Keep the current route paths.
- Make each indexable page self-canonical. A filtered view of Big Games points to `/big-games`, without the filter query string.
- Align sitemap entries, the robots sitemap URL, social metadata, and site structured data with the canonical origin. Omit sitemap timestamps when the code cannot establish when the page changed. The time the sitemap was generated is not a content change.
- Verify the apex redirect preserves the path and query. The production redirect is owned by hosting configuration. A permanent redirect is a separate deployment step; do not add a second redirect in application code without confirming which rule handles the request.

## Search titles and page intent

| Route | Page intent | Proposed title before the site suffix |
| --- | --- | --- |
| `/` | Career totals and the latest matches for Barcelona and Spain | Lamine Yamal Career Stats, Goals & Assists |
| `/opponents` | Match history against individual opponents | Lamine Yamal vs Opponents: Goals, Assists & Match History |
| `/big-games` | Performance against ranked opponents and in knockout games | Lamine Yamal vs Big Teams: Goals, Assists & Ratings |
| `/per90` | Rates normalized to 90 minutes, not to appearances | Lamine Yamal Goals & Assists per 90 Minutes |
| `/records` | Records and youngest-player milestones | Lamine Yamal Records & Youngest Player Milestones |

Keep the existing title template and remove duplicate brand suffixes. Use the same substantive descriptions in search and social metadata. Name Lamine Yamal in the Opponents heading and keep the contextual link to Big Games. Any added explanation should describe the stats and definitions the page already shows. Do not advertise a per-appearance rate, live updates, or a complete record where the page cannot support the claim. Do not name a personal rival based only on query wording.

## Verification

1. Run the unit tests, type check, and production build while preserving unrelated changes in the worktree.
2. Inspect the rendered titles, descriptions, canonical links, and social image URLs on the five priority pages. Check that the app uses the site suffix once and that filtering Big Games leaves its canonical URL unchanged. Confirm that the default Big Games response contains the page heading and the stats in its HTML.
3. Confirm that the sitemap only lists canonical pages, the robots file points to that sitemap, and every priority route returns an indexable response. After deployment, repeat the checks on the public host and verify the apex redirect.
4. Compare Search Console clicks, impressions, CTR, and average position for the four non-homepage priority routes in the first complete 28-day window after recrawl against the preceding 28 days. Read query groups and page totals separately. Match schedules, news, and changes in search position can affect the comparison.

## Follow-up

If the existing pages still leave useful questions unanswered, pilot a small number of data-backed opponent or season pages. Use a team or season with enough appearances to show a distinct match history. Link the pilot from its parent page and measure it separately. Keep `/big-games` as the only landing page for big-team performance. Do not create a duplicate `/vs-big-teams` page or publish a page for every filter combination.
