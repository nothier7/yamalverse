import { formatMatchDate } from '../../lib/matchSummary';
import { summarizeTeamMatches, type TeamComparison } from '../../lib/teamStats';
import ComparisonChart from './ComparisonChart';

const NUMBER = new Intl.NumberFormat('en', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
const METRICS = [
  ['appearances', 'Appearances'],
  ['minutes', 'Minutes'],
  ['goals', 'Goals'],
  ['assists', 'Assists'],
  ['contributions', 'Goals + assists'],
  ['per90', 'G+A per 90'],
] as const;

export function statNumber(number: number | null) {
  return number === null ? '–' : NUMBER.format(number);
}

export default function TeamStatsComparison({ comparison }: { comparison: TeamComparison }) {
  const { first, second } = comparison;
  const a = summarizeTeamMatches(first.matches);
  const b = summarizeTeamMatches(second.matches);
  const difference = a.contributions !== null && b.contributions !== null ? a.contributions - b.contributions : null;
  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,4fr)_minmax(0,5fr)]">
      <section aria-labelledby="team-comparison-title" className="overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
        <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1 px-3 py-3 sm:px-4">
          <div>
            <h2 id="team-comparison-title" className="font-semibold text-white">Performance comparison</h2>
            <p className="mt-1 text-xs text-slate-400">
              {comparison.kind === 'appearances'
                ? `First ${comparison.count} ${comparison.count === 1 ? 'appearance' : 'appearances'} in each period`
                : 'Same calendar cutoff in both periods'}
            </p>
          </div>
          {difference !== null ? (
            <span className="rounded-md bg-white/[0.06] px-2 py-1 text-xs font-semibold tabular-nums text-slate-200">
              {difference > 0 ? '+' : ''}{difference} G+A <span className="font-normal text-slate-400">for {first.period.label}</span>
            </span>
          ) : null}
        </div>
        <table className="w-full table-fixed border-collapse text-sm tabular-nums">
          <thead className="border-y border-white/10 bg-white/[0.035]">
            <tr className="text-right">
              <th scope="col" className="w-2/5 py-2.5 pl-3 text-left text-xs font-medium text-slate-400 sm:pl-4">Stat</th>
              <th scope="col" className="px-2 py-2.5 font-semibold text-teal-200">
                {first.period.label}
                {comparison.kind === 'date' ? (
                  <time dateTime={comparison.firstCutoff} className="block text-xs font-normal text-slate-400">
                    Through {formatMatchDate(comparison.firstCutoff)}
                  </time>
                ) : null}
              </th>
              <th scope="col" className="py-2.5 pr-3 font-semibold text-indigo-200 sm:pr-4">
                {second.period.label}
                {comparison.kind === 'date' ? (
                  <time dateTime={comparison.secondCutoff} className="block text-xs font-normal text-slate-400">
                    Through {formatMatchDate(comparison.secondCutoff)}
                  </time>
                ) : null}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {METRICS.map(([key, label]) => (
              <tr key={key} className={key === 'contributions' || key === 'per90' ? 'bg-white/[0.025] text-white' : 'text-slate-300'}>
                <th scope="row" className="py-2.5 pl-3 text-left font-medium sm:pl-4">{label}</th>
                <td className="px-2 py-2.5 text-right">{statNumber(a[key])}</td>
                <td className="py-2.5 pr-3 text-right sm:pr-4">{statNumber(b[key])}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-white/10 px-3 py-3 text-xs leading-relaxed text-slate-400 sm:px-4">
          {comparison.kind === 'date'
            ? 'The newer period’s last logged appearance sets the cutoff.'
            : 'Both periods stop at the same number of logged appearances.'}
        </p>
      </section>
      <ComparisonChart comparison={comparison} />
    </div>
  );
}
