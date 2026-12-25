import type { Locale } from '../lib/locale';
import type { Metric, MetricLine, PlayFilters, PlayReport } from '../lib/playmaking';

export const labels = {
  en: {
    'key-passes': 'Key passes', 'big-chances': 'Big chances created',
    crosses: 'Accurate crosses', assists: 'Assists',
    Club: 'Barcelona', International: 'Spain', all: 'All teams',
    per90: 'Per 90', total: 'Total', remaining: 'Other games', coverage: 'Coverage',
    missing: 'Not recorded', matches: 'games',
  },
  es: {
    'key-passes': 'Pases clave', 'big-chances': 'Grandes ocasiones creadas',
    crosses: 'Centros acertados', assists: 'Asistencias',
    Club: 'Barcelona', International: 'España', all: 'Todos',
    per90: 'Por 90', total: 'Total', remaining: 'Otros partidos', coverage: 'Cobertura',
    missing: 'Sin datos', matches: 'partidos',
  },
};

export const definitions = {
  en: {
    'key-passes': 'The final pass before a teammate’s shot. We use the reported count without adding assists.',
    'big-chances': 'Passes that put a teammate in a clear scoring position. Only explicitly reported chances count.',
    crosses: 'Crosses that reached a teammate. Accuracy uses games with both completed and attempted crosses.',
    assists: 'The final touch before a teammate scores, following Opta’s definition. Winning a penalty does not count.',
  },
  es: {
    'key-passes': 'Último pase antes del remate de un compañero. Usamos la cifra publicada sin sumarle las asistencias.',
    'big-chances': 'Pases que dejan a un compañero en una posición clara de gol. Solo contamos las ocasiones registradas.',
    crosses: 'Centros que llegaron a un compañero. La precisión solo incluye partidos con centros acertados e intentados.',
    assists: 'Último toque antes del gol de un compañero, según el criterio de Opta. Provocar un penalti no cuenta.',
  },
} satisfies Record<Locale, Record<Metric, string>>;

const decimal = {
  en: new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  es: new Intl.NumberFormat('es', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
};

export function display(line: MetricLine, mode: PlayFilters['mode'], locale: Locale) {
  const value = line[mode];
  return value === null ? '–' : mode === 'per90' ? decimal[locale].format(value) : String(value);
}

export function covered(line: MetricLine, mode: PlayFilters['mode']) {
  return (mode === 'per90' ? line.ratedCount : line.count) + '/' + line.games;
}

export function context({ filters, period }: PlayReport, locale: Locale) {
  const team = filters.scope === 'all' ? (locale === 'en' ? 'Barcelona & Spain' : 'Barcelona y España') : labels[locale][filters.scope];
  return team + ' · ' + (period?.label ?? (locale === 'es' ? 'Toda la carrera' : 'Career'));
}

export function chartAlt(report: PlayReport, locale: Locale) {
  const { filters: { stat, top, mode }, line, ranked, remaining } = report;
  const names = labels[locale];
  return [
    'Lamine Yamal', context(report, locale), names[stat] + ' · ' + names[mode] + ': ' + display(line, mode, locale),
    covered(line, mode) + ' ' + names.matches,
    'Top ' + top + ': ' + display(ranked, mode, locale),
    names.remaining + ': ' + display(remaining, mode, locale),
  ].join(' · ');
}
