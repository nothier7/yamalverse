import ShareChartDialog from '../components/ShareChartDialog';
import { ageLabel, per90, selectionQuery } from '../lib/careerRace';
import { cutoff, players, sides, racePath, teams, names, raceDate, rate } from '../lib/careerRaceLabels';
import { shareUrl } from '../lib/engagement';
import Timeline, { type ChartProps } from './Timeline';

export default function Share({race,score,stat,locale,close}:ChartProps & {close:()=>void}) {
  const labels=sides(race.rival);
  const title='Lamine Yamal vs '+labels.other.first+' '+labels.other.name;
  const es = locale==='es';
  const subtitle=cutoff(race.mode,score.at,locale)+' · '+teams(locale,race.rival)[race.team];
  const filename='yamal-vs-'+race.rival+'-'+[race.mode,score.at,race.team,stat].join('-')+(es?'-es':'')+'.png';
  const url=shareUrl(racePath(race.rival,locale),selectionQuery({mode:race.mode,team:race.team,stat,at:score.at}));
  const columns=es?['Partidos','Goles','Asistencias','G+A','G+A / 90']:['Games','Goals','Assists','G+A','G+A / 90'];
  return <ShareChartDialog locale={locale} title={title} text={title+' · '+subtitle+' · '+url} filename={filename} close={close}>
    <rect width="720" height="720" fill="#0e1431"/>
    <defs><pattern id="comparison-dots" width="15" height="15" patternUnits="userSpaceOnUse">
      <circle cx="1" cy="1" r=".85" fill="#39426e" opacity=".6"/>
    </pattern></defs>
    <rect width="720" height="720" fill="url(#comparison-dots)"/>
    <text x="30" y="42" fontSize="18" fill="#cbd5f7">{subtitle}</text>
    <text x="690" y="42" textAnchor="end" fontSize="18" fontWeight="700">yamalverse.com</text>
    <text x="30" y="90" fontSize={race.rival==='ronaldo'?33:37} fontWeight="700">{title}</text>
    <text x="360" y="145" textAnchor="middle" fill="#d8e1fc" fontSize="19">{names[locale][stat]}</text>
    <svg x="26" y="159" width="668" height="300">
      <Timeline locale={locale} race={race} score={score} stat={stat}/>
    </svg>
    <path d="M30 473H690 M30 643H690" stroke="#455171"/>
    {columns.map((label,i)=>
      <text key={label} x={230+102*i} y="505" fontSize={es?15:17} fill="#d8e1fc" textAnchor="middle">{label}</text>)}
    {players.map((p,i)=>{
      const row=score[p], color=labels[p].color;
      return <g key={p} fill={color}>
        <text x={i?690:30} y="145" textAnchor={i?'end':'start'} fontWeight="700" fontSize="25">
          {labels[p].name} · {row[stat]??'—'}
        </text>
        <g transform={'translate(0 '+(544+i*61)+')'}>
          <text x="30" fontSize="22" fontWeight="700">{labels[p].name}</text>
          <text x="30" y="21" fontSize={es?13:15} fill="#d8e1fc">{race.mode==='games' && row.age!==undefined?ageLabel(row.age,locale,p==='yamal'?p:race.rival):row.date && raceDate(row.date,locale)}</text>
          {[row.games,row.goals,row.assists,row.ga,rate(per90(row.ga,row.minutes),locale)].map((v,k)=>
            <text key={k} x={230+102*k} fontSize="23" textAnchor="middle" fontWeight="600">{v??'—'}</text>)}
        </g>
      </g>;
    })}
    <text x="30" y="675" fontSize="16" fill="#d8e1fc">{race.rival==='ronaldo'?(es?'Fuentes':'Sources')+': Yamalverse · Messi vs Ronaldo · RSSSF':es?'Fuentes: Yamalverse · messi-stats de Raul Coelho · RSSSF':'Sources: Yamalverse · Raul Coelho’s messi-stats · RSSSF'}</text>
    <text x="30" y="699" fontSize="15" fill="#bfcbe2">
      {score.at<race.max?(es?'Líneas tenues: partidos posteriores. ':'Faded lines show later games. '):''}
      {es?'Asistencias según el criterio de Opta.':'Assists follow Opta’s Goal Assist definition.'}
    </text>
  </ShareChartDialog>;
}
