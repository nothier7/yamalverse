import type { recordSummary } from '../lib/competitionRecords';

const decimal = new Intl.NumberFormat('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function RecordOverview({ totals, ratings, results }: ReturnType<typeof recordSummary>) {
  const metrics = [
    ['Appearances', totals.appearances],
    ['Goals', totals.goals],
    ['Assists', totals.assists],
    ['Minutes', totals.minutes?.toLocaleString('en')],
    ['G+A per 90', totals.per90 === null ? null : decimal.format(totals.per90)],
    ['Avg. rating', ratings.average === null ? null : decimal.format(ratings.average)],
  ] as const;

  return (
    <section aria-label="Performance totals" className="my-6 tabular-nums">
      <dl className="grid grid-cols-3 gap-y-5 border-y border-white/15 py-5 text-center sm:grid-cols-6">
        {metrics.map(([label, value]) => (
          <div key={label} className="border-white/10 border-s first:border-s-0 max-sm:nth-4:border-s-0">
            <dt className="text-xs text-slate-300 sm:text-sm">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              {value ?? <><span aria-hidden="true">–</span><span className="sr-only">Not recorded</span></>}
            </dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm">
        <dl className="flex flex-wrap gap-x-5 gap-y-1">
          {Object.entries(results).map(([key, count]) => key === 'unknown' && !count ? null : (
            <div key={key} className="flex items-baseline gap-1.5">
              <dt className="text-slate-300 capitalize">{key}</dt>
              <dd className="font-semibold text-white">{count}</dd>
            </div>
          ))}
        </dl>
        <p className="text-xs text-slate-300">{ratings.count} of {totals.appearances} rated</p>
      </div>
    </section>
  );
}
