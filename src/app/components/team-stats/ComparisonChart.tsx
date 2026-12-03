import { formatMatchDate } from '../../lib/matchSummary';
import { getComparisonPace, type TeamComparison } from '../../lib/teamStats';

const WIDTH = 600;
const HEIGHT = 154;
type Point = { x: number; value: number };

export default function ComparisonChart({ comparison }: { comparison: TeamComparison }) {
  const pace = getComparisonPace(comparison);
  const lines = [
    { name: comparison.first.period.label, points: pace.first, color: '#5eead4', dashed: false },
    { name: comparison.second.period.label, points: pace.second, color: '#a5b4fc', dashed: true },
  ];
  const visible = lines.filter(({ points }) => points.length);
  const missing = lines.filter(({ points }) => !points.length);
  const top = Math.max(4, Math.ceil(Math.max(0, ...visible.flatMap(({ points }) => points.map(({ value }) => value))) / 4) * 4);
  const range = Math.max(1, pace.end - pace.start);
  const yLabels = [top, top * 0.75, top * 0.5, top * 0.25, 0];
  const middle = comparison.kind === 'date' ? pace.start + range / 2 : Math.floor(comparison.count / 2);
  const ticks = middle > pace.start && middle < pace.end ? [pace.start, middle, pace.end] : [pace.start, pace.end];
  const x = (value: number) => Math.min(WIDTH, Math.max(0, (value - pace.start) / range * WIDTH));
  const y = (value: number) => HEIGHT - (value / top) * HEIGHT;

  function path(points: readonly Point[]) {
    return points.map((point, index) => index
      ? `H ${x(point.x).toFixed(2)} V ${y(point.value).toFixed(2)}`
      : `M ${x(point.x).toFixed(2)} ${y(point.value).toFixed(2)}`).join(' ');
  }

  return (
    <figure className="min-w-0 rounded-xl border border-white/10 bg-slate-950/50 p-4 sm:p-5">
      <figcaption className="font-semibold text-white">Cumulative goals + assists</figcaption>
      {visible.length ? (
        <>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-300">
            {visible.map(({ name, color, dashed }) => (
              <span key={name} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className={`w-4 border-t-2 ${dashed ? 'border-dashed' : ''}`} style={{ borderColor: color }} />
                {name}
              </span>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2">
            <div aria-hidden="true" className="flex h-40 flex-col justify-between text-right text-xs leading-none tabular-nums text-slate-400">
              {yLabels.map((label) => <span key={label}>{label}</span>)}
            </div>
            <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none"
              className="my-1.5 h-[148px] w-full overflow-visible">
              {yLabels.map((label) => (
                <line key={label} x1="0" y1={y(label)} x2={WIDTH} y2={y(label)}
                  stroke="rgba(148,163,184,.23)" vectorEffect="non-scaling-stroke" />
              ))}
              {visible.map(({ name, points, color, dashed }) => (
                <path key={name} d={path(points)} stroke={color} strokeWidth={2}
                  strokeDasharray={dashed ? '5 4' : undefined}
                  fill="none" vectorEffect="non-scaling-stroke" />
              ))}
            </svg>
            <div aria-hidden="true" className="relative col-start-2 mt-1 h-4 text-xs tabular-nums text-slate-400">
              {ticks.map((tick, index) => (
                <span key={tick} className={`absolute ${index === 0 ? 'left-0' : index === ticks.length - 1 ? 'right-0' : '-translate-x-1/2'}`}
                  style={index > 0 && index < ticks.length - 1 ? { left: `${x(tick) / WIDTH * 100}%` } : undefined}>
                  {comparison.kind === 'date' ? formatMatchDate(new Date(tick).toISOString()) : tick}
                </span>
              ))}
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-slate-400">
            {comparison.kind === 'appearances' ? 'Appearances' : 'Calendar dates aligned across the two periods'}
          </p>
        </>
      ) : null}
      {missing.length ? (
        <p className="mt-3 text-xs leading-relaxed text-slate-400">
          No complete goals and assists series for {missing.map(({ name }) => name).join(' or ')} in this window.
        </p>
      ) : null}
    </figure>
  );
}
