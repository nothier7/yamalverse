import test from 'node:test';
import assert from 'node:assert/strict';
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };
import evidence from './backfills/assist-recipients.json' with { type: 'json' };

const rows = evidence.reports.filter(r => r.date <= '2026-12-02');
const sheets = new Map([...historic, ...autumn].filter(s => s.id !== null).map(s => [s.id, s]));

test('assisted goals match ESPN team sheets and distinguish missing roster totals from zeroes', () => {
  assert.equal(evidence.provider, 'ESPN');
  assert.equal(evidence.playerId, 362150);
  assert.equal(rows.length, 62);
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
  assert.deepEqual(rows.map(r => r.date), rows.map(r => r.date).sort());
  assert.deepEqual(rows.filter(r => r.espnRosterAssists === null).map(r => r.id), [173,185,219,229,238,245,276]);
  for (const r of rows) {
    const sheet = sheets.get(r.id);
    for (const key of ['date', 'team', 'opponent', 'score', 'url']) assert.equal(r[key], sheet[key], key + ' #' + r.id);
    assert.ok(r.goals.length > 0 && r.goals.length <= Number(r.score.split('-')[0]));
    assert.equal(r.assists, r.goals.length);
    if (r.espnRosterAssists !== null) assert.equal(r.espnRosterAssists, r.assists);
  }
});

test('each assisted goal names one teammate, not the provider or a duplicate event', () => {
  const goals = rows.flatMap(r => r.goals);
  assert.equal(goals.length, 73);
  assert.equal(new Set(goals.map(g => g.eventId)).size, 73);
  const receivers = new Map();
  for (const g of goals) {
    assert.ok([g.eventId, g.playerId].every(n => Number.isSafeInteger(n) && n > 0));
    assert.notEqual(g.playerId, evidence.playerId);
    assert.match(g.minute, /^[1-9]\d{0,2}'(?:\+[1-9]\d?')?$/);
    assert.ok(['Goal', 'Goal - Header', 'Goal - Volley'].includes(g.type));
    assert.ok(g.name.trim());
    const previous = receivers.get(g.playerId);
    if (previous) assert.equal(previous.name, g.name);
    receivers.set(g.playerId, { name: g.name, total: (previous?.total ?? 0) + 1 });
  }
  assert.equal(receivers.size, 22);
  assert.deepEqual(receivers.get(231050), { name: 'Raphinha', total: 13 });
  assert.deepEqual(receivers.get(265869), { name: 'Ferran Torres', total: 11 });
  assert.deepEqual(rows.at(0).goals.map(g => [g.name, g.minute]), [['Gavi', "12'"]]);
});
