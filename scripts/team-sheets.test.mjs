import assert from 'node:assert/strict';
import test from 'node:test';
import sheets from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };
import { checkTeamSheets } from './team-sheets.mjs';

const appearances = sheets.filter(s => s.selection === 'starting')
  .map(s => ({ ...s, start: true, result_score: s.score.replace('-', '–') }));

test('autumn squads cover both competitive schedules without manufacturing appearances', () => {
  assert.equal(sheets.length, 31);
  assert.equal(new Set(sheets.map(s => s.date)).size, 31);
  assert.equal(new Set(sheets.map(s => s.url)).size, 31);
  assert.equal(new Set(appearances.map(s => s.id)).size, 24);
  for (const [team, fixtures, starts] of [['Barcelona', 25, 19], ['Spain', 6, 5]]) {
    assert.equal(sheets.filter(s => s.team === team).length, fixtures);
    assert.equal(appearances.filter(s => s.team === team).length, starts);
  }
  for (const s of sheets) {
    assert.ok([22, 23].includes(s.squad));
    assert.match(s.url, /^https:\/\/site\.api\.espn\.com\/apis\/site\/v2\/sports\/soccer\/[\w.]+\/summary\?event=\d+$/);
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
