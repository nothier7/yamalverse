import type { ChanceCreationReport } from './chanceCreation.ts';
import type { RecipientShot } from './recipientShots.ts';

// The archive reconciles scorer and assist IDs before building these shots.
// The same player's Barcelona and Spain goals belong to one connection.
export function assistNetwork(report: Pick<ChanceCreationReport, 'selected' | 'shots'>) {
  const byScorer = new Map<number, RecipientShot[]>();
  const seen = new Set<string>();
  const goals: RecipientShot[] = [];
  let club = 0;
  for (const shot of report.shots) {
    if (shot.outcome !== 'goals' || (shot.team !== 'Barcelona' && shot.team !== 'Spain') || seen.has(shot.key)) continue;
    seen.add(shot.key);
    if (shot.team === 'Barcelona') club++;
    const group = byScorer.get(shot.player);
    if (group) group.push(shot);
    else byScorer.set(shot.player, [shot]);
    if (!report.selected || report.selected.id === shot.player) goals.push(shot);
  }

  const rows = Array.from(byScorer, ([id, events]) => {
    const { name, slug } = events[0];
    const club = events.filter(e => e.team === 'Barcelona').length;
    return { id, name, slug, assists: events.length, matches: new Set(events.map(e => e.match)).size,
      club, spain: events.length - club, rank: 0 };
  }).sort((a, b) => b.assists - a.assists || a.name.localeCompare(b.name, 'en') || a.id - b.id);
  rows.forEach((row, i) => {
    const previous = rows[i - 1];
    row.rank = previous?.assists === row.assists ? previous.rank : i + 1;
  });
  const selected = rows.find(row => row.id === report.selected?.id);
  return { rows, selected, goals, matches: new Set(goals.map(e => e.match)).size,
    total: seen.size, club, spain: seen.size - club };
}

export type AssistNetworkData = ReturnType<typeof assistNetwork>;
type Scorer = AssistNetworkData['rows'][number];

// Rank alternates across the two wings. Coordinates are purely diagrammatic:
// there is no field position or inferred direction of play in this layout.
export function networkLayout(rows: Scorer[], width = 100, height = 100) {
  const peak = rows[0]?.assists ?? 1;
  return rows.map((row, i) => {
    const left = i % 2 === 0;
    const slots = left ? Math.ceil(rows.length / 2) : Math.floor(rows.length / 2);
    const y = Number(((Math.floor(i / 2) + 0.5) * height / slots).toFixed(2));
    const start = Number((height / 2 + (y - height / 2) * 0.08).toFixed(2));
    const bend = (left ? 0.25 : 0.75) * width;
    const path = 'M' + width / 2 + ' ' + start + ' C' + bend + ' ' + start + ' ' +
      bend + ' ' + y + ' ' + (left ? 0 : width) + ' ' + y;
    return { row, left, y, path, weight: row.assists / peak };
  });
}
