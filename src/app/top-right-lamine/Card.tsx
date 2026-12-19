import ShareChartDialog from '../components/ShareChartDialog';
import Radar from './Radar';
import { seasons, type Comparison, type Point, type View } from '../lib/topRight';
import Plot, { blue, gold } from './Plot';

export default function Card({data, pinned, view, date, close}: {
  data: Comparison; pinned?: Point; view: View; date: string; close: () => void;
}) {
  const {focus, x, y, fmt} = data;

  const radar = view.chart === 'radar';
  const filename = 'top-right-lamine-' + view.season + '-' + (radar ? 'radar' : view.pair) + '.png';
  return <ShareChartDialog filename={filename} title="Top Right Lamine"
    text={'Lamine Yamal · '+seasons[view.season]+' · yamalverse.com'} close={close}>
      <defs>
        <pattern id="texture" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".9" fill="#778eff" opacity=".22"/>
        </pattern>
      </defs>
      <rect width="720" height="720" fill="#0d1332"/>
      <rect width="720" height="720" fill="url(#texture)"/>
      <text x="32" y="42" fill={gold} fontSize="17" fontWeight="700">{view.league.toUpperCase()} · {seasons[view.season]}</text>
      <text x="688" y="42" fontSize="18" fontWeight="700" textAnchor="end">yamalverse.com</text>
      <text x="30" y="87" fontSize="39" fontWeight="700">Top Right Lamine</text>
      <text x="32" y="118" fontSize="17" fill="#ccd6f1">
        {data.rows.length.toLocaleString('en-US')} {view.attackers ? 'attackers' : 'outfield players'} · {view.minutes}+ minutes · {view.totals ? 'Totals' : 'Per 90'}
      </text>
      {radar ? <>
        <svg x="0" y="135" width="720" height="405">
          <Radar data={data} pinned={pinned} totals={view.totals}/>
        </svg>
        <text x="360" y="572" textAnchor="middle" fontSize="17" fill="#d3def8">Percentile ranks · Dashed line: 50th percentile</text>
        <text x="360" y="619" textAnchor="middle" fontWeight="700" fontSize="21" fill={gold}>
          ● Lamine Yamal {pinned && <tspan fill={blue}>  /  ● {pinned.name.length > 25 ? pinned.name.split(' ').at(-1) : pinned.name}</tspan>}
        </text>
      </> : <>
        <g transform="translate(24 141)">
          <Plot data={data} pinned={pinned} width={672} height={363}/>
        </g>
        <text x="32" y="536" fontSize="15" fill="#cad5ed">
          ┄ Median {data.showZone && '  ·  Gold box: top 10% for both metrics, including ties'}
        </text>
        <path d="M32 554H688" stroke="#344065"/>
        <g fontSize="15" fill="#c3ceec">
          <text x="32" y="578">Player</text>
          <text x="469" y="578" textAnchor="end">{x.label}</text>
          <text x="688" y="578" textAnchor="end">{y.label}</text>
        </g>
        {[focus,pinned].map((p,i) => p && <g key={p.id} fontSize="18" fontWeight="600" transform={`translate(32 ${(pinned ? 608 : 619) + i * 30})`}>
          <text fill={i ? blue : gold}>{p.name.length > 24 ? p.name.split(' ').at(-1) : p.name}</text>
          <text x="437" textAnchor="end">{fmt(p.x)} (#{p.rankX})</text>
          <text x="656" textAnchor="end">{fmt(p.y)} (#{p.rankY})</text>
        </g>)}
      </>}
      <path d="M32 656H688" stroke="#344065"/>
      <g fill="#cad5ed" fontSize="16">
        <text x="32" y="693">Through {date}</text>
        <text x="688" y="693" textAnchor="end">Data: PitchAPI</text>
      </g>
  </ShareChartDialog>;
}
