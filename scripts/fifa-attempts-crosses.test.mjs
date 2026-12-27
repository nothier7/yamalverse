import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/fifa-attempts-crosses.json' with { type: 'json' };
import distributions from './backfills/fifa-distribution-defense.json' with { type: 'json' };
import fixtures from './backfills/team-sheets-2023-26.json' with { type: 'json' };

const { reports } = archive;
const attempts = reports.flatMap(report => report.attempts);
const tally = key => attempts.reduce((counts, row) => {
  counts[row[key]] = (counts[row[key]] ?? 0) + 1;
  return counts;
}, {});

test('Spain #19 attempts reconcile with FIFA distribution for each fixture, including France (zero)', () => {
  const matches = fixtures.filter(f => f.competition === 'FIFA World Cup' && f.team === 'Spain' && f.date.startsWith('2026-'));
  assert.deepEqual([archive.team, archive.shirt, reports.length], ['Spain', 19, 8]);
  assert.equal(matches.length, reports.length);
  for (const [i, { id, date, opponent, source, attemptPages, attempts }] of reports.entries()) {
    const fixture = matches[i];
    const row = distributions.reports[i];
    assert.deepEqual([id, date, opponent], [fixture.id, fixture.date, fixture.opponent]);
    assert.deepEqual([id, source], [row.id, row.source]);
    assert.deepEqual(attemptPages, [[15, 16], [15, 16], [17], [15, 16], [17], [15], [17], [15, 16]][i]);
    assert.equal(attempts.length, row.distribution.shots, opponent);
    assert.equal(attempts.filter(a => a.outcome === 'on_target_goal').length, row.distribution.goals, opponent);
    for (const [j, { page, fifaMinute }] of attempts.entries()) {
      assert.ok(attemptPages.includes(page));
      assert.ok(Number.isSafeInteger(fifaMinute) && fifaMinute >= 1 && fifaMinute <= 120);
      if (j) assert.ok(fifaMinute >= attempts[j - 1].fifaMinute && page >= attempts[j - 1].page);
    }
  }
});

test('shot types retain FIFA distinctions including saved off-target and goal prevented', () => {
  assert.equal(attempts.length, 27);
  assert.deepEqual(tally('foot'), { left: 25, right: 2 });
  assert.deepEqual(tally('delivery'), {
    pass: 12, interception: 1, ball_progression: 4, cross: 1, loose_ball: 4, freekick: 4, other: 1,
  });
  assert.deepEqual(tally('outcome'), {
    on_target_goal: 1, on_target_saved: 9, deflected_on_target_saved: 1, on_target_goal_prevented: 1,
    off_target: 6, off_target_saved: 1, deflected_off_target_defensive_event: 4,
    incomplete_defensive_event: 1, incomplete_blocked: 3,
  });
  assert.deepEqual(reports.find(r => r.id === 308).attempts[1], {
    page: 15, fifaMinute: 9, foot: 'right', outcome: 'on_target_goal', delivery: 'cross',
  });
});

test('six open-play cross types sum independently for Yamal and Spain, not all distribution crosses', () => {
  const types = ['inswing', 'outswing', 'driven', 'lofted', 'cutback', 'pushCross'];
  for (const [i, { id, openPlayCrosses: { page, player, spain } }] of reports.entries()) {
    assert.equal(page, id === 312 ? 18 : 19);
    for (const row of [player, spain]) {
      for (const n of Object.values(row)) assert.ok(Number.isSafeInteger(n) && n >= 0);
      assert.equal(types.reduce((sum, type) => sum + row[type], 0), row.attempted);
    }
    for (const type of types) assert.ok(player[type] <= spain[type]);
    assert.ok(!Object.hasOwn(player, 'completed'));
    assert.ok(spain.completed <= spain.attempted);
    assert.ok(player.attempted <= distributions.reports[i].distribution.crosses);
  }
  const totals = (side, keys) => keys.map(key => reports.reduce((sum, r) => sum + r.openPlayCrosses[side][key], 0));
  assert.deepEqual(totals('player', [...types, 'attempted']), [9, 5, 0, 6, 3, 6, 29]);
  assert.deepEqual(totals('spain', [...types, 'attempted', 'completed']), [22, 29, 6, 29, 9, 40, 135, 24]);
  assert.equal(distributions.reports.reduce((sum, row) => sum + row.distribution.crosses, 0), 40);
});
