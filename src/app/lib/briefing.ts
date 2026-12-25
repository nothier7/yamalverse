import type { RecentMatchRow } from './queries/getRecentMatches';

type Result = Pick<RecentMatchRow, 'goals' | 'assists' | 'id' | 'date'>;

export function archiveBriefing(newestFirst: readonly Result[]) {
  const latest = newestFirst[0];
  if (!latest) return null;
  let goals = 0, assists = 0, games = 0, involved = 0;
  for (const match of newestFirst.slice(0, 5)) {
    if (match.goals == null || match.assists == null) break;
    games++;
    goals += match.goals;
    assists += match.assists;
    if (match.goals + match.assists > 0) involved++;
  }
  if (games < 2) return null;
  const period = `his last ${games} appearances`;
  const headline = involved === games
    ? `A goal or assist in each of ${period}`
    : involved ? `On the scoresheet or providing the assist in ${involved} of ${period}`
      : `No goal or assist in ${period}`;
  const detail = involved
    ? `Yamal scored ${goals} ${goals === 1 ? 'goal' : 'goals'} and provided ${assists} ${assists === 1 ? 'assist' : 'assists'} in that run.`
    : 'See how his minutes and ratings changed over those matches.';
  return { headline, detail, date: latest.date };
}
