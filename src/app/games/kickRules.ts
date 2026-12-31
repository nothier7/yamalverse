import { randomFor } from './dailyRandom.ts';

export type Point = { x: number; y: number };
export type Strike = { aim: Point; bend: number; tick: number };
export const shots = 5;
export const cycle = 1200; // hundredths of a second
export const wallTime = 0.62;
export const ballY = 332;
export const ballSize = (t: number) => 22 - 13 * t;
export const net = { left: 123, right: 517, top: 54, bottom: 185 };

export function freeKick(day: number, index: number) {
  const random = randomFor(day, 41 + index);
  const side = random() < .5 ? -1 : 1;
  const start = 320 + side * (35 + Math.round(random() * 70) + 16 * index);
  const centre = start + (320 - start) * wallTime;
  const count = [2, 3, 3, 4, 4][index];
  // Shift the wall across the most extreme curling lane on later kicks.
  // A fixed top-corner routine should not beat an entire set.
  const coveredSide = (index % 2 === 0 ? 1 : -1) * (randomFor(day, 61)() < .5 ? 1 : -1);
  const offset = (random() - .5) * 36 + (index < 2 ? 0 : coveredSide * 149);
  const wall = Array.from({ length: count }, (_, i) => ({
    x: Math.round(centre + offset + (i - (count - 1) / 2) * 48),
    y: (index < 2 ? 128 - 12 * index : 78) + Math.round(random() * 9),
  }));
  if (index >= 2) wall.push({ x: Math.round(centre), y: 87 });
  return { start, wall, phase: Math.round(random() * cycle), index };
}
export type Kick = ReturnType<typeof freeKick>;

// Both rhythms loop; record the frame seen at strike time, not an outcome.
export function rhythm(kick: Kick, tick: number) {
  const phase = (tick + kick.phase) * 2 * Math.PI / cycle;
  const keeper = Math.round(320 + (95 + kick.index * 7) * Math.sin(phase * 3));
  const needle = Math.sin(phase * (5 + kick.index) + kick.index);
  return { keeper, needle };
}

export const sweetSpot = 0.2;

export function arc(start: number, finish: Point, bend: number) {
  return (t: number) => {
    const curve = 4 * t * (1 - t);
    return {
      x: start + (finish.x - start) * t + bend * 105 * curve,
      y: ballY + (finish.y - ballY) * t - 56 * curve,
    };
  };
}

export function shotPath(kick: Kick, shot: Strike) {
  const { keeper, needle } = rhythm(kick, shot.tick);
  const drift = Math.round(Math.sign(needle) * Math.max(0, Math.abs(needle) - sweetSpot) * 196);
  const finish = { x: shot.aim.x + drift, y: shot.aim.y - Math.round(Math.abs(drift) * .29) };
  const position = arc(kick.start, finish, shot.bend);
  const cross = position(wallTime);
  const r = ballSize(wallTime);
  const block = kick.wall.some(p =>
    Math.hypot(cross.x - p.x, cross.y - p.y - 13) <= r + 13 ||
    (Math.abs(cross.x - p.x) <= 22 + r && cross.y >= p.y + 27 - r));
  const { x, y } = finish;
  const reach = 48 + 10 * kick.index;
  const dive = Math.max(-reach, Math.min(reach, x - keeper));
  const stop = Math.hypot((x - keeper - dive) / 46, (y - 126) / 64) <= 1;
  const frame = Math.min(x - net.left, net.right - x, y - net.top, net.bottom - y);
  const verdict = block ? 'Wall' : frame < -9 ? (y < net.top ? 'Over' : 'Wide')
    : frame < 9 ? 'Woodwork' : stop ? 'Saved' : 'Goal';
  return { verdict, position, keeper, dive, drift, end: block ? wallTime : 1 };
}

export function packKick({ aim, bend, tick }: Strike) {
  return ((aim.x * 256 + aim.y) * 3 + bend + 1) * cycle + tick;
}

export function unpackKick(move: number): Strike {
  const packed = Math.floor(move / cycle);
  const xy = Math.floor(packed / 3);
  return { aim: { x: Math.floor(xy / 256), y: xy % 256 }, bend: packed % 3 - 1, tick: move % cycle };
}

export function validKickMove(_day: number, moves: readonly number[], choice: number) {
  if (moves.length >= shots || !Number.isSafeInteger(choice) || choice < 0) return false;
  const { x, y } = unpackKick(choice).aim;
  return x >= net.left && x <= net.right && y >= net.top && y <= net.bottom;
}

export function kickScore(day: number, moves: readonly number[]) {
  if (moves.length !== shots) return null;
  return moves.filter((move, i) => shotPath(freeKick(day, i), unpackKick(move)).verdict === 'Goal').length;
}
