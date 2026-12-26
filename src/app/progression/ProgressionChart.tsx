import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { chartColors as c } from '../lib/chartColors';
import { formatMatchDate } from '../lib/matchSummary';
import { getMilestones, PROGRESSION_METRICS, type ProgressionMetric, type ProgressionPoint, type ProgressionView } from '../lib/progression';
import { progressionLayout } from '../lib/progressionGraphic';

type SelectPoint = (index: number, preview?: boolean) => void;

type PlotProps = {
  points: ProgressionPoint[];
  metric: ProgressionMetric;
  view: ProgressionView;
  activeIndex: number;
};

export function plotKey({ points, metric, view }: Omit<PlotProps, 'activeIndex'>) {
  const stacked = view === 'form' && metric === 'ga';
  const key = stacked
    ? [{ label: 'Goals', color: c.focus }, { label: 'Assists', color: c.peer }]
    : [{ label: view === 'career' ? 'Running total' : PROGRESSION_METRICS[metric].label, color: c.focus }];
  if (view === 'form' && points.some(p => p.average !== null)) key.push({ label: '5-match average', color: c.gold });
  if (points.some(p => p.value === null)) key.push({ label: 'No data', color: c.muted });
  return key;
}

export function ProgressionPlot({ points, metric, view, activeIndex, width, height, setActive }: PlotProps & {
  width: number; height: number; setActive?: SelectPoint;
}) {
  const plot = useMemo(() => progressionLayout(points, view, width, height), [points, view, width, height]);
  const { left, right, top, bottom, spacing, x, y, labels, ticks, values, segments } = plot;
  const form = view === 'form';
  const font = width < 450 ? 11 : setActive ? 13 : 15;
  const bar = Math.min(34, spacing * 0.7);
  const marker = x(activeIndex);
  const current = values[activeIndex];
  const cursorLabel = '#' + (activeIndex + 1) + '  ·  ' + (current ?? '–');
  const tagWidth = cursorLabel.length * font * 0.64 + 18;
  const tagX = Math.max(left, Math.min(marker - tagWidth / 2, right - tagWidth));
  const milestones = form ? [] : getMilestones(points, metric);
  const metricLabel = PROGRESSION_METRICS[metric].label;
  const hue = form ? c.gold : c.focus;
  const multiYear = points[0].match.year !== points[points.length - 1].match.year;
  const inset = multiYear ? 39 : 28;

  function choose(event: PointerEvent<SVGRectElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const index = Math.floor((event.clientX - rect.left) * points.length / rect.width);
    setActive?.(Math.max(0, Math.min(points.length - 1, index)), event.type !== 'pointerup');
  }

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}
      className={setActive ? 'block h-auto w-full touch-pan-y' : undefined}
      role="img" aria-label={metricLabel + (form ? ' by match' : ' running total')} fontSize={font} fill={c.muted}>
      {ticks.map(tick => (
        <g key={tick}>
          <path d={`M${left} ${y(tick)}H${right}`} stroke={tick ? c.grid : c.axis} />
          <text x={left - 8} y={y(tick) + 4} textAnchor="end">{tick}</text>
        </g>
      ))}
      {labels.map(i => (
        <g key={i}>
          <path d={`M${x(i)} ${top}V${bottom}`} stroke={c.grid} strokeDasharray="2 4"/>
          <text x={Math.min(x(i), right - 5)} y={bottom + 20} textAnchor="middle" fill={c.title} fontWeight="600">#{i + 1}</text>
          <text x={Math.min(width - inset, Math.max(x(i), inset))} y={bottom + 39} textAnchor="middle" fontSize={font - 0.5}>
            {formatMatchDate(points[i].match.date)}{multiYear && ' ’' + points[i].match.date.slice(2, 4)}
          </text>
        </g>
      ))}
      {points.map(({ match, value }, i) => {
        const px = x(i);
        if (value === null) return <path key={i} d={`M${px - 3} ${bottom - 5}l6 6m0 -6l-6 6`} stroke={c.muted} strokeWidth={1.7} />;
        if (!form) return null;
        if (!value) return <rect key={i} x={px - bar / 2} y={bottom - 2} width={bar} height="2" fill={c.base}/>;
        const lower = metric === 'ga' && match.goals !== null ? match.goals : value;
        return <g key={i} opacity={i === activeIndex ? 1 : 0.78}>
          <rect x={px - bar / 2} y={y(lower)} width={bar} height={bottom - y(lower)} fill={c.focus}/>
          {value > lower && <rect x={px - bar / 2} y={y(value)} width={bar} height={y(lower) - y(value)} fill={c.peer}/>}
        </g>;
      })}
      {segments.map(({ start, end, d, first }) => start === end
        ? <circle key={start} cx={x(start)} cy={y(first)} r={4} fill={hue} stroke={c.sheet} strokeWidth={1.5}/>
        : <g key={start}>
          {!form && <path d={d + 'V' + bottom + 'H' + x(start) + 'Z'} fill={c.focus} opacity=".13"/>}
          {form && <path d={d} stroke={c.sheet} strokeWidth={5.5} strokeLinejoin="round" fill="none"/>}
          <path d={d} fill="none" stroke={hue} strokeWidth={form ? 2.5 : 3.2}
            strokeLinejoin="round" strokeLinecap="round"/>
        </g>)}
      {milestones.map(({ value, index }) => {
        const total = points[index].total;
        return total === null ? null : <circle key={value} cx={x(index)} cy={y(total)} r={5}
          fill={c.gold} stroke={c.sheet} strokeWidth="2"><title>{`Reached ${value} ${metricLabel.toLowerCase()}`}</title></circle>;
      })}
      <path d={`M${marker} 27V${bottom}`} stroke={c.title} strokeDasharray="3 4" opacity=".8" />
      <rect x={tagX} y={2} width={tagWidth} height={25} rx={5} fill={c.focus}/>
      <text x={tagX + tagWidth / 2} y={19} fill={c.sheet} fontWeight={700} textAnchor="middle">{cursorLabel}</text>
      {current != null && <circle cx={marker} cy={y(current)} r={5} fill={c.title} stroke={c.sheet} strokeWidth={2}/>}
      {setActive && <rect x={left} y={top - 12} width={right - left} height={bottom - top + 20} fill="transparent"
        className="cursor-crosshair" onPointerDown={choose} onPointerUp={choose}
        onPointerLeave={() => setActive(-1, true)} onPointerCancel={() => setActive(-1, true)}
        onPointerMove={event => { if (event.pointerType === 'mouse' || event.buttons) choose(event); }} />}
    </svg>
  );
}

export default function ProgressionChart({ setActive, ...props }: PlotProps & { setActive: SelectPoint }) {
  const { activeIndex, points, view, metric } = props;
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(680);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) setWidth(Math.max(235, Math.floor(entry.contentRect.width)));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  function handleKeys(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') setActive(Math.max(0, activeIndex - 1));
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') setActive(Math.min(points.length - 1, activeIndex + 1));
    else if (event.key === 'Home') setActive(0);
    else if (event.key === 'End') setActive(points.length - 1);
    else return;
    event.preventDefault();
  }

  const { match, value, total } = points[activeIndex];
  const n = view === 'form' ? value : total;
  return (
    <div ref={ref} tabIndex={0} role="slider" aria-label="Explore appearances"
      aria-valuemin={1} aria-valuemax={points.length} aria-valuenow={activeIndex + 1}
      aria-valuetext={`Match ${activeIndex + 1}: ${formatMatchDate(match.date, 'full')} vs ${match.opponent}. ${PROGRESSION_METRICS[metric].label}: ${n ?? 'not recorded'}`}
      aria-describedby="progression-chart-instructions" onKeyDown={handleKeys}
      className="min-w-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-300">
      <ProgressionPlot {...props} width={width} height={width < 500 ? 252 : 320} setActive={setActive}/>
    </div>
  );
}
