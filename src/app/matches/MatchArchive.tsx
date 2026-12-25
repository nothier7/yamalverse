import { ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { MatchRow } from '../components/RecentFormSection';
import { archiveHref, type ArchiveView } from '../lib/matchArchive';
import ArchiveControls from './ArchiveControls';
import type { Locale } from '../lib/locale';

const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const PAGE_LINK = `inline-flex min-h-10 items-center gap-1 rounded-md border border-white/10 px-2.5 text-xs font-medium text-slate-100 hover:bg-white/10 ${FOCUS}`;

export default function MatchArchive({ view, locale = 'en' }: { view: ArchiveView; locale?: Locale }) {
  const es = locale === 'es';
  const { archive, filters, options, hasMatches } = view;
  const pageHref = (page: number) => archiveHref({ ...filters, page }, locale);
  const empty = es ? 'Aún no hay partidos registrados.' : 'No matches have been logged yet.';
  const none = es ? 'No hay partidos con estos filtros.' : 'No matches found for these filters.';

  return (
    <>
      <ArchiveControls initialFilters={filters} optionsByScope={options} locale={locale} />
      <section id="match-results" aria-labelledby="match-results-title" className="scroll-mt-20 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
        <div className="flex items-center justify-between gap-2 px-3 py-3 sm:px-4">
          <h2 id="match-results-title" className="font-semibold text-white">{es ? 'Historial' : 'Match log'}</h2>
          <p role="status" className="text-xs tabular-nums text-slate-400">
            {archive.total} {es ? archive.total === 1 ? 'partido' : 'partidos' : archive.total === 1 ? 'match' : 'matches'}
          </p>
        </div>
        {!archive.total ? (
          <p className="border-t border-white/10 px-4 py-8 text-sm text-slate-300">
            {hasMatches ? none : empty}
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
          <nav aria-label={es ? 'Páginas del historial' : 'Match log pages'} className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-3 sm:px-4">
            <p className="text-xs tabular-nums text-slate-400">{es ? 'Página' : 'Page'} {archive.page} {es ? 'de' : 'of'} {archive.pageCount}</p>
            <div className="flex items-center gap-2">
              {archive.page > 1 ? (
                <Link rel="prev" href={pageHref(archive.page - 1)} prefetch={false} className={PAGE_LINK}>
                  <ChevronLeft aria-hidden="true" className="size-4" /> {es ? 'Anterior' : 'Previous'}
                </Link>
              ) : null}
              {archive.page < archive.pageCount ? (
                <Link rel="next" href={pageHref(archive.page + 1)} prefetch={false} className={PAGE_LINK}>
                  {es ? 'Siguiente' : 'Next'} <ChevronRight aria-hidden="true" className="size-4" />
                </Link>
              ) : null}
            </div>
          </nav>
        ) : null}
      </section>
    </>
  );
}
