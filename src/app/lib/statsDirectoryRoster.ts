import recipients from '../../../scripts/backfills/assist-recipients.json' with { type: 'json' };
import details from '../../../scripts/backfills/fotmob-shot-detail.json' with { type: 'json' };
import scores from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { spellings, toPartner } from './goalCombinations.ts';
import { profileForOpponent } from './opponents.ts';
import { postMatch } from './postMatch.ts';
import type { DirectoryRoster } from './statsDirectory';

// Server entry points pass only the names and filter IDs to the search UI.
const partners = new Map<string, string>();
for (const row of [...details.reports, ...postMatch.detail]) {
  for (const { assistPlayerId, assistName } of row.goals) {
    if (assistPlayerId && assistName) partners.set(String(assistPlayerId), spellings.get(assistPlayerId) ?? assistName);
  }
}
for (const row of [...recipients.reports, ...postMatch.recipients]) {
  for (const { playerId, name } of row.goals) {
    const key = toPartner.get(playerId) ?? 'espn-' + playerId;
    if (!partners.has(key)) partners.set(key, name);
  }
}
const opponents = new Set<string>();
for (const row of [...scores.reports, ...postMatch.sequence]) {
  if (!profileForOpponent(row.opponent, row.team === 'Spain' ? 'International' : 'Club')) opponents.add(row.opponent);
}

export const directoryRoster: DirectoryRoster = {
  opponents: [...opponents].sort(),
  partners: [...partners].sort((a, b) => a[1].localeCompare(b[1], 'en')),
};
