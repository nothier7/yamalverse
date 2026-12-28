'use client';

import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Download, ImageIcon, Palette, SlidersHorizontal } from 'lucide-react';
import { track } from '../lib/engagement';
import type { Artwork } from '../lib/studioArtwork';
import ArtworkContent from './Artwork';
import type { StudioGraphic } from '../lib/chanceStudio';
import { defaultBrand } from '../lib/studioBrand';
import { authorizeExport, useAccount } from './member';
import Design, { useBrandSkin } from './Design';
import { drawGraphic, type GraphicFormat } from './graphicCanvas';

type Graphic = StudioGraphic | Artwork;
const Account = dynamic(() => import('./Account'));
const Waitlist = dynamic(() => import('./Waitlist'));
const language = { en: 'English', es: 'Español', fr: 'Français', ca: 'Català', pt: 'Português' };
const button = 'flex min-h-11 items-center justify-center gap-2 rounded-lg border border-white/15 px-3 text-sm font-medium text-slate-200 hover:border-white/40 aria-[current=page]:border-teal-200 aria-[current=page]:bg-teal-200/10 aria-[current=page]:text-teal-100';
const tab = 'flex min-h-12 flex-1 items-center justify-center gap-2 border-b-2 border-transparent text-sm font-semibold text-slate-400 hover:text-white aria-pressed:border-teal-200 aria-pressed:text-white';

export default function GraphicEditor({ chart, enabled }: { chart: Graphic; enabled: boolean }) {
  const { account, refresh } = useAccount(enabled);
  const [panel, show] = useState<'account' | 'waitlist' | null>(null);
  const join = () => { track('waitlist_open'); show('waitlist'); };
  const id = account.kind === 'member' && account.pro ? account.id : null;
  useEffect(() => { track('studio_open'); }, []);
  return <>
    <Workspace key={id ?? 'free'} chart={chart} member={id}
      open={() => enabled ? show('account') : join()} enabled={enabled}/>
    {panel === 'account' && <Account account={account} enabled={enabled} refresh={refresh} close={() => show(null)} join={join}/>}
    {panel === 'waitlist' && <Waitlist close={() => show(null)}/>}
  </>;
}

function Workspace({ chart, member, open, enabled }: {
  chart: Graphic; member: string | null; open: () => void; enabled: boolean;
}) {
  const [format, setFormat] = useState<GraphicFormat>('square');
  const [branding, setBranding] = useState(false);
  const [brand, setBrand] = useState(defaultBrand);
  const { skin, loading, error } = useBrandSkin(brand, !!member);
  const [image, setImage] = useState<{ src: string; photo: HTMLImageElement | null }>();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [copy, setCopy] = useState<{ url: string; ok: boolean }>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const selected = chart.kind === 'chance' ? chart.view : chart.kind === 'comparison' ? chart.race.rival : chart.view.chart;
  const bitmap = chart.kind === 'chance' ? chart[format] : null;
  const src = bitmap ?? chart.report + ':' + format;
  const task = useRef<AbortController | null>(null);
  const current = image?.src === src;
  const photo = current && image.photo;
  const blocked = !photo || loading || error;

  useEffect(() => {
    const img = new Image();
    let active = true;
    const art = svg.current;
    if (!bitmap && !art) return;
    const blobUrl = !bitmap && art ? URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(art)], {
      type:'image/svg+xml;charset=utf-8',
    })) : null;
    img.src = blobUrl ?? src;
    void Promise.all([img.decode(), document.fonts.ready]).then(() => {
      if (active) setImage({ src, photo: img.naturalWidth === 1200 &&
        img.naturalHeight === (format === 'wide' ? 630 : 1200) ? img : null });
    }, () => { if (active) setImage({ src, photo: null }); });
    return () => { active = false; if (blobUrl) URL.revokeObjectURL(blobUrl); };
  }, [format, retry, src, bitmap]);

  useEffect(() => {
    if (photo && canvas.current) drawGraphic(canvas.current, photo, format, chart.title, skin);
    return () => { task.current?.abort(); };
  }, [photo, format, chart.title, skin]);

  async function save() {
    if (saving || blocked || !canvas.current || !photo) return;
    const job = new AbortController();
    task.current = job;
    setSaving(true);
    setFailed(false);
    try {
      if (member) {
        if (!skin || skin.preview) throw Error('Invalid kit');
        await authorizeExport(member, job.signal);
      }
      if (job.signal.aborted) return;
      const output = document.createElement('canvas');
      drawGraphic(output, photo, format, chart.title, member ? skin : undefined);
      const blob = await new Promise<Blob | null>(resolve => output.toBlob(resolve, 'image/png'));
      if (!blob) throw Error('PNG unavailable');
      if (job.signal.aborted) return;
      const a = document.createElement('a');
      a.download = chart.filename + '-' + format + '.png';
      a.href = URL.createObjectURL(blob);
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(a.href), 30000);
      track('export_png');
    } catch {
      if (!job.signal.aborted) setFailed(true);
    } finally {
      if (task.current === job) setSaving(false);
    }
  }

  return <div className="grid overflow-hidden rounded-2xl border border-white/15 bg-[#101a32] md:grid-cols-[minmax(0,1fr)_minmax(350px,38%)]">
    <section className="flex min-w-0 flex-col bg-[#080f21] px-3 pt-4 pb-3 sm:px-5" aria-label="Graphic preview">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <span className="inline-flex items-center gap-2"><ImageIcon size={16}/>PNG · 1200 × {format === 'wide' ? 630 : 1200}</span>
        <Link href={chart.report} prefetch={false} className="inline-flex min-h-10 items-center gap-1 text-teal-200 hover:underline">
          Edit report filters <ArrowUpRight size={15}/>
        </Link>
      </div>
      <div className="grid grow place-items-center">
        <div className="relative w-full max-w-[580px] overflow-hidden rounded-md ring-1 ring-white/15"
          style={{aspectRatio:format === 'wide' ? '1200 / 630' : '1'}}>
          {chart.kind !== 'chance' && <div hidden aria-hidden="true">
            <svg ref={svg} width="1200" height={format === 'wide' ? 630 : 1200}
              viewBox={format === 'wide' ? '0 0 1200 630' : '0 0 720 720'} fontFamily="system-ui, sans-serif" fill="#fff">
              <ArtworkContent chart={chart} square={format === 'square'}/>
            </svg>
          </div>}
          <canvas ref={canvas} role="img" lang={chart.locale} aria-label={chart.alt} hidden={blocked} className="w-full"/>
          {blocked && <div role="status" className="absolute inset-0 grid place-content-center gap-3 p-5 text-center text-sm text-slate-300">
            {error ? 'Couldn’t load this logo. Reset the design to continue.' : current && !photo ? <>
              Graphic unavailable.<button type="button" className={button} onClick={() => setRetry(n => n+1)}>Retry</button>
            </> : 'Preparing preview…'}
          </div>}
        </div>
      </div>
      <p lang={chart.locale} className="mt-4 pb-2 text-xs leading-relaxed text-slate-300">{chart.alt}</p>
    </section>
    <section aria-label="Graphic editor" className="flex min-w-0 flex-col border-t border-white/15 md:border-t-0 md:border-l">
      <div className="flex">
        <button type="button" className={tab} aria-pressed={!branding} onClick={() => setBranding(false)}><SlidersHorizontal size={16}/>Graphic</button>
        <button type="button" className={tab} aria-pressed={branding} onClick={() => {
          if (!branding && !member) track('creator_preview');
          setBranding(true);
        }}><Palette size={16}/>Branding</button>
      </div>
      <div className="grow p-4 sm:p-5">
        {branding ? <Design graphic brand={brand} pro={!!member} onChange={setBrand}/> : <div className="grid gap-5">
          <div>
            <h2 className="mb-2 text-sm font-semibold">{chart.kind === 'chance' ? 'Chance creation' : chart.kind === 'comparison' ? 'Compare with Yamal' : 'Top Right Lamine'}</h2>
            <nav className="grid grid-cols-2 gap-2" aria-label="Chart">
              {chart.choices.map(({ key, href, label }) => href ? <Link key={key} href={href} scroll={false} prefetch={false}
                aria-current={key === selected ? 'page' : undefined} className={button + ' text-center odd:last:col-span-2'} >{label}</Link>
                : <button key={key} type="button" disabled className={button + ' opacity-50 odd:last:col-span-2'}>{label}</button>)}
            </nav>
            {chart.choices.some(c => !c.href) && <p className="mt-2 text-xs text-slate-300">Dimmed charts have too little data for these filters.</p>}
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Format</legend>
            <div className="grid grid-cols-2 gap-2">{(['square','wide'] as const).map(f =>
              <button key={f} type="button" className={button + ' aria-pressed:border-teal-200 aria-pressed:bg-teal-200/10'}
                aria-pressed={format === f} onClick={() => setFormat(f)}>
                <span className={'w-4 rounded-[2px] border ' + (f === 'wide' ? 'h-2.5' : 'h-4')} aria-hidden />
                {f === 'wide' ? 'Landscape' : 'Square'}
              </button>)}</div>
          </fieldset>
          <div>
            <h2 className="mb-2 text-sm font-semibold">Graphic language</h2>
            <nav className="flex gap-1" aria-label="Graphic language">
              {chart.languages.map(({ lang, href }) => href && <Link key={lang} href={href} scroll={false} prefetch={false}
                aria-label={language[lang]} lang={lang} title={language[lang]} className={button + ' min-w-0 flex-1 px-1'}
                aria-current={lang === chart.locale ? 'page' : undefined}>{lang.toUpperCase()}</Link>)}
            </nav>
          </div>
        </div>}
      </div>
      <div className="space-y-2 border-t border-white/10 p-4 sm:px-5">
        {skin?.preview && <p className="text-xs text-amber-100">Preview only. Free PNGs use the Yamalverse design.</p>}
        <button type="button" disabled={blocked || saving} onClick={save}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-lg bg-teal-200 text-sm font-bold text-slate-950 hover:bg-teal-100 disabled:opacity-60">
          <Download size={17}/>{saving ? 'Saving…' : member ? 'Save branded PNG' : 'Save free PNG'}
        </button>
        {failed && <p role="alert" className="text-sm text-amber-100">Download failed. Check your access and try again.</p>}
        <div className="flex flex-wrap items-center justify-between text-sm">
          <button type="button" className="min-h-11 text-sky-100 hover:underline" onClick={async () => {
            try { await navigator.clipboard.writeText(chart.share); setCopy({url:chart.share,ok:true}); track('copy_link'); }
            catch { setCopy({url:chart.share,ok:false}); }
          }}>{copy?.url === chart.share && copy.ok ? 'Copied' : 'Copy stats link'}</button>
          <button type="button" className="min-h-11 font-medium text-amber-200 hover:underline" onClick={open}>
            {member ? 'Pro account' : enabled ? 'Creator Pro' : 'Join Pro waitlist'} ↗
          </button>
        </div>
        {copy?.url === chart.share && !copy.ok && <input value={chart.share} aria-label="Stats link" readOnly
          onFocus={e => e.currentTarget.select()} className="w-full rounded bg-[#080f21] p-3"/>}
      </div>
    </section>
  </div>;
}
