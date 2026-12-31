'use client';

import { useEffect, useRef, useState } from 'react';
import type { RaceFilm } from './racePresentation';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { RacePreview } from './raceCanvas';
import type { VideoSettings } from './encodeRace';

type Job = {kind:'idle'} | {kind:'encoding'; percent:number} | {kind:'ready'; file:File; url:string} | {kind:'failed'};

// The browser's codec support is shared across project edits and previews.
let capability: Promise<VideoSettings | null> | undefined;

// Key the owning component by the project so a change cancels the previous render.
export function useRaceExport(film: RaceFilm, locale: SiteLanguage, slug: string, pro?:{skin?:RacePreview;authorize:(signal:AbortSignal)=>Promise<void>}) {
  const active=useRef<AbortController | null>(null);
  const [settings,setSettings]=useState<VideoSettings | null>();
  const [job,setJob]=useState<Job>({kind:'idle'});
  const url=job.kind==='ready'?job.url:null;

  useEffect(()=>{
    let closed=false;
    capability ??= import('./encodeRace').then(m=>m.videoSettings());
    capability.then(v=>{
      if(!closed) setSettings(v);
    }).catch(()=>{ capability=undefined; if(!closed) setSettings(null); });
    return ()=>{
      closed=true;
      active.current?.abort();
    };
  },[]);
  useEffect(()=>()=>{if(url) URL.revokeObjectURL(url);},[url]);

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
    setJob({kind:'encoding',percent:0});
    try{
      if(film.custom && !pro) throw Error('Creator Pro required');
      if (pro) await pro.authorize(signal);
      signal.throwIfAborted();
      const {encodeRace}=await import('./encodeRace');
      const blob=await encodeRace({film,locale,settings,signal,skin:pro?.skin,notify:percent=>{
        if(!signal.aborted) setJob({kind:'encoding',percent});
      }});
      if(signal.aborted) return;
      const file=new File([blob],slug+'.'+settings.extension,{type:blob.type});
      setJob({kind:'ready',file,url:URL.createObjectURL(file)});
    } catch {
      if(!signal.aborted) setJob({kind:'failed'});
    } finally {
      if(active.current===session) active.current=null;
    }
  }

  return { settings, job, render, cancel };
}
