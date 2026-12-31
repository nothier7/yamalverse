'use client';

import { ArrowUpRight, Coffee, X } from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { track } from '../lib/engagement';
import { claimDonationPrompt, visitDonationPage } from '../lib/donationPrompt';
import { languageTag, siteLanguage, type SiteLanguage } from '../lib/siteLanguages';

const copy = {
  en: {
    title: 'Enjoying Yamalverse?',
    body: 'A coffee helps cover hosting and keeps every match in the archive free to explore.',
    donate: 'Buy me a coffee', close: 'Dismiss',
  },
  es: {
    title: '¿Te gusta Yamalverse?',
    body: 'Con un café ayudas a pagar el alojamiento y a mantener gratis el archivo de partidos.',
    donate: 'Invítame a un café', close: 'Cerrar',
  },
  fr: {
    title: 'Yamalverse vous plaît ?',
    body: 'Un café aide à financer l’hébergement et à garder les archives des matchs en accès libre.',
    donate: 'M’offrir un café', close: 'Fermer',
  },
  pt: {
    title: 'Curtindo o Yamalverse?',
    body: 'Um café ajuda a pagar a hospedagem e a manter o arquivo de jogos gratuito.',
    donate: 'Me pague um café', close: 'Fechar',
  },
  ca: {
    title: 'T’agrada Yamalverse?',
    body: 'Amb un cafè ajudes a pagar l’allotjament i a mantenir gratuït l’arxiu de partits.',
    donate: 'Convida’m a un cafè', close: 'Tanca',
  },
} satisfies Record<SiteLanguage, { title: string; body: string; donate: string; close: string }>;

function hasContent() {
  return document.querySelector('#page-content main h1') !== null &&
    !document.querySelector('#page-content [role="alert"], #page-content .next-error-h1');
}

function PagePrompt({ pathname }: { pathname: string }) {
  const [visible, setVisible] = useState(false);
  const viewed = useRef(false);
  const closed = useRef(false);

  function finish(action: 'prompt_click' | 'prompt_dismiss') {
    if (closed.current) return;
    closed.current = true;
    track(action);
    setVisible(false);
  }

  useEffect(() => {
    if (!hasContent() || !visitDonationPage(pathname, window)) return;
    const timer = window.setTimeout(() => {
      if (document.hidden || !hasContent() || document.querySelector('dialog[open], [aria-modal="true"], [data-cookie-banner]')) return;
      if (document.activeElement?.matches('input, textarea, select, [contenteditable="true"]')) return;
      if (claimDonationPrompt(window)) setVisible(true);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  useEffect(() => {
    if (!visible) return;
    if (!viewed.current) {
      viewed.current = true;
      track('prompt_view');
    }
    function dismiss(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open], [aria-modal="true"]')) finish('prompt_dismiss');
    }
    window.addEventListener('keydown', dismiss);
    return () => window.removeEventListener('keydown', dismiss);
  }, [visible]);

  if (!visible) return null;
  const language = siteLanguage(pathname);
  const text = copy[language];
  return (
    <aside lang={languageTag[language]} aria-labelledby="support-title"
      className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 mx-auto max-h-[70dvh] max-w-sm overflow-y-auto rounded-2xl border border-white/15 bg-[#141b35] p-4 text-white shadow-xl shadow-black/35 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 motion-safe:duration-200 sm:right-6 sm:bottom-6 sm:left-auto sm:p-5 print:hidden">
      <button type="button" aria-label={text.close} onClick={() => finish('prompt_dismiss')}
        className="absolute top-1.5 right-1.5 flex size-11 items-center justify-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-200">
        <X aria-hidden="true" className="size-5" />
      </button>
      <h2 id="support-title" className="pr-9 text-lg leading-6 font-semibold tracking-tight">{text.title}</h2>
      <p className="mt-1.5 text-sm leading-5 text-slate-200">{text.body}</p>
      <a href="https://buymeacoffee.com/yamalverse" target="_blank" rel="noopener noreferrer" data-donation-prompt="" onClick={() => finish('prompt_click')}
        onAuxClick={event => { if (event.button === 1) finish('prompt_click'); }}
        className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-lg bg-amber-200 px-4 text-sm font-semibold text-slate-950 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-200">
        <Coffee aria-hidden="true" className="size-4" /> {text.donate} <ArrowUpRight aria-hidden="true" className="size-4" />
      </a>
    </aside>
  );
}

export default function DonationPrompt() {
  const pathname = usePathname();
  return <PagePrompt key={pathname} pathname={pathname} />;
}
