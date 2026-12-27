'use client';

import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import {
  Activity, ArrowRight, CalendarDays, ChartNoAxesCombined, ChevronDown,
  Goal, Search, Trophy, Waypoints, X,
} from 'lucide-react';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { explorerPath, statsDirectory, type DirectoryRoster } from '../lib/statsDirectory';

const icons = { direct: Search, matches: CalendarDays, shots: Goal, creation: Waypoints, comparison: ChartNoAxesCombined, movement: Activity, career: Trophy };
const copy = {
  en: {
    example: 'Raphinha, Real Madrid, late goals…',
    button: 'Stats', menu: 'Stats menu', title: 'Explore stats', all: 'All stats', search: 'Search stats',
    clear: 'Clear search', empty: 'No matching reports', results: 'Results', close: 'Close',
  },
  es: {
    example: 'Raphinha, Real Madrid, goles tardíos…',
    button: 'Datos', menu: 'Datos y estadísticas', title: 'Estadísticas', all: 'Ver todas', search: 'Buscar estadísticas',
    clear: 'Borrar búsqueda', empty: 'No hay resultados', results: 'Resultados', close: 'Cerrar',
  },
  fr: {
    example: 'Raphinha, Real Madrid, buts tardifs…',
    button: 'Analyses', menu: 'Analyses', title: 'Analyses', all: 'Tout voir', search: 'Rechercher une statistique',
    clear: 'Effacer la recherche', empty: 'Aucun résultat', results: 'Résultats', close: 'Fermer',
  },
  pt: {
    example: 'Raphinha, Real Madrid, gols tardios…',
    button: 'Análises', menu: 'Análises', title: 'Análises', all: 'Ver todas', search: 'Buscar estatísticas',
    clear: 'Limpar busca', empty: 'Nenhum resultado', results: 'Resultados', close: 'Fechar',
  },
  ca: {
    example: 'Raphinha, Madrid, gols tardans…',
    button: 'Anàlisi', menu: 'Anàlisi', title: 'Anàlisi', all: 'Veure-ho tot', search: 'Cerca estadístiques',
    clear: 'Esborra la cerca', empty: 'Cap resultat', results: 'Resultats', close: 'Tanca',
  },
};

type Props = { locale: SiteLanguage; roster: DirectoryRoster };
type Menu = { pathname: string; close: () => void };
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-sky-300';

function DirectoryContent({ locale, menu, roster }: Props & { menu?: Menu }) {
  const text = copy[locale];
  const [query, setQuery] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const groups = statsDirectory(locale, query, roster);
  const count = groups.reduce((sum, group) => sum + group.items.length, 0);

  function clear() {
    setQuery('');
    input.current?.focus();
  }

  return <>
    <div className="flex shrink-0 items-center gap-3 border-b border-white/10 pb-4 sm:gap-5">
      <div className="flex min-w-0 flex-1 items-center rounded-lg border border-white/15 bg-[#0a1025] pl-3 focus-within:border-sky-300">
        <Search className="size-4 shrink-0 text-slate-400" aria-hidden />
        <input
          type="text" role="searchbox" aria-label={text.search} placeholder={text.example}
          ref={input} value={query} data-autofocus={menu ? '' : undefined}
          className="h-11 min-w-0 flex-1 px-3 text-base text-white outline-none placeholder:text-slate-400"
          onChange={event => {
            setQuery(event.target.value);
            if (results.current) results.current.scrollTop = 0;
          }}
          onKeyDown={event => {
            if (event.nativeEvent.isComposing) return;
            if (!menu && event.key === 'Escape') clear();
            const first = results.current?.querySelector('a');
            if (event.key === 'ArrowDown' && first) {
              event.preventDefault();
              first.focus();
            }
            if (event.key === 'Enter' && query.trim()) first?.click();
          }}
        />
        {query && <button type="button" aria-label={text.clear} onClick={clear}
          className={`grid size-11 place-items-center rounded-lg text-slate-300 hover:text-white ${focus}`}>
          <X className="size-4" aria-hidden />
        </button>}
      </div>
      <span role="status" className="text-sm text-slate-300">
        <span className="max-sm:sr-only">{text.results}: </span>
        <strong className="text-base font-semibold tabular-nums text-amber-300">{count}</strong>
      </span>
    </div>
    <div ref={results} className={menu ? 'min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:thin]' : ''}>
      {count === 0 ? (
        <div className="py-12 text-center">
          <p className="font-medium">{text.empty}</p>
          <button type="button" className={`min-h-11 rounded-md px-2 text-sm text-sky-300 hover:underline ${focus}`}
            onClick={clear}>{text.clear}</button>
        </div>
      ) : (
        <div className="grid gap-x-8 gap-y-6 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          {groups.map(({ key, title, items }) => {
            const Icon = icons[key];
            return <section key={key}>
              <h2 className="mb-1.5 flex items-center gap-2 px-2 text-base font-semibold text-white">
                <Icon className="size-4 shrink-0 text-sky-300" aria-hidden />{title}
              </h2>
              <ul>
                {items.map(({ label, href, englishOnly }) => (
                  <li key={href}>
                    <Link href={href} prefetch={false} onNavigate={menu?.close} hrefLang={englishOnly ? 'en' : undefined}
                      aria-current={menu?.pathname === href ? 'page' : undefined}
                      className={`flex min-h-11 items-center rounded-md px-2 text-sm text-slate-300 hover:bg-white/10 hover:text-white aria-[current=page]:bg-sky-300/10 aria-[current=page]:text-sky-200 sm:min-h-8 ${focus}`}>
                      {label}
                      {englishOnly && <span className="ml-2 text-xs text-slate-400" lang="en">EN</span>}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>;
          })}
        </div>
      )}
    </div>
  </>;
}

export default function StatsDirectory({ locale, roster }: Props) {
  return <div className="rounded-2xl border border-white/10 bg-[#111932] p-4 sm:p-6">
    <DirectoryContent locale={locale} roster={roster} />
  </div>;
}

export function StatsMenu({ locale, pathname, className, roster }: Props & { pathname: string; className: string }) {
  const [open, setOpen] = useState(false);
  const text = copy[locale];
  const explorer = localizedPath(explorerPath, locale)!;
  function close() { setOpen(false); }

  return <>
    <button type="button" aria-label={text.menu} aria-haspopup="dialog" aria-expanded={open}
      onClick={() => setOpen(true)} className={`${className} ${pathname === explorer ? 'bg-white/10 text-white' : ''}`}>
      {text.button}
      <ChevronDown className="size-3 shrink-0 text-slate-400 sm:size-4" aria-hidden />
    </button>
    <Dialog open={open} onClose={close} className="relative z-[80] text-white">
      <DialogBackdrop transition className="fixed inset-0 bg-[#050a18]/75 backdrop-blur-sm motion-safe:transition-opacity data-[closed]:opacity-0" />
      <div className="fixed inset-0 flex items-start justify-center sm:px-5 sm:pt-16">
        <DialogPanel transition
          className="flex max-h-dvh w-full max-w-5xl flex-col border border-white/10 bg-[#111932] px-4 pb-4 shadow-2xl motion-safe:transition motion-safe:duration-150 data-[closed]:opacity-0 sm:max-h-[calc(100dvh-5rem)] sm:rounded-2xl sm:px-6 sm:pb-6">
          <div className="flex shrink-0 items-center gap-3 py-2">
            <DialogTitle className="flex-1 text-lg font-semibold tracking-tight">{text.title}</DialogTitle>
            <Link href={explorer} onNavigate={close} prefetch={false}
              className={`inline-flex min-h-11 items-center gap-1 rounded-md text-sm text-sky-300 hover:underline ${focus}`}>
              {text.all} <ArrowRight className="size-4" aria-hidden />
            </Link>
            <button type="button" aria-label={text.close} onClick={close}
              className={`-mr-2 grid size-11 place-items-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white ${focus}`}>
              <X className="size-5" aria-hidden />
            </button>
          </div>
          <DirectoryContent locale={locale} roster={roster} menu={{ pathname, close }} />
        </DialogPanel>
      </div>
    </Dialog>
  </>;
}
