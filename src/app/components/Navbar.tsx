'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useSearchParams } from 'next/navigation';
import { Suspense } from 'react';
import { reportLinks } from '../lib/reportLinks';
import { siteLanguages, canonicalPath, languageNames, languageTag, localizedPath, siteLanguage, type SiteLanguage } from '../lib/siteLanguages';
import { languageHref, viewParameters } from '../lib/locale';
import { Menu } from '@headlessui/react';
import { ChevronDownIcon } from 'lucide-react';

const navLink = 'inline-flex min-h-11 items-center gap-0.5 rounded-md px-1.5 text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-300 max-[380px]:px-0.5 max-[380px]:text-xs sm:gap-1 sm:px-3';
const activeLink = 'bg-white/10 text-white';
const menuItem = 'flex min-h-10 items-center rounded-md px-3 text-sm text-slate-200 data-[focus]:bg-white/10 aria-[current=page]:bg-indigo-300/15 aria-[current=page]:text-indigo-100 focus-visible:outline-2 focus-visible:outline-indigo-300';

const STATS_LINKS = [
  { label: 'Chart builder', href: '/chart-builder' },
  { label: 'Young stars', href: '/young-stars' },
  { label: 'Top Right Lamine', href: '/top-right-lamine' },
  { label: 'Yamal, Messi & CR7', href: '/yamal-vs-messi-vs-ronaldo' },
  { label: 'Yamal vs Messi', href: '/yamal-vs-messi' },
  { label: 'Yamal vs Ronaldo', href: '/yamal-vs-ronaldo' },
  { label: 'Progression', href: '/progression' },
  { label: 'Season archive', href: '/seasons' },
  { label: 'Opponents', href: '/opponents' },
  { label: 'Match Calendar', href: '/calendar' },
  { label: 'Stat Cards', href: '/stat-cards' },
  { label: 'Big Games', href: '/big-games' },
  { label: 'Playmaking', href: '/playmaking' },
  { label: 'Defense & recoveries', href: '/defense' },
  { label: 'Passing', href: '/passing' },
  { label: 'Speed & distance', href: '/speed' },
  { label: 'Pitch maps', href: '/pitch-maps' },
  { label: 'Off the ball', href: '/movement' },
  { label: 'Availability', href: '/availability' },
  { label: 'Chemistry', href: '/chemistry' },
  { label: 'Attacking threat', href: '/attacking-threat' },
  { label: 'Shot map', href: '/shooting/shot-map' },
  { label: 'Goalkeeper battles', href: '/shooting/goalkeepers' },
  { label: 'Goal combinations', href: '/chemistry/goal-combinations' },
  { label: 'Shot evolution', href: '/shooting/evolution' },
  { label: 'Line-breaking passes', href: '/passing/line-breaking' },
  { label: 'Finishing', href: '/finishing' },
  { label: 'Shooting', href: '/shooting' },
  { label: 'xG & xA', href: '/shooting/xg-xa' },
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
  { label: 'Data coverage', href: '/coverage' },
  { label: 'FAQs', href: '/faqs' },
  { label: 'Support', href: '/support' },
  { label: 'Feedback', href: '/feedback' },
];
const MAS_LINKS = [
  { label: 'Lamine arriba a la derecha', href: '/es/top-right-lamine' },
  { label: 'Temporadas', href: '/es/temporadas' },
  { label: 'Calendario', href: '/es/calendario' },
  { label: 'Tarjetas de estadísticas', href: '/es/tarjetas' },
  { label: 'Grandes partidos', href: '/es/grandes-partidos' },
  { label: 'Creación de juego', href: '/es/creacion-de-juego' },
  { label: 'Defensa y recuperaciones', href: '/es/defensa' },
  { label: 'Pases', href: '/es/pases' },
  { label: 'Velocidad y distancia', href: '/es/velocidad' },
  { label: 'Mapas de campo', href: '/es/mapas-de-campo' },
  { label: 'Sin balón', href: '/es/movimiento' },
  { label: 'Disponibilidad', href: '/es/disponibilidad' },
  { label: 'Química', href: '/es/quimica' },
  { label: 'Amenaza ofensiva', href: '/es/amenaza-ofensiva' },
  { label: 'Mapa de remates', href: '/es/remates/mapa' },
  { label: 'Duelos con porteros', href: '/es/remates/porteros' },
  { label: 'Combinaciones de gol', href: '/es/quimica/combinaciones-de-gol' },
  { label: 'Evolución del remate', href: '/es/remates/evolucion' },
  { label: 'Pases que rompen líneas', href: '/es/pases/romper-lineas' },
  { label: 'Definición', href: '/es/definicion' },
  { label: 'Regates', href: '/es/regates' },
  { label: 'Cobertura de datos', href: '/es/cobertura' },
  { label: 'Remates', href: '/es/remates' },
  { label: 'xG y xA', href: '/es/remates/xg-xa' },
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
  description,
}: {
  label: string;
  description?: string;
  items: readonly { label: string; href: string }[];
  pathname: string;
}) => (
  <Menu as="div" className="relative">
    <Menu.Button
      aria-label={description ?? (label === 'Más' ? 'Más secciones' : `${label} menu`)}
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
      <Menu.Button aria-label={navigation[current][4] + ': ' + languageNames[current]}
        className={navLink + ' font-semibold text-indigo-200'}>
        {current.toUpperCase()} <ChevronDownIcon aria-hidden className="size-3" />
      </Menu.Button>
      <Menu.Items className="absolute top-full right-0 z-50 mt-1.5 w-44 rounded-xl border border-white/10 bg-[#141b35] p-1.5 shadow-xl focus:outline-none">
        {siteLanguages.map(lang => {
          const target = localizedPath(path, lang);
          const href = target && search ? languageHref(target, search) : target ?? localizedPath('/', lang)!;
          return (
            <Menu.Item key={lang}>
              <Link className={menuItem} href={href} lang={languageTag[lang]} hrefLang={languageTag[lang]}
                prefetch={false} aria-current={lang === current ? 'page' : undefined}>
                {languageNames[lang]}{!target && ' · ' + (lang === 'es' ? 'Inicio' : lang === 'fr' ? 'Accueil' : lang === 'ca' ? 'Inici' : 'Início')}
              </Link>
            </Menu.Item>
          );
        })}
      </Menu.Items>
    </Menu>
  );
}

function FilteredLanguageMenu(props: MenuProps) {
  const search = useSearchParams();
  return <LanguageMenu {...props} search={search} />;
}

const Navbar = () => {
  const pathname = usePathname();
  const current = siteLanguage(pathname);
  const path = canonicalPath(pathname);
  const spanish = current === 'es';
  const [nav, start, matches, defense] = navigation[current];
  const reports = current !== 'en' && current !== 'es' ? reportLinks(current) : null;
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
            {matches}
          </Link>
          {reports ? <>
            <Link href={localizedPath('/defense', current)!} className={navLink + ' aria-[current=page]:bg-white/10 aria-[current=page]:text-white'}
              aria-current={path === '/defense' ? 'page' : undefined}>{defense}</Link>
            <Dropdown {...reports} description={reports.label} pathname={pathname} />
          </> : <>
            {spanish ? (
              <Link href="/es/rivales" aria-current={pathname === '/es/rivales' ? 'page' : undefined}
                className={`${navLink} ${pathname.startsWith('/es/rivales/') ? activeLink : ''} aria-[current=page]:bg-white/10 aria-[current=page]:text-white`}>Rivales</Link>
            ) : <Dropdown label="Stats" items={STATS_LINKS} pathname={pathname} />}
            <Link href={spanish ? '/es/palmares' : '/honours'} aria-current={path === '/honours' ? 'page' : undefined}
              className={`${navLink} aria-[current=page]:bg-white/10 aria-[current=page]:text-white`}>
              {spanish ? 'Palmarés' : 'Honours'}
            </Link>
            <Dropdown label={spanish ? 'Más' : 'More'} items={spanish ? MAS_LINKS : MORE_LINKS} pathname={pathname} />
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
