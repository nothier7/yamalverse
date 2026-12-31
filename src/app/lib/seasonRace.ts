import { getTeamCrest } from '../components/teamCrests.ts';
import { dateFormatter } from './dateFormatter.ts';
import type { Locale } from './locale.ts';
import type { PeriodRace } from './periodRace.ts';
import { gameCheckpoints } from './raceMotion.ts';
import type { SeasonWindow } from './seasonWindow.ts';
import {
  getTeamPeriods, paceMetrics, shiftMatchYear, summarizeTeamMatches,
  type PaceMetric, type TeamPeriod, type TeamStatsMatch, type TeamStatsScope,
} from './teamStats.ts';

const colors = ['#a70838', '#0c245f', '#f3bd41', '#157c8c', '#6741b1'];
type Limit = { kind: 'date'; through: string } | { kind: 'appearances'; count: number };

function checkpoints(periods: TeamPeriod[], anchor: number, limit: Limit, locale: Locale) {
  if (limit.kind === 'appearances') return gameCheckpoints(limit.count).map(n => ({
    label: n === 1 ? 'First game' : 'First ' + n + ' games',
    matches: (period: TeamPeriod) => period.matches.slice(0, n),
  }));

  const first = Math.min(...periods.map(({ matches, startYear }) =>
    matches.length ? Date.parse(shiftMatchYear(matches[0].date, anchor - startYear)) : Infinity));
  const tag = locale === 'es' ? 'es' : 'en-GB';
  const month = dateFormatter(tag, { month: 'long', timeZone: 'UTC' });
  const partial = dateFormatter(tag, { day: 'numeric', month: 'short', timeZone: 'UTC' });
  const end = Date.parse(limit.through);
  const stops = [];
  for (let cursor = first; cursor <= end;) {
    const date = new Date(cursor);
    const last = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0);
    const through = new Date(Math.min(last, end)).toISOString().slice(0, 10);
    stops.push({
      label: end < last ? partial(new Date(end)) : month(date),
      matches: (period: TeamPeriod) => {
        // Shift the cutoff, not each match: Feb 29 must not count on Feb 28.
        const cutoff = shiftMatchYear(through, period.startYear - anchor);
        return period.matches.filter(match => match.date <= cutoff);
      },
    });
    cursor = Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1);
  }
  return stops;
}

function buildRace(periods: TeamPeriod[], scope: TeamStatsScope, metric: PaceMetric, limit: Limit, locale: Locale): PeriodRace {
  const anchor = Math.max(...periods.map(period => period.startYear));
  const team = scope === 'Club' ? 'Barcelona' : 'Spain';
  const crest = getTeamCrest(team) ?? undefined;
  const es = locale === 'es';
  return {
    kind: 'season',
    title: metric === 'contributions' ? (es ? 'Goles + asistencias' : 'Goals + assists') : paceMetrics[metric],
    subtitle: 'Lamine Yamal · ' + (es && team === 'Spain' ? 'España' : team)
      + (es ? ' · Todas las competiciones' : ' · All competitions'),
    unit: limit.kind === 'date' ? (es ? 'Misma fecha' : 'Same date') : 'Same games',
    stops: checkpoints(periods, anchor, limit, locale).map(({ label, matches }) => ({
      label,
      rows: periods.map((period, i) => {
        const totals = summarizeTeamMatches(matches(period));
        const n = totals.appearances;
        return {
          id: period.label, name: period.label, color: colors[i], crest,
          context: n + (es ? ' partido' : ' game') + (n === 1 ? '' : 's'),
          value: n ? totals[metric] : null,
        };
      }),
    })),
  };
}

export function seasonRace(model: SeasonWindow, scope: TeamStatsScope) {
  const { comparison, metric, x, serialize } = model;
  const periods = [comparison.first, comparison.second].map(({ period, matches }) => ({ ...period, matches }));
  return buildRace(periods, scope, metric, comparison.kind === 'date'
    ? { kind: 'date', through: serialize(x) }
    : { kind: 'appearances', count: comparison.count }, 'en');
}

export function archiveRace(matches: readonly TeamStatsMatch[], scope: TeamStatsScope, locale: Locale = 'en') {
  const periods = getTeamPeriods(matches, scope);
  const latest = periods[0];
  const through = latest?.matches.at(-1)?.date;
  if (!through) return null;
  const comparable = periods.filter(({ matches, startYear }) =>
    matches[0].date <= shiftMatchYear(through, startYear - latest.startYear)).slice(0, colors.length);
  return comparable.length < 2 ? null : buildRace(comparable, scope, 'contributions', { kind: 'date', through }, locale);
}
