import type { Metadata } from 'next';
import Link from 'next/link';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { cache } from 'react';
import { readMatches, type MatchIndexProps } from '../matches/readView';
import { readBuildMatches } from '../lib/matchStatic';
import { teammateSearch, teammateSelection, teammateSocial } from '../lib/teammateSelection';
import { teammatesArchive } from '../lib/teammatesArchive';
import { analysis } from '../lib/reportLinks';
import { localizedPath, languageTag, siteAlternates, ogAlternates, ogLocale, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate } from '../localizedGames/matchText';
import { copy } from './labels';
import Explorer from './Explorer';

export type TeammatePageProps = MatchIndexProps;

async function buildArchive() {
  const dir = join(/* turbopackIgnore: true */ process.cwd(), '.next/cache');
  const [matches, cards] = await Promise.all([
    readFile(join(dir, 'match-details.json'), 'utf8'),
    readFile(join(dir, 'card-archive.json'), 'utf8'),
  ]);
  return teammatesArchive([...readBuildMatches(matches, cards).values()]);
}

// Only the isolated build server uses the same verified rows for every
// selection. Live pages and metadata share the site's revalidated match log.
let snapshot: ReturnType<typeof buildArchive> | undefined;
const readArchive = cache(async () => {
  if (process.env.YV_PRERENDER_TEAMMATES === 'true') return snapshot ??= buildArchive();
  const rows = await readMatches();
  if (!rows) throw new Error('Match log unavailable');
  return teammatesArchive(rows);
});

export async function metadataFor(locale: SiteLanguage, searchParams: TeammatePageProps['searchParams']): Promise<Metadata> {
  const [archive, query] = await Promise.all([readArchive(), searchParams]);
  const search = teammateSearch(query);
  const selection = search ? teammateSelection(archive, new URLSearchParams(search)) : null;
  const social = selection && teammateSocial(locale, selection);
  const title = social?.title ?? copy[locale].title;
  const description = social?.description ?? copy[locale].intro;
  const alternates = siteAlternates(analysis.teammates.path, locale);
  const images = social ? [social.image] : ['/og-image.jpeg'];
  return { title, description, alternates, openGraph: {
    title, description, images, url: social?.url ?? alternates.canonical, type: 'website', siteName: 'Yamalverse',
    locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
  }, twitter: { title, description, images, card: 'summary_large_image' } };
}

export default async function Report({ locale, searchParams }: TeammatePageProps & { locale: SiteLanguage }) {
  const [archive, query] = await Promise.all([readArchive(), searchParams]);
  const { starts, pitch, players, verified, appearances, through } = archive;
  if (!starts.length) throw new Error('No verified starting lineups');
  const t = copy[locale];
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-200 sm:text-base">{t.intro}</p>
    <p className="mt-2 text-xs text-slate-300">{t.checked}: {verified}/{appearances} · {t.through} <time dateTime={through}>{gameDate(through, locale, true)}</time></p>
    <Explorer starts={starts} pitch={pitch} players={players} locale={locale} labels={t} initialSearch={teammateSearch(query)} />
    <nav className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-sky-200">
      {[analysis.chemistry, analysis.pairs, analysis.onOff].map(a =>
        <Link key={a.path} className="hover:underline" href={localizedPath(a.path, locale) ?? a.path}>{a[locale]} →</Link>)}
    </nav>
  </main>;
}
