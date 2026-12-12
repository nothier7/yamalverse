const COUNT_FIELDS = [
  'key_passes', 'big_chances_created', 'duels_won', 'duels_attempted',
  'fouls_drawn', 'penalties_won', 'crosses_completed', 'crosses_attempted',
] as const;

export type MatchAdvancedStats = Record<(typeof COUNT_FIELDS)[number], number | null>
  & { advanced_stats_source_url: string };

type AdvancedStatsResult = { kind: 'missing' } | { kind: 'invalid'; reason: string }
  | { kind: 'recorded'; stats: MatchAdvancedStats };

function readCount(value: unknown) {
  if (value === null || value === undefined) return null;
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 32_767 ? value : undefined;
}

export function readMatchAdvancedStats(input: unknown, source: unknown): AdvancedStatsResult {
  if (input === null || input === undefined) return { kind: 'missing' };
  if (typeof input !== 'object' || Array.isArray(input)) return { kind: 'invalid', reason: 'Expected a match stats object' };

  const [key_passes, big_chances_created, duels_won, duels_attempted,
    fouls_drawn, penalties_won, crosses_completed, crosses_attempted] = COUNT_FIELDS.map((field) => readCount(Reflect.get(input, field)));
  if (key_passes === undefined || big_chances_created === undefined || duels_won === undefined || duels_attempted === undefined
    || fouls_drawn === undefined || penalties_won === undefined || crosses_completed === undefined || crosses_attempted === undefined) {
    return { kind: 'invalid', reason: 'Advanced stats must be non-negative whole numbers' };
  }
  const counts = { key_passes, big_chances_created, duels_won, duels_attempted, fouls_drawn, penalties_won, crosses_completed, crosses_attempted };
  if (Object.values(counts).every((value) => value === null)) return { kind: 'missing' };
  if (duels_attempted !== null && (duels_won === null || duels_won > duels_attempted)) {
    return { kind: 'invalid', reason: 'Duels attempted must include a valid duels-won count' };
  }
  if (crosses_attempted !== null && (crosses_completed === null || crosses_completed > crosses_attempted)) {
    return { kind: 'invalid', reason: 'Crosses attempted must include a valid completed-crosses count' };
  }

  let url;
  try {
    url = typeof source === 'string' ? new URL(source) : null;
  } catch {
    url = null;
  }
  if (!url || url.origin !== 'https://www.sofascore.com' || url.username || url.password
    || !/^\/(?:football\/match|news)\/.+/.test(url.pathname)) {
    return { kind: 'invalid', reason: 'Advanced stats require a Sofascore match or report URL' };
  }

  return { kind: 'recorded', stats: { ...counts, advanced_stats_source_url: url.href } };
}
