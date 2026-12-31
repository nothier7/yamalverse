import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import RatingBadge from '../components/RatingBadge';
import { TeamsAndScore } from '../components/RecentFormSection';
import type { ExtraLanguage } from '../lib/extraRoutes';
import { competitionName, teamName } from '../lib/footballNames';
import { positiveInteger, validMatchId } from '../lib/matchArchive';
import { matchSocialImage } from '../lib/matchPreview';
import { matchCompetition, matchStory } from '../lib/matchStory';
import { matchHref, readMatchScore } from '../lib/matchSummary';
import { getPageMatch, type MatchDetail } from '../lib/queries/getMatchDetail';
import { localizedPath } from '../lib/siteLanguages';
import ShareMatch from '../matches/ShareMatch';
import Breadcrumbs from './Breadcrumbs';
import { gameLabels } from './labels';
import { gameDate, gameHref, gameOutcome } from './matchText';
import { localizedMetadata } from './metadata';
import { roundName } from './round';
import MatchBreakdown, { MatchTools } from '../components/MatchBreakdown';

export type GameProps = { params: Promise<{ id: string }> };

async function readGame(params: GameProps['params']) {
  const raw = (await params).id;
  const id = positiveInteger(raw);
  if (id === null || String(id) !== raw || !validMatchId(id)) notFound();
  const result = await getPageMatch(id);
  if (result.kind === 'missing') notFound();
  return result;
}

function fixture(match: MatchDetail, lang: ExtraLanguage) {
  return teamName(match.team, lang) + ' – ' + teamName(match.opponent, lang);
}

function headlineStats(match: MatchDetail, lang: ExtraLanguage): [string, number | null][] {
  const t = gameLabels[lang];
  return [[t.minutes, match.minutes], [t.goals, match.goals], [t.assists, match.assists], [t.dribbles, match.take_ons_successful]];
}

export async function detailMetadata(lang: ExtraLanguage, { params }: GameProps): Promise<Metadata> {
  const result = await readGame(params);
  const t = gameLabels[lang];
  if (result.kind !== 'match') return { title: t.detail, robots: { index: false } };
  const { match } = result;
  const date = gameDate(match.date, lang, true);
  const title = `Lamine Yamal · ${fixture(match, lang)} · ${date}`;
  const score = readMatchScore(match.result_score);
  const line = score ? `${teamName(match.team, lang)} ${score.teamScore}–${score.opponentScore} ${teamName(match.opponent, lang)}` : fixture(match, lang);
  const facts = headlineStats(match, lang).flatMap(([label, value]) => value === null ? [] : [label + ': ' + value]);
  const lead = matchStory(match, lang)[0] ?? ['Lamine Yamal', ...facts].join(' · ');
  const description = [line, matchCompetition(match, lang), date, lead].filter(Boolean).join(' · ');
  return localizedMetadata(matchHref(match.id), lang, title, description, matchSocialImage(match, lang));
}

function Related({ match, lang }: { match: MatchDetail; lang: ExtraLanguage }) {
  const t = gameLabels[lang];
  const archive = localizedPath('/matches', lang) ?? '/matches';
  const links = [{ href: localizedPath('/defense', lang) ?? '/defense', label: t.defense }];
  if (match.type) {
    const params = new URLSearchParams({ team: match.type.toLowerCase() });
    const period = match.type === 'Club' ? match.season : match.year;
    if (period) {
      params.set(match.type === 'Club' ? 'season' : 'year', String(period));
      links.push({ href: archive + '?' + params, label: teamName(match.team, lang) + ' ' + period });
    }
  }
  if (match.opponent) links.push({
    href: archive + '?' + new URLSearchParams({ q: match.opponent }), label: t.versus + ': ' + teamName(match.opponent, lang),
  });
  if (match.competition) links.push({
    href: archive + '?' + new URLSearchParams({ competition: match.competition }), label: competitionName(match.competition, lang),
  });
  return (
    <nav aria-label={t.more} className="mt-3 flex flex-wrap gap-x-5 text-sm font-medium text-indigo-200">
      {links.map(({ href, label }) => <Link key={href} href={href} prefetch={false} className="py-2 hover:underline">{label} →</Link>)}
    </nav>
  );
}

export default async function Details({ lang, params }: GameProps & { lang: ExtraLanguage }) {
  const t = gameLabels[lang];
  const result = await readGame(params);
  if (result.kind === 'unavailable') {
    return (
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <Link href={localizedPath('/matches', lang) ?? '/matches'} className="text-indigo-200 hover:underline">← {t.archive}</Link>
        <h1 className="mt-3 text-2xl font-semibold">{t.detail}</h1>
        <p role="alert" className="mt-2 text-sm text-slate-300">{t.error}</p>
      </main>
    );
  }
  const { match } = result;
  const name = fixture(match, lang);
  const summary = matchStory(match, lang).join(' ');
  const outcome = gameOutcome(match.result_outcome, lang);
  const locations = new Map(Object.entries(t.locations));
  const location = match.location && locations.get(match.location);
  const positions = new Map(Object.entries(t.positions));
  const position = match.position?.split(',').map(code => positions.get(code.trim())).filter(Boolean).join(', ');
  const round = roundName(match.round, lang);
  return (
    <main className="mx-auto w-full max-w-4xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-2">
        <Breadcrumbs lang={lang} current={{ name, href: gameHref(match.id, lang) }} />
        <ShareMatch id={match.id} locale={lang} />
      </div>
      <header className="overflow-hidden rounded-xl border border-white/10 bg-[#111635]">
        <div className="px-4 py-4 sm:px-6 sm:py-5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300 sm:text-sm">
            <time dateTime={match.date}>{gameDate(match.date, lang, true)}</time>
            {match.competition && <span>· {competitionName(match.competition, lang)}</span>}
            {round && <span>· {round}</span>}
            {location && <span>· {location}</span>}
            {outcome && <span className={`rounded px-1.5 py-0.5 text-xs font-semibold ${outcome.className}`}>{outcome.label}</span>}
          </div>
          <h1 className="mt-2.5 text-balance text-2xl font-semibold tracking-tight sm:text-3xl">{name}</h1>
          {summary && <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">{summary}</p>}
          <div className="mt-4 max-w-sm rounded-lg border border-white/10 bg-slate-950/50 px-3 py-2.5">
            <TeamsAndScore match={match} featured locale={lang} />
          </div>
        </div>
        <section aria-labelledby="match-performance" className="border-t border-white/10 bg-slate-950/45 px-3 py-4 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 id="match-performance" className="font-semibold">Lamine Yamal</h2>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-300">
                {match.start !== null && <span>{match.start ? t.starter : t.substitute}</span>}
                {position && <span>{position}</span>}
                {match.motm && <span className="text-amber-200">{t.motm}</span>}
              </div>
            </div>
            <RatingBadge rating={match.rating} locale={lang} featured />
          </div>
          <dl className="mt-3 grid grid-cols-2 gap-y-3 border-t border-white/10 pt-3 text-center sm:grid-cols-4 sm:divide-x sm:divide-white/10">
            {headlineStats(match, lang).map(([label, value]) => (
              <div key={label}>
                <dt className="text-xs text-slate-300">{label}</dt>
                <dd className="mt-0.5 text-lg font-semibold tabular-nums">{value ?? '–'}</dd>
              </div>
            ))}
          </dl>
        </section>
        <MatchTools match={match} locale={lang} />
      </header>
      <Related match={match} lang={lang} />
      <MatchBreakdown match={match} locale={lang} />
    </main>
  );
}
