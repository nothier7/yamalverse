# Add advanced stats to a match

Save the base match first. Use the existing match ID when you add advanced stats. The enrichment command checks the date, team, opponent, competition, and score before attaching stats. It never inserts matches or overwrites an existing set of advanced stats.

The schema migration adds optional chance creation, duels, fouls drawn, penalties won, and crossing stats. The separate pilot migration fills only verified fields for four existing matches and links each row to Sofascore. A missing value stays `NULL`. Use zero only if the source reports zero.

Create `match-stats.json` with verified figures and an exact source link. For example:

```json
{
	"id": 331,
	"date": "2026-10-13",
	"team": "Barcelona",
	"opponent": "Galatasaray",
	"competition": "Champions Lg",
	"score": "4-1",
	"source": "https://www.sofascore.com/news/galatasaray-1-4-barcelona-yamal-leads-dominant-win",
	"stats": { "key_passes": 6, "big_chances_created": 3 }
}
```

Run a dry run with Node.js 22 or later:

```sh
node --experimental-strip-types --env-file=.env scripts/enrich-yamal-match.mjs < match-stats.json
```

Confirm the fixture and proposed stats, then add `--write` to the command. The command reads back the saved numbers using the public read key. It needs the server-side Supabase key only to save. If the source lists duels won but not the total, supply `duels_won` alone. Do not calculate the total from rounded percentages.

Use `fouls_drawn` for fouls won and `penalties_won` for penalties the player drew, regardless of who took the kick. For Sofascore's “Crosses (accurate)” display, record the number outside parentheses as `crosses_attempted` and the number inside as `crosses_completed`.

## Supplement an existing match

`node --env-file=.env scripts/apply-reviewed-corrections.mjs --supplemental` preflights reviewed additions separately from corrections. It requires two matching reports and an existing primary stat source. Each entry groups only fields supported by the same two reports. A match can have several entries, but no field can be repeated.

With `--write`, only missing big chances created, key passes, fouls drawn, duel counts, paired crosses and verified penalties won can be filled. Event reports support positive penalty counts only. Zeroes require an explicit, reviewed PKwon cell in [the historical ledger](../scripts/backfills/penalties-won.mjs), with all appearances and positive counts reconciled against the same competition and season. An omitted penalty event does not count as zero.

For crosses, include both StatMuse queries (completed and attempted) for the same competition and fixture date, alongside the other publisher’s report. Verify duel wins and attempts together; if wins are already recorded, put that exact value under `check.duels_won` and only attempts under `stats`. Every update is conditional on fixture identity, existing evidence, dependencies and null target fields. The script reads back the saved values publicly. After an interruption rerun without `--write` to see remaining fixtures and fields. Run `npm run audit:archive` after applying.
