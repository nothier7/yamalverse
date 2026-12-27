import assert from 'node:assert/strict';
import test from 'node:test';
import { worldCupMoments } from '../src/app/competitions/worldCupMoments.ts';
import archive from './backfills/fifa-possession-contests.json' with { type: 'json' };
import defense from './backfills/fifa-distribution-defense.json' with { type: 'json' };
import networks from './backfills/fifa-pass-partners.json' with { type: 'json' };

const { reports } = archive;
const fields = ['aerialDuelsWon', 'physicalDuelsWon', 'possessionContestsWon', 'clearances'];

test('Spain #19: match the Out of Possession pages and Spain row counts to the eight reports', () => {
  assert.deepEqual([archive.provider, archive.player, archive.team, archive.shirt, reports.length],
    ['FIFA', 'Lamine Yamal', 'Spain', 19, 8]);
  for (const [i, { id, date, opponent, source, page, spainRows }] of reports.entries()) {
    const game = worldCupMoments[i];
    const { defending } = defense.reports[i];
    assert.deepEqual([id, date, opponent], [game.id, game.date, game.opponent]);
    assert.deepEqual([id, source, page], [defense.reports[i].id, defense.reports[i].source, defending.page]);
    assert.equal(page, game.fifa.blocksPage);
    assert.equal(source, networks.reports[i].source);
    assert.equal(spainRows, Object.keys(networks.reports[i].sent).length + 1);
  }
});

test('keep printed zeroes and both contest wins, even with no aerial or physical duel wins', () => {
  for (const { id, player, spain } of reports) {
    for (const side of [player, spain]) {
      assert.deepEqual(Object.keys(side).sort(), [...fields].sort());
      for (const n of Object.values(side)) assert.ok(Number.isSafeInteger(n) && n >= 0);
    }
    for (const field of fields) assert.ok(player[field] <= spain[field]);
    assert.deepEqual(fields.map(field => player[field]), [0, 0, id === 311 || id === 314 ? 1 : 0, 0]);
  }
  const totals = fields.map(field => reports.reduce((sum, row) => sum + row.spain[field], 0));
  assert.deepEqual(totals, [112, 9, 143, 154]);
});
