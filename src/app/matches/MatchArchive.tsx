import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { MatchRow } from '../components/RecentFormSection';
import { archiveHref, type ArchiveView } from '../lib/matchArchive';
import ArchiveControls from './ArchiveControls';
import type { SiteLanguage } from '../lib/siteLanguages';

const copy = {
  en: { title: 'Match log', one: 'match', many: 'matches', empty: 'No matches have been logged yet.', none: 'No matches found for these filters.',
    pages: 'Match log pages', page: 'Page', of: 'of', prev: 'Previous', next: 'Next' },
  es: { title: 'Historial', one: 'partido', many: 'partidos', empty: 'Aún no hay partidos registrados.', none: 'No hay partidos con estos filtros.',
    pages: 'Páginas del historial', page: 'Página', of: 'de', prev: 'Anterior', next: 'Siguiente' },
  fr: { title: 'Historique', one: 'match', many: 'matchs', empty: 'Aucun match enregistré.', none: 'Aucun match ne correspond à ces filtres.',
    pages: 'Pages de l’historique', page: 'Page', of: 'sur', prev: 'Précédente', next: 'Suivante' },
  pt: { title: 'Histórico', one: 'jogo', many: 'jogos', empty: 'Nenhum jogo registrado.', none: 'Nenhum jogo encontrado com esses filtros.',
    pages: 'Páginas do histórico', page: 'Página', of: 'de', prev: 'Anterior', next: 'Próxima' },
  ca: { title: 'Historial', one: 'partit', many: 'partits', empty: 'Encara no hi ha partits registrats.', none: 'No hi ha partits amb aquests filtres.',
    pages: 'Pàgines de l’historial', page: 'Pàgina', of: 'de', prev: 'Anterior', next: 'Següent' },
};

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const PAGE_LINK = `inline-flex min-h-10 items-center gap-1 rounded-md border border-white/10 px-2.5 text-xs font-medium text-slate-100 hover:bg-white/10 ${FOCUS}`;

export default function MatchArchive({ view, locale = 'en' }: { view: ArchiveView; locale?: SiteLanguage }) {
  const t = copy[locale];
  const { archive, filters, options, hasMatches } = view;
  const pageHref = (page: number) => archiveHref({ ...filters, page }, locale);

  return (
    <>
      <ArchiveControls initialFilters={filters} optionsByScope={options} locale={locale} />
      <section id="match-results" aria-labelledby="match-results-title" className="scroll-mt-20 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
        <div className="flex items-center justify-between gap-2 px-3 py-3 sm:px-4">
          <h2 id="match-results-title" className="font-semibold text-white">{t.title}</h2>
          <p role="status" className="text-xs tabular-nums text-slate-400">
            {archive.total} {archive.total === 1 ? t.one : t.many}
          </p>
        </div>
        {!archive.total ? (
          <p className="border-t border-white/10 px-4 py-8 text-sm text-slate-300">
            {hasMatches ? t.none : t.empty}
          </p>
        ) : archive.groups.map(({ label, matches: group }) => (
          <section key={label} aria-label={label}>
            <h3 className="border-y border-white/10 bg-white/[0.035] px-3 py-2 text-xs font-semibold text-slate-300 sm:px-4">{label}</h3>
            <ol className="divide-y divide-white/10">
              {group.map((match) => <MatchRow key={match.id} match={match} locale={locale} archive />)}
            </ol>
          </section>
        ))}
        {archive.pageCount > 1 ? (
          <nav aria-label={t.pages} className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-3 sm:px-4">
            <p className="text-xs tabular-nums text-slate-400">{t.page} {archive.page} {t.of} {archive.pageCount}</p>
            <div className="flex items-center gap-2">
              {archive.page > 1 ? (
                <Link rel="prev" href={pageHref(archive.page - 1)} prefetch={false} className={PAGE_LINK}>
                  <ChevronLeft aria-hidden="true" className="size-4" /> {t.prev}
                </Link>
              ) : null}
              {archive.page < archive.pageCount ? (
                <Link rel="next" href={pageHref(archive.page + 1)} prefetch={false} className={PAGE_LINK}>
                  {t.next} <ChevronRight aria-hidden="true" className="size-4" />
                </Link>
              ) : null}
            </div>
          </nav>
        ) : null}
      </section>
    </>
  );
}
