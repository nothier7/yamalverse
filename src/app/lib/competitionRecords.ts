import { knockoutStage, summarizeBigGameRatings } from './bigGames.ts';
import { getMatchOutcome } from './matchSummary.ts';
import { competitionLabel } from './progression.ts';
import type { MatchLogRow } from './queries/getMatchLog';
import { summarizeTeamMatches } from './teamStats.ts';

export const COMPETITIONS = [
  { slug: 'champions-league', key: 'Champions Lg', name: 'Champions League', type: 'Club' },
  { slug: 'la-liga', key: 'La Liga', name: 'La Liga', type: 'Club' },
  { slug: 'copa-del-rey', key: 'Copa del Rey', name: 'Copa del Rey', type: 'Club' },
  { slug: 'spanish-super-cup', key: 'Supercopa de Espana', name: 'Spanish Super Cup', type: 'Club' },
  { slug: 'world-cup', key: 'FIFA World Cup', name: 'FIFA World Cup', type: 'International' },
  { slug: 'euros', key: 'UEFA Euro', name: 'UEFA EURO', type: 'International' },
  { slug: 'nations-league', key: 'UEFA Nations League', name: 'UEFA Nations League', type: 'International' },
] as const;

export const RECORDS = [
  { slug: 'finals', name: 'Finals' },
  { slug: 'knockouts', name: 'Knockout games' },
  ...COMPETITIONS,
] as const;
export type RecordPage = typeof RECORDS[number];
export type RecordMatch = Pick<MatchLogRow, 'id' | 'date' | 'team' | 'type' | 'opponent' | 'result_outcome'
  | 'result_score' | 'season' | 'year' | 'competition' | 'round' | 'minutes' | 'goals' | 'assists' | 'rating'>;

export function recordMatches(page: RecordPage, archive: readonly RecordMatch[]) {
  return archive.filter(match => {
    if ('key' in page) return page.key === match.competition && page.type === match.type;
    const stage = knockoutStage(match);
    return page.slug === 'finals' ? stage === 'Final' : stage !== null;
  }).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
}

export function recordSummary(matches: readonly RecordMatch[]) {
  const results = { wins: 0, draws: 0, losses: 0, unknown: 0 };
  for (const match of matches) {
    switch (getMatchOutcome(match.result_outcome)?.code) {
      case 'W': results.wins++; break;
      case 'D': results.draws++; break;
      case 'L': results.losses++; break;
      default: results.unknown++;
    }
  }
  return { totals: summarizeTeamMatches(matches), ratings: summarizeBigGameRatings(matches), results };
}

const stages = ['First round', 'Second round', 'Third round', 'Fourth round', 'Fifth round', 'Sixth round',
  'Round of 128', 'Round of 64', 'Play-off', 'Round of 32', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'];

export function stageLabel(match: RecordMatch) {
  const stage = knockoutStage(match);
  if (stage) return stage;
  const label = match.round?.trim();
  if (/^league phase$/i.test(label ?? '')) return 'League phase';
  if (/^group stage$/i.test(label ?? '')) return 'Group stage';
  return label || 'Unspecified round';
}

export type Split = 'Stage' | 'Competition' | 'Season' | 'Year' | 'Team';
export function recordSplits(page: RecordPage): Split[] {
  if (page.slug === 'finals') return ['Team', 'Competition'];
  if (page.slug === 'knockouts') return ['Stage', 'Competition', 'Team'];
  const period = page.type === 'Club' ? 'Season' : 'Year';
  if (page.slug === 'la-liga') return [period];
  return page.type === 'Club' ? [period, 'Stage'] : ['Stage', period];
}

export function splitLabel(match: RecordMatch, split: Split) {
  switch (split) {
    case 'Stage': return stageLabel(match);
    case 'Season': return match.season || 'Unspecified season';
    case 'Year': return match.year?.toString() ?? 'Unspecified year';
    case 'Team': return match.team || 'Unknown team';
    case 'Competition': return match.competition ? competitionLabel(match.competition) : 'Unknown competition';
  }
}

export function splitRecords(matches: readonly RecordMatch[], split: Split) {
  const groups = new Map<string, RecordMatch[]>();
  for (const match of matches) {
    const label = splitLabel(match, split);
    const group = groups.get(label);
    if (group) group.push(match);
    else groups.set(label, [match]);
  }
  return [...groups].map(([label, rows]) => ({ label, rows, ...summarizeTeamMatches(rows) }))
    .sort((a, b) => {
      if (split === 'Stage') return stages.indexOf(a.label) - stages.indexOf(b.label) || a.label.localeCompare(b.label);
      if (split === 'Season' || split === 'Year') return b.label.localeCompare(a.label);
      return b.appearances - a.appearances || a.label.localeCompare(b.label);
    });
}

export function scoringLine({ goals, assists, appearances }: ReturnType<typeof summarizeTeamMatches>) {
  const apps = `${appearances} ${appearances === 1 ? 'appearance' : 'appearances'}`;
  if (goals === null || assists === null) return apps;
  return `${goals} ${goals === 1 ? 'goal' : 'goals'} and ${assists} ${assists === 1 ? 'assist' : 'assists'} in ${apps}`;
}
