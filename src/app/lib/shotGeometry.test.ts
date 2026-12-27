import test from 'node:test';
import assert from 'node:assert/strict';
import events from '../../../scripts/backfills/fotmob-shot-events.json' with { type: 'json' };
import { nearest, position, radius } from '../shot-map/geometry.ts';

const reviewed = events.reports.filter(report => report.date <= '2026-12-02').sort((a, b) => a.date.localeCompare(b.date));
type Shot = NonNullable<typeof reviewed[number]['shots']>[number];
const shots = reviewed.flatMap<Shot>(report => report.shots ?? []);
const target = shots.filter(shot => shot.isOnTarget && !shot.isBlocked);

function coords({ x, y, goalCrossedY, goalCrossedZ }: Shot) {
  return { x, y, goalY: goalCrossedY, goalZ: goalCrossedZ };
}

test('all reviewed attempts fit the attacking half and only unblocked shots on target belong on the goal', () => {
  assert.equal(shots.length, 675);
  assert.equal(target.length, 238);
  for (const shot of shots) {
    const { x, y } = position(coords(shot), 'pitch');
    assert.ok(x >= 20 && x <= 700 && y >= 24 && y <= 549, String(shot.id));
    const size = radius({ xg: shot.expectedGoals }, 'pitch');
    assert.ok(size >= 3 && size <= 12);
  }
  for (const shot of target) {
    const { x, y } = position(coords(shot), 'goal');
    assert.ok(x >= 30.6 && x <= 689.4 && y >= 30.2 && y <= 249.8, String(shot.id));
  }
});

test('the penalty spot and goal centre align; the May 2025 Clásico goal goes right to bottom left', () => {
  const centre = { x: 94, y: 34, goalY: 34, goalZ: 1.22 };
  assert.deepEqual(position(centre, 'pitch'), { x: 360, y: 134 });
  assert.deepEqual(position(centre, 'goal'), { x: 360, y: 140 });
  const goal = reviewed.find(row => row.id === 249)?.shots?.find(s => s.eventType === 'Goal');
  assert.ok(goal);
  assert.ok(position(coords(goal), 'pitch').x > 360);
  const end = position(coords(goal), 'goal');
  assert.ok(end.x < 360 && end.y > 140);
});

test('tap selects the closest attempt, prefers the latest on exact ties, and ignores distant taps', () => {
  const points = [{ x: 340, y: 200 }, { x: 345, y: 198 }, { x: 345, y: 198 }];
  assert.equal(nearest(points, { x: 341, y: 200 }, 10), 0);
  assert.equal(nearest(points, { x: 345, y: 199 }, 10), 2);
  assert.equal(nearest(points, { x: 360, y: 200 }, 10), -1);
  assert.equal(nearest([], points[0], 10), -1);
});
