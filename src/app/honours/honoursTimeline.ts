import { knockoutStage } from '../lib/bigGames.ts';
import { COMPETITIONS, type RecordMatch } from '../lib/competitionRecords.ts';
import { validMatchId } from '../lib/matchArchive.ts';
import { summarizeTeamMatches, teamMatchesHref } from '../lib/teamStats.ts';
import type { Honour, HonourCategory, TeamHonour } from './honoursData';

export type HonourFilter = 'all' | HonourCategory;
export type HonourOccurrence = {
  honour: Honour;
  period: string;
  campaign: Campaign | null;
};

function performance({ id, date, opponent, result_score, goals, assists, minutes }: RecordMatch) {
  return { id, date, opponent, score: result_score, goals, assists, minutes };
}

function totals(rows: readonly RecordMatch[]) {
  const { appearances, goals, assists, minutes } = summarizeTeamMatches(rows);
  return { appearances, goals, assists, minutes };
}

type Performance = ReturnType<typeof performance>;
type Summary = ReturnType<typeof totals>;
type Campaign = { kind: 'unavailable' } | ({ totals: Summary; archive: string } & (
  | { kind: 'league'; latest: Performance[] }
  | { kind: 'cup'; knockout: Summary | null; rounds: (Performance & { stage: string })[]; final: Performance | null }
));

function buildCampaign(honour: TeamHonour, period: string, archive: readonly RecordMatch[]): Campaign {
  const competition = COMPETITIONS.find(item => item.name === honour.title);
  if (!competition) return { kind: 'unavailable' };
  const matches = archive.filter(match =>
    validMatchId(match.id) && match.team === honour.team && match.type === competition.type
    && match.competition === competition.key
    && (honour.team === 'Spain' ? String(match.year) : match.season) === period
  ).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
  if (!matches.length) return { kind: 'unavailable' };

  const summary = { totals: totals(matches), archive: teamMatchesHref(competition.type, period, competition.key) };
  if (competition.slug === 'la-liga') {
    return { ...summary, kind: 'league', latest: matches.slice(-3).map(performance) };
  }

  const knockout = matches.filter(match => knockoutStage(match) !== null);
  const rounds = knockout.flatMap(match => {
    const stage = knockoutStage(match);
    return stage && stage !== 'Final' ? [{ ...performance(match), stage }] : [];
  });
  const [winner, duplicate] = knockout.filter(match =>
    knockoutStage(match) === 'Final' && match.result_outcome?.toUpperCase() === 'W');
  return {
    ...summary, kind: 'cup', knockout: knockout.length ? totals(knockout) : null, rounds,
    final: winner && !duplicate ? performance(winner) : null,
  };
}

export function buildHonoursTimeline(
  honours: readonly Honour[],
  matches: readonly RecordMatch[],
  filter: HonourFilter = 'all',
) {
  const groups = new Map<number, HonourOccurrence[]>();
  for (const honour of honours) {
    if (filter !== 'all' && honour.category !== filter) continue;
    for (const period of new Set(honour.seasons)) {
      if (!/^\d{4}(?:\/\d{2})?$/.test(period)) continue;
      const year = Number(period.slice(0, 4)) + (period.includes('/') ? 1 : 0);
      const occurrence = { honour, period, campaign: honour.category === 'team' ? buildCampaign(honour, period, matches) : null };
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
