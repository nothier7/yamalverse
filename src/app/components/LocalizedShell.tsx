'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { languageTag, siteLanguage } from '../lib/siteLanguages';

const copy = {
  en: ['Skip to content', 'Independent fan archive', 'About Yamalverse'],
  es: ['Saltar al contenido', 'Archivo independiente de aficionados', 'Sobre Yamalverse'],
  fr: ['Aller au contenu', 'Archives indépendantes de supporters', 'À propos de Yamalverse'],
  pt: ['Pular para o conteúdo', 'Arquivo independente de torcedores', 'Sobre o Yamalverse'],
  ca: ['Ves al contingut', 'Arxiu independent d’aficionats', 'Sobre Yamalverse'],
};

export function DocumentLanguage({ children }: { children: ReactNode }) {
  return <html lang={languageTag[siteLanguage(usePathname())]} data-scroll-behavior="smooth">{children}</html>;
}

export function SkipToContent() {
  const lang = siteLanguage(usePathname());
  return (
    <a href="#page-content" className="sr-only focus:not-sr-only focus:fixed focus:top-1 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-white focus:p-3 focus:text-slate-950">
      {copy[lang][0]}
    </a>
  );
}

const englishLinks = [
  ['/dribbles', 'Dribbles'], ['/motm', 'Man of the match'], ['/faqs', 'FAQs'],
  ['/coverage', 'Data coverage'], ['/methodology', 'Methodology'], ['/feedback', 'Feedback'], ['/support', 'Support the site'],
];
const spanishLinks = [
  ['/es/partidos', 'Partidos'], ['/es/temporadas', 'Temporadas'], ['/es/rivales', 'Rivales'],
  ['/es/competiciones', 'Competiciones'],
  ['/es/palmares', 'Palmarés'], ['/es/cobertura', 'Cobertura de datos'], ['/es/metodologia', 'Metodología'], ['/support', 'Apoya el proyecto (EN)'],
];

const links = {
  en: englishLinks, es: spanishLinks,
  fr: [['/fr/matchs', 'Matchs'], ['/fr/couverture', 'Couverture des données'], ['/fr/defense', 'Défense'], ['/support', 'Soutenir le site (EN)']],
  pt: [['/pt/jogos', 'Jogos'], ['/pt/cobertura', 'Cobertura dos dados'], ['/pt/defesa', 'Defesa'], ['/support', 'Apoie o site (EN)']],
  ca: [['/ca/partits', 'Partits'], ['/ca/cobertura', 'Cobertura de dades'], ['/ca/defensa', 'Defensa'], ['/support', 'Dona suport al web (EN)']],
};

export function Footer({ children }: { children?: ReactNode }) {
  const lang = siteLanguage(usePathname());
  return (
    <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-white/10 px-4 py-6 text-sm text-slate-300 sm:px-6">
      <p>Yamalverse · {copy[lang][1]}</p>
      <nav aria-label={copy[lang][2]} className="flex flex-wrap gap-x-5">
        {links[lang].map(([href, label]) => (
          <Link key={href} href={href} hrefLang={lang !== 'en' && href === '/support' ? 'en' : undefined}
            className={`py-2 hover:text-white hover:underline ${href === '/support' ? 'font-medium text-amber-200' : ''}`}>
            {label}
          </Link>
        ))}
        {children}
      </nav>
    </footer>
  );
}
