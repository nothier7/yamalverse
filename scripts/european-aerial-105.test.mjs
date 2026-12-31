import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import archive from './backfills/recoveries-fotmob.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const evidence = () => JSON.parse(readFileSync(new URL('./backfills/european-aerial-105.json', import.meta.url)));

test('FotMob fills only the 25 Champions League appearances lacking a complete aerial pair', () => {
  const { reports, through } = evidence();
  const prior = new Set([136, 140, 143, 146, 151, 154, 167, 170, 175, 177, 223, 336]);
  const games = archive.filter(r => r.team === 'Barcelona' && r.competition === 'Champions Lg' && r.date <= through);
  const missing = games.filter(r => !prior.has(r.id)).sort((a, b) => a.id - b.id);
  assert.equal(games.length, 37);
  assert.equal(missing.length, 25);
  assert.deepEqual(reports.map(r => r.id), missing.map(r => r.id));
  assert.equal(new Set(reports.map(r => r.url)).size, 25);
});

test('every public player link matches a reviewed fixture and an explicit zero-attempt fraction', () => {
  const { reports, player, fotmobPlayerId, team, competition } = evidence();
  const sheets = [...historic, ...autumn];
  assert.deepEqual([player, fotmobPlayerId, team, competition], ['Lamine Yamal', 1467236, 'Barcelona', 'Champions Lg']);
  for (const row of reports) {
    const match = archive.find(r => r.id === row.id);
    const sheet = sheets.find(r => r.id === row.id);
    for (const source of [match, sheet]) {
      assert.deepEqual([source.date, source.team, source.opponent, source.competition, source.score],
        [row.date, team, row.opponent, competition, row.score]);
    }
    assert.match(row.url, /^https:\/\/www\.fotmob\.com\/match\/\d+\?player=1467236$/);
    assert.equal(row.url, match.url);
    assert.deepEqual([row.aerial_won, row.aerial_total], [0, 0]);
  }
});
