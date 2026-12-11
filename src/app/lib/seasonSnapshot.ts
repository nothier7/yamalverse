import type { MatchLogRow } from './queries/getMatchLog';
import { compareTeamPeriods, getTeamPeriods, summarizeTeamMatches, type TeamPeriod, type TeamStatsMatch } from './teamStats.ts';

type SnapshotMatch = TeamStatsMatch & Pick<MatchLogRow, 'type'>;

function compareContributions(period: TeamPeriod, previous?: TeamPeriod) {
  if (!previous || period.startYear !== previous.startYear + 1) return null;
  const sample = compareTeamPeriods(period, previous, 'appearances');
  if (sample?.kind !== 'appearances') return null;
  const currentGA = summarizeTeamMatches(sample.first.matches).contributions;
  const previousGA = summarizeTeamMatches(sample.second.matches).contributions;
  if (currentGA === null || previousGA === null) return null;
  return { previousLabel: previous.label, count: sample.count, currentGA, previousGA };
}

function snapshotsForTeam(matches: readonly SnapshotMatch[]) {
  return (['season', 'year'] as const).flatMap((axis) => {
    const periods = getTeamPeriods(matches, axis === 'season' ? 'Club' : 'International');
    return periods.map((period, index) => ({
      axis,
      label: period.label,
      snapshot: {
        totals: summarizeTeamMatches(period.matches),
        comparison: compareContributions(period, periods[index + 1]),
      },
    }));
  });
}

export function buildSnapshots(matches: readonly SnapshotMatch[]) {
  const club = snapshotsForTeam(matches.filter(({ type }) => type === 'Club'));
  const spain = snapshotsForTeam(matches.filter(({ type }) => type === 'International'));
  return snapshotsForTeam(matches).map(({ axis, label, snapshot }) => ({
    axis,
    label,
    teams: {
      all: snapshot,
      Club: club.find((period) => period.label === label)?.snapshot ?? null,
      International: spain.find((period) => period.label === label)?.snapshot ?? null,
    },
  }));
}

export type SnapshotPeriod = ReturnType<typeof buildSnapshots>[number];
