import Link from 'next/link';
import { connection } from 'next/server';
import type { Metadata } from 'next';
import { scoringLine, type RecordPage } from '../lib/competitionRecords';
import { localeAlternates, type Locale } from '../lib/locale';
import { spanishMetadata } from '../es/metadata';
import { getRecord } from '../lib/queries/getRecords';
import { summarizeTeamMatches } from '../lib/teamStats';
import RecordExplorer from './RecordExplorer';
import UefaJourney from './UefaJourney';
import WorldCupJourney from './WorldCupJourney';
import { worldCupCopy, worldCupRuns } from '../lib/worldCup';
import { cupPreviewUrls } from '../lib/worldCupMetrics';
import { uefaRuns } from '../lib/uefaRuns';
import { chartUrl, timelineMetrics } from '../lib/uefaTimeline';

const inCompetition = {
  finals: 'en finales',
  knockouts: 'en eliminatorias',
  'la-liga': 'en La Liga',
  'champions-league': 'en la Champions League',
  'copa-del-rey': 'en la Copa del Rey',
  'spanish-super-cup': 'en la Supercopa de España',
  'world-cup': 'en el Mundial',
  euros: 'en la Eurocopa',
  'nations-league': 'en la Liga de Naciones',
} satisfies Record<RecordPage['slug'], string>;

function heading(page: RecordPage, locale: Locale) {
  if (locale === 'es') return 'Lamine Yamal ' + inCompetition[page.slug];
  if (page.slug === 'finals') return 'Lamine Yamal in finals';
  if (page.slug === 'knockouts') return 'Lamine Yamal in knockout games';
  return `Lamine Yamal’s ${page.name} stats`;
}

function coverage(page: RecordPage, locale: Locale) {
  if (locale === 'es') {
    if (page.slug === 'finals') return 'Finales que disputó con el Barcelona y España. No se cuentan los títulos de liga ni las finales en las que no jugó.';
    if (page.slug === 'knockouts') return 'Todas las rondas eliminatorias, incluidas las finales. La ida y la vuelta cuentan como partidos distintos.';
    if (page.slug === 'la-liga') return 'Solo partidos de liga con el Barcelona. Elige una temporada para ver todos sus encuentros.';
    if (page.slug === 'champions-league') return 'Compara su rendimiento con el Barcelona en la fase de grupos, la fase de liga y las eliminatorias.';
    if (page.type === 'Club') return 'Partidos con el Barcelona por temporada y ronda.';
    if (page.slug === 'nations-league') return 'Partidos con España en la fase de liga y las eliminatorias, por año natural.';
    return 'Partidos con España en la fase final del torneo. Los partidos de clasificación se cuentan por separado.';
  }
  if (page.slug === 'finals') return 'Finals he played for Barcelona and Spain. League titles and unused substitutes don’t count.';
  if (page.slug === 'knockouts') return 'Every elimination round, including finals. Both legs count as separate appearances.';
  if (page.slug === 'la-liga') return 'Barcelona’s league matches only. Select a season to see every appearance.';
  if (page.slug === 'champions-league') return 'Compare the group and league phases with the knockout rounds for Barcelona.';
  if (page.type === 'Club') return 'Barcelona appearances by season and cup round.';
  if (page.slug === 'nations-league') return 'Spain appearances in the league phase and knockout rounds, by calendar year.';
  return 'Spain appearances in the tournament proper. Qualifiers are counted separately.';
}

export async function recordMetadata(slug: string, locale: Locale, search: Promise<Record<string, string | string[] | undefined>>): Promise<Metadata> {
  const { page, matches } = await getRecord(slug);
  const url = '/' + page.slug;
  if (page.slug === 'champions-league' || page.slug === 'euros') {
    const query = await search;
    const params = new URLSearchParams();
    if (matches.some(m => String(m.id) === query.fixture) && typeof query.fixture === 'string') params.set('fixture', query.fixture);
    const metric = timelineMetrics.find(key => key === query.metric);
    if (metric) params.set('metric', metric);
    const es = locale === 'es';
    const line = scoringLine(summarizeTeamMatches(matches), locale);
    const title = heading(page, locale) + (es ? ': goles y asistencias' : ': Goals & Assists');
    const description = es
      ? 'Lamine Yamal suma ' + line + ' ' + inCompetition[page.slug] + '. Consulta su velocidad punta, toques, pases y valoración en cada partido.'
      : 'Lamine Yamal has ' + line + ' in ' + page.name + '. Compare his top speed, touches, passing and rating in each match.';
    const alternates = localeAlternates(url, locale);
    const shared = alternates.canonical + (params.size ? '?' + params : '');
    const images = [{ url: chartUrl(page.slug, locale, params), width: 1200, height: 630, alt: description }];
    return { title, description, alternates,
      openGraph: { title, description, url: shared, images, locale: es ? 'es_ES' : 'en_US' },
      twitter: { card: 'summary_large_image', title, description, images } };
  }
  if (page.slug === 'world-cup') {
    const { title, description } = worldCupCopy(matches, locale);
    const alternates = localeAlternates(url, locale);
    const { shared, image } = cupPreviewUrls(worldCupRuns(matches), locale, alternates.canonical, await search);
    const images = [{ url: image, width: 1200, height: 630, alt: description }];
    return { title, description, alternates,
      openGraph: { title, description, url: shared, images, locale: locale === 'es' ? 'es_ES' : 'en_US' },
      twitter: { card: 'summary_large_image', title, description, images } };
  }
  if (locale === 'es') {
    const line = scoringLine(summarizeTeamMatches(matches), locale);
    return spanishMetadata(url, `${heading(page, locale)}: goles y asistencias`,
      `Lamine Yamal suma ${line} ${inCompetition[page.slug]}. Consulta el marcador, los minutos y la valoración de cada partido.`);
  }
  const title = `${heading(page, locale)}: Goals, Assists & Ratings`;
  const description = `Lamine Yamal has ${scoringLine(summarizeTeamMatches(matches))} in ${'key' in page ? page.name : page.name.toLowerCase()}. See each match, score, minutes and rating.`;
  const images = ['/og-image.jpeg'];
  return { title, description, alternates: localeAlternates(url, locale),
    openGraph: { title, description, url, images, locale: 'en_US', alternateLocale: 'es_ES' },
    twitter: { card: 'summary_large_image', title, description, images } };
}

export default async function RecordView({ slug, locale }: { slug: string; locale: Locale }) {
  if (slug === 'champions-league' || slug === 'euros' || slug === 'world-cup') await connection();
  const { page, matches } = await getRecord(slug);
  const es = locale === 'es';
  const isFinals = page.slug === 'finals';
  const cups = page.slug === 'world-cup' ? worldCupRuns(matches) : [];
  const isUcl = page.slug === 'champions-league';
  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-7 text-white sm:px-6 sm:py-10">
      <nav aria-label={es ? 'Navegación entre competiciones' : 'Competition navigation'} className="flex flex-wrap gap-x-5 gap-y-2 text-sm font-medium text-indigo-200">
        <Link href={es ? '/es/competiciones' : '/competitions'} className="hover:underline">← {es ? 'Todas las competiciones' : 'All competitions'}</Link>
        {!isFinals && <Link href={es ? '/es/finales' : '/finals'} className="hover:underline">{es ? 'Finales' : 'Finals'}</Link>}
        {page.slug !== 'knockouts' && <Link href={es ? '/es/eliminatorias' : '/knockouts'} className="hover:underline">{es ? 'Eliminatorias' : 'Knockouts'}</Link>}
        {isFinals && <Link href={es ? '/es/palmares' : '/honours'} className="hover:underline">{es ? 'Palmarés' : 'Trophy cabinet'}</Link>}
      </nav>
      <h1 className="mt-6 text-balance text-3xl font-semibold tracking-tight sm:text-4xl">{heading(page, locale)}</h1>
      <p className="mt-2 text-lg font-medium text-slate-100">{scoringLine(summarizeTeamMatches(matches), locale)}.</p>
      <p className="mt-1 text-sm leading-relaxed text-slate-300">{coverage(page, locale)}</p>
      {cups.map(run => <WorldCupJourney key={run.year} run={run} locale={locale} />)}
      {(page.slug === 'champions-league' || page.slug === 'euros') &&
        <UefaJourney runs={uefaRuns(page.slug, matches)} locale={locale} />}
      <RecordExplorer key={page.slug} page={page} matches={matches} locale={locale} />
      <div className="mt-7 flex flex-wrap justify-between gap-4 text-sm text-indigo-200">
        {es ? <Link href="/es/grandes-partidos" className="hover:underline">Ver grandes partidos →</Link> :
        <Link href={isUcl ? '/insights/champions-league-knockouts' : isFinals ? '/insights/finals' : '/insights'} className="hover:underline">
          {isUcl ? 'Read the Champions League analysis' : isFinals ? 'Read the finals analysis' : 'More analysis'} →
        </Link>}
        <Link href={es ? '/es/metodologia' : '/methodology'} className="hover:underline">{es ? 'Fuentes y cobertura' : 'Sources & coverage'}</Link>
      </div>
    </main>
  );
}
