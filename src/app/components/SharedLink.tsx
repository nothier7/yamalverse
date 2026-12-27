'use client';

import { useSyncExternalStore } from 'react';
import type { SiteLanguage } from '../lib/siteLanguages';

// A build-only shell has no project or filters. Hydrate its placeholder first
// so the default numbers and controls never appear for a different URL.
const subscribe = () => () => {};
export function useSharedSearch() {
  return useSyncExternalStore(subscribe, () => window.location.search, () => null);
}

const copy = {
  en: ['Loading your selection…', 'Open the full report'],
  es: ['Cargando tu selección…', 'Abrir el informe completo'],
  fr: ['Chargement de la sélection…', 'Ouvrir le rapport complet'],
  pt: ['A carregar a seleção…', 'Abrir o relatório completo'],
  ca: ['S’està carregant la selecció…', 'Obre l’informe complet'],
};

export function SharedLink({ kind, locale, path }: {
  kind: 'studio' | 'big-games'; locale: SiteLanguage; path: string;
}) {
  return <div data-yv-shell={kind} className="min-h-80 rounded-xl border border-white/10 bg-[#101a32] p-5 text-sm text-slate-200">
    <p role="status">{copy[locale][0]}</p>
    <noscript><a href={path} className="underline">{kind === 'studio' ? 'Open Creator Studio' : copy[locale][1]}</a></noscript>
    <div aria-hidden className="mt-5 grid gap-3 motion-safe:animate-pulse">
      <div className="h-8 w-1/2 rounded bg-white/10"/>
      <div className="h-20 rounded bg-white/5"/>
      <div className="h-24 rounded bg-white/5"/>
    </div>
  </div>;
}
