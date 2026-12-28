import type { FoulMapData } from './foulMap';

export const foulZones = ['all', 'right', 'defensive', 'attacking', 'penalty', 'left'] as const;
export const foulCardFilters = ['all', 'yellow', 'second-yellow', 'red'] as const;
export type FoulZone = typeof foulZones[number];
export type FoulCardFilter = typeof foulCardFilters[number];
type Match = FoulMapData['matches'][number];
type Foul = Match['events'][number] & { match: Omit<Match, 'events'> };

export const foulColors = {
  right: '#5eead4', defensive: '#8bc2ff', attacking: '#c4b5fd', penalty: '#fcd34d', left: '#fda4af',
} satisfies Record<Exclude<FoulZone, 'all'>, string>;
export const foulCardColors = {
  yellow: '#ffdc3e', 'second-yellow': '#ff5567', red: '#ff5567',
} satisfies Record<Exclude<FoulCardFilter, 'all'>, string>;

// Unlike the standalone share link, the current page also owns scatter filters.
export function foulMapLocation({ search, hash }: Pick<URL, 'search' | 'hash'>, zone: FoulZone, card: FoulCardFilter) {
  const params = new URLSearchParams(search);
  params.set('view', 'map');
  if (zone === 'all') params.delete('zone');
  else params.set('zone', zone);
  if (card === 'all') params.delete('card');
  else params.set('card', card);
  return '?' + params + hash;
}

// The navigator and the image must agree even when a foul cannot be plotted.
export function foulBreakdown(data: FoulMapData, zone: FoulZone, card: FoulCardFilter) {
  const zones: Record<FoulZone, number> = { all: 0, right: 0, defensive: 0, attacking: 0, penalty: 0, left: 0 };
  const cards: Record<FoulCardFilter, number> = { all: 0, yellow: 0, 'second-yellow': 0, red: 0 };
  const fouls: Foul[] = [];
  for (const { events, ...match } of data.matches) {
    for (const event of events) {
      const inZone = zone === 'all' || event.zone === zone;
      const kind = event.card?.kind;
      const matchesCard = card === 'all' || kind === card;
      if (matchesCard) {
        zones.all++;
        zones[event.zone]++;
      }
      if (inZone) {
        cards.all++;
        if (kind) cards[kind]++;
      }
      if (inZone && matchesCard) fouls.push({ ...event, match });
    }
  }
  return { fouls, zones, cards };
}

export function selectFouls(data: FoulMapData, zone: FoulZone, card: FoulCardFilter) {
  return foulBreakdown(data, zone, card).fouls;
}
