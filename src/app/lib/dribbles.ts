import type { MatchLogRow } from './queries/getMatchLog';

export type DribbleMatch = Pick<MatchLogRow,
  'id' | 'date' | 'team' | 'type' | 'opponent' | 'competition' | 'season' | 'year'
  | 'result_score' | 'minutes' | 'take_ons_successful' | 'take_ons_attempted'
>;

function recordedTakeOns({ take_ons_successful: completed, take_ons_attempted: attempted }: DribbleMatch) {
  if (completed === null || attempted === null
    || !Number.isInteger(completed) || !Number.isInteger(attempted)
    || completed < 0 || attempted < completed) return null;
  return { completed, attempted };
}

export function summarizeDribbles(matches: readonly DribbleMatch[]) {
  let recorded = 0;
  let withMinutes = 0;
  let completed = 0;
  let attempted = 0;
  let minutes = 0;
  let timedCompletions = 0;
  for (const match of matches) {
    const counts = recordedTakeOns(match);
    if (!counts) continue;
    recorded++;
    completed += counts.completed;
    attempted += counts.attempted;
    if (match.minutes !== null && Number.isFinite(match.minutes) && match.minutes > 0) {
      withMinutes++;
      minutes += match.minutes;
      timedCompletions += counts.completed;
    }
  }
  return {
    recorded,
    withMinutes,
    completed: recorded ? completed : null,
    attempted: recorded ? attempted : null,
    successRate: attempted ? completed / attempted : null,
    per90: minutes ? timedCompletions * 90 / minutes : null,
  };
}

export function dribblesByCompetition(matches: readonly DribbleMatch[]) {
  const groups = new Map<string | null, DribbleMatch[]>();
  for (const match of matches) {
    const rows = groups.get(match.competition);
    if (rows) rows.push(match);
    else groups.set(match.competition, [match]);
  }
  return [...groups].map(([competition, rows]) => ({ competition, ...summarizeDribbles(rows) }))
    .sort((a, b) => (b.completed ?? -1) - (a.completed ?? -1)
      || (a.competition ?? '').localeCompare(b.competition ?? ''));
}

export function rankDribblingMatches(matches: readonly DribbleMatch[]) {
  const ranked = matches.flatMap((match) => {
    const counts = recordedTakeOns(match);
    return counts && counts.attempted > 0 ? [{ match, ...counts }] : [];
  }).sort((a, b) => b.completed - a.completed
    || b.match.date.localeCompare(a.match.date) || b.match.id - a.match.id);
  let rank = 0;
  return ranked.map((row, index) => {
    if (row.completed !== ranked[index - 1]?.completed) rank = index + 1;
    return { ...row, rank };
  });
}
