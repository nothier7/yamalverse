import evidence from '../../../scripts/backfills/goalkeeper-fixtures.json' with { type: 'json' };
import type { KeeperProfile } from './goalkeeperProfiles.ts';
import { keeperReport, type KeeperReport } from './goalkeepers.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import { shotSource } from './shotMap.ts';

const meetings = new Map(evidence.reports.map(m => [m.id, m]));

export function keeperMeetings(report: KeeperReport) {
  const keeper = report.selected?.id;
  if (!keeper) return [];
  const groups = new Map<number, typeof report.visible>();
  for (const duel of report.visible) {
    const existing = groups.get(duel.match);
    if (existing) existing.push(duel);
    else groups.set(duel.match, [duel]);
  }
  return report.games.flatMap<{ game: MatchLogRow; duels: typeof report.visible; lineup: string | null }>(game => {
    const duels = groups.get(game.id) ?? [];
    if (duels.length) return [{ game, duels, lineup: null }];
    const entry = meetings.get(game.id);
    if (entry?.keeperId !== keeper) return [];
    const mapped = shotSource(game);
    if (!mapped?.shots || mapped.url !== entry.fotmob || entry.date !== mapped.date || entry.score !== mapped.score ||
        entry.opponent !== mapped.opponent || entry.minutes !== 90 || mapped.shots.length !== entry.attempts ||
        mapped.shots.some(s => s.isOnTarget && !s.isBlocked) || (game.goals !== null && game.goals !== 0)) return [];
    return [{ game, duels, lineup: entry.fotmob }];
  });
}

export function keeperRivalry(games: readonly MatchLogRow[], profile: KeeperProfile) {
  const report = keeperReport(games, new URLSearchParams({ keeper: String(profile.id) }));
  // The explorer drops a stale keeper filter; a named report must never show everybody instead.
  if (report.selected?.id !== profile.id) return null;
  const timeline = keeperMeetings(report);
  const conversion = report.summary.goals * 100 / report.summary.total;
  return { profile, report, conversion, timeline };
}

export type KeeperRivalry = NonNullable<ReturnType<typeof keeperRivalry>>;
