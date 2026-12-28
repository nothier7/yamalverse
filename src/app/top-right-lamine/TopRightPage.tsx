import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import { readSnapshot } from '../lib/pitchStore';
import { readView } from '../lib/topRight';
import { topRightCopy } from '../lib/topRightCopy';
import { ogAlternates, ogLocale, siteAlternates, type SiteLanguage } from '../lib/siteLanguages';
import Explorer from './Explorer';

const messages = {
  en: {
    title: 'Top Right Lamine: Yamal vs Europe’s Top 5 Leagues',
    description: 'Compare Lamine Yamal with players in Europe’s top five leagues. Explore dribbles, chances created, goals and assists on shareable scatter plots and radar charts.',
    unavailable: 'This season’s comparison is unavailable. Please try again shortly.',
  },
  es: {
    title: 'Lamine arriba a la derecha: Yamal y las cinco grandes ligas',
    description: 'Compara a Lamine Yamal con jugadores de las cinco grandes ligas europeas. Explora regates, ocasiones, goles y asistencias en gráficos de dispersión y de radar.',
    unavailable: 'La comparación de esta temporada no está disponible. Vuelve a intentarlo en unos minutos.',
  },
  fr: {
    title: 'Lamine en haut à droite : Yamal et les cinq grands championnats',
    description: 'Comparez Lamine Yamal aux joueurs des cinq grands championnats européens. Explorez dribbles, occasions, buts et passes décisives sur des nuages de points et des radars.',
    unavailable: 'La comparaison de cette saison est indisponible. Réessayez dans quelques minutes.',
  },
  pt: {
    title: 'Lamine no canto superior direito: Yamal e as cinco grandes ligas',
    description: 'Compare Lamine Yamal com jogadores das cinco principais ligas europeias. Explore dribles, chances, gols e assistências em gráficos de dispersão e radar.',
    unavailable: 'A comparação desta temporada não está disponível. Tente novamente em alguns minutos.',
  },
  ca: {
    title: 'Lamine a dalt a la dreta: Yamal i les cinc grans lligues',
    description: 'Compara Lamine Yamal amb jugadors de les cinc grans lligues europees. Explora regats, ocasions, gols i assistències en gràfics de dispersió i de radar.',
    unavailable: 'La comparació d’aquesta temporada no està disponible. Torna-ho a provar d’aquí a uns minuts.',
  },
};

export function topRightMetadata(lang: SiteLanguage): Metadata {
  const { title, description } = messages[lang];
  const alternates = siteAlternates('/top-right-lamine', lang);
  return {
    title, description, alternates,
    openGraph: { title, description, url: alternates.canonical, images: ['/og-image.jpeg'],
      locale: ogLocale[lang], alternateLocale: ogAlternates(lang) },
    twitter: { card: 'summary_large_image', title, description, images: ['/og-image.jpeg'] },
  };
}

export const cachedSnapshot = unstable_cache(readSnapshot, ['top-right-v1'], {
  revalidate: 300, tags: ['top-right'],
});

export type PageQuery = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function TopRightPage({ searchParams, lang }: PageQuery & { lang: SiteLanguage }) {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) {
    if (typeof value === 'string') query.set(key, value);
  }
  const view = readView(query);
  const snapshot = await cachedSnapshot(view.season,view.league === 'La Liga').catch(() => null);
  const t = topRightCopy[lang];
  if (!snapshot) return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-semibold">{t.heading}</h1>
      <p className="mt-3" role="alert">{messages[lang].unavailable}</p>
    </main>
  );
  return <Explorer key={lang + query.toString()} lang={lang} t={t} snapshot={snapshot} initialView={view} />;
}
