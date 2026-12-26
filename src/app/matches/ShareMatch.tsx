'use client';

import { Check, Copy, Download, Link2, Share2, X } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { cardPath, FORMATS, matchShareUrl } from '../lib/matchCardFormat';
import type { SiteLanguage } from '../lib/siteLanguages';
import { track } from '../lib/engagement';

const labels = {
  en: {
    title: 'Share match stats', share: 'Share', close: 'Close', format: 'Image format', alt: 'Lamine Yamal match stats',
    preparing: 'Preparing image…', failed: 'Couldn’t load the image.', retry: 'Retry', download: 'Download',
    copy: 'Copy image', copied: 'Image copied', unavailable: 'Unavailable here. Download the PNG instead.',
    link: 'Match link', copyLink: 'Copy match link', linkCopied: 'Link copied',
  },
  es: {
    title: 'Compartir partido', share: 'Compartir', close: 'Cerrar', format: 'Formato de imagen', alt: 'Estadísticas del partido de Lamine Yamal',
    preparing: 'Preparando imagen…', failed: 'No se pudo cargar la imagen.', retry: 'Reintentar', download: 'Descargar',
    copy: 'Copiar imagen', copied: 'Imagen copiada', unavailable: 'No se pudo compartir. Descarga el PNG.',
    link: 'Enlace del partido', copyLink: 'Copiar enlace del partido', linkCopied: 'Enlace copiado',
  },
  fr: {
    title: 'Partager les stats du match', share: 'Partager', close: 'Fermer', format: 'Format de l’image', alt: 'Statistiques de Lamine Yamal pour ce match',
    preparing: 'Préparation de l’image…', failed: 'Impossible de charger l’image.', retry: 'Réessayer', download: 'Télécharger',
    copy: 'Copier l’image', copied: 'Image copiée', unavailable: 'Partage indisponible. Téléchargez le PNG.',
    link: 'Lien du match', copyLink: 'Copier le lien du match', linkCopied: 'Lien copié',
  },
  pt: {
    title: 'Compartilhar estatísticas do jogo', share: 'Compartilhar', close: 'Fechar', format: 'Formato da imagem', alt: 'Estatísticas de Lamine Yamal neste jogo',
    preparing: 'Preparando imagem…', failed: 'Não foi possível carregar a imagem.', retry: 'Tentar de novo', download: 'Baixar',
    copy: 'Copiar imagem', copied: 'Imagem copiada', unavailable: 'Não foi possível compartilhar. Baixe o PNG.',
    link: 'Link do jogo', copyLink: 'Copiar link do jogo', linkCopied: 'Link copiado',
  },
  ca: {
    title: 'Comparteix les dades del partit', share: 'Comparteix', close: 'Tanca', format: 'Format de la imatge', alt: 'Estadístiques de Lamine Yamal en aquest partit',
    preparing: 'S’està preparant la imatge…', failed: 'No s’ha pogut carregar la imatge.', retry: 'Torna-ho a provar', download: 'Descarrega',
    copy: 'Copia la imatge', copied: 'Imatge copiada', unavailable: 'No s’ha pogut compartir. Descarrega el PNG.',
    link: 'Enllaç del partit', copyLink: 'Copia l’enllaç del partit', linkCopied: 'Enllaç copiat',
  },
};

const sizes = ['square', 'portrait', 'story'] as const;
type Size = typeof sizes[number];
type Props = { id: number; locale: SiteLanguage };
type Preview = { kind: 'loading' } | { kind: 'error' } | { kind: 'ready'; file: File; src: string };
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-200';
const plain = button + ' hover:bg-white/10';
const secondary = plain + ' border border-white/15';

export function PreviewImage({ id, locale, size, imagePath, alt }: Props & { size: Size; imagePath?: string; alt?: string }) {
  const t = labels[locale];
  const { width, height } = FORMATS[size];
  const [preview, setPreview] = useState<Preview>({ kind: 'loading' });
  const [status, setStatus] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let src: string | undefined;
    async function prepare() {
      const response = await fetch(imagePath ?? cardPath(id, locale, size), { signal: controller.signal });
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
  }, [id, locale, size, attempt, imagePath]);

  if (preview.kind !== 'ready') {
    return <div className="grid min-h-52 place-content-center gap-4 text-center text-sm text-slate-300"
      style={imagePath ? { aspectRatio: width / height, maxHeight: 'min(60dvh,600px)', margin: 'auto' } : undefined} role="status">
      {preview.kind === 'loading' ? t.preparing : <>
        {t.failed}
        <button className={secondary} onClick={() => { setPreview({ kind: 'loading' }); setAttempt(x => x + 1); }}>
          {t.retry}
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
        setStatus(t.copied);
      }
      track(action);
    } catch (e) {
      if (!(e instanceof Error && e.name === 'AbortError')) {
        setStatus(t.unavailable);
      }
    }
  }
  return <>
    <Image src={src} alt={alt ?? t.alt}
      width={width} height={height} unoptimized loading="eager"
      className={'mx-auto h-auto w-auto max-w-full rounded-lg object-contain ' +
        (imagePath ? 'max-h-[min(60dvh,600px)]' : 'max-h-[min(49dvh,520px)]')} />
    <p role="status" className="my-2 text-center text-xs text-slate-300">{status || `PNG · ${width} × ${height}`}</p>
    <div className="flex flex-wrap justify-center gap-2">
      <a href={src} download={file.name} onClick={() => track('download')}
        className={button + ' grow bg-indigo-200 text-slate-950 hover:bg-indigo-100'}>
        <Download size={16} aria-hidden />{t.download}
      </a>
      {canCopy && <button className={secondary} onClick={() => send('copy_image')}>
        <Copy size={16} aria-hidden />{t.copy}
      </button>}
      {canShare && <button className={secondary} onClick={() => send('share')}>
        <Share2 size={16} aria-hidden />{t.share}
      </button>}
    </div>
  </>;
}

export default function ShareMatch({ id, locale }: Props) {
  const t = labels[locale];
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState<Size>('square');
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const link = matchShareUrl(id, locale);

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
      <Share2 size={16} aria-hidden />{t.share}
    </button>
    <dialog ref={dialog} onClose={() => setOpen(false)} aria-labelledby="share-match"
      className="m-auto max-h-[calc(100dvh-1.5rem)] w-[calc(100%-1.5rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-white/15 bg-[#0a1127] px-4 pt-2 pb-4 text-white backdrop:bg-slate-950/80">
      <div className="flex items-center justify-between gap-2">
        <h2 id="share-match" className="font-semibold">{t.title}</h2>
        <button type="button" aria-label={t.close} onClick={() => dialog.current?.close()} className={plain}>
          <X size={19} aria-hidden />
        </button>
      </div>
      <div role="group" aria-label={t.format}
        className="mt-2 mb-3 grid grid-cols-3 rounded-xl bg-white/5 p-1">
        {sizes.map(value => <button key={value} type="button" aria-pressed={size === value}
          className="min-h-11 rounded-lg px-1 text-sm font-semibold text-slate-300 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-200 aria-pressed:bg-slate-700 aria-pressed:text-white"
          onClick={() => setSize(value)}>{FORMATS[value][locale]}</button>)}
      </div>
      {open && <PreviewImage key={id + locale + size} size={size} id={id} locale={locale} />}
      <button type="button" onClick={copyLink} className={plain + ' mt-2 w-full text-indigo-200'}
        aria-label={t.copyLink}>
        {copy === 'copied' ? <Check size={16} aria-hidden /> : <Link2 size={16} aria-hidden />}
        <span role="status">{copy === 'copied' ? t.linkCopied : t.copyLink}</span>
      </button>
      {copy === 'manual' && <input readOnly aria-label={t.link} value={link}
        onFocus={event => event.target.select()} className="w-full rounded-md border border-white/20 p-3 text-sm" />}
    </dialog>
  </>;
}
