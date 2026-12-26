'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { englishPath, languageHref, spanishPath, viewParameters } from '../lib/locale';
import { Menu } from '@headlessui/react';
import { ChevronDownIcon } from 'lucide-react';

const navLink = 'inline-flex min-h-11 items-center gap-0.5 rounded-md px-1.5 text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-300 max-[380px]:px-0.5 max-[380px]:text-xs sm:gap-1 sm:px-3';
const activeLink = 'bg-white/10 text-white';
const menuItem = 'flex min-h-10 items-center rounded-md px-3 text-sm text-slate-200 data-[focus]:bg-white/10 aria-[current=page]:bg-indigo-300/15 aria-[current=page]:text-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-300';

const STATS_LINKS = [
  { label: 'Top Right Lamine', href: '/top-right-lamine' },
  { label: 'Yamal, Messi & CR7', href: '/yamal-vs-messi-vs-ronaldo' },
  { label: 'Yamal vs Messi', href: '/yamal-vs-messi' },
  { label: 'Yamal vs Ronaldo', href: '/yamal-vs-ronaldo' },
  { label: 'Progression', href: '/progression' },
  { label: 'Season archive', href: '/seasons' },
  { label: 'Opponents', href: '/opponents' },
  { label: 'Big Games', href: '/big-games' },
  { label: 'Playmaking', href: '/playmaking' },
  { label: 'Passing', href: '/passing' },
  { label: 'Shooting', href: '/shooting' },
  { label: 'Fouls drawn', href: '/fouls-drawn' },
  { label: 'Finals', href: '/finals' },
  { label: 'Knockouts', href: '/knockouts' },
  { label: 'Competitions', href: '/competitions' },
  { label: 'Club stats', href: '/club' },
  { label: 'Spain stats', href: '/international' },
  { label: 'Per 90', href: '/per90' },
  { label: 'Dribbles', href: '/dribbles' },
  { label: 'MOTM', href: '/motm' },
];
const MORE_LINKS = [
  { label: 'Insights', href: '/insights' },
  { label: 'Records', href: '/records' },
  { label: 'FAQs', href: '/faqs' },
  { label: 'Support', href: '/support' },
  { label: 'Feedback', href: '/feedback' },
];
const MAS_LINKS = [
  { label: 'Temporadas', href: '/es/temporadas' },
  { label: 'Grandes partidos', href: '/es/grandes-partidos' },
  { label: 'Creación de juego', href: '/es/creacion-de-juego' },
  { label: 'Pases', href: '/es/pases' },
  { label: 'Remates', href: '/es/remates' },
  { label: 'Faltas recibidas', href: '/es/faltas-recibidas' },
  { label: 'Finales', href: '/es/finales' },
  { label: 'Eliminatorias', href: '/es/eliminatorias' },
  { label: 'Competiciones', href: '/es/competiciones' },
  { label: 'Yamal, Messi y CR7', href: '/es/yamal-vs-messi-vs-ronaldo' },
  { label: 'Yamal vs. Messi', href: '/es/yamal-vs-messi' },
  { label: 'Yamal vs. Ronaldo', href: '/es/yamal-vs-ronaldo' },
];

const Dropdown = ({
  label,
  items,
  pathname,
}: {
  label: string;
  items: readonly { label: string; href: string }[];
  pathname: string;
}) => (
  <Menu as="div" className="relative">
    <Menu.Button
      aria-label={label === 'Más' ? 'Más secciones' : `${label} menu`}
      className={`${navLink} ${items.some(({ href }) => href === pathname || pathname.startsWith(`${href}/`)) ? activeLink : ''}`}
    >
      {label}
      <ChevronDownIcon className="size-3 shrink-0 text-slate-400 sm:size-4" aria-hidden="true" />
    </Menu.Button>
    <Menu.Items className={`absolute ${label === 'Stats' ? 'max-sm:left-0 sm:right-0' : 'right-0'} top-full z-50 mt-1.5 max-h-[calc(100dvh-4rem)] w-44 overflow-y-auto rounded-xl border border-white/10 bg-[#141b35] p-1.5 shadow-xl focus:outline-none max-[370px]:w-40`}>
      {items.map(({ label, href }) => (
        <Menu.Item key={href}>
          <Link href={href} aria-current={pathname === href ? 'page' : undefined} className={menuItem}>
            {label}
          </Link>
        </Menu.Item>
      ))}
    </Menu.Items>
  </Menu>
);


function LanguageLink({ href, spanish }: { href: string; spanish: boolean }) {
  const label = spanish ? 'View in English' : href === '/es' ? 'Inicio en español' : 'Ver en español';
  const language = spanish ? 'en' : 'es';
  return (
    <Link href={href} lang={language} hrefLang={language} title={label} aria-label={label} prefetch={false}
      className={`${navLink} min-w-10 justify-center font-semibold text-indigo-200`}>
      {language.toUpperCase()}
    </Link>
  );
}

function FilteredLanguageLink({ href, spanish }: { href: string; spanish: boolean }) {
  const search = useSearchParams();
  return <LanguageLink href={languageHref(href, search)} spanish={spanish} />;
}

const Navbar = () => {
  const pathname = usePathname();
  const english = englishPath(pathname);
  const spanish = english !== null;
  const home = spanish ? '/es' : '/';
  const translated = english ?? spanishPath(pathname) ?? '/es';
  const archive = spanish ? '/es/partidos' : '/matches';
  const inMatches = pathname === archive || pathname.startsWith(archive + '/');

  return (
    <nav aria-label={spanish ? 'Navegación principal' : 'Main navigation'} className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#0e1226]/90 px-3 backdrop-blur-xl sm:px-6">
      <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-2">
        <Link href={home} aria-current={pathname === home ? 'page' : undefined}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-md font-semibold text-white focus-visible:outline-2 focus-visible:outline-indigo-300"
          aria-label={spanish ? 'Inicio de Yamalverse' : 'Yamalverse home'}>
          <Image
            src="/yamal-logo.png"
            alt=""
            width={36}
            height={36}
            className="size-8 rounded-full sm:size-9"
          />
          <span className="hidden sm:block">Yamalverse</span>
        </Link>
        <div className="flex items-center gap-0.5 sm:gap-1">
          <Link href={archive} aria-current={pathname === archive ? 'page' : undefined}
            className={`${navLink} ${inMatches ? activeLink : ''}`}>
            {spanish ? 'Partidos' : 'Matches'}
          </Link>
          {spanish ? (
            <Link href="/es/rivales" aria-current={pathname === '/es/rivales' ? 'page' : undefined}
              className={`${navLink} ${pathname.startsWith('/es/rivales/') ? activeLink : ''} aria-[current=page]:bg-white/10 aria-[current=page]:text-white`}>Rivales</Link>
          ) : <Dropdown label="Stats" items={STATS_LINKS} pathname={pathname} />}
          <Link href={spanish ? '/es/palmares' : '/honours'} aria-current={(english ?? pathname) === '/honours' ? 'page' : undefined}
            className={`${navLink} aria-[current=page]:bg-white/10 aria-[current=page]:text-white`}>
            {spanish ? 'Palmarés' : 'Honours'}
          </Link>
          <Dropdown label={spanish ? 'Más' : 'More'} items={spanish ? MAS_LINKS : MORE_LINKS} pathname={pathname} />
          {viewParameters(translated) ? (
            <Suspense fallback={<LanguageLink href={translated} spanish={spanish} />}>
              <FilteredLanguageLink href={translated} spanish={spanish} />
            </Suspense>
          ) : <LanguageLink href={translated} spanish={spanish} />}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
