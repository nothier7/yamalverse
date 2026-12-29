import type { MatchLogRow } from './queries/getMatchLog';
import type { ProgressionMatch } from './progression';

type MatchType = NonNullable<MatchLogRow['type']>;
export type OpponentScope = 'all' | MatchType;
export const OPPONENT_SORTS = [
  { value: 'contributions', label: 'Most G+A' },
  { value: 'goals', label: 'Most goals' },
  { value: 'assists', label: 'Most assists' },
  { value: 'appearances', label: 'Most played' },
] as const;
export type OpponentSort = typeof OPPONENT_SORTS[number]['value'];
export type OpponentPeriod = 'all' | `season:${string}` | `year:${number}`;
export type OpponentMatch = Omit<ProgressionMatch, 'take_ons_successful'> & Pick<MatchLogRow, 'type'>;

export type OpponentRecord = {
  key: string;
  name: string;
  type: MatchLogRow['type'];
  names: readonly string[];
  matches: OpponentMatch[];
  goals: number;
  assists: number;
  contributions: number;
  complete: boolean;
};

export type OpponentProfile = {
  slug: string;
  name: string;
  type: MatchType;
  names: readonly string[];
};

export const OPPONENT_PROFILES: readonly OpponentProfile[] = [
  { slug: 'real-madrid', name: 'Real Madrid', type: 'Club', names: ['real madrid', 'real madrid cf'] },
  { slug: 'atletico-madrid', name: 'Atlético Madrid', type: 'Club', names: ['atletico madrid', 'atletico de madrid', 'atleti'] },
  { slug: 'psg', name: 'PSG', type: 'Club', names: ['psg', 'paris s-g', 'paris saint-germain', 'paris saint germain'] },
  { slug: 'bayern-munich', name: 'Bayern Munich', type: 'Club', names: ['bayern munich', 'bayern munchen', 'fc bayern munchen', 'fc bayern munich'] },
  { slug: 'france', name: 'France', type: 'International', names: ['france'] },
  { slug: 'athletic-club', name: 'Athletic Club', type: 'Club', names: ['athletic club', 'athletic bilbao', 'athletic club de bilbao', 'athletic de bilbao'] },
  { slug: 'real-betis', name: 'Real Betis', type: 'Club', names: ['betis', 'real betis', 'real betis balompie'] },
  { slug: 'villarreal', name: 'Villarreal', type: 'Club', names: ['villarreal', 'villarreal cf'] },
];

const CLUB_ALIASES = [
  { name: 'Levante', names: ['levante', 'levante ud'] },
];

export function normalizeOpponentName(name: string) {
  return name.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/\s+/g, ' ');
}

export function profileForOpponent(name: string, type: MatchLogRow['type']) {
  const normalized = normalizeOpponentName(name);
  return OPPONENT_PROFILES.find((profile) => profile.type === type && profile.names.includes(normalized));
}

function opponentIdentity(name: string, type: MatchLogRow['type']) {
  const profile = profileForOpponent(name, type);
  // Retain the recorded Betis name for rankings and existing stat filter URLs.
  if (profile?.slug === 'real-betis') return { name: 'Betis', names: profile.names };
  if (profile) return profile;
  const normalized = normalizeOpponentName(name);
  return (type === 'Club' && CLUB_ALIASES.find(({ names }) => names.includes(normalized)))
    || { name, names: [normalized] };
}

export function opponentSearchNames(name: string, type: MatchLogRow['type']) {
  return opponentIdentity(name, type).names;
}

export function getOpponentPeriods(matches: readonly OpponentMatch[], scope: OpponentScope) {
  const seasons = new Set<string>();
  const years = new Set<number>();
  for (const match of matches) {
    if (scope !== 'International' && match.type === 'Club' && match.season) seasons.add(match.season);
    if (scope !== 'Club' && match.type === 'International' && match.year !== null) years.add(match.year);
  }
  return {
    seasons: [...seasons].sort((a, b) => b.localeCompare(a)),
    years: [...years].sort((a, b) => b - a),
  };
}

export function buildOpponentRecords(matches: readonly OpponentMatch[], scope: OpponentScope, period: OpponentPeriod) {
  const byOpponent = new Map<string, OpponentRecord>();

  for (const match of matches) {
    if (scope !== 'all' && match.type !== scope) continue;
    if (period.startsWith('season:') && (match.type !== 'Club' || match.season !== period.slice(7))) continue;
    if (period.startsWith('year:') && (match.type !== 'International' || String(match.year) !== period.slice(5))) continue;
    const original = match.opponent?.trim();
    if (!original) continue;
    const { name, names } = opponentIdentity(original, match.type);
    const key = `${match.type ?? 'unknown'}:${normalizeOpponentName(name)}`;
    let record = byOpponent.get(key);
    if (!record) {
      record = { key, name, type: match.type, names, matches: [], goals: 0, assists: 0, contributions: 0, complete: true };
      byOpponent.set(key, record);
    }
    record.matches.push(match);
    record.goals += match.goals ?? 0;
    record.assists += match.assists ?? 0;
    record.contributions = record.goals + record.assists;
    record.complete &&= match.goals !== null && match.assists !== null;
  }

  const records = [...byOpponent.values()];
  for (const { matches: meetings } of records) {
    meetings.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  }
  return records;
}

export function rankOpponents(records: readonly OpponentRecord[], query: string, sort: OpponentSort) {
  const search = normalizeOpponentName(query);
  return records.filter(({ names }) => names.some((name) => name.includes(search)))
    .sort((a, b) => (sort === 'appearances' ? b.matches.length - a.matches.length : b[sort] - a[sort])
      || b.contributions - a.contributions || b.goals - a.goals || a.name.localeCompare(b.name));
}

export function describeOpponents(records: readonly OpponentRecord[]) {
  const scope = records.length > 1 ? `across ${records.length} opponents` : 'by opponent';
  const fallback = `Compare Lamine Yamal’s goals and assists ${scope}, with match results and ratings by season.`;
  if (records.length < 2 || records.some(record => record.matches.some(match => match.goals === null))) return fallback;
  const goals = records.reduce((most, record) => Math.max(most, record.goals), 0);
  const leaders = records.filter(record => record.goals === goals);
  if (!goals || leaders.length > 3) return fallback;
  const names = new Intl.ListFormat('en').format(leaders.map(record => record.name));
  const tally = `${goals} ${goals === 1 ? 'goal' : 'goals'}${leaders.length > 1 ? ' each' : ''}`;
  const record = leaders.length === 1 ? 'more than against any other opponent' : 'his joint-highest tally';
  return `Lamine Yamal has scored ${tally} against ${names}, ${record}. Compare goals and assists ${scope}.`;
}
