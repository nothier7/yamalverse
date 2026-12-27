import type { MatchLogRow } from './queries/getMatchLog';

export type AwardFixture = Pick<MatchLogRow, 'id' | 'date' | 'team' | 'opponent' | 'competition' | 'result_score'>
  & { motm: boolean | null };

// Both reports explicitly identify WhoScored's player of the match. Do not
// infer an award from a rating, another provider or an official tournament MVP.
export const otherWinners = [
  { id: 133, date: '2023-09-08', score: '7-1', winner: 'Álvaro Morata', uefaId: 2036382,
    url: 'https://sportline.ge/index.php/?newsid=8768' },
  { id: 149, date: '2023-11-19', score: '3-1', winner: 'Ferran Torres', uefaId: 2036497,
    url: 'https://www.crystalsport.ge/news/58902-sakartvelo---espaneti--rogoria-pekhburtelebis-shepasebebi' },
] as const;

export function matchAward(row: AwardFixture) {
  if (row.motm !== null) return row.motm;
  if (row.team !== 'Spain' || row.opponent !== 'Georgia' || row.competition !== 'UEFA Euro Qualifying') return null;
  const report = otherWinners.find(r => r.id === row.id);
  return report && row.date === report.date && row.result_score?.replace('–', '-') === report.score ? false : null;
}
