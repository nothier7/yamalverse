import { knockoutStage } from './bigGames.ts';
import { recordSummary, type RecordMatch } from './competitionRecords.ts';
import { normalizeOpponentName, buildOpponentRecords, profileForOpponent, getOpponentPeriods } from './opponents.ts';
import type { Locale } from './locale.ts';

export const comparisonPath = '/opponents/compare';

type Filters = {
  team: 'club' | 'international';
  left: string;
  right: string;
  period: string | null;
  knockouts: boolean;
};

export function compareQuery({ team, left, right, period, knockouts }: Filters) {
  const params = new URLSearchParams();
  if (team === 'international') params.set('team', team);
  params.set('left', left);
  params.set('right', right);
  if (period) params.set(team === 'club' ? 'season' : 'year', period.replace('/', '-'));
  if (knockouts) params.set('stage', 'knockouts');
  return params;
}

function previewParams(filters: Filters, locale: Locale) {
  const params = compareQuery(filters);
  params.set('locale', locale);
  return params;
}

export function comparisonImage(filters: Filters, locale: Locale) {
  return comparisonPath + '/preview?' + previewParams(filters, locale);
}

export function validComparisonPreview(input: URLSearchParams, filters: Filters, locale: Locale) {
  const expected = previewParams(filters, locale);
  return expected.size === input.size && Array.from(expected).every(([key, value]) => input.get(key) === value);
}

export function compareOpponents(archive: readonly RecordMatch[], params: URLSearchParams) {
  const international = params.get('team') === 'international';
  const scope = international ? 'International' : 'Club';
  const matches = archive.filter(m => m.type === scope && (international ? m.team === 'Spain'
    : m.team === 'Barcelona' && m.competition?.trim() && !/\b(?:friendly|friendlies)\b/i.test(m.competition)));
  const records = buildOpponentRecords(matches, scope, 'all').map(record => {
    const profile = profileForOpponent(record.name, scope);
    const slug = profile?.slug ?? normalizeOpponentName(record.name).replaceAll('.', '').replaceAll(' ', '-');
    return { name: record.name, slug, matches: record.matches };
  });
  const preferred = international ? ['france', 'germany'] : ['real-madrid', 'atletico-madrid'];
  function pick(value: string | null, except?: string) {
    const available = records.filter(row => row.slug !== except);
    return available.find(row => row.slug === (value === 'betis' ? 'real-betis' : value))
      ?? available.find(row => row.slug === preferred[0])
      ?? available.find(row => row.slug === preferred[1])
      ?? available[0];
  }
  const left = pick(params.get('left'));
  const right = pick(params.get('right'), left?.slug);
  if (!left || !right) return null;

  const { seasons, years } = getOpponentPeriods(matches, scope);
  const periods = international ? years.map(String) : seasons;
  const requested = international ? params.get('year') : params.get('season')?.replace('-', '/');
  const period = periods.find(label => label === requested) ?? null;
  const knockouts = params.get('stage') === 'knockouts';
  const filters: Filters = { team: international ? 'international' : 'club', left: left.slug, right: right.slug, period, knockouts };
  // Canonical opponent groups omit round and result. Recover those from the original archive.
  const fixtures = new Map(matches.map(row => [row.id, row]));
  function side(record: typeof records[number]) {
    const games = record.matches.flatMap(({ id }) => {
      const match = fixtures.get(id);
      if (!match || (knockouts && !knockoutStage(match))) return [];
      if (period && period !== (international ? String(match.year) : match.season)) return [];
      return [match];
    });
    const { totals, ratings } = recordSummary(games);
    return { name: record.name, slug: record.slug, matches: games, ratings,
      totals: games.length ? totals : { appearances: 0, minutes: null, goals: null, assists: null, contributions: null, per90: null } };
  }
  return {
    filters, periods, choices: records.map(({ name, slug }) => ({ name, slug })),
    left: side(left), right: side(right),
  };
}

export type Rivalry = NonNullable<ReturnType<typeof compareOpponents>>;
