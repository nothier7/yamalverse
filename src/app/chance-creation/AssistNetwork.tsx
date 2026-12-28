import Link from 'next/link';
import { filterLink } from './filterLink';
import { assistNetwork, networkLayout } from '../lib/assistNetwork';
import { chanceCreationPath, type ChanceCreationReport } from '../lib/chanceCreation';
import { competitionName, teamName } from '../lib/footballNames';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { percent } from '../shooting/labels';
import { assistLabels } from './assistLabels';
import { chanceLabels } from './labels';
import { connectionColor, networkColors, networkLabels } from './networkLabels';

const link = 'inline-flex min-h-11 items-center text-teal-200 hover:underline focus-visible:outline-2';

export default function AssistNetwork({ report, locale }: { report: ChanceCreationReport; locale: SiteLanguage }) {
  const { selected, rows, goals, total, matches, club, spain } = assistNetwork(report);
  const n = networkLabels[locale], a = assistLabels[locale], c = chanceLabels[locale];
  const path = (player: string) => chanceCreationPath(locale, { ...report.filters, player });
  const back = <Link prefetch={false} className={link} {...filterLink(path('') + '#assist-network')}>← {c.back}</Link>;
  if (!goals.length) return <div id="assist-network" className="mt-6 scroll-mt-20 text-sm">
    <p role="status">{a.empty}</p>{report.selected && back}
  </div>;
  const nodes = networkLayout(rows);
  const active = selected ?? rows[0];
  const name = teamName('Barcelona', locale);
  const legend = [
    { color: networkColors.club, label: name, show: club > 0 },
    { color: networkColors.spain, label: c.spain, show: spain > 0 },
    { color: networkColors.mixed, label: n.mixed, show: rows.some(row => row.club && row.spain) },
  ];
  return <section id="assist-network" aria-label={n.network} className="mt-5 scroll-mt-20 border-t border-white/15 pt-4">
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-xs text-slate-300 sm:text-sm">
      <p className="flex items-baseline gap-2">
        {n.assists} <strong className="text-xl font-semibold text-white">{selected && selected.assists + '/'}{total}</strong> ·
        {n.recipients} <strong className="text-xl font-semibold text-white">{rows.length}</strong>
      </p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {legend.filter(item => item.show).map(item => <li key={item.label} className="flex items-center gap-1.5">
          <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: item.color }} />{item.label}
        </li>)}
      </ul>
    </div>
    {selected && <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 text-sm">
      <a className={link} href="#network-evidence">{selected.name} · {c.evidence} ↓</a>
      {back}
    </div>}
    <div className="relative my-4" style={{ height: Math.max(3, Math.ceil(rows.length / 2)) * 3.75 + 'rem' }}>
      <svg aria-hidden className="absolute inset-y-0 left-[32%] h-full w-[36%] overflow-visible"
        viewBox="0 0 100 100" preserveAspectRatio="none">
        {nodes.map(({ row, path, weight }) => <path key={row.id} d={path} fill="none"
          vectorEffect="non-scaling-stroke" stroke={connectionColor(row)}
          strokeWidth={1 + 8 * weight} strokeOpacity={!selected || row === selected ? 0.87 : 0.25} />)}
      </svg>
      <div aria-hidden className="absolute top-1/2 left-1/2 grid size-12 -translate-1/2 place-content-center rounded-full border border-slate-400 bg-[#111b39] text-center text-xs font-semibold sm:size-20 sm:text-base">
        Yamal
      </div>
      {nodes.map(({ row, left, y }) => {
        const color = connectionColor(row);
        const focused = row === selected;
        return <Link key={row.id} {...filterLink(path(focused ? '' : row.slug) + '#assist-network')} prefetch={false}
          aria-current={focused || undefined}
          aria-label={[row.name, n.assists + ': ' + row.assists, n.rank + ': ' + row.rank,
            name + ': ' + row.club, c.spain + ': ' + row.spain].join(' · ')}
          className={'group absolute flex h-14 w-[32%] -translate-y-1/2 flex-col justify-center gap-0.5 rounded-md text-xs leading-tight tracking-tight text-slate-200 hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-teal-200 sm:items-center sm:justify-start sm:gap-3 sm:text-base ' +
            (left ? 'left-0 items-end pr-2 text-right sm:flex-row-reverse sm:pr-4' : 'right-0 items-start pl-2 sm:flex-row sm:pl-4') +
            (focused ? ' bg-white/10 text-white' : '')}
          style={{ top: y + '%' }}>
          <span aria-hidden className="absolute top-1/2 size-2 -translate-y-1/2 rounded-full sm:size-3"
            style={{ backgroundColor: color, [left ? 'right' : 'left']: '-0.25rem' }} />
          <strong className="text-base leading-tight font-semibold sm:text-xl" style={{ color }}>{row.assists}</strong>
          <span className="max-w-full group-hover:underline max-[350px]:text-[11px]">{row.name}</span>
        </Link>;
      })}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-y border-white/15 py-3 text-sm text-slate-300">
      <p className="flex flex-wrap items-center gap-2">
        <span className="text-slate-400">#{active.rank}</span>
        <strong className="text-base font-semibold text-white">{active.name}</strong>
        <span>{n.share}: {percent(100 * active.assists / total, locale)}</span>
      </p>
      <span>{name}: {active.club} · {c.spain}: {active.spain}</span>
    </div>
    <h3 id="network-evidence" className="mt-5 scroll-mt-20 text-lg font-semibold">{c.evidence}{selected && ' · ' + selected.name}</h3>
    <p className="mt-1 text-sm text-slate-300">{n.assists}: {goals.length} · {c.matches}: {matches}</p>
    <ol aria-labelledby="network-evidence" tabIndex={0}
      className="mt-3 max-h-[27rem] overflow-y-auto focus-visible:outline-2 focus-visible:outline-teal-200">
      {goals.map(goal => <li key={goal.key}
        className="grid grid-cols-[1fr_auto] items-center gap-x-3 border-t border-white/10 pr-2 text-sm sm:grid-cols-[1fr_1fr_1fr_auto]">
        <Link prefetch={false} href={gameHref(goal.match, locale)} className={link + ' flex-col items-start justify-center py-2'}>
          {teamName(goal.opponent, locale)} ↗
          <time dateTime={goal.date} className="text-xs text-slate-300">{gameDate(goal.date, locale, true)}</time>
        </Link>
        <span className="text-slate-300 max-sm:col-start-1 max-sm:row-start-2">
          {teamName(goal.team, locale)} · {competitionName(goal.competition, locale)}
        </span>
        <span className="max-sm:col-start-1 max-sm:row-start-3 max-sm:py-2">{goal.minute} · {goal.name}</span>
        <a href={goal.sourceUrl} className={link + ' max-sm:col-start-2 max-sm:row-start-1'}>{goal.source} ↗</a>
      </li>)}
    </ol>
  </section>;
}
