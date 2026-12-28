import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from './backfills/recipient-keepers.json' with { type: 'json' };
import details from './backfills/fotmob-shot-detail.json' with { type: 'json' };
import fixtures from './backfills/espn-match-context.json' with { type: 'json' };
import duration from './backfills/impact-duration.json' with { type: 'json' };
import { targets } from './collect-recipient-big-chances.mjs';

const byId = new Map(ledger.reports.map(r => [r.id, r]));
const saved = s => s.link.split(':')[0] !== 'goal';
const duel = s => s.key ? ['Goal', 'Saved'].includes(s.result) :
  s.isOnTarget && !s.isBlocked && !s.isSavedOffLine && ['Goal', 'AttemptSaved'].includes(s.eventType);

test('each teammate goal or save joins once to the opposing keeper and the correct source event', () => {
  assert.equal(ledger.through, fixtures.through);
  assert.equal(byId.size, 109);
  assert.equal(byId.size, ledger.reports.length);
  const ids = new Set();
  for (const [id, attempts] of targets) {
    const shots = attempts.filter(duel);
    const row = byId.get(id);
    if (!shots.length) {
      assert.equal(row, undefined);
      continue;
    }
    assert.ok(row);
    assert.equal(row.events.length, shots.length);
    for (const shot of shots) {
      const event = shot.id ?? shot.key;
      const entry = row.events.find(e => e.event === event && e.link === shot.link);
      assert.ok(entry, id + ' / ' + event);
      assert.ok(!ids.has(event));
      ids.add(event);
      assert.equal(saved(entry), (shot.eventType ?? shot.result) !== 'Goal');
      assert.ok(['event', 'lineup'].includes(entry.basis));
      if (typeof event === 'string') {
        assert.ok([173, 185].includes(id));
        assert.equal(entry.basis, 'lineup');
      }
    }
  }
  assert.equal(ids.size, 164);
  const all = ledger.reports.flatMap(r => r.events);
  assert.equal(all.filter(saved).length, 91);
  assert.equal(all.filter(e => e.basis === 'event').length, 115);
  assert.equal(all.filter(e => e.basis === 'lineup').length, 49);
  assert.ok(targets.get(261).some(s => s.isSavedOffLine && !ids.has(s.id)));
});

test('keeper identity, match duration and opposition totals corroborate the shot ledger', () => {
  const keepers = new Map();
  for (const r of ledger.reports) {
    const f = fixtures.reports.find(m => m.id === r.id);
    const d = details.reports.find(m => m.id === r.id);
    const time = duration.reports.find(m => m.id === r.id);
    assert.deepEqual([r.date, r.espn, r.url, r.opponentId], [f.date, f.url, d.url, d.opponentId]);
    assert.ok(['FINAL_AET', 'FULL_TIME'].includes(time.finish));
    assert.equal(r.minutes, time.finish === 'FINAL_AET' ? 120 : 90);
    assert.equal(r.conceded, Number(f.score.split('-')[0]));
    assert.ok(Number.isSafeInteger(r.saves) && r.saves >= r.events.filter(saved).length);
    assert.ok(r.conceded >= r.events.filter(e => !saved(e)).length);
    assert.ok(r.name.trim() && r.espnName.trim() && Number.isSafeInteger(r.keeperId));
    assert.match(r.espnId, /^\d+$/);
    assert.equal(keepers.get(r.keeperId) ?? r.espnId, r.espnId);
    keepers.set(r.keeperId, r.espnId);
    for (const key of Object.keys(d.keepers)) assert.equal(Number(key), r.keeperId);
  }
  assert.equal(keepers.size, 67);
  assert.equal(new Set(keepers.values()).size, keepers.size);
});
