import Link from 'next/link';
import { filterLink } from './filterLink';
import { chanceCreationPath, type ChanceCreationReport } from '../lib/chanceCreation';
import { teamName } from '../lib/footballNames';
import { intervalLabel } from '../lib/recipientBigChances';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { metric } from './recipientFinishingLabels';
import { chanceLabels } from './labels';
import { bigLabels } from './bigLabels';

const link = 'text-teal-200 hover:underline focus-visible:outline-2';
const rail = 'h-2 overflow-hidden rounded-sm bg-slate-700/70';
const hatch = 'repeating-linear-gradient(115deg, #acbffc 0 3px, #395080 3px 6px)';

function Range({ low, high, max }: { low: number; high: number; max: number }) {
  return <div aria-hidden className={rail}>
    <div className="flex h-full">
      <span className="bg-teal-300" style={{ width: 100 * low / max + '%' }} />
      <span style={{ width: 100 * (high - low) / max + '%', background: hatch }} />
    </div>
  </div>;
}

export default function BigChances({ report, locale }: { report: ChanceCreationReport; locale: SiteLanguage }) {
  const t = bigLabels[locale], c = chanceLabels[locale];
  const { filters, big } = report;
  if (!big) return null;
  const { rows, games, excluded, exact, created } = big;
  const max = Math.max(1, ...rows.map(row => row.high));
  const evidence = games.filter(g => g.high > 0);
  const summaries = [
    [t.missed, games.length ? intervalLabel(big) : '—'],
    [t.covered, games.length],
    [t.exact, games.length ? exact : '—'],
    ...(created === null ? [] : [[t.created, games.length ? created : '—']]),
  ];
  return <div className="mt-5">
    <dl className="grid grid-cols-2 gap-3 border-y border-white/15 py-4 sm:flex sm:justify-between">
      {summaries.map(([name, value], i) => <div key={name} className="flex flex-col-reverse justify-end">
        <dt className="mt-1 text-xs text-slate-300 sm:text-sm">{name}</dt>
        <dd className={'text-2xl font-semibold tracking-tight sm:text-4xl ' + (i === 0 ? 'text-teal-200' : '')}>{value}</dd>
      </div>)}
    </dl>
    {report.selected && <p className="mt-3 text-sm text-slate-200">{report.selected.name} · {t.selected}</p>}
    <details className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-300">
      <summary className="cursor-pointer py-2 font-medium text-teal-200">{t.range}</summary>
      <p>{t.method} <a className={link} href="https://www.statsperform.com/opta-event-definitions/">Opta ↗</a></p>
      <p className="mt-2">{t.rule}</p><p className="mt-2">{t.example}</p>
    </details>
    {excluded.length > 0 && <details className="text-sm text-slate-300">
      <summary className="cursor-pointer py-2 text-amber-200">{t.omitted}: {excluded.length}</summary>
      {excluded.map(game => <div key={game.id} className="flex flex-wrap items-center gap-x-3 border-b border-white/10 py-2">
        <Link className={link} prefetch={false} href={gameHref(game.id, locale)}>
          {gameDate(game.date, locale, true)} · {teamName(game.opponent, locale)} →
        </Link>
        {game.conflict ? <span>{t.created}: {game.conflict.site} · <a className={link} href={game.conflict.url}>
          FotMob: {game.conflict.other} ↗</a></span> : game.gap ? c.gaps : t.unknown}
      </div>)}
    </details>}
    {!games.length && <p className="my-5" role="status">{t.unavailable}</p>}
    {games.length > 0 && <div className="mt-4 grid min-w-0 gap-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)]">
      <section>
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold">{t.peers}</h3>
          {filters.player && <Link className={link + ' text-sm'} prefetch={false}
            {...filterLink(chanceCreationPath(locale, { ...filters, player: '' }))}>{c.back} →</Link>}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 py-2 text-xs text-slate-300">
          <span className="inline-flex items-center gap-2"><span className="h-2 w-4 bg-teal-300" />{t.certain}</span>
          <span className="inline-flex items-center gap-2"><span className="h-2 w-4" style={{ background: hatch }} />{t.possible}</span>
        </div>
        <ol className="max-h-[30rem] overflow-auto overscroll-contain border-y border-white/10 pr-2">
          {rows.map(row => {
            const active = filters.player === row.slug;
            return <li key={row.slug}>
              <Link prefetch={false} scroll={false} aria-current={active ? 'true' : undefined}
                {...filterLink(chanceCreationPath(locale, { ...filters, player: active ? '' : row.slug }))}
                className="grid min-h-12 grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_3.4rem] items-center gap-2 border-b border-white/5 px-1 py-1 text-sm text-slate-200 hover:bg-white/5 aria-current:bg-teal-300/10 aria-current:text-teal-200">
                <span className="wrap-anywhere">{row.name}</span>
                <Range {...row} max={max} />
                <span className="text-right font-semibold">{intervalLabel(row)}</span>
              </Link>
            </li>;
          })}
        </ol>
      </section>
      <section>
        <h3 className="flex min-h-11 items-center text-lg font-semibold">{t.events}</h3>
        {!evidence.length && <p className="py-3 text-sm text-slate-300">{t.zero}</p>}
        {!!evidence.length && <>
          <div className="flex justify-between gap-2 py-2 text-xs text-slate-300">
            <span>{c.matches}</span><span className="text-right">{t.missed}</span>
          </div>
          <div className="max-h-[30rem] overflow-auto overscroll-contain border-y border-white/10 pr-2">
            {evidence.map((game, i) => <details key={game.id} open={i === 0} className="border-b border-white/10">
              <summary className="cursor-pointer list-none py-3 hover:text-teal-200">
                <span className="flex items-center gap-2 text-sm">
                  <span className="text-xs text-slate-300">{gameDate(game.date, locale, true)}</span>
                  <span className="flex-1 font-medium">{teamName(game.opponent, locale)}</span>
                  <span className="font-semibold text-teal-200">{intervalLabel(game)}</span>
                  <span aria-hidden>⌄</span>
                </span>
              </summary>
              <div className="space-y-3 rounded-lg bg-white/5 p-3 text-sm">
                <Link className={link} prefetch={false} href={gameHref(game.id, locale)}>{t.created}: {game.created} →</Link>
                {game.candidates.map(shot => <div key={shot.key} className="border-t border-white/10 pt-2">
                  <div className="flex flex-wrap items-center justify-between gap-x-2">
                    <a href={shot.sourceUrl} className={link}>{shot.minute} · {shot.name} ↗</a>
                    <span className="text-xs text-slate-200">{shot.outcome !== 'goals' && c[shot.outcome]}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap justify-between gap-x-3 text-xs text-slate-300">
                    {shot.classification ? <a className={link} href={shot.classification.url}>
                      {t.verified} · {shot.classification.source} ↗
                    </a> : <span>{game.forced ? t.inferred : t.uncertain}</span>}
                    {shot.xg !== null && <span>{shot.model} · {metric(shot.xg, locale)} xG</span>}
                  </div>
                </div>)}
              </div>
            </details>)}
          </div>
        </>}
      </section>
    </div>}
  </div>;
}
