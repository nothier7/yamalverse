import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import RatingBadge from '../components/RatingBadge';
import type { SiteLanguage } from '../lib/siteLanguages';
import { teamName } from '../lib/footballNames';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { copy } from './copy';
import { shootingHref, type ShootingReport } from '../lib/shooting';
import { labels, percent } from './labels';

const panel = 'min-w-0 rounded-xl border border-white/10 bg-slate-950/50 p-4 sm:p-5';
const rowStyle = 'grid grid-cols-[minmax(0,1fr)_4rem_4rem_3.2rem] items-center gap-2 text-right text-sm max-[365px]:grid-cols-[minmax(0,1fr)_3.2rem_3rem_2.5rem]';
const focus = 'focus-visible:outline-2 focus-visible:outline-indigo-300';

export default function Breakdown({ report, locale }: { report: ShootingReport; locale: SiteLanguage }) {
  const { series, filters, best } = report;
  const names = labels[locale];
  const t = copy[locale];
  return (
    <div className="grid gap-4 tabular-nums lg:grid-cols-2">
      <section className={panel} aria-labelledby="finishing-seasons">
        <h2 id="finishing-seasons" className="text-lg font-semibold tracking-tight">
          {t.periods}
        </h2>
        <p className="mt-1 text-xs leading-5 text-slate-300">{t.filter}</p>
        {(['Club', 'International'] as const).map(scope => {
          const group = series.filter(p => p.scope === scope);
          if (!group.length) return null;
          return (
            <div className="mt-4" key={scope}>
              <div className={rowStyle + ' text-slate-300 [&>*]:text-xs [&>*]:[overflow-wrap:anywhere]'}>
                <h3 className="flex items-center gap-1 font-semibold text-white">
                  <TeamCrest team={scope === 'Club' ? 'Barcelona' : 'Spain'} size={16} />{names[scope]}
                </h3>
                <span>{filters.stat === 'conversion' ? names.goals : names.target} / {locale === 'pt' ? 'chutes' : names.shots.toLowerCase()}</span>
                <span>{filters.stat === 'conversion' ? 'Conv.' : t.shortAccuracy}</span>
                <span>{t.data}</span>
              </div>
              {group.map(({ summary, id, label }) => {
                const line = summary[filters.stat];
                const selected = id === filters.period;
                return (
                  <Link key={id} scroll={false} prefetch={false} aria-current={selected ? 'true' : undefined}
                    href={shootingHref(locale, { ...filters, scope, period: selected ? null : id })}
                    className={rowStyle + ' -mx-2 min-h-11 rounded-lg px-2 hover:bg-white/10 aria-current:bg-indigo-400/15 ' + focus}>
                    <span className="text-left font-medium">{label}</span>
                    <span className="text-slate-200">{line.games ? line.made + '/' + line.shots : '–'}</span>
                    <strong className={filters.stat === 'conversion' ? 'text-teal-200' : 'text-indigo-200'}>{percent(line.rate, locale)}</strong>
                    <span className="text-xs text-slate-300">{line.games}/{summary.games}</span>
                  </Link>
                );
              })}
            </div>
          );
        })}
      </section>
      <section className={panel} aria-labelledby="clinical-games">
        <h2 id="clinical-games" className="text-lg font-semibold tracking-tight">{t.best}</h2>
        <p className="mt-1 text-xs leading-5 text-slate-300">{t.ranking}</p>
        {best.length ? (
          <ol className="mt-2 divide-y divide-white/10">
            {best.map(({ row, shots, goals, rate }) => (
              <li key={row.id}>
                <Link href={gameHref(row.id, locale)} prefetch={false}
                  className={'-mx-2 flex items-center justify-between gap-2 rounded-lg px-2 py-3 text-sm hover:bg-white/5 ' + focus}>
                  <span className="flex min-w-0 items-center gap-2">
                    {row.opponent && <TeamCrest team={row.opponent} size={24} />}
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium">{teamName(row.opponent, locale)}</span>
                      <span className="text-xs text-slate-300">{gameDate(row.date, locale, true)}</span>
                    </span>
                  </span>
                  <span className="ml-auto flex shrink-0 flex-col text-right">
                    <strong className="text-teal-200">{percent(rate, locale)}</strong>
                    <span className="text-xs text-slate-300">{goals}/{shots} {names.shots.toLowerCase()}</span>
                  </span>
                  <RatingBadge rating={row.rating} locale={locale} />
                </Link>
              </li>
            ))}
          </ol>
        ) : <p className="mt-6 text-sm text-slate-300">{t.noGoals}</p>}
      </section>
    </div>
  );
}
