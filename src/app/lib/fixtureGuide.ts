import type { Fixture } from './matchday';
import type { MatchLogRow } from './queries/getMatchLog';
import { normalizeOpponentName, opponentSearchNames } from './opponents.ts';
import { buildMilestoneCountdown } from './milestoneCountdown.ts';

export function fixtureGuide(fixture: Fixture, matches: MatchLogRow[]) {
  const { team, home, away } = fixture;
  const type = team === 'Barcelona' ? 'Club' : 'International';
  const opponent = team === home ? away : home;
  const aliases = opponentSearchNames(opponent, type);
  const meetings = matches.filter(m => m.team === team && m.type === type &&
    m.opponent && aliases.includes(normalizeOpponentName(m.opponent)))
    .sort((a,b) => b.date.localeCompare(a.date) || b.id - a.id);
  const target = buildMilestoneCountdown(matches)?.targets.find(t =>
    t.remaining <= (t.stat === 'appearances' ? 1 : t.stat === 'contributions' ? 3 : 2));
  return { opponent, meetings, target };
}
