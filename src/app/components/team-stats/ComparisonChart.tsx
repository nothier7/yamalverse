import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { chartColors as c } from '../../lib/chartColors';
import { paceMetrics, type PaceMetric } from '../../lib/teamStats';
import { type SeasonWindow } from '../../lib/seasonWindow';
import SeasonPlot, { seasonSeries } from './SeasonPlot';

type Props = {
  model: SeasonWindow;
  onMetric: (metric: PaceMetric) => void;
  onCutoff: (through: string | null) => void;
};

const stepButton = 'grid size-10 shrink-0 place-items-center rounded-md border border-white/15 text-slate-100 hover:bg-white/10 disabled:opacity-40';

export default function ComparisonChart({ model, onMetric, onCutoff }: Props) {
  const { metric, comparison, pace, step, x, min, label, serialize } = model;
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(540);
  useEffect(() => {
    const holder = ref.current;
    if (!holder) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.max(200, Math.round(entry.contentRect.width))));
    observer.observe(holder);
    return () => observer.disconnect();
  }, []);

  const sides = seasonSeries(model);
  const dates = comparison.kind === 'date';
  const unit = dates ? 'day' : 'appearance';
  const measured = sides.filter(s => s.value !== null);
  const [a, b] = sides;
  const gap = a.value === null || b.value === null ? null : a.value - b.value;
  const unitLabel = metric === 'contributions' ? 'G+A' : Math.abs(gap ?? 0) === 1 ? metric.slice(0, -1) : metric;
  const leader = gap !== null && gap < 0 ? b : a;
  const reading = sides.map(s => s.name + ': ' + (s.value ?? 'not available')).join(', ');
  const presets = dates ? [] : [5, 10, 15, 20, 30, 40, 50].filter(n => n < pace.end);
  function move(value: number) {
    onCutoff(value === pace.end ? null : serialize(value));
  }

  return <figure className="min-w-0 px-3 py-4 text-white sm:p-5" style={{ backgroundColor: c.sheet }}>
    <figcaption className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
      <span className="text-lg font-semibold tracking-tight sm:text-xl">{label}</span>
      {gap !== null && <span className="text-sm font-medium" style={{ color: gap ? leader.color : c.muted }}>
        {gap === 0 ? 'Level on ' + unitLabel : leader.name + ' +' + Math.abs(gap).toLocaleString('en') + ' ' + unitLabel}
      </span>}
    </figcaption>
    <div className="my-3 grid grid-cols-4 gap-1 rounded-lg bg-slate-950/60 p-1" role="group" aria-label="Cumulative stat">
      {(['contributions', 'goals', 'assists', 'minutes'] as const).map(key =>
        <button type="button" key={key} onClick={() => onMetric(key)} aria-pressed={metric === key}
          className="min-h-10 rounded-md text-xs font-semibold text-slate-300 hover:bg-white/10 aria-pressed:bg-[#33416c] aria-pressed:text-white sm:text-sm">
          {paceMetrics[key]}
        </button>)}
    </div>
    <div className="grid grid-cols-2 gap-2">
      {sides.map(({ name, color, dashed, value }) => <div key={name} className="last:text-right" style={{ color }}>
        <div className="inline-flex items-center gap-2 text-sm font-semibold">
          <svg width="24" height="8" aria-hidden="true">
            <path d="M0 4H24" stroke="currentColor" strokeWidth="3" strokeDasharray={dashed ? '6 3' : undefined} />
          </svg>{name}
        </div>
        <div className="mt-1 text-3xl font-semibold tracking-tight tabular-nums">
          {value?.toLocaleString('en') ?? '–'} <span className="text-xs font-medium tracking-normal text-slate-300">{paceMetrics[metric]}</span>
        </div>
      </div>)}
    </div>
    <div ref={ref} className="mt-1">
      <SeasonPlot width={width} height={width < 410 ? 195 : 230} model={model}/>
    </div>
    {measured.length !== 2 && <p className="mt-2 text-xs text-slate-300">A dash means no appearance or incomplete data in the selected period.</p>}
    <div className="mt-4 border-t border-white/10 pt-3">
      <div className="flex items-center gap-3">
        <button type="button" aria-label={'Previous ' + unit} className={stepButton} disabled={x === min}
          onClick={() => move(x - step)}><ChevronLeft size={18}/></button>
        <input className="h-10 min-w-0 grow cursor-pointer accent-[#76b4ff] scheme-dark" type="range" min={min} max={pace.end} step={step}
          value={x} disabled={min === pace.end} aria-label="Comparison cutoff" aria-valuetext={label + ', ' + paceMetrics[metric] + ', ' + reading}
          onChange={e => move(e.target.valueAsNumber)}/>
        <button type="button" aria-label={'Next ' + unit} className={stepButton} disabled={x === pace.end}
          onClick={() => move(x + step)}><ChevronRight size={18}/></button>
      </div>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 text-xs text-slate-300">
        {dates && <span>Move the slider to compare by date.</span>}
        {[...presets, pace.end].map(n => <button key={n} type="button" aria-pressed={x === n}
          className="min-h-9 min-w-9 rounded-md px-2 font-semibold hover:bg-white/10 aria-pressed:bg-blue-400/15 aria-pressed:text-blue-200"
          onClick={() => move(n)}>{n === pace.end ? 'Latest' : n}</button>)}
      </div>
    </div>
  </figure>;
}
