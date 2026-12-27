import { versionedChart } from '../../lib/chartCache';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import TeamCrest from '../../components/TeamCrest';
import { shareUrl } from '../../lib/engagement';
import { teamName, competitionName } from '../../lib/footballNames';
import { keeperProfiles, keeperProfilePath } from '../../lib/goalkeeperProfiles';
import { keeperRivalry, type KeeperRivalry } from '../../lib/goalkeeperRivalry';
import { keeperHref, keeperImage, keeperPath } from '../../lib/goalkeepers';
import { languageTag, localizedPath, ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../../lib/siteLanguages';
import { gameDate, gameHref, gameOutcome } from '../../localizedGames/matchText';
import { readMatches } from '../../matches/readView';
import PlayActions from '../../playmaking/PlayActions';
import { colors, resultText } from '../../shot-map/geometry';
import { names as maps } from '../../shot-map/labels';
import { labels, percent } from '../labels';
import { names } from './labels';
import { profileLabels, profileSummary } from './profileCopy';
import { plot, stats } from './Poster';

export type ProfileProps = { params: Promise<{ slug: string }> };

const load = cache(async (slug: string) => {
  const profile = keeperProfiles.find(p => p.slug === slug);
  if (!profile) notFound();
  const games = await readMatches();
  if (!games) throw new Error('Keeper match log unavailable');
  const rivalry = keeperRivalry(games, profile);
  if (!rivalry) throw new Error('Missing goalkeeper records: ' + slug);
  return rivalry;
});

export async function profileMetadata({ params }: ProfileProps, locale: SiteLanguage): Promise<Metadata> {
  const { slug } = await params;
  const rivalry = await load(slug);
  const { profile, report } = rivalry;
  const goalLabel = report.summary.goals === 1 ? resultText[locale].goal : labels[locale].goals;
  const title = 'Lamine Yamal vs ' + profile.name + ': ' + report.summary.goals + ' ' + goalLabel.toLowerCase() +
    ', ' + report.summary.saves + ' ' + names[locale].saves.toLowerCase();
  const description = profileSummary(rivalry, locale);
  const alternates = siteAlternates(keeperProfilePath(slug), locale);
  const images = [{ url: versionedChart(keeperImage(locale, report.filters), report), alt: description, width: 1200, height: 630, type: 'image/png' }];
  return { title, description, alternates,
    openGraph: { title, description, images, url: alternates.canonical, type: 'website', siteName: 'Yamalverse',
      locale: ogLocale[locale], alternateLocale: ogAlternates(locale) },
    twitter: { title, description, images, card: 'summary_large_image' },
  };
}

const link = 'inline-flex min-h-10 items-center text-sm font-medium text-sky-200 hover:underline';

function Timeline({ rivalry, locale }: { rivalry: KeeperRivalry; locale: SiteLanguage }) {
  const t = profileLabels[locale];
  return <section className="mt-8">
    <h2 className="mb-2 text-xl font-semibold">{t.timeline}</h2>
    <ol className="divide-y divide-white/10 border-y border-white/10">
      {rivalry.timeline.toReversed().map(({ game, duels, lineup }) => {
        const outcome = gameOutcome(game.result_outcome, locale);
        return <li className="grid items-center gap-2 py-4 sm:grid-cols-[1fr_8rem_1fr] sm:gap-5" key={game.id}>
          <Link href={gameHref(game.id, locale)} prefetch={false} className="group min-w-0">
            <div className="flex items-center gap-2 text-sm font-semibold group-hover:underline">
              <TeamCrest team={game.opponent} size={22} />
              <span>{teamName(game.team, locale)} {game.result_score} {teamName(game.opponent, locale)}</span>
              {outcome && <span className={'rounded px-1.5 text-xs ' + outcome.className} aria-label={outcome.label}>{outcome.code}</span>}
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-300">
              <time dateTime={game.date}>{gameDate(game.date, locale, true)}</time> · {competitionName(game.competition, locale)}
            </p>
          </Link>
          <div className="hidden sm:block">{duels.length > 0 && plot({ visible: duels })}</div>
          {lineup ? <a href={lineup} className="py-1 text-sm text-slate-300 hover:underline">{t.none} · FotMob ↗</a> :
            <ul className="flex flex-wrap gap-x-4">
              {duels.map(d => <li key={d.id}>
                <a className="inline-flex min-h-9 items-center gap-1.5 text-sm font-medium hover:underline"
                  href={d.url} title={names[locale][d.source] + ' · ' + d.provider}>
                  {d.minute} <span style={{ color: colors[d.result] }}>{resultText[locale][d.result]}</span>
                  <span className="text-xs font-normal text-slate-300">{d.provider} ↗</span>
                </a>
              </li>)}
            </ul>}
        </li>;
      })}
    </ol>
  </section>;
}

export default async function Profile({ params, locale }: ProfileProps & { locale: SiteLanguage }) {
  const { slug } = await params;
  const rivalry = await load(slug);
  const { profile, report, timeline, conversion } = rivalry;
  const t = profileLabels[locale];
  const href = (value: string) => localizedPath(keeperProfilePath(value), locale) ?? keeperProfilePath(value);
  const figures = [...stats(report, locale), { label: t.rate, value: percent(conversion, locale), color: '#fff' }];
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-5xl px-4 pb-16 pt-4 text-white tabular-nums sm:px-6">
    <Link className={link} href={localizedPath(keeperPath, locale) ?? keeperPath}>← {names[locale].title}</Link>
    <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-4xl">Lamine Yamal vs {profile.name}</h1>
    <p className="mt-2 max-w-3xl text-base leading-6 text-slate-200">{profileSummary(rivalry, locale)}</p>
    <section className="mt-5 rounded-2xl border border-white/10 bg-[#0b1330] px-3 py-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">{maps[locale].goal}</h2>
        <PlayActions locale={locale} url={shareUrl(href(slug), new URLSearchParams())}
          image={versionedChart(keeperImage(locale, report.filters, true), report)} filename={'lamine-yamal-vs-' + slug + '.png'} />
      </div>
      <div className="grid items-center gap-3 sm:grid-cols-[2fr_1fr] sm:gap-6">
        {plot(report)}
        <dl className="grid grid-cols-2 gap-x-4 sm:block">
          {figures.map(f => <div key={f.label} className="flex items-center justify-between gap-2 border-t border-white/10 py-2">
            <dt className="text-xs leading-4 sm:text-base">{f.label}</dt>
            <dd style={{ color: f.color }} className="text-xl font-bold tracking-tight sm:text-3xl">{f.value}</dd>
          </div>)}
        </dl>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 border-t border-white/10 pt-2">
        <p className="text-sm text-slate-300">{t.meetings}: {timeline.length} · {report.visible.some(d => d.provider === '365Scores') ? 'FotMob + 365Scores' : 'FotMob'}</p>
        <Link className={link} href={keeperHref(locale, report.filters)}>{t.explore} →</Link>
      </div>
    </section>
    <Timeline rivalry={rivalry} locale={locale} />
    <p className="mt-4 text-sm leading-relaxed text-slate-300">{names[locale].note}</p>
    <nav className="mt-7">
      <h2 className="font-semibold">{t.related}</h2>
      <div className="mt-1 flex flex-wrap gap-x-5">
        {keeperProfiles.filter(p => p.id !== profile.id).map(p =>
          <Link key={p.id} href={href(p.slug)} prefetch={false} className={link}>{p.name} →</Link>)}
      </div>
    </nav>
  </main>;
}
