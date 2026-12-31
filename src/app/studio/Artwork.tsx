import { useMemo, type ReactNode } from 'react';
import { compareAt } from '../lib/careerRace';
import { labels, cutoff, teams, names } from '../lib/careerRaceLabels';
import { chartColors as c } from '../lib/chartColors';
import { raceStandings, playerStyle } from '../lib/raceGraphic';
import type { Artwork } from '../lib/studioArtwork';
import { languageTag } from '../lib/siteLanguages';
import { comparePlayers, radarProfile, yamalId } from '../lib/topRight';
import { topRightCopy } from '../lib/topRightCopy';
import { RaceArtwork } from '../comparison/Share';
import Timeline from '../comparison/Timeline';
import Portrait from '../comparison/Portrait';
import { copy } from '../comparison/copy';
import { TopRightArtwork } from '../top-right-lamine/Card';
import Plot from '../top-right-lamine/Plot';
import Radar from '../top-right-lamine/Radar';
import { shortName } from '../top-right-lamine/graphics';

function Wide({ title, heading, sub, footer, children }: {
  title:string; heading:string; sub:string; footer:string; children:ReactNode;
}) {
  return <>
    <rect width="1200" height="630" fill={c.sheet}/>
    <rect width="1200" height="60" fill={c.header}/>
    <text x="48" y="40" fill="#5eead4" fontWeight="700" fontSize="24">{title}</text>
    <text x="1152" y="40" textAnchor="end" fontSize="22" fontWeight="700">yamalverse.com</text>
    <text x="48" y="114" fontSize="43" fontWeight="750" letterSpacing="-1">{heading}</text>
    <text x="48" y="151" fontSize="22" fill={c.muted}>{sub}</text>
    <path d="M48 175H1152M48 568H1152" stroke={c.axis}/>
    {children}
    <text x="48" y="605" fill={c.muted} fontSize={footer.length > 110 ? 15 : 19}>{footer}</text>
  </>;
}

function ComparisonArt({ chart, square }: { chart:Extract<Artwork,{kind:'comparison'}>; square:boolean }) {
  const { race, at, locale, stat } = chart;
  const score = compareAt(race, at);
  const t = copy[locale];
  const props = {race, score, stat, locale};
  if (square) return <RaceArtwork {...props}/>;
  const sources = ['Yamalverse',race.rival !== 'ronaldo' && 'Raul Coelho’s messi-stats',
    race.rival !== 'messi' && 'Messi vs Ronaldo','RSSSF',t.opta].filter(Boolean).join(' · ');
  return <Wide title={chart.title} heading={race.series.map(s => labels[s.player].name).join(' vs ')}
    sub={cutoff(race.mode,at,locale)+' · '+teams(locale,race.rival)[race.team]} footer={sources}>
    <svg x="36" y="198" width="696" height="350"><Timeline {...props}/></svg>
    <text x="1152" y="552" fontSize="16" textAnchor="end" fill={c.muted}>CC BY-SA · yamalverse.com/photos.txt</text>
    {raceStandings(score, stat).map(({player, line, proportion}, i) => {
      const {color} = playerStyle[player];
      return <g transform={'translate(770 '+(score.entries.length === 3 ? 230+i*123 : 266+i*162)+')'} key={player}>
        <Portrait player={player} size={44} x={0} y={-37}/>
        <text x="54" fontSize="27" fontWeight="700" fill={color}>{labels[player].name}</text>
        <text x="380" textAnchor="end" fontSize="36" fontWeight="800">{line[stat] ?? '—'}</text>
        {proportion !== null && <>
          <rect y="15" width="380" height="6" fill={c.grid}/>
          <rect y="15" width={380*proportion} height="6" fill={color}/>
        </>}
        <text y="53" fontSize="18" fill={c.muted}>{t.games} {line.games} · {names[locale].goals} {line.goals ?? '—'} · {locale === 'fr' ? 'Passes déc.' : names[locale].assists} {line.assists ?? '—'}</text>
      </g>;
    })}
  </Wide>;
}

function LeagueArt({chart, square}:{chart:Extract<Artwork,{kind:'top-right'}>; square:boolean}) {
  const {locale, view, snapshot} = chart;
  const lang = languageTag[locale], t = topRightCopy[locale];
  const data = useMemo(() => comparePlayers(snapshot.players,yamalId,view,{metrics:t.metrics,locale:lang}),
    [snapshot.players, view, lang, t]);
  const {focus, rows, x, y, fmt} = data;
  const pinned = rows.find(p => p.id === view.pin);
  const date = new Date(snapshot.cutoff + 'T00:00:00Z').toLocaleDateString(locale === 'en' ? 'en-GB' : lang,
    {timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
  if (square) return <TopRightArtwork lang={locale} t={t} data={data} pinned={pinned} view={view} date={date}/>;
  const radar = view.chart === 'radar';
  const sub = [rows.length+' '+(view.attackers?t.cardAttack:t.cardGroup),view.minutes+'+ '+t.cardMinutes,
    view.totals?t.totals:t.per90, radar && t.cardRadar].filter(Boolean).join(' · ');
  return <Wide title={chart.title} heading={t.heading} sub={sub} footer={t.through+' '+date}>
    {radar ? <svg x="22" y="180" width="685" height="380">
      <Radar t={t} data={data} totals={view.totals} pinned={pinned}/>
    </svg> : <g transform="translate(30 192)">
      <Plot t={t} data={data} totals={view.totals} pinned={pinned} width={658} height={356}/>
    </g>}

    {!radar && <g transform="translate(716 542)" fontSize="17" fill={c.muted}>
      <path d="M0 -6h24" stroke={c.muted} strokeDasharray="4 3" strokeWidth="2"/>
      <text x="32">{t.median}</text>
      {data.showZone && <>
        <rect x="128" y="-17" width="16" height="16" fill={c.gold} fillOpacity=".18" stroke={c.box}/>
        <text x="153">{t.zone}</text>
      </>}
    </g>}
    {radar && focus ? <g transform="translate(720 225)">
      <text x="310" textAnchor="end" fontWeight="700" fontSize="22" fill={c.focus}>Yamal</text>
      {pinned && <text x="433" textAnchor="end" fontWeight="700" fontSize="18" fill={c.peer}>{shortName(pinned.name,10)}</text>}
      {[focus,pinned].map((p,i)=>p && radarProfile(rows,p,view.totals,t.metrics).map(({metric,percentile},k)=>
        <g key={p.id+metric} transform={'translate(0 '+(k+1)*50+')'} fontSize="21">
          {!i && <text fill={c.muted}>{t.axes[metric]}</text>}
          <text x={310+123*i} textAnchor="end" fill={i?c.peer:c.focus} fontWeight="700">{data.tick(percentile)}</text>
        </g>))}
    </g> : [focus,pinned].map((p,i)=>p &&
      <g key={p.id} transform={'translate(716 '+(pinned?231+i*179:315)+')'}>
        <text fontSize="27" fontWeight="700" fill={i?c.peer:c.focus}>{shortName(p.name,25)}</text>
        {[x,y].map((axis,j)=><g key={axis.label} transform={'translate(0 '+(j+1)*46+')'} fontSize="20">
          <text fill={c.muted}>{axis.label}</text>
          <text x="436" textAnchor="end" fontWeight="700">{fmt(j?p.y:p.x)} (#{j?p.rankY:p.rankX})</text>
        </g>)}
      </g>)}
  </Wide>;
}

export default function ArtworkContent({chart,square}:{chart:Artwork;square:boolean}) {
  return chart.kind === 'comparison'
    ? <ComparisonArt chart={chart} square={square}/>
    : <LeagueArt chart={chart} square={square}/>;
}
