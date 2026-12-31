import { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, Check, Copy, Film, Image as Photo, Link2 } from 'lucide-react';
import { authorizeExport } from './member';
import { raceCanvas, type RacePreview } from '../comparison/raceCanvas';
import { useRaceExport } from '../comparison/useRaceExport';
import type { StudioView } from '../lib/creatorStudio';
import { track } from '../lib/engagement';

const primary='flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#a6d6ff] px-3 text-sm font-bold text-[#0b1831] hover:bg-sky-100 disabled:opacity-60';
const secondary='flex min-h-12 items-center justify-center gap-2 rounded-lg border border-white/20 px-3 text-sm font-semibold text-slate-100 hover:bg-white/10';
const copyButton='inline-flex min-h-10 items-center gap-2 text-[13px] font-semibold text-slate-300 hover:text-white';

export async function poster(view:StudioView,skin?:RacePreview) {
  if (skin?.preview) throw Error('Preview cannot be exported');
  const canvas=document.createElement('canvas');
  canvas.width=1080;
  canvas.height=1920;
  const draw=raceCanvas(canvas,view.film,view.selected.locale,undefined,skin);
  await Promise.all([document.fonts.ready,draw.ready]);
  draw(view.film.duration);
  const blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/png'));
  if (!blob) throw Error('Could not encode PNG');
  return blob;
}

export type ProExport={id:string;skin:RacePreview};
async function savePoster(view:StudioView,pro?:ProExport) {
  if (pro) await authorizeExport(pro.id);
  const blob=await poster(view,pro?.skin);
  const a=document.createElement('a');
  a.download=view.filename+'.png';
  a.href=URL.createObjectURL(blob);
  a.click();
  window.setTimeout(()=>URL.revokeObjectURL(a.href),30000);
  track('export_png');
}

export default function Export({view,branded,pro}:{view:StudioView;branded:boolean;pro?:ProExport}) {
  const {film,selected,filename,post}=view;
  const {job,settings,render,cancel}=useRaceExport(film,selected.locale,filename,pro && {
    skin:pro.skin,authorize:signal=>authorizeExport(pro.id,signal),
  });
  const [failed,setFailed]=useState(false);
  const [copied,setCopied]=useState('');
  const [manual,setManual]=useState('');
  const last=useRef(0);
  useEffect(()=>()=>clearTimeout(last.current),[]);
  async function copy(caption:boolean) {
    const content=caption ? post.caption+'\n'+post.url : post.url;
    try {
      await navigator.clipboard.writeText(content);
      track(caption?'caption_copy':'copy_link');
      setManual('');
      setCopied(caption?'caption':'link');
      clearTimeout(last.current);
      last.current=window.setTimeout(()=>setCopied(''),2200);
    } catch {
      setManual(content);
    }
  }
  if (!view.complete) return <p role="status" className="text-sm leading-6 text-amber-200">Choose a later cutoff or another stat. This selection doesn’t have a recorded result for every player.</p>;
  return <div className="space-y-1">
    {!branded && <p className="pb-2 text-xs leading-5 text-amber-100">Preview only. Free downloads use the Yamalverse design.</p>}
    <div className="grid grid-cols-[1.4fr_1fr] gap-2">
      {job.kind==='encoding' ?
        <button className={primary} type="button" onClick={cancel}>Cancel · {job.percent}%</button>
        : job.kind==='ready' ?
        <a className={primary} download={job.file.name} href={job.url} onClick={()=>track('export_video')}>
          <ArrowDownToLine size={16}/> Save {settings?.extension.toUpperCase()}
        </a> :
        <button className={primary} type="button" onClick={render} disabled={!settings}><Film size={16}/> {job.kind==='failed'?'Retry video':'Create video'}</button>}
      <button className={secondary} type="button" onClick={()=>{
        setFailed(false); void savePoster(view,pro).catch(()=>setFailed(true));
      }}><Photo size={16}/> Save PNG</button>
    </div>
    <div className="flex flex-wrap justify-between gap-x-3">
      <button type="button" className={copyButton} onClick={()=>copy(true)}>{copied==='caption'?<Check size={15}/>:<Copy size={15}/>}{copied==='caption'?'Copied':'Copy caption'}</button>
      <button type="button" className={copyButton} onClick={()=>copy(false)}>{copied==='link'?<Check size={15}/>:<Link2 size={15}/>}{copied==='link'?'Copied':'Copy stats link'}</button>
    </div>
    {manual && <textarea aria-label="Copy manually" readOnly rows={4} className="w-full rounded-lg bg-[#080f22] p-2 text-sm" onFocus={e=>e.target.select()} value={manual}/>}
    <p aria-live="polite" className="text-xs text-slate-300">
      {pro && (failed || job.kind==='failed') ? 'Export failed. Refresh your account access and try again.' : failed ? 'Couldn’t make the PNG. Please try again.' : job.kind==='failed' ? 'Video export failed. Try again or save a PNG.' :
        settings===null ? 'Video encoding isn’t supported in this browser. Save a PNG instead.' :
        job.kind==='encoding' ? 'Creating your '+settings?.extension.toUpperCase()+'…' :
        settings && settings.width < 1080 ? 'Video on this device: '+settings.width+' × '+settings.height : ''}
    </p>
  </div>;
}
