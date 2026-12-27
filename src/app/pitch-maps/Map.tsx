import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { pitchColor, type PitchReport } from '../lib/pitchMaps';
import type { SiteLanguage } from '../lib/siteLanguages';
import PitchLines from './PitchLines';
import { labels } from './labels';

type Props = { report: PitchReport; locale: SiteLanguage };

function Pitch({ metric, locale, map }: {
  metric: PitchReport['filters']['metric']; locale: SiteLanguage; map: NonNullable<PitchReport['map']>;
}) {
  const t = labels[locale];
  const { peak, cells, mapped } = map;
  const [chosen, setChosen] = useState(() => cells.indexOf(peak));
  const [hover, setHover] = useState<number | null>(null);
  const active = hover ?? chosen;
  const percent = (value: number) => mapped ? Math.round(value * 100 / mapped) + '%' : '–';
  const half = (i: number) => i % 6 < 3 ? t.own : t.opposition;
  return <div>
    <div className="mb-2 flex items-center justify-between text-xs text-slate-300">
      <span className="flex items-center gap-2">
        {t.direction}<ArrowRight size={16} aria-hidden />
      </span>
      <span className="flex items-center gap-1" aria-hidden="true">
        0
        {peak > 0 && <span className="mx-0.5 flex overflow-hidden rounded-sm">
          {[0, 1, 4, 9, 16, 25].map(n =>
            <span className="h-2 w-3" style={pitchColor(metric, n, 25)} key={n} />)}
        </span>}
        {peak > 0 ? peak : null}
      </span>
    </div>
    <div className="relative grid aspect-[630/408] grid-cols-6 grid-rows-3 overflow-hidden rounded-lg"
      onMouseLeave={() => setHover(null)} role="group" aria-label={t[metric]}>
      {cells.map((value, i) => <button key={i} type="button" tabIndex={i === chosen ? 0 : -1}
        aria-label={[t.zone + ' ' + (i + 1), half(i), String(value), percent(value)].join(' · ')}
        aria-pressed={chosen === i}
        className="group relative cursor-pointer border-[0.5px] border-[#071424]/35 text-lg font-semibold motion-safe:transition-colors focus-visible:z-20 focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-amber-200 sm:text-2xl"
        style={pitchColor(metric, value, peak)}
        onMouseEnter={() => setHover(i)}
        onFocus={() => { setHover(null); setChosen(i); }}
        onClick={() => setChosen(i)}
        onKeyDown={event => {
          const offset = { ArrowUp: -6, ArrowDown: 6, ArrowLeft: -1, ArrowRight: 1 };
          const key = event.key;
          if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'ArrowUp' && key !== 'ArrowDown') return;
          event.preventDefault();
          const next = event.currentTarget.parentElement?.children.item(i + offset[key]);
          if (next instanceof HTMLButtonElement) next.focus();
        }}>
        <span className="relative z-10">{value}</span>
        {active === i && <span className="absolute inset-0.5 rounded border-2 border-white/90" />}
      </button>)}
      <div className="pointer-events-none absolute inset-0"><PitchLines width="100%" height="100%" /></div>
    </div>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 sm:text-sm" aria-live="polite">
      <span>{t.zone} {active + 1} · {half(active)}</span>
      <span className="font-semibold text-white">{mapped > 0 ? cells[active] + ' / ' + mapped + ' · ' + percent(cells[active]) : '0'}</span>
    </div>
  </div>;
}

export default function MapPanel({ report, locale }: Props) {
  const { covered, count, total, filters, map } = report;
  const t = labels[locale];
  const accent = filters.metric === 'losses' ? '#ffbf88' : '#91ddff';
  return <div className={'grid items-center gap-5 sm:gap-8 ' + (map ? 'md:grid-cols-[minmax(0,1.8fr)_minmax(15rem,1fr)]' : '')}>
    {map && <Pitch locale={locale} metric={filters.metric} map={map} />}
    <div>
      <dl className="flex flex-wrap gap-x-7 gap-y-2" aria-live="polite">
        <div>
          <dt className="text-sm font-medium text-slate-300">{t[filters.metric]}</dt>
          <dd className="mt-1 text-4xl font-semibold tracking-tight sm:text-5xl">{total}</dd>
        </div>
        {map && covered !== count && <div>
          <dt className="text-sm font-medium text-slate-300">{t.mapped}</dt>
          <dd className="mt-1 text-4xl font-semibold tracking-tight sm:text-5xl" style={{ color: accent }}>{map.mapped}</dd>
        </div>}
      </dl>
      {map ? <div className="mt-5">
        {[{ label: t.own, value: map.own }, { label: t.opposition, value: map.opposition }].map(({ label, value }) => {
          const portion = map.mapped ? value / map.mapped : 0;
          return <div key={label} className="mt-4">
            <div className="mb-2 flex items-center justify-between gap-2 text-sm">
              <span>{label}</span>
              <span className="font-semibold">{value}
                {map.mapped > 0 && <span className="ml-2 text-slate-300">{Math.round(portion * 100)}%</span>}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full rounded-full motion-safe:transition-[width]" style={{ width: portion * 100 + '%', backgroundColor: accent }} />
            </div>
          </div>;
        })}
      </div> : <p className="mt-4 text-slate-200">{t.noMap}</p>}
      <div className="mt-5 flex items-center justify-between gap-2 border-t border-white/10 pt-4 text-sm text-slate-300">
        <span>{t.coverage}</span>
        <span className="font-medium text-white">{covered} / {count}</span>
      </div>
    </div>
  </div>;
}
