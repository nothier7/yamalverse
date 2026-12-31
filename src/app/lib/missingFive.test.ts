import assert from 'node:assert/strict';
import test from 'node:test';
import lineups from '../../../scripts/backfills/espn-lineups.json' with { type: 'json' };
import scores from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { missingClues, missingCount, missingRound, missingScore, possibleLineups, validMissingMove } from '../games/missingRules.ts';

const day = 20_818;
const players = new Map(Object.entries(lineups.players));
const sheets = new Map(lineups.reports.map(sheet => [sheet.id, sheet]));
const facts = new Map(scores.reports.map(report => [report.id, report]));

test('the daily and practice pools use real lineups and substitutes from the exact fixture', () => {
  const firstSeason = new Set<number>();
  for (const start of [day, -1_000_000_000, -8_900_000_000_000]) {
    for (let seed = start; seed < start + 730; seed++) {
      const round = missingRound(seed);
      assert.deepEqual(round, missingRound(seed));
      const { match, starters, choices, answer } = round;
      if (seed >= day && seed < day + 100) firstSeason.add(match.id);
      const sheet = sheets.get(match.id);
      const fixture = facts.get(match.id);
      assert.ok(sheet && fixture);
      assert.deepEqual([match.team, match.opponent, match.competition, match.date, match.formation],
        [fixture.team, fixture.opponent, fixture.competition, fixture.date, sheet.formation]);
      assert.deepEqual(round.rows.map(row => row.length), [...match.formation.split('-').map(Number).reverse(), 1]);
      assert.deepEqual(new Set(round.rows.flat()), new Set(starters));
      assert.equal(new Set([...starters, ...choices]).size, 16);
      assert.equal(choices.length, 10);
      assert.equal(missingCount(answer), 5);
      assert.deepEqual(new Set(starters), new Set(sheet.xi.map(([id]) => players.get(String(id)))));
      const subs = new Set(sheet.changes.map(([id]) => players.get(String(id))));
      for (const [i, name] of choices.entries()) {
        assert.notEqual(name, starters[0], 'the goalkeeper should always be given');
        assert.equal(Boolean(answer & (1 << i)), starters.includes(name));
        assert.equal(!(answer & (1 << i)), subs.has(name));
      }
      assert.ok(validMissingMove(seed, [], answer));
      assert.equal(missingScore(seed, [answer]), 5);
    }
  }
  assert.equal(firstSeason.size, 100, 'avoid recycling fixtures within a short run');
});

test('the remaining possibilities reflect the public count, not which individuals started', () => {
  assert.equal(possibleLineups(31, []), 252);
  assert.equal(possibleLineups(31, [31]), 1);
  assert.equal(possibleLineups(31, [992]), 1);
  assert.equal(possibleLineups(31, [62]), 25);
  assert.equal(possibleLineups(31, [124]), 100);
  assert.equal(possibleLineups(31, [124, 31]), 1);
});

test('only five distinct picks count, and a finished puzzle cannot accept another selection', () => {
  const { answer } = missingRound(day);
  const masks = Array.from({ length: 1024 }, (_, n) => n).filter(n => validMissingMove(day, [], n));
  assert.equal(masks.length, 252);
  for (const mask of masks) assert.equal(mask.toString(2).replaceAll('0', '').length, 5);
  const wrong = masks.filter(mask => mask !== answer);
  assert.equal(missingScore(day, []), null);
  for (let n = 0; n < 5; n++) {
    const history = wrong.slice(0, n);
    assert.equal(missingScore(day, history), null);
    assert.equal(missingScore(day, [...history, answer]), 5 - n);
    assert.equal(validMissingMove(day, [...history, answer], wrong[6]), false);
  }
  assert.equal(missingScore(day, wrong.slice(0, 5)), 0);
  assert.equal(validMissingMove(day, wrong.slice(0, 5), answer), false);
  assert.equal(validMissingMove(day, [wrong[0]], wrong[0]), false);
  for (const choice of [0, 1023, -1, 1055, 1.5, NaN, Infinity, 2 ** 32 + 31]) {
    assert.equal(validMissingMove(day, [], choice), false);
    assert.equal(missingScore(day, [choice, answer]), null);
  }
  assert.equal(missingScore(day, [answer, wrong[1]]), null);
  assert.equal(missingScore(day, [wrong[0], wrong[0], answer]), null);
  assert.equal(missingScore(day, [...wrong.slice(0, 5), answer]), null);
});

test('the late clues identify a missed starter and a wrongly picked substitute without changing earlier hints', () => {
  for (let seed = day; seed < day + 365; seed++) {
    const { answer } = missingRound(seed);
    const wrong = [31, 62, 124, 248, 496].filter(mask => mask !== answer);
    assert.deepEqual(missingClues(answer, wrong.slice(0, 2)), []);
    const [first, second] = missingClues(answer, wrong.slice(0, 4));
    const left = [0, 1, 2, 3, 4].map(n => possibleLineups(answer, wrong.slice(0, n)));
    assert.ok(left.every((count, i) => count >= 1 && (!i || count <= left[i - 1])));
    assert.deepEqual(missingClues(answer, wrong.slice(0, 3)), [first]);
    assert.equal(first.kind, 'starter');
    assert.ok((answer & (1 << first.index)) && !(wrong[2] & (1 << first.index)));
    assert.equal(second.kind, 'sub');
    assert.ok(!(answer & (1 << second.index)) && (wrong[3] & (1 << second.index)));
  }
});
