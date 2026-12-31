import { Check, ImageDown, Link2 } from 'lucide-react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useState } from 'react';
import { shareUrl, track } from '../../lib/engagement';
import { formatMatchDate, matchHref } from '../../lib/matchSummary';
import { seasonRace } from '../../lib/seasonRace';
import { chartMetric, comparisonLink, seasonWindow, type SeasonWindow } from '../../lib/seasonWindow';
import type { TeamComparison, TeamStatsScope } from '../../lib/teamStats';
import PeriodRaceButton from '../PeriodRaceButton';
import ComparisonChart from './ComparisonChart';

const SeasonCard = dynamic(() => import('./SeasonCard'));

const NUMBER = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const METRICS = [
  ['appearances', 'Apps'], ['minutes', 'Minutes'], ['goals', 'Goals'], ['assists', 'Assists'],
  ['contributions', 'G+A'], ['per90', 'G+A / 90'],
] as const;

export function statNumber(number: number | null) {
  return number === null ? '–' : NUMBER.format(number);
}

type Props = {
  comparison: TeamComparison;
  scope: TeamStatsScope;
  metric: string | null;
  through: string | null;
  onChange: (values: Record<string, string | null>) => void;
};

function Actions({ model, scope, link }: { model: SeasonWindow; scope: TeamStatsScope; link: string }) {
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [show, setShow] = useState(false);
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopy('copied');
      track('copy_link');
    } catch {
      setCopy('manual');
    }
  }
  const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-2 text-sm font-semibold';
  const { comparison: c, metric } = model;
  const slug = ['yamal', scope.toLowerCase(), c.first.period.label, c.second.period.label,
    metric, c.kind, model.serialize(model.x)].join('-').replaceAll('/', '-');
  return <div className="mt-auto grid gap-2 pt-5">
    <PeriodRaceButton race={seasonRace(model, scope)} slug={slug}
      label={c.kind === 'date' ? 'Watch month by month' : 'Watch by appearances'}
      className={button + ' border border-indigo-200/40 text-indigo-100 hover:bg-indigo-200/10'} />
    <button type="button" className={button + ' bg-indigo-200 text-slate-950 hover:bg-indigo-100'}
      aria-haspopup="dialog" onClick={() => setShow(true)}>
      <ImageDown size={17} />Share chart
    </button>
    <button type="button" className={button + ' text-indigo-100 hover:bg-white/10'} onClick={copyLink}>
      {copy === 'copied' ? <Check size={16} /> : <Link2 size={16} />}
      <span role="status">{copy === 'copied' ? 'Link copied' : 'Copy link'}</span>
    </button>
    {copy === 'manual' && <input className="w-full min-w-0 rounded border border-slate-600 p-2 text-sm"
      readOnly aria-label="Comparison link" value={link} onFocus={e => e.currentTarget.select()}/>}
    {show && <SeasonCard model={model} scope={scope} close={() => setShow(false)} />}
  </div>;
}

export default function TeamStatsComparison({ comparison, scope, through, metric, onChange }: Props) {
  const model = seasonWindow(comparison, chartMetric(metric), through);
  const { first: a, second: b, comparison: selected } = model;
  const { first, second } = selected;
  const { path, params } = comparisonLink(scope, model);
  const link = shareUrl(path, params);

  return <div className="grid overflow-hidden rounded-b-xl border border-t-0 border-white/10 bg-[#101a34] text-white tabular-nums lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
    <ComparisonChart model={model} onCutoff={through => onChange({ through })} onMetric={metric => onChange({ metric })}/>
    <section aria-label="Performance comparison" className="flex min-w-0 flex-col border-t border-white/10 px-4 py-5 sm:p-6 lg:border-l lg:border-t-0">
      <table className="w-full table-fixed text-center text-sm">
        <thead>
          <tr>
            <th scope="col" className="pb-3 text-base text-blue-200">{first.period.label}</th>
            <th scope="col" className="pb-3 text-xs font-medium text-slate-300">Stat</th>
            <th scope="col" className="pb-3 text-base text-rose-200">{second.period.label}</th>
          </tr>
        </thead>
        <tbody>
          {METRICS.map(([key, label]) =>
            <tr key={key} className="border-t border-white/10 data-[active=true]:bg-white/[.06]" data-active={key === model.metric}>
              <td className="py-2.5 font-semibold">{key === 'appearances' || a.appearances ? statNumber(a[key]) : '–'}</td>
              <th scope="row" className="text-xs font-medium text-slate-300">{label}</th>
              <td className="py-2.5 font-semibold">{key === 'appearances' || b.appearances ? statNumber(b[key]) : '–'}</td>
            </tr>)}
        </tbody>
      </table>
      <div className="mt-4 border-t border-white/15 pt-3">
        <h2 className="text-sm font-semibold">Last match counted</h2>
        {[first, second].map(({ period, matches }) => {
          const last = matches.at(-1);
          return <div key={period.label} className="mt-1 flex items-center justify-between gap-2 text-sm text-slate-300">
            {period.label}
            {last ? <Link className="py-1 text-indigo-200 hover:underline" href={matchHref(last.id)} prefetch={false}>
              {formatMatchDate(last.date, 'full')} →
            </Link> : '–'}
          </div>;
        })}
      </div>
      <Actions key={link} link={link} model={model} scope={scope}/>
    </section>
  </div>;
}
