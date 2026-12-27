import assert from 'node:assert/strict';
import test from 'node:test';
import network from './backfills/fifa-pass-partners.json' with { type: 'json' };
import distributions from './backfills/fifa-distribution-defense.json' with { type: 'json' };
import fixtures from './backfills/team-sheets-2023-26.json' with { type: 'json' };

const sum = cells => Object.values(cells).reduce((total, n) => total + n, 0);

test('FIFA Spain #19 networks match the eight World Cup team sheets and preserve both axes', () => {
  const matches = fixtures.filter(f => f.competition === 'FIFA World Cup' && f.team === 'Spain' && f.date.startsWith('2026-'));
  assert.equal(network.shirt, 19);
  assert.equal(network.reports.length, 8);
  assert.equal(matches.length, network.reports.length);
  for (const [i, report] of network.reports.entries()) {
    const { id, date, opponent, source, page, sent, received } = report;
    const fixture = matches[i];
    const row = distributions.reports[i];
    assert.deepEqual([id, date, opponent], [fixture.id, fixture.date, fixture.opponent]);
    assert.deepEqual([id, source], [row.id, row.source]);
    assert.equal(page, [12, 12, 13, 12, 13, 12, 13, 12][i]);
    assert.equal(Object.keys(sent).length, [14, 15, 15, 15, 14, 14, 15, 16][i]);
    assert.deepEqual(Object.keys(sent), Object.keys(received));
    for (const shirt of Object.keys(sent)) {
      assert.notEqual(Number(shirt), network.shirt);
      assert.ok(Object.hasOwn(network.players, shirt));
      for (const n of [sent[shirt], received[shirt]]) assert.ok(Number.isSafeInteger(n) && n >= 0);
    }
    assert.equal(sum(received), [24, 37, 33, 40, 38, 62, 35, 62][i]);
    assert.equal(row.distribution.completed - sum(sent), id === 312 ? 1 : 0, opponent);
  }
});

test('only passes to named teammates count; Porro to Yamal and Yamal to Porro are distinct', () => {
  const totals = { sent: 0, received: 0 };
  const teammates = new Map();
  for (const { sent, received } of network.reports) {
    totals.sent += sum(sent);
    totals.received += sum(received);
    for (const shirt of Object.keys(sent)) {
      const pair = teammates.get(shirt) ?? { sent: 0, received: 0 };
      pair.sent += sent[shirt];
      pair.received += received[shirt];
      teammates.set(shirt, pair);
    }
  }
  assert.deepEqual(totals, { sent: 224, received: 331 });
  assert.equal(teammates.size, 21);
  assert.equal(network.players[12], 'Pedro Porro');
  assert.deepEqual(teammates.get('12'), { sent: 79, received: 93 });
  const final = network.reports.at(-1);
  assert.deepEqual([final.sent[12], final.received[12]], [18, 23]);
});
