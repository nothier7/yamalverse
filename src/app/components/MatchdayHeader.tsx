import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { verifiedGap } from '../lib/availability';
import { copy as history, sheetDate } from '../availability/labels';
import { localizedPath } from '../lib/siteLanguages';
import { availability, update } from '../lib/matchday';
import { homeRevision } from '../lib/homeRevision';
import type { HomeAIInsight } from '../lib/ai-insights/types';
import { fixtureHref } from '../lib/kickoff';
import { competitionName, teamName } from '../lib/footballNames';
import type { Matchday } from '../lib/queries/getMatchday';
import type { MatchLogRow } from '../lib/queries/getMatchLog';
import FixtureHistory from './FixtureHistory';
import KickoffClock from './KickoffClock';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';
import { LatestMatch } from './RecentFormSection';
import TeamCrest from './TeamCrest';
import { browserLogo } from './browserLogos';
import { hubText } from '../matchday/text';

export const matchdayLabels = {
  en: {
    next: 'Next match', listed: 'Next listed match', unknown: 'Squad not confirmed', pending: 'Kickoff TBC',
    starting: 'Yamal starts', bench: 'Yamal is on the bench', absent: 'Yamal not listed in the squad',
    update: 'Yamal is back in group training. Squad not yet confirmed.', missing: 'Schedule unavailable',
  },
  es: {
    next: 'Próximo partido', listed: 'Próximo partido publicado', unknown: 'Convocatoria sin confirmar', pending: 'Hora por confirmar',
    starting: 'Yamal es titular', bench: 'Yamal es suplente', absent: 'Yamal no figura en la convocatoria',
    update: 'Yamal ha vuelto a entrenarse con el grupo. Convocatoria pendiente.', missing: 'Calendario no disponible',
  },
  fr: {
    next: 'Prochain match', listed: 'Prochain match annoncé', unknown: 'Groupe non confirmé', pending: 'Horaire à confirmer',
    starting: 'Yamal est titulaire', bench: 'Yamal est remplaçant', absent: 'Yamal ne figure pas sur la feuille de match',
    update: 'Yamal a repris l’entraînement collectif. Groupe à confirmer.', missing: 'Calendrier indisponible',
  },
  pt: {
    next: 'Próximo jogo', listed: 'Próximo jogo anunciado', unknown: 'Convocação a confirmar', pending: 'Horário a confirmar',
    starting: 'Yamal é titular', bench: 'Yamal está no banco', absent: 'Yamal não está na lista de convocados',
    update: 'Yamal voltou a treinar com o grupo. Convocação a confirmar.', missing: 'Calendário indisponível',
  },
  ca: {
    next: 'Proper partit', listed: 'Proper partit anunciat', unknown: 'Convocatòria per confirmar', pending: 'Hora per confirmar',
    starting: 'Yamal és titular', bench: 'Yamal és suplent', absent: 'Yamal no figura a la convocatòria',
    update: 'Yamal ha tornat a entrenar amb el grup. Convocatòria pendent.', missing: 'Calendari no disponible',
  },
};

const external = 'inline-flex items-center gap-0.5 font-medium text-indigo-200 hover:underline focus-visible:outline-2';
const eye = 'text-xs font-semibold uppercase tracking-[0.12em] text-indigo-200';

type MatchdayProps = { data: Matchday; lang: SiteLanguage; matches: MatchLogRow[] };

export function SelectionNote({ data, lang, last }: Pick<MatchdayProps, 'data' | 'lang'> & { last?: string }) {
  const { fixture, selection, now } = data;
  const status = availability(fixture, selection, last, now);
  return <>
    {status === 'update' && (
      <a href={update.url} className={external + ' mr-1.5'}>
        <time dateTime={update.date}>{new Date(update.date).toLocaleDateString(languageTag[lang], { day: 'numeric', month: 'short', timeZone: 'UTC' })}</time>
        <ArrowUpRight size={13} aria-hidden />
      </a>
    )}
    {matchdayLabels[lang][status]}
  </>;
}

function NextMatch({ data, lang, matches }: MatchdayProps) {
  const { fixture, selection, now, partial } = data;
  const copy = matchdayLabels[lang];
  if (!fixture) return (
    <section className="self-center py-4">
      <h2 className={eye}>{copy.next}</h2>
      <p className="mt-3 text-sm">{copy.missing}</p>
      <Link href={localizedPath('/matchday', lang) ?? '/matchday'} prefetch={false} className={external + ' min-h-10 text-sm'}>
        {hubText[lang].label} →
      </Link>
      <div className="mt-2 flex gap-4 text-sm">
        <a className={external} href="https://www.fcbarcelona.com/en/football/first-team/schedule">FC Barcelona ↗</a>
        <a className={external} href="https://rfef.es/es/selecciones/seleccion-absoluta">{teamName('Spain', lang)} ↗</a>
      </div>
    </section>
  );
  const locale = languageTag[lang];
  const date = new Date(fixture.kickoff);
  const timeZone = 'Europe/Madrid';
  const day = date.toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone });
  const time = date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone });
  const source = 'https://www.espn.com/soccer/match/_/gameId/' + fixture.id;

  return (
    <section className="min-w-0 py-1">
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <h2 className={eye}>{partial ? copy.listed : copy.next}</h2>
        <a className={external + ' text-xs'} href={source}>
          {competitionName(fixture.competition, lang)} <ArrowUpRight size={14} aria-hidden />
        </a>
      </div>
      <Link href={fixtureHref(fixture.id, lang)} prefetch={false}
        className="my-4 flex flex-wrap items-center justify-between gap-3 rounded-lg hover:text-indigo-200 focus-visible:outline-2">
        <div className="grid gap-2">
          {[fixture.home, fixture.away].map(name => (
            <div key={name} className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
              <TeamCrest team={name} size={24} /> {teamName(name, lang)}
            </div>
          ))}
        </div>
        <time dateTime={fixture.timed ? fixture.kickoff : fixture.kickoff.slice(0, 10)}
          className="flex flex-col text-xs text-slate-300 min-[430px]:text-right">
          <span className="mb-0.5 font-semibold tabular-nums text-white">
            {fixture.timed ? <><span className="text-xl tracking-tight">{time}</span> · Madrid</> : copy.pending}
          </span>
          {day}
        </time>
      </Link>
      {fixture.timed && <KickoffClock initial={now} fixture={fixture} lang={lang}
        title={teamName(fixture.home, lang) + ' – ' + teamName(fixture.away, lang) + ' · ' + competitionName(fixture.competition, lang)} />}
      <p className="border-t border-white/10 pt-2.5 text-[13px] text-slate-200">
        <SelectionNote data={data} last={matches.at(-1)?.date} lang={lang} />
      </p>
      <FixtureHistory fixture={fixture} matches={matches} lang={lang} absent={selection === 'absent'} />
      <Link href={localizedPath('/matchday', lang) ?? '/matchday'} prefetch={false} className={external + ' min-h-10 text-sm'}>
        {hubText[lang].label} →
      </Link>
    </section>
  );
}

export default async function MatchdayHeader({ data, matches, lang, insight }: MatchdayProps & { insight?: HomeAIInsight | null }) {
  const latest = matches.at(-1);
  const gap = latest && verifiedGap(latest.date, data.now);
  const revision = process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare' && latest
    ? homeRevision(data, latest.date, insight) : undefined;
  return (
    <header data-yv-home={revision}>
      <div className="mb-5 flex items-center gap-3 sm:gap-4">
        <Image src={browserLogo('matchday')} alt="" width={84} height={84} loading="eager" className="size-16 shrink-0 sm:size-20" />
        <div>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-5xl">Lamine Yamal</h1>
          <p className="mt-1 text-sm text-slate-300">{teamName('Barcelona', lang)} · {teamName('Spain', lang)}</p>
        </div>
      </div>
      <div className="grid items-start gap-4 rounded-2xl border border-white/10 bg-[#111635] p-4 sm:p-5 md:grid-cols-2 md:gap-7 lg:gap-10 lg:pl-7">
        <NextMatch data={data} lang={lang} matches={matches} />
        <div>
          <LatestMatch match={latest} locale={lang} loading={false} />
          {gap && <Link href={(localizedPath('/availability', lang) ?? '/availability') + '?view=missed'}
            className="mt-1 flex min-h-11 items-center justify-between gap-3 px-2 text-sm text-sky-200 hover:underline">
            <span>{history[lang].gap}: <strong>{gap.count}</strong>
              <span className="block text-xs text-slate-300">{history[lang].through} {sheetDate(gap.through, lang)}</span>
            </span>
            <span aria-hidden>→</span>
          </Link>}
        </div>
      </div>
    </header>
  );
}
