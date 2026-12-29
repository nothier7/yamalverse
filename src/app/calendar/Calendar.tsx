import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import { teamName } from '../lib/footballNames';
import { calendarHref, calendarReport, type CalendarQuery } from '../lib/performanceCalendar';
import { languageTag, localizedPath, ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { cardText, gameDate, gameHref } from '../localizedGames/matchText';
import { readMatches } from '../matches/readView';
import Filter from '../shooting/Filter';
import { labels as teamLabels } from '../shooting/labels';
import Heatmap from './Heatmap';
import { labels } from './labels';
import { matchdayText } from './matchdayText';
import UpcomingFixtures from './UpcomingFixtures';
import { hubText } from '../matchday/text';

export type Props = { searchParams: Promise<CalendarQuery> };

export function calendarMetadata(lang: SiteLanguage): Metadata {
  const { title: name, intro: description } = labels[lang];
  const title = 'Lamine Yamal · ' + name;
  const alternates = siteAlternates('/calendar', lang);
  const images = ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { title, description, url: alternates.canonical, type: 'website', siteName: 'Yamalverse',
      locale: ogLocale[lang], alternateLocale: ogAlternates(lang), images },
    twitter: { title, description, card: 'summary_large_image', images },
  };
}

const option = 'inline-flex min-h-11 items-center justify-center gap-1.5 px-2 text-sm font-medium text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-teal-200 sm:px-3';

export default async function Calendar({ searchParams, lang }: Props & { lang: SiteLanguage }) {
  const [rows, query] = await Promise.all([readMatches(), searchParams]);
  const report = rows && calendarReport(rows, query);
  const t = labels[lang];
  if (!report) return <main className="mx-auto max-w-5xl p-6">
    <h1>{t.title}</h1><p role="alert">{t.error}</p>
    <UpcomingFixtures lang={lang} scope="all" />
  </main>;
  const { filters, years, matches, measured, result } = report;
  const { year, stat, scope } = filters;
  const latest = matches.at(-1);
  const number = new Intl.NumberFormat(languageTag[lang], stat === 'rating'
    ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
  const archiveParams = new URLSearchParams({ year: String(year) });
  if (scope !== 'all') archiveParams.set('team', scope.toLowerCase());
  const archive = (localizedPath('/matches', lang) ?? '/matches') + '?' + archiveParams;

  return <main className="mx-auto max-w-6xl px-4 pt-6 pb-16 text-slate-100 sm:px-6" style={{ fontFamily: 'var(--font-geist-sans), sans-serif' }}>
    <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
      <div>
        <h1 className="text-balance text-3xl font-semibold tracking-tight text-white sm:text-4xl">{t.title}</h1>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-200">{t.intro}</p>
      </div>
      <div className="flex flex-wrap gap-x-5 text-sm font-medium text-teal-200">
        <Link className="inline-flex min-h-10 items-center hover:underline" prefetch={false} href={localizedPath('/matchday', lang) ?? '/matchday'}>{hubText[lang].label} →</Link>
        <a className="inline-flex min-h-10 items-center hover:underline" href="#upcoming">{matchdayText[lang].upcoming} ↓</a>
        <Link className="inline-flex min-h-10 items-center hover:underline" href={archive}>{cardText[lang].all} →</Link>
      </div>
    </header>
    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
      <nav aria-label={t.team} className="flex rounded-lg bg-[#0c1530] p-1">
        {(['all', 'Club', 'International'] as const).map(team => (
          <Link key={team} prefetch={false} scroll={false} aria-current={team === scope ? 'true' : undefined}
            href={calendarHref(lang, { ...filters, scope: team })} className={option + ' rounded-md aria-current:bg-slate-700 aria-current:text-white'}>
            {team !== 'all' && <TeamCrest team={team === 'Club' ? 'Barcelona' : 'Spain'} size={17} className="max-[385px]:hidden" />}
            {teamLabels[lang][team]}
          </Link>
        ))}
      </nav>
      <div className="w-full min-[480px]:w-28">
        <Filter label={t.year} value={calendarHref(lang, filters)} choices={years.map(value => ({
          href: calendarHref(lang, { ...filters, year: value }), name: String(value),
        }))} />
      </div>
    </div>
    <section aria-label={t.title} data-calendar-year={year} data-calendar-stat={stat} className="mt-4 rounded-2xl border border-slate-700 bg-[#0b1429] px-3 pb-5 sm:px-6">
      <nav aria-label={t.stat} className="flex flex-wrap justify-between border-b border-slate-700 sm:justify-start sm:gap-4">
        {(['rating', 'ga', 'minutes'] as const).map(metric => (
          <Link key={metric} prefetch={false} scroll={false} aria-current={stat === metric ? 'true' : undefined}
            href={calendarHref(lang, { ...filters, stat: metric })}
            className={option + ' border-b-2 border-transparent !px-1 text-center aria-current:border-teal-300 aria-current:text-teal-200 max-[480px]:text-xs'}>
            {t[metric]}
          </Link>
        ))}
      </nav>
      {!latest ? <p className="py-5 text-sm" role="status">{t.empty}</p> : <>
        <div className="flex flex-wrap items-center justify-between gap-4 py-5">
          <dl className="flex w-full flex-wrap justify-between gap-x-3 gap-y-4 sm:w-auto sm:gap-10 lg:gap-16">
            {[[stat === 'rating' ? t.average : t[stat], result === null ? '–' : number.format(result)],
              [t.matches, matches.length], [t.measured, measured + '/' + matches.length]].map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-slate-300">{label}</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight tabular-nums text-white sm:text-3xl">{value}</dd>
              </div>
            ))}
          </dl>
          <Link href={gameHref(latest.id, lang)} prefetch={false}
            className="flex min-h-11 items-center gap-3 text-sm hover:text-teal-200 focus-visible:outline-2 focus-visible:outline-teal-200">
            <RatingBadge rating={latest.rating} locale={lang} />
            <div>
              <div className="mb-1 text-xs text-slate-300">{cardText[lang].latest} · {gameDate(latest.date, lang)}</div>
              <div className="font-medium">{teamName(latest.team, lang)} – {teamName(latest.opponent, lang)} →</div>
            </div>
          </Link>
        </div>
        <Heatmap key={calendarHref(lang, filters)} year={year} stat={stat} lang={lang} matches={matches} />
      </>}
    </section>
    <div id="upcoming" className="scroll-mt-24">
      <Suspense fallback={null}><UpcomingFixtures lang={lang} scope={scope} /></Suspense>
    </div>
  </main>;
}
