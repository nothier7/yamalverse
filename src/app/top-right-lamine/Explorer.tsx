'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { graphicAction } from '../lib/graphicAction';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { shareUrl, track } from '../lib/engagement';
import { Check, ChevronDown, ChartScatter, ImageDown, Link2, Pin, Radar as RadarIcon, Search, X } from 'lucide-react';
import {
  comparePlayers, competitions, floors, inGroup, radarProfile, readView, seasons, viewQuery, yamalId,
  type Point, type View, type Snapshot,
} from '../lib/topRight';
import Plot from './Plot';
import { chartColors as c } from '../lib/chartColors';
import Radar from './Radar';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import type { TopRightCopy } from '../lib/topRightCopy';

const Card = dynamic(() => import('./Card'));
const action = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-white/10';
const toggle = 'flex min-h-9 items-center justify-center gap-1 rounded-md px-2 text-xs sm:gap-2 sm:px-3 sm:text-sm font-medium text-slate-300 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-300 aria-pressed:bg-[#33416c] aria-pressed:text-white';
const normalize = (s: string) => s.normalize('NFD').replace(/\p{Mark}/gu,'').toLowerCase();

function Choice({label,value,items,onChange}: {
  label: string; value: string; items: [string,string][]; onChange:(v:string)=>void;
}) {
  return <label className="relative block min-w-0 text-xs text-slate-300">{label}
    <select value={value} className="mt-1 block min-h-10 w-full appearance-none truncate rounded-lg border border-white/15 bg-[#171e40] pl-2.5 pr-7 text-sm font-medium text-white scheme-dark hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-indigo-300 sm:pl-3"
      onChange={e => onChange(e.target.value)}>
      {items.map(([k,v]) => <option key={k} value={k}>{v}</option>)}
    </select>
    <ChevronDown aria-hidden size={15} className="pointer-events-none absolute bottom-3 right-2"/>
  </label>;
}

export default function Explorer({snapshot, initialView, lang, t}: {
  snapshot: Snapshot; initialView: View; lang: SiteLanguage; t: TopRightCopy;
}) {
  const locale = languageTag[lang];
  const path = localizedPath('/top-right-lamine', lang) ?? '/top-right-lamine';
  const count = useMemo(() => new Intl.NumberFormat(locale).format, [locale]);
  const { players, cutoff } = snapshot;
  const router = useRouter();
  const search = useSearchParams();
  const view = useMemo(() => {
    const live = readView(new URLSearchParams(search.toString()));
    return live.season === initialView.season && live.league === initialView.league ? live : initialView;
  }, [search, initialView]);
  const chartUrl = useMemo(() => shareUrl(path, viewQuery(view)), [path, view]);
  const [hover,setHover] = useState<Point>();
  const [query,setQuery] = useState('');
  const [order,setOrder] = useState<'both'|'x'|'y'>('both');
  const [visible,setVisible] = useState(25);
  const [copy,setCopy] = useState<'ok'|'failed'>();
  const [showCard,setShowCard] = useState(false);
  const [pending,start] = useTransition();
  const [width,setWidth] = useState(620);
  const chart = useRef<HTMLDivElement>(null);
  const data = useMemo(() => comparePlayers(players,yamalId,view,{metrics:t.metrics,locale}),[players,view,t.metrics,locale]);
  const {focus,rows,ahead,x,y,fmt} = data;
  const pinned = rows.find(p => p.id === view.pin);
  const radar = view.chart === 'radar';
  const peer = !radar && hover && hover !== focus ? hover : pinned;
  const results = useMemo(() => {
    const needle = normalize(query.trim());
    const list = rows.filter(p => !needle || normalize(p.name+' '+p.team).includes(needle));
    if (order !== 'both') list.sort((a,b)=>b[order] - a[order]);
    return list;
  },[rows,order,query]);
  const date = new Date(cutoff + 'T00:00:00Z').toLocaleDateString(lang === 'en' ? 'en-GB' : locale,{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
  useEffect(() => {
    if (!chart.current) return;
    const observer = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    observer.observe(chart.current);
    return () => observer.disconnect();
  }, []);

  function update(patch: Partial<View>) {
    track('compare');
    const next = {...view,...patch};
    if (next.season !== view.season || next.league !== view.league) {
      start(() => router.push(path + '?' + viewQuery(next),{scroll:false}));
      return;
    }
    if (!players.some(p=>p.id === next.pin && inGroup(p,next))) next.pin = null;
    setHover(undefined);
    setVisible(25);
    setCopy(undefined);
    window.history.replaceState(null,'','?' + viewQuery(next));
  }
  function select(key:string,value:string) {
    const params = viewQuery(view);
    params.set(key,value);
    update(readView(params));
  }
  function pin(p:Point) {
    update({pin: p === pinned || p === focus ? null : p.id});
  }
  async function copyLink() {
    try {
      await navigator.clipboard.writeText(chartUrl);
      track('copy_link');
      setCopy('ok');
    } catch { setCopy('failed'); }
  }

  const profile = radar && focus ? radarProfile(rows,focus,view.totals,t.metrics) : [];
  const other = radar && pinned ? radarProfile(rows,pinned,view.totals,t.metrics) : [];
  const insight = !ahead.length ? t.none :
    ahead.length === 1 ? t.one.replace('{name}', () => ahead[0].name) :
    t.many.replace('{n}', count(ahead.length));

  return <main data-yv-pitch={initialView.chart + ':' + snapshot.season + ':' + cutoff}
    className="mx-auto max-w-6xl px-4 pb-16 pt-6 text-white sm:px-6 sm:pt-9">
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{t.heading}</h1>
        <p className="mt-1.5 text-sm text-slate-300">{view.league === 'La Liga' ? 'La Liga' : t.leagues} · {date}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {!pending && focus && <a className={action} rel="nofollow" href={'/studio?graphic=top-right&locale='+lang+'&'+viewQuery(view)}>{graphicAction[lang]} ↗</a>}
        <button type="button" className={action} onClick={copyLink}>
          {copy === 'ok' ? <Check size={16}/> : <Link2 size={16}/>}
          {copy === 'ok' ? t.copied : copy === 'failed' ? t.manual : t.copy}
        </button>
        <button type="button" className="flex min-h-10 items-center gap-2 rounded-lg bg-indigo-200 px-4 py-2 text-sm font-semibold text-indigo-950 hover:bg-indigo-100 disabled:opacity-50"
          disabled={pending || !focus} onClick={() => start(()=>setShowCard(true))}><ImageDown size={17}/>{t.share}</button>
      </div>
    </header>
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1332]" aria-busy={pending}>
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-white/10 px-3 py-3 sm:px-5">
        <div className="flex rounded-lg bg-[#080f29] p-1">
          <button type="button" className={toggle} aria-pressed={!radar} onClick={()=>update({chart:'scatter'})}><ChartScatter size={16} className="hidden min-[400px]:block"/>{t.scatter}</button>
          <button type="button" className={toggle} aria-pressed={radar} onClick={()=>update({chart:'radar'})}><RadarIcon size={16} className="hidden min-[400px]:block"/>Radar</button>
        </div>
        <div className="flex gap-1 rounded-lg bg-[#080f29] p-1">
          <button type="button" className={toggle} aria-pressed={!view.totals} onClick={()=>update({totals:false})}>{t.per90}</button>
          <button type="button" className={toggle} aria-pressed={view.totals} onClick={()=>update({totals:true})}>{t.totals}</button>
        </div>
      </div>
      <fieldset disabled={pending} className={`grid grid-cols-2 gap-3 p-3 sm:px-5 sm:pt-4 ${radar ? 'sm:grid-cols-4' : 'md:grid-cols-[1fr_1.3fr_1.2fr_1fr_1.8fr]'}`}>
        <Choice label={t.season} value={view.season} items={Object.entries(seasons).reverse()} onChange={v=>select('season',v)}/>
        <Choice label={t.competition} value={view.league} items={competitions.map(c=>[c,c === 'La Liga' ? c : t.shortLeagues])} onChange={v=>select('league',v)}/>
        <Choice label={t.players} value={view.attackers?'attackers':'outfield'} items={[['outfield',t.outfield],['attackers',t.attackers]]} onChange={v=>select('group',v)}/>
        <Choice label={t.minutes} value={String(view.minutes)} items={floors.map(n=>[String(n),n+'+ min'])} onChange={v=>select('minutes',v)}/>
        {!radar && <div className="col-span-2 min-w-0 md:col-span-1"><Choice label={t.measures} value={view.pair}
          items={Object.entries(t.pairs)}
          onChange={v=>select('pair',v)}/></div>}
      </fieldset>
      <div className="border-t border-white/10 lg:grid lg:grid-cols-[minmax(0,1fr)_296px]">
        <div className="min-w-0 px-1.5 pb-3 pt-4 tabular-nums sm:px-5 sm:py-5" style={{ backgroundColor: c.sheet }}>
          <div ref={chart}>
            {radar ? (focus
              ? <div className="h-[min(78vw,430px)]"><Radar t={t} data={data} pinned={pinned} totals={view.totals} compact={width < 520}/></div>
              : <p role="status" className="grid min-h-48 place-items-center px-4 text-center font-semibold text-slate-200">{t.below}</p>)
              : <Plot t={t} data={data} totals={view.totals} pinned={pinned} hover={hover} width={width}
                  height={width < 500 ? 334 : 426} onHover={setHover} onPin={pin}/>}
          </div>
          {(!radar || focus) && <div className="mx-2 mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/10 pt-3 text-xs font-medium" style={{color:c.muted}}>
            {radar ? <>
              <span style={{ color: c.focus }}>● Lamine Yamal</span>
              {pinned && <span style={{ color: c.peer }}>□ {pinned.name}</span>}
            </> : null}
            <span><b style={{ color: c.base }}>●</b> {count(rows.length)} {(rows.length === 1 ? t.player : t.players).toLocaleLowerCase(locale)}</span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="w-5 border-t-2 border-dashed"/>{radar ? t.middle : t.median}
            </span>
            {radar ? <span>{t.outer}</span> : data.showZone && <span className="inline-flex items-center gap-1.5">
              <svg aria-hidden width="12" height="12" className="shrink-0"><rect x=".5" y=".5" width="11" height="11" fill={c.gold} fillOpacity=".12" stroke={c.box}/></svg>{t.zone} ({data.inBox.length})
            </span>}
          </div>}
        </div>
        <aside className="border-t border-white/10 bg-[#111937] p-5 lg:border-l lg:border-t-0">
          {focus ? <>
            <p className="flex flex-wrap items-baseline gap-2 text-xs text-slate-300">
              <span className="text-sm font-semibold" style={{color:c.focus}}>● Lamine Yamal</span> {Math.round(focus.seconds/60)}′
            </p>
            {radar ? <div className="mt-4 text-sm tabular-nums">
              <div className="mb-1 flex justify-between text-xs text-slate-300">
                <span>{view.totals?t.totals:t.per90}</span><span>Yamal {pinned && '/ ' + t.peer}</span>
              </div>
              {profile.map((a,i)=><p key={a.metric} className="flex justify-between gap-2 border-t border-white/10 py-2 text-xs">
                {a.label}<span className="font-medium" style={{color:c.focus}}>{fmt(a.value)}
                  {pinned && <span style={{color:c.peer}}> / {fmt(other[i].value)}</span>}</span>
              </p>)}
              <p className="mt-2 text-xs leading-5 text-slate-300">{t.radarHelp}</p>
            </div> : <div aria-live="polite">
              <dl className="my-2 grid grid-cols-2 gap-3 lg:block">
                {[x,y].map((axis,i)=><div key={axis.title} className="py-3">
                  <dt className="text-sm text-slate-300">{axis.title}</dt>
                  <dd className="mt-1 flex flex-wrap items-baseline gap-x-3 tabular-nums">
                    <strong className="text-3xl font-semibold">{fmt(i?focus.y:focus.x)}</strong>
                    <span className="text-sm text-slate-300">#{i?focus.rankY:focus.rankX} {t.of} {count(rows.length)}</span>
                  </dd>
                </div>)}
              </dl>
              <p className="text-sm leading-6">{insight}</p>
              <p className="mt-1 text-sm text-slate-300">{!data.showZone ? t.hidden :
                focus.inside ? t.inside : t.outside}</p>
            </div>}
          </> : !radar && <p>{t.below}</p>}
          <div className="mt-5 border-t border-white/10 pt-4 text-sm">
            {peer ? <>
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold" style={{color:c.peer}}>{radar ? '□' : '●'} {peer.name}</span>
                {peer === pinned && <button aria-label={t.unpin} className="p-1" onClick={() => update({pin:null})}><X size={16}/></button>}
              </div>
              <p className="mb-2 text-xs text-slate-300">{peer.team} · {Math.round(peer.seconds/60)}′</p>
              {!radar && [x,y].map((axis,i) => <p key={axis.title} className="flex justify-between gap-2 text-xs leading-6">
                {axis.label}<b>{fmt(i ? peer.y : peer.x)} (#{i ? peer.rankY : peer.rankX})</b></p>)}
            </> : <a href="#compare" className="flex gap-2 leading-relaxed text-indigo-200 hover:underline">
              <Pin size={16} className="mt-0.5 shrink-0"/>{radar?t.overlay:t.pin}
            </a>}
          </div>
        </aside>
      </div>
    </section>
    <div className="my-4 flex flex-wrap items-start justify-between gap-3 text-sm text-slate-300">
      <details className="max-w-2xl">
        <summary className="cursor-pointer font-medium text-white">{t.how}</summary>
        <p className="mt-2">{t.sample.replace('{matches}', count(snapshot.matches)).replace('{date}', date).replace('{excluded}', count(snapshot.exclusions))}</p>
        <p className="mt-2">{t.ranking.replace('{cutoff}', count(data.cutoff))}</p>
        <p className="mt-2">{t.source} <a href="https://pitchapi.dev/docs/metrics" className="underline">{t.definitions}</a></p>
      </details>
      <a className="hover:underline" href="https://pitchapi.dev">{t.data} ↗</a>
    </div>
    <section className="mt-8 scroll-mt-20" id="compare">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">{t.compare}</h2>
        <label className="flex w-full items-center gap-2 rounded-lg border border-white/15 bg-[#111937] px-3 sm:w-auto">
          <Search size={16} className="text-slate-300"/>
          <input type="search" value={query} placeholder={t.search} aria-label={t.search}
            className="w-full py-2.5 text-sm" onChange={e => { setVisible(25); setQuery(e.target.value); }}/>
        </label>
      </div>
      <div className="max-h-96 overflow-auto rounded-xl border border-white/10 bg-[#0d1332]">
        <table className="w-full text-left text-xs tabular-nums sm:text-sm">
          <caption className="sr-only">{t.caption.replace('{x}',x.title).replace('{y}',y.title)}</caption>
          <thead className="sticky top-0 bg-[#20294d] text-slate-200">
            <tr>
              <th className="p-3"><button onClick={() => setOrder('both')}>{t.player}</button></th>
              <th className="hidden p-3 sm:table-cell">{t.minutes}</th>
              {(['x','y'] as const).map(k => <th key={k} className="w-1/4 p-2 text-right" aria-sort={order === k ? 'descending' : 'none'}>
                <button onClick={() => setOrder(k)} className="text-right">{data[k].title}{order === k && ' ↓'}</button>
              </th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {results.slice(0,visible).map(p => <tr key={p.id} className="hover:bg-white/5"
              style={{color:p === focus ? c.focus : p === pinned ? c.peer : undefined}}>
              <th scope="row" className="px-3 font-medium">
                <button className="block w-full py-2.5 text-left disabled:cursor-default" aria-pressed={p === pinned}
                  disabled={p === focus} onClick={() => { pin(p); chart.current?.scrollIntoView({block:'center'}); }}>
                  {p === pinned && <Pin className="mr-1 inline" size={13}/>}{p.name}
                  <span className="block text-xs font-normal text-slate-300">{p.team} <span className="sm:hidden">· {Math.round(p.seconds/60)}′</span></span>
                </button>
              </th>
              <td className="hidden px-3 sm:table-cell">{Math.round(p.seconds/60)}′</td>
              {[p.x,p.y].map((v,i) => <td key={i} className="px-2 text-right">{fmt(v)} <span className="text-xs text-slate-300">#{i ? p.rankY : p.rankX}</span></td>)}
            </tr>)}
          </tbody>
        </table>
        {!results.length && <p className="p-4 text-slate-300">{t.empty}</p>}
      </div>
    </section>
    {results.length > visible && <button className={action + " mt-3"} onClick={()=>setVisible(n=>n+50)}>{t.more.replace('{n}', count(results.length - visible))}</button>}
    {showCard && <Card lang={lang} t={t} data={data} pinned={pinned} view={view} date={date} chartUrl={chartUrl} close={() => setShowCard(false)} />}
  </main>;
}
