# Match freshness and season snapshot

Keep the latest match at the top. Directly underneath, show a populated season
snapshot instead of an empty period prompt farther down the homepage. Keep
the existing match links, career cards, form list, and briefing. Retire the
World Cup overlay. Leave the AI workflow, model, billing, and credentials alone.

## Reliable numbers

Use the same five-minute revalidation interval as Matches for the homepage,
Opponents, and competition summaries. This covers manual database edits as
well as automated imports. It is a fallback on the next visit, not a promise
of immediate publication. Avoid adding a new public cache-reset endpoint or
an extra scheduled task in this pass.

Derive Per 90 from all logged competitions, with minutes as the denominator.
Render the default numbers in the initial HTML and include an overall line.
Group the two Spain friendly names together without changing stored values.
Preserve existing filter links. Explain the inclusion of international
friendlies and the source of match data in the FAQ.

## Homepage comparison

Default to the latest logged season across both teams. Keep calendar years
and add a Barcelona / Spain / combined choice. Show appearances, goals,
assists, total goal contributions, and contributions per 90. Keep the selected
period totals intact. Compare the first N appearances in each period, where
N is the smaller sample. Name the previous period and N. Skip the comparison
if the immediately preceding period is absent or its contributions are unknown.
Never treat missing stats as zero.

Reuse the match log and existing team comparison functions. Prepare compact
summaries on the server instead of fetching all columns on each filter change.
Show a clear unavailable state on a failed read and a distinct empty state
when a valid filter has no results.

## Checks and scope

Test equal samples, missing values, no minutes, competition aliases, and
season/year and team filters. Verify the production build and initial HTML,
then check the layout at desktop and phone widths. At review time, the
reference data has 208 matches and 36 vs 22 contributions after 24 appearances
in 2026/27 vs 2025/26. These are checks, not application constants.

Opponent landing pages, milestone tracking, share images, and the separate
advanced-stat migrations are outside this first release.
