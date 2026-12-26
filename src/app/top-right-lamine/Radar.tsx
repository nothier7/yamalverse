import type { TopRightCopy } from '../lib/topRightCopy';
import { radarAxes, radarProfile, type Comparison, type Point } from '../lib/topRight';
import { chartColors as c } from '../lib/chartColors';

const steps = [100, 75, 50, 25];

export default function Radar({ t, data, pinned, totals, compact = false }: {
  t: TopRightCopy; data: Comparison; pinned?: Point; totals: boolean; compact?: boolean;
}) {
  if (!data.focus) return null;
  const labels = radarAxes.map(axis => t.axes[axis]);
  const focus = radarProfile(data.rows, data.focus, totals, t.metrics);
  const peer = pinned ? radarProfile(data.rows, pinned, totals, t.metrics) : null;
  const width = compact ? 378 : 620;
  const height = compact ? 326 : 424;
  const radius = compact ? 94 : 144;
  function xy(i: number, amount: number) {
    const a = i * Math.PI / 3;
    const distance = radius * amount / 100;
    return {
      x: Number((width/2 + distance * Math.sin(a)).toFixed(1)),
      y: Number((height/2 - distance * Math.cos(a)).toFixed(1)),
    };
  }
  function shape(values: number[]) {
    return values.map((amount,i) => {
      const {x,y} = xy(i, amount);
      return x.toFixed(1)+','+y.toFixed(1);
    }).join(' ');
  }
  return <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" role="img"
    aria-label={t.radarLabel}>
    {steps.map((step, i) => <polygon key={step} points={shape(labels.map(() => step))}
      fill={i % 2 === 0 ? c.header : c.sheet} stroke={step === 100 ? c.axis : c.grid} />)}
    {labels.map((label, i) => {
      const v = xy(i, 100);
      return <line key={label} x1={width / 2} y1={height / 2} x2={v.x} y2={v.y} stroke={c.axis} strokeOpacity=".55"/>;
    })}
    <polygon points={shape(labels.map(() => 50))} stroke={c.muted} strokeWidth="1.4" strokeDasharray="4 4" fill="none"/>
    {[focus, peer].map((axes, i) => {
      if (!axes) return null;
      const color = i ? c.peer : c.focus;
      return <g key={i}>
        <polygon points={shape(axes.map(a => a.percentile))} strokeWidth={i ? 2.5 : 3.5} strokeLinejoin="round"
          stroke={color} fill={color} fillOpacity={i ? '.08' : '.18'} />
        {axes.map((a, j) => {
          const v = xy(j, a.percentile);
          return i
            ? <rect key={a.metric} x={v.x - 3.6} y={v.y - 3.6} width="7.2" height="7.2" fill={c.sheet} stroke={color} strokeWidth={2}/>
            : <circle key={a.metric} cx={v.x} cy={v.y} r={5} fill={color} stroke={c.sheet} strokeWidth={1.8}/>;
        })}
      </g>;
    })}
    {labels.map((label, i) => {
      const v = xy(i, 100);
      const center = i === 0 || i === 3;
      const x = center ? v.x : v.x + (i < 3 ? 1 : -1) * (compact ? 54 : 86);
      const y = v.y + (i === 0 ? -42 : i === 3 ? 29 : -5);
      const size = compact && !center && label.length > 12 ? 13 : compact ? 14 : 16;
      return <g key={label} textAnchor="middle" fontWeight="600">
        <text x={x} y={y} fontSize={size} fill={c.title}>{label}</text>
        <text x={x} y={y + (compact ? 21 : 25)} fontSize={compact && peer ? 16 : compact ? 19 : 21}
          fontWeight="700" fill={c.focus}>
          {data.tick(focus[i].percentile)}{peer && <><tspan fill={c.muted}> / </tspan><tspan fill={c.peer}>{data.tick(peer[i].percentile)}</tspan></>}
        </text>
      </g>;
    })}
  </svg>;
}
