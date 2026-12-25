import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import TeamCrest from '../components/TeamCrest';
import { buildBigGameCard } from '../lib/bigGameCard';
import ShareBigGames from './ShareBigGames';
import Link from 'next/link';
import MatchEvents from '../components/MatchEvents';
import RatingBadge from '../components/RatingBadge';
import { competitionEs, dateEs, roundEs, teamEs, type Locale } from '../lib/locale';
import { bigGameParams, bigGamesPath, bigGameRecordUrl, getBigGameSelection, summarizeBigGameRatings, type BigGameEntry, type RankThreshold } from '../lib/bigGames';
import { positiveInteger } from '../lib/matchArchive';
import { formatMatchDate, matchHref, readMatchScore } from '../lib/matchSummary';
import { competitionLabel } from '../lib/progression';
import { summarizeTeamMatches } from '../lib/teamStats';
import BigGameFilters from './BigGameFilters';

const PAGE_SIZE = 20;
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const PAGE_LINK = `inline-flex min-h-11 items-center gap-1 rounded-md px-2.5 text-sm font-medium text-slate-300 hover:bg-white/10 ${FOCUS}`;

function fullDate(date: string, locale: Locale) {
  return locale === 'es' ? dateEs(date, 'full') : formatMatchDate(date, 'full');
}

function pageHref(params: URLSearchParams, page: number, locale: Locale) {
  const next = new URLSearchParams(params);
  if (page > 1) next.set('page', String(page));
  return `${bigGamesPath(locale)}${next.size ? `?${next}` : ''}#big-game-results`;
}

function MatchRow({ entry, cutoff, locale }: { entry: BigGameEntry; cutoff: RankThreshold; locale: Locale }) {
  const es = locale === 'es';
  const { match, knockout, rank } = entry;
  const score = readMatchScore(match.result_score);
  const edition = es && rank?.system === 'FIFA' ? dateEs(rank.edition, 'full') : rank?.edition;
  return (
    <li className="grid min-w-0 grid-cols-[minmax(0,1fr)_2.25rem] items-center gap-x-3 gap-y-2 px-3 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto_2.25rem] sm:gap-x-4 sm:px-4">
      <div className="min-w-0">
        <p className="flex flex-wrap gap-x-2 text-xs text-slate-400">
          <time dateTime={match.date}>{fullDate(match.date, locale)}</time>
          {match.competition ? <span>{es ? competitionEs(match.competition) : competitionLabel(match.competition)}</span> : null}
        </p>
        <Link href={es ? `/es/partidos/${match.id}` : matchHref(match.id)} prefetch={false}
          className={`mt-1 inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-sm text-sm font-semibold text-white hover:text-indigo-200 hover:underline ${FOCUS}`}>
          <span className="inline-flex items-center gap-1"><TeamCrest team={match.team} />{es ? teamEs(match.team) : match.team ?? 'Unknown team'}</span>
          <span className="tabular-nums">{score ? `${score.teamScore}–${score.opponentScore}` : match.result_score ?? 'vs'}</span>
          <span className="inline-flex items-center gap-1"><TeamCrest team={match.opponent} />{es ? teamEs(match.opponent) : match.opponent ?? 'Unknown opponent'}</span>
          <ArrowRight aria-hidden="true" className="size-3 shrink-0 self-center text-indigo-300" />
          <span className="sr-only">{es ? 'Estadísticas del partido' : 'Match stats'}</span>
        </Link>
        <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
          {knockout ? <span className="rounded bg-amber-300/10 px-1.5 py-1 font-medium text-amber-200">{es ? roundEs(knockout) : knockout}</span> : null}
          {rank && rank.rank <= cutoff ? (
            <a href={rank.source} target="_blank" rel="noreferrer"
              className={`inline-flex items-center gap-1 rounded bg-teal-300/10 px-1.5 py-1 font-medium text-teal-200 hover:underline ${FOCUS}`}
              title={edition}
              aria-label={es ? `Fuente: puesto ${rank.rank} en el ranking ${rank.system} (${edition})`
                : `${rank.system} rank ${rank.rank}, ${edition} ranking source`}>
              {rank.system} #{rank.rank} <ArrowUpRight aria-hidden="true" className="size-3" />
            </a>
          ) : null}
        </div>
      </div>
      <MatchEvents locale={locale} match={match} showCards={false} className="col-start-1 sm:col-start-2 sm:row-start-1" />
      <div className="col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1">
        <RatingBadge locale={locale} rating={match.rating} />
      </div>
    </li>
  );
}

export default function BigGamesView({ entries, params, locale }: { entries: BigGameEntry[]; params: URLSearchParams; locale: Locale }) {
  const es = locale === 'es';
  const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const { filters, options, qualifying, rankedCounts } = getBigGameSelection(entries, params);
  const { scope, active, cutoff, query } = filters;
  const preserved = bigGameParams(filters);
  const pages = Math.max(1, Math.ceil(qualifying.length / PAGE_SIZE));
  const page = Math.min(pages, positiveInteger(params.get('page')) ?? 1);
  const shown = qualifying.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const matches = qualifying.map(({ match }) => match);
  const totals = summarizeTeamMatches(matches);
  const ratings = summarizeBigGameRatings(matches);
  const card = buildBigGameCard({ matches, totals, ratings, ...filters }, locale);
  const through = matches[0]?.date;
  const team = active.kind === 'season' || scope === 'Club' ? 'Barcelona'
    : active.kind === 'year' || scope === 'International' ? (es ? 'España' : 'Spain')
    : es ? 'Barcelona y España' : 'Barcelona & Spain';
  const metrics = [
    [es ? 'Partidos' : 'Appearances', totals.appearances], [es ? 'Goles' : 'Goals', totals.goals], [es ? 'Asistencias' : 'Assists', totals.assists],
    [es ? 'Minutos' : 'Minutes', totals.minutes?.toLocaleString(locale)],
    [es ? 'G+A por 90' : 'G+A per 90', totals.per90 === null ? null : decimal.format(totals.per90)],
    [es ? 'Nota media' : 'Avg. rating', ratings.average === null ? null : decimal.format(ratings.average)],
  ] as const;

  return (
    <>
      <section aria-labelledby="big-game-totals" className="mb-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 id="big-game-totals" className="text-sm font-medium text-indigo-200 [overflow-wrap:anywhere] sm:text-base">
              {team}{active.kind !== 'all' && ` · ${active.value}`}{query && ` · ${es ? 'Búsqueda' : 'Search'}: “${query}”`}
              <span className="sr-only">{es ? ' · Totales' : ' totals'}</span>
            </h2>
            <p className="mt-0.5 text-sm text-slate-300">{card?.criteria ?? (es ? 'No hay partidos verificados con estos filtros.' : 'No verified qualifying matches for these filters.')}</p>
          </div>
          {card && through && <ShareBigGames locale={locale} key={preserved.toString()} card={card} record={{ url: bigGameRecordUrl(filters, locale), through }} />}
        </div>
        <dl className="mt-3 grid grid-cols-3 gap-y-4 border-y border-white/15 py-4 text-center sm:grid-cols-6 sm:py-5">
          {metrics.map(([name, value]) => (
            <div key={name} className="border-s border-white/10 first:border-s-0 max-sm:nth-4:border-s-0">
              <dt className="text-xs text-slate-300 sm:text-sm">{name}</dt>
              <dd className="mt-1 text-2xl font-semibold tracking-tight text-white tabular-nums sm:text-3xl">
                {value ?? <><span aria-hidden="true">–</span><span className="sr-only">{es ? 'Sin datos' : 'Not recorded'}</span></>}
              </dd>
            </div>
          ))}
        </dl>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-slate-300">
          {through && (
            <>
              <span>{es ? 'Hasta el ' : 'Through '}<time dateTime={through}>{fullDate(through, locale)}</time></span>
              <span>{es ? `${ratings.count} de ${totals.appearances} con nota` : `${ratings.count} of ${totals.appearances} rated`}</span>
            </>
          )}
          {preserved.size > 0 && <Link href={bigGamesPath(locale)} className={`font-medium text-indigo-200 hover:underline ${FOCUS}`}>{es ? 'Quitar filtros' : 'Reset filters'}</Link>}
        </div>
      </section>

      <BigGameFilters locale={locale} key={preserved.toString()} filters={filters} options={options} rankedCounts={rankedCounts} />

      <section id="big-game-results" aria-labelledby="big-match-log" className="scroll-mt-20 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-3 sm:px-4">
          <h2 id="big-match-log" className="font-semibold text-white">{es ? 'Historial de grandes partidos' : 'Big game match log'}</h2>
          <a href="#big-game-method" className={`text-xs text-indigo-200 hover:underline ${FOCUS}`}>{es ? '¿Qué se incluye?' : 'What counts?'}</a>
        </div>
        {shown.length ? <ol className="divide-y divide-white/10">{shown.map((entry) => <MatchRow locale={locale} key={entry.match.id} entry={entry} cutoff={cutoff} />)}</ol>
          : <p className="px-4 py-6 text-sm text-slate-300">{es ? 'Prueba con otro rival o amplía el período.' : 'Try another opponent or a broader period.'}</p>}
        {pages > 1 ? (
          <nav aria-label={es ? 'Páginas de grandes partidos' : 'Big game match log pages'} className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-3 sm:px-4">
            <span className="text-xs tabular-nums text-slate-400">{es ? `Página ${page} de ${pages}` : `Page ${page} of ${pages}`}</span>
            <span className="flex gap-2">
              {page > 1 ? <Link prefetch={false} className={PAGE_LINK} href={pageHref(preserved, page - 1, locale)}>
                <ChevronLeft aria-hidden="true" className="size-4" /> {es ? 'Anterior' : 'Previous'}
              </Link> : null}
              {page < pages ? <Link prefetch={false} className={PAGE_LINK} href={pageHref(preserved, page + 1, locale)}>
                {es ? 'Siguiente' : 'Next'} <ChevronRight aria-hidden="true" className="size-4" />
              </Link> : null}
            </span>
          </nav>
        ) : null}
      </section>

      <section aria-labelledby="big-game-method" className="mt-6 text-sm leading-relaxed text-slate-300">
        <h2 id="big-game-method" className="scroll-mt-20 font-semibold text-white">{es ? '¿Qué se considera un gran partido?' : 'What counts as a big game?'}</h2>
        <p className="mt-2">{es
          ? 'La vista combinada cuenta cada partido una sola vez, aunque cumpla los dos criterios. Incluye todas las eliminatorias registradas en competiciones oficiales de categoría absoluta, desde las rondas previas hasta la final. En partidos de liga o de la fase de grupos, solo cuenta la posición del rival en el ranking.'
          : 'Combined counts each match once, even if it meets both criteria. Knockout matches include recorded elimination rounds in official senior competitions, including rounds of 32 and 16, play-offs, quarter-finals, semi-finals, and finals. Group and league phases do not qualify on stage alone.'}</p>
        <p className="mt-2">
          {es ? 'Para los rivales del Barcelona usamos el ' : 'Club opponent ranks use the '}<a className="text-indigo-200 underline" href="https://www.uefa.com/nationalassociations/uefarankings/club/">{es ? 'coeficiente de clubes de la UEFA' : 'UEFA five-season coefficient'}</a>
          {es ? ' de las cinco temporadas anteriores.' : ' from before the season.'}
          {es ? ' Para los rivales de España usamos la ' : ' Spain’s opponents use the '}<a className="text-indigo-200 underline" href="https://inside.fifa.com/fifa-rankings/world-ranking/men">{es ? 'clasificación masculina oficial de la FIFA' : 'official FIFA men’s ranking'}</a>
          {es ? ' vigente antes del partido.' : ' before the match.'}
          {es ? ' Solo cuentan los puestos verificados entre los 20 primeros. Las eliminatorias se incluyen aunque se desconozca el puesto del rival.'
            : ' Only verified top-20 ranks count. An unverified rank doesn’t exclude a knockout game.'}
        </p>
      </section>
    </>
  );
}
