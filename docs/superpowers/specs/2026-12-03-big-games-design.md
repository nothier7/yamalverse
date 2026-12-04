# Big Games and ranked opponents

Add a public Big Games page with three views: all qualifying matches, knockout games, and ranked opponents. Let visitors select Top 10, Top 15, or Top 20 and filter by team and period. A match that qualifies for both reasons appears once in the combined view and has two labels.

Classify every known knockout round in official senior competitions, including early elimination rounds and play-offs. Do not classify league or group stages, friendlies, or ambiguous qualifying rounds as knockouts.

For club matches, use the completed UEFA five-season coefficient table before the relevant season. For international matches, use the official FIFA edition that was current before the date of the match. Keep the source and edition with each ranking. Unknown rankings never count as qualifying ranks.

Render the opening summary, matches, and definitions in the initial HTML. Link the main page from Matches and Opponents and list its canonical URL in the sitemap. Include appearance counts, minutes, goals, assists, and goals plus assists per 90. Match links lead to the existing individual stat lines.

Show the same rating badge and performance icons as the match log. Include the average rating for the current filters, with the number of rated appearances rather than treating missing ratings as zero. A knockout round filter works with each view and ranking cutoff. Visitors can choose one late round or include that round and all later rounds.

New matches appear from the shared match log. When a FIFA edition is released, add its published date, the next edition’s published date, and verified top 20 from the official archive to `src/app/big-games/rankingSnapshots.ts`. Add the previous season’s final UEFA table when a new club season starts. Do not fill an archive gap with the latest available ranking.
