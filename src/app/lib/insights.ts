import { knockoutStage } from './bigGames.ts';
import { stageLabel, type RecordMatch } from './competitionRecords.ts';
import { summarizeTeamMatches } from './teamStats.ts';

export const STORIES = [
  {
    slug: 'el-clasico',
    record: 'opponents/real-madrid',
    title: 'Does Lamine Yamal perform better against Real Madrid in finals?',
    section: 'El Clásico',
    deck: 'Compare his goals and assists per 90 with how often he actually contributes, and see how one cup final changes the picture.',
  },
  {
    slug: 'champions-league-knockouts',
    record: 'champions-league',
    title: 'Does Lamine Yamal score more often in Champions League knockouts?',
    section: 'Champions League',
    deck: 'Split goals from assists, adjust for minutes, then compare only seasons in which he played both phases.',
  },
  {
    slug: 'finals',
    record: 'finals',
    title: 'How often does Lamine Yamal score or assist in finals?',
    section: 'Barcelona & Spain',
    deck: 'A two-assist final counts twice in G+A but only once in the match log. Here’s how his contributions are spread across finals.',
  },
] as const;

export function finalsAnalysis(matches: readonly RecordMatch[]) {
  const known = matches.filter(match => match.goals !== null && match.assists !== null);
  const involved = known.filter(match => (match.goals ?? 0) > 0 || (match.assists ?? 0) > 0);
  const teams = ['Barcelona', 'Spain'].map(team => ({
    name: team, ...summarizeTeamMatches(matches.filter(match => match.team === team)),
  }));
  return { known: known.length, involved, teams };
}

function phase(name: string, rows: RecordMatch[]) {
  const totals = summarizeTeamMatches(rows);
  const rate = (value: number | null) => value === null || !totals.minutes ? null : value * 90 / totals.minutes;
  return { name, ...totals, scoring: rate(totals.goals), creating: rate(totals.assists) };
}

export function europeanAnalysis(matches: readonly RecordMatch[]) {
  const early = matches.filter(match => ['Group stage', 'League phase'].includes(stageLabel(match)));
  const late = matches.filter(match => knockoutStage(match) !== null);
  const earlySeasons = new Set(early.map(match => match.season));
  const common = new Set(late.flatMap(match => match.season && earlySeasons.has(match.season) ? [match.season] : []));
  const shared = (match: RecordMatch) => match.season !== null && common.has(match.season);
  const compare = (first: RecordMatch[], second: RecordMatch[]) => [
    phase('Group / league', first), phase('Knockouts', second),
  ] as const;
  return {
    all: compare(early, late),
    paired: compare(early.filter(shared), late.filter(shared)),
    seasons: [...common].sort(),
    excluded: matches.length - early.length - late.length,
  };
}
