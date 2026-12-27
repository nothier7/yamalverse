import type { Metadata } from 'next';
import Link from 'next/link';
import { getMatchLog } from '../lib/queries/getMatchLog';
import { teammatesArchive } from '../lib/teammatesArchive';
import { analysis } from '../lib/reportLinks';
import { localizedPath, languageTag, siteAlternates, ogAlternates, ogLocale, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate } from '../localizedGames/matchText';
import { copy } from './labels';
import Explorer from './Explorer';

export function metadataFor(locale: SiteLanguage): Metadata {
  const { title, intro: description } = copy[locale];
  const alternates = siteAlternates(analysis.teammates.path, locale);
  const images = ['/og-image.jpeg'];
  return { title, description, alternates, openGraph: {
    title, description, images, url: alternates.canonical, type: 'website', siteName: 'Yamalverse',
    locale: ogLocale[locale], alternateLocale: ogAlternates(locale),
  }, twitter: { title, description, images, card: 'summary_large_image' } };
}

export default async function Report({ locale }: { locale: SiteLanguage }) {
  const rows = await getMatchLog();
  const { starts, players, verified, appearances, through } = teammatesArchive(rows ?? []);
  if (!starts.length) throw new Error('No verified starting lineups');
  const t = copy[locale];
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-6xl px-4 pt-6 pb-16 text-white tabular-nums sm:px-6 sm:pt-8">
    <h1 className="text-2xl font-semibold tracking-tight sm:text-4xl">{t.title}</h1>
    <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-200 sm:text-base">{t.intro}</p>
    <p className="mt-2 text-xs text-slate-300">{t.checked}: {verified}/{appearances} · {t.through} <time dateTime={through}>{gameDate(through, locale, true)}</time></p>
    <Explorer starts={starts} players={players} locale={locale} labels={t} />
    <p className="mt-4 text-sm leading-relaxed text-slate-300">{t.method}</p>
    <nav className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-sky-200">
      {[analysis.chemistry, analysis.pairs, analysis.onOff].map(a =>
        <Link key={a.path} className="hover:underline" href={localizedPath(a.path, locale) ?? a.path}>{a[locale]} →</Link>)}
    </nav>
  </main>;
}
