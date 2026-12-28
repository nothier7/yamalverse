'use client';

import dynamic from 'next/dynamic';
import { Check, Link2, Share2 } from 'lucide-react';
import { useState, useTransition } from 'react';
import { track } from '../lib/engagement';
import type { SiteLanguage } from '../lib/siteLanguages';
import { teammateUrl, type TeammateSelection } from '../lib/teammateCard';

export type { TeammateSelection } from '../lib/teammateCard';

const TeammateCard = dynamic(() => import('./TeammateCard'));
const button = 'inline-flex min-h-11 grow cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-200';
const labels = {
  en: ['Share graphic', 'Copy link', 'Link copied'],
  es: ['Compartir gráfico', 'Copiar enlace', 'Enlace copiado'],
  fr: ['Partager le visuel', 'Copier le lien', 'Lien copié'],
  pt: ['Compartilhar gráfico', 'Copiar link', 'Link copiado'],
  ca: ['Comparteix el gràfic', 'Copia l’enllaç', 'Enllaç copiat'],
};

type Props = { locale: SiteLanguage; selection: TeammateSelection };

export default function ShareTeammate(props: Props) {
  return <Actions key={props.locale + props.selection.query} {...props}/>;
}

function Actions({ locale, selection }: Props) {
  const [share, copy, copied] = labels[locale];
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const url = teammateUrl(locale, selection);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      track('copy_link');
      setStatus('copied');
    } catch {
      setStatus('manual');
    }
  }

  return <div className="mt-4 flex flex-wrap gap-2">
    <button type="button" aria-haspopup="dialog" aria-busy={pending} onClick={() => start(() => setOpen(true))}
      className={button + ' bg-[#bcdcff] text-[#101932] hover:bg-white aria-busy:opacity-70'}>
      <Share2 size={16} aria-hidden/>{share}{pending && '…'}
    </button>
    <button type="button" onClick={copyLink} className={button + ' border border-white/15 text-slate-100 hover:bg-white/10'}>
      {status === 'copied' ? <Check size={16} aria-hidden/> : <Link2 size={16} aria-hidden/>}
      <span aria-live="polite">{status === 'copied' ? copied : copy}</span>
    </button>
    {status === 'manual' && <input aria-label={copy} readOnly value={url} onFocus={event => event.currentTarget.select()}
      className="min-h-11 w-full rounded-lg border border-white/15 px-2 text-sm text-slate-100" />}
    {open && <TeammateCard selection={selection} locale={locale} close={() => setOpen(false)}/>}
  </div>;
}
