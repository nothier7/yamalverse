import coverage from '../../../scripts/backfills/365scores-shot-gaps.json' with { type: 'json' };
import placements from '../../../scripts/backfills/365scores-goal-placement.json' with { type: 'json' };
import type { ShotPoint } from './shotMap.ts';

const reports = new Map(coverage.reports.map(row => [row.id, row]));
const targets = new Map(placements.placements.map(p => [p.key, p]));
type Source = typeof coverage.reports[number];

// Measured on matching Barcelona shots, tested on Spain (shot-calibration.json).
// The native axes are not uniform percentages of a 105 × 68 m pitch.
const depth = [[69.5, 73.47524], [79.6, 84.85], [83, 88.5], [88.5, 94], [94.2, 99.5], [98.9, 103.9569]];
const width = [[0, 0], [21.1, 13.84], [36.8, 24.84], [40, 26.69], [44.2, 30.22], [45.2, 30.34], [50, 34]];

function interpolate(value: number, anchors: number[][]) {
  const index = anchors.findIndex(([x]) => x >= value);
  if (index < 0 || value < anchors[0][0]) throw new Error('Outside shot calibration');
  if (index === 0) return anchors[0][1];
  const [start, from] = anchors[index - 1], [end, to] = anchors[index];
  return from + (to - from) * (value - start) / (end - start);
}

export function shotOrigin(side: number, line: number) {
  const lateral = interpolate(Math.min(line, 100 - line), width);
  return { x: interpolate(side, depth), y: line <= 50 ? lateral : 68 - lateral };
}

export function placement(y: number, z: number) {
  if (y < 45.2 || y > 54.8 || z < 0 || z > 38) throw new Error('Outside goal frame');
  return { goalY: 34 + (y - 50) * 7.32 / 9.6, goalZ: z * 2.44 / 38 };
}

function resultOf(result: string) {
  switch (result) {
    case 'Goal': return 'goal';
    case 'Saved': return 'saved';
    case 'Blocked': return 'blocked';
    case 'Missed': return 'miss';
    case 'Post': return 'post';
    default: throw new Error('Unsupported supplemental shot result');
  }
}

function point(r: Source, s: Source['shots'][number]): ShotPoint {
  const target = targets.get(s.key);
  const result = resultOf(s.result);
  if ((result === 'goal' || result === 'saved') !== Boolean(target) || (target && target.id !== r.id))
    throw new Error('Mismatched shot placement ' + s.key);
  const part = s.bodyPart === 'Left foot' ? 'left' : s.bodyPart === 'Right Foot' ? 'right' : null;
  if (!part) throw new Error('Unsupported body part ' + s.key);
  return {
    provider: '365Scores', id: '365:' + s.key, match: r.id, date: r.date, opponent: r.opponent,
    minute: s.time.replaceAll(' ', '').replace("'", '′'), result, part,
    ...shotOrigin(s.side, s.line),
    ...(target ? placement(target.y, target.z) : { goalY: null, goalZ: null }),
    xg: Number(s.xg), xgot: s.xgot === '-' ? null : Number(s.xgot),
  };
}

// Match the reviewed FotMob fixture, never replace a published map (including []).
export function supplementalSource(r: Pick<Source, 'id' | 'date' | 'team' | 'score' | 'opponent'> & {
  shots: readonly unknown[] | null; goals: number; total_shots: number | null;
}) {
  if (r.shots !== null) return null;
  const extra = reports.get(r.id);
  if (!extra || r.date !== extra.date || r.team !== extra.team || r.score !== extra.score ||
      r.opponent !== extra.opponent || r.goals !== extra.lineup.goals || r.total_shots !== extra.lineup.shots) return null;
  return { url: extra.url, points: extra.shots.map(s => point(extra, s)) };
}
