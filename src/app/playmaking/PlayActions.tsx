'use client';

import { Check, Download, Link2 } from 'lucide-react';
import { useState } from 'react';
import { track } from '../lib/engagement';
import type { Locale } from '../lib/locale';

const style = 'flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-white/15 px-3 text-sm font-medium text-slate-100 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-300';

export default function PlayActions({ locale, url, image, filename = 'lamine-yamal-playmaking.png' }: {
  locale: Locale; url: string; image: string; filename?: string;
}) {
  const es = locale === 'es';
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
      <a download={filename} href={image} onClick={() => track('download')} className={style}>
        <Download aria-hidden className="size-4" />{es ? 'Descargar PNG' : 'Save PNG'}
      </a>
      <button className={style} type="button" onClick={copy}>
        {status === 'copied' ? <Check className="size-4" aria-hidden /> : <Link2 className="size-4" aria-hidden />}
        <span aria-live="polite">{status === 'copied' ? (es ? 'Copiado' : 'Copied') : es ? 'Copiar enlace' : 'Copy link'}</span>
      </button>
      {status === 'manual' && <input readOnly value={url} onFocus={e => e.target.select()} aria-label={es ? 'Enlace' : 'Link'}
        className="min-h-10 w-full rounded-md border border-white/20 px-3 text-sm" />}
    </div>
  );
}
