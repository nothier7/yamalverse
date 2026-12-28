import type { ChanceCreationReport } from './chanceCreation.ts';
import type { RecipientShot } from './recipientShots.ts';

export const finishingSampleMinimum = 10;
type Model = NonNullable<RecipientShot['model']>;
type Counts = { shots: number; goals: number; xg: number };
type Totals = Counts & { difference: number };
type Recipient = Pick<RecipientShot, 'player' | 'name' | 'slug'>;
export type FinishingRow = Recipient & Totals & { smallSample: boolean };
export type FinishingGroup = Totals & { model: Model; rows: FinishingRow[] };

function totals({ shots, goals, xg }: Counts): Totals {
  // Keep the provider's precision through summation, then remove floating-point noise at zero.
  return { shots, goals, xg: Number(xg.toFixed(12)), difference: Number((goals - xg).toFixed(12)) };
}

export function summarizeRecipientFinishing(shots: readonly RecipientShot[]) {
  const byModel = new Map<Model, Map<number, Recipient & Counts>>();
  let excludedShots = 0, excludedGoals = 0;
  for (const { model, xg, player, name, slug, outcome } of shots) {
    const goal = Number(outcome === 'goals');
    if (!model || xg === null || !Number.isFinite(xg) || xg < 0 || xg > 1) {
      excludedShots++;
      excludedGoals += goal;
      continue;
    }
    const players = byModel.get(model) ?? new Map<number, Recipient & Counts>();
    const row = players.get(player) ?? { player, name, slug, shots: 0, goals: 0, xg: 0 };
    row.shots++;
    row.goals += goal;
    row.xg += xg;
    players.set(player, row);
    byModel.set(model, players);
  }
  const groups: FinishingGroup[] = Array.from(byModel, ([model, players]) => {
    const sum = { shots: 0, goals: 0, xg: 0 };
    const rows = Array.from(players.values(), row => {
      sum.shots += row.shots;
      sum.goals += row.goals;
      sum.xg += row.xg;
      return { ...row, ...totals(row), smallSample: row.shots < finishingSampleMinimum };
    });
    rows.sort((a, b) => b.difference - a.difference || b.shots - a.shots || a.player - b.player);
    return { model, rows, ...totals(sum) };
  });
  groups.sort((a, b) => b.shots - a.shots || a.model.localeCompare(b.model));
  return { groups, excludedShots, excludedGoals };
}

export function recipientFinishingCard({ shots, filters }: Pick<ChanceCreationReport, 'shots' | 'filters'>) {
  const { groups, excludedShots, excludedGoals } = summarizeRecipientFinishing(shots);
  const [best] = groups.map(group => ({
    group, focus: group.rows.find(row => row.slug === filters.player) ?? null,
  })).sort((a, b) => (b.focus?.shots ?? 0) - (a.focus?.shots ?? 0));
  if (!best || (filters.player && !best.focus)) return null;
  const omitted = groups.find(group => group !== best.group)?.model;
  return { ...best, omitted, excludedShots, excludedGoals };
}

export function finishingCardRows(group: FinishingGroup, focus: FinishingRow | null, square: boolean) {
  const limit = square ? 10 : 5;
  const ranked = group.rows.map((row, i) => ({ ...row, rank: i + 1 }));
  if (ranked.length <= limit) return ranked;
  const visible = new Set(ranked.filter(row => row.slug === focus?.slug));
  // Keep both extremes and the highlighted recipient, without renumbering the crop.
  for (let i = 0; visible.size < limit; i++) {
    visible.add(ranked[i % 2 === 0 ? i / 2 : ranked.length - (i + 1) / 2]);
  }
  return ranked.filter(row => visible.has(row));
}
