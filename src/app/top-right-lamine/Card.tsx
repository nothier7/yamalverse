import type { TopRightCopy } from '../lib/topRightCopy';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import ShareChartDialog from '../components/ShareChartDialog';
import Radar from './Radar';
import { seasons, type Comparison, type Point, type View } from '../lib/topRight';
import Plot from './Plot';
import { chartColors as c } from '../lib/chartColors';
import { shortName } from './graphics';

export default function Card({lang, t, data, pinned, view, date, chartUrl, close}: {
  lang: SiteLanguage; t: TopRightCopy; chartUrl: string;
  data: Comparison; pinned?: Point; view: View; date: string; close: () => void;
}) {
  const radar = view.chart === 'radar';
  const filename = 'top-right-lamine-' + view.season + '-' + (radar ? 'radar' : view.pair) + '.png';
  return <ShareChartDialog filename={filename} title={t.heading} locale={lang}
    text={t.heading+' · Lamine Yamal · '+seasons[view.season]+' · '+chartUrl} close={close}>
      <TopRightArtwork lang={lang} t={t} data={data} pinned={pinned} view={view} date={date}/>
  </ShareChartDialog>;
}

export function TopRightArtwork({lang, t, data, pinned, view, date}: Omit<Parameters<typeof Card>[0], 'close'|'chartUrl'>) {
  const {focus, x, y, fmt} = data;
  const radar = view.chart === 'radar';
  return <>
      <rect width="720" height="720" fill={c.sheet}/>
      <rect width="720" height="118" fill={c.header}/>
      <path d="M32 36l15-15h10L42 36z" fill={c.gold}/>
      <path d="M48 36l15-15h10L58 36z" fill="#699eff"/>
      <text x="83" y="36" fontSize="17" fontWeight="700">{view.league === 'La Liga' ? view.league : t.shortLeagues} · {seasons[view.season]}</text>
      <text x="688" y="36" fontSize="17" fontWeight="700" textAnchor="end">yamalverse.com</text>
      <text x="30" y="74" fontSize="35" letterSpacing="-1" fontWeight="700">{t.heading}</text>
      <text x="32" y="101" fontSize="16" fill="#d0ddf3">
        {data.rows.length.toLocaleString(languageTag[lang])} {view.attackers ? t.cardAttack : t.cardGroup} · {view.minutes}+ {t.cardMinutes} · {view.totals ? t.totals : t.per90}
      </text>
      {radar ? <>
        <svg x="0" y="127" width="720" height="435">
          <Radar t={t} data={data} pinned={pinned} totals={view.totals}/>
        </svg>
        <text x="360" y="592" textAnchor="middle" fontSize="17" fill={c.muted}>{t.cardRadar}</text>
        <text x="360" y="634" textAnchor="middle" fontWeight="700" fontSize="22" fill={c.focus}>
          ● Lamine Yamal {pinned && <tspan fill={c.peer}>　□ {shortName(pinned.name, 24)}</tspan>}
        </text>
      </> : <>
        <g transform="translate(24 136)">
          <Plot t={t} data={data} totals={view.totals} pinned={pinned} width={672} height={364}/>
        </g>
        <path d="M32 519h22" stroke={c.muted} strokeDasharray="4 3" strokeWidth="2"/>
        <text x="62" y="524" fontSize="15" fill={c.muted}>{t.median}</text>
        {data.showZone && <>
          <rect x="155" y="513" width="12" height="12" fill={c.gold} fillOpacity=".12" stroke={c.box}/>
          <text x="174" y="524" fontSize="15" fill={c.muted}>{t.box}</text>
        </>}
        <path d="M32 544H688" stroke={c.grid}/>
        <g fontSize="15" fill={c.muted}>
          <text x="32" y="570">{t.player}</text>
          <text x="451" y="570" textAnchor="end">{x.label}</text>
          <text x="688" y="570" textAnchor="end">{y.label}</text>
        </g>
        {[focus,pinned].map((p,i) => p && <g key={p.id} fontSize="20" fontWeight="650" fill={i ? c.peer : c.focus}
          transform={`translate(32 ${(pinned ? 604 : 617) + i * 34})`}>
          <circle cx="6" cy="-7" r="6"/>
          <text x="22">{shortName(p.name, 21)}</text>
          <text x="419" textAnchor="end">{fmt(p.x)} (#{p.rankX})</text>
          <text x="656" textAnchor="end">{fmt(p.y)} (#{p.rankY})</text>
        </g>)}
      </>}
      <path d="M32 661H688" stroke={c.grid}/>
      <g fill={c.muted} fontSize="16">
        <text x="32" y="695">{t.through} {date}</text>
        <text x="688" y="695" textAnchor="end">{t.data}</text>
      </g>
  </>;
}
