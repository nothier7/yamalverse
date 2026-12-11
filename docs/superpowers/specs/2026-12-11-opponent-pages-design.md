# Lamine Yamal opponent pages

Give Real Madrid, Atlético Madrid, PSG, Bayern Munich and France their own
pages under `/opponents`. Keep the searchable explorer and its inline
histories. Link directly to the five pages from the explorer and from each
corresponding history. No database edits or AI calls.

## Match record

Use one list of supported slugs, opponent aliases and team types. Match
whole normalized names within the right type. A search for PSG should
find Paris S-G. Do not publish routes for arbitrary filters or other teams.

Lead with appearances, goals, assists, minutes, G+A per 90, average rating
and the team’s win, draw and loss record. Use logged outcomes from Yamal’s
perspective. Exclude missing ratings and show how many games were rated.
Leave incomplete rates unavailable. Never turn an unknown outcome into a draw.

Show Barcelona appearances by season and Spain appearances by calendar
year, as in the explorer. Highlight the highest rated performances when
there are at least two ratings. Reuse the match rows, icons and rating
badges for a complete newest-first history linked to the match pages.
For one meeting, skip the ranking and show the match once.

## Discovery and checks

Render the five routes on the server using the shared match log. Refresh
on the same five-minute interval as Opponents. Include each URL in the
sitemap and give each page a distinct title, description, canonical URL
and social preview metadata. Unknown slugs return 404. A data outage is
not a missing opponent and must not publish an empty or zero record.

Check alias handling, unknown stats, date order, team scope, rates, results,
and the one-match case. Compare the rendered pages with Supabase and verify
the sitemap, explorer links, phone layout and desktop navigation.
