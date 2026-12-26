import type { TopRightCopy } from '../lib/topRightCopy';
import { radarAxes, radarProfile, type Comparison, type Point } from '../lib/topRight';
import { gold, blue } from './Plot';

const steps = [20,40,60,80,100];

export default function Radar({ t, data, pinned, totals, compact = false }: {
  t: TopRightCopy; data: Comparison; pinned?: Point; totals: boolean; compact?: boolean;
}) {
  if (!data.focus) return null;
  const labels = radarAxes.map(axis => t.axes[axis]);
  const focus = radarProfile(data.rows, data.focus, totals, t.metrics);
  const peer = pinned ? radarProfile(data.rows, pinned, totals, t.metrics) : null;
  const width = compact ? 428 : 620;
  const height = compact ? 380 : 416;
  const radius = compact ? 117 : 141;
  function xy(i: number, amount: number) {
    const a = i * Math.PI / 3;
    const distance = radius * amount / 100;
    return {
      x: Number((width/2 + distance * Math.sin(a)).toFixed(2)),
      y: Number((height/2 - distance * Math.cos(a)).toFixed(2)),
    };
  }
  function shape(values: number[]) {
    return values.map((amount,i) => {
      const {x,y} = xy(i, amount);
      return x.toFixed(2)+','+y.toFixed(2);
    }).join(' ');
  }
  return <svg viewBox={`0 0 ${width} ${height}`} width="100%" height="100%" role="img"
    aria-label={t.radarLabel}>
    {steps.map(step => <polygon key={step} points={shape(Array(6).fill(step))}
      stroke={step === 100 ? '#667299' : '#364262'} fill="none" />)}
    {labels.map((label,i) => {
      const v = xy(i,100);
      return <line key={label} x1={width/2} y1={height/2} x2={v.x} y2={v.y} stroke="#39476b"/>;
    })}
    <polygon points={shape(Array(6).fill(50))} stroke="#9aaacc" strokeDasharray="4 5" fill="none"/>
    {[peer,focus].map((axes,i) => {
      if (!axes) return null;
      const color = i ? gold : blue;
      return <g key={i}>
        <polygon points={shape(axes.map(a=>a.percentile))} strokeWidth={3} strokeLinejoin="round"
          stroke={color} fill={color} fillOpacity=".16" />
        {axes.map((a,j) => {
          const v = xy(j,a.percentile);
          return <circle key={a.metric} cx={v.x} cy={v.y} r={4.6} fill={color} stroke="#101632" strokeWidth={1.5}/>;
        })}
      </g>;
    })}
    {labels.map((label,i) => {
      const v = xy(i,100);
      const center = i === 0 || i === 3;
      const x = center ? v.x : v.x + (i < 3 ? 1 : -1) * (compact ? 55 : 78);
      const y = v.y + (i === 0 ? -36 : i === 3 ? 31 : -6);
      return <g key={label} textAnchor="middle" fontSize={compact ? 14 : 16} fontWeight="600">
        <text x={x} y={y} fill="#e6ecff">{label}</text>
        <text x={x} y={y+22} fontSize={compact && peer ? 15 : 18} fill={gold}>
          {data.tick(focus[i].percentile)}{peer && <><tspan fill="#94a3b8"> / </tspan><tspan fill={blue}>{data.tick(peer[i].percentile)}</tspan></>}
        </text>
      </g>;
    })}
  </svg>;
}
