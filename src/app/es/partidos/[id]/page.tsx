import { ArrowLeft } from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import RatingBadge from '../../../components/RatingBadge';
import { TeamsAndScore } from '../../../components/RecentFormSection';
import { outcomeEs, performanceLineEs } from '../../../lib/archiveEs';
import { competitionEs, dateEs, localeAlternates, roundEs, spanishPath, teamEs } from '../../../lib/locale';
import { positiveInteger, validMatchId } from '../../../lib/matchArchive';
import { matchSocialImage } from '../../../lib/matchCard';
import { matchHref, readMatchScore } from '../../../lib/matchSummary';
import { getMatchDetail, type MatchDetail } from '../../../lib/queries/getMatchDetail';
import { seasonSlug } from '../../../lib/seasonArchive';
import { teamMatchesHref } from '../../../lib/teamStats';
import ShareMatch from '../../../matches/ShareMatch';
import { textLink } from '../../../seasons/SeasonTable';
import Estadisticas from './Estadisticas';

type Props = { params: Promise<{ id: string }> };
const locations = new Map([['Home', 'Local'], ['Away', 'Visitante'], ['Neutral', 'Campo neutral']]);
const positions = new Map([['AM', 'Mediapunta'], ['FW', 'Delantero'], ['LW', 'Extremo izquierdo'],
  ['RM', 'Interior derecho'], ['RW', 'Extremo derecho'], ['WB', 'Carrilero']]);

async function readMatch(params: Props['params']) {
  const id = positiveInteger((await params).id);
  if (id === null || !validMatchId(id)) notFound();
  const result = await getMatchDetail(id);
  if (result.kind === 'missing') notFound();
  return result;
}

function fixture(match: MatchDetail) {
  return `${teamEs(match.team)} vs. ${teamEs(match.opponent)}`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const result = await readMatch(params);
  if (result.kind !== 'match') return { title: 'Estadísticas de Lamine Yamal' };
  const { match } = result;
  const date = dateEs(match.date, 'full');
  const title = `Lamine Yamal: ${fixture(match)} · ${date}`;
  const score = readMatchScore(match.result_score);
  const line = score ? `${teamEs(match.team)} ${score.teamScore}–${score.opponentScore} ${teamEs(match.opponent)}` : fixture(match);
  const competition = match.competition ? ', ' + competitionEs(match.competition) : '';
  const description = `${line}${competition}, ${date}. ${performanceLineEs(match) ?? 'Consulta las estadísticas de Lamine Yamal en este partido.'}`;
  const images = [matchSocialImage(match, 'es')];
  const alternates = localeAlternates(matchHref(match.id), 'es');
  return {
    title, description, alternates,
    openGraph: { title, description, url: alternates.canonical, images, locale: 'es_ES', alternateLocale: 'en_US', siteName: 'Yamalverse' },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function Partido({ params }: Props) {
  const result = await readMatch(params);
  const back = (
    <Link href="/es/partidos" className={`inline-flex min-h-11 items-center gap-2 text-sm ${textLink}`}>
      <ArrowLeft aria-hidden="true" className="size-4" /> Todos los partidos
    </Link>
  );
  if (result.kind === 'unavailable') {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {back}
        <h1 className="mt-3 text-2xl font-semibold">Ficha del partido</h1>
        <p role="alert" className="mt-2 text-sm text-slate-300">No se ha podido cargar la ficha. Vuelve a cargar la página.</p>
      </main>
    );
  }

  const { match } = result;
  const outcome = outcomeEs(match.result_outcome);
  const summary = performanceLineEs(match);
  const slug = seasonSlug(match);
  const competition = match.type && match.competition && spanishPath(teamMatchesHref(match.type, null, match.competition));
  const stats = [
    ['Minutos', match.minutes], ['Goles', match.goals], ['Asistencias', match.assists], ['Regates', match.take_ons_successful],
  ] as const;
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {back}
        <ShareMatch id={match.id} locale="es" />
      </div>
      <header className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-[#111635]">
        <div className="px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300 sm:text-sm">
            <time dateTime={match.date}>{dateEs(match.date, 'full')}</time>
            {match.competition && <span>· {competitionEs(match.competition)}</span>}
            {match.round && roundEs(match.round) !== competitionEs(match.competition) && <span>· {roundEs(match.round)}</span>}
            {match.location && locations.has(match.location) && <span>· {locations.get(match.location)}</span>}
            {outcome && <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${outcome.className}`}>{outcome.label}</span>}
          </div>
          <h1 className="mt-2.5 text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{fixture(match)}</h1>
          {summary && <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">{summary}</p>}
          <div className="mt-4 max-w-sm rounded-lg border border-white/10 bg-slate-950/50 px-3 py-2.5">
            <TeamsAndScore match={match} featured locale="es" />
          </div>
        </div>
        <section aria-labelledby="match-performance" className="border-t border-white/10 bg-slate-950/45 px-3 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="match-performance" className="font-semibold">Lamine Yamal</h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
                {match.start !== null && <span>{match.start ? 'Titular' : 'Suplente'}</span>}
                {match.position && match.position !== '0' && <span>{match.position.split(',').map(code => positions.get(code.trim()) ?? code).join(', ')}</span>}
                {match.motm && <span className="text-amber-200">Jugador del partido</span>}
              </div>
            </div>
            <RatingBadge rating={match.rating} featured locale="es" />
          </div>
          <dl className="mt-3 grid grid-cols-[1fr_1fr_1.35fr_1fr] divide-x divide-white/10 border-t border-white/10 pt-3 text-center">
            {stats.map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-slate-300">{label}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value ?? '–'}</dd>
              </div>
            ))}
          </dl>
        </section>
      </header>
      <nav aria-label="Más estadísticas" className="mt-3 flex flex-wrap gap-x-5 text-sm">
        {slug && <Link href={`/es/temporadas/${slug}`} className={`py-2 ${textLink}`}>{teamEs(match.team)} {match.type === 'Club' ? match.season : match.year} →</Link>}
        {match.opponent && <Link href={`/es/partidos?${new URLSearchParams({ q: match.opponent })}`} className={`py-2 ${textLink}`}>Contra {teamEs(match.opponent)} →</Link>}
        {competition && <Link href={competition} className={`py-2 ${textLink}`}>{competitionEs(match.competition)} →</Link>}
      </nav>
      <Estadisticas match={match} />
      <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-300">
        <p>Las asistencias siguen el criterio de Opta. Un guion indica que falta el dato.</p>
        <Link className={`py-2 ${textLink}`} href={`/feedback?type=correction&match=${match.id}`}>Notificar un error (en inglés) →</Link>
      </footer>
    </main>
  );
}
