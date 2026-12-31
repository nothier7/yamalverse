'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { StatsMenu } from './StatsDirectory';
import { browserLogo } from './browserLogos';
import type { DirectoryRoster } from '../lib/statsDirectory';
import { siteLanguages, canonicalPath, languageNames, languageTag, localizedPath, siteLanguage, type SiteLanguage } from '../lib/siteLanguages';
import { languageHref, viewParameters } from '../lib/locale';
import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/react';
import { ChevronDownIcon, Gamepad2 } from 'lucide-react';

const navLink = 'inline-flex min-h-11 items-center gap-0.5 rounded-md px-1.5 text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-300 max-[420px]:px-0.5 max-[420px]:text-xs sm:gap-1 sm:px-3';
const activeLink = 'bg-white/10 text-white';
const menuItem = 'flex min-h-10 items-center rounded-md px-3 text-sm text-slate-200 data-[focus]:bg-white/10 aria-[current=page]:bg-indigo-300/15 aria-[current=page]:text-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-300';

const MORE_LINKS = [
  { label: 'Creator Studio', href: '/studio' },
  { label: 'Insights', href: '/insights' },
  { label: 'Records', href: '/records' },
  { label: 'Data coverage', href: '/coverage' },
  { label: 'FAQs', href: '/faqs' },
  { label: 'Support', href: '/support' },
  { label: 'Feedback', href: '/feedback' },
];

const MoreMenu = ({ pathname }: { pathname: string }) => (
  <Menu as="div" className="relative">
    <MenuButton
      aria-label="More menu"
      className={`${navLink} ${MORE_LINKS.some(({ href }) => href === pathname || pathname.startsWith(`${href}/`)) ? activeLink : ''}`}
    >
      More
      <ChevronDownIcon className="size-3 shrink-0 text-slate-400 sm:size-4" aria-hidden="true" />
    </MenuButton>
    <MenuItems className="absolute right-0 top-full z-50 mt-1.5 max-h-[calc(100dvh-4rem)] w-44 overflow-y-auto rounded-xl border border-white/10 bg-[#141b35] p-1.5 shadow-xl focus:outline-none max-[370px]:w-40">
      {MORE_LINKS.map(({ label, href }) => (
        <MenuItem key={href}>
          <Link href={href} aria-current={pathname === href ? 'page' : undefined} className={menuItem}>
            {label}
          </Link>
        </MenuItem>
      ))}
    </MenuItems>
  </Menu>
);


const navigation = {
  en: ['Main navigation', 'Yamalverse home', 'Matches', 'Defense', 'Language'],
  es: ['Navegación principal', 'Inicio de Yamalverse', 'Partidos', 'Defensa', 'Idioma'],
  fr: ['Navigation principale', 'Accueil de Yamalverse', 'Matchs', 'Défense', 'Langue'],
  pt: ['Navegação principal', 'Início do Yamalverse', 'Jogos', 'Defesa', 'Idioma'],
  ca: ['Navegació principal', 'Inici de Yamalverse', 'Partits', 'Defensa', 'Idioma'],
};

type MenuProps = { path: string; current: SiteLanguage };
function LanguageMenu({ path, current, search }: MenuProps & { search?: Pick<URLSearchParams, 'getAll'> }) {
  return (
    <Menu as="div" className="relative">
      <MenuButton aria-label={navigation[current][4] + ': ' + languageNames[current]}
        className={navLink + ' font-semibold text-indigo-200'}>
        {current.toUpperCase()} <ChevronDownIcon aria-hidden className="size-3" />
      </MenuButton>
      <MenuItems className="absolute top-full right-0 z-50 mt-1.5 w-44 rounded-xl border border-white/10 bg-[#141b35] p-1.5 shadow-xl focus:outline-none">
        {siteLanguages.map(lang => {
          const target = localizedPath(path, lang);
          const href = target && search ? languageHref(target, search) : target ?? localizedPath('/', lang)!;
          return (
            <MenuItem key={lang}>
              <Link className={menuItem} href={href} lang={languageTag[lang]} hrefLang={languageTag[lang]}
                prefetch={false} aria-current={lang === current ? 'page' : undefined}>
                {languageNames[lang]}{!target && ' · ' + (lang === 'es' ? 'Inicio' : lang === 'fr' ? 'Accueil' : lang === 'ca' ? 'Inici' : 'Início')}
              </Link>
            </MenuItem>
          );
        })}
      </MenuItems>
    </Menu>
  );
}

function FilteredLanguageMenu(props: MenuProps) {
  const search = useSearchParams();
  return <LanguageMenu {...props} search={search} />;
}

const Navbar = ({ roster }: { roster: DirectoryRoster }) => {
  const pathname = usePathname();
  const current = siteLanguage(pathname);
  const path = canonicalPath(pathname);
  const spanish = current === 'es';
  const [nav, start, matches, defense] = navigation[current];
  const secondary = current !== 'en' && !spanish;
  const home = localizedPath('/', current)!;
  const archive = localizedPath('/matches', current)!;
  const inMatches = pathname === archive || pathname.startsWith(archive + '/');

  return (
    <nav aria-label={nav} className="sticky top-0 z-50 w-full border-b border-white/10 bg-[#0e1226]/90 px-3 backdrop-blur-xl sm:px-6">
      <div className="mx-auto flex min-h-14 max-w-6xl items-center justify-between gap-2">
        <Link href={home} aria-current={pathname === home ? 'page' : undefined}
          className="flex min-h-11 shrink-0 items-center gap-2 rounded-md font-semibold text-white focus-visible:outline-2 focus-visible:outline-indigo-300"
          aria-label={start}>
          <Image
            src={browserLogo('navbar')}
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
            {matches}
          </Link>
          <StatsMenu key={pathname} locale={current} roster={roster} pathname={pathname} className={navLink} />
          {secondary ? <>
            <Link href={localizedPath('/defense', current)!} className={navLink + ' aria-[current=page]:bg-white/10 aria-[current=page]:text-white'}
              aria-current={path === '/defense' ? 'page' : undefined}>{defense}</Link>
          </> : <>
            {spanish && (
              <Link href="/es/rivales" aria-current={pathname === '/es/rivales' ? 'page' : undefined}
                className={`${navLink} max-[370px]:hidden ${pathname.startsWith('/es/rivales/') ? activeLink : ''} aria-[current=page]:bg-white/10 aria-[current=page]:text-white`}>Rivales</Link>
            )}
            <Link href={spanish ? '/es/palmares' : '/honours'} aria-current={path === '/honours' ? 'page' : undefined}
              className={`${navLink} max-[370px]:hidden aria-[current=page]:bg-white/10 aria-[current=page]:text-white`}>
              {spanish ? 'Palmarés' : 'Honours'}
            </Link>
            {!spanish && <>
              <Link href="/games" prefetch={false} aria-label="Games" aria-current={path === '/games' ? 'page' : undefined}
                className={`${navLink} min-w-9 justify-center aria-[current=page]:bg-white/10 aria-[current=page]:text-white`}>
                <Gamepad2 className="size-5 min-[520px]:hidden" aria-hidden />
                <span className="max-[520px]:hidden">Games</span>
              </Link>
              <MoreMenu pathname={pathname} />
            </>}
          </>}
          {viewParameters(path) ? (
            <Suspense fallback={<LanguageMenu path={path} current={current} />}>
              <FilteredLanguageMenu path={path} current={current} />
            </Suspense>
          ) : <LanguageMenu path={path} current={current} />}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
