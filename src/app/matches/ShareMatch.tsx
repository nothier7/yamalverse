'use client';

import { Check, Copy, Download, Link2, Share2, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { cardPath, FORMATS, type CardLanguage } from '../lib/matchCardFormat';
import { shareUrl, track } from '../lib/engagement';

const sizes = ['square', 'portrait', 'story'] as const;
type Size = typeof sizes[number];
type Props = { id: number; locale: CardLanguage };
type Preview = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; file: File; src: string };
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-200';
const plain = button + ' hover:bg-white/10';
const secondary = plain + ' border border-white/15';

function PreviewImage({ id, locale, size }: Props & { size: Size }) {
  const es = locale === 'es';
  const { width, height } = FORMATS[size];
  const [preview, setPreview] = useState<Preview>({ kind: 'loading' });
  const [status, setStatus] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let src: string | undefined;
    async function prepare() {
      const response = await fetch(cardPath(id, locale, size), { signal: controller.signal });
      if (!response.ok) throw Error('Card unavailable');
      const blob = await response.blob();
      if (controller.signal.aborted) return;
      if (blob.type !== 'image/png' || !blob.size) throw Error('Invalid image');
      const file = new File([blob], `yamalverse-${id}-${locale}-${size}.png`, { type: blob.type });
      src = URL.createObjectURL(file);
      setPreview({ kind: 'ready', file, src });
    }
    prepare().catch(() => { if (!controller.signal.aborted) setPreview({ kind: 'error' }); });
    return () => {
      controller.abort();
      if (src) URL.revokeObjectURL(src);
    };
  }, [id, locale, size, attempt]);

  if (preview.kind !== 'ready') {
    return <div className="grid min-h-52 place-content-center gap-4 text-center text-sm text-slate-300" role="status">
      {preview.kind === 'loading' ? (es ? 'Preparando imagen…' : 'Preparing image…') : <>
        {es ? 'No se pudo cargar la imagen.' : 'Couldn’t load the image.'}
        <button className={secondary} onClick={() => { setPreview({ kind: 'loading' }); setAttempt(x => x + 1); }}>
          {es ? 'Reintentar' : 'Retry'}
        </button>
      </>}
    </div>;
  }

  const { file, src } = preview;
  const canShare = typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] });
  const canCopy = typeof navigator.clipboard?.write === 'function' && typeof ClipboardItem !== 'undefined'
    && (ClipboardItem.supports?.('image/png') ?? true);

  async function send(action: 'copy_image' | 'share') {
    setStatus('');
    try {
      if (action === 'share') await navigator.share({ files: [file] });
      else {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
        setStatus(es ? 'Imagen copiada' : 'Image copied');
      }
      track(action);
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) {
        setStatus(es ? 'No se pudo compartir. Descarga el PNG.' : 'Unavailable here. Download the PNG instead.');
      }
    }
  }
  return <>
    <Image src={src} alt={es ? 'Estadísticas del partido de Lamine Yamal' : 'Lamine Yamal match stats'}
      width={width} height={height} unoptimized loading="eager"
      className="mx-auto h-auto max-h-[min(49dvh,520px)] w-auto max-w-full rounded-lg object-contain" />
    <p role="status" className="my-2 text-center text-xs text-slate-300">{status || `PNG · ${width} × ${height}`}</p>
    <div className="flex flex-wrap justify-center gap-2">
      <a href={src} download={file.name} onClick={() => track('download')}
        className={button + ' grow bg-indigo-200 text-slate-950 hover:bg-indigo-100'}>
        <Download size={16} aria-hidden />{es ? 'Descargar' : 'Download'}
      </a>
      {canCopy && <button className={secondary} onClick={() => send('copy_image')}>
        <Copy size={16} aria-hidden />{es ? 'Copiar' : 'Copy image'}
      </button>}
      {canShare && <button className={secondary} onClick={() => send('share')}>
        <Share2 size={16} aria-hidden />{es ? 'Compartir' : 'Share'}
      </button>}
    </div>
  </>;
}

export default function ShareMatch({ id, locale }: Props) {
  const es = locale === 'es';
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<Size>('square');
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const link = shareUrl((es ? '/es/partidos/' : '/matches/') + id, new URLSearchParams());

  useEffect(() => {
    if (!open) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = original; };
  }, [open]);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopy('copied');
      track('copy_link');
    } catch { setCopy('manual'); }
  }

  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => {
      setCopy('idle');
      dialog.current?.showModal();
      setOpen(true);
      track('preview');
    }} className={secondary + ' bg-indigo-300/10 text-indigo-100'}>
      <Share2 size={16} aria-hidden />{es ? 'Compartir' : 'Share'}
    </button>
    <dialog ref={dialog} onClose={() => setOpen(false)} aria-labelledby="share-match"
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#0a1127] px-4 pt-2 pb-4 text-white backdrop:bg-slate-950/80">
      <div className="flex items-center justify-between gap-2">
        <h2 id="share-match" className="font-semibold">{es ? 'Compartir partido' : 'Share match stats'}</h2>
        <button type="button" aria-label={es ? 'Cerrar' : 'Close'} onClick={() => dialog.current?.close()} className={plain}>
          <X size={19} aria-hidden />
        </button>
      </div>
      <div role="group" aria-label={es ? 'Formato de imagen' : 'Image format'}
        className="mt-2 mb-3 grid grid-cols-3 rounded-xl bg-white/5 p-1">
        {sizes.map(value => <button key={value} type="button" aria-pressed={size === value}
          className={plain + ' px-1 text-slate-300 aria-pressed:bg-slate-700 aria-pressed:text-white'}
          onClick={() => setSize(value)}>{FORMATS[value][locale]}</button>)}
      </div>
      {open && <PreviewImage key={size} size={size} id={id} locale={locale} />}
      <button type="button" onClick={copyLink} className={plain + ' mt-2 w-full text-indigo-200'}
        aria-label={es ? 'Copiar enlace del partido' : 'Copy match link'}>
        {copy === 'copied' ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
        <span role="status">{copy === 'copied' ? (es ? 'Enlace copiado' : 'Link copied')
          : (es ? 'Copiar enlace del partido' : 'Copy match link')}</span>
      </button>
      {copy === 'manual' && <input readOnly aria-label={es ? 'Enlace del partido' : 'Match link'} value={link}
        onFocus={event => event.target.select()} className="w-full rounded-md border border-white/20 p-3 text-sm" />}
    </dialog>
  </>;
}
