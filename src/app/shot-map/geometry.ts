import type { ShotPoint } from '../lib/shotMap';

export type View = 'pitch' | 'goal';

export const results = ['goal', 'saved', 'post', 'blocked', 'miss'] as const;
export const resultText = {
  en: { goal: 'Goal', saved: 'Saved', blocked: 'Blocked', miss: 'Off target', post: 'Woodwork' },
  es: { goal: 'Gol', saved: 'Parada', blocked: 'Bloqueo', miss: 'Fuera', post: 'Al palo' },
  fr: { goal: 'But', saved: 'Arrêt', blocked: 'Contré', miss: 'Non cadré', post: 'Montant' },
  pt: { goal: 'Gol', saved: 'Defesa', blocked: 'Bloqueio', miss: 'Fora', post: 'Na trave' },
  ca: { goal: 'Gol', saved: 'Aturada', blocked: 'Blocat', miss: 'Fora', post: 'Al pal' },
};

export const colors = {
  goal: '#ffce7a', saved: '#81dafa', blocked: '#f18c83', miss: '#a2b4d3', post: '#fb97d5',
} satisfies Record<ShotPoint['result'], string>;

// Both views face the goal. The attacking half is 68 × 52.5 m at 10 units/m;
// the goal is 7.32 × 2.44 m at 90 units/m. FotMob Y increases to the shooter's left.
export const frames = {
  pitch: {
    width: 720, height: 570,
    lines: 'M20 24H700V549H20Z M323.4 24V7H396.6V24 ' +
      'M158.4 24V189H561.6V24 M268.4 24V79H451.6V24 ' +
      'M286.9 189A91.5 91.5 0 0 0 433.1 189 M358 134H362 ' +
      'M268.5 549A91.5 91.5 0 0 1 451.5 549 M20 34A10 10 0 0 0 30 24 M690 24A10 10 0 0 0 700 34',
  },
  goal: {
    width: 720, height: 280,
    lines: 'M30.6 249.8V30.2H689.4V249.8 M8 249.8H712',
  },
};

type Coordinates = Pick<ShotPoint, 'x' | 'y' | 'goalY' | 'goalZ'>;
const round = (n: number) => Math.round(n * 10) / 10;

export function position(shot: Coordinates, view: View) {
  if (view === 'pitch') return { x: round(360 + (34 - shot.y) * 10), y: round(24 + (105 - shot.x) * 10) };
  if (shot.goalY === null || shot.goalZ === null) throw new Error('Missing goal placement');
  return { x: round(360 + (34 - shot.goalY) * 90), y: round(249.8 - shot.goalZ * 90) };
}

export function radius(shot: Pick<ShotPoint, 'xg'>, view: View) {
  return view === 'pitch' ? round(3 + Math.sqrt(shot.xg) * 9) : 6;
}

type Point = { x: number; y: number };

export function nearest(points: readonly Point[], target: Point, reach: number) {
  let best = reach ** 2;
  let index = -1;
  for (const [i, point] of points.entries()) {
    const d = (point.x - target.x) ** 2 + (point.y - target.y) ** 2;
    if (d <= best) {
      index = i;
      best = d;
    }
  }
  return index;
}
