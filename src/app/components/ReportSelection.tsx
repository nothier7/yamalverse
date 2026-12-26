import Link from 'next/link';
import TeamCrest from './TeamCrest';
import type { Locale } from '../lib/locale';
import type { ReportFilters } from '../lib/reportScope';
import Filter from '../shooting/Filter';
import { competitionName, labels } from '../shooting/labels';

const focus = 'focus-visible:outline-2 focus-visible:outline-indigo-300';

export default function ReportSelection({ report, locale, href }: {
  report: { filters: ReportFilters; competitions: string[]; series: { scope: ReportFilters['scope']; id: string; label: string }[] };
  locale: Locale;
  href: (filters: ReportFilters) => string;
}) {
  const es = locale === 'es';
  const names = labels[locale];
  const { filters, series, competitions } = report;
  const value = href(filters);
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
      <nav aria-label={es ? 'Equipo' : 'Team'} className="flex rounded-lg bg-slate-950/60 p-1">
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
        <Filter label={es ? 'Período' : 'Period'} value={value} choices={[
          { href: href({ ...filters, period: null }), name: es ? 'Toda la carrera' : 'Career' },
          ...series.map(p => ({ href: href({ ...filters, scope: p.scope, period: p.id }),
            name: (filters.scope === 'all' ? names[p.scope] + ' · ' : '') + p.label })),
        ]} />
        <Filter label={es ? 'Competición' : 'Competition'} value={value} choices={['', ...competitions].map(competition => ({
          href: href({ ...filters, competition }),
          name: competition ? competitionName(competition, locale) : names.competition,
        }))} />
      </div>
    </div>
  );
}
