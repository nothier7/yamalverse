import { matchScope, type MatchScope } from './matchArchive.ts';
import { getOpponentPeriods } from './opponents.ts';
import { getProgressionOptions } from './progression.ts';
import type { MatchLogRow } from './queries/getMatchLog';

export type ReportFilters = { scope: MatchScope; period: string | null; competition: string };

export function reportParams({ scope, period, competition }: ReportFilters) {
  const params = new URLSearchParams();
  if (scope !== 'all') params.set('team', scope.toLowerCase());
  if (period) params.set('period', period);
  if (competition) params.set('competition', competition);
  return params;
}

function periodKey(row: MatchLogRow) {
  if (row.type === 'Club' && row.season) return 'season:' + row.season;
  if (row.type === 'International' && row.year) return 'year:' + row.year;
  return null;
}

export function reportScope<T extends MatchLogRow>(rows: readonly T[], params: URLSearchParams) {
  const requested = matchScope(params.get('team'));
  const period = rows.find(row => (requested === 'all' || row.type === requested)
    && params.has('period') && periodKey(row) === params.get('period'));
  const scope = period?.type ?? requested;
  const team = scope === 'all' ? rows : rows.filter(row => row.type === scope);
  const selectedPeriod = period ? periodKey(period) : null;
  const pool = selectedPeriod ? team.filter(row => periodKey(row) === selectedPeriod) : team;
  const { competitions } = getProgressionOptions(pool);
  const competition = competitions.find(name => name === params.get('competition')) ?? '';
  const filters = { scope, period: selectedPeriod, competition };
  const matchesCompetition = (row: MatchLogRow) => !competition || row.competition === competition;
  const games = pool.filter(matchesCompetition).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  const seasonPool = team.filter(matchesCompetition);
  const { seasons, years } = getOpponentPeriods(seasonPool, scope);
  const series = [
    ...seasons.map(label => ({ id: 'season:' + label, label, scope: 'Club' as const })),
    ...years.map(year => ({ id: 'year:' + year, label: String(year), scope: 'International' as const })),
  ].map(segment => ({
    ...segment, rows: seasonPool.filter(row => periodKey(row) === segment.id),
  }));
  return { filters, games, competitions, series };
}
