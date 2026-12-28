'use client';

import Image from 'next/image';
import { analysis } from '../lib/reportLinks';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useRef, useState } from 'react';
import { partnerHref, partnerImage, partnerParams, readPartnerSelection, type ChemistryFilters, type Partner, type PartnerReport } from '../lib/chemistry';
import type { ChemistryArchive } from '../lib/chemistryData';
import { competitionName, teamName } from '../lib/footballNames';
import { shareUrl, track } from '../lib/engagement';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { cardText, gameDate, gameHref } from '../localizedGames/matchText';
import { labels } from '../pitch-maps/labels';
import PlayActions from '../playmaking/PlayActions';
import TeamCrest from '../components/TeamCrest';
import { copy, scope, sources } from './labels';
import { blue, canvas, connections, gold, height, layout } from './Network';

const field = 'min-h-11 min-w-0 w-full truncate cursor-pointer rounded-lg border border-white/15 bg-[#171e40] px-2 text-sm scheme-dark hover:border-sky-300/70';
const line = 'grid grid-cols-[minmax(0,1fr)_18%_18%_19%] items-center gap-1 text-right';
const interactive = line + ' min-h-14 w-full cursor-pointer border-t border-white/10 text-sm hover:bg-white/5 aria-pressed:bg-sky-300/10';
const link = 'text-sm font-medium text-sky-200 hover:underline';
const more = 'cursor-pointer py-3 text-sm text-sky-200';

const portraits = new Set(['250096309', '250143693', '250164780', '250024448', '250176453', '50327423']);
const credits = { en: 'Photo credits', es: 'Créditos de las fotos', fr: 'Crédits photos', pt: 'Créditos das fotos', ca: 'Crèdits de les fotos' };

function Portrait({ id }: { id: string }) {
  const crop = id === '50327423' ? 'origin-[60%_0%] scale-200 object-[50%_6%]' :
    id === '250143693' ? 'origin-[5%_0%] scale-125 object-top' : 'object-top';
  return <span className={'block overflow-hidden rounded-full ' + (id === '250176450' ? 'size-[14cqw]' : 'size-[9.8cqw]')}>
    <Image alt="" src={'/partners/' + id + '.jpg'} unoptimized width={128} height={128}
      className={'size-full object-cover ' + crop} />
  </span>;
}

function Numbers({ sent, received, total }: Pick<Partner, 'sent' | 'received' | 'total'>) {
  return <>
    <span style={{ color: blue }}>{sent}</span>
    <span style={{ color: gold }}>{received}</span>
    <span className="font-semibold">{total}</span>
  </>;
}

function RecentExchanges({ recent, locale, choose }: {
  recent: PartnerReport['recent']; locale: SiteLanguage; choose: (id: number) => void;
}) {
  const [focus, setFocus] = useState<number>();
  const current = recent.find(r => r.game.id === focus) ?? recent.at(-1);
  if (!current || recent.length < 2) return null;
  const t = copy[locale];
  const peak = Math.max(...recent.map(r => Math.max(r.sent, r.received)));
  const caption = (game: typeof current.game) => teamName(game.opponent, locale) + ' · ' + gameDate(game.date, locale, true);
  return <div className="mt-3 text-xs">
    <div className="mb-1 flex items-center justify-between gap-2 text-slate-300">
      <span>{t.recent} · {recent.length}</span>
      <span className="flex gap-3">
        <span style={{ color: blue }}>↑ {t.sent}</span>
        <span style={{ color: gold }}>↓ {t.received}</span>
      </span>
    </div>
    <div className="relative flex before:absolute before:inset-x-0 before:top-1/2 before:h-px before:bg-white/20"
      onMouseLeave={() => setFocus(undefined)}>
      {recent.map(({ game, sent, received }) => <button key={game.id} type="button"
        className={'relative flex h-20 flex-1 cursor-pointer flex-col items-center rounded-md hover:bg-white/10 focus-visible:outline-2 ' +
          (current.game.id === game.id ? 'bg-white/5' : '')}
        aria-label={caption(game) + ' · ' + t.sent + ': ' + sent + ' · ' + t.received + ': ' + received}
        onMouseEnter={() => setFocus(game.id)} onFocus={() => setFocus(game.id)} onClick={() => choose(game.id)}>
        <span className="absolute bottom-1/2 mb-px w-1/2 max-w-5 rounded-t-sm"
          style={{ height: sent / peak * 46 + '%', background: blue }} />
        <span className="absolute top-1/2 mt-px w-1/2 max-w-5 rounded-b-sm"
          style={{ height: received / peak * 46 + '%', background: gold }} />
      </button>)}
    </div>
    <div className="mt-1 flex justify-between gap-3 text-slate-200">
      <span>{caption(current.game)}</span>
      <span className="flex shrink-0 gap-3 font-semibold">
        <span style={{ color: blue }}>↑ {current.sent}</span>
        <span style={{ color: gold }}>↓ {current.received}</span>
      </span>
    </div>
  </div>;
}

export default function Explorer({ archive, locale, version }: { archive: ChemistryArchive; locale: SiteLanguage; version: string }) {
  const report = readPartnerSelection(archive, useSearchParams());
  const chart = useRef<HTMLDivElement>(null);
  const t = copy[locale];
  const c = labels[locale];
  if (!report) return <p role="status">{t.empty}{' '}
    <Link className={link} href={localizedPath('/chemistry', locale) ?? '/chemistry'}>{c.allGames} →</Link>
  </p>;
  const { sample, match, selected, filters, periods, available, ranking, games, totals, metric, coverage, peak } = report;
  const evidence = match ?? coverage.missing;
  const period = report.seasons ? c.seasons : c.years;
  const url = shareUrl(localizedPath('/chemistry', locale) ?? '/chemistry', partnerParams(filters));
  function change(update: Partial<ChemistryFilters>, showChart = false) {
    const next = partnerHref(locale, { ...filters, ...update });
    if (next !== window.location.pathname + window.location.search) {
      window.history.replaceState(null, '', next);
      track('filter');
    }
    if (showChart) {
      chart.current?.focus({ preventScroll: true });
      chart.current?.scrollIntoView({ block: 'start' });
    }
  }
  function partnerRow(pair: Partner, index: number) {
    return <li key={pair.id}>
      <button type="button" className={interactive} aria-pressed={pair.id === selected.id}
        onClick={() => change({ partner: pair.id }, true)}>
        <span className="flex items-center text-left"><span className="w-6 shrink-0 pl-1 text-xs text-slate-400">{index + 1}</span>
          <span className="flex-1 py-2 pr-1">{pair.name}
            <span aria-hidden className="mt-1.5 flex h-1 overflow-hidden rounded-full bg-white/10">
              <span style={{ background: blue, width: pair.sent / peak * 100 + '%' }} />
              <span style={{ background: gold, width: pair.received / peak * 100 + '%' }} />
            </span>
          </span>
        </span>
        <Numbers {...pair} />
      </button>
    </li>;
  }
  function gameRow(row: typeof games[number]) {
    const { game } = row;
    const opponent = teamName(game.opponent, locale);
    const date = gameDate(game.date, locale, true);
    return <li key={game.id} className={line + ' border-t border-white/10 text-sm'}>
      <Link href={gameHref(game.id, locale)} prefetch={false}
        aria-label={cardText[locale].details + ' · ' + opponent + ' · ' + date}
        className="flex min-h-14 items-center gap-2 py-2 text-left hover:underline">
        <TeamCrest team={game.opponent} size={23} />
        <span className="min-w-0">
          <span className="block truncate text-sky-200">{opponent} ↗</span>
          <span className="text-xs text-slate-300">{date}</span>
        </span>
      </Link>
      <button type="button" className="col-span-3 grid min-h-14 cursor-pointer grid-cols-subgrid items-center text-right hover:bg-white/5"
        aria-label={t.select + ' · ' + opponent + ' · ' + date + ' · ' + t.sent + ': ' + row.sent + ' · ' + t.received + ': ' + row.received}
        onClick={() => change({ fixture: String(game.id), partner: selected.id }, true)}>
        <Numbers {...row} />
      </button>
    </li>;
  }
  const columns = <div className={line + ' mt-4 mb-2 text-xs text-slate-300'}>
    <span />
    <span style={{ color: blue }}>{t.sent}</span><span style={{ color: gold }}>{t.received}</span>
    <span className="break-words">{c.total}</span>
  </div>;

  return <>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1fr_0.8fr_1.45fr]">
      <select className={field} aria-label={c.competition} value={filters.competition}
        onChange={e => change({ competition: e.target.value, period: '', fixture: '', partner: '' })}>
        <option value="">{t.all}</option>
        {available.map(([key, name]) => <option key={key} value={key}>{competitionName(name, locale)}</option>)}
      </select>
      <select className={field} aria-label={period} value={filters.period}
        onChange={e => change({ period: e.target.value, fixture: '', partner: '' })}>
        <option value="">{period}</option>
        {periods.map(key => <option key={key} value={key}>{key.replace('-', '/')}</option>)}
      </select>
      <select className={field + ' col-span-2 sm:col-span-1'} aria-label={c.match} value={filters.fixture}
        onChange={e => change({ fixture: e.target.value, partner: '' })}>
        <option value="">{c.allGames} ({sample.length})</option>
        {sample.toReversed().map(g => <option key={g.id} value={g.id}>{gameDate(g.date, locale, true)} · {teamName(g.opponent, locale)}</option>)}
      </select>
    </div>
    <div ref={chart} tabIndex={-1} className="mt-4 scroll-mt-20 rounded-2xl border border-white/10 bg-[#0b1330] focus:outline-none">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-3 py-3 sm:px-6">
        <div>
          <h2 className="font-semibold tracking-tight">{scope(report, locale)}</h2>
          <p className="mt-1 text-xs text-slate-300">{t.coverage}: {sources(report)}</p>
        </div>
        <PlayActions key={url} locale={locale} image={partnerImage(locale, filters, true) + '&v=' + version} url={url}
          filename={'yamal-passes-' + selected.id + '-' + (filters.fixture || filters.period || filters.competition || 'all') + '-' + metric + '.png'} />
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-white/10 px-3 pt-3 sm:px-6">
        <span className="text-xs font-medium text-slate-300">{t.sort}</span>
        <div className="grid min-w-0 flex-1 basis-64 grid-cols-3 gap-1" role="group" aria-label={t.sort}>
          {(['total', 'sent', 'received'] as const).map(key => {
            const color = key === 'sent' ? blue : key === 'received' ? gold : 'white';
            return <button type="button" key={key} aria-pressed={key === metric}
              className="cursor-pointer rounded-t-md border-b-2 border-transparent px-0.5 pt-1 pb-2 text-xs leading-snug hover:bg-white/5 aria-pressed:bg-white/[0.07] sm:text-sm"
              style={{ color, borderColor: key === metric ? color : undefined }}
              onClick={() => change({ direction: key === 'total' ? '' : key })}>
              {t[key]}
              <strong className="mt-0.5 block text-xl font-semibold sm:text-2xl">{totals[key]}</strong>
            </button>;
          })}
        </div>
      </div>
      <div className="items-center md:grid md:grid-cols-[55%_1fr]">
        <div className="p-2 sm:p-4">
          <div role="group" aria-label={t.select} className="relative mx-auto w-full max-w-[480px] [container-type:inline-size]"
            style={{ aspectRatio: canvas + '/' + height }}>
            {connections(report, '100%', '100%')}
            <span className="pointer-events-none absolute inset-0 grid place-items-center text-[4cqw] font-semibold tracking-tight"><span className="sr-only">Yamal</span><Portrait id="250176450" /></span>
            {layout(report).map(({ pair, x, y, top, initials, label, active }) =>
              <button type="button" key={pair.id} aria-pressed={active} title={pair.name}
                aria-label={pair.name + ' · ' + t.sent + ': ' + pair.sent + ' · ' + t.received + ': ' + pair.received}
                className="group absolute flex h-[13cqw] w-[24cqw] -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-sm focus-visible:outline-2 focus-visible:outline-white"
                style={{ left: x / canvas * 100 + '%', top: y / height * 100 + '%' }}
                onClick={() => change({ partner: pair.id })}>
                {portraits.has(pair.id) ? <Portrait id={pair.id} /> : <span className="text-[4cqw] font-bold motion-safe:transition-transform group-hover:scale-110 group-aria-pressed:text-[#0b1330]">{initials}</span>}
                <span className={'absolute flex w-[31cqw] flex-col items-center leading-[4.8cqw] ' + (top ? 'bottom-full' : 'top-full')}>
                  <span className="text-[3.7cqw] font-medium tracking-tight text-slate-200 group-hover:text-white">{label}</span>
                  <span className="text-[4.1cqw] font-bold" style={{ color: metric === 'received' ? gold : metric === 'sent' ? blue : undefined }}>{pair[metric]}</span>
                </span>
              </button>)}
          </div>
        </div>
        <div className="border-t border-white/10 p-4 sm:p-6 md:border-t-0 md:border-l">
          <select className={field} aria-label={t.partner} value={selected.id} onChange={e => change({ partner: e.target.value })}>
            {ranking.map(pair => <option key={pair.id} value={pair.id}>{pair.name}</option>)}
          </select>
          <div aria-live="polite" aria-atomic="true">
            <span className="sr-only">{selected.name}</span>
            <p className="my-4 flex flex-wrap items-baseline gap-2 text-slate-200">
              <strong className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">{selected.total}</strong>{t.total}
            </p>
            <div aria-hidden className="mb-2 flex h-2 overflow-hidden rounded-full" style={{ background: gold }}>
              <span className="motion-safe:transition-[width]" style={{ width: selected.sent / selected.total * 100 + '%', background: blue }} />
            </div>
            <div className="flex justify-between gap-2 text-sm">
              <p style={{ color: blue }}>{t.sent}<strong className="block text-2xl font-semibold">{selected.sent}</strong></p>
              <p style={{ color: gold }} className="text-right">{t.received}<strong className="block text-2xl font-semibold">{selected.received}</strong></p>
            </div>
            <p className="mt-4 border-t border-white/10 pt-3 text-sm text-slate-300">{t.linked}: <strong className="text-white">{selected.games}</strong></p>
          </div>
          <RecentExchanges key={url} recent={report.recent} locale={locale}
            choose={id => change({ fixture: String(id), partner: selected.id }, true)} />
          {match && <div className="mt-4 flex flex-wrap justify-between gap-3">
            <button type="button" className={link + ' cursor-pointer'} onClick={() => change({ fixture: '', partner: selected.id })}>← {c.allGames}</button>
            <Link className={link} prefetch={false} href={gameHref(match.id, locale)}>{cardText[locale].details} →</Link>
          </div>}
        </div>
      </div>
    </div>
    <p className="mt-3 text-sm leading-6 text-slate-300">{t.note}{' '}
      {coverage.missing && <>{t.gap}{' '}</>}
      {evidence && <a href={evidence.source} className={link} target="_blank" rel="noreferrer">{evidence.provider} ↗</a>}{' '}
      <a href="/partners/credits.txt" className={link}>{credits[locale]}</a>{' · '}
      <Link href={localizedPath(analysis.pairs.path, locale) ?? analysis.pairs.path} className={link}>{analysis.pairs[locale]} →</Link>
      <Link href={localizedPath(analysis.teammates.path, locale) ?? analysis.teammates.path} className={link}>{analysis.teammates[locale]} →</Link>
    </p>
    <div className={'mt-7 grid gap-7 ' + (!match ? 'lg:grid-cols-2 lg:gap-12' : '')}>
      <section>
        <h2 className="text-xl font-semibold">{t.partners} · {ranking.length}</h2>
        {columns}
        <ol>{ranking.slice(0, 6).map(partnerRow)}</ol>
        {ranking.length > 6 && <details>
          <summary className={more}>{c.more} ({ranking.length})</summary>
          <ol start={7}>{ranking.slice(6).map((p, i) => partnerRow(p, i + 6))}</ol>
        </details>}
      </section>
      {!match && <section>
        <h2 className="text-xl font-semibold">{t.games} · {selected.name}</h2>
        {columns}
        <ul>{games.slice(0, 6).map(gameRow)}</ul>
        {games.length > 6 && <details>
          <summary className={more}>{c.more} ({games.length})</summary>
          <ul>{games.slice(6).map(gameRow)}</ul>
        </details>}
      </section>}
    </div>
  </>;
}
