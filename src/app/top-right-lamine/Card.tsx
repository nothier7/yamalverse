import type { TopRightCopy } from '../lib/topRightCopy';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import ShareChartDialog from '../components/ShareChartDialog';
import Radar from './Radar';
import { seasons, type Comparison, type Point, type View } from '../lib/topRight';
import Plot, { blue, gold } from './Plot';

export default function Card({lang, t, data, pinned, view, date, chartUrl, close}: {
  lang: SiteLanguage; t: TopRightCopy; chartUrl: string;
  data: Comparison; pinned?: Point; view: View; date: string; close: () => void;
}) {
  const {focus, x, y, fmt} = data;

  const radar = view.chart === 'radar';
  const filename = 'top-right-lamine-' + view.season + '-' + (radar ? 'radar' : view.pair) + '.png';
  return <ShareChartDialog filename={filename} title={t.heading} locale={lang}
    text={t.heading+' · Lamine Yamal · '+seasons[view.season]+' · '+chartUrl} close={close}>
      <defs>
        <pattern id="texture" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".9" fill="#778eff" opacity=".22"/>
        </pattern>
      </defs>
      <rect width="720" height="720" fill="#0d1332"/>
      <rect width="720" height="720" fill="url(#texture)"/>
      <text x="32" y="42" fill={gold} fontSize="17" fontWeight="700">{(view.league === 'La Liga' ? view.league : t.shortLeagues).toUpperCase()} · {seasons[view.season]}</text>
      <text x="688" y="42" fontSize="18" fontWeight="700" textAnchor="end">yamalverse.com</text>
      <text x="30" y="87" fontSize="39" fontWeight="700">{t.heading}</text>
      <text x="32" y="118" fontSize="17" fill="#ccd6f1">
        {data.rows.length.toLocaleString(languageTag[lang])} {view.attackers ? t.cardAttack : t.cardGroup} · {view.minutes}+ {t.cardMinutes} · {view.totals ? t.totals : t.per90}
      </text>
      {radar ? <>
        <svg x="0" y="135" width="720" height="405">
          <Radar t={t} data={data} pinned={pinned} totals={view.totals}/>
        </svg>
        <text x="360" y="572" textAnchor="middle" fontSize="17" fill="#d3def8">{t.cardRadar}</text>
        <text x="360" y="619" textAnchor="middle" fontWeight="700" fontSize="21" fill={gold}>
          ● Lamine Yamal {pinned && <tspan fill={blue}>  /  ● {pinned.name.length > 25 ? pinned.name.split(' ').at(-1) : pinned.name}</tspan>}
        </text>
      </> : <>
        <g transform="translate(24 141)">
          <Plot t={t} data={data} pinned={pinned} width={672} height={363}/>
        </g>
        <text x="32" y="536" fontSize="15" fill="#cad5ed">
          ┄ {t.median} {data.showZone && '  ·  ' + t.box}
        </text>
        <path d="M32 554H688" stroke="#344065"/>
        <g fontSize="15" fill="#c3ceec">
          <text x="32" y="578">{t.player}</text>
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
        <text x="32" y="693">{t.through} {date}</text>
        <text x="688" y="693" textAnchor="end">{t.data}</text>
      </g>
  </ShareChartDialog>;
}
