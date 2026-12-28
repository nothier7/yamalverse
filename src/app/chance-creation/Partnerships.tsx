import Link from 'next/link';
import { filterLink } from './filterLink';
import {
  chanceConversionMinimum, chanceCreationPath, chanceSorts,
  type ChanceCreationPlayer, type ChanceCreationReport,
} from '../lib/chanceCreation';
import { competitionName, teamName } from '../lib/footballNames';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { percent } from '../shooting/labels';
import { chanceLabels } from './labels';
import ChanceShare from './ChanceShare';

type Panel = { report: ChanceCreationReport; locale: SiteLanguage };
const outcomes = [
  ['goals', 'bg-teal-300'], ['saved', 'bg-sky-400'], ['blocked', 'bg-indigo-300'],
  ['woodwork', 'bg-amber-200'], ['missed', 'bg-rose-300'],
] as const;
const link = 'text-sm font-medium text-teal-200 hover:underline';

function rate(player: ChanceCreationPlayer, locale: SiteLanguage) {
  return percent(player.conversion, locale) + (player.chances < chanceConversionMinimum ? '*' : '');
}

function Breakdown({ report, locale }: Panel) {
  const t = chanceLabels[locale], { selected, filters } = report;
  const stats = selected ?? report;
  return <section id="partnership" className="mt-5 scroll-mt-24 rounded-2xl border border-white/10 bg-[#0b1330] p-4 sm:p-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div>
        {selected && <Link className={link} prefetch={false} {...filterLink(chanceCreationPath(locale, { ...filters, player: '' }))}>
          ← {t.back}
        </Link>}
        <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{selected ?
          <>Yamal <span className="text-teal-300">→</span> {selected.name}</> : t.outcomes}</h2>
      </div>
      <ChanceShare locale={locale} report={report} />
    </div>
    <div className="mt-5 grid gap-5 lg:grid-cols-[2fr_3fr] lg:items-center lg:gap-10">
      <dl className="grid grid-cols-3 gap-2">
        {(['chances', 'goals', 'conversion'] as const).map(metric =>
          <div key={metric}>
            <dt className="text-xs text-slate-300">{t[metric]}</dt>
            <dd className={'mt-1 text-2xl font-semibold tracking-tight sm:text-3xl ' + (metric === 'goals' ? 'text-teal-200' : '')}>
              {metric !== 'conversion' ? stats[metric] : selected ? rate(selected, locale) : percent(100 * stats.goals / stats.chances, locale)}
            </dd>
          </div>)}
      </dl>
      <div>
        <div aria-hidden className="flex h-3 overflow-hidden rounded-sm">
          {outcomes.map(([outcome, color]) =>
            <span key={outcome} className={color} style={{ flex: stats[outcome] }}/>)}
        </div>
        <dl className="mt-3 flex flex-wrap justify-between gap-x-3 gap-y-2 text-xs">
          {outcomes.map(([outcome, color]) => <div key={outcome} className="flex items-center gap-1.5">
            <dt className="flex items-center gap-1.5 text-slate-300">
              <span aria-hidden className={'size-2 rounded-sm ' + color} />{t[outcome]}
            </dt>
            <dd className="font-semibold">{stats[outcome]}</dd>
          </div>)}
        </dl>
      </div>
    </div>
    <p className="mt-4 text-xs leading-relaxed text-slate-300">{t.unconverted}: {stats.unconverted} · {t.missNote}</p>
    {selected && <MatchEvidence report={report} locale={locale} />}
  </section>;
}

function MatchEvidence({ report, locale }: Panel) {
  const t = chanceLabels[locale];
  return <details open className="mt-4 border-t border-white/10 pt-3">
    <summary className="cursor-pointer text-sm font-medium hover:text-teal-200">{t.evidence} · {report.evidence.length}</summary>
    <ul className="mt-1 max-h-72 overflow-y-auto pr-2" tabIndex={0} aria-label={t.evidence}>
      {report.evidence.map(game => <li key={game.id} className="flex flex-wrap items-center justify-between gap-x-3 border-b border-white/10 py-2 text-sm">
        <Link className="py-1 hover:text-teal-200" prefetch={false} href={gameHref(game.id, locale)}>
          {teamName(game.team, locale)} <b>{game.score.replace('-', '–')}</b> {teamName(game.opponent, locale)} →
          <span className="block text-xs text-slate-300">
            <time dateTime={game.date}>{gameDate(game.date, locale, true)}</time> · {competitionName(game.competition, locale)}
          </span>
        </Link>
        <ul className="flex flex-wrap gap-x-4 text-xs">
          {game.events.map((event, index) => <li key={index}>
            <a href={event.url} className="inline-block py-2 hover:underline">
              <span className={event.outcome === 'goals' ? 'font-semibold text-teal-200' : ''}>
                {event.minute.replaceAll("'", '')}′ {event.outcome === 'goals' ? t.goal : t[event.outcome]}
              </span>
              <span className="ml-1 text-slate-400">{event.source} ↗</span>
            </a>
          </li>)}
        </ul>
      </li>)}
    </ul>
  </details>;
}

const grid = 'grid grid-cols-3 items-center gap-x-2 gap-y-2 px-2 sm:grid-cols-[minmax(8rem,2fr)_repeat(5,minmax(0,1fr))] sm:px-3';

export default function Partnerships({ report, locale }: Panel) {
  const { players, filters, selected } = report, t = chanceLabels[locale];
  const max = Math.max(...players.map(p => p.chances));
  return <>
    <Breakdown report={report} locale={locale} />
    <section id="recipients" className="mt-7 scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{t.ranking} <span className="text-sm text-slate-300">{players.length}</span></h2>
        <nav aria-label={t.sort} className="flex flex-wrap items-center gap-1 text-sm">
          <span className="mr-1 text-xs text-slate-300">{t.sort}</span>
          {chanceSorts.map(sort =>
            <Link key={sort} {...filterLink(chanceCreationPath(locale, { ...filters, sort }) + '#recipients')} prefetch={false}
              aria-current={sort === filters.sort ? 'true' : undefined}
              className="rounded-lg px-2.5 py-2 text-slate-200 hover:bg-white/10 aria-current:bg-teal-200 aria-current:font-semibold aria-current:text-slate-950">
              {t[sort]}
            </Link>)}
        </nav>
      </div>
      <p className="mt-2 text-sm text-slate-200">{t.explore}</p>
      <p className="mt-1 text-xs leading-relaxed text-slate-300">{t.rateNote}</p>
      <div className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-[#0b1330]">
        <div aria-hidden className={grid + ' bg-white/5 py-3 text-right text-xs text-slate-300 max-sm:hidden'}>
          <span className="text-left">{t.player}</span>
          {chanceSorts.map(metric => <span key={metric} className={metric === filters.sort ? 'text-teal-200' : ''}>
            {t[metric]}{metric === filters.sort && ' ↓'}
          </span>)}
        </div>
        <ol className="divide-y divide-white/10">
          {players.map((player, i) => {
            const active = selected?.id === player.id;
            const unranked = filters.sort === 'conversion' && player.chances < chanceConversionMinimum;
            return <li key={player.id}>
              <Link prefetch={false} aria-current={active ? 'true' : undefined}
                {...filterLink(chanceCreationPath(locale, { ...filters, player: player.slug }) + '#partnership')}
                className={grid + ' group py-3 text-right text-sm hover:bg-white/5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-200 aria-current:bg-teal-300/10 sm:text-base'}>
                <span className="col-span-3 flex items-center gap-2 text-left sm:col-span-1">
                  <span className="w-5 shrink-0 text-center text-xs text-slate-400">{unranked ? '–' : i + 1}</span>
                  <span className="flex-1 font-medium group-hover:text-teal-200">
                    {player.name} <span aria-hidden className="text-teal-300">→</span>
                    <span aria-hidden className="mt-1.5 flex h-1 overflow-hidden rounded-sm bg-white/10">
                      <span className="bg-teal-300" style={{ width: 100 * player.goals / max + '%' }} />
                      <span className="bg-slate-400" style={{ width: 100 * player.unconverted / max + '%' }} />
                    </span>
                  </span>
                </span>
                {chanceSorts.map(metric => <span key={metric}
                  className={'max-sm:text-center ' + (metric === filters.sort ? 'font-bold text-teal-200' : '')}>
                  <span className="block text-xs font-normal text-slate-300 sm:sr-only">{t[metric]} </span>
                  {metric === 'conversion' ? rate(player, locale) : player[metric]}
                </span>)}
              </Link>
            </li>;
          })}
        </ol>
      </div>
    </section>
  </>;
}
