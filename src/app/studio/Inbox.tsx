import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, Film, Inbox as Tray } from 'lucide-react';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { StudioData } from '../lib/creatorStudio';
import type { Drop } from '../lib/studioWorkspace';
import type { ProExport } from './Export';
import { packRequest } from './member';

type Output = {url:string;name:string;video:boolean};
const button='inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#a6d6ff] px-4 text-sm font-bold text-[#0b1831] hover:bg-sky-100 disabled:opacity-50';
const label=(drop:Drop)=>drop.date+' · '+drop.opponent+' · #'+drop.games;

export default function Inbox({drops,data,pro,locale,automatic}:{
  drops:Drop[];data:StudioData;pro:ProExport;locale:SiteLanguage;automatic:boolean;
}) {
  const [match,setMatch]=useState(0);
  const [output,setOutput]=useState<Output|null>(null);
  const [message,setMessage]=useState('');
  const [progress,setProgress]=useState('');
  const active=useRef<AbortController|null>(null);
  const selection=drops.find(d=>d.id===match) ?? drops[0];
  const url=output?.url;
  useEffect(()=>()=>{if (url) URL.revokeObjectURL(url);},[url]);
  useEffect(()=>()=>{active.current?.abort();},[]);
  if (!selection) return <p role="status" className="text-sm text-slate-300">No verified match packs yet.</p>;

  async function build(delivery:boolean) {
    if (active.current) return;
    const task=new AbortController();
    active.current=task;
    setProgress('Checking access…');
    setMessage('');
    const {signal}=task;
    try {
      if (delivery) {
        const result=await packRequest(pro.id,'delivery',selection.id,signal);
        signal.throwIfAborted();
        if (!result) return setMessage('No prepared ZIP for this match and kit. Create one in this browser instead.');
        if (typeof result!=='object' || !('url' in result) || typeof result.url!=='string' ||
          new URL(result.url).origin!==new URL(process.env.NEXT_PUBLIC_SUPABASE_URL!).origin)
          throw Error('Invalid download');
        const link=document.createElement('a');
        link.href=result.url;
        link.referrerPolicy='no-referrer';
        link.download='match-'+selection.id+'.zip';
        link.click();
        return;
      }
      const {renderBundle}=await import('./renderBundle');
      signal.throwIfAborted();
      const {blob,name,video}=await renderBundle({data,pro,selection,locale,signal,update:v=>{
        if (!signal.aborted) setProgress(v);
      }});
      signal.throwIfAborted();
      setOutput({url:URL.createObjectURL(blob),name,video});
    } catch {
      if (!signal.aborted) setMessage('Couldn’t prepare this pack. Refresh Studio to check the latest stats and account access.');
    } finally {
      if (active.current===task) {
        setProgress('');
        active.current=null;
      }
    }
  }

  return <div className="min-w-0">
    <h3 className="flex items-center gap-2 text-base font-semibold"><Tray size={18} className="text-sky-200"/>Match inbox</h3>
    <p className="mt-1 text-sm leading-5 text-slate-300">Goals + assists against Messi, Ronaldo and both. New packs appear after verification.</p>
    <select aria-label="Verified match" className="mt-4 min-h-11 w-full rounded-lg border border-white/15 bg-[#080f22] px-2 text-sm"
      value={selection.id} disabled={!!progress} onChange={e=>{setMatch(Number(e.target.value));setOutput(null);setMessage('');}}>
      {drops.map(d=><option key={d.id} value={d.id}>{label(d)}</option>)}
    </select>
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
      {progress ? <button className={button} onClick={()=>active.current?.abort()}>Cancel · {progress}</button> :
        output ? <a download={output.name} href={output.url} className={button}><ArrowDownToLine size={16}/>Save ZIP</a> :
        <button className={button} onClick={()=>build(false)}><Film size={16}/>Create pack</button>}
      {automatic && !progress && <button className="min-h-11 text-sm font-medium text-sky-200 hover:underline" onClick={()=>build(true)}>Download prepared ZIP · Kit 1</button>}
    </div>
    <p className="mt-2 text-xs leading-5 text-slate-300" role="status">{message || (output?.video===false ?
      'This browser can only export the three PNGs and captions.' : 'Uses the current design and language. Includes three PNGs, captions and videos on supported devices.')}</p>
  </div>;
}
