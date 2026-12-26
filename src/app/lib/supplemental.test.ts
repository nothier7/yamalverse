import assert from 'node:assert/strict';
import test from 'node:test';
import additions from '../../../scripts/backfills/supplemental-003.json' with { type: 'json' };
import { validateSupplement } from '../../../scripts/validate-supplement.mjs';

test('crossing pairs need both reports for this fixture, not duplicate or stale figures', () => {
  const entry = additions.find(row => row.stats.crosses_attempted != null)!;
  const [report, completed] = entry.sources;
  validateSupplement(entry);
  assert.throws(() => validateSupplement({ ...entry, sources: [report, completed, completed] }));
  assert.throws(() => validateSupplement({ ...entry, date: '2000-01-01' }));
  assert.throws(() => validateSupplement({ ...entry, stats: { crosses_completed: 1, crosses_attempted: 0 } }));
});

test('duel attempts alone require a matching prior win count; penalty reports only support positive counts', () => {
  const duels = additions.find(row => row.check?.duels_won != null)!;
  const penalty = additions.find(row => row.stats.penalties_won != null)!;
  validateSupplement(duels);
  validateSupplement(penalty);
  assert.throws(() => validateSupplement({ ...duels, check: {} }));
  assert.throws(() => validateSupplement({ ...duels, check: { duels_won: duels.stats.duels_attempted! + 1 } }));
  assert.throws(() => validateSupplement({ ...penalty, stats: { penalties_won: 0 } }));
});
