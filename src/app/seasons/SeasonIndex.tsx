import Link from 'next/link';
import { chartColors as c } from '../lib/chartColors';
import type { ArchiveSeason } from '../lib/seasonArchive';
import type { Locale } from '../lib/locale';

type Row = { label: string; href: string; totals: ArchiveSeason['totals'] };

export default function SeasonIndex({ heading, rows, locale = 'en' }: { heading: string; rows: Row[]; locale?: Locale }) {
  const es = locale === 'es';
  const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const scale = Math.max(1, ...rows.map(row => row.totals.contributions ?? 0));
  const goals = es ? 'Goles' : 'Goals';
  const assists = es ? 'Asistencias' : 'Assists';

  return <div className="overflow-hidden rounded-xl border border-white/10 px-3 py-1 text-white sm:px-5" style={{ backgroundColor: c.sheet }}>
    <table className="w-full table-fixed text-right text-xs tabular-nums sm:text-sm">
      <thead className="border-b border-white/15 text-xs text-slate-300">
        <tr>
          <th scope="col" className="w-[4.5rem] py-3 text-left font-medium sm:w-28">{heading}</th>
          <th scope="col" className="w-8 font-medium sm:w-16">{es ? 'PJ' : 'Apps'}</th>
          <th scope="col" className="hidden font-medium sm:table-cell sm:w-20">{es ? 'Minutos' : 'Minutes'}</th>
          <th scope="col" className="px-2 text-left font-medium sm:px-6">
            <span className="flex flex-wrap gap-x-3">
              <span style={{ color: c.focus }}><span aria-hidden="true">■ </span>{goals}</span>
              <span style={{ color: c.peer }}><span aria-hidden="true">■ </span>{assists}</span>
            </span>
          </th>
          <th scope="col" className="w-9 font-semibold sm:w-14">G+A</th>
          <th scope="col" className="hidden font-medium min-[410px]:table-cell min-[410px]:w-16 sm:w-24">G+A/90</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-white/10">
        {rows.map(({ label, href, totals }) => (
          <tr key={label} className="hover:bg-white/5">
            <th scope="row" className="text-left font-semibold">
              <Link href={href} prefetch={false} className="inline-block py-4 text-blue-200 hover:underline">
                {label} <span aria-hidden="true">→</span>
              </Link>
            </th>
            <td>{totals.appearances}</td>
            <td className="hidden sm:table-cell">{totals.minutes?.toLocaleString(locale) ?? '–'}</td>
            <td className="px-2 sm:px-6">
              <div className="flex items-center gap-1 text-xs font-semibold sm:gap-3 sm:text-sm">
                <span className="w-4 shrink-0 sm:w-6" style={{ color: c.focus }}>
                  <span className="sr-only">{goals}: </span>{totals.goals ?? '–'}
                </span>
                <div aria-hidden="true" className="flex h-2.5 grow gap-px overflow-hidden rounded-sm bg-white/[.07] sm:h-3">
                  {totals.contributions !== null && <>
                    <div style={{ width: 100 * (totals.goals ?? 0) / scale + '%', backgroundColor: c.focus }}/>
                    <div style={{ width: 100 * (totals.assists ?? 0) / scale + '%', backgroundColor: c.peer }}/>
                  </>}
                </div>
                <span className="w-4 shrink-0 sm:w-6" style={{ color: c.peer }}>
                  <span className="sr-only">{assists}: </span>{totals.assists ?? '–'}
                </span>
              </div>
            </td>
            <td className="font-bold">{totals.contributions ?? '–'}</td>
            <td className="hidden min-[410px]:table-cell">{totals.per90 === null ? '–' : decimal.format(totals.per90)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>;
}
