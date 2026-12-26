import ShareChartDialog from '../components/ShareChartDialog';
import { ageLabel, per90, selectionQuery } from '../lib/careerRace';
import { cutoff, labels, racePath, teams, names, shortDate, rate } from '../lib/careerRaceLabels';
import { copy } from './copy';
import { shareUrl } from '../lib/engagement';
import Timeline, { type ChartProps } from './Timeline';

export default function Share({race,score,stat,locale,close}:ChartProps & {close:()=>void}) {
  const trio=race.rival==='both';
  const title=race.series.map(({player})=>labels[player].first+' '+labels[player].name).join(' vs ');
  const t = copy[locale];
  const subtitle=cutoff(race.mode,score.at,locale)+' · '+teams(locale,race.rival)[race.team];
  const filename=racePath(race.rival,'en').slice(1)+'-'+[race.mode,score.at,race.team,stat].join('-')+(locale==='en'?'':'-'+locale)+'.png';
  const url=shareUrl(racePath(race.rival,locale),selectionQuery({mode:race.mode,team:race.team,stat,at:score.at}));
  const columns=[t.games,names[locale].goals,locale==='fr'?'Passes déc.':names[locale].assists,t.ga,t.ga+' / 90'];
  const sources=['Yamalverse'];
  if(race.rival!=='ronaldo') sources.push(locale==='en'?'Raul Coelho’s messi-stats':'messi-stats de Raul Coelho');
  if(race.rival!=='messi') sources.push('Messi vs Ronaldo');
  sources.push('RSSSF');
  return <ShareChartDialog locale={locale} title={title} text={title+' · '+subtitle+' · '+url} filename={filename} close={close}>
    <rect width="720" height="720" fill="#0e1431"/>
    <defs><pattern id="comparison-dots" width="15" height="15" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r=".85" fill="#39426e" opacity=".6"/>
    </pattern></defs>
    <rect width="720" height="720" fill="url(#comparison-dots)"/>
    <text x="30" y="42" fontSize="18" fill="#cbd5f7">{subtitle}</text>
    <text x="690" y="42" textAnchor="end" fontSize="18" fontWeight="700">yamalverse.com</text>
    <text x="30" y="85" fontSize={trio?25:race.rival==='ronaldo'?33:37} fontWeight="700">{title}</text>
    <text x="360" y={trio?115:145} textAnchor="middle" fill="#d8e1fc" fontSize="19">{names[locale][stat]}</text>
    <svg x="26" y="159" width="668" height={trio?278:300}>
      <Timeline locale={locale} race={race} score={score} stat={stat}/>
    </svg>
    <path d={trio?'M30 445H690 M30 646H690':'M30 473H690 M30 643H690'} stroke="#455171"/>
    {columns.map((label,i)=>
      <text key={label} x={230+102*i} y={trio?470:505} fontSize={locale==='en'?17:15} fill="#d8e1fc" textAnchor="middle">{label}</text>)}
    {score.entries.map(({player,line:row},i)=>{
      const {color,name}=labels[player];
      const center=trio && i===1;
      return <g key={player} fill={color}>
        <text x={center?360:i?690:30} y="145" textAnchor={center?'middle':i?'end':'start'} fontWeight="700" fontSize="25">
          {name} · {row[stat]??'—'}
        </text>
        <g transform={'translate(0 '+(trio?500+i*53:544+i*61)+')'}>
          <text x="30" fontSize="22" fontWeight="700">{name}</text>
          <text x="30" y="20" fontSize={locale==='en'?15:14} fill="#d8e1fc">{race.mode==='games' && row.age!==undefined?ageLabel(row.age,locale,player):row.date && shortDate(row.date,locale)}</text>
          {[row.games,row.goals,row.assists,row.ga,rate(per90(row.ga,row.minutes),locale)].map((v,k)=>
            <text key={k} x={230+102*k} fontSize="23" textAnchor="middle" fontWeight="600">{v??'—'}</text>)}
        </g>
      </g>;
    })}
    <text x="30" y="675" fontSize={trio?15:16} fill="#d8e1fc">{t.sources} {sources.join(' · ')}</text>
    <text x="30" y="699" fontSize={locale==='fr'?13:15} fill="#bfcbe2">
      {score.at<race.max?(locale==='es'?'Líneas tenues: partidos posteriores. ':t.faded+' '):''}
      {locale==='en'?'Assists follow Opta’s Goal Assist definition':t.opta}.
    </text>
  </ShareChartDialog>;
}
