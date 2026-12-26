import Link from 'next/link';
import TeamCrest from './TeamCrest';
import type { SiteLanguage } from '../lib/siteLanguages';
import { competitionName } from '../lib/footballNames';
import type { ReportFilters } from '../lib/reportScope';
import Filter from '../shooting/Filter';
import { labels } from '../shooting/labels';

const focus = 'focus-visible:outline-2 focus-visible:outline-indigo-300';

export default function ReportSelection({ report, locale, href }: {
  report: { filters: ReportFilters; competitions: string[]; series: { scope: ReportFilters['scope']; id: string; label: string }[] };
  locale: SiteLanguage;
  href: (filters: ReportFilters) => string;
}) {
  const names = {
    ...labels,
    fr: { all: 'Tous', Club: 'Barcelone', International: 'Espagne', competition: 'Compétitions' },
    pt: { all: 'Todos', Club: 'Barcelona', International: 'Espanha', competition: 'Competições' },
    ca: { all: 'Tots', Club: 'Barcelona', International: 'Espanya', competition: 'Competicions' },
  }[locale];
  const [team, period, career, tournament] = {
    en: ['Team', 'Period', 'Career', 'Competition'],
    es: ['Equipo', 'Período', 'Toda la carrera', 'Competición'],
    fr: ['Équipe', 'Période', 'Carrière', 'Compétition'],
    pt: ['Equipe', 'Período', 'Carreira', 'Competição'],
    ca: ['Equip', 'Període', 'Trajectòria', 'Competició'],
  }[locale];
  const { filters, series, competitions } = report;
  const value = href(filters);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <nav aria-label={team} className="flex rounded-lg bg-slate-950/60 p-1">
        {(['all', 'Club', 'International'] as const).map(scope => (
          <Link key={scope} prefetch={false} scroll={false} aria-current={filters.scope === scope ? 'true' : undefined}
            href={href({ ...filters, scope, period: null, competition: '' })}
            className={'flex min-h-10 items-center gap-1.5 rounded-md px-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 aria-current:bg-slate-700 aria-current:text-white ' + focus}>
            {scope !== 'all' && <TeamCrest team={scope === 'Club' ? 'Barcelona' : 'Spain'} size={18} className="max-[375px]:hidden" />}
            {names[scope]}
          </Link>
        ))}
      </nav>
      <div className="grid w-full min-w-0 grid-cols-2 gap-2 md:w-auto">
        <Filter label={period} value={value} choices={[
          { href: href({ ...filters, period: null }), name: career },
          ...series.map(p => ({ href: href({ ...filters, scope: p.scope, period: p.id }),
            name: (filters.scope === 'all' ? names[p.scope] + ' · ' : '') + p.label })),
        ]} />
        <Filter label={tournament} value={value} choices={['', ...competitions].map(competition => ({
          href: href({ ...filters, competition }),
          name: competition ? competitionName(competition, locale) : names.competition,
        }))} />
      </div>
    </div>
  );
}
