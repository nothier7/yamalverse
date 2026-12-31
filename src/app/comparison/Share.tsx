import { chartColors as c } from '../lib/chartColors';
import { playerStyle, raceStandings } from '../lib/raceGraphic';
import ShareChartDialog from '../components/ShareChartDialog';
import { ageLabel, per90 } from '../lib/careerRace';
import { cutoff, labels, racePath, teams, names, shortDate, rate } from '../lib/careerRaceLabels';
import { copy } from './copy';
import type { SocialPost } from '../lib/socialPost';
import Timeline, { type ChartProps } from './Timeline';
import Portrait from './Portrait';

export default function Share({race,score,stat,locale,close,post}:ChartProps & {close:()=>void; post: SocialPost}) {
  const title=race.series.map(({player})=>labels[player].first+' '+labels[player].name).join(' vs ');
  const filename=racePath(race.rival,'en').slice(1)+'-'+[race.mode,score.at,race.team,stat].join('-')+(locale==='en'?'':'-'+locale)+'.png';
  return <ShareChartDialog locale={locale} title={title} text={post.caption+'\n'+post.url} post={post} filename={filename} close={close}>
    <RaceArtwork race={race} score={score} stat={stat} locale={locale}/>
  </ShareChartDialog>;
}

export function RaceArtwork({race,score,stat,locale}:ChartProps) {
  const trio=race.rival==='both';
  const title=race.series.map(({player})=>labels[player].first+' '+labels[player].name).join(' vs ');
  const t = copy[locale];
  const subtitle=cutoff(race.mode,score.at,locale)+' · '+teams(locale,race.rival)[race.team];
  const columns=[t.games,names[locale].goals,locale==='fr'?'Passes déc.':names[locale].assists,t.ga,t.ga+' / 90'];
  const selected={goals:1,assists:2,ga:3}[stat];
  const center=229+101*selected;
  const sources=['Yamalverse'];
  if(race.rival!=='ronaldo') sources.push(locale==='en'?'Raul Coelho’s messi-stats':'messi-stats de Raul Coelho');
  if(race.rival!=='messi') sources.push('Messi vs Ronaldo');
  sources.push('RSSSF');
  return <>
    <rect width="720" height="720" fill={c.sheet} />
    <rect width="720" height="118" fill={c.header}/>
    <path d="M32 36l15-15h10L42 36z" fill={c.gold}/>
    <path d="M48 36l15-15h10L58 36z" fill="#699eff"/>
    <text x="83" y="36" fontSize="17" fontWeight="700">{names[locale][stat]}</text>
    <text x="688" y="36" textAnchor="end" fontSize="17" fontWeight="700">yamalverse.com</text>
    <text x="30" y="74" fontSize={trio ? 32 : 35} letterSpacing="-1" fontWeight="700">
      {trio ? race.series.map(({player})=>labels[player].name).join(' vs ') : title}
    </text>
    <text x="32" y="101" fontSize="17" fill="#d0ddf3">{subtitle}</text>
    <svg x="30" y="130" width="660" height="298">
      <Timeline locale={locale} race={race} score={score} stat={stat}/>
    </svg>
    <path d="M32 438H688M32 648H688" stroke={c.grid} />
    <rect x={center-47} y="442" width="94" height="202" rx="10" fill={c.header}/>
    {columns.map((label,i)=>
      <text key={label} x={229+101*i} y="464" fontSize={locale==='en'?16:15} fill={i===selected?c.title:c.muted} textAnchor="middle">{label}</text>)}
    {raceStandings(score,stat).map(({player,line:row,proportion},i)=>{
      const {color} = playerStyle[player];
      return <g key={player} transform={'translate(0 '+(trio?498+i*56:512+i*77)+')'}>
        <Portrait player={player} size={40} x={30} y={-19}/>
        <text x="78" fontSize="20" fill={color} fontWeight="700">{labels[player].name}</text>
        <text x="78" y="19" fontSize="13" fill={c.muted}>
          {race.mode==='games' && row.age!==undefined?ageLabel(row.age,locale,player):row.date && shortDate(row.date,locale)}
        </text>
        {[row.games,row.goals,row.assists,row.ga,rate(per90(row.ga,row.minutes),locale)].map((v,k)=>{
          const chosen = k===selected;
          return <text key={k} x={229+101*k} y="6" fontSize={chosen?27:21} fill={chosen?color:c.title}
            textAnchor="middle" fontWeight={chosen?750:500}>{v??'—'}</text>;
        })}
        {proportion!==null && <>
          <rect x={center-34} y="15" width="68" height="4" rx="2" fill={c.grid}/>
          <rect x={center-34} y="15" width={68*proportion} height="4" rx="2" fill={color}/>
        </>}
      </g>;
    })}
    <text x="32" y="675" fontSize={trio?14:15} fill={c.muted}>{t.sources} {sources.join(' · ')}</text>
    <text x="32" y="698" fontSize="15" fill={c.muted}>{t.opta}.</text>
    <text x="688" y="698" textAnchor="end" fontSize="13" fill={c.muted}>CC BY-SA · yamalverse.com/photos.txt</text>
  </>;
}
