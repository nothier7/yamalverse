import Link from 'next/link';
import { filterLink } from './filterLink';
import { chanceCreationPath, shotMinimums, type ChanceCreationReport } from '../lib/chanceCreation';
import { recipientScatter } from '../lib/recipientScatter';
import type { SiteLanguage } from '../lib/siteLanguages';
import { finishingLabels } from './recipientFinishingLabels';
import { scatterLabels } from './scatterLabels';
import ScatterPlot from './ScatterPlot';

export default function RecipientScatter({ report, locale }: { report: ChanceCreationReport; locale: SiteLanguage }) {
  const { filters, selected } = report;
  const { plots, excludedShots } = recipientScatter(report);
  const t = scatterLabels[locale], f = finishingLabels[locale];
  const reset = <Link prefetch={false} scroll={false} className="inline-block py-3 font-medium text-teal-200 hover:underline"
    {...filterLink(chanceCreationPath(locale, { ...filters, minimum: 1 }))}>{t.reset} →</Link>;
  return <div className="mt-5 border-t border-white/15 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <nav aria-label={t.minimum} className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-medium">{t.minimum}</span>
        <div className="flex items-center gap-1">
          {shotMinimums.map(minimum => <Link key={minimum}
            {...filterLink(chanceCreationPath(locale, { ...filters, minimum }))}
            prefetch={false} scroll={false} aria-current={minimum === filters.minimum ? 'true' : undefined}
            className="grid size-11 place-items-center rounded-lg border border-white/15 font-medium hover:bg-white/10 aria-current:border-teal-200 aria-current:bg-teal-200 aria-current:text-slate-950">
            {minimum}+
          </Link>)}
        </div>
      </nav>
      <span className="max-w-md text-xs leading-relaxed text-slate-300">{t.method}</span>
    </div>
    {excludedShots > 0 && <p className="mb-2 text-xs text-amber-200">{f.excluded}: {excludedShots}</p>}
    {!plots.length && <p role="status">{f.missing}</p>}
    {plots.map(plot => <section key={plot.model} className="border-t border-white/15 pt-4 not-last:pb-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-lg font-semibold tracking-tight">{plot.model}</h3>
        <p className="text-xs text-slate-300">{t.players}: {plot.rows.length}/{plot.eligible} · {f.shots}: {plot.shots}</p>
      </div>
      {plot.rows.length === 0 ? <div className="mt-2 flex flex-wrap items-center gap-x-3 text-slate-300">
        <span>{t.empty}</span>{reset}
      </div> : <>
        {selected && !plot.focus && <div className="flex flex-wrap items-center gap-x-3 text-amber-200">
          {report.shots.some(s => s.slug === filters.player && s.model === plot.model && s.xg !== null)
            ? <><span>{selected.name} · {t.below}</span>{reset}</>
            : <span className="py-2">{selected.name} · {f.missing}</span>}
        </div>}
        <ScatterPlot key={chanceCreationPath(locale, filters) + ':' + plot.rows.map(r => r.slug).join(',')}
          locale={locale} model={plot.model} pinned={filters.player}
          rows={plot.rows.map(row => ({ ...row, href: chanceCreationPath(locale, {
            ...filters, player: row.slug === filters.player ? '' : row.slug,
          }) }))} />
      </>}
    </section>)}
  </div>;
}
