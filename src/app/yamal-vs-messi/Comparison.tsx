'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { shareUrl, track } from '../lib/engagement';
import dynamic from 'next/dynamic';
import { Check, ChevronLeft, ChevronRight, ImageDown, Link2 } from 'lucide-react';
import { ageLabel, birthday, buildRace, compareAt, per90, selectionQuery,
  type Game, type Metric, type Score, type Selection, type Track } from '../lib/careerRace';
import { formatMatchDate, matchHref } from '../lib/matchSummary';
import Timeline, { colors, cutoff, names, players, teams } from './Timeline';

const Share = dynamic(()=>import('./Share'));
const button='inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/15 px-3 text-sm font-medium hover:bg-white/10';
const switcher='flex rounded-lg bg-[#090e26] p-1';
const option='flex-1 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:text-white aria-pressed:bg-[#33416c] aria-pressed:text-white';
const numeric=(n:number|null)=>n?.toLocaleString('en-US')??'—';
const rate=(v:number|null)=>v?.toFixed(2)??'—';
const labels={yamal:'Lamine Yamal', messi:'Lionel Messi'};

function metrics(row:Score['yamal']) {
  return [
    numeric(row.games), numeric(row.minutes), numeric(row.goals), numeric(row.assists), numeric(row.ga),
    rate(per90(row.goals,row.minutes)), rate(per90(row.assists,row.minutes)), rate(per90(row.ga,row.minutes)),
  ];
}

function Totals({score,stat}:{score:Score;stat:Metric}) {
  const a=metrics(score.yamal), b=metrics(score.messi);
  const highlight={goals:2,assists:3,ga:4}[stat];
  return <table className="w-full table-fixed text-center text-sm tabular-nums">
    <caption className="sr-only">Career totals at this cutoff</caption>
    <thead><tr className="text-sm sm:text-base">
      <th scope="col" className="pb-3" style={{color:colors.yamal}}>Yamal</th>
      <th scope="col" className="pb-3 text-xs font-medium text-slate-300">Stat</th>
      <th scope="col" className="pb-3" style={{color:colors.messi}}>Messi</th>
    </tr></thead>
    <tbody>
      {['Games','Minutes','Goals','Assists','G+A','Goals / 90','Assists / 90','G+A / 90'].map((key,i)=><tr key={key}
        className={'border-t border-white/10 '+(i===highlight?'bg-white/5':'')}>
        <td className="py-2 text-base font-semibold" style={{color:colors.yamal}}>{a[i]}</td>
        <th scope="row" className="text-xs font-medium text-slate-200">{key}</th>
        <td className="py-2 text-base font-semibold" style={{color:colors.messi}}>{b[i]}</td>
      </tr>)}
    </tbody>
  </table>;
}

function Marker({point}:{point?:Track[number]}) {
  if(!point) return <span className="text-slate-400">Not reached</span>;
  const {last,games,age}=point;
  const content=<>
    <span className="font-semibold tabular-nums">{ageLabel(age)}</span>
    <span className="block text-xs text-slate-300">Game {games} · {formatMatchDate(last.date,'full')}</span>
    <span className="block text-xs text-slate-300">vs {last.opponent??'Unknown'}</span>
  </>;
  return last.id ? <Link className="hover:underline" href={matchHref(last.id)}>{content}</Link> : content;
}

export default function Comparison({yamal,messi,initial}:{yamal:Game[]; messi:Game[]; initial:Selection}) {
  const [choice,setChoice]=useState(initial);
  const [show,setShow]=useState(false);
  const [copy,setCopy]=useState('');
  const {mode,team,stat}=choice;
  const race=useMemo(()=>buildRace(yamal,messi,mode,team),[yamal,messi,mode,team]);
  const score=compareAt(race,choice.at);
  const {at}=score;
  const age=mode==='age';
  const points=age?[16,17,18,19,20,21,22,23,24].map(birthday):
    race.max<50?[1,5,10,20,30]:[25,50,100,150,200,250,300];
  const title=cutoff(race,at);
  const gap=age?score.yamal.games-score.messi.games:
    score.yamal.minutes!==null && score.messi.minutes!==null ? score.yamal.minutes-score.messi.minutes : null;
  // Keep the chart responsive without flooding browser history during a drag.
  useEffect(()=>{
    if(choice===initial) return;
    const timer=window.setTimeout(()=>{
      window.history.replaceState(null,'','?'+selectionQuery(choice));
      track('compare');
    }, 180);
    return ()=>window.clearTimeout(timer);
  },[choice,initial]);
  function change(next:Partial<Selection>) {
    setChoice({...choice,...next});
    setCopy('');
  }
  function move(position:number) {
    change({at:Math.min(race.max,Math.max(race.min,position))});
  }
  async function copyLink() {
    const url=new URL(window.location.href);
    url.search=selectionQuery({...choice,at}).toString();
    try {
      await navigator.clipboard.writeText(shareUrl(url.pathname, url.searchParams));
      track('copy_link');
      setCopy('Copied');
    } catch {
      window.history.replaceState(null,'',url.href);
      setCopy('Copy address manually');
    }
  }
  const moments=[
    ['Debut',(p:Track[number])=>p.games===1],
    ['First goal',(p:Track[number])=>!!p.goals],
    ['First assist',(p:Track[number])=>!!p.assists],
    ['10 goals',(p:Track[number])=>p.goals!==null && p.goals>=10],
    ['50 G+A',(p:Track[number])=>p.ga!==null && p.ga>=50],
    ['100 games',(p:Track[number])=>p.games===100],
    ['100 G+A',(p:Track[number])=>p.ga!==null && p.ga>=100],
    ['200 games',(p:Track[number])=>p.games===200],
  ] as const;
  return <>
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl"><span className="sr-only sm:not-sr-only">Lamine </span>Yamal vs <span className="sr-only sm:not-sr-only">Lionel </span>Messi</h1>
        <p className="mt-1.5 text-sm text-slate-300">Yamal’s match log through {formatMatchDate(yamal[yamal.length-1].date,'full')}</p>
      </div>
      <div className="flex gap-2">
        <button className={button} onClick={copyLink}>{copy==='Copied'?<Check size={16}/>:<Link2 size={16}/>}{copy||'Copy link'}</button>
        <button className={button+' bg-indigo-600 hover:bg-indigo-500'} onClick={()=>setShow(true)}><ImageDown size={16}/>Share chart</button>
      </div>
    </header>
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0e1431]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-3 sm:px-6 sm:py-4">
        <div className={switcher+' w-full sm:w-auto'}>
          <button className={option} aria-pressed={age} onClick={()=>!age && change({mode:'age',at:null})}>Same age</button>
          <button className={option} aria-pressed={!age} onClick={()=>age && change({mode:'games',at:null})}>Same games</button>
        </div>
        <select aria-label="Teams" className="min-h-10 w-full rounded-lg border border-white/15 bg-[#171e40] px-3 text-sm font-medium sm:w-48"
          value={team} onChange={e=>change({team:e.target.value==='club'?'club':e.target.value==='international'?'international':'all',at:at===race.max?null:at})}>
          {Object.entries(teams).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_375px]">
        <div className="min-w-0 px-3 py-5 sm:px-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-semibold tabular-nums sm:text-2xl" aria-live="polite">{title}</h2>
            <div className={switcher}>
              {(['ga','goals','assists'] as const).map(k=><button className={option} key={k} aria-pressed={stat===k}
                onClick={()=>change({stat:k})}>{k==='ga'?'G+A':names[k]}</button>)}
            </div>
          </div>
          <div className="mb-2 grid grid-cols-2 gap-4">
            {players.map(p=><div key={p} className="last:text-right">
              <p style={{color:colors[p]}} className="text-sm font-semibold">● {labels[p]}</p>
              <p className="my-1 text-xs text-slate-300"><strong className="mr-1 text-3xl font-semibold tabular-nums text-white">{numeric(score[p][stat])}</strong>{stat==='ga'?'G+A':names[stat]}</p>
              <p className="text-xs tabular-nums text-slate-300 sm:text-sm">
                {age?score[p].games+(score[p].games===1?' game':' games'):ageLabel(score[p].age??0)}
                {score[p].date && <span className="block sm:inline"><span className="hidden sm:inline"> · </span>{formatMatchDate(score[p].date,'full')}</span>}
              </p>
            </div>)}
          </div>
          <Timeline race={race} score={score} stat={stat} onChange={move}/>
          <div className="mt-1 flex items-center gap-3">
            <button className={button+' disabled:opacity-40'} disabled={at<=race.min} aria-label={age?'Previous day':'Previous game'} onClick={()=>move(at-1)}><ChevronLeft size={16}/></button>
            <input type="range" aria-label={age?'Age in days':'Number of games'} aria-valuetext={title}
              className="h-10 w-full min-w-0 cursor-pointer accent-indigo-300" min={race.min} max={race.max} value={at} onChange={e=>move(e.target.valueAsNumber)}/>
            <button className={button+' disabled:opacity-40'} disabled={at>=race.max} aria-label={age?'Next day':'Next game'} onClick={()=>move(at+1)}><ChevronRight size={16}/></button>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-1">
            {points.filter(n=>n<race.max).map(n=><button key={n} className={option+' flex-none px-2'} aria-pressed={at===n}
              onClick={()=>move(n)}>{age?ageLabel(n).split(' ')[0]:n}</button>)}
            <button className={option+' flex-none'} aria-pressed={at===race.max} onClick={()=>move(race.max)}>Latest</button>
          </div>
        </div>
        <aside className="border-t border-white/10 bg-[#111937] p-4 sm:p-6 lg:border-l lg:border-t-0">
          <Totals score={score} stat={stat}/>
          {gap!==null && gap!==0 && <p className="mt-4 text-sm leading-6 text-slate-200">
            {age?'At this age, ':'Over the same number of games, '}
            {gap>0?'Yamal':'Messi'} played <strong className="text-white">{numeric(Math.abs(gap))} more {age?'game':'minute'}{Math.abs(gap)===1?'':'s'}</strong> than {gap>0?'Messi':'Yamal'}.
          </p>}
          <h3 className="mt-5 border-t border-white/10 pt-4 text-sm font-semibold">Last game counted</h3>
          {players.map(p=>{
            const last=score[p].last;
            const line=last?'vs '+last.opponent+' · '+formatMatchDate(last.date,'full'):'No appearances yet';
            return <p key={p} className="mt-2 grid grid-cols-[54px_1fr] text-xs leading-5 text-slate-200">
              <span className="font-medium" style={{color:colors[p]}}>{p==='yamal'?'Yamal':'Messi'}</span>
              {last?.id?<Link href={matchHref(last.id)} className="hover:underline">{line} ↗</Link>:line}
            </p>;
          })}
        </aside>
      </div>
    </section>
    <p className="mt-3 text-xs leading-5 text-slate-300">{age?'Same age includes matches played on the cutoff date.':'Same games compares appearances, not minutes played.'} {at<race.max?'Faded lines show later games. ':''}
      {race.limited?'Limited to the available Messi archive. ':''}<Link href="/methodology#assists" className="underline">Assists follow Opta’s definition.</Link></p>
    <section className="mt-8">
      <h2 className="text-xl font-semibold">Career milestones</h2>
      <p className="my-2 text-sm text-slate-300">{teams[team]} · Through the selected cutoff</p>
      <table className="w-full table-fixed text-left text-sm">
        <thead><tr>
          <th scope="col" className="w-1/4 py-3 font-medium text-slate-300">Milestone</th>
          <th scope="col" style={{color:colors.yamal}}>Yamal</th><th scope="col" style={{color:colors.messi}}>Messi</th>
        </tr></thead>
        <tbody>{moments.map(([name,hit])=>{
          const a=race.yamal.find(p=>p.at<=at && hit(p));
          const b=race.messi.find(p=>p.at<=at && hit(p));
          if(!a && !b && name!=='Debut') return null;
          return <tr key={name} className="border-t border-white/10">
            <th scope="row" className="py-3 pr-1 font-medium">{name}</th>
            <td className="py-3 pr-2"><Marker point={a}/></td>
            <td className="py-3"><Marker point={b}/></td>
          </tr>;
        })}</tbody>
      </table>
    </section>
    {show && <Share race={race} score={score} stat={stat} close={()=>setShow(false)}/>}
  </>;
}
