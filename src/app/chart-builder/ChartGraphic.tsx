import type { ChartData } from '../lib/chartBuilder';
import { chartColors as c } from '../lib/chartColors';
import { formatMatchDate } from '../lib/matchSummary';

export const colors = [c.focus, c.peer];
const number = new Intl.NumberFormat('en-US');

export function chartPlot(chart: ChartData, bottom: number) {
  const { matches, series, style } = chart;
  const bars = style === 'bar';
  const max = Math.max(1, ...series.flatMap(s => s.values.map(n => n ?? 0)));
  const magnitude = 10 ** Math.floor(Math.log10(max / 4));
  const step = Math.ceil(([1, 2, 2.5, 5, 10].find(n => n * magnitude >= max / 4) ?? 10) * magnitude);
  const ceiling = Math.ceil(max / step) * step;
  const ticks = Array.from({ length: ceiling / step + 1 }, (_, i) => i * step);
  const left = 55 + number.format(ceiling).length * 14;
  const right = 670;
  const spacing = (right - left) / matches.length;
  const x = (i: number) => left + (i + 0.5) * spacing;
  const y = (n: number) => bottom - 240 * n / ceiling;
  const bar = Math.min(56, spacing * 0.84 / series.length);
  const count = Math.min(5, matches.length);
  const labels = Array.from({ length: count }, (_, i) => Math.round(i * (matches.length - 1) / Math.max(1, count - 1)));

  const marks = <g>
    {ticks.map(tick => <path key={tick} d={`M${left} ${y(tick)}H${right}`} stroke={tick ? c.grid : c.axis} strokeWidth="2"/>)}
    {series.map(({ key, values }, index) => {
      const color = colors[index];
      const path = bars ? '' : values.map((n, i) => n === null ? ''
        : (values[i - 1] == null ? 'M' : 'L') + x(i).toFixed(2) + ' ' + y(n).toFixed(2)).join('');
      return <g key={key} fill={color}>
        {path && <path d={path} stroke={color} fill="none" strokeWidth={index ? 5 : 7}
          strokeDasharray={index ? '13 8' : undefined} strokeLinejoin="round" strokeLinecap="round"/>}
        {values.map((n, i) => {
          const center = x(i) + (bars ? (index - (series.length - 1) / 2) * bar : 0);
          if (n === null) return <path key={i} d={`M${center - 5} ${bottom - 12}l10 10m-10 0l10 -10`}
            stroke={color} strokeWidth="3"/>;
          if (bars) return <rect key={i} x={center - bar * 0.46} y={n ? y(n) : bottom - 2}
            width={bar * 0.92} height={n ? bottom - y(n) : 3} rx={Math.min(3, bar * 0.1)}/>;
          if (spacing < 16 && values[i - 1] != null && values[i + 1] != null) return null;
          return <circle key={i} cx={x(i)} cy={y(n)} r={index ? 4 : 7}/>;
        })}
      </g>;
    })}
  </g>;
  return {
    marks,
    levels: ticks.map(n => ({ label: number.format(n), x: left - 14, y: y(n) })),
    labels: labels.map(i => ({ label: '#' + (i + 1), x: x(i), y: bottom + 30 })),
  };
}

export default function ChartGraphic({ chart }: { chart: ChartData }) {
  const { matches, series, view, team, period, partial, usesAssists } = chart;
  const start = matches.at(0);
  const end = matches.at(-1);
  if (!start || !end) return null;
  const plot = chartPlot(chart, 548);
  const range = formatMatchDate(start.date, 'full') + (start === end ? '' : ' – ' + formatMatchDate(end.date, 'full'));
  return <g fontFamily="system-ui, sans-serif" fontWeight="400" fill={c.title}>
    <rect width="720" height="720" fill={c.sheet}/>
    <rect width="720" height="172" fill={c.header}/>
    <path d="M34 47l19-20h13L47 47z" fill={c.gold}/>
    <path d="M54 47l19-20h13L67 47z" fill={c.focus}/>
    <g fontSize="23" fontWeight="600">
      <text x="98" y="46">{team} · {period}</text>
      <text x="686" y="46" textAnchor="end" fill={c.muted}>yamalverse.com</text>
    </g>
    <text x="32" y="111" fontSize="54" letterSpacing="-2" fontWeight="750">Lamine Yamal</text>
    <text x="36" y="148" fill={c.muted} fontSize="23">{range}</text>
    <text x="686" y="147" textAnchor="end" fontSize="22" fontWeight="600">
      {matches.length} {matches.length === 1 ? 'match' : 'matches'}
    </text>
    {series.map(({ key, total, label, coverage }, i) => <g key={key} transform={`translate(${36 + i * 338} 209)`}>
      <path d="M0 -8H38" stroke={colors[i]} strokeWidth="7"
        strokeDasharray={i && chart.style === 'line' ? '11 6' : undefined}/>
      <text x="52" fontSize="25" fontWeight="600">{label}</text>
      <text y="57" fontSize={partial && total !== null && total >= 10000 ? 38 : 47} fill={colors[i]} fontWeight="700">
        {total === null ? '—' : number.format(total)}
        <tspan dx="12" fontSize="21" fontWeight="400" fill={c.muted}>
          {partial ? coverage + '/' + matches.length + ' games' : 'total'}
        </tspan>
      </text>
    </g>)}
    <g fill={c.muted} fontSize="23">
      {plot.marks}
      {plot.levels.map(t => <text key={t.label} x={t.x} y={t.y + 8} textAnchor="end">{t.label}</text>)}
      {plot.labels.map(t => <text key={t.label} x={t.x} y={t.y + 8} textAnchor="middle">{t.label}</text>)}
    </g>
    <path d="M34 612H686" stroke={c.grid} strokeWidth="2"/>
    <text x="34" y="651" fontWeight="600" fontSize="25">
      {view === 'form' ? 'Per match' : 'Running total'} · Match number →
    </text>
    {partial && <text x="686" y="651" textAnchor="end" fontSize="21" fill={c.muted}>× Missing data</text>}
    <text x="34" y="690" fontSize="21" fill={c.muted}>
      Yamalverse match archive{usesAssists ? ' · Opta assist definition' : ''}
    </text>
  </g>;
}
