import { ArrowDown, CalendarDays, ChevronDown, GalleryVerticalEnd, Goal, MoveUpRight, Route, Shield, Waypoints } from 'lucide-react';
import { shotSource, shotPath } from '../lib/shotMap';
import { chemistryArchive } from '../lib/chemistryData';
import { pitchGames } from '../lib/pitchMapsData';
import { cupGames } from '../lib/movement';
import Link from 'next/link';
import { analysis } from '../lib/reportLinks';
import { matchBreakdown, successRate, type BreakdownStat } from '../lib/breakdown';
import type { MatchDetail } from '../lib/queries/getMatchDetail';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { sources } from '../localizedGames/sourceLabels';
import ExpectedStats from './ExpectedStats';
import MatchDataNotes from './MatchDataNotes';

type Props = { match: MatchDetail; locale: SiteLanguage };
const copy = {
  en: { title: 'Match breakdown', card: 'Customize stat card', calendar: 'Match calendar', of: 'of', missing: 'Unavailable' },
  es: { title: 'Estadísticas del partido', card: 'Personalizar tarjeta', calendar: 'Calendario', of: 'de', missing: 'Sin datos' },
  fr: { title: 'Statistiques du match', card: 'Personnaliser la carte', calendar: 'Calendrier', of: 'sur', missing: 'Non disponible' },
  pt: { title: 'Estatísticas do jogo', card: 'Personalizar card', calendar: 'Calendário', of: 'de', missing: 'Sem dados' },
  ca: { title: 'Estadístiques del partit', card: 'Personalitza la targeta', calendar: 'Calendari', of: 'de', missing: 'Sense dades' },
};
const icons = { shooting: Goal, creation: Waypoints, passing: MoveUpRight, possession: Route, defense: Shield };
const link = 'inline-flex min-h-11 items-center gap-2 rounded text-sm font-medium hover:underline focus-visible:outline-2 focus-visible:outline-offset-2';

export function MatchTools({ match, locale }: Props) {
  const t = copy[locale];
  const map = pitchGames([match])[0]?.losses.zones;
  const movement = match.team === 'Spain' && match.competition === 'FIFA World Cup' &&
    cupGames.some(g => g.id === match.id && g.date === match.date && g.opponent === match.opponent &&
      g.score === match.result_score?.replace('–','-'));
  const report = map ? '/pitch-maps' : movement ? '/movement' : null;
  const partners = chemistryArchive.games.some(g => g.id === match.id && g.date === match.date &&
    g.team === match.team && g.opponent === match.opponent && g.competition === match.competition &&
    g.score === match.result_score?.replace('–','-'));
  const shots = shotSource(match)?.shots;
  const year = match.date.slice(0, 4);
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-3 border-t border-white/10 bg-[#0b142c] px-4 sm:px-6">
      <Link prefetch={false} className={link + ' w-fit text-teal-200'}
        href={(localizedPath('/stat-cards', locale) ?? '/stat-cards') + '?match=' + match.id}>
        <GalleryVerticalEnd aria-hidden size={16} className="shrink-0" />{t.card}
      </Link>
      <Link prefetch={false} className={link + ' text-slate-200'}
        href={(localizedPath('/calendar', locale) ?? '/calendar') + '?year=' + year}>
        <CalendarDays aria-hidden size={16} />{t.calendar}
      </Link>
      {(report || partners || shots) && <div className="col-span-2 flex flex-wrap items-center gap-x-5">
        {report && <Link prefetch={false} className={link + ' w-fit text-sky-200'}
          href={(localizedPath(report, locale) ?? report) + '?fixture=' + match.id}>
          <Waypoints aria-hidden size={16} />{map
            ? { en: 'Pitch maps', es: 'Mapas de campo', fr: 'Cartes du terrain', pt: 'Mapas de campo', ca: 'Mapes de camp' }[locale]
            : { en: 'Off the ball', es: 'Sin balón', fr: 'Sans ballon', pt: 'Sem a bola', ca: 'Sense pilota' }[locale]} →
        </Link>}
        {shots && <Link prefetch={false} className={link + ' text-sky-200'}
          href={(localizedPath(shotPath, locale) ?? shotPath) + '?fixture=' + match.id}>
          {analysis.map[locale]} →
        </Link>}
        {partners && <Link prefetch={false} className={link + ' text-sky-200'}
          href={(localizedPath('/chemistry', locale) ?? '/chemistry') + '?fixture=' + match.id}>
          {analysis.chemistry[locale]} →
        </Link>}
      </div>}
    </div>
  );
}

function StatValue({ stat, locale }: { stat: BreakdownStat; locale: SiteLanguage }) {
  const { value, total, percent } = stat;
  const t = copy[locale];
  const fraction = successRate(stat);
  return (
    <span className="flex shrink-0 flex-col-reverse items-end gap-1 tabular-nums sm:w-49 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
      {fraction !== null ? (
        <span aria-hidden className="h-1 w-16 overflow-hidden rounded-full bg-slate-700 sm:h-1.5 sm:w-28">
          <span className="block h-full rounded-full bg-teal-300" style={{ width: fraction * 100 + '%' }} />
        </span>
      ) : null}
      <span className="text-right font-semibold sm:min-w-18">
        {value === null ? <><span aria-hidden>–</span><span className="sr-only">{t.missing}</span></> :
          percent ? (value / 100).toLocaleString(languageTag[locale], { style: 'percent', maximumFractionDigits: 2 }) : value}
        {total != null ? (
          <span className="font-normal text-slate-300">
            <span aria-hidden> / </span><span className="sr-only"> {t.of} </span>{total}
          </span>
        ) : null}
      </span>
    </span>
  );
}

export default function MatchBreakdown({ match, locale }: Props) {
  const { stats, fotmob, advanced, sections } = matchBreakdown(match, locale);
  return (
    <>
      {sections.length > 0 ? (
        <section aria-labelledby="advanced-match-performance" className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-[#0b142c]">
          <div className="flex flex-wrap items-center justify-between gap-x-3 border-b border-white/10 bg-white/[0.035] px-4 py-1 sm:px-6">
            <h2 id="advanced-match-performance" className="font-semibold tracking-tight">{copy[locale].title}</h2>
            <a href="#match-sources" className={link + ' text-teal-200'}>
              {sources[locale].heading}<ArrowDown aria-hidden size={14} />
            </a>
          </div>
          <div className="divide-y divide-white/10">
            {sections.map(({ key, title, lead, rows }) => {
              const Icon = icons[key];
              return (
                <details key={key} className="group">
                  <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3 text-white hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-200 group-open:bg-white/[0.04] sm:px-6 [&::-webkit-details-marker]:hidden">
                    <Icon aria-hidden className="hidden size-5 shrink-0 text-teal-200 sm:block" />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                      <span className="wrap-anywhere text-sm font-semibold">{title}</span>
                      <span className="wrap-anywhere text-xs text-slate-300 sm:text-right sm:text-sm">{lead.label}</span>
                    </span>
                    <StatValue stat={lead} locale={locale} />
                    <ChevronDown aria-hidden className="size-4 shrink-0 text-slate-300 transition-transform group-open:rotate-180" />
                  </summary>
                  <dl className="divide-y divide-white/[0.07] bg-slate-950/30 px-4 text-sm sm:px-6">
                    {rows.map(row => (
                      <div key={row.label} className="flex items-center justify-between gap-3 py-2.5 pr-7 sm:pl-8">
                        <dt className="flex items-center gap-2 wrap-anywhere text-slate-300">
                          {row.card && row.value !== null && row.value > 0 ? (
                            <span aria-hidden className={'h-3 w-2 shrink-0 rounded-[1px] ' + (row.card === 'yellow' ? 'bg-amber-300' : 'bg-rose-400')} />
                          ) : null}
                          {row.label}
                        </dt>
                        <dd><StatValue stat={row} locale={locale} /></dd>
                      </div>
                    ))}
                  </dl>
                </details>
              );
            })}
          </div>
        </section>
      ) : null}
      <ExpectedStats archive={stats} fotmob={fotmob} locale={locale} />
      <MatchDataNotes match={match} stats={stats} fotmob={fotmob} advanced={advanced} locale={locale} />
    </>
  );
}
