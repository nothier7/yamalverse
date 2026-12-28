import { competitionKey } from './competitionKey.ts';
import { fotmobExpected, type FotmobFields } from './expectedStats.ts';
import type { ChanceFixture } from './chanceCreationArchive.ts';
import type { RecipientShot } from './recipientShots.ts';

type Fixture = FotmobFields & Pick<ChanceFixture, 'id' | 'date' | 'team' | 'opponent' | 'competition' | 'assists'> & {
  season: string | null;
};
type Game = Pick<Fixture, 'id' | 'date' | 'opponent'> & {
  period: string; competition: string; actual: number; estimate: number; shots: number; url: string;
};
type Model = NonNullable<RecipientShot['model']>;

function game(row: Fixture, url: string, actual: number, estimate: number, shots = 0): Game {
  const { id, date, opponent, team, season, competition } = row;
  return { id, date, opponent, url, actual, estimate, shots, competition: competitionKey(competition ?? '—'),
    period: team === 'Spain' ? date.slice(0, 4) : season?.replace('-', '/') ?? '—' };
}

function totals(rows: Game[]) {
  const actual = rows.reduce((n, g) => n + g.actual, 0);
  const estimate = rows.reduce((n, g) => n + g.estimate, 0);
  const shots = rows.reduce((n, g) => n + g.shots, 0);
  return { matches: rows.length, shots, actual, estimate: +estimate.toFixed(12), difference: +(actual - estimate).toFixed(12) };
}

// Once the filter narrows a group down to one competition, show how the
// difference breaks down across seasons, then months within one season.
function breakdown(games: Game[]) {
  games.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  const dimension = games.some(g => g.competition !== games[0].competition) ? 'competition' :
    games.some(g => g.period !== games[0].period) ? 'period' : 'month';
  const grouped = Map.groupBy(games, g => dimension === 'month' ? g.date.slice(0, 7) : g[dimension]);
  const rows = Array.from(grouped, ([label, items]) => ({ label, games: items, ...totals(items) }))
    .sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference) || b.matches - a.matches || a.label.localeCompare(b.label));
  return { dimension, rows, ...totals(games) };
}

function attributedGames(fixtures: Map<number, Fixture | null>, shots: readonly RecipientShot[], player: number) {
  const byModel = new Map<Model, Map<number, Game>>();
  const attempts = shots.filter(s => s.player === player);
  const keys = Map.groupBy(attempts, s => s.key);
  let excluded = 0;
  for (const s of attempts.toSorted((a, b) => a.key.localeCompare(b.key))) {
    const row = fixtures.get(s.match);
    if (!row || row.date !== s.date || row.team !== s.team || row.opponent !== s.opponent ||
        keys.get(s.key)?.length !== 1 || !s.model || !s.modelUrl || s.xg === null || !(s.xg >= 0 && s.xg <= 1)) {
      excluded++;
      continue;
    }
    const matches = byModel.get(s.model) ?? new Map<number, Game>();
    const entry = matches.get(s.match) ?? game(row, s.modelUrl, 0, 0);
    entry.actual += Number(s.outcome === 'goals');
    entry.estimate += s.xg;
    entry.shots++;
    matches.set(s.match, entry);
    byModel.set(s.model, matches);
  }
  const [first, ...others] = Array.from(byModel, ([model, games]) => ({
    kind: 'xg' as const, model, ...breakdown([...games.values()]),
  })).sort((a, b) => b.shots - a.shots || a.model.localeCompare(b.model));
  return first ? { ...first, others, excluded } : null;
}

export function assistExpectation(rows: readonly Fixture[], shots: readonly RecipientShot[], player?: number) {
  const unique = new Map<number, Fixture | null>();
  for (const row of rows) unique.set(row.id, unique.has(row.id) ? null : row);

  // A match estimate describes Yamal's passing, never an individual receiver.
  if (player !== undefined) return attributedGames(unique, shots, player);
  const games: Game[] = [];
  for (const row of unique.values()) {
    if (!row || row.assists == null || !Number.isInteger(row.assists) || row.assists < 0) continue;
    const expected = fotmobExpected(row);
    if (expected?.xa != null) games.push(game(row, expected.url, row.assists, expected.xa));
  }
  return games.length ? { kind: 'xa' as const, model: 'FotMob' as const, ...breakdown(games) } : null;
}

export type Expectation = NonNullable<ReturnType<typeof assistExpectation>>;
export type ExpectationGroup = Expectation | Extract<Expectation, {kind: 'xg'}>['others'][number];
