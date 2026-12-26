import ShareChartDialog from '../components/ShareChartDialog';
import { chartColors as c } from '../lib/chartColors';
import { formatMatchDate } from '../lib/matchSummary';
import { competitionLabel, PROGRESSION_METRICS, type ProgressionFilters, type ProgressionPoint } from '../lib/progression';
import { ProgressionPlot, plotKey } from './ProgressionChart';

export default function ProgressionCard({ filters, points, activeIndex, url, summary, close }: {
  filters: ProgressionFilters; points: ProgressionPoint[]; activeIndex: number;
  url: string; summary: { label: string; value: string }[]; close: () => void;
}) {
  const { period, metric, view, competitions } = filters;
  const mode = view === 'form' ? 'By match' : 'Running total';
  const info = PROGRESSION_METRICS[metric];
  const scope = period.kind === 'all' ? 'All time' : String(period.value);
  const competition = competitions.length === 1 ? competitionLabel(competitions[0])
    : competitions.length ? competitions.length + ' selected competitions' : 'All competitions';
  const { match } = points[activeIndex];
  const legend = plotKey({ metric, view, points });
  const title = 'Lamine Yamal · ' + info.label;
  const range = formatMatchDate(points[0].match.date, 'full') + ' – ' + formatMatchDate(points[points.length - 1].match.date, 'full');
  return <ShareChartDialog filename={`yamal-progression-${metric}-${view}-${match.id}.png`} title={title}
    text={title + ' · ' + scope + ' · ' + competition + ' · ' + url} close={close}>
    <rect width="720" height="720" fill={c.sheet}/>
    <rect width="720" height="118" fill={c.header}/>
    <path d="M32 36l15-15h10L42 36z" fill={c.gold}/>
    <path d="M48 36l15-15h10L58 36z" fill={c.focus}/>
    <text x="83" y="36" fontSize="17" fontWeight="700">Progression · {scope}</text>
    <text x="688" y="36" fontSize="17" fontWeight="700" textAnchor="end">yamalverse.com</text>
    <text x="30" y="75" fontSize="33" letterSpacing="-1" fontWeight="700">{title}</text>
    <text x="32" y="101" fontSize="16" fill={c.muted}>{mode} · {competition}</text>
    {summary.map(({ label, value }, i) => <g key={label} transform={`translate(${32 + 222*i} 152)`}>
      <text fill={c.muted} fontSize="16">{label}</text>
      <text y="39" fontSize="35" fill={i === 0 ? c.focus : c.title} fontWeight="700">{value}</text>
    </g>)}
    <path d="M32 213H688" stroke={c.grid}/>
    <g transform="translate(25 230)">
      <ProgressionPlot points={points} metric={metric} view={view} width={665} height={300} activeIndex={activeIndex}/>
    </g>
    <g fill={c.muted} fontSize="15">
      {legend.map(({ color, label }, i) => {
        const offset = legend.slice(0, i).reduce((x, entry) => x + 41 + entry.label.length * 8.5, 32);
        return <g key={label} transform={`translate(${offset} 557)`}>
          {color === c.muted ? <path d="M1 -10l9 9m0 -9l-9 9" stroke={color} strokeWidth="2"/>
            : color === c.gold ? <path d="M0 -5h14" stroke={color} strokeWidth="3"/>
              : <rect x="0" y="-11" width="11" height="11" rx="2" fill={color}/>}
          <text x="20">{label}</text>
        </g>;
      })}
      <text x="688" y="557" textAnchor="end">Match no. →</text>
    </g>
    <path d="M32 579H688M32 658H688" stroke={c.grid}/>
    <text x="32" y="610" fill={c.title} fontSize="20" fontWeight="700">
      #{activeIndex + 1} · {match.team} {match.result_score ?? 'vs'} {match.opponent}
    </text>
    <text x="32" y="637" fill={c.muted} fontSize="16">
      {formatMatchDate(match.date, 'full')} · {match.competition && competitionLabel(match.competition)}
    </text>
    <text x="688" y="610" textAnchor="end" fill={c.focus} fontSize="20" fontWeight="700">
      {points[activeIndex].value ?? '–'} {info.short}
    </text>
    <text x="688" y="637" textAnchor="end" fontSize="16" fill={c.muted}>This match</text>
    <g fill={c.muted} fontSize="16">
      <text x="32" y="694">{range}</text>
      <text x="688" y="694" textAnchor="end">Source: Yamalverse match archive</text>
    </g>
  </ShareChartDialog>;
}
