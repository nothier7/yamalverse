import { useEffect, useState } from 'react';
import { Brush, Trash2 } from 'lucide-react';
import type { StudioData } from '../lib/creatorStudio';
import type { Brand } from '../lib/studioBrand';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { Kit, Workspace, WorkspaceAction } from '../lib/studioWorkspace';
import { workspace } from './member';
import type { ProExport } from './Export';
import Inbox from './Inbox';

const field='min-h-11 min-w-0 rounded-lg border border-white/15 bg-[#080f22] px-2.5 text-sm';
const secondary='inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/20 px-4 text-sm font-semibold text-slate-100 hover:bg-white/10 disabled:opacity-60';
type Props={pro:ProExport;data:StudioData;brand:Brand;locale:SiteLanguage;apply:(kit:Kit)=>void;revision:number;automatic:boolean};

export default function Kits({pro,data,brand,locale,apply,revision,automatic}:Props) {
  const [state,setState]=useState<Workspace|null>(null);
  const [pending,setPending]=useState(false);
  const [status,setStatus]=useState('');
  const [slot,select]=useState(1);
  const [remove,setRemove]=useState(false);
  const [attempt,setAttempt]=useState(0);
  const kit=state?.kits.find(k=>k.slot===slot);
  const {id}=pro;

  useEffect(()=>{
    const request=new AbortController();
    void workspace(id,undefined,request.signal).then(result=>{
      if (!request.signal.aborted) setState(result);
    }).catch(()=>{
      if (!request.signal.aborted) setStatus('Couldn’t load your workspace.');
    });
    return ()=>request.abort();
  },[id,attempt]);

  async function change(action:WorkspaceAction) {
    setPending(true);
    setStatus('');
    try {
      setState(await workspace(id,action));
      setRemove(false);
      setStatus(action.action==='delete'?'Kit removed.':'Kit saved.');
    } catch { setStatus('Couldn’t confirm this change. Refresh before retrying.'); }
    finally { setPending(false); }
  }

  if (!state) return <div role="status" className="mt-4 text-sm">{status || 'Loading your workspace…'} {status &&
    <button className="ml-2 min-h-10 text-sky-200" onClick={()=>{setStatus('');setAttempt(a=>a+1);}}>Retry</button>}
  </div>;

  return <section id="studio-library" aria-label="Creator Pro workspace"
    className="mt-5 grid scroll-mt-20 gap-6 border-t border-white/15 bg-[#101a32] px-4 py-6 sm:px-6 md:grid-cols-2 md:gap-12">
    <div className="min-w-0">
      <h3 className="flex items-center gap-2 text-base font-semibold"><Brush size={17} className="text-sky-200"/>Saved kits</h3>
      <p className="mt-1 text-sm leading-5 text-slate-300">Save your layout, logo, colors and language privately.{automatic?' Kit 1 is used for automatic deliveries.':''}</p>
      <form key={slot+':'+(kit?.name??'')} onSubmit={e=>{
        e.preventDefault();
        const name=String(new FormData(e.currentTarget).get('name')).trim();
        if (!name) return setStatus('Give your kit a name.');
        void change({action:'save',kit:{name,brand,locale,slot}});
      }}>
        <fieldset disabled={pending} className="mt-4 grid min-w-0 grid-cols-[auto_1fr] gap-2">
          <select className={field} aria-label="Kit slot" value={slot}
            onChange={e=>{select(Number(e.target.value));setStatus('');setRemove(false);}}>
            {[1,2,3].map(n=><option key={n} value={n}>Kit {n}{state.kits.some(k=>k.slot===n)?' · Saved':''}</option>)}
          </select>
          <input className={field} aria-label="Kit name" name="name" required maxLength={30} placeholder="Kit name" defaultValue={kit?.name}/>
          <div className="col-span-2 mt-1 flex flex-wrap items-center gap-3">
            <button className={secondary}>{kit?'Replace kit':'Save kit'}</button>
            {kit && <>
              <button className="min-h-11 text-sm font-semibold text-sky-200 hover:underline" type="button"
                onClick={()=>{apply(kit);setStatus('Kit loaded.');setRemove(false);}}>Use kit</button>
              <button type="button" className="ml-auto flex min-h-11 min-w-11 items-center justify-center gap-1 text-sm hover:text-rose-200"
                aria-label={remove?'Confirm removal':'Remove kit'} onClick={()=>remove?change({action:'delete',slot}):setRemove(true)}>
                <Trash2 size={16}/>{remove && 'Remove?'}
              </button>
              {remove && <button type="button" className="text-sm" onClick={()=>setRemove(false)}>Cancel</button>}
            </>}
          </div>
        </fieldset>
      </form>
      <p role="status" className="mt-2 text-xs text-slate-300">{pending?'Saving…':status}</p>
    </div>
    <Inbox key={revision+locale} pro={pro} data={data} drops={state.drops} locale={locale}
      automatic={automatic && state.kits.some(k=>k.slot===1)}/>
  </section>;
}
