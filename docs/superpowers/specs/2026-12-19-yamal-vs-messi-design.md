# Yamal vs Messi

One route, /yamal-vs-messi, answers two different questions. Same age cuts both careers off at the same completed years and days, inclusive, anchored to Yamal's latest archived appearance rather than today. Same games takes the first N appearances after filtering. Default to the full senior career; also support Barcelona-only and national-team-only. Include senior internationals (including friendlies), never club friendlies, reserves, Olympics or youth games.

Visual thesis: a navy football score sheet, gold Yamal and sky-blue Messi, simple site typography and one dominant cumulative chart. Show a two-player comparison, then the milestone matches behind it, source notes and a way to share or inspect the archive. Interaction: move a keyboard-accessible timeline to redraw both totals, jump to birthdays or game numbers, and switch between goals, assists and contributions. Retain the chosen filter, cutoff and metric in a shareable URL. Keep visual transitions restrained.

Use the existing Yamal log, plus a checked, attributed subset of Raul Coelho's open Messi match archive covering 2004–2011. Store no user credentials or duplicate Yamal data. Avoid live third-party dependencies. Limit to overlapping coverage, label partial data and show a dash for unavailable rates. Different providers can award assists and round minutes differently. No rating or dribble comparisons without equivalent coverage.

Plan: verify the historical log and include attribution, test the cutoff and cumulative logic, implement the responsive chart and sharing, add navigation and metadata, then check the actual desktop and mobile page, test suite, lint, types and build. No changes to production data.
