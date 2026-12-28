import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import credits from '../../../scripts/backfills/espn-shot-recipients.json' with { type: 'json' };
import { buildChanceCreationReport, type ChanceCreationReport } from './chanceCreation.ts';
import { analyzeBigChances, intervalLabel, missedBounds, type Classification } from './recipientBigChances.ts';

// Synthetic budget: one big chance in each game with a named attempt, zero otherwise.
// Deliberately independent of both provider probabilities and live database totals.
const fixtures = ledger.reports.map((r, i) => {
  const entry = credits.reports[i];
  const assists = r.goals.filter(g => g.role === 'assist').length;
  return {
    id: r.id, date: r.date, team: r.team, opponent: r.opponent, competition: r.competition,
    result_score: r.score, season: null, goals: r.goals.filter(g => g.role === 'goal').length, assists,
    big_chances_created: assists || entry.shots?.length || entry.commentary?.length || entry.laliga?.length ? 1 : 0,
  };
});

function flag(bigChance: boolean): Classification {
  return { bigChance, source: 'Test', url: 'https://example.invalid/event' };
}

type Attempt = Parameters<typeof missedBounds>[0][number];
const sample = buildChanceCreationReport(fixtures.filter(r => r.id === 180), { view: 'big' }).shots;

function scope(rows: (Omit<typeof fixtures[number], 'big_chances_created'> & { big_chances_created: number | null })[], player = '') {
  const report = buildChanceCreationReport(rows, { view: 'big', player });
  const counts = rows.map(r => ({
    ...r, created: r.big_chances_created, gap: report.gaps.some(g => g.id === r.id),
  })).sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  return { ...report, counts };
}

// Enumerate all legal flag assignments directly, without using an interval formula.
function* cases(prefix: Attempt[] = []): Generator<Attempt[]> {
  yield prefix;
  if (prefix.length === 4) return;
  for (const shot of sample) {
    for (const classification of [null, flag(true), flag(false)]) {
      yield* cases([...prefix, { ...shot, key: shot.key + ':' + prefix.length, classification }]);
    }
  }
}

test('every possible 0–4-shot game: bounds and candidates agree with every feasible assignment', () => {
  let checked = 0;
  for (const shots of cases()) {
    const assignments = Array.from({ length: 2 ** shots.length }, (_, mask) =>
      shots.filter((_, index) => mask & (1 << index)))
      .filter(big => shots.every(s => !s.classification || s.classification.bigChance === big.includes(s)));
    for (let count = 0; count <= shots.length; count++) {
      const legal = assignments.filter(group => group.length === count);
      for (const player of ['', 'fermin-lopez', 'ilkay-gundogan']) {
        checked++;
        const actual = missedBounds(shots, count, player);
        if (!legal.length) {
          assert.equal(actual, null);
          continue;
        }
        const possible = legal.map(group => group.filter(s => s.outcome !== 'goals' && (!player || s.slug === player)));
        const values = possible.map(group => group.length);
        assert.ok(actual);
        assert.equal(actual.low, Math.min(...values));
        assert.equal(actual.high, Math.max(...values));
        assert.deepEqual(actual.candidates.map(s => s.key),
          shots.filter(s => possible.some(group => group.includes(s))).map(s => s.key));
      }
    }
  }
  assert.equal(checked, 107949);
});

test('one budget per fixture preserves all shots in either ledger order, without adding player upper bounds', () => {
  const expected = buildChanceCreationReport(fixtures, { view: 'big' }).big;
  assert.ok(expected);
  assert.equal(expected.games.length + expected.excluded.length, 208);
  for (const rows of [fixtures, fixtures.toReversed()]) {
    const report = scope(rows);
    assert.deepEqual(report.big, expected);
    const result = analyzeBigChances(report, new Map());
    assert.deepEqual([report.covered, report.counts.length, report.shots.length, new Set(report.shots.map(s => s.key)).size],
      [208, 208, 380, 380]);
    assert.deepEqual([result.games.length, result.created, result.exact, result.low, result.high],
      [203, 157, 155, 98, 146]);
    assert.deepEqual(result.excluded.map(g => g.id), [332, 329, 325, 264, 208]);
    assert.equal(result.games.flatMap(g => g.candidates).length, 303);
    assert.equal(intervalLabel(result), '98–146');
  }
});

test('the public report reconciles player evidence only when the fixture total agrees', () => {
  const fixture = fixtures.find(r => r.id === 209);
  assert.ok(fixture);
  const report = buildChanceCreationReport([fixture], { view: 'big' });
  assert.ok(report.big);
  assert.equal(report.shots.length, 3);
  const [game] = report.big.games;
  // The evidence rules out the other two shots; the match total alone
  // forces the remaining candidate. It is not a provider-tagged event.
  assert.ok(game.forced);
  assert.deepEqual(game.candidates.map(s => [s.key, s.classification]),
    [['209:play:44072385', null]]);
  for (const { slug } of report.players) {
    const selected: ChanceCreationReport['big'] = buildChanceCreationReport([fixture], { view: 'big', player: slug }).big;
    assert.ok(selected);
    assert.equal(intervalLabel(selected), slug === game.candidates[0].slug ? '1' : '0');
  }
  for (const created of [null, 0, 2]) {
    const result: ChanceCreationReport['big'] =
      buildChanceCreationReport([{ ...fixture, big_chances_created: created }], { view: 'big' }).big;
    assert.ok(result);
    assert.deepEqual([result.games, result.excluded.map(g => g.id)], [[], [209]]);
    assert.equal(result.excluded[0].conflict?.site, created ?? undefined);
    assert.equal(result.excluded[0].conflict?.other, created === null ? undefined : 1);
  }
});

test('periods with no missed big chances cannot absorb a conflicting creator total', () => {
  for (const id of [233, 257]) {
    const fixture = fixtures.find(r => r.id === id);
    assert.ok(fixture);
    const report = scope([fixture]);
    assert.deepEqual(report.big?.excluded.map(r => r.id), [id]);
    assert.equal(report.big?.games.length, 0);
    const zero = scope([{ ...fixture, big_chances_created: 0 }]);
    assert.equal(zero.big?.games.length, 1);
    assert.equal(zero.big?.high, 0);
  }
});

test('a player receives only eligible misses, not another recipient’s flags or goals', () => {
  const game = fixtures.filter(r => r.id === 180);
  const make = (player: string) => scope(game, player);
  const flags = new Map([['180:play:43066263', flag(false)], ['180:play:43067166', flag(true)]]);
  for (const player of ['fermin-lopez', 'ilkay-gundogan', 'andreas-christensen']) {
    const report = make(player);
    assert.equal(report.shots.length, 3);
    const result = analyzeBigChances(report, flags);
    assert.equal(result.created, null);
    const selected = player === 'ilkay-gundogan';
    assert.equal(intervalLabel(result), selected ? '1' : '0');
    assert.deepEqual(result.games[0].candidates.map(s => s.key), selected ? ['180:play:43067166'] : []);
    assert.deepEqual(result.rows.map(r => [r.slug, r.low, r.high]),
      [['ilkay-gundogan', 1, 1], ['andreas-christensen', 0, 0], ['fermin-lopez', 0, 0]]);
  }
  const report = make('');
  for (const xg of [0, 1, null]) {
    const scope = { ...report, shots: report.shots.map(s => ({ ...s, xg })) };
    const unknown = analyzeBigChances(scope, new Map());
    assert.equal(intervalLabel(unknown), '0–1');
    assert.deepEqual(unknown.games[0].candidates.map(s => s.slug), ['fermin-lopez', 'ilkay-gundogan']);
    assert.equal(intervalLabel(analyzeBigChances(scope, flags)), '1');
    const converted = analyzeBigChances(scope, new Map([['180:goal:43066176', flag(true)]]));
    assert.deepEqual([converted.low, converted.high, converted.games[0].candidates], [0, 0, []]);
  }
});

test('only verified zeroes count; null, contradictory, invalid and incomplete matches are excluded', () => {
  const fixture = fixtures.find(r => r.id === 180);
  assert.ok(fixture);
  const make = (count: number | null) =>
    scope([{ ...fixture, big_chances_created: count }]);
  for (const count of [null, -1, 0.5, NaN, Infinity, 4]) {
    const result = analyzeBigChances(make(count), new Map());
    assert.deepEqual([result.games.length, result.excluded.map(r => r.id)], [0, [180]]);
  }
  const zero = analyzeBigChances(make(0), new Map());
  assert.deepEqual([zero.games.length, zero.exact, zero.created, zero.games[0].candidates], [1, 1, 0, []]);
  const yes = new Map([['180:play:43066263', flag(true)]]);
  const no = new Map([['180:play:43066263', flag(false)]]);
  assert.deepEqual(analyzeBigChances(make(0), yes).excluded.map(f => f.id), [180]);
  assert.deepEqual(analyzeBigChances(make(3), no).excluded.map(f => f.id), [180]);
  const forced = analyzeBigChances(make(3), new Map());
  assert.deepEqual([forced.low, forced.high, forced.games[0].forced], [2, 2, true]);
});

test('duplicate fixtures, stale scores and ambiguous selections never become extra missed chances', () => {
  const fixture = fixtures.find(r => r.id === 180);
  assert.ok(fixture);
  const neighbor = fixtures.filter(r => r.id === 183);
  for (const scope of [[fixture, fixture], [{ ...fixture, opponent: 'Unknown' }], [{ ...fixture, result_score: '99-0' }]]) {
    const report = buildChanceCreationReport([...scope, ...neighbor], { view: 'big' });
    assert.ok(report.big);
    assert.deepEqual([...report.big.games, ...report.big.excluded].map(g => g.id), [183]);
    assert.deepEqual([report.covered, new Set(report.shots.map(s => s.match))], [1, new Set([183])]);
  }
  for (const query of [{ view: ['map', 'big'] }, { view: 'big', player: ['fermin-lopez', 'ilkay-gundogan'] },
    { view: 'big', player: 'unknown-player' }]) {
    const report = buildChanceCreationReport([fixture], query);
    assert.deepEqual([report.valid, report.shots, report.big], [false, [], null]);
  }
});
