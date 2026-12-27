import { versionedChart } from '../lib/chartCache';
import Link from 'next/link';
import { sources } from '../localizedGames/sourceLabels';
import PlayActions from '../playmaking/PlayActions';
import ReportSelection from '../components/ReportSelection';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import { shareUrl } from '../lib/engagement';
import { teamName } from '../lib/footballNames';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { defenseHref, defenseImage, defenseParams, type DefenseReport } from '../lib/defense';
import { readDefense, type DefenseProps } from './data';
import { chartName, format, labels } from './labels';

const panel = 'min-w-0 rounded-xl border border-white/10 bg-slate-950/45 p-4 sm:p-5';
const focus = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-200';
type Section = { report: DefenseReport; locale: SiteLanguage };

function Metrics({ report, locale }: Section) {
  const { filters, appearances, overview } = report;
  const { stat, mode } = filters;
  const t = labels[locale];
  return (
    <section className="mt-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-sm text-slate-300">{t.matches} · <span className="font-semibold text-white">{appearances}</span></h2>
        <div className="inline-flex rounded-lg bg-slate-950/70 p-1">
          {(['total', 'per90'] as const).map(m => (
            <Link key={m} scroll={false} prefetch={false} href={defenseHref(locale, { ...filters, mode: m })}
              aria-current={mode === m ? 'true' : undefined}
              className={'rounded-md px-3 py-2 text-sm font-medium text-slate-300 hover:text-white aria-current:bg-slate-700 aria-current:text-white ' + focus}>
              {m === 'total' ? t.totals : t.per90}
            </Link>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {overview.map(item => (
          <Link key={item.key} scroll={false} prefetch={false} href={defenseHref(locale, { ...filters, stat: item.key })}
            aria-current={stat === item.key ? 'true' : undefined}
            className={'group flex min-w-0 flex-col rounded-xl border border-white/10 bg-slate-950/40 p-3 hover:border-white/30 aria-current:border-teal-300/75 aria-current:bg-teal-300/[.07] sm:p-4 ' + focus}>
            <span className="flex-1 text-sm font-medium text-slate-200 group-aria-current:text-teal-200">{t[item.key]}</span>
            <span className="my-1 text-3xl font-semibold tracking-tight sm:text-4xl">{format(item[mode], locale, mode)}</span>
            <span className="text-xs leading-5 text-slate-300">{item.games}/{appearances} {t.matches.toLocaleLowerCase(languageTag[locale])}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function Periods({ report, locale }: Section) {
  const { filters, series } = report;
  const t = labels[locale];
  const max = Math.max(1, ...series.map(p => p.summary[filters.mode] ?? 0));
  return (
    <section className={panel}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="text-lg font-semibold tracking-tight">{t.periods}</h2>
        <span className="text-sm text-teal-200">{t[filters.stat]} · {filters.mode === 'total' ? t.totals : t.per90}</span>
      </div>
      {series.map(p => {
        const team = p.scope === 'Club' ? 'Barcelona' : 'Spain';
        const value = p.summary[filters.mode];
        const current = filters.period === p.id;
        const text = teamName(team, locale);
        return (
          <Link key={p.id} scroll={false} prefetch={false} aria-current={current ? 'true' : undefined}
            href={defenseHref(locale, { ...filters, scope: p.scope, period: current ? null : p.id })}
            className={'-mx-2 grid min-h-11 grid-cols-[5.5rem_1fr_3rem] items-center gap-2 rounded-md px-2 text-sm hover:bg-white/5 aria-current:bg-white/10 sm:gap-4 ' + focus}>
            <span className="flex items-center gap-2">
              <TeamCrest team={team} size={18} /><span className="sr-only">{text} </span>{p.label}
            </span>
            <span className="flex flex-col gap-0.5">
              {p.summary.games < p.appearances && (
                <span className="text-xs text-slate-300">{p.summary.games}/{p.appearances} {t.matches.toLocaleLowerCase(languageTag[locale])}</span>
              )}
              <span className="h-2 rounded-sm bg-slate-700/50">
                {value !== null && <span className={'block h-full rounded-sm ' + (team === 'Spain' ? 'bg-indigo-300' : 'bg-teal-300')}
                  style={{ width: value / max * 100 + '%' }} />}
              </span>
            </span>
            <span className="text-right font-semibold">{format(value, locale, filters.mode)}</span>
            <span className="sr-only">{t.coverage}: {p.summary.games}/{p.appearances}</span>
          </Link>
        );
      })}
    </section>
  );
}

function Leaders({ report, locale }: Section) {
  const t = labels[locale];
  const dates = new Intl.DateTimeFormat(languageTag[locale], { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return (
    <section className={panel}>
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="text-lg font-semibold tracking-tight">{t.best}</h2>
        <span className="text-sm text-teal-200">{t[report.filters.stat]}</span>
      </div>
      {report.best.length === 0 && <p className="text-sm text-slate-300">{t.empty}</p>}
      {report.best.map(({ row, value }) => (
        <Link key={row.id} prefetch={false} href={localizedPath('/matches/' + row.id, locale)!}
          className={'grid grid-cols-[auto_1fr_auto_2ch] items-center gap-3 border-t border-white/10 py-3 hover:bg-white/5 ' + focus}>
          <TeamCrest team={row.opponent} size={26} />
          <div className="min-w-0">
            <div className="font-medium leading-5">{teamName(row.opponent, locale)}</div>
            <div className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-300">
              <TeamCrest team={row.team} size={14} />
              <span>{row.result_score?.replace('-', '–')}</span> · {dates.format(new Date(row.date))} · {row.minutes ?? '–'}′
            </div>
          </div>
          <RatingBadge rating={row.rating} locale={locale} />
          <span className="text-right text-lg font-semibold text-teal-200">{value}</span>
        </Link>
      ))}
    </section>
  );
}

function Recent({ report, locale }: Section) {
  const { recent, filters } = report;
  const max = Math.max(1, ...recent.map(match => match.value ?? 0));
  const t = labels[locale];
  return (
    <section className={panel}>
      <header className="flex flex-wrap items-baseline justify-between gap-1">
        <h2 className="text-lg font-semibold tracking-tight">{t.recent}</h2>
        <span className="text-sm text-teal-200">{t[filters.stat]}</span>
      </header>
      <div className="mt-3 flex justify-around gap-1">
        {recent.map(({ row, value }) => {
          const title = teamName(row.opponent, locale) + ' · ' + row.date;
          return (
            <Link key={row.id} prefetch={false} href={localizedPath('/matches/' + row.id, locale)!}
              title={title} className={'group flex max-w-20 min-w-0 flex-1 flex-col items-center gap-2 rounded-md py-2 hover:bg-white/5 ' + focus}>
              <span className="sr-only">{title}: </span>
              <span className="text-sm font-semibold">{value ?? '–'}</span>
              <span className="flex h-20 w-3/5 max-w-10 items-end border-b border-white/20 sm:h-28">
                {value !== null && <span className="w-full rounded-t-sm bg-teal-300 group-hover:bg-teal-100" style={{ height: value / max * 100 + '%' }} />}
              </span>
              <TeamCrest team={row.opponent} size={20} />
              <span className="hidden w-full truncate text-center text-xs text-slate-300 sm:block">{chartName(row.opponent, locale)}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export default async function Defense({ searchParams, locale }: DefenseProps & { locale: SiteLanguage }) {
  const report = await readDefense(searchParams);
  const t = labels[locale];
  const url = report && shareUrl(localizedPath('/defense', locale)!, defenseParams(report.filters));
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pt-5 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">
            <span className="mb-1 block text-sm font-medium tracking-normal text-teal-200">Lamine Yamal</span>
            {t.title}
          </h1>
        </div>
        {report && url && <PlayActions key={url} locale={locale} url={url} image={versionedChart(defenseImage(locale, report.filters), report)} filename="lamine-yamal-defense.png" />}
      </div>
      {report ? <>
        <ReportSelection report={report} locale={locale} href={filters => defenseHref(locale, { ...report.filters, ...filters })} />
        <Metrics report={report} locale={locale} />
        <div className="mt-4 grid gap-4 md:grid-cols-[1.2fr_1fr]">
          <Periods report={report} locale={locale} />
          <Leaders report={report} locale={locale} />
        </div>
        <div className="mt-4"><Recent report={report} locale={locale} /></div>
        <p className="mt-4 text-sm leading-6 text-slate-300">{t.note}</p>
        <nav className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-indigo-200">
          <Link className="hover:underline" href={localizedPath('/matches', locale)!}>{t.matches} →</Link>
          <Link className="hover:underline" href={localizedPath('/coverage', locale)!}>{sources[locale].coverage} →</Link>
        </nav>
      </> : <p className="my-6">{t.empty}</p>}
    </main>
  );
}
