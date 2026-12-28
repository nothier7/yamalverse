import test from 'node:test';
import assert from 'node:assert/strict';
import attempts from '../../../scripts/backfills/espn-shot-recipients.json' with { type: 'json' };
import fixtures from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import totals from '../../../scripts/backfills/fotmob-shot-events.json' with { type: 'json' };
import { withKeyPasses } from './keyPasses.ts';

const rows = fixtures.reports.map(r => ({
  id: r.id, team: r.team, date: r.date, opponent: r.opponent, competition: r.competition,
  result_score: r.score, goals: r.goals.filter(g => g.role === 'goal').length,
  assists: r.goals.filter(g => g.role === 'assist').length,
  key_passes: attempts.reports.find(x => x.id === r.id)?.logged ?? null,
}));

test('only reconciled non-scoring attempts count as key passes, regardless of provider convention', () => {
  const reviewed = rows.map(withKeyPasses);
  assert.deepEqual(reviewed.filter(r => r.key_passes == null).map(r => r.id), [208, 264, 325, 329, 332]);
  assert.equal(reviewed.reduce((n, r) => n + (r.key_passes ?? 0), 0), 303);
  assert.equal(reviewed.reduce((n, r) => n + r.assists, 0), 73);
  for (const [i, row] of reviewed.entries()) {
    assert.equal(row.assists, rows[i].assists);
    assert.deepEqual(withKeyPasses(row), row);
    if (row.key_passes != null) {
      assert.equal(row.key_passes + row.assists, totals.reports.find(x => x.id === row.id)?.chances_created);
    }
  }
});

test('new, mismatched and edited fixture data never inherit a reviewed total', () => {
  const row = rows.find(r => r.id === 173);
  assert.ok(row);
  assert.equal(withKeyPasses(row).key_passes, 1);
  assert.equal(row.key_passes, 2);
  for (const changes of [{ id: 9999 }, { opponent: 'Spain' }, { result_score: '0-0' },
    { date: '2026-01-01' }, { assists: 0 }, { key_passes: 99 }, { key_passes: null }]) {
    assert.equal(withKeyPasses({ ...row, ...changes }).key_passes, null);
  }
});
