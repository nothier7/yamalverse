import assert from 'node:assert/strict';
import test from 'node:test';
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import sheets from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };
import { checkTeamSheets } from './team-sheets.mjs';

const appearances = [...historic, ...sheets].filter(s => s.id !== null)
  .map(s => ({ ...s, start: s.selection === 'starting', result_score: s.score.replace('-', '–') }));

test('the reviewed window is chronological, with a single source and team sheet per fixture', () => {
  const all = [...historic, ...sheets];
  const dates = all.map(s => s.date);
  assert.deepEqual(dates, [...new Set(dates)].sort());
  assert.equal(new Set(all.map(s => s.url)).size, all.length);
  for (const s of all) {
    assert.match(s.url, /^https:\/\/site\.api\.espn\.com\/apis\/site\/v2\/sports\/soccer\/[\w.]+\/summary\?event=\d+$/);
    assert.equal(s.id === null, ['absent', 'unused'].includes(s.selection));
  }
});

test('autumn squads cover both competitive schedules without manufacturing appearances', () => {
  assert.equal(sheets.length, 31);
  assert.equal(new Set(appearances.map(s => s.id)).size, 208);
  for (const [team, fixtures, starts] of [['Barcelona', 25, 19], ['Spain', 6, 5]]) {
    assert.equal(sheets.filter(s => s.team === team).length, fixtures);
    assert.equal(sheets.filter(s => s.team === team && s.id !== null).length, starts);
  }
  for (const s of sheets) {
    assert.ok([22, 23].includes(s.squad));
    assert.equal(s.selection, s.id === null ? 'absent' : 'starting');
  }
  assert.deepEqual(checkTeamSheets([...appearances, { date: '2027-01-02' }]), []);
});

test('flag a missing or duplicated start, a score change, and appearances on unplayed dates', () => {
  const first = appearances[0];
  assert.equal(checkTeamSheets(appearances.slice(1))[0].date, first.date);
  assert.equal(checkTeamSheets([...appearances, first]).length, 1);
  assert.equal(checkTeamSheets([{ ...first, result_score: '0–5' }, ...appearances.slice(1)]).length, 1);
  for (const date of ['2026-11-12', '2026-12-05', '2026-12-06']) {
    assert.equal(checkTeamSheets([...appearances, { ...first, date }]).length, 1);
  }
});
