import type { Metadata } from 'next';
import { cache } from 'react';
import { teamName } from '../lib/footballNames';
import { matchCard } from '../lib/matchCard';
import { getMatchDetail } from '../lib/queries/getMatchDetail';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import { selectCard, studioImage, studioQuery, type Query } from '../lib/studio';
import { studioMetrics } from '../lib/studioMetrics';
import { gameDate } from '../localizedGames/matchText';
import { readMatches } from '../matches/readView';
import Editor from './Editor';
import { text } from './labels';

export type Props = { searchParams: Promise<Query> };

const readStudio = cache(async (search: Props['searchParams'], locale: SiteLanguage) => {
  const [archive, query] = await Promise.all([readMatches(), search]);
  if (!archive?.length) return null;
  const row = archive.find(game => String(game.id) === query.match) ?? archive[archive.length - 1];
  const result = await getMatchDetail(row.id);
  if (result.kind !== 'match') return null;
  const options = studioMetrics(result.match, locale);
  if (!options.length) return null;
  const initial = selectCard(query, options);
  const card = matchCard(result.match, locale);
  const title = ['Lamine Yamal', card.team + ' ' + card.result + ' ' + card.opponent, card.date,
    card.ratingLabel + ': ' + card.grade].join(' · ');
  const matches = archive.map(game => ({
    id: game.id,
    label: [teamName(game.team, locale), game.result_score ?? 'vs', teamName(game.opponent, locale),
      '·', gameDate(game.date, locale, true)].join(' '),
  })).reverse();
  return { id: row.id, options, initial, matches, title };
});

export async function studioMetadata({ searchParams }: Props, locale: SiteLanguage): Promise<Metadata> {
  const studio = await readStudio(searchParams, locale);
  const title = 'Lamine Yamal · ' + text[locale].title;
  const description = text[locale].intro;
  const alternates = siteAlternates('/stat-cards', locale);
  const images = studio ? [{
    url: studioImage(studio.id, locale, studio.initial, 'preview'), width: 1200, height: 630,
    type: 'image/png', alt: studio.title + ' · ' + studio.initial.stats.map(key => {
      const stat = studio.options.find(m => m.key === key)!;
      return stat.label + ': ' + stat.value;
    }).join(' · '),
  }] : ['/og-image.jpeg'];
  const url = studio && (await searchParams).match === String(studio.id)
    ? alternates.canonical + '?' + studioQuery(studio.id, studio.initial) : alternates.canonical;
  return {
    title, description, alternates,
    openGraph: { type: 'website', locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
      siteName: 'Yamalverse', url, title: studio?.title ?? title, description, images },
    twitter: { card: 'summary_large_image', title: studio?.title ?? title, description, images },
  };
}

export default async function Studio({ searchParams, locale }: Props & { locale: SiteLanguage }) {
  const studio = await readStudio(searchParams, locale);
  const t = text[locale];
  return <main className="mx-auto max-w-6xl px-4 pt-6 pb-16 text-white sm:px-6 sm:pt-9">
    <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
    <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-300 sm:text-base">{t.intro}</p>
    {studio ? <Editor key={String(studioQuery(studio.id, studio.initial))} {...studio} locale={locale} />
      : <p role="alert" className="mt-8">{t.unavailable}</p>}
  </main>;
}
