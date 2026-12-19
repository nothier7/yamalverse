# Top Right Lamine — PitchAPI

The main view is a dark, labelled scatter plot with a restrained gold highlight for Yamal, cyan for the comparison player and the site's sans-serif typography. Use a single plot, a concise answer and a searchable player list. The alternate radar compares six percentile ranks for the selected group. Pinning, hovering and changing filters update both views without losing context. Respect reduced motion.

Show one season at a time (2026/27, 2025/26), domestic league matches only, across England, France, Germany, Italy and Spain. Start at 450 minutes. Include per-90 and total views. Use PitchAPI advanced minutes, successful take-ons and chances created; never sum chances and assists. Rank raw values before rounding, share ties and count strict leaders on both axes. A small or sparse group must not earn a top-right badge.

Use server-side, versioned season snapshots, separate from the Yamal match archive. Fetch once per finished match, retain inputs for later corrections and reject incomplete refreshes. Avoid hourly full-season reimports and browser-side provider calls. Share URLs preserve season, chart, filters and player. Exports include season, cutoff, population, metric units, provider and branding. Verify on desktop and mobile, including exported PNGs.

Plan: verify provider responses and exclusions, seed both seasons, implement scheduled updates, connect page and navigation, validate links and exports, then run tests and a production build.
