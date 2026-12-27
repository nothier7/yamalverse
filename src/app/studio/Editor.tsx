'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, Palette, SlidersHorizontal } from 'lucide-react';
import { studioView, type Project, type StudioData } from '../lib/creatorStudio';
import { track } from '../lib/engagement';
import Preview from './Preview';
import Controls from './Controls';
import Design, { looks } from './Design';
import Export from './Export';
import Waitlist from './Waitlist';

const tab='flex min-h-12 flex-1 items-center justify-center gap-2 border-b-2 border-transparent text-sm font-semibold text-slate-400 transition-colors hover:text-white aria-pressed:border-[#a6d6ff] aria-pressed:text-white';

export default function Editor({data,initial}:{data:StudioData;initial:Project}) {
  const [project,setProject]=useState(initial);
  const [design,setDesign]=useState(false);
  const [index,setIndex]=useState(0);
  const [handle,setHandle]=useState('');
  const [waiting,setWaiting]=useState(false);
  const opened=useRef(false);
  const view=useMemo(()=>studioView(data,project),[data,project]);
  const skin=useMemo(()=>index||handle ? {...looks[index],handle:handle?'@'+handle:''} : undefined,[index,handle]);

  useEffect(()=>{
    if (opened.current) return;
    opened.current=true;
    track('studio_open');
  },[]);

  useEffect(()=>{
    if (project===initial || !view) return;
    const timer=window.setTimeout(()=>{
      window.history.replaceState(null,'',view.path);
      track('filter');
    },300);
    return ()=>window.clearTimeout(timer);
  },[initial,project,view]);

  if (!view) return <p role="status">No shared appearances available. <button type="button" className="underline" onClick={()=>setProject({ ...project, team:'all',at:null })}>Reset comparison</button></p>;
  function change(patch:Partial<Project>) {
    setProject(current=>({...current,...patch}));
  }
  return <>
    <div className="grid overflow-hidden rounded-2xl border border-white/15 bg-[#101a32] shadow-lg md:grid-cols-[minmax(0,1fr)_minmax(380px,42%)]">
      <Preview key={view.path} view={view} skin={skin}/>
      <div className="flex min-w-0 flex-col border-t border-white/10 md:border-t-0 md:border-l">
        <div className="flex border-b border-white/10" role="group" aria-label="Editor controls">
          <button className={tab} type="button" aria-pressed={!design} onClick={()=>setDesign(false)}>
            <SlidersHorizontal size={16}/>Comparison
          </button>
          <button className={tab} type="button" aria-pressed={design} onClick={()=>{
            if (!design) track('creator_preview');
            setDesign(true);
          }}><Palette size={16}/>Branding</button>
        </div>
        <div className="grow px-4 py-5 sm:px-6">
          {design ?
            <Design index={index} choose={setIndex} handle={handle} changeHandle={setHandle}/> :
            <Controls view={view} update={change}/>}
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-white/10 px-4 py-1 sm:px-6 md:hidden">
          <span aria-live="polite" className="text-xs font-medium text-slate-200" lang={view.selected.locale}>{view.post.standings}</span>
          <button type="button" className="flex min-h-11 shrink-0 items-center gap-1 text-sm font-semibold text-sky-200" onClick={()=>{
            const target = document.getElementById('race-preview');
            target?.focus({preventScroll:true});
            target?.scrollIntoView({block:'start'});
          }}><ArrowUp size={15}/>Back to preview</button>
        </div>
        <div className="border-t border-white/10 px-4 pt-4 pb-1 sm:px-6">
          <Export key={view.path} view={view} branded={!skin}/>
        </div>
        <button type="button" onClick={()=>{track('waitlist_open');setWaiting(true);}}
          className="group flex w-full items-center justify-between gap-3 border-t border-white/10 bg-[#14203c] px-4 py-4 text-left hover:bg-[#1a294a] sm:px-6">
          <span>
            <span className="block text-sm font-semibold text-[#ffda83]">Join the founding creator waitlist</span>
            <span className="mt-1 block text-xs text-slate-300">Custom branding, saved presets and post-match packs.</span>
          </span>
          <ArrowUpRight size={18} className="shrink-0 text-[#ffda83] transition-transform group-hover:-translate-y-0.5"/>
        </button>
      </div>
    </div>
    {waiting && <Waitlist close={()=>setWaiting(false)}/>}
  </>;
}
