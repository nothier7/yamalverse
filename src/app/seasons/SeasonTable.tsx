import Link from 'next/link';
import type { ArchiveSeason } from '../lib/seasonArchive';

type Row = { label: string; href: string | null; totals: ArchiveSeason['totals'] };

export const textLink = 'font-medium text-indigo-200 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';

export default function SeasonTable({ heading, rows }: { heading: string; rows: Row[] }) {
  return (
    <table className="w-full table-fixed text-right text-sm tabular-nums">
      <thead className="border-b border-white/15 text-xs text-slate-300">
        <tr>
          <th scope="col" className="py-2 text-left font-medium">{heading}</th>
          <th scope="col" className="w-10 font-medium sm:w-20"><abbr title="Appearances" className="no-underline">Apps</abbr></th>
          <th scope="col" className="hidden font-medium sm:table-cell sm:w-24">Minutes</th>
          <th scope="col" className="w-9 font-medium sm:w-20"><span className="sm:hidden">G</span><span className="max-sm:sr-only">Goals</span></th>
          <th scope="col" className="w-9 font-medium sm:w-20"><span className="sm:hidden">A</span><span className="max-sm:sr-only">Assists</span></th>
          <th scope="col" className="w-11 font-medium sm:w-20">G+A</th>
          <th scope="col" className="hidden font-medium sm:table-cell sm:w-20">G+A/90</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-white/10 text-slate-200">
        {rows.map(({ label, href, totals }) => (
          <tr key={label} className="transition-colors hover:bg-white/5">
            <th scope="row" className="py-0.5 text-left font-semibold">
              {href ? (
                <Link href={href} prefetch={false} className={`group inline-block py-3 ${textLink}`}>
                  {label} <span aria-hidden="true" className="inline-block transition-transform group-hover:translate-x-1">→</span>
                </Link>
              ) : label}
            </th>
            <td>{totals.appearances}</td>
            <td className="hidden sm:table-cell">{totals.minutes?.toLocaleString('en') ?? '–'}</td>
            <td>{totals.goals ?? '–'}</td>
            <td>{totals.assists ?? '–'}</td>
            <td className="font-semibold text-teal-200">{totals.contributions ?? '–'}</td>
            <td className="hidden sm:table-cell">{totals.per90?.toFixed(2) ?? '–'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
