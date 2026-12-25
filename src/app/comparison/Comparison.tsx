'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { shareUrl, track } from '../lib/engagement';
import dynamic from 'next/dynamic';
import { Check, ChevronLeft, ChevronRight, ImageDown, Link2 } from 'lucide-react';
import { ageLabel, birthday, buildRace, compareAt, per90, selectionQuery,
  type Game, type Metric, type Player, type Rival, type Score, type Selection, type Track } from '../lib/careerRace';
import type { Locale } from '../lib/locale';
import { cutoff, names, players, racePath, rivals, sides, teams, raceDate, raceMatch, raceOpponent, rate } from '../lib/careerRaceLabels';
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

function Totals({score,stat,locale,rival}:{rival:Rival;score:Score;stat:Metric;locale:Locale}) {
  const es=locale==='es';
  const labels=sides(rival);
  const a=metrics(score.yamal,locale), b=metrics(score.other,locale);
  const rows=es ? ['Partidos','Minutos','Goles','Asistencias','G+A','Goles / 90','Asistencias / 90','G+A / 90']
    : ['Games','Minutes','Goals','Assists','G+A','Goals / 90','Assists / 90','G+A / 90'];
  const highlight={goals:2,assists:3,ga:4}[stat];
  return <table className="w-full table-fixed text-center text-sm tabular-nums">
    <caption className="sr-only">{es?'Totales hasta el punto seleccionado':'Career totals at this cutoff'}</caption>
    <thead><tr className="text-sm sm:text-base">
      <th scope="col" className="pb-3" style={{color:labels.yamal.color}}>Yamal</th>
      <th scope="col" className="pb-3 text-xs font-medium text-slate-300">{es?'Dato':'Stat'}</th>
      <th scope="col" className="pb-3" style={{color:labels.other.color}}>{labels.other.name}</th>
    </tr></thead>
    <tbody>
      {rows.map((key,i)=><tr key={key}
        className={'border-t border-white/10 '+(i===highlight?'bg-white/5':'')}>
        <td className="py-2 text-base font-semibold" style={{color:labels.yamal.color}}>{a[i]}</td>
        <th scope="row" className="text-xs font-medium text-slate-200">{key}</th>
        <td className="py-2 text-base font-semibold" style={{color:labels.other.color}}>{b[i]}</td>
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

export default function Comparison({yamal,archive,rival,initial,locale}:{yamal:Game[]; archive:readonly Game[]; rival:Rival; initial:Selection; locale:Locale}) {
  const es=locale==='es';
  const labels=sides(rival);
  const scopes=teams(locale,rival);
  const [choice,setChoice]=useState(initial);
  const [show,setShow]=useState(false);
  const [copy,setCopy]=useState<''|'copied'|'manual'>('');
  const {mode,team,stat}=choice;
  const race=useMemo(()=>buildRace(yamal,archive,mode,team,rival),[yamal,archive,mode,team,rival]);
  const score=compareAt(race,choice.at);
  const {at}=score;
  const age=mode==='age';
  const points=age?[16,17,18,19,20,21,22,23,24].map(birthday):
    race.max<50?[1,5,10,20,30]:[25,50,100,150,200,250,300];
  const title=cutoff(mode,at,locale);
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
    <nav aria-label={es?'Comparar con':'Compare with'} className="mb-4 flex gap-1 text-sm font-semibold">
      {(['messi','ronaldo'] as const).map(id=>{
        const active=rival===id;
        const text='vs '+rivals[id].name;
        return active
          ? <span key={id} aria-current="page" className="rounded-lg bg-white/10 px-3 py-2" style={{color:rivals[id].color}}>{text}</span>
          : <Link key={id} prefetch={false} href={racePath(id,locale)+'?'+selectionQuery(choice)}
              className="rounded-lg px-3 py-2 text-slate-300 hover:bg-white/10 hover:text-white">{text}</Link>;
      })}
    </nav>
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl"><span className="sr-only sm:not-sr-only">Lamine </span>Yamal vs <span className="sr-only sm:not-sr-only">{labels.other.first} </span>{labels.other.name}</h1>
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
          <div className="mb-2 grid grid-cols-2 gap-4">
            {players.map(p=><div key={p} className="last:text-right">
              <p style={{color:labels[p].color}} className="text-sm font-semibold"><span aria-hidden="true">● </span><span className="max-[359px]:sr-only">{labels[p].first} </span>{labels[p].name}</p>
              <p className="my-1 text-xs text-slate-300"><strong className="mr-1 text-3xl font-semibold tabular-nums text-white">{numeric(score[p][stat],locale)}</strong>{stat==='ga'?'G+A':names[locale][stat]}</p>
              <p className="text-xs tabular-nums text-slate-300 sm:text-sm">
                {age?score[p].games+(es?' partido':' game')+(score[p].games===1?'':'s'):ageLabel(score[p].age??0,locale,p==='yamal'?p:rival)}
                {score[p].date && <span className="block sm:inline"><span className="hidden sm:inline"> · </span>{raceDate(score[p].date,locale)}</span>}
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
          <Totals rival={rival} locale={locale} score={score} stat={stat}/>
          {gap!==null && gap!==0 && <p className="mt-4 text-sm leading-6 text-slate-200">
            {es?(age?'A esta edad, ':'Con el mismo número de partidos, '):(age?'At this age, ':'Over the same number of games, ')}
            {gap>0?'Yamal':labels.other.name} {es?'jugó':'played'} <strong className="text-white">
              {numeric(Math.abs(gap),locale)} {es?(age?'partido':'minuto'):(age?'more game':'more minute')}{Math.abs(gap)===1?'':'s'}{es?' más':''}
            </strong> {es?'que':'than'} {gap>0?labels.other.name:'Yamal'}.
          </p>}
          <h3 className="mt-5 border-t border-white/10 pt-4 text-sm font-semibold">{es?'Último partido incluido':'Last game counted'}</h3>
          {players.map(p=>{
            const last=score[p].last;
            const line=last?'vs '+raceOpponent(last.opponent,locale)+' · '+raceDate(last.date,locale)
              :es?'Aún no ha debutado':'No appearances yet';
            return <p key={p} className="mt-2 grid grid-cols-[62px_1fr] text-xs leading-5 text-slate-200">
              <span className="font-medium" style={{color:labels[p].color}}>{labels[p].name}</span>
              {last?.id?<Link href={raceMatch(last.id,locale)} className="hover:underline">{line} ↗</Link>:line}
            </p>;
          })}
        </aside>
      </div>
    </section>
    <p className="mt-3 text-xs leading-5 text-slate-300">
      {es ? <>
        {age?'Se incluyen los partidos disputados el día seleccionado.':'Se compara el número de partidos, no los minutos jugados.'} {at<race.max?'Las líneas tenues indican partidos posteriores. ':''}
        {race.limited?'La comparación se limita a los partidos de '+labels.other.name+' disponibles. ':''}<a href="#asistencias" className="underline">Las asistencias siguen el criterio de Opta.</a>
      </> : <>
      {age?'Same age includes matches played on the cutoff date.':'Same games compares appearances, not minutes played.'} {at<race.max?'Faded lines show later games. ':''}
      {race.limited?'Limited to the available '+labels.other.name+' archive. ':''}<Link href="/methodology#assists" className="underline">Assists follow Opta’s definition.</Link>
      </>}
    </p>
    <section className="mt-8">
      <h2 className="text-xl font-semibold">{es?'Hitos de sus carreras':'Career milestones'}</h2>
      <p className="my-2 text-sm text-slate-300">{scopes[team]} · {es?'Hasta el punto seleccionado':'Through the selected cutoff'}</p>
      <table className="w-full table-fixed text-left text-xs [overflow-wrap:anywhere] sm:text-sm">
        <thead><tr>
          <th scope="col" className="w-1/4 py-3 font-medium text-slate-300">{es?'Hito':'Milestone'}</th>
          <th scope="col" style={{color:labels.yamal.color}}>Yamal</th><th scope="col" style={{color:labels.other.color}}>{labels.other.name}</th>
        </tr></thead>
        <tbody>{moments.map(([name,hit])=>{
          const a=race.yamal.find(p=>p.at<=at && hit(p));
          const b=race.other.find(p=>p.at<=at && hit(p));
          if(!a && !b && name!=='Debut') return null;
          return <tr key={name} className="border-t border-white/10">
            <th scope="row" className="py-3 pr-1 font-medium">{name}</th>
            <td className="py-3 pr-2"><Marker locale={locale} player="yamal" point={a}/></td>
            <td className="py-3"><Marker locale={locale} player={rival} point={b}/></td>
          </tr>;
        })}</tbody>
      </table>
    </section>
    {show && <Share locale={locale} race={race} score={score} stat={stat} close={()=>setShow(false)}/>}
  </>;
}
