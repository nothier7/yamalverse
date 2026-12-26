import type { PointerEvent } from 'react';
import type { Comparison, Point } from '../lib/topRight';
import type { TopRightCopy } from '../lib/topRightCopy';
import { chartColors as c } from '../lib/chartColors';
import { scaleFor, shortName } from './graphics';

type Props = {
  t: TopRightCopy;
  data: Comparison;
  totals: boolean;
  pinned?: Point;
  hover?: Point;
  width: number;
  height: number;
  onHover?: (point?: Point) => void;
  onPin?: (point: Point) => void;
};

export default function Plot({ t, data, totals, pinned, hover, width, height, onHover, onPin }: Props) {
  const { x, y, rows, focus, showZone } = data;
  const small = width < 500;
  const left = small ? 34 : 44, top = 41, right = width - (small ? 17 : 22), bottom = height - 56;
  const horizontal = scaleFor(x.max, totals), vertical = scaleFor(y.max, totals);
  const X = (v: number) => left + (right - left) * v / horizontal.limit;
  const Y = (v: number) => bottom - (bottom - top) * v / vertical.limit;
  const featured = [...new Set([focus, pinned, hover].filter((p): p is Point => !!p))];
  const points = [...rows.filter(p => !featured.includes(p)), ...featured];
  const leaders = [data.ahead.length === 1 ? data.ahead[0] : undefined,
    ...(['rankX','rankY'] as const).map(rank => {
      const first = rows.filter(p => p[rank] === 1);
      return first.length === 1 ? first[0] : undefined;
    })];
  const named = [...new Set([...featured, ...leaders.filter((p): p is Point => !!p)])];
  const annotations: { p: Point; label: string; left: number; right: number; y: number; size: number }[] = [];
  for (const p of named) {
    const active = featured.includes(p);
    const label = p === focus ? (small ? 'Yamal' : 'Lamine Yamal') : shortName(p.name, small ? 11 : 19);
    const size = (small ? 12 : 14) + Number(active);
    const span = label.length * size * 0.62 + 14;
    const px = X(p.x), py = Y(p.y);
    const positions = [px + 17, px - 17 - span, px - span / 2].flatMap((a, i) =>
      (i === 2 ? [-31, 31] : [0, -26, 26, -54, 54]).map(dy => {
        const start = Math.max(left, Math.min(right - span, a));
        return { p, label, left: start, right: start + span, y: py + dy, size };
      }));
    const free = positions.filter(r =>
      r.y >= top + 1 && r.y <= bottom - 6 &&
      !annotations.some(a => a.left < r.right + 5 && a.right > r.left - 5 && Math.abs(r.y - a.y) < 28));
    const avoid = (points: Point[]) => free.find(r => !points.some(q =>
      X(q.x) > r.left - 12 && X(q.x) < r.right + 12 && Math.abs(Y(q.y) - r.y) < 24));
    const location = avoid(named) ?? (active ? avoid(featured) : undefined);
    if (location) annotations.push(location);
  }
  function nearest(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const cursorX = (event.clientX - rect.left) * width / rect.width;
    const cursorY = (event.clientY - rect.top) * height / rect.height;
    let hit: Point | undefined;
    let distance = event.pointerType === 'touch' ? 18 : 10;
    for (const p of points) {
      const d = Math.hypot(X(p.x) - cursorX, Y(p.y) - cursorY);
      if (d <= distance) {
        hit = p;
        distance = d;
      }
    }
    return hit;
  }

  // Densely populated parts of the plot get brighter without a DOM node per player.
  const radius = small ? 2.4 : 3.2;
  const layers = Array.from({ length: 6 }, () => '');
  points.forEach((p, i) => {
    if (p.inside || named.includes(p)) return;
    layers[i % layers.length] += `M${(X(p.x)-radius).toFixed(1)} ${Y(p.y).toFixed(1)}a${radius} ${radius} 0 1 0 ${radius*2} 0a${radius} ${radius} 0 1 0 -${radius*2} 0`;
  });
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}
      style={onPin ? {width:'100%', height:'auto', display:'block', cursor:hover ? 'pointer' : undefined} : undefined}
      role="img" aria-label={t.plotLabel.replace('{x}', x.title).replace('{y}', y.title).replace('{n}', String(rows.length))}
      onPointerMove={e => { if (onHover && e.pointerType !== 'touch') onHover(nearest(e)); }}
      onPointerLeave={() => onHover?.(undefined)}
      onPointerUp={e => { const p = nearest(e); if (p) onPin?.(p); }}>
      <g fontSize={small ? 11 : 13} fill={c.muted}>
        {horizontal.ticks.map(u => <g key={u}>
          <path d={`M${X(u)} ${top}V${bottom}`} stroke={u ? c.grid : c.axis} strokeDasharray={u ? '2 4' : undefined}/>
          <text x={X(u)} y={bottom + 21} textAnchor="middle">{data.tick(u)}</text>
        </g>)}
        {vertical.ticks.map(v => <g key={v}>
          <path d={`M${left} ${Y(v)}H${right}`} stroke={v ? c.grid : c.axis}/>
          <text x={left - 8} y={Y(v) + 4} textAnchor="end">{data.tick(v)}</text>
        </g>)}
        <g fill={c.title} fontWeight="650" fontSize={small ? 12 : 15}>
          <text x={left} y={17}>{y.title} ↑</text>
          <text textAnchor="end" x={right} y={height - 6}>{x.title} →</text>
        </g>
      </g>
      {showZone && <rect x={X(x.threshold)} y={top} width={right - X(x.threshold)} height={Y(y.threshold) - top}
        fill={c.gold} fillOpacity=".12" stroke={c.box} strokeWidth="1.2" />}
      <path d={`M${X(x.median)} ${top}V${bottom} M${left} ${Y(y.median)}H${right}`}
        stroke={c.muted} strokeOpacity=".8" strokeWidth="1.2" strokeDasharray="5 5"/>
      {layers.map((d, i) => d && <path key={i} d={d} fill={c.base} fillOpacity=".65" />)}
      {points.filter(p => p.inside || named.includes(p)).map(p => {
        const active = featured.includes(p);
        const color = p === focus ? c.focus : active ? c.peer : p.inside ? c.box : c.muted;
        return <g key={p.id} transform={`translate(${X(p.x)} ${Y(p.y)})`}>
          {active && <circle r={11} fill={color} fillOpacity=".18" stroke={color} strokeOpacity=".7"/>}
          <circle r={active ? 7 : small ? 3.3 : 4.3} fill={active ? color : p.inside ? c.gold : c.base}
            stroke={active ? c.sheet : color} strokeWidth={active ? 2 : 1}/>
        </g>;
      })}
      {annotations.map(({ p, label, left: start, right: end, y: cy, size }) => {
        const active = featured.includes(p);
        const color = p === focus ? c.focus : active ? c.peer : c.title;
        const px = X(p.x), py = Y(p.y);
        const dx = Math.max(start, Math.min(end, px)) - px, dy = cy - py;
        const length = Math.hypot(dx, dy);
        return <g key={p.id}>
          <line x1={px + dx * 8 / length} y1={py + dy * 8 / length} x2={px + dx} y2={cy} stroke={color} />
          <rect x={start} y={cy - 12} width={end - start} height={24} rx="5" fill={active ? color : c.sheet}/>
          <text x={(start + end) / 2} y={cy + size * .34} textAnchor="middle"
            fill={active ? c.sheet : color} fontSize={size} fontWeight="700">{label}</text>
        </g>;
      })}
    </svg>
  );
}
