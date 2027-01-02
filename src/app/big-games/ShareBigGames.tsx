'use client';

import { Copy, Download, Link2, Share2, X } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useId, useRef, useState } from 'react';
import type { SiteLanguage } from '../lib/siteLanguages';
import { statsText } from '../lib/bigGamesText';
import { cardFormats, cardDecimal, cardKinds, CARD_HEIGHTS, type BigGameCard, type CardFormat } from '../lib/bigGameCard';
import { gameDate } from '../localizedGames/matchText';
import { track } from '../lib/engagement';

const shareText = {
  en: {
    link: 'Copy live record link',
    copied: 'Link copied.',
    manual: 'Select and copy the link below.',
    latest: 'Opens the latest stats with these filters.',
    url: 'Live record link',
    failed: 'Couldn’t create the image. Reopen to retry.',
    loading: 'Preparing image…',
    image: 'Image copied.',
    shareError: 'Couldn’t share the image. Try downloading it instead.',
    copyError: 'Couldn’t copy the image. Try downloading it instead.',
    unknown: 'unknown',
    unrated: 'unrated',
    download: 'Download',
    copy: 'Copy',
    share: 'Share',
    support: 'Help keep these cards free',
    title: 'Share',
    close: 'Close',
    format: 'Image format',
  },
  es: {
    link: 'Copiar enlace a las estadísticas',
    copied: 'Enlace copiado.',
    manual: 'Selecciona y copia el enlace de abajo.',
    latest: 'Abre las estadísticas actualizadas con estos filtros.',
    url: 'Enlace a las estadísticas',
    failed: 'No se pudo crear la imagen. Vuelve a abrir la ventana para reintentarlo.',
    loading: 'Preparando imagen…',
    image: 'Imagen copiada.',
    shareError: 'No se pudo compartir la imagen. Prueba a descargarla.',
    copyError: 'No se pudo copiar la imagen. Prueba a descargarla.',
    unknown: 'sin datos',
    unrated: 'sin nota',
    download: 'Descargar',
    copy: 'Copiar',
    share: 'Compartir',
    support: 'Ayúdanos a mantener estas tarjetas gratis (en inglés)',
    title: 'Compartir estadísticas',
    close: 'Cerrar',
    format: 'Formato de imagen',
  },
  fr: {
    link: 'Copier le lien des statistiques',
    copied: 'Lien copié.',
    manual: 'Sélectionnez et copiez le lien ci-dessous.',
    latest: 'Ouvre les statistiques à jour avec ces filtres.',
    url: 'Lien des statistiques',
    failed: 'Impossible de créer l’image. Rouvrez la fenêtre pour réessayer.',
    loading: 'Préparation de l’image…',
    image: 'Image copiée.',
    shareError: 'Impossible de partager l’image. Essayez de la télécharger.',
    copyError: 'Impossible de copier l’image. Essayez de la télécharger.',
    unknown: 'sans données',
    unrated: 'sans note',
    download: 'Télécharger',
    copy: 'Copier',
    share: 'Partager',
    support: 'Aidez-nous à garder ces cartes gratuites (en anglais)',
    title: 'Partager les statistiques',
    close: 'Fermer',
    format: 'Format de l’image',
  },
  pt: {
    link: 'Copiar link das estatísticas',
    copied: 'Link copiado.',
    manual: 'Selecione e copie o link abaixo.',
    latest: 'Abre as estatísticas atualizadas com esses filtros.',
    url: 'Link das estatísticas',
    failed: 'Não foi possível criar a imagem. Reabra a janela para tentar de novo.',
    loading: 'Preparando imagem…',
    image: 'Imagem copiada.',
    shareError: 'Não foi possível compartilhar a imagem. Tente baixá-la.',
    copyError: 'Não foi possível copiar a imagem. Tente baixá-la.',
    unknown: 'sem dados',
    unrated: 'sem nota',
    download: 'Baixar',
    copy: 'Copiar',
    share: 'Compartilhar',
    support: 'Ajude a manter estes cards gratuitos (em inglês)',
    title: 'Compartilhar estatísticas',
    close: 'Fechar',
    format: 'Formato da imagem',
  },
  ca: {
    link: 'Copia l’enllaç a les estadístiques',
    copied: 'Enllaç copiat.',
    manual: 'Selecciona i copia l’enllaç de sota.',
    latest: 'Obre les estadístiques actualitzades amb aquests filtres.',
    url: 'Enllaç a les estadístiques',
    failed: 'No s’ha pogut crear la imatge. Torna a obrir la finestra per provar-ho de nou.',
    loading: 'S’està preparant la imatge…',
    image: 'Imatge copiada.',
    shareError: 'No s’ha pogut compartir la imatge. Prova de baixar-la.',
    copyError: 'No s’ha pogut copiar la imatge. Prova de baixar-la.',
    unknown: 'sense dades',
    unrated: 'sense nota',
    download: 'Baixa',
    copy: 'Copia',
    share: 'Comparteix',
    support: 'Ajuda’ns a mantenir aquestes targetes gratuïtes (en anglès)',
    title: 'Comparteix les estadístiques',
    close: 'Tanca',
    format: 'Format de la imatge',
  },
};

const FORMATS: CardFormat[] = ['Square', 'Portrait', 'Story'];
const CONTROL = 'inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const SECONDARY = `${CONTROL} border border-white/10 bg-white/5 hover:bg-white/10`;

type LiveRecord = { url?: string; through: string };
const shareRecord = {
  en: 'Share record', es: 'Compartir historial', fr: 'Partager le bilan',
  pt: 'Compartilhar histórico', ca: 'Comparteix l’historial',
};

function CopyLiveRecord({ url, locale }: { url: string; locale: SiteLanguage }) {
  const text = shareText[locale];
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
        <Link2 aria-hidden="true" className="size-4" /> {text.link}
      </button>
      <p role="status" className="mt-1 text-center text-xs text-slate-300">
        {status === 'copied' ? text.copied : status === 'manual' ? text.manual : text.latest}
      </p>
      {status === 'manual' && <input aria-label={text.url} readOnly value={url} onFocus={(event) => event.target.select()}
        className="mt-2 min-h-11 w-full rounded-lg border border-white/20 px-2 text-sm" />}
    </div>
  );
}

function Preview({ card, format, through, locale }: { card: BigGameCard; format: CardFormat; through?: string; locale: SiteLanguage }) {
  const text = shareText[locale];
  const stats = statsText[locale];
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
        {failed ? text.failed : text.loading}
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
        setStatus(text.image);
      }
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') return;
      setStatus(action === 'share' ? text.shareError : text.copyError);
    }
  }

  return (
    <>
      <Image src={url} unoptimized width={1080} height={CARD_HEIGHTS[format]}
        alt={[`Lamine Yamal · ${card.context}`, card.opponent, 'scope' in card ? card.scope : card.criteria, through,
          `${stats.appearances}: ${card.appearances}`,
          `${stats.goals}: ${card.goals ?? text.unknown}`,
          `${stats.assists}: ${card.assists ?? text.unknown}`,
          'scope' in card && card.minutes != null ? `${stats.minutes}: ${card.minutes}` : null,
          `${stats.per90}: ${cardDecimal(card.per90, locale) ?? text.unknown}`,
          `${locale === 'en' ? 'Average rating' : stats.rating}: ${cardDecimal(card.average, locale) ?? text.unrated}`].filter(Boolean).join(' · ')}
        className="mx-auto max-h-[min(52dvh,520px)] w-auto max-w-full rounded-lg object-contain" />
      <p role="status" className="my-2 text-center text-xs text-slate-300">{status || `PNG · 1080 × ${CARD_HEIGHTS[format]}`}</p>
      <div className="flex flex-wrap gap-2">
        <a href={url} download={file.name} onClick={() => track('download')} className={`${CONTROL} grow bg-indigo-500 text-white hover:bg-indigo-600`}>
          <Download aria-hidden="true" className="size-4" /> {text.download}
        </a>
        {canCopy && <button type="button" onClick={() => send('copy')} className={`${SECONDARY} grow`}>
          <Copy aria-hidden="true" className="size-4" /> {text.copy}
        </button>}
        {canShare && <button type="button" onClick={() => send('share')} className={`${SECONDARY} grow`}>
          <Share2 aria-hidden="true" className="size-4" /> {text.share}
        </button>}
      </div>
      <Link href="/support" className="mx-auto mt-3 block w-fit py-1 text-xs text-indigo-200 hover:underline">{text.support}</Link>
    </>
  );
}

export default function ShareBigGames({ card, record, locale = 'en', compact = false }: {
  card: BigGameCard; record?: LiveRecord; locale?: SiteLanguage; compact?: boolean;
}) {
  const text = shareText[locale];
  const opponent = card.kind === 'Head-to-head' || card.kind === 'El Clásico';
  const action = opponent ? shareRecord[locale] : text.share;
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<CardFormat>('Square');

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  return (
    <>
      <button type="button" aria-haspopup="dialog"
        className={compact ? `${CONTROL} w-11 text-indigo-200 hover:bg-white/10` : `${SECONDARY} px-3 text-white`}
        onClick={() => { setOpen(true); track('preview'); }}>
        <Share2 aria-hidden="true" className="size-4" />
        {compact ? <span className="sr-only">{action} {card.opponent}</span> : action}
      </button>
      {open && <dialog ref={dialog} aria-labelledby={title} onClose={() => setOpen(false)}
        className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-slate-950 p-4 text-white backdrop:bg-black/75">
        <div className="flex items-center justify-between">
          <h2 id={title} className="text-lg font-semibold">
            {opponent ? `Yamal ${card.opponent}` : locale === 'en' ? `Share ${card.kind.toLowerCase()} stats`
              : `${text.title} · ${cardKinds[locale][card.kind]}`}
          </h2>
          <button type="button" aria-label={text.close} className={`${CONTROL} w-11 hover:bg-white/10`} onClick={() => dialog.current?.close()}>
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        {record?.url && <CopyLiveRecord locale={locale} url={record.url} />}
        <div role="group" aria-label={text.format} className="mt-2 mb-4 grid grid-cols-3 rounded-xl bg-white/5 p-1">
          {FORMATS.map((size) => (
            <button type="button" key={size} aria-pressed={format === size} onClick={() => setFormat(size)}
              className={`${CONTROL} text-slate-300 hover:text-white aria-pressed:bg-slate-700 aria-pressed:text-white`}>
              {cardFormats[locale][size]}
            </button>
          ))}
        </div>
        <Preview locale={locale} key={format} card={card} format={format}
          through={record && `${statsText[locale].through} ${gameDate(record.through, locale, true)}`} />
      </dialog>}
    </>
  );
}
