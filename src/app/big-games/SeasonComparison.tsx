import { ChevronDown } from 'lucide-react';
import Link from 'next/link';
import RatingBadge from '../components/RatingBadge';
import TeamCrest from '../components/TeamCrest';
import { teamName } from '../lib/footballNames';
import { gameDate, gameHref } from '../localizedGames/matchText';
import type { BigGameSeasons } from '../lib/bigGameSeasons';
import { performanceText } from '../lib/bigGameReport';
import { statsText } from '../lib/bigGamesText';
import type { SiteLanguage } from '../lib/siteLanguages';
import { comparisonText } from './comparisonText';
import { seasonPresentation, seasonText, type SeasonPresentation } from './seasonText';
import { SeasonPicker, ShareSeasons } from './SeasonControls';

type Row = SeasonPresentation['rows'][number];

function Value({ row, side }: { row: Row; side: 'a' | 'b' }) {
  const { value, display, coverage } = row[side];
  const left = side === 'a';
  return <td className="py-1.5">
    <div className={'flex items-center gap-2 sm:gap-3 ' + (left ? '' : 'flex-row-reverse text-right')}>
      <div className="min-w-10 text-sm font-semibold sm:min-w-14 sm:text-base">
        {display}
        {coverage && <span className="block text-xs font-normal text-slate-300">{coverage}</span>}
      </div>
      {value !== null && <div aria-hidden="true" className="relative h-1.5 grow overflow-hidden rounded-sm bg-white/10">
        <div className={'h-full rounded-sm ' + (left ? 'ml-auto bg-teal-300' : 'bg-indigo-300')}
          style={{ width: row.max ? (value / row.max * 100) + '%' : '0%' }} />
      </div>}
    </div>
  </td>;
}

export default function SeasonComparison({ model, locale }: { model: BigGameSeasons; locale: SiteLanguage }) {
  const t = seasonText[locale], c = comparisonText[locale];
  const panel = seasonPresentation(model, locale);
  const [a, b] = model.sides;
  return <details id="big-game-seasons" open={model.expanded}
    className="group mb-5 scroll-mt-20 rounded-xl border border-white/15 bg-slate-950/50 text-white">
    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 rounded-xl px-3 py-3 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-indigo-300 sm:px-5 [&::-webkit-details-marker]:hidden">
      <span className="flex min-w-0 grow flex-col gap-1.5 md:flex-row md:items-center md:justify-between">
        <span>
          <span className="flex items-center gap-2 font-semibold"><TeamCrest team="Barcelona" />{t.title}</span>
          {model.comparable && <span className="mt-0.5 block text-xs text-slate-300 group-open:hidden">{panel.sample}</span>}
        </span>
        <span className="flex flex-wrap items-baseline gap-x-2 text-xs tabular-nums text-slate-300 sm:gap-x-3 sm:text-sm">
          {model.comparable && <span>{statsText[locale].per90}</span>}
          <span>{a.name} {model.comparable && <b className="text-teal-200">{performanceText('ga', a.selected.ga.value, locale)}</b>}</span>
          <span aria-hidden="true">/</span>
          <span>{b.name} {model.comparable && <b className="text-indigo-200">{performanceText('ga', b.selected.ga.value, locale)}</b>}</span>
        </span>
      </span>
      <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-indigo-200 motion-safe:transition-transform group-open:rotate-180" />
    </summary>
    <div className="border-t border-white/10 px-3 py-4 sm:px-5">
      <SeasonPicker locale={locale} seasons={model.seasons} first={a.name} second={b.name}
        filters={model.filters} sample={model.sample} />
      {model.comparable ? <>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <p className="text-sm text-slate-200">{panel.sample} · {panel.context}</p>
          <ShareSeasons panel={panel} locale={locale} url={model.url} />
        </div>
        <table className="mt-2 w-full table-fixed tabular-nums">
          <caption className="sr-only">{panel.caption}</caption>
          <thead><tr>
            <th scope="col" className="pb-2 text-left font-semibold text-teal-200">{a.name}</th>
            <th scope="col" className="w-[40%] pb-2 text-xs font-normal text-slate-300 sm:w-[32%]">{c.stat}</th>
            <th scope="col" className="pb-2 text-right font-semibold text-indigo-200">{b.name}</th>
          </tr></thead>
          <tbody className="divide-y divide-white/10">
            {panel.rows.map(row => <tr key={row.metric} className={row.metric === 'ga' ? 'bg-white/5' : ''}>
              <Value row={row} side="a" />
              <th scope="row" className="px-1 text-xs font-medium text-slate-100 sm:text-sm">{row.label}</th>
              <Value row={row} side="b" />
            </tr>)}
          </tbody>
        </table>
        <p className="mt-2 text-xs leading-relaxed text-slate-300">{c.fractions}</p>
        <h3 className="mt-4 text-sm font-semibold">{t.order}</h3>
        <div className="mt-1 max-w-full overflow-x-auto border-y border-white/10 py-2">
          {model.sides.map(side => <div key={side.name} className="flex w-max min-w-full items-center gap-1">
            <span className="w-16 shrink-0 text-sm font-semibold tabular-nums">{side.name}</span>
            {side.fixtures.map(match => {
              const name = teamName(match.opponent, locale) + ' · ' + gameDate(match.date, locale, true);
              return <Link key={match.id} prefetch={false} href={gameHref(match.id, locale)} title={name}
                className="grid w-11 shrink-0 justify-items-center gap-1 rounded-md py-1 hover:bg-white/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-300">
                <span className="sr-only">{name} · </span><TeamCrest team={match.opponent} size={20} />
                <RatingBadge rating={match.rating} locale={locale} />
              </Link>;
            })}
          </div>)}
        </div>
      </> : <p role="status" className="mt-4 text-sm text-slate-200">{t.empty}</p>}
      <p className="mt-2 text-xs tabular-nums text-slate-300">{t.matches}: {a.name} ({a.available}) · {b.name} ({b.available})</p>
    </div>
  </details>;
}
