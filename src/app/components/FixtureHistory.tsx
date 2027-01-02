import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { fixtureGuide } from '../lib/fixtureGuide';
import { teamName } from '../lib/footballNames';
import { names, gameCount } from '../lib/careerRaceLabels';
import type { Fixture } from '../lib/matchday';
import type { MatchLogRow } from '../lib/queries/getMatchLog';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import ShareOpponent from '../opponents/ui/ShareOpponent';
import MatchEvents from './MatchEvents';
import RatingBadge from './RatingBadge';

const labels = {
  en: ['Career milestone', 'Appearances'],
  es: ['Hito en su carrera', 'Partidos'],
  fr: ['Cap en carrière', 'Matchs'],
  pt: ['Marca na carreira', 'Jogos'],
  ca: ['Fita de la carrera', 'Partits'],
};

export default function FixtureHistory({ fixture, matches, lang, absent }: {
  fixture: Fixture; matches: MatchLogRow[]; lang: SiteLanguage; absent: boolean;
}) {
  const { meetings, opponent, target } = fixtureGuide(fixture, matches);
  const metrics = { ...names[lang], contributions: names[lang].ga, appearances: labels[lang][1] };
  if (!meetings.length && (!target || absent)) return null;
  return <div className="mt-2 border-t border-white/10 pt-1 text-xs">
    {target && !absent && <p className="mt-2 flex flex-wrap items-center justify-between gap-1 font-medium text-slate-200">
      <span>{labels[lang][0]} · {metrics[target.stat]}</span>
      <span className="font-semibold tabular-nums text-blue-200">{target.count} / {target.target}</span>
    </p>}
    {meetings.length > 0 && <details className="group">
      <summary className="flex min-h-10 cursor-pointer list-none items-center justify-between gap-1 font-medium text-indigo-200 hover:underline">
        <span>Yamal vs {teamName(opponent, lang)} · {gameCount(meetings.length, lang)}</span>
        <ChevronDown size={15} className="group-open:rotate-180" aria-hidden />
      </summary>
      <div className="mb-2 flex justify-end">
        <ShareOpponent opponent={opponent} matches={meetings} locale={lang} />
      </div>
      {meetings.map(match => (
        <Link key={match.id} href={gameHref(match.id, lang)} prefetch={false}
          className="flex min-h-11 flex-wrap items-center justify-between gap-1 border-t border-white/10 py-2 text-slate-200 hover:text-white">
          <time dateTime={match.date}>{gameDate(match.date, lang)}</time>
          <MatchEvents match={match} locale={lang} showCards={false} />
          <RatingBadge rating={match.rating} locale={lang} />
        </Link>
      ))}
    </details>}
  </div>;
}
