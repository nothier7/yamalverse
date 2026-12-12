import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import TeamCrest from '../components/TeamCrest';
import { buildBigGameCard } from '../lib/bigGameCard';
import ShareBigGames from './ShareBigGames';
import Link from 'next/link';
import MatchEvents from '../components/MatchEvents';
import RatingBadge from '../components/RatingBadge';
import { rankingTeamKey, RANK_THRESHOLDS, readBigGameRound, ROUND_FILTERS, selectBigGames, summarizeBigGameRatings, type BigGameEntry, type BigGameView, type RankThreshold } from '../lib/bigGames';
import { getArchiveOptions, matchScope, positiveInteger, readArchiveFilters } from '../lib/matchArchive';
import { formatMatchDate, matchHref, readMatchScore } from '../lib/matchSummary';
import { normalizeOpponentName, opponentSearchNames } from '../lib/opponents';
import { competitionLabel } from '../lib/progression';
import { summarizeTeamMatches } from '../lib/teamStats';

const VIEWS: { value: BigGameView; label: string }[] = [
  { value: 'all', label: 'All qualifying' },
  { value: 'knockout', label: 'Knockout games' },
  { value: 'ranked', label: 'Ranked opponents' },
];
const PAGE_SIZE = 20;
const FOCUS = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300';
const CONTROL = `min-h-10 min-w-0 rounded-lg border border-white/10 bg-slate-950/60 px-2.5 text-sm text-slate-100 scheme-dark ${FOCUS}`;
const NUMBER = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });
const ROUND_GROUPS = [
  { value: 'exact', label: 'Single round' },
  { value: 'onward', label: 'Round onward' },
];

function href(params: URLSearchParams, values: Record<string, string> = {}) {
  const next = new URLSearchParams(params);
  next.delete('page');
  for (const [key, value] of Object.entries(values)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return `/big-games${next.size ? `?${next}` : ''}`;
}

function isView(value: string | null): value is BigGameView {
  return VIEWS.some((view) => view.value === value);
}

function MatchRow({ entry, cutoff }: { entry: BigGameEntry; cutoff: RankThreshold }) {
  const { match, knockout, rank } = entry;
  const score = readMatchScore(match.result_score);
  return (
    <li className="grid min-w-0 grid-cols-[minmax(0,1fr)_2.25rem] items-center gap-x-3 gap-y-2 px-3 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto_2.25rem] sm:gap-x-4 sm:px-4">
      <div className="min-w-0">
        <p className="flex flex-wrap gap-x-2 text-xs text-slate-400">
          <time dateTime={match.date}>{formatMatchDate(match.date, 'full')}</time>
          {match.competition ? <span>{competitionLabel(match.competition)}</span> : null}
        </p>
        <Link href={matchHref(match.id)} prefetch={false}
          className={`mt-1 inline-flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-sm text-sm font-semibold text-white hover:text-indigo-200 hover:underline ${FOCUS}`}>
          <span className="inline-flex items-center gap-1"><TeamCrest team={match.team} />{match.team ?? 'Unknown team'}</span>
          <span className="tabular-nums">{score ? `${score.teamScore}–${score.opponentScore}` : match.result_score ?? 'vs'}</span>
          <span className="inline-flex items-center gap-1"><TeamCrest team={match.opponent} />{match.opponent ?? 'Unknown opponent'}</span>
          <ArrowRight aria-hidden="true" className="size-3 shrink-0 self-center text-indigo-300" />
          <span className="sr-only">Match stats</span>
        </Link>
        <div className="mt-1.5 flex flex-wrap gap-1.5 text-xs">
          {knockout ? <span className="rounded bg-amber-300/10 px-1.5 py-1 font-medium text-amber-200">{knockout}</span> : null}
          {rank && rank.rank <= cutoff ? (
            <a href={rank.source} target="_blank" rel="noreferrer"
              className={`inline-flex items-center gap-1 rounded bg-teal-300/10 px-1.5 py-1 font-medium text-teal-200 hover:underline ${FOCUS}`}
              title={rank.edition}
              aria-label={`${rank.system} rank ${rank.rank}, ${rank.edition} ranking source`}>
              {rank.system} #{rank.rank} <ArrowUpRight aria-hidden="true" className="size-3" />
            </a>
          ) : null}
        </div>
      </div>
      <MatchEvents match={match} showCards={false} className="col-start-1 sm:col-start-2 sm:row-start-1" />
      <div className="col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1">
        <RatingBadge rating={match.rating} />
      </div>
    </li>
  );
}

export default function BigGamesView({ entries, params }: { entries: BigGameEntry[]; params: URLSearchParams }) {
  const scope = matchScope(params.get('team'));
  const options = getArchiveOptions(entries.map(({ match }) => match), scope);
  const viewParam = params.get('view');
  const view = isView(viewParam) ? viewParam : 'all';
  const cutoff = RANK_THRESHOLDS.find((rank) => String(rank) === params.get('top')) ?? 10;
  const query = params.get('q')?.slice(0, 80).trim() ?? '';
  const round = readBigGameRound(params.get('round'));
  const period = params.get('period') ?? '';
  const [kind, label = ''] = period.split(':');
  const periodParams = new URLSearchParams();
  if (kind === 'season' || kind === 'year') periodParams.set(kind, label);
  const active = readArchiveFilters(periodParams, options).period;
  const search = normalizeOpponentName(query);
  const searchKey = rankingTeamKey(query);
  const filtered = entries.filter(({ match }) => {
    if (scope !== 'all' && match.type !== scope) return false;
    if (active.kind === 'season' && (match.type !== 'Club' || active.value !== match.season)) return false;
    if (active.kind === 'year' && (match.type !== 'International' || active.value !== match.year)) return false;
    return !search || (match.opponent !== null && (rankingTeamKey(match.opponent) === searchKey
      || opponentSearchNames(match.opponent, match.type).some((name) => name.includes(search))));
  });
  const qualifying = selectBigGames(filtered, view, cutoff, round);
  const pages = Math.max(1, Math.ceil(qualifying.length / PAGE_SIZE));
  const page = Math.min(pages, positiveInteger(params.get('page')) ?? 1);
  const shown = qualifying.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const matches = qualifying.map(({ match }) => match);
  const totals = summarizeTeamMatches(matches);
  const ratings = summarizeBigGameRatings(matches);
  const card = buildBigGameCard({ matches, totals, ratings, scope, active, view, cutoff, round, query });
  const metrics = [
    ['Appearances', totals.appearances], ['Goals', totals.goals], ['Assists', totals.assists],
    ['Minutes', totals.minutes], ['G+A per 90', totals.per90],
  ] as const;
  const preserved = new URLSearchParams();
  if (scope !== 'all') preserved.set('team', scope.toLowerCase());
  if (active.kind !== 'all') preserved.set('period', `${active.kind}:${active.value}`);
  if (query) preserved.set('q', query);
  if (round) preserved.set('round', round.value);
  if (cutoff !== 10) preserved.set('top', String(cutoff));
  if (view !== 'all') preserved.set('view', view);
  const tabStyle = `inline-flex min-h-10 items-center rounded-md px-2.5 text-xs font-medium text-slate-300 hover:bg-white/10 aria-[current=true]:bg-indigo-300/15 aria-[current=true]:text-indigo-100 sm:text-sm ${FOCUS}`;

  return (
    <>
      <nav aria-label="Big Games views" className="mb-3 flex w-fit flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-slate-950/50 p-1">
        {VIEWS.map(({ value, label: text }) => (
          <Link key={value} href={href(preserved, { view: value === 'all' ? '' : value })}
            aria-current={view === value ? 'true' : undefined} className={tabStyle} prefetch={false}>{text}</Link>
        ))}
      </nav>
      <form action="/big-games" className="mb-4 flex flex-wrap items-center gap-2">
        {view !== 'all' ? <input type="hidden" name="view" value={view} /> : null}
        <input type="hidden" name="top" value={cutoff} />
        <input type="search" aria-label="Find an opponent" placeholder="Find an opponent" defaultValue={query}
          name="q" maxLength={80} className={`${CONTROL} w-full sm:w-48`} />
        <select name="team" aria-label="Team" defaultValue={scope === 'all' ? '' : scope.toLowerCase()} className={CONTROL}>
          <option value="">All teams</option><option value="club">Barcelona</option><option value="international">Spain</option>
        </select>
        <select name="period" aria-label="Period" defaultValue={active.kind === 'all' ? '' : `${active.kind}:${active.value}`} className={CONTROL}>
          <option value="">All time</option>
          <optgroup label="Club seasons">
            {options.seasons.map((season) => <option key={season} value={`season:${season}`}>{season}</option>)}
          </optgroup>
          <optgroup label="Calendar years">
            {options.years.map((year) => <option key={year} value={`year:${year}`}>{year}</option>)}
          </optgroup>
        </select>
        <select name="round" aria-label="Knockout round" defaultValue={round?.value ?? ''} className={CONTROL}>
          <option value="">Any round</option>
          {ROUND_GROUPS.map((group) => (
            <optgroup key={group.value} label={group.label}>
              {ROUND_FILTERS.filter((option) => option.group === group.value).map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <button type="submit" className={`${CONTROL} border-indigo-300/25 bg-indigo-300/10 font-medium hover:bg-indigo-300/20`}>Apply filters</button>
      </form>

      {view !== 'knockout' ? (
        <nav aria-label="Opponent rank cutoff" className="mb-4 flex flex-wrap gap-2">
          {RANK_THRESHOLDS.map((top) => {
            const count = selectBigGames(filtered, 'ranked', top, round).length;
            return (
              <Link key={top} prefetch={false} scroll={false}
                href={href(preserved, { top: top === 10 ? '' : String(top) })}
                aria-current={cutoff === top ? 'true' : undefined}
                className={`${tabStyle} border border-white/10 bg-slate-950/50`}>
                Top {top}
                <span className="ml-1.5 tabular-nums text-slate-400">{count} {count === 1 ? 'match' : 'matches'}</span>
              </Link>
            );
          })}
        </nav>
      ) : null}

      <section id="big-game-results" aria-labelledby="big-game-totals" className="mb-4 overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
        <div className="border-b border-white/10 px-3 py-3 sm:px-4">
          <div className="flex items-center justify-between gap-2">
            <h2 id="big-game-totals" className="font-semibold text-white">{VIEWS.find(({ value }) => value === view)?.label} totals</h2>
            {card && <ShareBigGames key={preserved.toString()} card={card} />}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            {round ? `${round.label}${view === 'ranked' ? ` against Top ${cutoff} opponents` : ''}.`
              : view === 'knockout' ? 'All recorded knockout stages in official competitions.'
                : view === 'ranked' ? `Matches against opponents with a verified Top ${cutoff} rank.`
                  : `Knockout games and matches against Top ${cutoff} opponents. Each match is counted once.`}
          </p>
        </div>
        <dl className="grid grid-cols-3 text-center sm:grid-cols-6 sm:divide-x sm:divide-white/10">
          {metrics.map(([name, value]) => (
            <div key={name} className="px-2 py-3">
              <dt className="text-xs text-slate-400">{name}</dt>
              <dd className="mt-0.5 text-xl font-semibold tabular-nums text-white sm:text-2xl">{value === null ? '–' : NUMBER.format(value)}</dd>
            </div>
          ))}
          <div className="px-2 py-3">
            <dt className="text-xs text-slate-400">Average rating</dt>
            <dd className="mt-0.5 text-xl font-semibold tabular-nums text-white sm:text-2xl">
              {ratings.average === null ? '–' : ratings.average.toFixed(2)}
            </dd>
            {totals.appearances > 0 ? (
              <dd className="mt-0.5 text-xs text-slate-400">{ratings.count} of {totals.appearances} rated</dd>
            ) : null}
          </div>
        </dl>
      </section>

      <section aria-labelledby="big-match-log" className="overflow-hidden rounded-xl border border-white/10 bg-slate-950/50">
        <h2 id="big-match-log" className="border-b border-white/10 px-3 py-3 font-semibold text-white sm:px-4">Big game match log</h2>
        {shown.length ? <ol className="divide-y divide-white/10">{shown.map((entry) => <MatchRow key={entry.match.id} entry={entry} cutoff={cutoff} />)}</ol>
          : <p className="px-4 py-6 text-sm text-slate-300">No verified qualifying matches for these filters.</p>}
        {pages > 1 ? (
          <nav aria-label="Big game match log pages" className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 px-3 py-3 sm:px-4">
            <span className="text-xs tabular-nums text-slate-400">Page {page} of {pages}</span>
            <span className="flex gap-2">
              {page > 1 ? <Link prefetch={false} className={tabStyle} href={`${href(preserved, { page: page === 2 ? '' : String(page - 1) })}#big-game-results`}>
                <ChevronLeft aria-hidden="true" className="size-4" /> Previous
              </Link> : null}
              {page < pages ? <Link prefetch={false} className={tabStyle} href={`${href(preserved, { page: String(page + 1) })}#big-game-results`}>
                Next <ChevronRight aria-hidden="true" className="size-4" />
              </Link> : null}
            </span>
          </nav>
        ) : null}
      </section>

      <section aria-labelledby="big-game-method" className="mt-6 text-sm leading-relaxed text-slate-300">
        <h2 id="big-game-method" className="font-semibold text-white">What counts as a big game?</h2>
        <p className="mt-2">Knockout matches include recorded elimination rounds in official senior competitions, including rounds of 32 and 16, play-offs, quarter-finals, semi-finals, and finals. Group and league phases do not qualify on stage alone.</p>
        <p className="mt-2">
          Club opponent ranks use the <a className="text-indigo-200 underline" href="https://www.uefa.com/nationalassociations/uefarankings/club/">UEFA five-season coefficient</a> from before the season.
          {' '}Spain’s opponents use the <a className="text-indigo-200 underline" href="https://inside.fifa.com/fifa-rankings/world-ranking/men">official FIFA men’s ranking</a> before the match.
          {' '}Only verified top-20 ranks count. An unverified rank doesn’t exclude a knockout game.
        </p>
      </section>
    </>
  );
}
