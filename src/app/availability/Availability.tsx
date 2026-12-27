import Link from 'next/link';
import type { Metadata } from 'next';
import { availabilityHref, availabilityReport, teamSheets, type AvailabilityQuery } from '../lib/availability';
import { noteByDate } from '../lib/availabilityNotes';
import { teamName, competitionName } from '../lib/footballNames';
import { languageTag, ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { gameHref } from '../localizedGames/matchText';
import TeamCrest from '../components/TeamCrest';
import Filter from '../shooting/Filter';
import Strip from './Strip';
import { copy, sheetDate } from './labels';

export type Props = { searchParams: Promise<AvailabilityQuery> };

export function metadataFor(lang: SiteLanguage): Metadata {
  const title = 'Lamine Yamal · ' + copy[lang].title;
  const description = copy[lang].intro;
  const alternates = siteAlternates('/availability', lang);
  const images = ['/og-image.jpeg'];
  return { title, description, alternates,
    openGraph: { title, description, images, type: 'website', siteName: 'Yamalverse',
      locale: ogLocale[lang], alternateLocale: ogAlternates(lang), url: alternates.canonical },
    twitter: { title, description, images, card: 'summary_large_image' } };
}

const tones = { starting: 'text-sky-300', substitute: 'text-teal-300', absent: 'text-rose-300', unused: 'text-amber-200' };
const tab = 'inline-flex min-h-11 items-center border-b-2 px-1 text-sm font-medium ';
const link = 'text-sky-200 hover:underline';
const periodLabel = (key: string) => key.replace('-', '/');

export default async function Availability({ searchParams, lang }: Props & { lang: SiteLanguage }) {
  const t = copy[lang];
  const { filters, periods, fixtures, groups, injuries, played, counts, longest } = availabilityReport(await searchParams);
  const { view, team, season } = filters;
  const href = (update: Partial<typeof filters>) => availabilityHref(lang, { ...filters, ...update });
  const choices = ['all', ...periods].map(key => ({
    href: href({ season: key }), name: key === 'all' ? t.all : periodLabel(key),
  }));
  const cutoff = teamSheets[teamSheets.length - 1].date;
  const rows = fixtures.filter(row => view !== 'missed' || row.id === null).reverse();
  return <main lang={languageTag[lang]} className="mx-auto max-w-5xl px-4 pb-16 pt-7 text-white sm:px-6 sm:pt-10">
    <p className="mb-1 text-sm text-sky-200">Lamine Yamal</p>
    <h1 className="text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
    <p className="mt-2 text-sm text-slate-300">{t.through} <time dateTime={cutoff}>{sheetDate(cutoff, lang)}</time></p>
    <div className="my-5 flex flex-wrap items-center justify-between gap-3">
      <nav className="flex items-center gap-4 sm:gap-6">
        {(['all','club','international'] as const).map(key => <Link key={key} prefetch={false} scroll={false}
          className={tab + (team === key ? 'border-sky-300 text-white' : 'border-transparent text-slate-300 hover:text-white')}
          href={href({ team: key, season: season === 'all' || (key !== 'international' && team !== 'international') ? season : '' })}
          aria-current={team === key ? 'page' : undefined}>
          {key === 'all' ? t.scope : teamName(key === 'club' ? 'Barcelona' : 'Spain',lang)}
        </Link>)}
      </nav>
      <div className="w-full sm:w-44"><Filter label={t.period} value={href({})} choices={choices}/></div>
    </div>
    <section className="rounded-2xl border border-white/10 bg-[#0b132d] px-4 py-5 sm:px-7 sm:py-6">
      <div className="grid grid-cols-2 gap-3 sm:flex sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-slate-300">{t.played}</p>
          <p className="mt-1 text-4xl font-semibold tabular-nums tracking-tight sm:text-5xl">{played}
            <span className="ml-2 text-2xl text-slate-400">/ {fixtures.length}</span></p>
        </div>
        <div className="text-right sm:order-last">
          <p className="text-sm text-slate-300">{t.longest}</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{longest}</p>
        </div>
        <dl className="col-span-2 grid grid-cols-2 gap-x-5 gap-y-1.5 text-xs sm:gap-x-8 sm:text-sm">
          {(['starting','substitute','absent','unused'] as const).map(key =>
            <div key={key} className="flex items-baseline justify-between gap-2">
              <dt className="text-slate-300"><span className={tones[key] + ' mr-2'}>●</span>{t[key]}</dt>
              <dd className="font-semibold tabular-nums">{counts[key]}</dd>
            </div>)}
        </dl>
      </div>
      <Strip key={team + season} lang={lang} groups={groups}/>
    </section>
    <nav className="mt-5 flex gap-4 border-b border-white/15 sm:gap-7">
      {(['fixtures','missed','injuries'] as const).map(key =>
        <Link key={key} href={href({ view: key })} prefetch={false} scroll={false}
          aria-current={key === view ? 'page' : undefined}
          className={tab + (key === view ? 'border-sky-300' : 'border-transparent text-slate-300 hover:text-white')}>{t[key]}</Link>)}
    </nav>
    {view === 'injuries' ? <div className="divide-y divide-white/10">
      {injuries.length === 0 && <p className="py-6">{t.empty}</p>}
      {injuries.map(({ note, missed, next }) => <article key={note.date} className="py-5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-semibold">{t[note.reason]}</h2>
          <a className={link + ' text-sm'} href={note.url}>{sheetDate(note.date,lang)} ↗</a>
        </div>
        <p className="my-2 text-sm text-slate-300">{t.missed} ({missed.length}) · {missed.map(row => teamName(row.opponent,lang)).join(', ')}</p>
        {next?.id ? <Link className={link + ' text-sm'} prefetch={false} href={gameHref(next.id,lang)}>
          {t.returned} · {sheetDate(next.date,lang)} · {teamName(next.opponent,lang)} →
        </Link> : <p className="text-sm text-amber-200">{t.pending}</p>}
      </article>)}
    </div> : <ol className="divide-y divide-white/10">
      {rows.length === 0 && <li className="py-6">{t.empty}</li>}
      {rows.map(row => {
        const note = noteByDate.get(row.date);
        const content = <span className="flex min-w-0 items-center gap-2.5">
          <TeamCrest team={row.opponent} size={24}/>
          <span className="min-w-0">
            <span className="block text-xs text-slate-300">{sheetDate(row.date,lang)} · {competitionName(row.competition,lang)}</span>
            <span className="font-medium">{teamName(row.team,lang)} {row.score.replace('-', '–')} {teamName(row.opponent,lang)}</span>
          </span>
        </span>;
        return <li key={row.date} className="flex items-center justify-between gap-3 py-3 text-sm">
          {row.id !== null ? <Link prefetch={false} href={gameHref(row.id,lang)} className="hover:underline">{content}</Link>
            : <a href={row.url} aria-label={t.sheet + ' · ' + row.opponent + ' · ' + row.date} className="hover:underline">{content}</a>}
          <div className="text-right text-xs sm:text-sm">
            <span className={tones[row.selection]}>{t[row.selection]}</span>
            {note && <a className={link + ' block pt-1'} href={'followUp' in note && row.date === note.dates[1] ? note.followUp : note.url}>{t[note.reason]} ↗</a>}
          </div>
        </li>;
      })}
    </ol>}
    <p className="mt-5 border-t border-white/10 pt-4 text-sm text-slate-300">{t.note}</p>
  </main>;
}
