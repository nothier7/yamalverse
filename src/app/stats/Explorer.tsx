import type { Metadata } from 'next';
import StatsDirectory from '../components/StatsDirectory';
import { explorerPath } from '../lib/statsDirectory';
import { directoryRoster } from '../lib/statsDirectoryRoster';
import { languageTag, ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';

const copy = {
  en: ['Lamine Yamal stats explorer', 'Find Lamine Yamal’s goals, assists, match ratings, shot maps and comparisons with Messi and Ronaldo.'],
  es: ['Estadísticas de Lamine Yamal', 'Consulta goles, asistencias, notas por partido, mapas de remates y comparaciones con Messi y Ronaldo.'],
  fr: ['Statistiques de Lamine Yamal', 'Retrouvez ses buts, passes décisives, notes par match, cartes des tirs et comparaisons avec Messi et Ronaldo.'],
  pt: ['Estatísticas de Lamine Yamal', 'Veja gols, assistências, notas por jogo, mapas de chutes e comparações com Messi e Ronaldo.'],
  ca: ['Estadístiques de Lamine Yamal', 'Consulta gols, assistències, notes per partit, mapes de xuts i comparacions amb Messi i Ronaldo.'],
};

export function explorerMetadata(locale: SiteLanguage): Metadata {
  const [title, description] = copy[locale];
  const alternates = siteAlternates(explorerPath, locale);
  const images = ['/og-image.jpeg'];
  return {
    title, description, alternates,
    openGraph: { title, description, url: alternates.canonical, images, type: 'website', siteName: 'Yamalverse',
      locale: ogLocale[locale], alternateLocale: ogAlternates(locale) },
    twitter: { title, description, images, card: 'summary_large_image' },
  };
}

export function Explorer({ locale }: { locale: SiteLanguage }) {
  return <main lang={languageTag[locale]} className="mx-auto w-full max-w-6xl px-4 pb-16 pt-7 text-white sm:px-6 sm:pt-11">
    <h1 className="mb-5 text-3xl font-semibold tracking-tight sm:text-4xl">{copy[locale][0]}</h1>
    <StatsDirectory locale={locale} roster={directoryRoster} />
  </main>;
}
