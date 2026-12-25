import { knockoutStage } from './bigGames.ts';
import { recordSummary, type RecordMatch } from './competitionRecords.ts';
import type { Locale } from './locale.ts';
import type { HeadToHead } from './headToHead';
import { summarizeTeamMatches } from './teamStats.ts';

export const CLASICO_FILTERS = ['All', 'La Liga', 'Finals'] as const;
export type ClasicoFilter = typeof CLASICO_FILTERS[number];

export function clasicoMatches(matches: readonly RecordMatch[], filter: ClasicoFilter) {
  switch (filter) {
    case 'All': return matches;
    case 'La Liga': return matches.filter(match => match.competition === 'La Liga');
    case 'Finals': return matches.filter(match => knockoutStage(match) === 'Final');
  }
}

function sample(matches: readonly RecordMatch[], name: Exclude<ClasicoFilter, 'All'>) {
  const rows = clasicoMatches(matches, name);
  const known = rows.filter(row => row.goals !== null && row.assists !== null);
  const involved = known.filter(row => (row.goals ?? 0) + (row.assists ?? 0) > 0);
  return { name, ...recordSummary(rows), known: known.length, involved };
}

export function clasicoAnalysis(matches: readonly RecordMatch[]) {
  const league = sample(matches, 'La Liga');
  const finals = sample(matches, 'Finals');
  const contributions = (row: RecordMatch) => (row.goals ?? 0) + (row.assists ?? 0);
  const standout = finals.involved.slice().sort((a, b) => contributions(b) - contributions(a))[0];
  const without = standout && finals.totals.per90 !== null
    ? summarizeTeamMatches(clasicoMatches(matches, 'Finals').filter(match => match.id !== standout.id))
    : null;
  return { league, finals, standout, without,
    other: matches.length - league.totals.appearances - finals.totals.appearances };
}

export function clasicoMilestones({ matches, rated }: HeadToHead, locale: Locale = 'en') {
  const es = locale === 'es';
  const rows: { label: string; match: RecordMatch }[] = [];
  function add(label: string, match: RecordMatch | undefined) {
    if (match) rows.push({ label, match });
  }
  add(es ? 'Debut en el Clásico' : 'Clásico debut', matches.at(-1));
  add(es ? 'Primer gol' : 'First goal', matches.findLast(match => (match.goals ?? 0) > 0));
  add(es ? 'Primera asistencia' : 'First assist', matches.findLast(match => (match.assists ?? 0) > 0));

  if (rated.length >= 2) {
    const highest = rated[0].rating;
    const lowest = rated[rated.length - 1].rating;
    const extremes = new Map([[highest, es ? 'Mejor valoración' : 'Highest rating'], [lowest, es ? 'Peor valoración' : 'Lowest rating']]);
    if (highest === lowest) extremes.set(highest, es ? 'Misma valoración' : 'Equal rating');
    for (const [rating, label] of extremes) {
      const ties = rated.filter(entry => entry.rating === rating);
      for (const { match } of ties) add(ties.length > 1 ? label + (es ? ' (empate)' : ' (tie)') : label, match);
    }
  }
  return rows;
}
