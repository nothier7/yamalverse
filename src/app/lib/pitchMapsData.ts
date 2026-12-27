import defending from '../../../scripts/backfills/uefa-defending.json' with { type: 'json' };
import type { MatchLogRow } from './queries/getMatchLog';
import { uefaReport } from './uefa.ts';

type Fixture = Pick<MatchLogRow, 'date' | 'id' | 'team' | 'opponent' | 'result_score' | 'competition' | 'season'>;
const byId = new Map(defending.map(row => [row.id, row]));

function locations(row: typeof defending[number]['recoveries']) {
  const { total, own_half, opposition_half, zones } = row;
  if (own_half === undefined || opposition_half === undefined || own_half + opposition_half !== total) return null;
  // A verified 0+0 split means every zone had zero events. Totals-only reports do not qualify.
  if (!zones) return total === 0 ? Array<number>(18).fill(0) : null;
  if (zones.length !== 18 || zones.some(n => !Number.isSafeInteger(n) || n < 0)) return null;
  const own = zones.reduce((n, v, i) => n + (i % 6 < 3 ? v : 0), 0);
  return own === own_half && zones.reduce((n, v) => n + v, 0) === total ? zones : null;
}

export function pitchGames(fixtures: readonly Fixture[]) {
  return fixtures.flatMap(fixture => {
    const match = uefaReport(fixture);
    const report = byId.get(fixture.id);
    if (!match || !report || match.url !== report.url || report.player_id !== '250176450' ||
        report.team_id !== (match.team === 'Barcelona' ? '50080' : '122')) return [];
    const { id, team, date, competition, opponent, score, url } = match;
    return [{
      id, team, date, competition, opponent, score, url, season: fixture.season,
      recoveries: { total: report.recoveries.total, zones: locations(report.recoveries) },
      losses: { total: report.losses.total, zones: locations(report.losses) },
    }];
  }).sort((a,b) => a.date.localeCompare(b.date) || a.id - b.id);
}

export type PitchGame = ReturnType<typeof pitchGames>[number];
