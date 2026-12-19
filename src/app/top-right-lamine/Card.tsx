import { useEffect, useRef, useState } from 'react';
import { Download, Share2, X } from 'lucide-react';
import Radar from './Radar';
import { seasons, type Comparison, type Point, type View } from '../lib/topRight';
import Plot, { blue, gold } from './Plot';

async function png(svg: SVGSVGElement) {
  const markup = new XMLSerializer().serializeToString(svg);
  const src = URL.createObjectURL(new Blob([markup], {type:'image/svg+xml;charset=utf-8'}));
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1440;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('Canvas unavailable');
    ctx.drawImage(image, 0, 0, 1440, 1440);
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(Error('PNG failed')), 'image/png');
    });
  } finally {
    URL.revokeObjectURL(src);
  }
}

export default function Card({data, pinned, view, date, close}: {
  data: Comparison; pinned?: Point; view: View; date: string; close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const {focus, x, y, fmt} = data;

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  const radar = view.chart === 'radar';
  const filename = 'top-right-lamine-' + view.season + '-' + (radar ? 'radar' : view.pair) + '.png';
  const [image,setImage] = useState<File>();
  const [message,setMessage] = useState('');
  useEffect(() => {
    let active = true;
    if (svg.current) png(svg.current).then(blob => {
      if (active) setImage(new File([blob],filename,{type:'image/png'}));
    }).catch(()=> { if (active) setMessage('Unable to render image. Reopen to retry.'); });
    return () => { active = false; };
  },[filename]);

  function save() {
    if (!image) return;
    const url = URL.createObjectURL(image);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  async function share() {
    if (!image) return;
    const files = [image];
    try {
      if (navigator.canShare?.({files})) {
        await navigator.share({files, title:'Top Right Lamine', text:'Lamine Yamal · '+seasons[view.season]+' · yamalverse.com'});
      } else {
        await navigator.clipboard.write([new ClipboardItem({'image/png':image})]);
        setMessage('Image copied');
      }
    } catch(error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setMessage('Sharing unavailable. Use Save PNG.');
    }
  }

  return <dialog ref={dialog} onCancel={close} aria-label="Chart preview"
    className="m-auto w-[min(94vw,75vh,640px)] rounded-2xl border border-white/15 bg-[#131c3d] p-3 text-white backdrop:bg-black/75">
    <header className="mb-3 flex items-center justify-between px-1">
      <h2 className="font-semibold">Image preview</h2>
      <button type="button" aria-label="Close preview" className="p-1" onClick={close}><X size={20}/></button>
    </header>
    <svg ref={svg} width="720" height="720" viewBox="0 0 720 720"
      className="h-auto w-full" fontFamily="system-ui, sans-serif" fill="#fff" role="img" aria-label="Top Right Lamine comparison">
      <defs>
        <pattern id="texture" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r=".9" fill="#778eff" opacity=".22"/>
        </pattern>
      </defs>
      <rect width="720" height="720" fill="#0d1332"/>
      <rect width="720" height="720" fill="url(#texture)"/>
      <text x="32" y="42" fill={gold} fontSize="17" fontWeight="700">{view.league.toUpperCase()} · {seasons[view.season]}</text>
      <text x="688" y="42" fontSize="18" fontWeight="700" textAnchor="end">yamalverse.com</text>
      <text x="30" y="87" fontSize="39" fontWeight="700">Top Right Lamine</text>
      <text x="32" y="118" fontSize="17" fill="#ccd6f1">
        {data.rows.length.toLocaleString('en-US')} {view.attackers ? 'attackers' : 'outfield players'} · {view.minutes}+ minutes · {view.totals ? 'Totals' : 'Per 90'}
      </text>
      {radar ? <>
        <svg x="0" y="135" width="720" height="405">
          <Radar data={data} pinned={pinned} totals={view.totals}/>
        </svg>
        <text x="360" y="572" textAnchor="middle" fontSize="17" fill="#d3def8">Percentile ranks · Dashed line: 50th percentile</text>
        <text x="360" y="619" textAnchor="middle" fontWeight="700" fontSize="21" fill={gold}>
          ● Lamine Yamal {pinned && <tspan fill={blue}>  /  ● {pinned.name.length > 25 ? pinned.name.split(' ').at(-1) : pinned.name}</tspan>}
        </text>
      </> : <>
        <g transform="translate(24 141)">
          <Plot data={data} pinned={pinned} width={672} height={363}/>
        </g>
        <text x="32" y="536" fontSize="15" fill="#cad5ed">
          ┄ Median {data.showZone && '  ·  Gold box: top 10% for both metrics, including ties'}
        </text>
        <path d="M32 554H688" stroke="#344065"/>
        <g fontSize="15" fill="#c3ceec">
          <text x="32" y="578">Player</text>
          <text x="469" y="578" textAnchor="end">{x.label}</text>
          <text x="688" y="578" textAnchor="end">{y.label}</text>
        </g>
        {[focus,pinned].map((p,i) => p && <g key={p.id} fontSize="18" fontWeight="600" transform={`translate(32 ${(pinned ? 608 : 619) + i * 30})`}>
          <text fill={i ? blue : gold}>{p.name.length > 24 ? p.name.split(' ').at(-1) : p.name}</text>
          <text x="437" textAnchor="end">{fmt(p.x)} (#{p.rankX})</text>
          <text x="656" textAnchor="end">{fmt(p.y)} (#{p.rankY})</text>
        </g>)}
      </>}
      <path d="M32 656H688" stroke="#344065"/>
      <g fill="#cad5ed" fontSize="16">
        <text x="32" y="693">Through {date}</text>
        <text x="688" y="693" textAnchor="end">Data: PitchAPI</text>
      </g>
    </svg>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <p className="text-xs text-slate-300" role="status">{message || '1440 × 1440'}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={share} disabled={!image}
          className="flex items-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold disabled:opacity-60">
          <Share2 size={16}/>{image && navigator.canShare?.({files:[image]})?'Share':'Copy image'}
        </button>
        <button type="button" onClick={save} disabled={!image}
          className="flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold disabled:opacity-60">
          <Download size={16}/>Save PNG
        </button>
      </div>
    </div>
  </dialog>;
}
