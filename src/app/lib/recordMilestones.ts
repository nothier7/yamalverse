import type { MatchLogRow } from './queries/getMatchLog';

export type RecordTeam = 'Barcelona' | 'Spain';

export type RecordFixture = {
  kind: 'fixture';
  date: string;
  team: RecordTeam;
  competition: string;
  opponent: string;
  displayOpponent: string;
};

export type RecordMatch = Pick<MatchLogRow, 'id' | 'date' | 'team' | 'competition' | 'opponent'>;

export function recordAge(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const birthdayYear = month < 7 || (month === 7 && day < 13) ? year - 1 : year;
  const years = birthdayYear - 2007;
  const days = (Date.UTC(year, month - 1, day) - Date.UTC(birthdayYear, 6, 13)) / 86_400_000;
  return { years, days };
}

export function recordMatchHref(fixture: RecordFixture, matches: readonly RecordMatch[]) {
  const [match, duplicate] = matches.filter((row) =>
    row.date === fixture.date && row.team === fixture.team
    && row.competition === fixture.competition && row.opponent === fixture.opponent);
  return match && !duplicate ? `/matches/${match.id}` : null;
}
