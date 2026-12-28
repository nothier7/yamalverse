import type { RecentMatchRow } from './queries/getRecentMatches';
import { dateFormatter } from './dateFormatter.ts';

const MATCH_OUTCOMES = {
  W: { label: 'Win', className: 'bg-emerald-300/10 text-emerald-200' },
  D: { label: 'Draw', className: 'bg-white/10 text-slate-200' },
  L: { label: 'Loss', className: 'bg-rose-300/10 text-rose-200' },
};

export function getMatchOutcome(value: RecentMatchRow['result_outcome']): {
  code: keyof typeof MATCH_OUTCOMES; label: string; className: string;
} | null {
  const code = value?.toUpperCase();
  return code === 'W' || code === 'D' || code === 'L' ? { code, ...MATCH_OUTCOMES[code] } : null;
}

export function matchHref(id: number) {
  return `/matches/${id}`;
}

const FORMAT_OPTIONS = { day: '2-digit', month: 'short', timeZone: 'UTC' } as const;
const MATCH_DATES = {
  compact: dateFormatter('en-GB', FORMAT_OPTIONS),
  full: dateFormatter('en-GB', { ...FORMAT_OPTIONS, year: 'numeric' }),
};

export function formatMatchDate(value: string, style: keyof typeof MATCH_DATES = 'compact') {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '–' : MATCH_DATES[style](date);
}

export function readMatchScore(value: string | null) {
  const parts = value?.match(/^\s*(\d+)\s*[-–]\s*(\d+)/);
  return parts ? { teamScore: Number(parts[1]), opponentScore: Number(parts[2]) } : null;
}

export function readMatchRating(value: RecentMatchRow['rating']) {
  const rating = typeof value === 'string' && value.trim() ? Number(value) : value;
  return typeof rating === 'number' && Number.isFinite(rating) && rating >= 3 && rating <= 10 ? rating : null;
}

const MATCH_METRICS = [
  ['goals', 'goal', 'goals'],
  ['assists', 'assist', 'assists'],
  ['minutes', 'minute played', 'minutes played'],
  ['yellow_cards', 'yellow card', 'yellow cards'],
  ['red_cards', 'red card', 'red cards'],
] as const;

type MatchMetricKey = (typeof MATCH_METRICS)[number][0];
type CardKey = 'yellow_cards' | 'red_cards';

export function getMatchMetrics(
  match: Pick<RecentMatchRow, Exclude<MatchMetricKey, CardKey>> & Partial<Pick<RecentMatchRow, CardKey>>,
  showCards = true,
) {
  return MATCH_METRICS.flatMap(([kind, singular, plural]) => {
    if (!showCards && (kind === 'yellow_cards' || kind === 'red_cards')) return [];
    const count = match[kind];
    if (typeof count !== 'number' || !Number.isInteger(count) || count <= 0) return [];
    return [{ kind, count, label: `${count} ${count === 1 ? singular : plural}` }];
  });
}
