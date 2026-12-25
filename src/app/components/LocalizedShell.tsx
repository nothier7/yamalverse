'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

function useSpanish() {
  const path = usePathname();
  return path === '/es' || path.startsWith('/es/');
}

export function DocumentLanguage({ children }: { children: ReactNode }) {
  return <html lang={useSpanish() ? 'es' : 'en'}>{children}</html>;
}

export function SkipToContent() {
  const spanish = useSpanish();
  return (
    <a href="#page-content" className="sr-only focus:not-sr-only focus:fixed focus:top-1 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-white focus:p-3 focus:text-slate-950">
      {spanish ? 'Saltar al contenido' : 'Skip to content'}
    </a>
  );
}

const englishLinks = [
  ['/dribbles', 'Dribbles'], ['/motm', 'Man of the match'], ['/faqs', 'FAQs'],
  ['/methodology', 'Sources & coverage'], ['/feedback', 'Feedback'], ['/support', 'Support the site'],
];
const spanishLinks = [
  ['/es/partidos', 'Partidos'], ['/es/temporadas', 'Temporadas'], ['/es/rivales', 'Rivales'],
  ['/es/competiciones', 'Competiciones'],
  ['/es/palmares', 'Palmarés'], ['/es/metodologia', 'Fuentes y cobertura'], ['/support', 'Apoya el proyecto (EN)'],
];

export function Footer() {
  const spanish = useSpanish();
  return (
    <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-white/10 px-4 py-6 text-sm text-slate-300 sm:px-6">
      <p>Yamalverse · {spanish ? 'Archivo independiente de aficionados' : 'Independent fan archive'}</p>
      <nav aria-label={spanish ? 'Sobre Yamalverse' : 'About Yamalverse'} className="flex flex-wrap gap-x-5">
        {(spanish ? spanishLinks : englishLinks).map(([href, label]) => (
          <Link key={href} href={href} hrefLang={spanish && !href.startsWith('/es/') ? 'en' : undefined}
            className={`py-2 hover:text-white hover:underline ${href === '/support' ? 'font-medium text-amber-200' : ''}`}>
            {label}
          </Link>
        ))}
      </nav>
    </footer>
  );
}
