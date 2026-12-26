import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSupplement } from './validate-supplement.mjs';
import reports from './backfills/supplemental-007.json' with { type: 'json' };

test('reviewed key passes and explicit zero fouls drawn have paired match evidence', () => {
  for (const row of reports) validateSupplement(row);
});

test('Spain foul reports must match the year, competition, player and metric', () => {
  const row = reports.find(item => item.id === 149);
  const [espn, second] = row.sources;
  const nations = reports.find(item => item.id === 329);
  for (const change of [
    { date: '2024-11-19' }, { competition: 'UEFA Euro' }, { team: 'Barcelona' },
    { sources: [espn, espn] }, { sources: [espn, nations.sources[1]] },
    { sources: [{ ...espn, url: espn.url.replace('362150', '1234') }, second] },
    { stats: { fouls_drawn: 0, key_passes: 1 } }, { stats: { fouls_drawn: null } },
  ]) assert.throws(() => validateSupplement({ ...row, ...change }), /Invalid supplemental evidence/);
});
