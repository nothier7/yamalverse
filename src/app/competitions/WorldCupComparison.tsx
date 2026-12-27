import { gameLabels, type WorldCupRun } from '../lib/worldCup';
import { cupValue, type CupComparison, type CupMetric } from '../lib/worldCupMetrics';
import type { Locale } from '../lib/locale';

export default function WorldCupComparison({ run, view, locale, onPick }: {
  run: WorldCupRun; view: CupComparison; locale: Locale; onPick: (m: CupMetric) => void;
}) {
  const { selected, compare, rows, metric } = view;
  const es = locale === 'es';
  const indexes = compare < 0 ? [selected] : [selected, compare];
  const label = (i: number) => gameLabels(run.games[i], locale).opponent;
  const compact = ['speed', 'progressions', 'passes', 'offers', 'pressures', 'regains'];
  if (!rows[selected]) return null;
  const layout = 'grid items-center gap-2 ' + (compare < 0 ? 'grid-cols-[1fr_6rem]' : 'grid-cols-[1fr_22%_22%]');
  return <div className="mx-4 mt-4 border-t border-white/15 pt-4 text-sm tabular-nums sm:mx-6">
    <div className={layout + ' text-right font-semibold'}>
      <span className="text-left">FIFA · {es ? 'Por partido' : 'Match stats'}</span>
      {indexes.map(i => <span key={i} className={i === selected ? 'text-amber-200' : 'text-sky-200'}>{label(i)}</span>)}
    </div>
    {view.available.filter(m => compact.includes(m.key) || m.key === metric.key).map(m => {
      const key = m.key;
      if (key === 'rating') return null;
      return <div key={key} className={layout + ' border-b border-white/10 last:border-none'}>
        <button type="button" onClick={() => onPick(key)} aria-pressed={key === metric.key}
          className="min-h-10 cursor-pointer text-left text-slate-200 hover:text-white aria-pressed:font-bold aria-pressed:text-amber-200">
          {m[locale]}
        </button>
        {indexes.map(i => {
          const field = rows[i]?.[key];
          return field ? <a key={i} href={field.url} aria-label={label(i) + ' · ' + m[locale] + ': ' + cupValue(field.value, key, locale) +
            (field.attempts === undefined ? '' : '/' + field.attempts) + ' · FIFA PDF'}
            className="flex min-h-10 items-center justify-end font-semibold text-white hover:underline">
            {cupValue(field.value, key, locale)}
            {field.attempts !== undefined && <span className="text-slate-300">/{field.attempts}</span>}
          </a> : <span key={i} className="text-right">–</span>;
        })}
      </div>;
    })}
    <p className="mt-3 text-xs leading-5 text-slate-300">{es
      ? 'Elige una estadística para verla en el gráfico. Las cifras enlazan al informe de la FIFA.'
      : 'Choose a stat to plot it. Each number links to its FIFA report.'}</p>
  </div>;
}
