import { chartColors as c } from '../../lib/chartColors';
import { shareUrl } from '../../lib/engagement';
import { comparisonLink, type SeasonWindow } from '../../lib/seasonWindow';
import { paceMetrics, type TeamStatsScope } from '../../lib/teamStats';
import ShareChartDialog from '../ShareChartDialog';
import SeasonPlot, { seasonSeries } from './SeasonPlot';

export default function SeasonCard({ model, scope, close }: {
  model: SeasonWindow; scope: TeamStatsScope; close: () => void;
}) {
  const { metric, comparison } = model;
  const club = scope === 'Club';
  const { path, params } = comparisonLink(scope, model);
  const title = 'Lamine Yamal · ' + (club ? 'Barcelona' : 'Spain');
  const sides = seasonSeries(model);
  const filename = 'yamal-' + [club ? 'barcelona' : 'spain', ...sides.map(s => s.name.replace('/', '-')),
    metric, params.get('through')].join('-') + '.png';
  const subtitle = comparison.kind === 'date' ? 'Same date' : 'Same appearances';
  return <ShareChartDialog filename={filename} title={title} text={title + ' · ' + shareUrl(path, params)} close={close}>
    <rect width="720" height="720" fill={c.sheet} />
    <rect width="720" height="114" fill={c.header} />
    <path d="M32 36l15-15h10L42 36z" fill={c.gold}/>
    <path d="M48 36l15-15h10L58 36z" fill="#699eff"/>
    <text x="83" y="36" fontSize="17" fontWeight="700">{title}</text>
    <text x="688" y="36" fontSize="17" fontWeight="700" textAnchor="end">yamalverse.com</text>
    <text x="30" y="85" fontSize="34" fontWeight="700" letterSpacing="-1">{sides[0].name} vs {sides[1].name}</text>
    <text x="688" y="84" textAnchor="end" fontSize="19">{model.label}</text>
    <text x="32" y="150" fill={c.title} fontSize="19" fontWeight="700">
      Cumulative {metric === 'contributions' ? 'goals + assists' : paceMetrics[metric].toLowerCase()}
    </text>
    {sides.map(({ color, dashed, name }, i) => <g key={name} transform={`translate(${423 + i * 148} 144)`}>
      <path d="M0 0h29" stroke={color} strokeDasharray={dashed ? '7 4' : undefined} strokeWidth="4" />
      <text x="37" y="6" fontSize="18" fontWeight="700" fill={color}>{name}</text>
    </g>)}
    <g transform="translate(30 168)">
      <SeasonPlot model={model} width={660} height={308} print />
    </g>
    <path d="M32 500H688 M32 543H688 M32 654H688" stroke={c.grid}/>
    {['Period', 'Apps', 'Minutes', 'Goals', 'Assists', 'G+A', 'G+A / 90'].map((name, i) =>
      <text key={name} x={i ? 102 + i * 97 : 32} y="529" fontSize="17" textAnchor={i ? 'end' : 'start'} fill={c.muted}>{name}</text>)}
    {sides.map(({ name, color, total: t }, i) => <g key={name} fill={color} fontSize="21" fontWeight="700">
      {[name, t.appearances, t.minutes, t.goals, t.assists, t.contributions, t.per90?.toFixed(2)].map((v, j) =>
        <text key={j} x={j ? 102 + j * 97 : 32} y={583 + i * 43} textAnchor={j ? 'end' : 'start'}>
          {v == null || (j > 1 && !t.appearances) ? '–' : v}
        </text>)}
    </g>)}
    <text x="32" y="692" fontSize="17" fill={c.muted}>{subtitle} · All competitions</text>
    <text x="688" y="692" textAnchor="end" fontSize="17" fill={c.muted}>Assists: Opta definition</text>
  </ShareChartDialog>;
}
