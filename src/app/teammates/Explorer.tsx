'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import TeamCrest from '../components/TeamCrest';
import { teams, teammateCompetitions, teammateReport, type TeammateReport, type Filters, type Lineups } from '../lib/teammates';
import { partnershipParams, partnershipReport, type PartnershipReport, type PitchGame } from '../lib/partnership';
import { selectionForReport, teammateSearch, teammateSocial, teammateView } from '../lib/teammateSelection';
import ShareTeammate from './ShareTeammate';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { competitionName, teamName } from '../lib/footballNames';
import { track } from '../lib/engagement';
import { decimal, labels } from '../shooting/labels';
import type { copy } from './labels';

type Language = { locale: SiteLanguage; labels: (typeof copy)[SiteLanguage] };
const field = 'min-h-11 min-w-0 rounded-lg border border-white/15 bg-[#171e40] px-3 text-sm scheme-dark focus-visible:outline-2 focus-visible:outline-sky-200';
const chart = 'rounded-2xl border border-white/10 bg-[#0b1330] p-3 sm:p-5';
const link = 'text-sm font-medium text-sky-200 hover:underline';

function subscribe(refresh: () => void) {
  window.addEventListener('popstate', refresh);
  window.addEventListener('teammate-filter', refresh);
  return () => {
    window.removeEventListener('popstate', refresh);
    window.removeEventListener('teammate-filter', refresh);
  };
}

function simplify(name: string) {
  return name.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
}

function Compare({ report, locale, labels: t }: Language & { report: TeammateReport | PartnershipReport }) {
  const { selected, withPlayer, withoutPlayer, together } = report;
  const pitch = 'games' in report;
  const selection = selectionForReport(report);
  const number = (n: number | null) => n === null ? '–' : decimal(n, locale);
  const metrics = (group: typeof withPlayer) => [
    group.count,
    group.count && group.minutes !== null ? group.minutes.toLocaleString(languageTag[locale]) : '–',
    group.count ? group.goals : '–',
    group.count ? group.assists : '–',
    ...('rating' in group ? [number(group.rating), group.count ? group.rated + '/' + group.count : '–'] : []),
  ];
  const left = metrics(withPlayer), right = metrics(withoutPlayer);
  const headings = [pitch ? t.matches : t.starts, t.minutes, labels[locale].goals, t.assists,
    ...pitch ? [] : [t.rating, t.rated]];
  return <>
    <div aria-live="polite" aria-atomic="true" data-yv-teammate={selection.query}>
      <h2 className="text-lg font-semibold">Yamal <span className="text-slate-400">×</span> {selected.name}</h2>
      {(selection.period || selection.competition) && <p className="text-sm text-slate-300">
        {[selection.period, selection.competition && competitionName(teammateCompetitions[selection.competition], locale)]
          .filter(Boolean).join(' · ')}
      </p>}
      <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center text-center text-sm">
        <div className="text-sky-200">{t.with}<strong className="block text-3xl">{number(withPlayer.per90)}</strong></div>
        <span className="font-semibold">G+A / 90</span>
        <div className="text-slate-200">{t.without}<strong className="block text-3xl">{number(withoutPlayer.per90)}</strong></div>
      </div>
      <table className="mt-4 w-full table-fixed text-center text-sm">
        <caption className="sr-only">Yamal × {selected.name}</caption>
        <thead className="sr-only"><tr><th>{t.with}</th><th>Yamal</th><th>{t.without}</th></tr></thead>
        <tbody>{headings.map((label, i) => <tr key={label} className="border-t border-white/10">
          <td className="py-2 font-semibold text-sky-200">{left[i]}</td>
          <th scope="row" className="w-[44%] text-xs font-medium text-slate-200 sm:text-sm">{label}</th>
          <td className="font-semibold">{right[i]}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="mt-2 text-xs leading-relaxed text-slate-300">{pitch ? t.pitchNote : t.note}</p>
    <ShareTeammate locale={locale} selection={selection}/>
    <h3 className="mt-5 mb-1 text-sm font-semibold">{pitch ? t.recent : t.log}</h3>
    <ul>{together.slice(0, 3).map(game => <li key={game.id} className="flex items-center gap-2 border-t border-white/10">
      <Link prefetch={false} href={gameHref(game.id, locale)} className="flex min-h-12 min-w-0 flex-1 items-center gap-2 text-sm hover:underline">
        <TeamCrest team={game.opponent} size={20} />
        <span>{teamName(game.opponent, locale)}<time dateTime={game.date} className="block text-xs text-slate-300">{gameDate(game.date, locale, true)}</time></span>
      </Link>
      {'from' in game && <div className="w-20 text-right text-xs text-sky-200">
        {game.from}′–{game.to}′
        <div className="mt-1.5 flex h-1.5 overflow-hidden rounded-sm bg-white/15" aria-hidden>
          <span className="bg-sky-300" style={{marginLeft: 100 * game.from / game.end + '%', width: 100 * game.minutes / game.end + '%'}}/>
        </div>
      </div>}
      <a href={'https://www.espn.com/soccer/lineups/_/gameId/' + game.match} className={link + ' py-3'}>ESPN ↗</a>
    </li>)}</ul>
  </>;
}

type Props = Language & Lineups & { pitch: PitchGame[]; initialSearch: string };

export default function Explorer({ locale, labels: t, starts, players, pitch, initialSearch }: Props) {
  const search = useSyncExternalStore(subscribe, () => window.location.search, () => initialSearch);
  const [query, setQuery] = useState('');
  const [expanded, setExpanded] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const report = useMemo(() => teammateView({ starts, players, pitch }, new URLSearchParams(search)),
    [players, starts, pitch, search]);
  // Native history changes don't rerun Next's metadata generator.
  useEffect(() => {
    if (window.location.pathname !== localizedPath('/teammates', locale)) return;
    const filtered = teammateSearch(Object.fromEntries(new URLSearchParams(search)));
    const title = report && filtered ? teammateSocial(locale, selectionForReport(report)).title : t.title;
    const nextTitle = title + ' | Yamalverse';
    if (document.title !== nextTitle) document.title = nextTitle;
  }, [locale, report, search, t.title]);
  if (!report) return <p className="my-4">{t.empty} · <Link href={localizedPath('/teammates', locale) ?? '/teammates'}
    className={link}>{t.title}</Link></p>;
  const { filters, periods, competitions, ranked, selected, count } = report;
  const onPitch = 'games' in report;
  const canSwitch = (onPitch ? starts : pitch).some(game =>
    (filters.team === 'all' || filters.team === game.team) &&
    (!filters.period || filters.period === game.period) &&
    (!filters.competition || teammateCompetitions[filters.competition] === game.competition));
  const heading = onPitch ? t.shared : t.chart;
  const unit = onPitch ? t.minutes : t.starts;
  const format = (value: number) => value.toLocaleString(languageTag[locale]);
  const current = simplify(query);
  const rows = ranked.map((r,i) => ({ ...r, rank: i + 1 })).filter(r => simplify(r.name).includes(current));
  const c = labels[locale];
  const names = { all: c.all, club: c.Club, international: c.International };
  const peak = ranked[0].count;
  function change(next: Filters, mode: 'pitch' | 'starts' = onPitch ? 'pitch' : 'starts') {
    const params = partnershipParams(next, mode);
    window.history.replaceState(null, '', window.location.pathname + (params.size ? '?' + params : ''));
    window.dispatchEvent(new Event('teammate-filter'));
    track('filter');
  }
  function filter(next: Partial<Filters>, mode: 'pitch' | 'starts' = onPitch ? 'pitch' : 'starts') {
    setQuery('');
    setExpanded(false);
    const params = partnershipParams({ ...filters, ...next }, mode);
    const resolved = mode === 'pitch' ? partnershipReport({ pitch, players }, params)
      : teammateReport({ starts, players }, params);
    if (resolved) change(resolved.filters, mode);
  }
  function select(id: number) {
    change({ ...filters, partner: String(id) });
    if (panel.current && panel.current.getBoundingClientRect().top > window.innerHeight / 2) {
      panel.current.focus({ preventScroll: true });
      panel.current.scrollIntoView({ block: 'start' });
    }
  }
  return <>
    {pitch.length > 0 && <div role="group" aria-label={t.view} className="mt-4 flex gap-6 border-b border-white/15">
      {(['starts', 'pitch'] as const).map(mode => <button key={mode} type="button"
        aria-pressed={onPitch === (mode === 'pitch')} onClick={() => filter({}, mode)}
        disabled={!canSwitch && onPitch !== (mode === 'pitch')}
        className="min-h-12 cursor-pointer border-b-2 border-transparent py-2 text-sm font-semibold text-slate-300 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-200 aria-pressed:border-sky-300 aria-pressed:text-sky-200 disabled:cursor-not-allowed disabled:text-slate-500">
        {mode === 'starts' ? t.starts : t.pitch}
      </button>)}
    </div>}
    <div className="my-3 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
      <div role="group" aria-label={c.all} className="flex rounded-xl border border-white/10 bg-[#0b1330] p-1">
        {teams.map(team => <button key={team} type="button" aria-pressed={filters.team === team}
          className="flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-1 text-sm font-medium whitespace-nowrap hover:bg-white/10 aria-pressed:bg-[#303e68] sm:px-5"
          onClick={() => filter({ team, period: '', competition: '' })}>
          {team !== 'all' && <TeamCrest team={team === 'club' ? 'Barcelona' : 'Spain'} size={17}/>}
          {names[team]}
        </button>)}
      </div>
      <div className="grid min-w-0 gap-2 min-[480px]:grid-cols-2">
        <select aria-label={t.period} value={filters.period} className={field}
          onChange={e => filter({ period: e.target.value })}>
          <option value="">{t.period}</option>
          {periods.map(p => <option key={p} value={p}>{p.includes('/') ? c.Club : c.International} · {p}</option>)}
        </select>
        <select aria-label={c.competition} value={filters.competition} className={field}
          onChange={e => filter({ competition: competitions.find(code => code === e.target.value) ?? '' })}>
          <option value="">{c.competition}</option>
          {competitions.map(code => <option key={code} value={code}>{competitionName(teammateCompetitions[code], locale)}</option>)}
        </select>
      </div>
    </div>
    <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
      <section className={chart}>
        <div className="flex flex-wrap items-baseline justify-between gap-1">
          <h2 className="text-lg font-semibold">{heading}</h2>
          <p className="text-sm text-slate-300">Yamal · {unit}: <b className="text-white">{format(count)}</b></p>
        </div>
        <input type="search" value={query} onChange={e => { setQuery(e.target.value); setExpanded(false); }}
          placeholder={t.search} aria-label={t.search} className={field + ' mt-3 w-full placeholder:text-slate-300'} />
        <div className="my-3 flex flex-wrap items-center justify-end gap-x-4 gap-y-1 text-xs text-slate-200">
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-sky-300" />{c.Club}</span>
          <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[#ffce7a]" />{c.International}</span>
        </div>
        {!rows.length && <p role="status" className="py-4 text-sm">{t.empty}</p>}
        <ol>{rows.slice(0, expanded ? rows.length : 10).map(r =>
          <li key={r.id}>
            <button type="button" onClick={() => select(r.id)} aria-pressed={selected.id === r.id}
              className="grid min-h-13 w-full cursor-pointer grid-cols-[1.4rem_1fr_3.75rem] items-center rounded-lg px-2 py-2 text-left text-sm transition-colors hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-sky-200 aria-pressed:bg-sky-300/15 sm:grid-cols-[2rem_1fr_4rem]">
              <span className="text-xs text-slate-300">{r.rank}</span>
              <span className="min-w-0">
                <span className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-1 font-medium">
                  {r.name}
                  <span className="text-xs text-sky-200"><span className="sr-only">{c.Club}: </span>{format(r.club)}
                    <span className="text-slate-400"> · </span><span className="text-[#ffce7a]"><span className="sr-only">{c.International}: </span>{format(r.international)}</span>
                  </span>
                </span>
                <span aria-hidden className="flex h-2 overflow-hidden rounded-sm bg-white/10 sm:h-2.5">
                  <span className="bg-sky-300" style={{ width: 100 * r.club / peak + '%' }} />
                  <span className="bg-[#ffce7a]" style={{ width: 100 * r.international / peak + '%' }} />
                </span>
              </span>
              <strong className="text-right text-base sm:text-lg"><span className="sr-only">{heading}: </span>{format(r.count)}</strong>
            </button>
          </li>)}</ol>
        {rows.length > 10 && <button type="button" className={link + ' min-h-11 w-full cursor-pointer'} aria-expanded={expanded}
          onClick={() => setExpanded(!expanded)}>{expanded ? t.less : t.more + ' (' + rows.length + ')'}</button>}
      </section>
      <section ref={panel} tabIndex={-1} className={chart + ' scroll-mt-20 lg:sticky lg:top-20'}>
        <Compare report={report} locale={locale} labels={t} />
      </section>
    </div>
    <p className="mt-4 text-sm leading-relaxed text-slate-300">{onPitch ? t.pitchMethod : t.method}</p>
  </>;
}
