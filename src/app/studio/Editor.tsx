'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUp, ArrowUpRight, Palette, SlidersHorizontal } from 'lucide-react';
import { readProject, studioView, type Project, type StudioData } from '../lib/creatorStudio';
import { SharedLink, useSharedSearch } from '../components/SharedLink';
import { track } from '../lib/engagement';
import Preview from './Preview';
import Controls from './Controls';
import { autoPacing } from '../lib/barRace';
import RaceTiming from './RaceTiming';
import Design, { useBrandSkin } from './Design';
import Export from './Export';
import dynamic from 'next/dynamic';
import { defaultBrand, type Brand } from '../lib/studioBrand';
import { useAccount, type Account as Profile } from './member';

const Account=dynamic(()=>import('./Account'));
const Kits=dynamic(()=>import('./Kits'));
const Waitlist=dynamic(()=>import('./Waitlist'));

const tab='flex min-h-12 flex-1 items-center justify-center gap-2 border-b-2 border-transparent text-sm font-semibold text-slate-400 transition-colors hover:text-white aria-pressed:border-[#a6d6ff] aria-pressed:text-white';

type Props={data:StudioData;initial:Project;enabled:boolean;automatic:boolean};

export function SharedEditor({ data }: { data: StudioData }) {
  const search = useSharedSearch();
  const initial = useMemo(() => search === null ? null :
    readProject(Object.fromEntries(new URLSearchParams(search))), [search]);
  return initial ? <Editor data={data} initial={initial} enabled={false} automatic={false}/>
    : <SharedLink kind="studio" locale="en" path="/studio"/>;
}

export default function Editor(props:Props) {
  const opened=useRef(false);
  useEffect(()=>{
    if (opened.current) return;
    opened.current=true;
    track('studio_open');
  },[]);
  const {account,refresh}=useAccount(props.enabled);
  const [panel,show]=useState<'account'|'waitlist'|null>(null);
  const user=account.kind==='member'?account.id+':'+account.pro:'guest';
  const waitlist=()=>{track('waitlist_open');show('waitlist');};
  return <>
    <Workspace key={user} {...props} account={account} open={()=>show('account')} join={waitlist}/>
    {panel==='account' && <Account account={account} enabled={props.enabled} close={()=>show(null)} join={waitlist} refresh={refresh}/>}
    {panel==='waitlist' && <Waitlist close={()=>show(null)}/>}
  </>;
}

function Workspace({data,initial,enabled,automatic,account,open,join}:Props & {account:Profile;open:()=>void;join:()=>void}) {
  const [project,setProject]=useState(initial);
  const [design,setDesign]=useState(false);
  const [brand,setBrand]=useState(defaultBrand);
  const [revision,increment]=useState(0);
  const paid=account.kind==='member' && account.pro;
  const {skin,loading,error}=useBrandSkin(brand,paid);
  const pro=paid && skin && !skin.preview && !loading && !error ? {skin,id:account.id} : undefined;
  function apply(next:Brand) {
    setBrand(next);
    increment(n=>n+1);
  }
  const [pace,setPace]=useState(autoPacing);
  const timing=paid ? pace : autoPacing;
  const view=useMemo(()=>studioView(data,project,timing),[data,project,timing]);
  const renderKey=view?.path+':'+timing[project.mode==='age'?'months':'games']+':'+timing.seconds;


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
      <Preview key={renderKey} view={view} skin={skin}/>
      <div className="flex min-w-0 flex-col border-t border-white/10 md:border-t-0 md:border-l">
        <div className="flex border-b border-white/10" role="group" aria-label="Editor controls">
          <button className={tab} type="button" aria-pressed={!design} onClick={()=>setDesign(false)}>
            <SlidersHorizontal size={16}/>Comparison
          </button>
          <button className={tab} type="button" aria-pressed={design} onClick={()=>{
            if (!design && !paid) track('creator_preview');
            setDesign(true);
          }}><Palette size={16}/>Branding</button>
        </div>
        <div className="grow px-4 py-5 sm:px-6">
          {design ?
            <Design brand={brand} onChange={apply} pro={paid}/> :
            <>
              <Controls view={view} update={change}/>
              <RaceTiming view={view} pace={timing} change={paid?setPace:undefined}/>
            </>}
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
          {paid && !pro ? <p role="status" className="pb-4 text-sm">{loading?'Loading logo…':'Couldn’t prepare your design. Remove the logo or reset the design.'}</p> :
            <Export key={renderKey+(pro?'pro'+revision:'free')} view={view} branded={!!pro || !skin} pro={pro}/>}
        </div>
        <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#14203c] px-4 py-2.5 sm:px-6">
          <button type="button" onClick={open} className="flex min-h-11 items-center gap-2 text-left text-sm font-semibold text-[#ffda83] hover:underline">
            {paid?'Creator Pro · Account':account.kind==='offline'?'Check account':account.kind==='member'?'Upgrade · Creator Pro':enabled?'Sign in · Creator Pro':'Explore Creator Pro'}
            <ArrowUpRight size={16}/>
          </button>
          {pro ? <a href="#studio-library" className="py-3 text-sm text-sky-200 hover:underline">Kits & packs</a> :
            !enabled && <button type="button" className="min-h-11 text-sm font-medium text-sky-200 hover:underline" onClick={join}>Join waitlist</button>}
        </div>
      </div>
    </div>
    {pro && <Kits pro={pro} data={data} locale={view.selected.locale} automatic={automatic} brand={brand} revision={revision}
      apply={kit=>{apply(kit.brand);change({locale:kit.locale});setDesign(true);document.getElementById('race-preview')?.scrollIntoView();}}/>}
  </>;
}
