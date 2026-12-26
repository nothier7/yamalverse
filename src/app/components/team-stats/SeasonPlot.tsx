import { chartColors as c } from '../../lib/chartColors';
import { formatMatchDate } from '../../lib/matchSummary';
import { paceScale, type SeasonWindow } from '../../lib/seasonWindow';
import { getComparisonPace } from '../../lib/teamStats';

type Props = { model: SeasonWindow; width: number; height: number; print?: boolean };

export function seasonSeries({ comparison, first, second, metric }: SeasonWindow) {
  return [
    { name: comparison.first.period.label, color: c.focus, dashed: false, total: first, value: first.appearances ? first[metric] : null },
    { name: comparison.second.period.label, color: c.peer, dashed: true, total: second, value: second.appearances ? second[metric] : null },
  ];
}

export default function SeasonPlot({ model, width, height, print = false }: Props) {
  const { comparison, metric, step, x } = model;
  const selected = getComparisonPace(comparison, metric);
  const pace = print ? selected : model.pace;
  const { limit, ticks } = paceScale(pace);
  const small = width < 410;
  const textSize = print ? 17 : small ? 11 : 13;
  const labelSize = print ? 21 : small ? 13 : 16;
  const datePadding = comparison.kind === 'date' ? textSize * 2.1 : 0;
  const left = Math.max(datePadding, (String(limit).length + 1) * textSize * 0.62 + 3);
  const right = width - Math.max(datePadding, (String(limit).length + 1) * labelSize * 0.65 + 9);
  const top = print ? 26 : 19;
  const bottom = height - textSize - 23;
  const X = (t: number) => left + (t - pace.start) / (pace.end - pace.start) * (right - left);
  const Y = (n: number) => bottom - n / limit * (bottom - top);
  const cursor = X(x);
  const count = Math.min((pace.end - pace.start) / step, small ? 2 : 4);
  const dates = [pace.start];
  if (comparison.kind === 'date') {
    for (let i = 1; i < count; i++) {
      dates.push(pace.start + step * Math.round((pace.end - pace.start) / step * i / count));
    }
  } else {
    const interval = [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50].find(n => n >= pace.end / count) ?? Math.ceil(pace.end / count);
    for (let n = interval; n < pace.end && X(pace.end) - X(n) > textSize * 2.5; n += interval) dates.push(n);
  }
  dates.push(pace.end);

  function path(points: typeof pace.first) {
    return points.map((p, i) => (i === 0 ? 'M' : 'H') + X(p.x).toFixed(1) +
      (i === 0 ? ' ' : 'V') + Y(p.value).toFixed(1)).join('');
  }

  const [a, b] = seasonSeries(model);
  const delta = a.value !== null && b.value !== null ? Y(a.value) - Y(b.value) : Infinity;
  const lines = [a, b].map((series, i) => {
    const y = Y(series.value ?? 0);
    const shift = Math.abs(delta) < labelSize + 6
      ? ((delta > 0) === (i === 0) ? 1 : -1) * (labelSize + 6 - Math.abs(delta)) / 2 : 0;
    const key = i ? 'second' : 'first';
    return { ...series, y, labelY: y + shift, original: pace[key], active: selected[key] };
  });
  return <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height}
    style={print ? undefined : { width: '100%', height: 'auto', display: 'block' }} aria-hidden="true">
    <g fontSize={textSize} fill={c.muted}>
      {ticks.map(v => <g key={v}>
        <path d={`M${left} ${Y(v)}H${right}`} stroke={v ? c.grid : c.axis} />
        <text x={left - 8} y={Y(v) + textSize * .33} textAnchor="end">{v}</text>
      </g>)}
      {dates.map(v => <g key={v}>
        <path d={`M${X(v)} ${top}V${bottom}`} stroke={c.grid} strokeDasharray="3 5"/>
        <text x={X(v)} y={height - 4} textAnchor="middle">
          {comparison.kind === 'date' ? formatMatchDate(new Date(v).toISOString()) : v}
        </text>
      </g>)}
    </g>
    {cursor < right && <path d={`M${cursor} ${top - 4}V${bottom + 4}`} stroke={c.muted} strokeDasharray="4 3"/>}
    {lines.map(({ name, color, dashed, value, original, active, y, labelY }) => <g key={name}>
      <g fill="none" stroke={color} strokeWidth={print ? 4 : small ? 2.2 : 3}
        strokeDasharray={dashed ? '7 5' : undefined} strokeLinejoin="round">
        {cursor < right && original.length > 0 && <path opacity=".21" d={path(original)}/>}
        {active.length > 0 && <path d={path(active)}/>}
      </g>
      {value !== null && <>
        <path d={`M${cursor} ${y}H${right}l8 ${labelY - y}`} stroke={color} strokeWidth={1.2}
          fill="none" strokeDasharray={cursor < right ? '2 5' : undefined}/>
        <text x={right + 11} y={labelY + labelSize * .34} fontWeight="700" fontSize={labelSize} fill={color}>{value}</text>
        {dashed
          ? <rect x={cursor - 4} y={y - 4} width={8} height={8} fill={c.sheet} stroke={color} strokeWidth="2.5"/>
          : <circle cx={cursor} cy={y} r={delta === 0 ? 9 : 6} fill={color} stroke={c.sheet} strokeWidth={2}/>}
      </>}
    </g>)}
  </svg>;
}
