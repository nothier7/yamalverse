import Link from 'next/link';
import type { ChanceCreationReport } from '../lib/chanceCreation';
import type { ExpectationGroup } from '../lib/assistExpectation';
import { expectedHref } from '../lib/expectedReport';
import { teamName } from '../lib/footballNames';
import { finishingSampleMinimum } from '../lib/recipientFinishing';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { text } from '../shooting/xg-xa/labels';
import { chanceLabels } from './labels';
import { expectationLabels, seriesLabels } from './expectationLabels';
import { finishingLabels, metric } from './recipientFinishingLabels';

const columns = 'grid grid-cols-[minmax(0,1fr)_4.5rem_4.25rem] items-center gap-1 sm:grid-cols-[minmax(0,1.1fr)_12rem_minmax(0,1fr)_5rem] sm:gap-3';
const link = 'font-medium text-teal-200 hover:underline focus-visible:outline-2 focus-visible:outline-teal-200';

function tone(d: number) {
  return d > 0 ? 'text-teal-200' : d < 0 ? 'text-rose-200' : 'text-white';
}

function Breakdown({ group, locale }: { group: ExpectationGroup; locale: SiteLanguage }) {
  const t = expectationLabels[locale], c = chanceLabels[locale], f = finishingLabels[locale];
  const { actual, estimate, difference, dimension, label } = seriesLabels(group, locale);
  const limit = Math.max(0.01, ...group.rows.map(row => Math.abs(row.difference)));
  const number = (v: number, signed = false) => metric(v, locale, signed);
  return <section aria-label={group.model + ' · ' + estimate} className="mt-5 border-t border-white/15 pt-4">
    <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-3">
      <div>
        <h3 className="text-lg font-semibold tracking-tight">{actual} − {estimate}</h3>
        <p className="mt-1 text-xs text-slate-300">
          {group.model} · {c.matches}: {group.matches}
          {group.kind === 'xg' && ' · ' + f.shots + ': ' + group.shots}
        </p>
      </div>
      <dl className="flex justify-between gap-3 text-xs text-slate-300 max-sm:w-full sm:gap-8">
        {[[actual, group.actual], [estimate, number(group.estimate)], [difference, number(group.difference, true)]].map(([name, value]) =>
          <div key={name}><dt>{name}</dt>
            <dd className={'text-2xl font-semibold tracking-tight sm:text-3xl ' + (name === difference ? tone(group.difference) : 'text-white')}>{value}</dd>
          </div>)}
      </dl>
    </div>
    <p className="mt-4 text-sm text-slate-300">{t.guide}</p>
    {group.kind === 'xg' && group.shots < finishingSampleMinimum && <p className="mt-2 text-xs text-amber-200">{f.small}</p>}
    <div className={columns + ' mt-3 bg-white/5 px-2 py-2 text-right text-xs text-slate-300 sm:px-3'}>
      <span className="text-left">{dimension}</span>
      <span>{actual} / {estimate}</span>
      <span className="hidden justify-between pl-3 sm:flex" aria-hidden>
        <span>{number(-limit)}</span><span>0</span><span>{number(limit, true)}</span>
      </span>
      <span>{difference}</span>
    </div>
    {group.rows.map(row => <details key={row.label} className="group border-b border-white/10 open:bg-slate-950/30">
      <summary className={columns + ' cursor-pointer list-none px-2 py-3 text-right text-xs hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-teal-200 sm:px-3 sm:text-sm [&::-webkit-details-marker]:hidden'}>
        <span className="flex items-center gap-1.5 text-left font-medium [overflow-wrap:anywhere]">
          <span aria-hidden className="text-base text-teal-200 group-open:rotate-90">›</span>
          <span>{label(row.label)}
            <span className="block text-[11px] font-normal text-slate-300">{c.matches}: {row.matches}
              {group.kind === 'xg' && ' · ' + f.shots + ': ' + row.shots}</span>
          </span>
        </span>
        <span><span className="sr-only">{actual}: </span>{row.actual}
          <span className="text-slate-300"> / <span className="sr-only">{estimate}: </span>{number(row.estimate)}</span>
        </span>
        <span aria-hidden className="relative mx-1.5 h-2 bg-white/5 max-sm:col-span-3 max-sm:row-start-2 max-sm:mt-2 sm:ml-3 sm:mr-0">
          <span className="absolute -inset-y-1 left-1/2 w-px bg-slate-400"/>
          {row.difference !== 0 && <span className={'absolute inset-y-0 min-w-px ' +
            (row.difference > 0 ? 'left-1/2 rounded-r bg-teal-300' : 'right-1/2 rounded-l bg-rose-300')}
            style={{ width: Math.abs(row.difference) * 50 / limit + '%' }}/>}
        </span>
        <span className={'font-semibold ' + tone(row.difference)}>
          <span className="sr-only">{difference}: </span>{number(row.difference, true)}
        </span>
      </summary>
      <ul className={columns + ' px-2 text-right text-xs sm:px-3 sm:text-sm gap-y-0 sm:gap-y-0 ' +
        '[&>li]:col-span-full [&>li]:grid [&>li]:grid-cols-subgrid [&>li]:items-center [&>li]:border-t [&>li]:border-white/10 [&>li]:py-1 ' +
        '[&_a]:font-medium [&_a]:text-teal-200 [&_a:hover]:underline [&_a:focus-visible]:outline-teal-200 ' +
        '[&>li>a]:py-1 [&>li>a]:text-left [&>li>a]:[overflow-wrap:anywhere] [&_time]:block [&_time]:text-[11px] [&_time]:font-normal [&_time]:text-slate-300'}>
        {row.games.map(game => <li key={game.id}>
          <Link prefetch={false} href={gameHref(game.id, locale)}>
            {teamName(game.opponent, locale)}
            <time dateTime={game.date}>{gameDate(game.date, locale, true)}</time>
          </Link>
          <span>{game.actual} / <a className="py-3" href={game.url} target="_blank" rel="noreferrer">
            <span className="sr-only">{group.model} · {estimate} </span>{number(game.estimate)}↗
          </a></span>
          <span className={'sm:col-start-4 ' + tone(game.actual - game.estimate)}>{number(game.actual - game.estimate, true)}</span>
        </li>)}
      </ul>
    </details>)}
  </section>;
}

export default function AssistExpectation({ report, locale }: { report: ChanceCreationReport; locale: SiteLanguage }) {
  const { expected, selected } = report;
  const t = expectationLabels[locale], f = finishingLabels[locale];
  const timeline = expectedHref(locale, { stat: 'xa', scope: 'all', period: null, competition: '' });
  if (!expected) return <p role="status" className="mt-4 text-sm">{selected ? f.missing : text[locale].unavailable}</p>;
  return <div className="mt-4">
    <p className="text-sm leading-relaxed text-slate-300">
      {expected.kind === 'xa' ? t.scope : <><strong className="text-white">{selected?.name}</strong> · {t.player}</>}
      {expected.kind === 'xg' && expected.others.length > 0 && ' ' + f.models}
    </p>
    {expected.kind === 'xg' && expected.excluded > 0 && <p className="mt-1 text-xs text-amber-200">{f.excluded}: {expected.excluded}</p>}
    <Breakdown group={expected} locale={locale}/>
    {expected.kind === 'xg' && expected.others.map(other => <Breakdown key={other.model} group={other} locale={locale}/>)}
    <Link href={timeline} prefetch={false} className={link + ' mt-3 inline-flex min-h-11 items-center text-sm'}>{t.timeline} →</Link>
  </div>;
}
