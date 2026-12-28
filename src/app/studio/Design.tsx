import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, RotateCcw, Upload, X } from 'lucide-react';
import type { RacePreview } from '../comparison/raceCanvas';
import { labels } from '../lib/careerRaceLabels';
import {
  brandSkin, defaultBrand, isDefaultBrand, isLogo, logoLimit, logoSize, palettes, players, templates, type Brand,
} from '../lib/studioBrand';

const paletteIds: Brand['palette'][] = ['yamalverse','floodlights','extra-time'];
const templateIds: Brand['template'][] = ['classic','broadcast','editorial'];
const legend = 'mb-2 text-sm font-medium text-slate-300';
const field = 'flex min-h-11 items-center rounded-lg border border-white/15 bg-[#080f22] focus-within:border-sky-300';

async function makeLogo(file: File) {
  if (file.size>4*1024*1024) throw Error('Choose a logo smaller than 4 MB.');
  const header = String.fromCharCode(...new Uint8Array(await file.slice(0,12).arrayBuffer()));
  const raster = (file.type==='image/png' && header.startsWith('\x89PNG\r\n\x1a\n')) ||
    (file.type==='image/jpeg' && header.startsWith('\xff\xd8\xff')) ||
    (file.type==='image/webp' && header.startsWith('RIFF') && header.endsWith('WEBP'));
  if (!raster) throw Error('Choose a PNG, JPEG or WebP image.');

  const bitmap = await createImageBitmap(file);
  try {
    const canvas = document.createElement('canvas');
    for (const size of [logoSize, 96]) {
      const scale = Math.min(1,size/Math.max(bitmap.width,bitmap.height));
      canvas.width = Math.max(1,Math.round(bitmap.width*scale));
      canvas.height = Math.max(1,Math.round(bitmap.height*scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) break;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const png = canvas.toDataURL('image/png');
      if (png.length<=logoLimit && isLogo(png)) return png;
    }
    throw Error('Could not resize this logo. Try a smaller image.');
  } finally {
    bitmap.close();
  }
}

export function useBrandSkin(brand: Brand, pro: boolean) {
  const {logo} = brand;
  const valid = useMemo(()=>logo===null || isLogo(logo),[logo]);
  const [decoded,setDecoded] = useState<{src:string; image:HTMLImageElement|null} | null>(null);
  useEffect(()=>{
    if (!logo || !valid) return;
    let active = true;
    const image = new Image();
    image.src = logo;
    void image.decode().then(
      ()=>{ if (active) setDecoded({src:logo,image}); },
      ()=>{ if (active) setDecoded({src:logo,image:null}); },
    );
    return ()=>{ active=false; };
  },[logo,valid]);

  const current = decoded?.src===logo ? decoded : null;
  const skin = useMemo<RacePreview|undefined>(()=>brandSkin({brand,pro,logo:current?.image ?? null}),[brand,pro,current]);
  return {skin, loading:!!logo && valid && !current, error:!valid || current?.image===null};
}

type Props = {brand:Brand; onChange:(brand:Brand)=>void; pro:boolean; graphic?: boolean};

export default function Design({brand,onChange,pro,graphic=false}:Props) {
  const colorName = (player: typeof players[number]) => graphic
    ? {yamal:'Accent', messi:'Detail', ronaldo:'Trim'}[player] : labels[player].name;
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const version = useRef(0);
  useEffect(()=>()=>{ version.current++; },[brand]);

  async function upload(file:File) {
    const token = ++version.current;
    setError('');
    setBusy(true);
    try {
      const logo = await makeLogo(file);
      if (token===version.current) onChange({...brand,logo});
    } catch (cause) {
      if (token===version.current) setError(cause instanceof Error && !(cause instanceof DOMException)
        ? cause.message : 'Could not read the logo. Try a different image.');
    } finally {
      setBusy(false);
    }
  }

  return <fieldset disabled={busy} aria-label="Brand kit" className="grid min-w-0 gap-4">
    <fieldset>
      <legend className={legend}>Layout</legend>
      <div className="flex rounded-lg bg-[#080f22] p-1">
        {templateIds.map(template=><button type="button" key={template}
          aria-pressed={brand.template===template} onClick={()=>onChange({...brand,template})}
          className="min-h-10 flex-1 rounded-md px-1 text-[13px] font-medium text-slate-300 transition-colors hover:text-white aria-pressed:bg-[#293a5a] aria-pressed:text-white motion-reduce:transition-none sm:text-sm">
          {templates[template]}
        </button>)}
      </div>
    </fieldset>
    <fieldset>
      <legend className={legend}>Color palette</legend>
      <div className="grid grid-cols-3 gap-2">
        {paletteIds.map(palette=>{
          const look = palettes[palette];
          const selected = brand.palette===palette;
          return <button type="button" key={palette} aria-pressed={selected}
            onClick={()=>onChange({...brand,palette,colors:look.colors})}
            className="group flex flex-col gap-1.5 text-left text-xs font-medium text-slate-300 hover:text-white aria-pressed:text-white">
            <span className="relative flex w-full flex-col gap-1.5 rounded-lg border border-white/15 p-3 transition-colors group-hover:border-white/50 group-aria-pressed:border-sky-300 group-aria-pressed:ring-1 group-aria-pressed:ring-sky-300 motion-reduce:transition-none"
              style={{backgroundColor:look.sheet}}>
              {players.map((player,i)=><span key={player} className="h-1.5 rounded-[2px]"
                style={{backgroundColor:look.colors[player],width:(74-i*17)+'%'}}/>)}
              {selected && <Check size={14} aria-hidden="true" className="absolute right-2 bottom-2 text-sky-200"/>}
            </span>
            {look.name}
          </button>;
        })}
      </div>
    </fieldset>
    <fieldset>
      <legend className={legend}>{graphic ? 'Header colors' : 'Bar colors'}</legend>
      <div className="grid grid-cols-3 gap-2">
        {players.map(player=><label key={player} className={field+' relative justify-center gap-1.5 text-xs font-medium text-slate-100 hover:border-white/40 sm:text-[13px]'}>
          <span className="size-4 rounded-full border border-white/30" style={{backgroundColor:brand.colors[player]}}/>
          {colorName(player)}
          <input type="color" aria-label={colorName(player)+(graphic ? ' color' : ' bar color')} value={brand.colors[player]}
            onChange={e=>onChange({...brand,colors:{...brand.colors,[player]:e.target.value}})}
            className="absolute inset-0 size-full cursor-pointer opacity-0"/>
        </label>)}
      </div>
    </fieldset>
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5">
      <label className="min-w-0">
        <span className={legend+' block'}>Your handle</span>
        <span className={field+' px-2.5 text-sm text-slate-300'}>
          @<input aria-label="Your handle" maxLength={18} autoCapitalize="none" spellCheck={false} autoComplete="off" placeholder="yourpage" value={brand.handle}
            onChange={e=>onChange({...brand,handle:e.target.value.replace(/[^a-z0-9_.]/gi,'')})}
            className="min-w-0 flex-1 pl-1 text-base text-white outline-none placeholder:text-slate-500"/>
        </span>
      </label>
      <div>
        <span className={legend+' block'}>Logo</span>
        <div className="flex">
          <label className={field+' relative gap-2 px-3 text-[13px] font-semibold text-sky-200 hover:border-white/40'}>
            <Upload size={14} aria-hidden="true"/>
            {busy?'Resizing…':brand.logo?'Replace':'Add logo'}
            <input type="file" accept="image/png,image/jpeg,image/webp" aria-label={brand.logo?'Replace logo':'Add logo'}
              className="absolute inset-0 size-full cursor-pointer opacity-0" onChange={event=>{
                const file=event.target.files?.[0];
                event.target.value='';
                if (file) void upload(file);
              }}/>
          </label>
          {brand.logo && <button type="button" aria-label="Remove logo" onClick={()=>{setError(''); onChange({...brand,logo:null});}}
            className="grid w-9 place-items-center text-slate-300 hover:text-white"><X size={16}/></button>}
        </div>
      </div>
      <p className="col-span-2 text-xs text-slate-400">PNG, JPEG or WebP · Up to 4 MB</p>
      {error && <p role="alert" className="col-span-2 text-sm text-amber-200">{error}</p>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-x-2 text-xs">
      <span className={pro?'text-slate-300':'text-amber-200'}>{pro?'No watermark':'Custom exports require Pro'}</span>
      <button type="button" disabled={isDefaultBrand(brand) && !error} onClick={()=>{setError(''); onChange(defaultBrand);}}
        className="inline-flex min-h-10 items-center gap-1.5 font-semibold text-sky-200 enabled:hover:underline disabled:text-slate-400">
        <RotateCcw size={13} aria-hidden="true"/>Reset design
      </button>
    </div>
  </fieldset>;
}
