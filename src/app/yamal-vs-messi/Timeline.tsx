import { useId } from 'react';
import { ageLabel, birthday, type Metric, type Race, type Score, type Track } from '../lib/careerRace';

export const colors = { yamal: '#ffda73', messi: '#71d6ff' };
export const names = { ga:'Goals + assists', goals:'Goals', assists:'Assists' };
export const teams = { all:'Club & country', club:'Barcelona', international:'National teams' };
export const players = ['yamal','messi'] as const;

export function cutoff(race:Race, at:number) {
  if (race.mode==='age') return 'Age '+ageLabel(at);
  return at===1 ? 'First appearance' : 'First '+at+' games';
}

export type ChartProps = { race: Race; score: Score; stat: Metric };

export default function Timeline({race,score,stat,onChange}:ChartProps & {onChange?:(at:number)=>void}) {
  const id=useId();
  const {min,max,mode}=race;
  const left=43, right=555, top=15, bottom=244;
  const high=Math.max(0,...players.flatMap(p=>race[p].map(row=>row[stat]??0)));
  const step=[1,2,3,4,5,10,15,20,25,30,40,50,60,75,100].find(s=>4*s>=high)??Math.ceil(high/4);
  const x=(at:number)=>Number((left+(right-left)*(at-min)/Math.max(1,max-min)).toFixed(1));
  const y=(n:number)=>Number((bottom-(bottom-top)*n/(step*4)).toFixed(1));
  const cursor=x(score.at);
  const years=Array.from({length:12},(_,i)=>({at:birthday(i+15),label:String(i+15)+'y'}));
  const interval=[1,2,5,10,20,25,40,50,75,100].find(s=>s*5>=max)??100;
  const games=Array.from({length:Math.floor(max/interval)+1},(_,i)=>({at:i*interval||1,label:''}));
  const ticks=mode==='age'?years.filter(t=>t.at<=max):games.filter((t,i)=>!i||t.at!==games[i-1].at);
  function path(points: Track) {
    let d='M'+left+' '+bottom;
    let value=0;
    for(const point of points) {
      const n=point[stat];
      if(n===null) return d+'H'+x(point.at);
      if(n!==value) d+='H'+x(point.at)+'V'+y(n);
      value=n;
    }
    return d+'H'+x(max);
  }
  const paths=players.map(player=><path key={player} d={path(race[player])} stroke={colors[player]}
    fill="none" strokeLinejoin="round" strokeWidth="3"/>);

  function move(event:React.PointerEvent<SVGSVGElement>) {
    if (!onChange) return;
    const rect=event.currentTarget.getBoundingClientRect();
    const position=((event.clientX-rect.left)*576/rect.width-left)/(right-left);
    onChange(Math.round(min+Math.min(1,Math.max(0,position))*(max-min)));
  }
  const label=names[stat]+' at '+cutoff(race,score.at)+': Yamal '+(score.yamal[stat]??'unavailable')+', Messi '+(score.messi[stat]??'unavailable');
  return <svg role="img" aria-label={label} viewBox="0 0 576 284" width="100%" height={onChange?undefined:'100%'}
    style={onChange?{height:'auto',aspectRatio:'576 / 284',cursor:'crosshair',touchAction:'pan-y'}:undefined}
    onPointerDown={event=>{ if(onChange){ event.currentTarget.setPointerCapture(event.pointerId); move(event); } }}
    onPointerMove={event=>{ if(event.currentTarget.hasPointerCapture(event.pointerId)) move(event); }}>
    <defs><clipPath id={id}><rect width={cursor+1} height={bottom+4}/></clipPath></defs>
    <g fontSize={16} className={onChange?'max-sm:text-[21px]':undefined} fill="#bfcbe2">
      {[0,1,2,3,4].map(i=><g key={i}>
        <path d={'M'+left+' '+y(step*i)+'H'+right} stroke="#303b5c"/>
        <text x={left-8} y={y(step*i)+5} textAnchor="end">{step*i}</text>
      </g>)}
      {ticks.map(t=><g key={t.at}>
        <path d={'M'+x(t.at)+' '+top+'V'+bottom} stroke="#303b5c" strokeDasharray="3 6"/>
        <text x={x(t.at)} y={273} textAnchor="middle">{t.label||t.at}</text>
      </g>)}
    </g>
    <g opacity=".19">{paths}</g>
    <g clipPath={'url(#'+id+')'}>{paths}</g>
    <path d={'M'+cursor+' '+top+'V'+bottom} stroke="#dce3ff" opacity=".65" strokeDasharray="4 4"/>
    {players.map(p=>{
      const value=score[p][stat];
      return value!==null && <circle key={p} cx={cursor} cy={y(value)} r={p==='yamal' && value===score.messi[stat]?9:5.5}
        stroke="#0e1431" strokeWidth="2" fill={colors[p]}/>;
    })}
  </svg>;
}
