'use client';

import { Check, Download, Link2 } from 'lucide-react';
import { useState } from 'react';
import { track } from '../lib/engagement';
import type { SiteLanguage } from '../lib/siteLanguages';

const style = 'flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-white/15 px-3 text-sm font-medium text-slate-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-300';

export default function PlayActions({ locale, url, image, filename = 'lamine-yamal-playmaking.png' }: {
  locale: SiteLanguage; url: string; image: string; filename?: string;
}) {
  const [save, copyLabel, copied, link] = {
    en: ['Save PNG', 'Copy link', 'Copied', 'Link'],
    es: ['Descargar PNG', 'Copiar enlace', 'Copiado', 'Enlace'],
    fr: ['Télécharger le PNG', 'Copier le lien', 'Copié', 'Lien'],
    pt: ['Baixar PNG', 'Copiar link', 'Copiado', 'Link'],
    ca: ['Desa el PNG', 'Copia l’enllaç', 'Copiat', 'Enllaç'],
  }[locale];
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      track('copy_link');
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <a download={filename} rel="nofollow" href={image} onClick={() => track('download')} className={style}>
        <Download aria-hidden className="size-4" />{save}
      </a>
      <button className={style} type="button" onClick={copy}>
        {status === 'copied' ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
        <span aria-live="polite">{status === 'copied' ? copied : copyLabel}</span>
      </button>
      {status === 'manual' && <input readOnly value={url} onFocus={e => e.target.select()} aria-label={link}
        className="min-h-10 w-full rounded-md border border-white/20 px-3 text-sm" />}
    </div>
  );
}
