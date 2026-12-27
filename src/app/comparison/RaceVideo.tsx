'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Pause, Play, Share2, X } from 'lucide-react';
import { barRace } from '../lib/barRace';
import { cutoff, labels, names, racePath } from '../lib/careerRaceLabels';
import { track } from '../lib/engagement';
import { raceCanvas } from './raceCanvas';
import { raceCopy } from './CareerBreakdown';
import type { ChartProps } from './Timeline';
import type { VideoSettings } from './encodeRace';
import { videoLabels } from './videoLabels';

const control='inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold';
type Job = {kind:'idle'} | {kind:'encoding'; percent:number} | {kind:'ready'; file:File; url:string} | {kind:'failed'};

export default function RaceVideo({race,stat,score,locale,close}: ChartProps & {close:()=>void}){
  const dialog=useRef<HTMLDialogElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const seek=useRef<HTMLInputElement>(null);
  const renderer=useRef<ReturnType<typeof raceCanvas> | null>(null);
  const time=useRef(0);
  const active=useRef<AbortController | null>(null);
  const [playing,setPlaying]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [settings,setSettings]=useState<VideoSettings | null>();
  const [job,setJob]=useState<Job>({kind:'idle'});
  const {at}=score;
  const film=useMemo(()=>barRace({race,stat,at}),[race,stat,at]);
  const t=videoLabels[locale];
  const url=job.kind==='ready'?job.url:null;
  const label=names[locale][stat]+' · '+cutoff(race.mode,at,locale);
  const finalResult=score.entries.map(e=>labels[e.player].name+': '+(e.line[stat]??'—')).join(', ');

  useEffect(()=>{
    const node=dialog.current;
    const body=document.body;
    const prev=body.style.overflow;
    body.style.overflow='hidden';
    node?.showModal();
    let closed=false;
    import('./encodeRace').then(m=>m.videoSettings()).then(v=>{
      if(!closed) setSettings(v);
    }).catch(()=>{ if(!closed) setSettings(null); });
    const pause=()=>setPlaying(false);
    const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
    document.addEventListener('visibilitychange',pause);
    motion.addEventListener('change',pause);
    return ()=>{
      closed=true;
      document.removeEventListener('visibilitychange',pause);
      motion.removeEventListener('change',pause);
      active.current?.abort();
      node?.close();
      body.style.overflow=prev;
    };
  },[]);

  useEffect(()=>()=>{if(url) URL.revokeObjectURL(url);},[url]);

  useEffect(()=>{
    const element=canvas.current;
    if(!element) return;
    const draw=raceCanvas(element,film,locale);
    renderer.current=draw;
    draw(time.current);
    let id=0;
    const from=time.current;
    const start=performance.now();
    function tick(now:number){
      time.current=Math.min(film.duration,from+Math.max(0,now-start)/1000);
      draw(time.current);
      if(seek.current) seek.current.value=String(time.current);
      if(time.current>=film.duration) setPlaying(false);
      else id=requestAnimationFrame(tick);
    }
    if(playing) id=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(id);
  },[film,playing,locale]);

  function cancel(){
    active.current?.abort();
    active.current=null;
    setJob({kind:'idle'});
  }

  async function render(){
    if(!settings || active.current) return;
    const session=new AbortController();
    const {signal}=session;
    active.current=session;
    setPlaying(false);
    setJob({kind:'encoding',percent:0});
    try{
      const {encodeRace}=await import('./encodeRace');
      const blob=await encodeRace({film,locale,settings,signal,notify:percent=>{
        if(!signal.aborted) setJob({kind:'encoding',percent});
      }});
      if(signal.aborted) return;
      const slug=[racePath(race.rival,'en').slice(1),race.mode,at,race.team,stat,locale].join('-');
      const file=new File([blob],slug+'.'+settings.extension,{type:blob.type});
      setJob({kind:'ready',file,url:URL.createObjectURL(file)});
    } catch {
      if(!signal.aborted) setJob({kind:'failed'});
    } finally {
      if(active.current===session) active.current=null;
    }
  }

  async function share(file:File){
    try{
      await navigator.share({files:[file],title:label});
      track('share');
    }catch{ /* Cancellation leaves the download available. */ }
  }
  const watch=playing?raceCopy[locale].pause:raceCopy[locale].play;
  return <dialog ref={dialog} onCancel={close} aria-label={t.title}
    className="fixed inset-0 m-auto max-h-[96dvh] w-[min(94vw,26rem)] overflow-y-auto rounded-2xl border border-white/15 bg-[#090f24] text-white shadow-2xl backdrop:bg-black/80">
    <div className="flex items-center justify-between pl-4 pr-1">
      <h2 className="font-semibold">{t.title}</h2>
      <button type="button" onClick={close} aria-label={t.close} className={control+' hover:bg-white/10'}><X size={18}/></button>
    </div>
    <canvas ref={canvas} width={720} height={1280} role="img" aria-label={label+' · '+finalResult}
      className="mx-auto aspect-[9/16] w-auto max-w-full rounded-lg" style={{height:'min(66dvh, 155vw, 41rem)'}} />
    <div className="px-4 pb-4">
      <div className="flex items-center gap-2 py-1">
        <button type="button" aria-label={watch} onClick={()=>{
          if(time.current>=film.duration) time.current=0;
          setPlaying(!playing);
        }} className="grid size-11 shrink-0 place-items-center rounded-lg hover:bg-white/10">
          {playing?<Pause size={18}/>:<Play size={18}/>}
        </button>
        <input ref={seek} aria-label={t.title} type="range" min={0} step="any" max={film.duration} defaultValue={0}
          className="h-11 w-full min-w-0 cursor-pointer accent-[#76b4ff]" onInput={e=>{
            setPlaying(false);
            time.current=e.currentTarget.valueAsNumber;
            renderer.current?.(time.current);
          }}/>
        <span className="shrink-0 text-sm tabular-nums text-slate-300">{Math.ceil(film.duration)} s</span>
      </div>
      {job.kind==='encoding' ? <div className="flex items-center justify-between gap-2">
        <span role="status" className="text-sm tabular-nums">{t.rendering} {job.percent}%</span>
        <button className={control+' border border-white/30'} onClick={cancel}>{t.cancel}</button>
      </div> : job.kind==='ready' ? <div className="flex gap-2">
        <a download={job.file.name} href={job.url} onClick={()=>track('download')}
          className={control+' flex-1 bg-[#bcdcff] text-[#0c152d] hover:bg-white'}>
          <Download size={17}/>{t.save} {settings?.extension.toUpperCase()}
        </a>
        {navigator.canShare?.({files:[job.file]}) &&
          <button className={control+' border border-white/20'} aria-label={t.share} onClick={()=>share(job.file)}><Share2 size={18}/></button>}
      </div> : settings===null ? <p role="status" className="text-sm text-slate-300">{t.unsupported}</p>
      : <>
        <button type="button" onClick={render} disabled={!settings}
          className={control+' w-full bg-[#bcdcff] text-[#0c152d] hover:bg-white disabled:opacity-60'}>
          {t.export} {settings && ' · '+settings.extension.toUpperCase()}
        </button>
        {job.kind==='failed'&&<p role="alert" className="mt-2 text-sm text-rose-200">{t.failed}</p>}
      </>}
    </div>
  </dialog>;
}
