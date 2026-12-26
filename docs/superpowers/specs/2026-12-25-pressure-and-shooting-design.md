# Pressure, finishing and evidence — 25 December 2026

Build two linked EN/ES reports, keeping the existing Dribbles log useful for individual matches. Separate pages let visitors share an exact scatter or trend without replacing the current routes. Use the site's type, compact match-sheet layout, navy background, strong text and restrained team accents. Put comparisons ahead of decoration.

1. /fouls-drawn and /es/faltas-recibidas: a selectable opponent scatter of successful dribbles and fouls drawn per 90 on common recorded minutes, minimum sample control, raw counts, ranked list, season trends and weighted duel success. La Liga is the default complete sample. Do not assume fouls happened on dribbles.
2. /shooting and /es/remates: shooting accuracy, conversion, non-penalty goals, goals vs recorded xG on matching games, seasonal breakdown, transparent clinical-match ranking and a rolling ten-appearance chart. Mask uncertain xG through matchConfidence. Missing data, no shots and actual zeros are distinct.
3. Ship localized metadata, links and filter-aware 1200×630 PNGs. Use existing share actions. Add explicit engagement surfaces for Playmaking, both new reports and Ronaldo/three-way comparisons on both locales. Extend the database allowlist, retaining existing counters and privacy settings. No retrospective attribution.
4. Investigate archive gaps in parallel. Only save explicitly corroborated counts for matched fixtures with guarded null-only writes, provenance and public readback. Leave contested or unverifiable fields out.
5. Check numerical edge cases, filters, both translations, narrow layouts, keyboard use, images, SEO, public-row differences, schema agreement, type checks, tests, lint and production build.
