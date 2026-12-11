import type { ReactNode } from 'react';
import StatsFilterBar, { type StatsFilter, type StatsPeriods } from './StatsFilterBar';

type ComparisonProps = {
  title: string;
  description: string;
  filter: StatsFilter | null;
  periods: StatsPeriods;
  onFilterChange: (filter: StatsFilter | null) => void;
  summary?: ReactNode;
  children: ReactNode;
};

export function CompetitionComparison({ title, description, filter, periods, onFilterChange, summary, children }: ComparisonProps) {
  const period = !filter ? 'All time' : filter.type === 'season' ? `${filter.value} season` : `Calendar year ${filter.value}`;

  return (
    <main className="mx-auto w-full max-w-5xl px-3 pb-16 pt-7 sm:px-6 sm:pt-11">
      <header className="mb-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">{title}</h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-300 sm:text-base">{description}</p>
        </div>
        <StatsFilterBar periods={periods} selectedFilter={filter} onChange={onFilterChange} />
      </header>

      {summary}
      <section aria-labelledby="competition-comparison" className="overflow-hidden rounded-xl border border-slate-700 bg-[#111635]">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-slate-700 px-3 py-4 sm:px-5">
          <h2 id="competition-comparison" className="font-semibold text-white">By competition</h2>
          <p className="text-sm text-slate-300">{period}</p>
        </div>
        {children}
      </section>
    </main>
  );
}

export type CompetitionColumn<Row> = {
  label: string;
  shortLabel?: string;
  value: (row: Row) => string;
  highlight?: boolean;
};

type TableProps<Row> = {
  caption: string;
  rows: readonly Row[];
  columns: readonly CompetitionColumn<Row>[];
  displayCompetition?: (name: string) => string;
};

export function CompetitionTable<Row extends { competition: string }>({ caption, rows, columns, displayCompetition }: TableProps<Row>) {
  const numberCell = 'px-1 py-3 text-right last:pe-2 sm:px-4 sm:last:pe-5';

  return (
    <table className="w-full table-fixed text-sm tabular-nums">
      <caption className="sr-only">{caption}</caption>
      <thead className="bg-[#181f42] text-[11px] text-slate-300 sm:text-xs">
        <tr>
          <th scope="col" className="w-[37%] ps-3 pe-1 py-3 text-left font-medium sm:w-2/5 sm:ps-5">Competition</th>
          {columns.map((column) => (
            <th key={column.label} scope="col" className={`${numberCell} font-medium`}>
              {column.shortLabel ? (
                <>
                  <span className="sr-only md:not-sr-only">{column.label}</span>
                  <span aria-hidden="true" className="md:hidden">{column.shortLabel}</span>
                </>
              ) : column.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-800 border-t border-slate-700">
        {rows.map((row) => (
          <tr key={row.competition} className="hover:bg-[#181f42]">
            <th scope="row" className="ps-3 pe-1 py-3 text-left font-medium text-white wrap-break-word sm:ps-5">
              {displayCompetition?.(row.competition) ?? row.competition}
            </th>
            {columns.map((column) => (
              <td key={column.label} className={`${numberCell} ${column.highlight ? 'font-semibold text-indigo-200' : 'text-slate-200'}`}>
                {column.value(row)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
