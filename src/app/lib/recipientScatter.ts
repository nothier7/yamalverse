import { summarizeRecipientFinishing, type FinishingRow } from './recipientFinishing.ts';
import type { RecipientShot } from './recipientShots.ts';
import type { ChanceCreationFilters } from './chanceCreation.ts';

type Scope = {
  shots: readonly RecipientShot[];
  filters: Pick<ChanceCreationFilters, 'minimum' | 'player'>;
};

export function recipientScatter({ shots, filters: { minimum, player } }: Scope) {
  const { groups, excludedShots } = summarizeRecipientFinishing(shots);
  const plots = groups.map(group => {
    const rows = group.rows.filter(r => r.shots >= minimum);
    const focus = rows.find(r => r.slug === player) ?? null;
    return {
      model: group.model, minimum, rows, focus,
      shots: rows.reduce((sum, r) => sum + r.shots, 0),
      goals: rows.reduce((sum, r) => sum + r.goals, 0),
      xg: Number(rows.reduce((sum, r) => sum + r.xg, 0).toFixed(12)),
      eligible: group.rows.length,
    };
  });
  // A selected player can have more shots under the smaller model.
  plots.sort((a, b) => (b.focus?.shots ?? 0) - (a.focus?.shots ?? 0) || b.shots - a.shots);
  return { plots, excludedShots };
}

export function recipientScatterCard(report: Scope) {
  const { plots, excludedShots } = recipientScatter(report);
  const [chart, other] = plots;
  if (!chart?.rows.length || (report.filters.player && !chart.focus)) return null;
  return { ...chart, omitted: other?.model, excludedShots };
}

export function scatterAxes(rows: readonly FinishingRow[]) {
  const peak = Math.max(1, ...rows.map(r => r.shots));
  const step = [1, 2, 5, 10, 20, 25, 50].find(n => n * 6 >= peak) ?? Math.ceil(peak / 5);
  const maxShots = Math.ceil(peak / step) * step;
  const high = Math.max(0, ...rows.map(r => r.difference));
  const low = Math.min(0, ...rows.map(r => r.difference));
  const interval = [0.1, 0.2, 0.5, 1, 2, 5].find(n => n * 5 >= high - low) ?? Math.ceil((high - low) / 5);
  const top = Math.max(1, Math.ceil(high / interval)), bottom = Math.max(1, Math.ceil(-low / interval));
  const y = (delta: number) => (top - delta / interval) / (top + bottom);
  return {
    xTicks: Array.from({ length: maxShots / step + 1 }, (_, i) => ({ value: step * i, x: step * i / maxShots })),
    yTicks: Array.from({ length: top + bottom + 1 }, (_, i) => ({
      value: Number(((top - i) * interval).toFixed(1)), y: i / (top + bottom),
    })),
    zero: y(0),
    points: rows.map(({ shots, difference }) => ({ x: shots / maxShots, y: y(difference) })),
  };
}

// Keep marks at their real coordinates. Only the optional captions can move.
export function scatterCaptions(rows: readonly FinishingRow[], focus: number, width: number, height: number, font: number) {
  const { points } = scatterAxes(rows);
  const positions = points.map(p => ({ x: p.x * width, y: p.y * height }));
  const gap = Math.max(14, Math.round(font * 0.85));
  const blocked = positions.map(({ x, y }) => ({ left: x - gap, right: x + gap, top: y - gap, bottom: y + gap }));
  const volume = rows.map((row, i) => ({ shots: row.shots, i })).sort((a, b) => b.shots - a.shots);
  const priority = new Set([focus, 0, rows.length - 1, ...volume.map(p => p.i)]);
  const labels = [];
  for (const i of priority) {
    const position = positions[i];
    if (!position) continue;
    const { x, y } = position;
    const label = rows[i].name;
    const w = label.length * font * 0.57 + 8, h = font * 1.4;
    const center = x - w / 2;
    for (const [left, top] of [[x + gap, y - h / 2], [x - gap - w, y - h / 2], [center, y - h - gap], [center, y + gap]]) {
      const right = left + w, bottom = top + h;
      if (left < 0 || right > width || top < 0 || bottom > height) continue;
      if (blocked.some((b, j) => i !== j && left < b.right + 6 && right > b.left - 6 &&
        top < b.bottom + 4 && bottom > b.top - 4)) continue;
      blocked.push({ left, right, top, bottom });
      labels.push({ index: i, label, x: (left + w / 2) / width, y: (top + h / 2) / height });
      break;
    }
    if (labels.length >= 6) break;
  }
  return labels;
}
