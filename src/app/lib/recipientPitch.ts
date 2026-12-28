import { frames, position } from '../shot-map/geometry.ts';
import type { RecipientShot } from './recipientShots';

type Origin = Pick<RecipientShot, 'x' | 'y' | 'model'>;
type Point = { x: number; y: number };
type Mark = Point & Pick<RecipientShot, 'key' | 'outcome'>;

export function recipientPosition({ x, y, model }: Origin) {
  if (!model || x === null || y === null || !Number.isFinite(x) || !Number.isFinite(y) ||
      x < 52.5 || x > 105 || y < 0 || y > 68) return null;
  return position({ x, y, goalY: null, goalZ: null }, 'pitch');
}

export function recipientPitch(shots: readonly RecipientShot[]) {
  const marks: Mark[] = [];
  const missing: RecipientShot[] = [];
  for (const shot of shots) {
    const point = recipientPosition(shot);
    if (point) marks.push({ ...point, key: shot.key, outcome: shot.outcome });
    else missing.push(shot);
  }
  return { marks, missing };
}

export type PitchSelection = { kind: 'tap'; key: string; nearest: string } | { kind: 'step'; key: string };

// Distances are in CSS pixels, so even a narrow pitch has a 44px hit area.
// Another tap on the same cluster walks the overlaps without moving a mark.
export function pickRecipient(marks: readonly Mark[], tap: Point & { width: number }, current?: PitchSelection) {
  const scale = tap.width / frames.pitch.width;
  if (!(scale > 0)) return current;
  const hits = marks.map(mark => ({
    ...mark, distance: Math.hypot(mark.x * scale - tap.x, mark.y * scale - tap.y),
  })).filter(hit => hit.distance <= 22).sort((a, b) =>
    a.distance - b.distance || Number(b.outcome === 'goals') - Number(a.outcome === 'goals'));
  const first = hits[0];
  if (!first) return current;
  const cluster = hits.filter(hit => hit.distance <= first.distance + 8);
  const previous = current?.kind === 'tap' && current.nearest === first.key
    ? cluster.findIndex(hit => hit.key === current.key) : -1;
  const next = cluster[previous + 1] ?? first;
  return { kind: 'tap', key: next.key, nearest: first.key } satisfies PitchSelection;
}
