'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { track } from '../lib/engagement';
import { comparisonFinding, comparisonPost } from '../lib/comparisonFinding';
import { useFindingShare } from './FindingShare';
import { graphicAction } from '../lib/graphicAction';
import dynamic from 'next/dynamic';
import { Check, ChevronLeft, ChevronRight, Share2, Link2, Pause, Play, ChartBarDecreasing, ChartNoAxesCombined } from 'lucide-react';
import { ageLabel, birthday, buildMatchup, compareAt, per90, selectionQuery,
  type Game, type Metric, type Opponents, type Player, type Score, type Selection, type Track } from '../lib/careerRace';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { copy as translations } from './copy';
import { cutoff, gameCount, labels, names, racePath, teams, raceDate, raceMatch, raceOpponent, rate, shortDate } from '../lib/careerRaceLabels';
import { raceMoments, momentLabel } from '../lib/raceMoments';
import Timeline from './Timeline';
import Portrait from './Portrait';
import { playerStyle } from '../lib/raceGraphic';
import { chartColors as c } from '../lib/chartColors';
import { playbackAt } from '../lib/raceBreakdown';
import CareerBreakdown, { raceCopy } from './CareerBreakdown';
import { videoLabels } from './videoLabels';

const Share = dynamic(()=>import('./Share'));
const RaceVideo = dynamic(()=>import('./RaceVideo'),{ssr:false});
const button='inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/15 px-3 text-sm font-semibold transition-colors';
const switcher='flex rounded-lg bg-[#090e26] p-1';
const option='flex-1 sm:whitespace-nowrap rounded-md px-2 py-2 sm:px-3 text-sm font-medium text-slate-300 transition-colors hover:text-white aria-pressed:bg-[#33416c] aria-pressed:text-white';
const jump = 'min-h-10 rounded-md px-2 text-sm font-semibold text-slate-300 hover:bg-white/10 aria-pressed:bg-blue-400/15 aria-pressed:text-blue-200 sm:px-3';
const step = 'grid size-10 shrink-0 place-items-center rounded-lg border border-white/15 text-slate-200 enabled:hover:bg-white/10 disabled:opacity-40';
const numeric=(n:number|null, locale:SiteLanguage)=>n?.toLocaleString(languageTag[locale])??'—';

function metrics(row:Score['yamal'], locale:SiteLanguage) {
  return [
    ...[row.games,row.minutes,row.goals,row.assists,row.ga].map(value=>numeric(value,locale)),
    ...[row.goals,row.assists,row.ga].map(value=>rate(per90(value,row.minutes),locale)),
  ];
}

function Totals({score,stat,locale}:{score:Score;stat:Metric;locale:SiteLanguage}) {
  const t=translations[locale];
  const players=score.entries.map(({player,line})=>({name:labels[player].name,color:playerStyle[player].color,values:metrics(line,locale)}));
  const columns=players.length===3?[null,...players]:[players[0],null,players[1]];
  const {goals,assists}=names[locale];
  const rows=[t.games,t.minutes,goals,assists,t.ga,goals+' / 90',assists+' / 90',t.ga+' / 90'];
  const highlight={goals:2,assists:3,ga:4}[stat];
  return <table className="w-full table-fixed text-center text-sm tabular-nums">
    <caption className="sr-only">{t.caption}</caption>
    <thead><tr className="text-xs min-[360px]:text-sm sm:text-base">
      {columns.map(column=>column
        ? <th key={column.name} scope="col" className="pb-3" style={{color:column.color}}>{column.name}</th>
        : <th key="stat" scope="col" className="pb-3 text-xs font-medium text-slate-300">{t.stat}</th>)}
    </tr></thead>
    <tbody>
      {rows.map((key,i)=><tr key={key}
        className={'border-t border-white/10 '+(i===highlight?'bg-white/5':'')}>
        {columns.map(column=>column
          ? <td key={column.name} className="py-2 text-sm font-semibold sm:text-base" style={{color:i===highlight?column.color:'white'}}>{column.values[i]}</td>
          : <th key="stat" scope="row" className="text-xs font-medium text-slate-200 [overflow-wrap:anywhere]">{key}</th>)}
      </tr>)}
    </tbody>
  </table>;
}

function Marker({point,locale,player,jumpTo}:{player:Player;point:Track[number];locale:SiteLanguage;jumpTo:(at:number)=>void}) {
  const t=translations[locale];
  const {last,games,age}=point;
  const content=<>
    <span className="font-semibold tabular-nums">{ageLabel(age,locale,player)}</span>
    <span className="block text-xs text-slate-300">{t.game} {games} · {raceDate(last.date,locale)}</span>
    <span className="block text-xs text-slate-300">vs {raceOpponent(last.opponent,locale)}</span>
  </>;
  return <>
    {last.id ? <Link className="hover:underline" href={raceMatch(last.id,locale)}>{content}</Link> : content}
    <button type="button" onClick={()=>jumpTo(point.at)}
      className="inline-flex min-h-10 items-center gap-1 text-left text-xs font-medium text-blue-200 hover:underline">
      <ChartNoAxesCombined size={14} aria-hidden className="hidden sm:block"/>
      {raceCopy[locale].jump}
      <span className="sr-only"> · {labels[player].name} · {t.game} {games}</span>
    </button>
  </>;
}

type ComparisonProps = Opponents & {yamal:Game[]; initial:Selection; locale:SiteLanguage};

export default function Comparison(props:ComparisonProps) {
  const {yamal,rival,initial,locale}=props;
  const t=translations[locale];
  const trio=rival==='both';
  const scopes=teams(locale,rival);
  const [choice,setChoice]=useState(initial);
  const [runFrom,setRunFrom]=useState<number|null>(null);
  const playing=runFrom!==null;
  const heading=useRef<HTMLHeadingElement>(null);
  const [show,setShow]=useState(false);
  const [video,setVideo]=useState(false);
  const [clipboard,setClipboard]=useState<{url:string; status:'copied'|'manual'}>();
  const {mode,team,stat}=choice;
  const race=useMemo(()=>buildMatchup(yamal,props,mode,team),[yamal,props,mode,team]);
  const swings=useMemo(()=>raceMoments(race,stat),[race,stat]);
  const score=compareAt(race,choice.at);
  const {at}=score;
  const studioQuery=selectionQuery({...choice,at});
  studioQuery.set('rival',rival);
  studioQuery.set('locale',locale);
  const view={race,score,stat,locale};
  const finding=comparisonFinding(view,swings);
  const post=comparisonPost(view,finding);
  const {ref, recordOpen}=useFindingShare(!!finding);
  const copy=clipboard?.url===post.url ? clipboard.status : '';
  const age=mode==='age';
  const points=age?[16,17,18,19,20,21,22,23,24].map(birthday):
    race.max<50?[1,5,10,20,30]:[25,50,100,150,200,250,300];
  const title=cutoff(mode,at,locale);
  const limit=race.limitedBy.map(p=>labels[p].name).join(' '+t.and+' ');
  const gap=age?score.yamal.games-score.other.games:
    score.yamal.minutes!==null && score.other.minutes!==null ? score.yamal.minutes-score.other.minutes : null;
  const { min, max }=race;
  useEffect(()=>{
    if(runFrom===null) return;
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    const pause=()=>setRunFrom(null);
    const started=performance.now();
    let previous=runFrom;
    const timer=window.setInterval(()=>{
      const next=playbackAt({min,max},runFrom,performance.now()-started);
      if(next!==previous) {
        setChoice(current=>({...current,at:next}));
        previous=next;
      }
      if(next===max) pause();
    },50);
    motion.addEventListener('change',pause);
    document.addEventListener('visibilitychange',pause);
    return ()=>{
      window.clearInterval(timer);
      motion.removeEventListener('change',pause);
      document.removeEventListener('visibilitychange',pause);
    };
  },[min,max,runFrom]);
  function togglePlayback() {
    if(playing) return setRunFrom(null);
    if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const start=at===max ? min : at;
    setChoice({...choice,at:start});
    setClipboard(undefined);
    setRunFrom(start);
  }
  // Persist the final position, not every frame of a replay or a drag.
  useEffect(()=>{
    if(playing || choice===initial) return;
    const timer=window.setTimeout(()=>{
      const search='?'+selectionQuery(choice);
      if(window.location.search!==search) window.history.replaceState(null,'',search);
      track('compare');
    }, 180);
    return ()=>window.clearTimeout(timer);
  },[choice,initial,playing]);
  function change(next:Partial<Selection>, drag=false) {
    setRunFrom(null);
    const updated={...choice,...next};
    if(updated.mode===mode && updated.team===team && updated.stat===stat &&
        Math.max(race.min,Math.min(race.max,updated.at??race.max))===at) return;
    if(!drag) window.history.replaceState(null,'','?'+selectionQuery(updated));
    setChoice(updated);
    setClipboard(undefined);
  }
  function move(position:number, drag=false) {
    change({at:Math.min(race.max,Math.max(race.min,position))},drag);
  }
  async function copyLink() {
    setRunFrom(null);
    try {
      await navigator.clipboard.writeText(post.url);
      track('copy_link');
      setClipboard({url:post.url,status:'copied'});
    } catch {
      setClipboard({url:post.url,status:'manual'});
    }
  }
  const moments=[
    [t.debut,'games',1],
    [t.firstGoal,'goals',1],
    [t.firstAssist,'assists',1],
    ['10 '+names[locale].goals.toLowerCase(),'goals',10],
    ['10 '+names[locale].assists.toLowerCase(),'assists',10],
    ['25 '+names[locale][stat].toLowerCase(),stat,25],
    ['50 '+t.ga,'ga',50],
    [gameCount(100,locale),'games',100],
    ['100 '+t.ga,'ga',100],
    [gameCount(200,locale),'games',200],
  ] as const;
  return <>
    <nav aria-label={t.compare} className="mb-4 flex flex-wrap gap-1 text-sm font-semibold">
      {(['messi','ronaldo','both'] as const).map(id=>{
        const active=rival===id;
        const text=id==='both'?t.allThree:'vs '+labels[id].name;
        const tab='rounded-lg px-2 py-2 sm:px-3';
        return active
          ? <span key={id} aria-current="page" className={tab+' bg-white/10'} style={{color:id==='both'?playerStyle.yamal.color:playerStyle[id].color}}>{text}</span>
          : <Link key={id} prefetch={false} href={racePath(id,locale)+'?'+selectionQuery(choice)}
              className={tab+' text-slate-300 hover:bg-white/10 hover:text-white'}>{text}</Link>;
      })}
    </nav>
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className={'font-semibold tracking-tight '+(trio?'text-xl min-[380px]:text-2xl sm:text-3xl lg:text-4xl':'text-3xl sm:text-4xl')}>
          {race.series.map(({player},index)=><span key={player}>{index>0?' vs ':''}<span className={trio?'sr-only lg:not-sr-only':'sr-only sm:not-sr-only'}>{labels[player].first} </span>{labels[player].name}</span>)}
        </h1>
        <p className="mt-1.5 text-sm text-slate-300">{t.through} {raceDate(yamal[yamal.length-1].date,locale)}</p>
      </div>
    </header>
    <section onPointerUp={()=>{
      if(!playing && choice!==initial && window.location.search!=='?'+selectionQuery(choice)) {
        window.history.replaceState(null,'','?'+selectionQuery(choice));
      }
    }} className="overflow-hidden rounded-2xl border border-white/10 bg-[#0e1431]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 p-3 sm:px-6 sm:py-4">
        <div className={switcher+' w-full sm:w-auto'}>
          <button className={option} aria-pressed={age} onClick={()=>!age && change({mode:'age',at:null})}>{t.age}</button>
          <button className={option} aria-pressed={!age} onClick={()=>age && change({mode:'games',at:null})}>{t.appearances}</button>
        </div>
        <div className={switcher+' w-full sm:w-auto'}>
          {(['ga','goals','assists'] as const).map(k=><button className={option} key={k} aria-pressed={stat===k}
            onClick={()=>change({stat:k})}>{k==='ga'?t.ga:names[locale][k]}</button>)}
        </div>
        <select aria-label={t.teams} className="min-h-10 w-full rounded-lg border border-white/15 bg-[#171e40] scheme-dark px-3 text-sm font-medium sm:w-auto"
          value={team} onChange={e=>change({team:e.target.value==='club'?'club':e.target.value==='international'?'international':'all',at:at===race.max?null:at})}>
          {Object.entries(scopes).map(([id,label])=><option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      <div className="grid lg:grid-cols-[minmax(0,1fr)_375px]">
        <div className="min-w-0 px-3 py-5 sm:px-6" style={{backgroundColor:c.sheet,color:c.title}}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-white/10 pb-3">
            <div>
              <h2 ref={heading} tabIndex={-1} className="scroll-mt-28 text-xl font-bold tracking-tight tabular-nums sm:text-2xl" aria-live={playing?'off':'polite'}>{title}</h2>
              <p className="text-sm font-semibold text-slate-300">{names[locale][stat]}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" aria-haspopup="dialog" className={button+' bg-[#bcdcff] text-[#0c152d] hover:bg-white'}
                onClick={()=>{setRunFrom(null); setVideo(true); track('preview');}}>
                <ChartBarDecreasing aria-hidden size={17}/>{videoLabels[locale].title}
              </button>
              <button type="button" aria-live="polite" className={button+' hover:bg-white/10'} onClick={copyLink}>
                {copy==='copied'?<Check size={16}/>:<Link2 size={16}/>}{copy==='copied'?t.copied:t.copy}
              </button>
            </div>
            {copy==='manual' && <input readOnly autoFocus aria-label={t.copy} value={post.url}
              onFocus={e=>e.currentTarget.select()} className="min-h-11 w-full rounded-lg border border-white/20 px-3 text-sm"/>}
          </div>
          <div className={'mb-3 grid '+(trio?'grid-cols-3 gap-1 text-center':'grid-cols-2 gap-3')}>
            {score.entries.map(({player,line})=><div key={player} className="min-w-0 first:text-left last:text-right">
              <Portrait player={player} size={56} className="mb-2 inline-block size-11 sm:size-14"/>
              <p style={{color:playerStyle[player].color}} className="text-xs font-bold min-[380px]:text-sm sm:text-base">
                <svg width="24" height="8" viewBox="0 0 24 8" aria-hidden="true" className="mr-1 inline-block w-4 align-middle sm:mr-2 sm:w-6">
                  <path d="M1.5 4H23" strokeLinecap="round" stroke="currentColor" strokeWidth="3" strokeDasharray={playerStyle[player].dash}/>
                </svg>
                <span className={trio?'max-sm:sr-only':'max-[400px]:sr-only'}>{labels[player].first} </span>{labels[player].name}
              </p>
              <p className="my-1 text-3xl font-bold tracking-tight tabular-nums sm:text-4xl" style={{color:playerStyle[player].color}}>
                {numeric(line[stat],locale)}
              </p>
              <p className="text-xs tabular-nums text-slate-300 sm:text-sm">
                {age?gameCount(line.games,locale):line.age===undefined?'—':ageLabel(line.age,locale,player)}
                {line.date && <time className="block" dateTime={line.date}>{shortDate(line.date,locale)}</time>}
              </p>
            </div>)}
          </div>
          <Timeline locale={locale} race={race} score={score} stat={stat} onChange={position=>move(position,true)}/>
          <div className="mt-1 flex items-center gap-2 border-t border-white/10 pt-3 sm:gap-3">
            {max>min && <button type="button" onClick={togglePlayback}
              className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#bcdcff] px-3 text-sm font-semibold text-[#0c152d] hover:bg-white motion-reduce:hidden">
              {playing?<Pause size={16} fill="currentColor" aria-hidden/>:<Play size={16} fill="currentColor" aria-hidden/>}
              <span className="max-sm:sr-only">{playing?raceCopy[locale].pause:raceCopy[locale].play}</span>
            </button>}
            <button className={step} disabled={at<=race.min} aria-label={age?t.prevDay:t.prevGame} onClick={()=>move(at-1)}><ChevronLeft size={16}/></button>
            <input type="range" aria-label={age?t.days:t.count} aria-valuetext={title} onPointerDown={()=>setRunFrom(null)}
              className="h-10 w-full min-w-0 cursor-pointer scheme-dark" style={{accentColor:c.focus}} min={race.min} max={race.max} value={at} onChange={e=>move(e.target.valueAsNumber,true)}/>
            <button className={step} disabled={at>=race.max} aria-label={age?t.nextDay:t.nextGame} onClick={()=>move(at+1)}><ChevronRight size={16}/></button>
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-1">
            {points.filter(n=>n<race.max).map(n=><button key={n} className={jump} aria-pressed={at===n}
              onClick={()=>move(n)}>{age?(locale==='en'?ageLabel(n).split(' ')[0]:ageLabel(n,locale)):n}</button>)}
            <button className={jump} aria-pressed={at===race.max} onClick={()=>move(race.max)}>{t.latest}</button>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/15 pt-3">
            {finding && <div className="min-w-0 flex-[1_1_15rem] text-sm leading-6 tabular-nums">
              <p className="font-semibold text-white">{finding.headline}</p>
              <p className="text-slate-300">{finding.detail}
                {finding.story && <Link href={finding.story.href} prefetch={false} data-milestone-story
                  className="ml-2 inline-block font-medium text-[#bcdcff] hover:underline">{finding.story.label} →</Link>}
              </p>
            </div>}
            <div className="flex flex-col items-start gap-1 sm:items-center">
              <button ref={ref} type="button" aria-haspopup="dialog"
                className={button+' bg-[#bcdcff] text-[#0c152d] hover:bg-white'}
                onClick={()=>{setRunFrom(null); recordOpen(); setShow(true);}}>
                <Share2 size={16} aria-hidden/>{finding?.action ?? t.share}
              </button>
              <a href={'/studio?graphic=comparison&'+studioQuery} hrefLang="en" rel="nofollow"
                className="inline-flex min-h-9 items-center text-sm text-teal-200 hover:underline">{graphicAction[locale]} ↗</a>
              <a href={'/studio?'+studioQuery} hrefLang="en"
                className="inline-flex min-h-8 items-center rounded-sm text-sm text-[#bcdcff] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2">
                {t.studio}
              </a>
            </div>
          </div>
        </div>
        <aside className="border-t border-white/10 bg-[#111937] p-4 sm:p-6 lg:border-l lg:border-t-0">
          <Totals locale={locale} score={score} stat={stat}/>
          {!trio && gap!==null && gap!==0 && <p className="mt-4 text-sm leading-6 text-slate-200">
            {age?t.ageGap:t.gamesGap}, {gap>0?'Yamal':labels[rival].name} {t.played} <strong className="text-white">
              {numeric(Math.abs(gap),locale)} {locale==='en'?t.more+' ':''}
              {age?t.game.toLowerCase():t.minute}{Math.abs(gap)===1?'':'s'}{locale!=='en'?' '+t.more:''}
            </strong> {t.than} {gap>0?labels[rival].name:'Yamal'}.
          </p>}
          <h3 className="mt-5 border-t border-white/10 pt-4 text-sm font-semibold">{t.last}</h3>
          {score.entries.map(({player,line:{last}})=>{
            const line=last?'vs '+raceOpponent(last.opponent,locale)+' · '+raceDate(last.date,locale)
              :t.none;
            return <p key={player} className="mt-2 grid grid-cols-[62px_1fr] text-xs leading-5 text-slate-200">
              <span className="font-medium" style={{color:playerStyle[player].color}}>{labels[player].name}</span>
              {last?.id?<Link href={raceMatch(last.id,locale)} className="hover:underline">{line} ↗</Link>:line}
            </p>;
          })}
          {swings.length > 0 && (
            <div className="mt-5 border-t border-white/10 pt-4">
              <h3 className="mb-1 text-sm font-semibold">{t.milestones} · {names[locale][stat]}</h3>
              {swings.slice(0,3).map(m => (
                <button key={m.at+'-'+m.rival} type="button" aria-pressed={m.at===at} onClick={()=>move(m.at)}
                  className="flex min-h-11 w-full flex-wrap items-center justify-between gap-x-2 rounded-md py-2 text-left text-xs font-medium text-slate-200 hover:bg-white/5 aria-pressed:text-blue-300">
                  {momentLabel(m, locale)}
                  <span className="inline-flex items-center gap-1 tabular-nums">{age?ageLabel(m.at,locale):gameCount(m.at,locale)}<ChevronRight size={14} aria-hidden/></span>
                </button>
              ))}
            </div>
          )}
        </aside>
      </div>
    </section>
    <p className="mt-3 text-xs leading-5 text-slate-300">
      {age?t.ageNote:t.gamesNote} {at<race.max?t.faded+' ':''}
      {race.limited?t.limited.replace('#',limit)+' ':''}
      {locale==='en' ? <Link href="/methodology#assists" className="underline">{t.opta}.</Link>
        : <a href={locale==='es'?'#asistencias':'#assists'} className="underline">
          {locale==='es'?'Las asistencias siguen el criterio de Opta':t.opta}.
        </a>}
    </p>
    <CareerBreakdown {...view}/>
    <section className="mt-8">
      <h2 className="text-xl font-semibold">{t.milestones}</h2>
      <p className="my-2 text-sm text-slate-300">{scopes[team]} · {t.until}</p>
      <table className={'w-full table-fixed text-left text-xs [overflow-wrap:anywhere] sm:text-sm '+(trio?'max-sm:[&_tr]:grid max-sm:[&_tr]:grid-cols-3 max-sm:[&_tr]:gap-x-2':'')}>
        <thead><tr>
          <th scope="col" className={'w-1/4 py-3 font-medium text-slate-300 '+(trio?'max-sm:sr-only':'')}>{t.milestone}</th>
          {race.series.map(({player})=><th key={player} scope="col" className="py-3" style={{color:playerStyle[player].color}}>{labels[player].name}</th>)}
        </tr></thead>
        <tbody>{moments.map(([name,metric,target])=>{
          const marks=score.entries.map(({player,points,line})=>({
            player,missing:line[metric]===null,
            point:points.find(p=>p.at<=at && (p[metric]??0)>=target),
          }));
          if(name!==t.debut && !marks.some(mark=>mark.point)) return null;
          return <tr key={name} className="border-t border-white/10">
            <th scope="row" className={'py-3 pr-1 font-medium '+(trio?'max-sm:col-span-3 max-sm:pb-0 max-sm:text-slate-300':'')}>{name}</th>
            {marks.map(({player,point,missing})=><td key={player} className="py-3 sm:pr-2">
              {point ? <Marker locale={locale} player={player} point={point} jumpTo={position=>{
                change({at:position,stat:metric==='games'?stat:metric});
                heading.current?.focus({preventScroll:true});
                heading.current?.scrollIntoView({block:'start'});
              }}/> : <span className="text-slate-400">{missing?t.missing:t.pending}</span>}
            </td>)}
          </tr>;
        })}</tbody>
      </table>
    </section>
    {show && <Share key={post.url} {...view} post={post} close={()=>setShow(false)}/>}
    {video && <RaceVideo key={post.url} {...view} close={()=>setVideo(false)}/>}
  </>;
}
