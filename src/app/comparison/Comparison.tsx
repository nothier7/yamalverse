'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { shareUrl, track } from '../lib/engagement';
import dynamic from 'next/dynamic';
import { Check, ChevronLeft, ChevronRight, ImageDown, Link2 } from 'lucide-react';
import { ageLabel, birthday, buildMatchup, compareAt, per90, selectionQuery,
  type Game, type Metric, type Opponents, type Player, type Score, type Selection, type Track } from '../lib/careerRace';
import type { Locale } from '../lib/locale';
import { cutoff, labels, names, racePath, teams, raceDate, raceMatch, raceOpponent, rate, shortDate } from '../lib/careerRaceLabels';
import Timeline from './Timeline';

const Share = dynamic(()=>import('./Share'));
const button='inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/15 px-3 text-sm font-medium hover:bg-white/10';
const switcher='flex rounded-lg bg-[#090e26] p-1';
const option='flex-1 whitespace-nowrap rounded-md px-2 py-2 sm:px-3 text-sm font-medium text-slate-300 transition-colors hover:text-white aria-pressed:bg-[#33416c] aria-pressed:text-white';
const numeric=(n:number|null, locale:Locale)=>n?.toLocaleString(locale==='es'?'es-ES':'en-US')??'—';

function metrics(row:Score['yamal'], locale:Locale) {
  return [
    ...[row.games,row.minutes,row.goals,row.assists,row.ga].map(value=>numeric(value,locale)),
    ...[row.goals,row.assists,row.ga].map(value=>rate(per90(value,row.minutes),locale)),
  ];
}

function Totals({score,stat,locale}:{score:Score;stat:Metric;locale:Locale}) {
  const es=locale==='es';
  const players=score.entries.map(({player,line})=>({...labels[player],values:metrics(line,locale)}));
  const columns=players.length===3?[null,...players]:[players[0],null,players[1]];
  const rows=es ? ['Partidos','Minutos','Goles','Asistencias','G+A','Goles / 90','Asistencias / 90','G+A / 90']
    : ['Games','Minutes','Goals','Assists','G+A','Goals / 90','Assists / 90','G+A / 90'];
  const highlight={goals:2,assists:3,ga:4}[stat];
  return <table className="w-full table-fixed text-center text-sm tabular-nums">
    <caption className="sr-only">{es?'Totales hasta el punto seleccionado':'Career totals at this cutoff'}</caption>
    <thead><tr className="text-xs min-[360px]:text-sm sm:text-base">
      {columns.map(column=>column
        ? <th key={column.name} scope="col" className="pb-3" style={{color:column.color}}>{column.name}</th>
        : <th key="stat" scope="col" className="pb-3 text-xs font-medium text-slate-300">{es?'Dato':'Stat'}</th>)}
    </tr></thead>
    <tbody>
      {rows.map((key,i)=><tr key={key}
        className={'border-t border-white/10 '+(i===highlight?'bg-white/5':'')}>
        {columns.map(column=>column
          ? <td key={column.name} className="py-2 text-sm font-semibold sm:text-base" style={{color:column.color}}>{column.values[i]}</td>
          : <th key="stat" scope="row" className="text-xs font-medium text-slate-200 [overflow-wrap:anywhere]">{key}</th>)}
      </tr>)}
    </tbody>
  </table>;
}

function Marker({point,locale,player}:{player:Player;point?:Track[number];locale:Locale}) {
  const es=locale==='es';
  if(!point) return <span className="text-slate-400">{es?'Pendiente':'Not reached'}</span>;
  const {last,games,age}=point;
  const content=<>
    <span className="font-semibold tabular-nums">{ageLabel(age,locale,player)}</span>
    <span className="block text-xs text-slate-300">{es?'Partido':'Game'} {games} · {raceDate(last.date,locale)}</span>
    <span className="block text-xs text-slate-300">vs {raceOpponent(last.opponent,locale)}</span>
  </>;
  return last.id ? <Link className="hover:underline" href={raceMatch(last.id,locale)}>{content}</Link> : content;
}

type ComparisonProps = Opponents & {yamal:Game[]; initial:Selection; locale:Locale};

export default function Comparison(props:ComparisonProps) {
  const {yamal,rival,initial,locale}=props;
  const es=locale==='es';
  const trio=rival==='both';
  const scopes=teams(locale,rival);
  const [choice,setChoice]=useState(initial);
  const [show,setShow]=useState(false);
  const [copy,setCopy]=useState<''|'copied'|'manual'>('');
  const {mode,team,stat}=choice;
  const race=useMemo(()=>buildMatchup(yamal,props,mode,team),[yamal,props,mode,team]);
  const score=compareAt(race,choice.at);
  const {at}=score;
  const age=mode==='age';
  const points=age?[16,17,18,19,20,21,22,23,24].map(birthday):
    race.max<50?[1,5,10,20,30]:[25,50,100,150,200,250,300];
  const title=cutoff(mode,at,locale);
  const limit=race.limitedBy.map(p=>labels[p].name).join(es?' y ':' and ');
  const gap=age?score.yamal.games-score.other.games:
    score.yamal.minutes!==null && score.other.minutes!==null ? score.yamal.minutes-score.other.minutes : null;
  // Keep the chart responsive without flooding browser history during a drag.
  useEffect(()=>{
    if(choice===initial) return;
    const timer=window.setTimeout(()=>{
      const search='?'+selectionQuery(choice);
      if(window.location.search!==search) window.history.replaceState(null,'',search);
      track('compare');
    }, 180);
    return ()=>window.clearTimeout(timer);
  },[choice,initial]);
  function change(next:Partial<Selection>, drag=false) {
    const updated={...choice,...next};
    if(!drag) window.history.replaceState(null,'','?'+selectionQuery(updated));
    setChoice(updated);
    setCopy('');
  }
  function move(position:number, drag=false) {
    change({at:Math.min(race.max,Math.max(race.min,position))},drag);
  }
  async function copyLink() {
    const url=new URL(window.location.href);
    url.search=selectionQuery({...choice,at}).toString();
    try {
      await navigator.clipboard.writeText(shareUrl(url.pathname, url.searchParams));
      track('copy_link');
      setCopy('copied');
    } catch {
      window.history.replaceState(null,'',url.href);
      setCopy('manual');
    }
  }
  const moments=[
    ['Debut',(p:Track[number])=>p.games===1],
    [es?'Primer gol':'First goal',(p:Track[number])=>!!p.goals],
    [es?'Primera asistencia':'First assist',(p:Track[number])=>!!p.assists],
    [es?'10 goles':'10 goals',(p:Track[number])=>p.goals!==null && p.goals>=10],
    ['50 G+A',(p:Track[number])=>p.ga!==null && p.ga>=50],
    [es?'100 partidos':'100 games',(p:Track[number])=>p.games===100],
    ['100 G+A',(p:Track[number])=>p.ga!==null && p.ga>=100],
    [es?'200 partidos':'200 games',(p:Track[number])=>p.games===200],
  ] as const;
  return <>
    <nav aria-label={es?'Comparar con':'Compare with'} className="mb-4 flex flex-wrap gap-1 text-sm font-semibold">
      {(['messi','ronaldo','both'] as const).map(id=>{
        const active=rival===id;
        const text=id==='both'?(es?'Los tres':'All three'):'vs '+labels[id].name;
        const tab='rounded-lg px-2 py-2 sm:px-3';
        return active
          ? <span key={id} aria-current="page" className={tab+' bg-white/10'} style={{color:id==='both'?labels.yamal.color:labels[id].color}}>{text}</span>
          : <Link key={id} prefetch={false} href={racePath(id,locale)+'?'+selectionQuery(choice)}
              className={tab+' text-slate-300 hover:bg-white/10 hover:text-white'}>{text}</Link>;
      })}
    </nav>
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className={'font-semibold tracking-tight '+(trio?'text-xl min-[380px]:text-2xl sm:text-3xl lg:text-4xl':'text-3xl sm:text-4xl')}>
          {race.series.map(({player},index)=><span key={player}>{index>0?' vs ':''}<span className={trio?'sr-only lg:not-sr-only':'sr-only sm:not-sr-only'}>{labels[player].first} </span>{labels[player].name}</span>)}
        </h1>
        <p className="mt-1.5 text-sm text-slate-300">{es?'Partidos de Yamal hasta el':'Yamal’s match log through'} {raceDate(yamal[yamal.length-1].date,locale)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button className={button} onClick={copyLink}>{copy==='copied'?<Check size={16}/>:<Link2 size={16}/>}
          {copy==='copied'?(es?'Copiado':'Copied'):copy==='manual'?(es?'Copia la dirección del navegador':'Copy address manually'):es?'Copiar enlace':'Copy link'}</button>
        <button className={button+' bg-indigo-600 hover:bg-indigo-500'} onClick={()=>setShow(true)}><ImageDown size={16}/>{es?'Compartir gráfico':'Share chart'}</button>
      </div>
    </header>
    <section onPointerUp={()=>{
      if(choice!==initial && window.location.search!=='?'+selectionQuery(choice)) {
        window.history.replaceState(null,'','?'+selectionQuery(choice));
      }
    }} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0e1431]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-3 sm:px-6 sm:py-4">
        <div className={switcher+' w-full sm:w-auto'}>
          <button className={option} aria-pressed={age} onClick={()=>!age && change({mode:'age',at:null})}>{es?'Misma edad':'Same age'}</button>
          <button className={option} aria-pressed={!age} onClick={()=>age && change({mode:'games',at:null})}>{es?'Mismos partidos':'Same games'}</button>
        </div>
        <select aria-label={es?'Equipos':'Teams'} className="min-h-10 w-full rounded-lg border border-white/15 bg-[#171e40] px-3 text-sm font-medium sm:w-48"
          value={team} onChange={e=>change({team:e.target.value==='club'?'club':e.target.value==='international'?'international':'all',at:at===race.max?null:at})}>
          {Object.entries(scopes).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_375px]">
        <div className="min-w-0 px-3 py-5 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tabular-nums sm:text-2xl" aria-live="polite">{title}</h2>
            <div className={switcher}>
              {(['ga','goals','assists'] as const).map(k=><button className={option} key={k} aria-pressed={stat===k}
                onClick={()=>change({stat:k})}>{k==='ga'?'G+A':names[locale][k]}</button>)}
            </div>
          </div>
          <div className={'mb-2 grid '+(trio?'grid-cols-3 gap-1 text-center':'grid-cols-2 gap-4')}>
            {score.entries.map(({player,line})=><div key={player} className="first:text-left last:text-right">
              <p style={{color:labels[player].color}} className="text-sm font-semibold"><span aria-hidden="true">● </span><span className={trio?'max-sm:sr-only':'max-[359px]:sr-only'}>{labels[player].first} </span>{labels[player].name}</p>
              <p className="my-1 text-xs text-slate-300"><strong className={'mr-1 text-3xl font-semibold tabular-nums text-white '+(trio?'max-sm:block':'')}>{numeric(line[stat],locale)}</strong>{stat==='ga'?'G+A':names[locale][stat]}</p>
              <p className="text-xs tabular-nums text-slate-300 sm:text-sm">
                {age?line.games+(es?' partido':' game')+(line.games===1?'':'s'):line.age===undefined?'—':ageLabel(line.age,locale,player)}
                {line.date && (trio?<time className="block" dateTime={line.date}>{shortDate(line.date,locale)}</time>
                  :<span className="block sm:inline"><span className="hidden sm:inline"> · </span>{raceDate(line.date,locale)}</span>)}
              </p>
            </div>)}
          </div>
          <Timeline locale={locale} race={race} score={score} stat={stat} onChange={position=>move(position,true)}/>
          <div className="mt-1 flex items-center gap-3">
            <button className={button+' disabled:opacity-40'} disabled={at<=race.min} aria-label={es?(age?'Día anterior':'Partido anterior'):(age?'Previous day':'Previous game')} onClick={()=>move(at-1)}><ChevronLeft size={16}/></button>
            <input type="range" aria-label={es?(age?'Edad en días':'Número de partidos'):(age?'Age in days':'Number of games')} aria-valuetext={title}
              className="h-10 w-full min-w-0 cursor-pointer accent-indigo-300" min={race.min} max={race.max} value={at} onChange={e=>move(e.target.valueAsNumber,true)}/>
            <button className={button+' disabled:opacity-40'} disabled={at>=race.max} aria-label={es?(age?'Día siguiente':'Partido siguiente'):(age?'Next day':'Next game')} onClick={()=>move(at+1)}><ChevronRight size={16}/></button>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-1">
            {points.filter(n=>n<race.max).map(n=><button key={n} className={option+' flex-none px-2'} aria-pressed={at===n}
              onClick={()=>move(n)}>{age?(es?ageLabel(n,locale):ageLabel(n).split(' ')[0]):n}</button>)}
            <button className={option+' flex-none'} aria-pressed={at===race.max} onClick={()=>move(race.max)}>{es?'Actual':'Latest'}</button>
          </div>
        </div>
        <aside className="border-t border-white/10 bg-[#111937] p-4 sm:p-6 lg:border-l lg:border-t-0">
          <Totals locale={locale} score={score} stat={stat}/>
          {!trio && gap!==null && gap!==0 && <p className="mt-4 text-sm leading-6 text-slate-200">
            {es?(age?'A esta edad, ':'Con el mismo número de partidos, '):(age?'At this age, ':'Over the same number of games, ')}
            {gap>0?'Yamal':labels[rival].name} {es?'jugó':'played'} <strong className="text-white">
              {numeric(Math.abs(gap),locale)} {es?(age?'partido':'minuto'):(age?'more game':'more minute')}{Math.abs(gap)===1?'':'s'}{es?' más':''}
            </strong> {es?'que':'than'} {gap>0?labels[rival].name:'Yamal'}.
          </p>}
          <h3 className="mt-5 border-t border-white/10 pt-4 text-sm font-semibold">{es?'Último partido incluido':'Last game counted'}</h3>
          {score.entries.map(({player,line:{last}})=>{
            const line=last?'vs '+raceOpponent(last.opponent,locale)+' · '+raceDate(last.date,locale)
              :es?'Aún no ha debutado':'No appearances yet';
            return <p key={player} className="mt-2 grid grid-cols-[62px_1fr] text-xs leading-5 text-slate-200">
              <span className="font-medium" style={{color:labels[player].color}}>{labels[player].name}</span>
              {last?.id?<Link href={raceMatch(last.id,locale)} className="hover:underline">{line} ↗</Link>:line}
            </p>;
          })}
        </aside>
      </div>
    </section>
    <p className="mt-3 text-xs leading-5 text-slate-300">
      {es ? <>
        {age?'Se incluyen los partidos disputados el día seleccionado.':'Se compara el número de partidos, no los minutos jugados.'} {at<race.max?'Las líneas tenues indican partidos posteriores. ':''}
        {race.limited?'La comparación se limita a los partidos de '+limit+' disponibles. ':''}<a href="#asistencias" className="underline">Las asistencias siguen el criterio de Opta.</a>
      </> : <>
      {age?'Same age includes matches played on the cutoff date.':'Same games compares appearances, not minutes played.'} {at<race.max?'Faded lines show later games. ':''}
      {race.limited?'Limited to the available '+limit+' archive. ':''}<Link href="/methodology#assists" className="underline">Assists follow Opta’s definition.</Link>
      </>}
    </p>
    <section className="mt-8">
      <h2 className="text-xl font-semibold">{es?'Hitos de sus carreras':'Career milestones'}</h2>
      <p className="my-2 text-sm text-slate-300">{scopes[team]} · {es?'Hasta el punto seleccionado':'Through the selected cutoff'}</p>
      <table className={'w-full table-fixed text-left text-xs [overflow-wrap:anywhere] sm:text-sm '+(trio?'max-sm:[&_tr]:grid max-sm:[&_tr]:grid-cols-3 max-sm:[&_tr]:gap-x-2':'')}>
        <thead><tr>
          <th scope="col" className={'w-1/4 py-3 font-medium text-slate-300 '+(trio?'max-sm:sr-only':'')}>{es?'Hito':'Milestone'}</th>
          {race.series.map(({player})=><th key={player} scope="col" className="py-3" style={{color:labels[player].color}}>{labels[player].name}</th>)}
        </tr></thead>
        <tbody>{moments.map(([name,hit])=>{
          const marks=race.series.map(({player,points})=>({player,point:points.find(p=>p.at<=at && hit(p))}));
          if(name!=='Debut' && !marks.some(mark=>mark.point)) return null;
          return <tr key={name} className="border-t border-white/10">
            <th scope="row" className={'py-3 pr-1 font-medium '+(trio?'max-sm:col-span-3 max-sm:pb-0 max-sm:text-slate-300':'')}>{name}</th>
            {marks.map(({player,point})=><td key={player} className="py-3 sm:pr-2"><Marker locale={locale} player={player} point={point}/></td>)}
          </tr>;
        })}</tbody>
      </table>
    </section>
    {show && <Share locale={locale} race={race} score={score} stat={stat} close={()=>setShow(false)}/>}
  </>;
}
