import type { Honour, HonourCategory, TeamHonour } from './honoursData';
import type { MatchLogRow } from '../lib/queries/getMatchLog';

export type HonourFinal = Pick<MatchLogRow, 'id' | 'team' | 'competition' | 'season' | 'year' | 'result_outcome'> & {
  round: string | null;
};
export type HonourFilter = 'all' | HonourCategory;
export type HonourOccurrence = {
  honour: Honour;
  period: string;
  finalId: number | null;
};

const MATCH_COMPETITIONS = new Map([
  ['FIFA World Cup', 'FIFA World Cup'],
  ['UEFA EURO', 'UEFA Euro'],
  ['Copa del Rey', 'Copa del Rey'],
  ['Spanish Super Cup', 'Supercopa de Espana'],
]);

function winningFinal(honour: TeamHonour, period: string, finals: readonly HonourFinal[]) {
  const competition = MATCH_COMPETITIONS.get(honour.title);
  if (!competition) return null;
  const [only, duplicate] = finals.filter((match) =>
    match.team === honour.team
    && match.competition === competition
    && (honour.team === 'Spain' ? String(match.year) : match.season) === period
    && match.round?.toLowerCase() === 'final'
    && match.result_outcome?.toUpperCase() === 'W');
  return only && !duplicate ? only.id : null;
}

export function buildHonoursTimeline(
  honours: readonly Honour[],
  finals: readonly HonourFinal[],
  filter: HonourFilter = 'all',
) {
  const groups = new Map<number, HonourOccurrence[]>();
  for (const honour of honours) {
    if (filter !== 'all' && honour.category !== filter) continue;
    for (const period of new Set(honour.seasons)) {
      if (!/^\d{4}(?:\/\d{2})?$/.test(period)) continue;
      const year = Number(period.slice(0, 4)) + (period.includes('/') ? 1 : 0);
      const occurrence = { honour, period, finalId: honour.category === 'team' ? winningFinal(honour, period, finals) : null };
      const group = groups.get(year);
      if (group) group.push(occurrence);
      else groups.set(year, [occurrence]);
    }
  }
  return [...groups].sort(([a], [b]) => b - a).map(([year, entries]) => ({
    year,
    entries: entries.sort((a, b) => Number(b.honour.category === 'team') - Number(a.honour.category === 'team')),
  }));
}
