'use client';

import { Copy, Download, Link2, Share2, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import { dateEs, type Locale } from '../lib/locale';
import { CARD_FORMAT_ES, cardDecimal, cardKindEs, CARD_HEIGHTS, type BigGameCard, type CardFormat } from '../lib/bigGameCard';
import { formatMatchDate } from '../lib/matchSummary';
import { track } from '../lib/engagement';

const FORMATS: CardFormat[] = ['Square', 'Portrait', 'Story'];
const CONTROL = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const SECONDARY = `${CONTROL} border border-white/10 bg-white/5 hover:bg-white/10`;

type LiveRecord = { url: string; through: string };

function CopyLiveRecord({ url, locale }: { url: string; locale: Locale }) {
  const es = locale === 'es';
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      track('copy_link');
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return (
    <div className="mt-2">
      <button type="button" onClick={copyLink} className={`${SECONDARY} w-full`}>
        <Link2 aria-hidden="true" className="size-4" /> {es ? 'Copiar enlace a las estadísticas' : 'Copy live record link'}
      </button>
      <p role="status" className="mt-1 text-center text-xs text-slate-300">
        {status === 'copied' ? (es ? 'Enlace copiado.' : 'Link copied.')
          : status === 'manual' ? (es ? 'Selecciona y copia el enlace de abajo.' : 'Select and copy the link below.')
          : es ? 'Abre las estadísticas actualizadas con estos filtros.' : 'Opens the latest stats with these filters.'}
      </p>
      {status === 'manual' && <input aria-label={es ? 'Enlace a las estadísticas' : 'Live record link'} readOnly value={url} onFocus={(event) => event.target.select()}
        className="mt-2 min-h-11 w-full rounded-lg border border-white/20 px-2 text-sm" />}
    </div>
  );
}

function Preview({ card, format, through, locale }: { card: BigGameCard; format: CardFormat; through?: string; locale: Locale }) {
  const es = locale === 'es';
  const [image, setImage] = useState<{ file: File; url: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [status, setStatus] = useState('');

  useEffect(() => {
    let active = true;
    let url: string | undefined;
    async function prepare() {
      const { renderBigGameCard } = await import('./renderBigGameCard');
      if (!active) return;
      const file = await renderBigGameCard(card, format, through, locale);
      if (!active) return;
      url = URL.createObjectURL(file);
      setImage({ file, url });
    }
    prepare().catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [card, format, through, locale]);

  if (!image) {
    return (
      <p role="status" className="py-20 text-center text-sm text-slate-300">
        {failed ? (es ? 'No se pudo crear la imagen. Vuelve a abrir la ventana para reintentarlo.' : 'Couldn’t create the image. Reopen to retry.')
          : es ? 'Preparando imagen…' : 'Preparing image…'}
      </p>
    );
  }

  const { file, url } = image;
  const canCopy = typeof navigator.clipboard?.write === 'function' && typeof ClipboardItem !== 'undefined'
    && (ClipboardItem.supports?.('image/png') ?? true);
  const canShare = typeof navigator.share === 'function' && navigator.canShare?.({ files: [file] });

  async function send(action: 'share' | 'copy') {
    setStatus('');
    try {
      if (action === 'share') {
        await navigator.share({ files: [file] });
        track('share');
      } else {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': file })]);
        track('copy_image');
        setStatus(es ? 'Imagen copiada.' : 'Image copied.');
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setStatus(es ? `No se pudo ${action === 'share' ? 'compartir' : 'copiar'} la imagen. Prueba a descargarla.`
        : `Couldn’t ${action} the image. Try downloading it instead.`);
    }
  }

  return (
    <>
      <Image src={url} unoptimized width={1080} height={CARD_HEIGHTS[format]}
        alt={[`Lamine Yamal · ${card.context}`, card.opponent, card.criteria, through,
          es ? `Partidos: ${card.appearances}` : `Appearances: ${card.appearances}`,
          es ? `Goles: ${card.goals ?? 'sin datos'}` : `Goals: ${card.goals ?? 'unknown'}`,
          es ? `Asistencias: ${card.assists ?? 'sin datos'}` : `Assists: ${card.assists ?? 'unknown'}`,
          `${es ? 'G+A por 90' : 'G+A per 90'}: ${cardDecimal(card.per90, locale) ?? (es ? 'sin datos' : 'unknown')}`,
          `${es ? 'Nota media' : 'Average rating'}: ${cardDecimal(card.average, locale) ?? (es ? 'sin nota' : 'unrated')}`].filter(Boolean).join(' · ')}
        className="mx-auto max-h-[min(52dvh,520px)] w-auto max-w-full rounded-lg object-contain" />
      <p role="status" className="my-2 text-center text-xs text-slate-300">{status || `PNG · 1080 × ${CARD_HEIGHTS[format]}`}</p>
      <div className="flex flex-wrap gap-2">
        <a href={url} download={file.name} onClick={() => track('download')} className={`${CONTROL} grow bg-indigo-500 text-white hover:bg-indigo-600`}>
          <Download aria-hidden="true" className="size-4" /> {es ? 'Descargar' : 'Download'}
        </a>
        {canCopy && <button type="button" onClick={() => send('copy')} className={`${SECONDARY} grow`}>
          <Copy aria-hidden="true" className="size-4" /> {es ? 'Copiar' : 'Copy'}
        </button>}
        {canShare && <button type="button" onClick={() => send('share')} className={`${SECONDARY} grow`}>
          <Share2 aria-hidden="true" className="size-4" /> {es ? 'Compartir' : 'Share'}
        </button>}
      </div>
      <Link href="/support" className="mx-auto mt-3 block w-fit py-1 text-xs text-indigo-200 hover:underline">{es ? 'Ayúdanos a mantener estas tarjetas gratis (en inglés)' : 'Help keep these cards free'}</Link>
    </>
  );
}

export default function ShareBigGames({ card, record, locale = 'en' }: { card: BigGameCard; record?: LiveRecord; locale?: Locale }) {
  const es = locale === 'es';
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<CardFormat>('Square');

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  return (
    <>
      <button type="button" aria-haspopup="dialog" className={`${SECONDARY} px-3 text-white`}
        onClick={() => { dialog.current?.showModal(); setOpen(true); track('preview'); }}>
        <Share2 aria-hidden="true" className="size-4" /> {es ? 'Compartir' : 'Share'}
      </button>
      <dialog ref={dialog} aria-labelledby={title} onClose={() => setOpen(false)}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-slate-950 p-4 text-white backdrop:bg-black/75">
        <div className="flex items-center justify-between">
          <h2 id={title} className="text-lg font-semibold">
            {es ? `Compartir estadísticas · ${cardKindEs[card.kind]}` : `Share ${card.kind === 'El Clásico' ? card.kind : card.kind.toLowerCase()} stats`}
          </h2>
          <button type="button" aria-label={es ? 'Cerrar' : 'Close'} className={`${CONTROL} w-11 hover:bg-white/10`} onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        {open && record && <CopyLiveRecord locale={locale} url={record.url} />}
        <div role="group" aria-label={es ? 'Formato de imagen' : 'Image format'} className="mt-2 mb-4 grid grid-cols-3 rounded-xl bg-white/5 p-1">
          {FORMATS.map((size) => (
            <button type="button" key={size} aria-pressed={format === size} onClick={() => setFormat(size)}
              className={`${CONTROL} text-slate-300 hover:text-white aria-pressed:bg-slate-700 aria-pressed:text-white`}>
              {es ? CARD_FORMAT_ES[size] : size}
            </button>
          ))}
        </div>
        {open && <Preview locale={locale} key={format} card={card} format={format}
          through={record && (es ? `Hasta el ${dateEs(record.through, 'full')}` : `Through ${formatMatchDate(record.through, 'full')}`)} />}
      </dialog>
    </>
  );
}
