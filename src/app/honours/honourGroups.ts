import type { HonourOccurrence } from './honoursTimeline';

export function groupHonours(entries: readonly HonourOccurrence[]) {
  const trophies: HonourOccurrence[] = [];
  const awards = new Map<string, HonourOccurrence[]>();
  for (const entry of entries) {
    if (entry.honour.category === 'team') {
      trophies.push(entry);
      continue;
    }
    const group = awards.get(entry.period);
    if (group) group.push(entry);
    else awards.set(entry.period, [entry]);
  }
  return [
    ...(trophies.length ? [{ period: null, entries: trophies }] : []),
    ...[...awards].sort(([a], [b]) => a.localeCompare(b)).map(([period, entries]) => ({ period, entries })),
  ];
}
