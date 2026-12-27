import test from 'node:test';
import assert from 'node:assert/strict';
import sample from './backfills/shot-calibration.json' with { type: 'json' };
import extra from './backfills/365scores-shot-gaps.json' with { type: 'json' };
import targets from './backfills/365scores-goal-placement.json' with { type: 'json' };
import archive from './backfills/fotmob-shot-events.json' with { type: 'json' };
import { shotOrigin, placement, supplementalSource } from '../src/app/lib/supplementalShots.ts';

const byId = new Map(archive.reports.map(r => [r.id, r]));
const close = (a, b) => assert.ok(Math.abs(a - b) < 0.0001, String(a) + ' ≠ ' + b);

for (const [team, fixtures, count, onTarget] of [['Barcelona', 15, 112, 38], ['Spain', 10, 50, 16]]) {
  test(team + ' paired shot and goal coordinates agree with FotMob to within 0.1 mm per axis', () => {
    const reports = sample.reports.filter(r => byId.get(r.id)?.team === team);
    assert.equal(reports.length, fixtures);
    assert.equal(new Set(reports.map(r => r.gameId)).size, fixtures);
    const keys = new Set();
    let placements = 0;
    for (const r of reports) {
      const reference = byId.get(r.id);
      assert.equal(new URL(r.url).searchParams.get('gameId'), String(r.gameId));
      assert.equal(reference.shots.length, r.shots.length);
      for (const [index, s] of r.shots.entries()) {
        const event = reference.shots[index];
        assert.equal(event.id, s.event);
        assert.ok(s.key.endsWith(String(r.gameId)));
        keys.add(s.key);
        assert.equal(s.time, event.min + (event.minAdded ? ' + ' + event.minAdded : '') + "'");
        assert.equal(event.shotType.toLowerCase(), s.part.replaceAll(' ', '').toLowerCase());
        const outcome = event.isBlocked ? 'Blocked' : event.eventType === 'Goal' ? 'Goal' :
          event.isOnTarget ? 'Saved' : event.eventType === 'Post' ? 'Post' : 'Missed';
        assert.equal(s.result, outcome);
        const p = shotOrigin(s.side, s.line);
        close(p.x, event.x);
        close(p.y, event.y);
        if (event.isBlocked || !event.isOnTarget) continue;
        const goal = placement(s.y, s.z);
        close(goal.goalY, event.goalCrossedY);
        close(goal.goalZ, event.goalCrossedZ);
        placements++;
      }
    }
    assert.equal(keys.size, count);
    assert.equal(placements, onTarget);
  });
}

test('the missing maps have six independently linked placements and no invented goal points', () => {
  assert.equal(targets.placements.length, 6);
  const ids = new Set(targets.placements.map(s => s.key));
  const points = extra.reports.flatMap(r => supplementalSource(byId.get(r.id)).points);
  assert.equal(points.length, 16);
  for (const p of points) {
    assert.ok(p.x > 52.5 && p.x <= 105 && p.y > 0 && p.y < 68);
    if (p.result === 'saved' || p.result === 'goal') {
      assert.ok(ids.delete(p.id.split(':')[1]));
      assert.ok(p.goalY >= 30.34 && p.goalY <= 37.66 && p.goalZ >= 0 && p.goalZ <= 2.44);
    } else assert.deepEqual([p.goalY, p.goalZ], [null, null]);
  }
  assert.equal(ids.size, 0);
  const g = byId.get(218);
  for (const change of [{ shots: [] }, { score: '2-5' }, { goals: 2 }, { total_shots: null }]) {
    assert.equal(supplementalSource({ ...g, ...change }), null);
  }
  assert.throws(() => shotOrigin(56, 42));
  assert.throws(() => placement(47, 40));
});
