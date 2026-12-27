import { ArrowRight, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { dateEs, roundEs, spanishPath, teamEs } from '../lib/locale';
import { formatMatchDate, matchHref } from '../lib/matchSummary';
import type { HonourOccurrence } from './honoursTimeline';

type Campaign = NonNullable<HonourOccurrence['campaign']>;
type Match = Extract<Campaign, { kind: 'league' }>['latest'][number];

function MatchRow({ match, stage, es }: { match: Match; stage?: string; es: boolean }) {
  const final = stage === 'Final';
  const opponent = es ? teamEs(match.opponent) : match.opponent ?? '–';
  const date = es ? dateEs(match.date) : formatMatchDate(match.date);
  return (
    <li>
      <Link href={es ? '/es/partidos/' + match.id : matchHref(match.id)} prefetch={false}
        className={`group/row grid min-h-12 grid-cols-[1fr_auto_auto] items-center gap-2 px-2 py-2 text-xs tabular-nums hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-200 sm:px-3 sm:text-sm ${final ? 'bg-amber-200/10 text-amber-100' : 'text-slate-200'}`}>
        <span className="grid items-center gap-0.5 sm:grid-cols-[11rem_1fr] sm:gap-3">
          <span className={`text-xs ${final ? 'font-semibold' : 'text-slate-400'}`}>
            {stage ? (es ? roundEs(stage) : stage) + ' · ' : null}
            <time dateTime={match.date}>{date}</time>
          </span>
          <span className="font-medium">
            <span className="me-2 inline-block min-w-7 font-semibold">{match.score ?? '–'}</span>
            {opponent}
          </span>
        </span>
        <span className="flex flex-col items-end gap-x-4 gap-y-0.5 sm:flex-row sm:items-center">
          <span className="text-xs text-slate-300">{match.minutes ?? '–'} min</span>
          <span>
            {match.goals ?? '–'}<span aria-hidden="true"> G</span><span className="sr-only">{es ? ' goles' : ' goals'}</span>
            {' · '}
            {match.assists ?? '–'}<span aria-hidden="true"> A</span><span className="sr-only">{es ? ' asistencias' : ' assists'}</span>
          </span>
        </span>
        <ChevronRight className="size-4 text-slate-400 group-hover/row:text-white" aria-hidden="true" />
      </Link>
    </li>
  );
}

export default function CampaignDetails({ campaign, es }: { campaign: Campaign; es: boolean }) {
  if (campaign.kind === 'unavailable') {
    return <p className="mt-3 text-sm text-slate-300" role="status">
      {es ? 'Los datos de esta campaña no están disponibles.' : 'Match data for this campaign is unavailable.'}
    </p>;
  }
  const { totals, archive } = campaign;
  const stats = [
    [es ? 'Partidos' : 'Appearances', totals.appearances],
    [es ? 'Goles' : 'Goals', totals.goals],
    [es ? 'Asistencias' : 'Assists', totals.assists],
    [es ? 'Minutos' : 'Minutes', totals.minutes],
  ];
  return (
    <div className="mt-3 border-t border-white/10 pt-4">
      <dl className="grid grid-cols-2 gap-y-3 sm:grid-cols-4">
        {stats.map(([label, value]) => (
          <div key={label} className="border-l-2 border-amber-200/40 pl-3">
            <dt className="text-xs text-slate-300">{label}</dt>
            <dd className="text-xl font-semibold tabular-nums text-white sm:text-2xl">{value ?? '–'}</dd>
          </div>
        ))}
      </dl>
      {campaign.kind === 'cup' ? (
        <>
          <h4 className="mt-5 text-sm font-semibold text-white">{es ? 'Eliminatorias' : 'Knockout games'}</h4>
          {campaign.knockout ? (
            <p className="mt-1 text-xs text-slate-300">
              {es ? 'Partidos' : 'Appearances'}: {campaign.knockout.appearances}
              {' · '}{es ? 'Goles' : 'Goals'}: {campaign.knockout.goals ?? '–'}
              {' · '}{es ? 'Asistencias' : 'Assists'}: {campaign.knockout.assists ?? '–'}
            </p>
          ) : null}
          <ol className="mt-2 divide-y divide-white/10 overflow-hidden rounded-lg bg-slate-950/50">
            {campaign.rounds.map(match => <MatchRow key={match.id} match={match} stage={match.stage} es={es} />)}
            {campaign.final ? <MatchRow match={campaign.final} stage="Final" es={es} /> : (
              <li className="p-3 text-xs text-slate-300">{es ? 'Final sin confirmar en el archivo.' : 'Final not confirmed in the match archive.'}</li>
            )}
          </ol>
        </>
      ) : (
        <>
          <h4 className="mt-5 text-sm font-semibold text-white">{es ? 'Últimos partidos de liga' : 'Last league appearances'}</h4>
          <p className="mt-1 text-xs text-slate-300">
            {es ? 'La Liga se decide por puntos, sin eliminatorias ni final.' : 'La Liga is decided on points, with no knockout rounds or final.'}
          </p>
          <ol className="mt-2 divide-y divide-white/10 overflow-hidden rounded-lg bg-slate-950/50">
            {campaign.latest.map(match => <MatchRow key={match.id} match={match} es={es} />)}
          </ol>
        </>
      )}
      <Link href={es ? spanishPath(archive) ?? archive : archive} prefetch={false}
        className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-sm text-sm font-medium text-indigo-200 hover:underline focus-visible:outline-2 focus-visible:outline-indigo-300">
        {es ? 'Todos los partidos de la campaña' : 'All campaign matches'} <ArrowRight aria-hidden="true" className="size-4" />
      </Link>
    </div>
  );
}
