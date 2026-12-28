import type { ChanceCreationFilters } from './chanceCreation.ts';
import type { RecipientShot } from './recipientShots.ts';

type Interval = { low: number; high: number };
export type Classification = { bigChance: boolean; source: string; url: string };
type Attempt = RecipientShot & { classification: Classification | null };
type Fixture = { id: number; team: string; opponent: string; date: string; gap: boolean; created: number | null };
type Game = Omit<Fixture, 'gap' | 'created'> & Interval & {
  created: number;
  candidates: Attempt[];
  forced: boolean;
};

export function intervalLabel({ low, high }: Interval) {
  return low === high ? String(low) : low + '–' + high;
}

// A match gives a fixed budget of big chances. Assign the remaining flags to
// every other eligible shot first (minimum), or to this set first (maximum).
// An interval never chooses the likeliest shooter or uses an xG threshold.
export function missedBounds(attempts: readonly Attempt[], created: number, player = '') {
  if (!Number.isSafeInteger(created) || created < 0) return null;
  let free = 0, remaining = created, confirmed = 0, available = 0;
  const candidates: Attempt[] = [];
  for (const shot of attempts) {
    const big = shot.classification?.bigChance;
    if (big === undefined) free++;
    if (big) remaining--;
    if (shot.outcome === 'goals' || (player && player !== shot.slug) || big === false) continue;
    if (big) confirmed++;
    else available++;
    candidates.push(shot);
  }
  if (remaining < 0 || remaining > free) return null;
  const low = confirmed + Math.max(0, remaining - (free - available));
  const high = confirmed + Math.min(available, remaining);
  return { low, high, forced: remaining === free,
    candidates: remaining ? candidates : candidates.filter(s => s.classification?.bigChance) };
}

function total(rows: Interval[]) {
  return rows.reduce(({ low, high }, r) => ({ low: low + r.low, high: high + r.high }), { low: 0, high: 0 });
}

export function analyzeBigChances(
  { shots, counts, filters }: { shots: readonly RecipientShot[]; counts: readonly Fixture[]; filters: Pick<ChanceCreationFilters, 'player'> },
  flags: ReadonlyMap<string, Classification>,
) {
  const byMatch = new Map<number, Attempt[]>();
  for (const shot of shots) {
    const attempts = byMatch.get(shot.match) ?? [];
    attempts.push({ ...shot, classification: flags.get(shot.key) ?? null });
    byMatch.set(shot.match, attempts);
  }
  const games: Game[] = [];
  const excluded: Fixture[] = [];
  const peers = new Map<string, { name: string; slug: string; bounds: Interval[] }>();
  const player = filters.player;
  for (const fixture of counts) {
    const { gap, created, ...match } = fixture;
    const attempts = byMatch.get(match.id) ?? [];
    const relevant = !player || attempts.some(s => s.slug === player);
    const bounds = gap || created === null ? null : missedBounds(attempts, created, player);
    if (created === null || !bounds) {
      if (relevant) excluded.push(fixture);
      continue;
    }
    if (relevant) games.push({ ...match, created, ...bounds });
    for (const [slug, name] of new Map(attempts.map(s => [s.slug, s.name]))) {
      const row = peers.get(slug) ?? { name, slug, bounds: [] };
      const range = missedBounds(attempts, created, slug);
      if (range) row.bounds.push(range);
      peers.set(slug, row);
    }
  }
  const rows = [...peers.values()].map(({ name, slug, bounds }) => ({ name, slug, ...total(bounds) }))
    .sort((a, b) => b.low - a.low || b.high - a.high || a.slug.localeCompare(b.slug));
  return { ...total(games), rows, excluded, games, exact: games.filter(g => g.low === g.high).length,
    created: player ? null : games.reduce((sum, g) => sum + g.created, 0) };
}

export type BigChancesSummary = ReturnType<typeof analyzeBigChances>;
