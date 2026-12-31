import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/progression-evidence-98.json' with { type: 'json' };
import fixtures from './backfills/recoveries-fotmob.json' with { type: 'json' };
import possession from './backfills/fotmob-possession.json' with { type: 'json' };
import lineBreaks from './backfills/fotmob-line-breaks.json' with { type: 'json' };
import passing from './backfills/fotmob-passing-context.json' with { type: 'json' };

const { reports } = evidence;
const count = value => Number.isSafeInteger(value) && value >= 0;

test('matches all reviewed Spain appearances and Guadalajara to the same player and fixture', () => {
  assert.equal(evidence.provider, 'FotMob');
  assert.equal(evidence.player_id, 1467236);
  const subset = fixtures.filter(f => f.date <= evidence.through && (f.team === 'Spain' || f.id === 276));
  assert.equal(subset.filter(f => f.team === 'Spain').length, 38);
  assert.equal(subset.find(f => f.id === 276).opponent, 'Guadalajara');
  assert.deepEqual(reports.map(r => r.id), subset.map(f => f.id).sort((a, b) => a - b));
  assert.equal(new Set(reports.map(r => r.match_id)).size, reports.length);
  for (const source of [subset, possession, [...lineBreaks.reports, ...passing.reports]]) {
    for (const { id, date, url, match_id } of reports) {
      assert.ok(count(match_id) && match_id > 0);
      assert.equal(url, 'https://www.fotmob.com/match/' + match_id + '?player=1467236');
      const rows = source.filter(f => f.id === id);
      assert.equal(rows.length, 1);
      assert.equal(rows[0].date, date);
      assert.equal(rows[0].url, url);
    }
  }
});

test('explicit ground and aerial splits reconcile to reported wins and losses without adding dribbles', () => {
  for (const row of reports) {
    const { ground_won, ground_total, aerial_won, aerial_total, duel_won, duel_lost } = row;
    assert.ok([ground_won, ground_total, aerial_won, aerial_total].every(count));
    assert.ok(ground_won <= ground_total && aerial_won <= aerial_total);
    const wins = ground_won + aerial_won;
    if (duel_won !== null) assert.equal(duel_won, wins);
    if (duel_lost !== null) assert.equal(duel_lost, ground_total + aerial_total - wins);
    assert.ok(!('progressive_passes' in row || 'progressive_carries' in row));
  }
  assert.deepEqual(reports.filter(r => r.duel_won === null).map(r => r.id), [172]);
  assert.deepEqual(reports.filter(r => r.duel_lost === null).map(r => r.id), [308]);
});

test('preserves missing dribbles against Colombia and explicit zero successes against France', () => {
  const measured = reports.filter(r => r.dribbles_attempted !== null);
  assert.deepEqual(reports.filter(r => r.dribbles_attempted === null).map(r => r.id), [172]);
  assert.equal(reports.find(r => r.id === 172).dribbles_succeeded, null);
  assert.equal(reports.find(r => r.id === 191).dribbles_succeeded, 0);
  for (const row of measured) {
    assert.ok(count(row.dribbles_succeeded) && count(row.dribbles_attempted));
    assert.ok(row.dribbles_succeeded <= row.dribbles_attempted);
  }
  const sum = (rows, key) => rows.reduce((total, row) => total + row[key], 0);
  assert.deepEqual([sum(measured, 'dribbles_succeeded'), sum(measured, 'dribbles_attempted')], [109, 212]);
  assert.deepEqual([sum(reports, 'ground_won'), sum(reports, 'ground_total')], [225, 432]);
  assert.deepEqual([sum(reports, 'aerial_won'), sum(reports, 'aerial_total')], [2, 9]);
});
