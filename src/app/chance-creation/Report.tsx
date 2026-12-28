import type { Metadata } from 'next';
import Link from 'next/link';
import { cache } from 'react';
import { buildChanceCreationReport, chanceCreationPath, type ChanceCreationReport } from '../lib/chanceCreation';
import { chanceShareMetadata } from '../lib/chanceShare';
import { competitionName, teamName } from '../lib/footballNames';
import { analysis } from '../lib/reportLinks';
import { languageTag, localizedPath, ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { readMatches, type MatchIndexProps } from '../matches/readView';
import { chanceLabels } from './labels';
import Partnerships from './Partnerships';

export type ChancePageProps = MatchIndexProps;
type Panel = { locale: SiteLanguage; report: ChanceCreationReport };
const readReport = cache(async (search: ChancePageProps['searchParams']) => {
  const [rows, query] = await Promise.all([readMatches(), search]);
  if (!rows?.length) throw new Error('Match log unavailable');
  return buildChanceCreationReport(rows, query);
});

export async function metadataFor(locale: SiteLanguage, search: ChancePageProps['searchParams']): Promise<Metadata> {
  const report = await readReport(search);
  const preview = chanceShareMetadata(locale, report);
  const t = chanceLabels[locale];
  const title = report.selected ? 'Lamine Yamal → ' + report.selected.name + ' · ' + t.ranking : t.title;
  const description = t.intro;
  const alternates = siteAlternates('/chance-creation', locale);
  const url = report.valid ? chanceCreationPath(locale, report.filters) : alternates.canonical;
  return {
    title, description, alternates,
    robots: report.valid && report.players.length ? undefined : { index: false, follow: true },
    openGraph: { ...preview.openGraph, title, description, url, siteName: 'Yamalverse', type: 'website',
      locale: ogLocale[locale], alternateLocale: ogAlternates(locale) },
    twitter: { ...preview.twitter, title, description },
  };
}

const field = 'mt-1 block min-h-11 w-full min-w-0 rounded-lg border border-white/15 bg-[#171e40] px-2 text-sm text-white scheme-dark focus-visible:outline-2 focus-visible:outline-teal-200';
const link = 'font-medium text-teal-200 hover:underline';

function Filters({ report, locale }: Panel) {
  const { filters, periods, competitions } = report;
  const t = chanceLabels[locale], path = localizedPath('/chance-creation', locale) ?? '/chance-creation';
  return <form action={path} method="get" key={chanceCreationPath(locale, filters)}
    className="mt-5 grid grid-cols-2 items-end gap-3 text-xs text-slate-300 md:flex md:flex-wrap">
    <label className="min-w-0 md:flex-1">{t.team}
      <select className={field} name="team" defaultValue={filters.team}>
        <option value="all">{t.allTeams}</option>
        <option value="club">{teamName('Barcelona', locale)}</option>
        <option value="spain">{t.spain}</option>
      </select>
    </label>
    <label className="min-w-0 md:flex-1">{t.period}
      <select className={field} name="period" defaultValue={filters.period}>
        <option value="all">{t.allPeriods}</option>
        <optgroup label={t.seasons}>{periods.filter(p => p.includes('-')).map(p =>
          <option key={p} value={p}>{p.replace('-', '/')}</option>)}</optgroup>
        <optgroup label={t.years}>{periods.filter(p => !p.includes('-')).map(p =>
          <option key={p}>{p}</option>)}</optgroup>
      </select>
    </label>
    <label className="col-span-2 min-w-0 md:flex-[1.4]">{t.competition}
      <select className={field} name="competition" defaultValue={filters.competition}>
        <option value="all">{t.allCompetitions}</option>
        {competitions.map(c => <option key={c} value={c}>{competitionName(c, locale)}</option>)}
      </select>
    </label>
    {filters.sort !== 'chances' && <input type="hidden" name="sort" value={filters.sort} />}
    <button className="min-h-11 cursor-pointer rounded-lg bg-teal-200 px-3 text-sm font-semibold text-slate-950 hover:bg-teal-100">{t.apply}</button>
    <Link href={path} className={link + ' grid min-h-11 place-items-center text-sm'}>{t.reset}</Link>
  </form>;
}

function Coverage({ report, locale }: Panel) {
  const t = chanceLabels[locale];
  return <details className="mt-3 text-sm leading-relaxed text-slate-300">
    <summary className="cursor-pointer text-xs text-slate-200 hover:text-teal-200">
      {t.sources} · {t.checked}: {report.covered}/{report.matches}
      {report.gaps.length > 0 && <span className="text-amber-200"> · {t.gaps}: {report.gaps.length}</span>}
    </summary>
    <p className="mt-2">{t.method} {t.unknown}</p>
    {report.gaps.length > 0 && <>
      <p className="mt-2">{t.gapNote}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
        {report.gaps.map(g => <li key={g.id}>
          <Link prefetch={false} className={link + ' inline-block py-2'} href={gameHref(g.id, locale)}>
            {gameDate(g.date, locale, true)} · {teamName(g.opponent, locale)} →
          </Link>
        </li>)}
      </ul>
    </>}
  </details>;
}

export default async function Report({ locale, searchParams }: ChancePageProps & { locale: SiteLanguage }) {
  const report = await readReport(searchParams);
  const t = chanceLabels[locale];
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <header>
      <h1 className="text-2xl font-semibold tracking-tight text-balance sm:text-4xl">{t.title}</h1>
      <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-200 sm:text-base">{t.intro}</p>
      <p className="mt-2 text-xs text-slate-300">{t.through} <time dateTime={report.through}>{gameDate(report.through, locale, true)}</time></p>
    </header>
    <Filters report={report} locale={locale} />
    {report.valid && <Coverage report={report} locale={locale} />}
    {report.valid && report.chances > 0 ? <Partnerships report={report} locale={locale} /> :
      <p role="status" className="my-6 rounded-lg bg-[#0b1330] p-5">{report.valid ? t.empty : t.invalid}</p>}
    <nav className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm">
      {[analysis.pairs, analysis.teammates, analysis.chemistry].map(a =>
        <Link key={a.path} className={link} href={localizedPath(a.path, locale) ?? a.path}>{a[locale]} →</Link>)}
    </nav>
  </main>;
}
