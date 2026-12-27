import { readMatchRating, readMatchScore } from './matchSummary.ts';
import { matchAward } from './awardEvidence.ts';
import type { MatchLogRow } from './queries/getMatchLog';

export type ArchiveRow = Pick<MatchLogRow, 'id' | 'team' | 'opponent' | 'date' | 'year' | 'type' | 'competition'
  | 'rating' | 'minutes' | 'goals' | 'assists' | 'result_score' | 'result_outcome' | 'take_ons_successful' | 'take_ons_attempted'>
  & { motm: boolean | null; advanced_stats_source_url: string | null };

export const ARCHIVE_FIELDS = 'id,team,opponent,date,year,type,competition,rating,minutes,goals,assists,result_score,result_outcome,take_ons_successful,take_ons_attempted,motm,advanced_stats_source_url';

export function archiveHealth(rows: readonly ArchiveRow[]) {
  const issues: { id: number; reason: string }[] = [];
  const fixtures = new Set<string>();
  let rated = 0, advanced = 0, awards = 0, scoring = 0, dribbling = 0;
  let latest: ArchiveRow | null = null;
  for (const row of rows) {
    const { id, date, goals, assists, minutes, team, type, take_ons_attempted: attempts, take_ons_successful: completed } = row;
    const flag = (reason: string) => issues.push({ id, reason });
    if (!latest || date > latest.date) latest = row;
    const key = [team, date].join(':');
    if (fixtures.has(key)) flag('Possible duplicate team/date');
    fixtures.add(key);
    if (!row.opponent || !row.competition || !((type === 'Club' && team === 'Barcelona')
      || (type === 'International' && team === 'Spain'))) flag('Fixture identity');
    if (!date || Number(date.slice(0, 4)) !== row.year) flag('Calendar year');
    if (minutes === null || !Number.isInteger(minutes) || minutes < 0 || minutes > 130) flag('Minutes');
    if ([goals, assists, attempts, completed].some(n => n !== null && (!Number.isInteger(n) || n < 0))) flag('Invalid stat count');
    const score = readMatchScore(row.result_score);
    if (!score || !['W', 'D', 'L'].includes(row.result_outcome ?? '')) flag('Missing score or outcome');
    else {
      if (score.teamScore !== score.opponentScore && row.result_outcome !== (score.teamScore > score.opponentScore ? 'W' : 'L')) flag('Team-first score conflicts with outcome');
      if ((goals ?? 0) + (assists ?? 0) > score.teamScore) flag('Contributions exceed team goals');
    }
    if (goals != null && assists != null && minutes != null) scoring++;
    if (attempts != null && completed != null) {
      if (completed < 0 || completed > attempts) flag('Invalid take-ons');
      else dribbling++;
    }
    if (row.rating != null) {
      if (readMatchRating(row.rating) === null) flag('Invalid rating');
      else rated++;
    }
    if (matchAward(row) != null) awards++;
    if (row.advanced_stats_source_url) advanced++;
  }
  return { appearances: rows.length, latest, rated, advanced, awards, scoring, dribbling, issues };
}
