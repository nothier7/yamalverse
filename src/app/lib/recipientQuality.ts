import type { ChanceCreationReport } from './chanceCreation.ts';
import type { RecipientShot } from './recipientShots.ts';

export const qualityWindow = 10;
type Fixture = ChanceCreationReport['timeline'][number];
type Model = NonNullable<RecipientShot['model']>;
type Scope = { timeline: readonly Fixture[]; shots: readonly RecipientShot[] };
type Match = { fixture: Fixture; shots: number; goals: number; xg: number };

function totals(matches: Match[]) {
  let shots = 0, goals = 0, xg = 0;
  for (const m of matches) {
    shots += m.shots;
    goals += m.goals;
    xg += m.xg;
  }
  const clean = (n: number) => Number(n.toFixed(12));
  return { games: matches.length, shots, goals, xg: clean(xg), perShot: shots ? clean(xg / shots) : null,
    difference: clean(goals - xg) };
}

function groupFor(model: Model, matches: Match[]) {
  matches.sort((a, b) => a.fixture.date.localeCompare(b.fixture.date) || a.fixture.id - b.fixture.id);
  const periods = new Map<string, Match[]>();
  for (const match of matches) {
    const { team, season, date } = match.fixture;
    const label = team === 'Spain' ? date.slice(0, 4) : season?.replace('-', '/') ?? '—';
    const list = periods.get(label) ?? [];
    list.push(match);
    periods.set(label, list);
  }
  // No partial opening windows. Short selections switch to per-match totals.
  const window = matches.length < qualityWindow ? 1 : qualityWindow;
  const series = matches.slice(window - 1).map(({ fixture }, index) => ({
    ...totals(matches.slice(index, index + window)), start: matches[index].fixture.date,
    end: fixture.date, opponent: fixture.opponent, id: fixture.id,
  }));
  return {
    model, ...totals(matches), window, series,
    periods: Array.from(periods, ([label, games]) => ({ label, team: games[0].fixture.team, ...totals(games) }))
      .sort((a, b) => a.team.localeCompare(b.team) || b.label.localeCompare(a.label)),
  };
}

export type QualityGroup = ReturnType<typeof groupFor>;
export type QualityPoint = QualityGroup['series'][number];

export function summarizeRecipientQuality({ shots, timeline }: Scope) {
  const byId = new Map<number, RecipientShot[]>();
  for (const shot of shots) {
    const list = byId.get(shot.match) ?? [];
    list.push(shot);
    byId.set(shot.match, list);
  }
  const buckets = new Map<Model, Match[]>();
  let excluded = 0;
  for (const fixture of timeline) {
    const { id, model, gap } = fixture;
    const attempts = byId.get(id) ?? [];
    let xg = 0, goals = 0;
    // One unknown attempt invalidates the whole appearance. Otherwise missing
    // xG would silently reduce the total and overstate finishing performance.
    for (const attempt of attempts) {
      if (attempt.model !== model || attempt.xg === null || !(attempt.xg >= 0 && attempt.xg <= 1)) {
        xg = NaN;
        break;
      }
      xg += attempt.xg;
      goals += Number(attempt.outcome === 'goals');
    }
    if (!model || gap || !Number.isFinite(xg)) {
      excluded++;
      continue;
    }
    const matches = buckets.get(model) ?? [];
    matches.push({ fixture, xg, goals, shots: attempts.length });
    buckets.set(model, matches);
  }
  const groups = Array.from(buckets, ([model, matches]) => groupFor(model, matches))
    .sort((a, b) => b.shots - a.shots || b.games - a.games || a.model.localeCompare(b.model));
  return { groups, excluded };
}

export function recipientQualityCard(report: Scope) {
  const { groups, excluded } = summarizeRecipientQuality(report);
  const [group, second] = groups;
  return group?.shots ? { group, omitted: second?.model, excluded } : null;
}

export function qualityPlot(series: QualityPoint[], width: number, height: number) {
  const peak = Math.max(0, ...series.map(p => Math.max(p.goals, p.xg)));
  const ceiling = [0.2, 0.5, 1, 2, 4, 6, 8, 10].find(tick => peak <= tick) ?? Math.ceil(peak / 4) * 4;
  const round = (n: number) => Math.round(n * 10) / 10;
  const x = (i: number) => series.length < 2 ? width / 2 : round(i * width / (series.length - 1));
  const y = (n: number) => round(height * (1 - n / ceiling));
  const path = (key: 'goals' | 'xg') =>
    series.map((p, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(p[key])).join('');
  return { x, y, ceiling, goals: path('goals'), xg: path('xg') };
}
