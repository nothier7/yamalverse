import { cardPath, type CardFormat } from './matchCardFormat.ts';
import { readMatchRating } from './matchSummary.ts';
import type { SiteLanguage } from './siteLanguages.ts';

export const styles = ['ink', 'club', 'paper'] as const;
export const formats = ['square', 'portrait', 'story'] as const;
export const statKeys = ['goals', 'assists', 'minutes', 'dribbles', 'key', 'accuracy', 'chances',
  'fouls', 'shooting', 'target', 'touches', 'duels', 'crosses', 'tackles', 'interceptions', 'recoveries'] as const;
type Key = typeof statKeys[number];
export type Metric = { key: Key; label: string; value: string };
export type Selection = {
  style: typeof styles[number];
  format: typeof formats[number];
  stats: Key[];
};
export type Query = Record<string, string | string[] | undefined>;

export function selectCard(query: Query, available: Metric[]): Selection {
  const requested = typeof query.stats === 'string' && query.stats.length <= 64 ? query.stats.split('.').slice(0, 4) : [];
  const stats = new Set<Key>();
  for (const key of requested) {
    const option = available.find(item => item.key === key);
    if (option) stats.add(option.key);
  }
  for (const option of available) {
    if (stats.size === 4) break;
    stats.add(option.key);
  }
  return {
    style: styles.find(value => value === query.style) ?? styles[0],
    format: formats.find(value => value === query.format) ?? 'square',
    stats: [...stats],
  };
}

export function studioQuery(match: number, { format, style, stats }: Selection) {
  return new URLSearchParams({ match: String(match), format, style, stats: stats.join('.') });
}

export function studioImage(match: number, locale: SiteLanguage, { style, stats }: Selection, format: CardFormat) {
  return cardPath(match, locale, format) + '?' + new URLSearchParams({ style, stats: stats.join('.') });
}

export function readDesign(params: URLSearchParams) {
  const style = styles.find(value => value === params.get('style'));
  const raw = params.get('stats');
  if (params.size !== 2 || !style || !raw || raw.length > 64) return null;
  const stats = raw.split('.');
  if (stats.length > 4 || new Set(stats).size !== stats.length || stats.some(key => !statKeys.some(s => s === key))) return null;
  return { style, stats: raw };
}

type Appearance = { id: number; rating: number | string | null };

// The archive is chronological. Never show later performances on a historical card.
export function formToMatch(archive: Appearance[], match: Appearance) {
  const i = archive.findIndex(row => row.id === match.id);
  const before = i < 0 ? [] : archive.slice(Math.max(0, i - 9), i);
  return [...before, match].map(row => readMatchRating(row.rating));
}
