import Link from 'next/link';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { performanceText, type BigGameMetric, type BigGameReport } from '../lib/bigGameReport';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { statsText } from '../lib/bigGamesText';
import { pageText } from './pageText';
import { comparisonText } from './comparisonText';

const measures: BigGameMetric[] = ['ga', 'dribbles', 'keyPasses', 'bigChances', 'fouls', 'duels', 'rating'];

type Props = { report: BigGameReport; locale: SiteLanguage };
const link = 'inline-flex items-center gap-1 rounded text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2';

function Result({ report, locale, metric, group }: Props & { metric: BigGameMetric; group: 'selected' | 'other' }) {
  const { value, count } = report[group][metric];
  const selected = group === 'selected';
  const total = selected ? report.totals.appearances : report.otherCount;
  const max = metric === 'duels' ? 100 : metric === 'rating' ? 10
    : Math.max(report.selected[metric].value ?? 0, report.other[metric].value ?? 0);
  return (
    <td className="py-1.5 align-middle">
      <div className={`flex flex-wrap items-baseline gap-x-1.5 ${selected ? '' : 'justify-end'}`}>
        <span className="font-semibold text-white">{performanceText(metric, value, locale)}</span>
        {count < total && <span className="text-xs text-slate-400">
          <span className="sr-only">{comparisonText[locale].coverage}: </span>{count}/{total}
        </span>}
      </div>
      {value !== null && <div aria-hidden="true" className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
        <div className={`h-full rounded-full ${selected ? 'bg-teal-300' : 'ml-auto bg-indigo-300'}`}
          style={{ width: max ? `${100 * value / max}%` : 0 }} />
      </div>}
    </td>
  );
}

function RankBands({ report, locale }: Props) {
  const text = comparisonText[locale];
  const stats = statsText[locale];
  const playmaking = localizedPath('/playmaking', locale);
  const { bands } = report;
  const max = Math.max(...bands.map(b => b.value ?? 0));
  return (
    <figure className="flex flex-col border-t border-white/10 px-4 py-4 sm:px-5 lg:border-t-0 lg:border-l">
      <figcaption className="font-semibold text-white">
        {text.rank}
        <span className="mt-1 block text-xs font-normal text-slate-300">
          {stats.per90Long}
        </span>
      </figcaption>
      {bands.some(b => b.count) ? (
        <ol className="my-4 grid flex-1 grid-rows-4 gap-2 tabular-nums">
          {bands.map(({ start, count, value }) => (
            <li key={start} className="grid grid-cols-[3.125rem_minmax(0,1fr)_3rem] items-center gap-2">
              <span className="text-sm font-semibold text-white">{start}–{start + 4}</span>
              <div>
                <div aria-hidden="true" className="h-2.5 overflow-hidden rounded-sm bg-white/10">
                  {value !== null && <div className="h-full rounded-sm bg-indigo-300" style={{ width: max ? `${100 * value / max}%` : 0 }} />}
                </div>
                <span className="mt-1 block text-xs text-slate-300">
                  {count} {count === 1 ? stats.single : stats.matches.toLowerCase()}
                </span>
              </div>
              <span className="text-right font-semibold text-white">{performanceText('ga', value, locale)}</span>
            </li>
          ))}
        </ol>
      ) : <p className="my-5 flex-1 text-sm text-slate-300">{text.empty}</p>}
      <p className="text-xs leading-relaxed text-slate-300">{text.bands}</p>
      <Link href={playmaking ?? '/playmaking'} className={`${link} mt-3 self-start py-1`}>
        {text.playmaking}{!playmaking && ` (${pageText[locale].english})`} <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </figure>
  );
}

export default function PerformanceComparison({ report, locale }: Props) {
  const text = comparisonText[locale];
  const stats = statsText[locale];
  return (
    <section id="big-game-comparison" aria-labelledby="performance-title"
      className="mb-5 grid scroll-mt-20 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50 lg:grid-cols-[1.55fr_1fr]">
      <div className="px-3 py-4 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <h2 id="performance-title" className="font-semibold text-white">
            {text.comparison}
          </h2>
          <a className={link} href="#big-game-results">
            {text.log} <ArrowDown aria-hidden="true" className="size-3.5" />
          </a>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-300">
          {report.otherCount ? text.explain : text.noOther}
        </p>
        <table className="mt-3 w-full table-fixed text-sm tabular-nums" aria-labelledby="performance-title">
          <thead>
            <tr className="text-xs">
              <th scope="col" className="pb-1.5 text-left text-teal-200">{stats.selected} ({report.totals.appearances})</th>
              <th scope="col" className="w-[42%] font-normal text-slate-400 sm:w-[37%]">{text.stat}</th>
              <th scope="col" className="pb-1.5 text-right text-indigo-200">{text.other} ({report.otherCount})</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {measures.map((metric) => (
              <tr key={metric}>
                <Result report={report} locale={locale} metric={metric} group="selected" />
                <th scope="row" className="px-1.5 text-center text-xs font-medium text-slate-200 sm:text-sm">{metric === 'ga' ? stats.ga + ' / 90' : metric === 'rating' ? stats.rating : text[metric]}</th>
                <Result report={report} locale={locale} metric={metric} group="other" />
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">{text.fractions}</p>
      </div>
      <RankBands report={report} locale={locale} />
    </section>
  );
}
