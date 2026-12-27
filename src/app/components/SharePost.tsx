import { useState } from 'react';
import { ArrowUpRight, Check, Copy } from 'lucide-react';
import { draftLinks, type SocialPost } from '../lib/socialPost';
import type { SiteLanguage } from '../lib/siteLanguages';
import { track } from '../lib/engagement';

const labels = {
  en: ['Caption', 'Copy caption & link', 'Copied', 'Copy manually', 'Open draft'],
  es: ['Texto', 'Copiar texto y enlace', 'Copiado', 'Copiar manualmente', 'Abrir borrador'],
  fr: ['Légende', 'Copier le texte et le lien', 'Copié', 'Copier manuellement', 'Ouvrir un brouillon'],
  pt: ['Legenda', 'Copiar legenda e link', 'Copiado', 'Copiar manualmente', 'Abrir rascunho'],
  ca: ['Text', 'Copia el text i l’enllaç', 'Copiat', 'Copia manualment', 'Obre l’esborrany'],
};

export default function SharePost({ post, locale }: { post: SocialPost; locale: SiteLanguage }) {
  const [status, setStatus] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [heading, copy, copied, manual, draft] = labels[locale];
  const links = draftLinks(post);
  const text = post.caption + '\n\n' + post.url;
  async function copyCaption() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus('copied');
      track('caption_copy');
    } catch {
      setStatus('manual');
    }
  }
  return <section className="mt-4 border-t border-white/15 pt-4">
    <h3 className="mb-2 text-xs font-semibold uppercase tracking-widest text-slate-300">{heading}</h3>
    <p className="select-text whitespace-pre-line text-sm leading-relaxed">{post.caption}</p>
    <button type="button" onClick={copyCaption} aria-live="polite"
      className="mt-2 flex min-h-11 items-center gap-2 text-sm font-semibold text-[#bcdcff] hover:underline">
      {status === 'copied' ? <Check size={16} /> : <Copy size={16} />}
      {status === 'copied' ? copied : copy}
    </button>
    {status === 'manual' && <label className="text-sm">{manual}
      <textarea value={text} readOnly rows={5} autoFocus onFocus={event => event.currentTarget.select()}
        className="mt-1 w-full rounded-md border border-white/25 p-2 text-sm" />
    </label>}
    <div className="mt-2 flex flex-wrap items-center gap-x-4 border-t border-white/15 pt-2 text-sm">
      <span className="text-slate-300">{draft}</span>
      {(['reddit', 'x'] as const).map(site => <a key={site} href={links[site]} target="_blank" rel="noopener noreferrer"
        onClick={() => track(site === 'reddit' ? 'reddit_open' : 'x_open')}
        className="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline">
        {site === 'reddit' ? 'Reddit' : 'X'} <ArrowUpRight size={15} aria-hidden />
      </a>)}
    </div>
  </section>;
}
