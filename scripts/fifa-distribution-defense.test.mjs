import assert from 'node:assert/strict';
import test from 'node:test';
import { worldCupMoments } from '../src/app/competitions/worldCupMoments.ts';
import detail from './backfills/fifa-distribution-defense.json' with { type: 'json' };
import progression from './backfills/fifa-progressions-detail.json' with { type: 'json' };

test('Spain #19: match the distribution and defending pages to the eight official reports', () => {
  const games = detail.reports;
  assert.equal(games.length, 8);
  const total = read => games.reduce((sum, row) => sum + read(row), 0);
  for (const [i, { id, source, distribution: p, defending: d }] of games.entries()) {
    const game = worldCupMoments[i];
    assert.equal(id, game.id);
    assert.equal(source, progression.reports[i].source);
    assert.equal(p.page, progression.reports[i].page);
    assert.equal(d.page, game.fifa.blocksPage);
    assert.equal(p.goals, game.goals);
    assert.equal(d.blocks, game.fifa.blocks);
    assert.ok([...Object.values(p), ...Object.values(d)].every(n => Number.isSafeInteger(n) && n >= 0));
    assert.equal(Math.round(p.completed * 100 / p.attempted), p.percent);
    assert.ok(p.completed <= p.attempted && p.crossesCompleted <= p.crosses && d.tacklesWon <= d.tackles);
  }
  assert.deepEqual(['attempted', 'completed', 'crosses', 'crossesCompleted', 'shots'].map(k => total(r => r.distribution[k])),
    [265,225,40,8,27]);
  assert.deepEqual(['tackles', 'tacklesWon', 'direct', 'indirect', 'regains'].map(k => total(r => r.defending[k])),
    [22,6,27,120,13]);
});
