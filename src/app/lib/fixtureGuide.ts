import type { Fixture, FixtureEvent } from './matchday';
import type { MatchLogRow } from './queries/getMatchLog';
import { getMatchOutcome, readMatchScore } from './matchSummary.ts';
import { validMatchId } from './matchArchive.ts';
import { normalizeOpponentName, opponentSearchNames } from './opponents.ts';
import { buildMilestoneCountdown } from './milestoneCountdown.ts';

const clubNames = new Map([
  ['alaves', 'Deportivo Alaves'], ['racing santander', 'R. Racing Club'],
  ['borussia dortmund', 'Dortmund'], ['inter milan', 'Inter'], ['newcastle united', 'Newcastle'],
]);

function headToHead(fixture: Fixture, matches: MatchLogRow[]) {
  const { team, home, away } = fixture;
  const type = team === 'Barcelona' ? 'Club' : 'International';
  const opponent = team === home ? away : home;
  const name = normalizeOpponentName(opponent);
  const alias = type === 'Club' ? clubNames.get(name) : null;
  const aliases = [...opponentSearchNames(alias ?? opponent, type), name];
  const meetings = matches.filter(m => m.team === team && m.type === type && m.opponent &&
    aliases.includes(normalizeOpponentName(m.opponent)));
  return { opponent, meetings };
}

export function fixtureGuide(fixture: Fixture, matches: MatchLogRow[]) {
  const previous = matches.filter(m => m.date < fixture.kickoff.slice(0, 10))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const { opponent, meetings } = headToHead(fixture, previous);
  const targets = buildMilestoneCountdown(previous)?.targets.filter(t =>
    t.remaining <= (t.stat === 'appearances' ? 1 : t.stat === 'contributions' ? 3 : 2)) ?? [];
  return { opponent, meetings, recent: previous.filter(m => m.team === fixture.team).slice(0, 5), targets, target: targets[0] };
}

export function fixtureReport(event: FixtureEvent, matches: MatchLogRow[]) {
  if (event.kind !== 'final' || event.participation === 'absent' || event.participation === 'unused') return null;
  const { fixture, teamScore, opponentScore } = event;
  const candidates = headToHead(fixture, matches).meetings.filter(m =>
    m.date === fixture.kickoff.slice(0, 10) && m.competition === fixture.competition);
  const [row] = candidates;
  if (candidates.length !== 1 || !row || !validMatchId(row.id)) return null;
  const location = fixture.home === fixture.team ? 'Home' : 'Away';
  if (row.location && row.location !== 'Neutral' && row.location !== location) return null;
  const score = readMatchScore(row.result_score);
  const result = getMatchOutcome(row.result_outcome);
  if (!result || score?.teamScore !== teamScore || score.opponentScore !== opponentScore ||
      (teamScore !== opponentScore && result.code !== (teamScore > opponentScore ? 'W' : 'L'))) return null;
  return row;
}
