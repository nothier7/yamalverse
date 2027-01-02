import type { HonourOccurrence } from './honoursTimeline';
import type { Honour } from './honoursData';

export type HonourFilter = 'all' | 'team' | 'individual' | 'selection';

export function matchesFilter(honour: Honour, filter: HonourFilter) {
  if (filter === 'all') return true;
  if (honour.category === 'team') return filter === 'team';
  return honour.kind === 'selection' ? filter === 'selection' : filter === 'individual';
}

export function awardTotals(entries: readonly (Honour | HonourOccurrence)[]) {
  let player = 0, goal = 0, selection = 0;
  for (const entry of entries) {
    // The catalogue groups repeat wins; the timeline already has one row per edition.
    const honour = 'honour' in entry ? entry.honour : entry;
    const count = 'honour' in entry ? 1 : entry.seasons.length;
    if (honour.category === 'team') continue;
    if (honour.kind === 'selection') selection += count;
    else if (honour.kind === 'goal') goal += count;
    else player += count;
  }
  return { player, goal, selection, wins: player + goal };
}

export function groupHonours(entries: readonly HonourOccurrence[]) {
  const trophies: HonourOccurrence[] = [];
  const selections: HonourOccurrence[] = [];
  const awards = new Map<string, HonourOccurrence[]>();
  for (const entry of entries) {
    if (entry.honour.category === 'team') {
      trophies.push(entry);
      continue;
    }
    if (entry.honour.kind === 'selection') {
      selections.push(entry);
      continue;
    }
    const group = awards.get(entry.period);
    if (group) group.push(entry);
    else awards.set(entry.period, [entry]);
  }
  return [
    ...(trophies.length ? [{ period: null, entries: trophies, kind: 'team' }] : []),
    ...[...awards].sort(([a], [b]) => a.localeCompare(b)).map(([period, entries]) => ({ period, entries, kind: 'individual' })),
    ...(selections.length ? [{ period: null, entries: selections, kind: 'selection' }] : []),
  ];
}
