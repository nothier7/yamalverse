import type { RecordMatch } from './competitionRecords';
import { summarizeTeamMatches } from './teamStats.ts';

type PeriodFields = Pick<RecordMatch, 'type' | 'season' | 'year'>;
type SeasonPeriod = { slug: string; label: string } & (
  | { scope: 'Club'; team: 'Barcelona' }
  | { scope: 'International'; team: 'Spain' }
);

function periodFor({ type, season, year }: PeriodFields): SeasonPeriod | null {
  if (type === 'International' && year !== null && /^\d{4}$/.test(String(year))) {
    return { scope: type, team: 'Spain', label: String(year), slug: `spain-${year}` };
  }
  if (type !== 'Club' || !season || !/^\d{4}\/\d{2}$/.test(season)) return null;
  const start = Number(season.slice(0, 4));
  if (season.slice(-2) !== String(start + 1).slice(-2)) return null;
  return { scope: type, team: 'Barcelona', label: season, slug: season.replace('/', '-') };
}

export function seasonSlug(match: PeriodFields) {
  return periodFor(match)?.slug ?? null;
}

type SeasonGroup = SeasonPeriod & { matches: RecordMatch[] };

export function buildSeasonArchive(rows: readonly RecordMatch[]) {
  const groups = new Map<string, SeasonGroup>();
  for (const row of rows) {
    const period = periodFor(row);
    if (!period || row.team !== period.team) continue;
    const group = groups.get(period.slug);
    if (group) group.matches.push(row);
    else groups.set(period.slug, { ...period, matches: [row] });
  }

  return [...groups.values()]
    .sort((a, b) => a.scope.localeCompare(b.scope) || b.label.localeCompare(a.label))
    .map(({ matches, ...period }) => ({
      ...period,
      matches: matches.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id),
      totals: summarizeTeamMatches(matches),
    }));
}

export type ArchiveSeason = ReturnType<typeof buildSeasonArchive>[number];
