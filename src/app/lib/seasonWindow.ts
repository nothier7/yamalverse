import { formatMatchDate } from './matchSummary.ts';
import { getComparisonPace, MS_PER_DAY, shiftMatchYear, summarizeTeamMatches,
  type PaceMetric, type TeamComparison, type TeamStatsScope } from './teamStats.ts';

const iso = (time: number) => new Date(time).toISOString().slice(0, 10);
export type Pace = ReturnType<typeof getComparisonPace>;

export function chartMetric(key: string | null): PaceMetric {
  if (key === 'minutes' || key === 'goals' || key === 'assists') return key;
  return 'contributions';
}

function clip(full: TeamComparison, x: number): TeamComparison {
  const { first, second } = full;
  if (full.kind === 'appearances') return {
    kind: 'appearances', count: x,
    first: { ...first, matches: first.matches.slice(0, x) },
    second: { ...second, matches: second.matches.slice(0, x) },
  };
  const latest = Math.max(first.period.startYear, second.period.startYear);
  const firstCutoff = shiftMatchYear(iso(x), first.period.startYear - latest);
  const secondCutoff = shiftMatchYear(iso(x), second.period.startYear - latest);
  return {
    kind: 'date', firstCutoff, secondCutoff,
    first: { ...first, matches: first.matches.filter(row => row.date <= firstCutoff) },
    second: { ...second, matches: second.matches.filter(row => row.date <= secondCutoff) },
  };
}

export function seasonWindow(full: TeamComparison, metric: PaceMetric, through: string | null) {
  const pace = getComparisonPace(full, metric);
  const date = full.kind === 'date';
  const step = date ? MS_PER_DAY : 1;
  const min = pace.start + step;
  const raw = through && date ? Date.parse(through) : Number(through);
  const serialize = (x: number) => date ? iso(x) : String(x);
  const x = Number.isSafeInteger(raw) && raw >= min && raw <= pace.end && serialize(raw) === through ? raw : pace.end;
  const comparison = clip(full, x);
  const first = summarizeTeamMatches(comparison.first.matches);
  const second = summarizeTeamMatches(comparison.second.matches);
  const label = date ? 'Through ' + formatMatchDate(iso(x)) : 'First ' + x + (x === 1 ? ' appearance' : ' appearances');
  return { pace, min, step, x, metric, comparison, first, second, label, serialize };
}

export type SeasonWindow = ReturnType<typeof seasonWindow>;

export function comparisonLink(scope: TeamStatsScope, window: SeasonWindow) {
  const { comparison: c, metric, x, serialize } = window;
  const club = scope === 'Club';
  const params = new URLSearchParams({
    view: 'compare', [club ? 'season' : 'year']: c.first.period.label, against: c.second.period.label,
    align: c.kind, metric, through: serialize(x),
  });
  return { path: club ? '/club' : '/international', params };
}

export function paceScale(pace: Pace) {
  const peak = Math.max(pace.first.at(-1)?.value ?? 0, pace.second.at(-1)?.value ?? 0);
  const order = Math.max(1, 10 ** Math.floor(Math.log10(Math.max(peak / 4, 1))));
  const step = [1, 2, 2.5, 3, 4, 5, 6, 8, 10].map(n => n * order)
    .find(n => Number.isInteger(n) && 4 * n >= peak) ?? order * 10;
  const count = Math.max(1, Math.ceil(peak / step));
  return { limit: step * count, ticks: Array.from({ length: count + 1 }, (_, i) => step * i) };
}
