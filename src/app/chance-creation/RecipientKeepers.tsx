import Link from 'next/link';
import { filterLink } from './filterLink';
import { chanceCreationPath, type ChanceCreationReport } from '../lib/chanceCreation';
import type { SiteLanguage } from '../lib/siteLanguages';
import KeeperExplorer from './KeeperExplorer';
import { keeperLabels } from './keeperLabels';

export default function RecipientKeepers({ report, locale }: { report: ChanceCreationReport; locale: SiteLanguage }) {
  const { filters } = report;
  if (!report.keepers) return null;
  const { rows, selected, duels, total, games, direct, lineup, missing } = report.keepers;
  const t = keeperLabels[locale];
  const max = Math.max(1, ...rows.map(r => r.total));
  const url = (keeper: string) => chanceCreationPath(locale, { ...filters, keeper }) + '#keeper-map';
  return <div id="keeper-map" className="mt-5 scroll-mt-20 border-t border-white/15 pt-4">
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
      <div>
        <h3 className="text-xl font-semibold tracking-tight">{selected?.name ?? t.all}</h3>
        {filters.keeper && <Link {...filterLink(url(''))} prefetch={false}
          className="inline-flex min-h-11 items-center text-sm text-teal-200 hover:underline">← {t.all}</Link>}
      </div>
      {total > 0 && <dl className="grid max-w-full grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-300 sm:flex sm:gap-6">
        {[[t.count, total], [t.matches, games], [t.direct, direct], [t.lineup, lineup]].map(([label, value]) =>
          <div key={label}><dt>{label}</dt><dd className="text-lg font-semibold text-white sm:text-xl">{value}</dd></div>)}
      </dl>}
    </div>
    <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.45fr_1fr] lg:gap-8">
      <div className="min-w-0">
        <KeeperExplorer key={chanceCreationPath(locale, filters)} duels={duels} locale={locale} />
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          {t.method} {duels.some(d => d.model === '365Scores') && t.approximate}
        </p>
        {missing > 0 && <p className="mt-1 text-xs text-amber-200">{t.missing}: {missing}</p>}
      </div>
      {rows.length > 0 && <div className="min-w-0 border-white/10 max-lg:border-t max-lg:pt-3 lg:border-l lg:pl-6">
        <div className="max-h-[33rem] overflow-auto overscroll-contain">
          <table className="w-full text-right text-sm">
            <thead className="sticky top-0 bg-[#0b1330] text-xs text-slate-300">
              <tr className="border-b border-white/10 [&>th]:py-3 [&>th]:font-medium">
                <th scope="col" className="text-left">{t.keepers} ({rows.length})</th>
                <th scope="col" className="hidden sm:table-cell"><span className="sr-only">{t.count}</span></th>
                <th scope="col" className="pl-2 text-sky-200">{t.saves}</th>
                <th scope="col" className="px-2 text-teal-200">{t.goals}</th>
              </tr>
            </thead>
            <tbody>{rows.map(r => {
              const active = r === selected;
              return <tr key={r.keeperId} className={'border-b border-white/10 ' + (active ? 'bg-teal-300/10' : 'hover:bg-white/5')}>
                <th scope="row" className="text-left font-medium">
                  <Link {...filterLink(url(active ? '' : String(r.keeperId)))} prefetch={false} aria-current={active || undefined}
                    className="flex min-h-12 items-center py-1 pr-2 pl-1 text-slate-100 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-200 aria-current:text-teal-200">
                    <span className="wrap-anywhere">{r.name}</span>
                  </Link>
                </th>
                <td className="hidden w-1/4 sm:table-cell">
                  <span aria-hidden className="flex h-2 overflow-hidden rounded-sm bg-white/5">
                    <span className="bg-sky-300" style={{ width: 100 * r.saves / max + '%' }} />
                    <span className="bg-teal-300" style={{ width: 100 * r.goals / max + '%' }} />
                  </span>
                </td>
                <td className="pl-2 font-semibold text-sky-200">{r.saves}</td>
                <td className="px-2 text-teal-200">{r.goals}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
      </div>}
    </div>
  </div>;
}
