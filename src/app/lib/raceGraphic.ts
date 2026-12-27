import { chartColors as c } from './chartColors.ts';
import { type Metric, type Player, type Score } from './careerRace.ts';

export const playerStyle = {
  yamal: { color: c.focus, dash: 'none' },
  messi: { color: c.peer, dash: '9 7' },
  ronaldo: { color: c.gold, dash: '1 7' },
} satisfies Record<Player, { color: string; dash: string }>;

// All three players share the same scale; unknown totals have no bar at all.
export function raceStandings(score: Score, stat: Metric) {
  const peak = Math.max(1, ...score.entries.map(({ line }) => line[stat] ?? 0));
  return score.entries.map(({ player, line }) => {
    const value = line[stat];
    return { player, line, proportion: value === null ? null : value / peak };
  });
}

// Move labels, not data points. Ties share a marker but each player gets a separate label.
export function raceMarkers({ score, stat, y, min, max, spacing }: {
  score: Score; stat: Metric; y: (value: number) => number;
  min: number; max: number; spacing: number;
}) {
  const marks = score.entries.flatMap(({player, line}) => {
    const value = line[stat];
    if (value === null) return [];
    const at = y(value);
    return [{ player, value, at, label: at, ties: 0 }];
  }).sort((a, b) => b.value - a.value);
  let next = min;
  for (const m of marks) {
    m.label = Math.max(next, m.at);
    next = m.label + spacing;
  }
  next = max;
  let ties = 0;
  for (let i = marks.length - 1; i >= 0; i--) {
    const m = marks[i];
    ties = marks[i + 1]?.value === m.value ? ties + 1 : 0;
    m.ties = ties;
    m.label = Math.min(next, m.label);
    next = m.label - spacing;
  }
  return marks;
}
