import { scoringLine } from '../../lib/competitionRecords';
import { teamName } from '../../lib/footballNames';
import type { Locale } from '../../lib/locale';
import type { Rivalry } from '../../lib/opponentCompare';

export function comparisonText({ left, right, filters }: Rivalry, locale: Locale) {
  const es = locale === 'es';
  const names = [teamName(left.name, locale), teamName(right.name, locale)];
  const team = filters.team === 'club' ? 'Barcelona' : teamName('Spain', locale);
  const career = es ? 'Toda la carrera' : 'Career';
  const knockouts = es ? 'Eliminatorias' : 'Knockouts';
  const all = es ? 'Todos los partidos' : 'All matches';
  const scope = [team, filters.period ?? career, filters.knockouts ? knockouts : all].join(' · ');
  const summary = [left, right].map(({ totals }, i) => names[i] + ': ' + scoringLine(totals, locale)).join('. ') + '.';
  const title = es ? 'Lamine Yamal: comparar rivales' : 'Lamine Yamal: Compare opponents';
  const format = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  function row(label: string, a: number | null, b: number | null, decimal = false) {
    const max = a === null || b === null ? 0 : Math.max(a, b);
    const value = (n: number | null) => ({
      text: n === null ? '–' : decimal ? format.format(n) : String(n),
      length: max && n !== null ? n / max : 0,
    });
    return { label, left: value(a), right: value(b) };
  }
  const a = left.totals;
  const b = right.totals;
  const rows = [
    row(es ? 'Partidos' : 'Appearances', a.appearances, b.appearances),
    row(es ? 'Goles' : 'Goals', a.goals, b.goals),
    row(es ? 'Asistencias' : 'Assists', a.assists, b.assists),
    row(es ? 'Minutos' : 'Minutes', a.minutes, b.minutes),
    row('G+A / 90', a.per90, b.per90, true),
    row(es ? 'Nota media' : 'Avg. rating', left.ratings.average, right.ratings.average, true),
  ];
  const ratings = [left, right].map((side, i) => names[i] + ' ' + side.ratings.count + '/' + side.totals.appearances);
  const coverage = (es ? 'Con valoración: ' : 'Rated matches: ') + ratings.join(' · ');
  return { names, title, scope, summary, career, all, knockouts, rows, coverage };
}
