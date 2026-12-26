import type { TopRightCopy } from '../lib/topRightCopy';
import type { PointerEvent } from 'react';
import type { Comparison, Point } from '../lib/topRight';

export const gold = '#ffda73';
export const blue = '#66e1ff';
const ink = '#0d1332';

function scale(max: number) {
  const step = [0.1, 0.2, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4, 5, 10, 20, 25, 50].find(v => 4 * v >= max * 1.04);
  return step ? step * 4 : Math.ceil(max * 1.04 / 4) * 4;
}

function shortName(name: string) {
  const words = name.split(' ');
  return words.length === 1 ? name : words[0][0] + '. ' + words.at(-1);
}

type Props = {
  t: TopRightCopy;
  data: Comparison;
  pinned?: Point;
  hover?: Point;
  width: number;
  height: number;
  onHover?: (point?: Point) => void;
  onPin?: (point: Point) => void;
};

export default function Plot({t, data, pinned, hover, width, height, onHover, onPin}: Props) {
  const {x, y, rows, focus, showZone} = data;
  const small = width < 500;
  const left = small ? 32 : 40, top = 40, right = width - 19, bottom = height - 54;
  const maxX = scale(x.max), maxY = scale(y.max);
  const X = (v: number) => left + (right - left) * v / maxX;
  const Y = (v: number) => bottom - (bottom - top) * v / maxY;
  const featured = [...new Set([focus, pinned, hover].filter((p): p is Point => !!p))];
  const points = [...rows.filter(p => !featured.includes(p)), ...featured];
  const leaders = [data.ahead.length === 1 ? data.ahead[0] : undefined,
    ...(['rankX','rankY'] as const).map(rank => {
      const first = rows.filter(p => p[rank] === 1);
      return first.length === 1 ? first[0] : undefined;
    })];
  const named = [...new Set([...featured, ...leaders.filter((p): p is Point => !!p)])];
  const annotations: {p: Point; label: string; left: number; right: number; y: number}[] = [];
  for (const p of named) {
    const label = p === focus ? 'Yamal' : shortName(p.name);
    const size = label.length * (small ? 7.3 : 9);
    const px = X(p.x), py = Y(p.y);
    const start = px + 11, end = px - 11 - size;
    const options = start + size < right ? [start, end] : [end, start];
    const positions = [-11, 20, -26, 35].flatMap(dy =>
      options.map(a => ({p, label, left: a, right: a + size, y: py + dy})));
    const location = positions.find(t =>
      t.left >= 0 && t.right <= width && t.y >= top - 3 && t.y <= bottom + 4 &&
      !annotations.some(a => a.left < t.right + 5 && a.right > t.left - 5 && Math.abs(t.y - a.y) < 18) &&
      !named.some(q => q !== p && X(q.x) > t.left - 10 && X(q.x) < t.right + 10 &&
        Y(q.y) < t.y + 10 && Y(q.y) > t.y - 21));
    if (location) annotations.push(location);
    else if (p === focus) annotations.push(positions[0]);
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

  // Keep the full-resolution hit targets, but paint the field as one SVG path.
  const radius = small ? 2.15 : 2.95;
  const cloud = points.filter(p => !p.inside && !featured.includes(p)).map(p =>
    `M${(X(p.x)-radius).toFixed(1)} ${Y(p.y).toFixed(1)}a${radius} ${radius} 0 1 0 ${radius*2} 0a${radius} ${radius} 0 1 0 -${radius*2} 0`
  ).join('');
  const ticks = [0, 1, 2, 3, 4];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}
      style={onPin ? {width:'100%', height:'auto', display:'block', cursor:hover ? 'pointer' : undefined} : undefined}
      role="img" aria-label={t.plotLabel.replace('{x}', x.title).replace('{y}', y.title).replace('{n}', String(rows.length))}
      onPointerMove={e => { if (onHover && e.pointerType !== 'touch') onHover(nearest(e)); }}
      onPointerLeave={() => onHover?.(undefined)}
      onPointerUp={e => { const p = nearest(e); if (p) onPin?.(p); }}>
      <g fontSize={small ? 11 : 13} fill="#bcc7e1">
        {ticks.map(t => {
          const u = t * maxX / 4, v = t * maxY / 4;
          return <g key={t}>
            <path d={`M${left} ${Y(v)}H${right} M${X(u)} ${top}V${bottom}`} stroke="#293353" />
            <text x={left - 9} y={Y(v) + 4} textAnchor="end">{data.tick(v)}</text>
            <text x={X(u)} y={bottom + 20} textAnchor="middle">{data.tick(u)}</text>
          </g>;
        })}
        <g fill="#e0e6ff" fontWeight="600" fontSize={small ? 12 : 14}>
          <text x={left} y={18}>{y.title} ↑</text>
          <text textAnchor="end" x={right} y={height - 5}>{x.title} →</text>
        </g>
      </g>
      {showZone && <rect x={X(x.threshold)} y={top} width={right - X(x.threshold)} height={Y(y.threshold) - top}
        fill={gold} fillOpacity=".085" stroke={gold} strokeOpacity=".6" strokeDasharray="5 4" />}
      <path d={`M${X(x.median)} ${top}V${bottom} M${left} ${Y(y.median)}H${right}`}
        stroke="#9ba9ca" strokeDasharray="3 5" />
      <path d={cloud} fill="#8aabff" fillOpacity=".6" stroke="#121a38" strokeWidth=".5"/>
      {points.filter(p => p.inside || featured.includes(p)).map(p => {
        const active = featured.includes(p);
        const color = p === focus ? gold : active ? blue : p.inside ? '#e2b865' : '#95aaf2';
        return <g key={p.id} transform={`translate(${X(p.x)} ${Y(p.y)})`}>
          {active && <circle r={12} fill={color} fillOpacity=".18" />}
          <circle r={active ? 7 : small ? 2.9 : 3.9} fill={color} stroke={ink}
            strokeWidth={active ? 2 : 0.6} fillOpacity={active || p.inside ? 1 : 0.8} />
        </g>;
      })}
      {annotations.map(({p, label, left, y}) =>
        <text key={p.id} x={left} y={y}
          fill={p === focus ? gold : featured.includes(p) ? blue : '#c6d2ef'}
          stroke={ink} strokeWidth={4} paintOrder="stroke" fontSize={small ? 12 : 15} fontWeight="700">
          {label}
        </text>)}
    </svg>
  );
}
