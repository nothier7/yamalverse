import { versionedChart } from '../lib/chartCache';
import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { shareUrl } from '../lib/engagement';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { teamName } from '../lib/footballNames';
import { defaultMinimum, minuteOptions, pressureChart, pressureHref, pressureParams, pressurePath, type PressureReport } from '../lib/pressure';
import PlayActions from '../playmaking/PlayActions';
import { competitionName, context, format, games, rate, text } from './labels';
import { readPressure, type PressureProps } from './data';
import Scatter from './Scatter';
import Selector from './Selector';
import FoulMap from './FoulMap';

const focus = 'rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const panel = 'overflow-hidden rounded-xl border border-white/10 bg-slate-950/55';
type Props = { locale: SiteLanguage; report: PressureReport };

function Filters({ report, locale }: Props) {
  const { competitions, filters, series } = report;
  const t = text[locale];
  const club = filters.team === 'Club';
  const filtersFor = (competition: string, period: string | null) => {
    const choice = { team: filters.team, competition, period };
    return pressureHref(locale, { ...choice, opponent: null, min: defaultMinimum(choice) });
  };
  return (
    <div className="mt-5 grid gap-3 sm:grid-cols-[auto_1fr_1fr] sm:items-end">
      <nav className="flex rounded-lg bg-slate-950/60 p-1" aria-label={t.team}>
        {(['Club', 'International'] as const).map(team => (
          <Link key={team} aria-current={team === filters.team ? 'true' : undefined} prefetch={false} scroll={false}
            href={pressureHref(locale, team === 'Club'
              ? { team, competition: 'La Liga', period: null, min: 270, opponent: null }
              : { team, competition: 'all', period: null, min: 1, opponent: null })}
            className={focus + ' flex min-h-9 flex-1 items-center justify-center gap-2 px-3 text-sm font-medium text-slate-300 hover:bg-white/10 aria-current:bg-slate-700 aria-current:text-white'}>
            <TeamCrest team={team === 'Club' ? 'Barcelona' : 'Spain'} size={18} />
            {teamName(team === 'Club' ? 'Barcelona' : 'Spain', locale)}
          </Link>
        ))}
      </nav>
      <div className="grid min-w-0 grid-cols-2 gap-3 sm:contents">
        <Selector label={t.competition} value={filters.competition}
          options={['all', ...competitions].map(value => ({ value, label: competitionName(value, locale), href: filtersFor(value, null) }))} />
        <Selector label={club ? t.season : t.year} value={filters.period ?? ''}
          options={[{ value: '', label: club ? t.allSeasons : t.allYears, href: filtersFor(filters.competition, null) },
            ...series.map(({ label, value }) => ({ label, value, href: filtersFor(filters.competition, value) }))]} />
      </div>
    </div>
  );
}

function Seasons({ report, locale }: Props) {
  const { filters, series } = report;
  const t = text[locale];
  const club = filters.team === 'Club';
  const max = Math.max(1, ...series.map(p => p.stats.fouls90 ?? 0));
  const chartTitle = club ? t.bySeason : t.byYear;
  return (
    <section className={panel + ' mt-5 p-4 sm:p-5'}>
      <h2 className="font-semibold">{chartTitle} · {competitionName(filters.competition, locale)}</h2>
      <table className="mt-3 w-full table-fixed text-right text-xs tabular-nums sm:text-sm">
        <caption className="sr-only">{chartTitle}</caption>
        <thead className="text-xs text-slate-300">
          <tr>
            <th scope="col" className="w-[24%] text-left sm:w-[17%]">{club ? t.season : t.year}</th>
            <th scope="col" className="w-[27%] sm:w-[40%]">{t.shortFouls} / 90</th>
            <th scope="col" className="px-1">{t.shortDribbles} / 90</th>
            <th scope="col">{t.duels}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/5">
          {series.map(({ value, label, stats }) => (
            <tr key={value} className={filters.period === value ? 'text-teal-200' : ''}>
              <th scope="row" className="py-2 text-left font-medium">
                {label}
                <span className="block text-xs font-normal text-slate-400">{stats.covered}/{stats.games} {games(stats.games, locale)}</span>
              </th>
              <td>
                <div className="flex items-center justify-end gap-1.5">
                  <div aria-hidden className="h-2 flex-1 rounded-sm bg-slate-800">
                    <div className="h-full rounded-sm bg-teal-300" style={{ width: 100 * (stats.fouls90 ?? 0) / max + '%' }} />
                  </div>
                  <span className="min-w-8">{format(stats.fouls90, locale)}</span>
                </div>
              </td>
              <td className="px-1">{format(stats.dribbles90, locale)}</td>
              <td>{rate(stats.winRate, locale)}<span className="block text-xs text-slate-400">{stats.duelGames}/{stats.games} {games(stats.games, locale)}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs leading-relaxed text-slate-300">{t.method}</p>
    </section>
  );
}

function PressureView({ report, locale, map, selection, mapVersion }: Props & NonNullable<Awaited<ReturnType<typeof readPressure>>>) {
  const { filters, totals, opponents } = report;
  const t = text[locale];
  const url = shareUrl(pressurePath(locale), pressureParams(filters));
  const detail = [[t.fouls, totals.fouls, format(totals.fouls90, locale) + ' / 90'],
    [t.dribbles, totals.dribbles, format(totals.dribbles90, locale) + ' / 90'],
    [t.duels, rate(totals.winRate, locale), totals.duelGames + '/' + totals.games + ' ' + games(totals.games, locale)]];
  return (
    <>
      <Filters report={report} locale={locale} />
      <dl className="my-4 grid grid-cols-3 divide-x divide-white/10 py-1 text-sm tabular-nums">
        {detail.map(([label, value, subtitle]) => (
          <div key={label} className="flex flex-col px-2 first:pl-0 sm:px-5">
            <dt className="flex-1 text-xs font-medium text-slate-200 sm:text-sm">{label}</dt>
            <dd className="py-1 text-2xl font-semibold tracking-tight sm:text-4xl">{value ?? '–'}</dd>
            <dd className="text-xs text-slate-300">{subtitle}</dd>
          </div>
        ))}
      </dl>
      <FoulMap key={[context(filters, locale), selection.zone, selection.card, mapVersion].join(':')}
        data={map} locale={locale} filters={filters} mapVersion={mapVersion} initialZone={selection.zone} initialCard={selection.card} />
      <section id="pressure-plot" className={panel + ' scroll-mt-20'}>
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-base font-semibold">{context(filters, locale)}</h2>
            <p className="mt-1 max-w-md text-xs text-slate-300">{t.intro}</p>
            <p className="mt-1 text-xs text-slate-300">
              {totals.covered}/{totals.games} {games(totals.games, locale)} · {totals.minutes.toLocaleString(languageTag[locale])} {t.minutes}
            </p>
          </div>
          <Selector label={t.minimum} value={String(filters.min)} options={minuteOptions.map(min => ({
            label: min + '+ min', value: String(min), href: pressureHref(locale, { ...filters, min, opponent: null }),
          }))} />
        </div>
        <Scatter filters={filters} opponents={opponents} locale={locale} />
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 p-4 sm:px-5">
          <p className="max-w-lg text-xs leading-relaxed text-slate-300">{t.limited}</p>
          <PlayActions key={url} locale={locale} url={url} filename="lamine-yamal-fouls-drawn.png" image={versionedChart(pressureChart(locale, filters), report)} />
        </div>
      </section>
      <Seasons locale={locale} report={report} />
    </>
  );
}

export default async function Pressure({ locale, searchParams }: PressureProps & { locale: SiteLanguage }) {
  const data = await readPressure(searchParams);
  const t = text[locale];
  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 text-white sm:px-6 sm:pt-8">
      <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{t.description}</p>
      {data ? <PressureView {...data} locale={locale} /> : <p className="my-5">{t.empty}</p>}
      <nav className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-indigo-200" aria-label={t.more}>
        {[
          ['/dribbles', t.dribblesByMatch], ['/shooting', t.shooting], ['/playmaking', t.playmaking],
          ['/coverage', t.coverage], ['/methodology', locale === 'es' ? 'Metodología' : 'Methodology'],
        ].map(([path, name]) => {
          const href = localizedPath(path, locale);
          return href && <Link key={path} className={focus + ' hover:underline'} href={href}>{name}</Link>;
        })}
      </nav>
    </main>
  );
}
