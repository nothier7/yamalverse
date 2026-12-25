'use client';

import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { shareUrl, track } from '../lib/engagement';
import { Check, ChevronDown, ChartScatter, ImageDown, Link2, Pin, Radar as RadarIcon, Search, X } from 'lucide-react';
import {
  comparePlayers, competitions, floors, inGroup, radarProfile, readView, seasons, viewQuery, yamalId,
  type Point, type View, type Snapshot,
} from '../lib/topRight';
import Plot, { blue, gold } from './Plot';
import Radar from './Radar';

const Card = dynamic(() => import('./Card'));
const action = 'inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-white/15 px-3 py-2 text-sm font-semibold text-slate-100 hover:bg-white/10';
const toggle = 'flex min-h-9 items-center justify-center gap-1 rounded-md px-2 text-xs sm:gap-2 sm:px-3 sm:text-sm font-medium text-slate-300 transition-colors aria-pressed:bg-[#33416c] aria-pressed:text-white';
const normalize = (s: string) => s.normalize('NFD').replace(/\p{Mark}/gu,'').toLowerCase();

function Choice({label,value,items,onChange}: {
  label: string; value: string; items: [string,string][]; onChange:(v:string)=>void;
}) {
  return <label className="relative block text-xs text-slate-300">{label}
    <select value={value} className="mt-1 block min-h-10 w-full appearance-none truncate rounded-lg border border-white/15 bg-[#171e40] pl-2.5 pr-7 text-sm font-medium text-white hover:border-indigo-300 sm:pl-3"
      onChange={e => onChange(e.target.value)}>
      {items.map(([k,v]) => <option key={k} value={k}>{v}</option>)}
    </select>
    <ChevronDown aria-hidden size={15} className="pointer-events-none absolute bottom-3 right-2"/>
  </label>;
}

export default function Explorer({snapshot, initialView}: {snapshot: Snapshot; initialView: View}) {
  const { players, cutoff } = snapshot;
  const router = useRouter();
  const search = useSearchParams();
  const view = useMemo(() => {
    const live = readView(new URLSearchParams(search.toString()));
    return live.season === initialView.season && live.league === initialView.league ? live : initialView;
  }, [search, initialView]);
  const [hover,setHover] = useState<Point>();
  const [query,setQuery] = useState('');
  const [order,setOrder] = useState<'both'|'x'|'y'>('both');
  const [visible,setVisible] = useState(25);
  const [copy,setCopy] = useState<'ok'|'failed'>();
  const [showCard,setShowCard] = useState(false);
  const [pending,start] = useTransition();
  const [width,setWidth] = useState(620);
  const chart = useRef<HTMLDivElement>(null);
  const data = useMemo(() => comparePlayers(players,yamalId,view),[players,view]);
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
  const date = new Date(cutoff + 'T00:00:00Z').toLocaleDateString('en-GB',{timeZone:'UTC',day:'numeric',month:'short',year:'numeric'});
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
      start(() => router.push('/top-right-lamine?' + viewQuery(next),{scroll:false}));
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
      await navigator.clipboard.writeText(shareUrl('/top-right-lamine', viewQuery(view)));
      track('copy_link');
      setCopy('ok');
    } catch { setCopy('failed'); }
  }

  const profile = radar && focus ? radarProfile(rows,focus,view.totals) : [];
  const other = radar && pinned ? radarProfile(rows,pinned,view.totals) : [];
  const insight = !ahead.length ? 'No player beats Yamal on both axes.' :
    ahead.length === 1 ? 'Only '+ahead[0].name+' beats Yamal on both axes.' :
    ahead.length+' players beat Yamal on both axes.';

  return <main className="mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 sm:pt-9">
    <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Top Right Lamine</h1>
        <p className="mt-1.5 text-sm text-slate-300">{view.league === 'La Liga' ? 'La Liga' : 'Europe’s top five leagues'} · {date}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={action} onClick={copyLink}>
          {copy === 'ok' ? <Check size={16}/> : <Link2 size={16}/>}
          {copy === 'ok' ? 'Copied' : copy === 'failed' ? 'Copy address manually' : 'Copy link'}
        </button>
        <button type="button" className="flex min-h-10 items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-semibold hover:bg-indigo-400"
          disabled={pending || !focus} onClick={() => start(()=>setShowCard(true))}><ImageDown size={17}/>Share chart</button>
      </div>
    </header>
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#0d1332]" aria-busy={pending}>
      <div className="flex flex-wrap items-center justify-between gap-1 border-b border-white/10 px-3 py-3 sm:px-5">
        <div className="flex rounded-lg bg-[#080f29] p-1">
          <button type="button" className={toggle} aria-pressed={!radar} onClick={()=>update({chart:'scatter'})}><ChartScatter size={16} className="hidden min-[400px]:block"/>Scatter</button>
          <button type="button" className={toggle} aria-pressed={radar} onClick={()=>update({chart:'radar'})}><RadarIcon size={16} className="hidden min-[400px]:block"/>Radar</button>
        </div>
        <div className="flex gap-1 rounded-lg bg-[#080f29] p-1">
          <button type="button" className={toggle} aria-pressed={!view.totals} onClick={()=>update({totals:false})}>Per 90</button>
          <button type="button" className={toggle} aria-pressed={view.totals} onClick={()=>update({totals:true})}>Totals</button>
        </div>
      </div>
      <fieldset disabled={pending} className={`grid grid-cols-2 gap-3 p-3 sm:px-5 sm:pt-4 ${radar ? 'sm:grid-cols-4' : 'md:grid-cols-[1fr_1.3fr_1.2fr_1fr_1.8fr]'}`}>
        <Choice label="Season" value={view.season} items={Object.entries(seasons).reverse()} onChange={v=>select('season',v)}/>
        <Choice label="Competition" value={view.league} items={competitions.map(c=>[c,c])} onChange={v=>select('league',v)}/>
        <Choice label="Players" value={view.attackers?'attackers':'outfield'} items={[['outfield','All outfield'],['attackers','Attackers']]} onChange={v=>select('group',v)}/>
        <Choice label="Minutes" value={String(view.minutes)} items={floors.map(n=>[String(n),n+'+ min'])} onChange={v=>select('minutes',v)}/>
        {!radar && <div className="col-span-2 md:col-span-1"><Choice label="Metrics" value={view.pair}
          items={[['dribbles','Dribbles vs chances'],['shots','Shots vs chances'],['goals','Goals vs assists'],['progression','Progressive carries vs passes']]}
          onChange={v=>select('pair',v)}/></div>}
      </fieldset>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_296px]">
        <div className="min-w-0 px-2 pb-4 sm:px-5">
          <div ref={chart}>
            {radar ? <div className="h-[min(80vw,420px)]"><Radar data={data} pinned={pinned} totals={view.totals} compact={width<520}/></div>
              : <Plot data={data} pinned={pinned} hover={hover} width={width} height={width<500?329:420} onHover={setHover} onPin={pin}/>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-2 text-xs text-slate-300">
            <span><b className="text-indigo-300">●</b> {rows.length.toLocaleString('en-US')} players</span>
            <span>┄ {radar ? '50th percentile' : 'Median'}</span>
            {radar ? <span>Outer ring: 100th</span> : data.showZone && <span className="text-[#ffda73]">▧ Top 10% on both ({data.inBox.length})</span>}
          </div>
        </div>
        <aside className="border-t border-white/10 bg-[#111937] p-5 lg:border-l lg:border-t-0">
          {focus ? <>
            <p className="flex flex-wrap items-baseline gap-2 text-xs text-slate-300">
              <span className="text-sm font-semibold text-[#ffda73]">● Lamine Yamal</span> {Math.round(focus.seconds/60)}′
            </p>
            {radar ? <div className="mt-4 text-sm tabular-nums">
              <div className="mb-1 flex justify-between text-xs text-slate-300">
                <span>{view.totals?'Totals':'Per 90'}</span><span>Yamal {pinned && '/ Peer'}</span>
              </div>
              {profile.map((a,i)=><p key={a.metric} className="flex justify-between gap-2 border-t border-white/10 py-2 text-xs">
                {a.label}<span className="font-medium text-[#ffda73]">{fmt(a.value)}
                  {pinned && <span className="text-cyan-200"> / {fmt(other[i].value)}</span>}</span>
              </p>)}
              <p className="mt-2 text-xs leading-5 text-slate-300">The radar shows the percentage of other players below each value.</p>
            </div> : <div aria-live="polite">
              <dl className="my-2 grid grid-cols-2 gap-3 lg:block">
                {[x,y].map((axis,i)=><div key={axis.title} className="py-3">
                  <dt className="text-sm text-slate-300">{axis.title}</dt>
                  <dd className="mt-1 flex flex-wrap items-baseline gap-x-3 tabular-nums">
                    <strong className="text-3xl font-semibold">{fmt(i?focus.y:focus.x)}</strong>
                    <span className="text-sm text-slate-300">#{i?focus.rankY:focus.rankX} of {rows.length}</span>
                  </dd>
                </div>)}
              </dl>
              <p className="text-sm leading-6">{insight}</p>
              <p className="mt-1 text-sm text-slate-300">{!data.showZone ? 'Zone hidden for small groups or zero cutoffs.' :
                focus.inside ? 'Yamal is in the top 10% for both.' : 'Yamal is outside the top-right box.'}</p>
            </div>}
          </> : <p>Yamal is below this cutoff. Lower the minutes to compare.</p>}
          <div className="mt-5 border-t border-white/10 pt-4 text-sm">
            {peer ? <>
              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-cyan-200">● {peer.name}</span>
                {peer === pinned && <button aria-label="Unpin player" className="p-1" onClick={() => update({pin:null})}><X size={16}/></button>}
              </div>
              <p className="mb-2 text-xs text-slate-300">{peer.team} · {Math.round(peer.seconds/60)}′</p>
              {!radar && [x,y].map((axis,i) => <p key={axis.title} className="flex justify-between gap-2 text-xs leading-6">
                {axis.label}<b>{fmt(i ? peer.y : peer.x)} (#{i ? peer.rankY : peer.rankX})</b></p>)}
            </> : <a href="#compare" className="flex gap-2 leading-relaxed text-indigo-200 hover:underline">
              <Pin size={16} className="mt-0.5 shrink-0"/>{radar?'Choose a player to overlay':'Select a dot or search for a player to compare'}
            </a>}
          </div>
        </aside>
      </div>
    </section>
    <div className="my-4 flex flex-wrap items-start justify-between gap-3 text-sm text-slate-300">
      <details className="max-w-2xl">
        <summary className="cursor-pointer font-medium text-white">How the chart works</summary>
        <p className="mt-2">Domestic league only. {snapshot.matches.toLocaleString('en-US')} finished matches through {date}. Goalkeepers and players with missing minutes are excluded ({snapshot.exclusions} missing-minute exclusions). The attackers filter includes players who started in an attacking or attacking midfield role in at least half of their starts.</p>
        <p className="mt-2">Each dot is one player. The box starts at rank {data.cutoff} on both axes (10% rounded up, ties included). Ranks use unrounded values. We hide the box for groups under 50 and zero cutoffs. Radar percentiles count strictly lower values among other players.</p>
        <p className="mt-2">All players use PitchAPI advanced minutes, which can include stoppage time. Successful dribbles are completed take-ons. Chances created include assists. Totals may differ from the separate match archive. <a href="https://pitchapi.dev/docs/metrics" className="underline">Metric definitions</a></p>
      </details>
      <a className="hover:underline" href="https://pitchapi.dev">Data: PitchAPI ↗</a>
    </div>
    <section className="mt-8 scroll-mt-20" id="compare">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold">Compare players</h2>
        <label className="flex w-full items-center gap-2 rounded-lg border border-white/15 bg-[#111937] px-3 sm:w-auto">
          <Search size={16} className="text-slate-300"/>
          <input type="search" value={query} placeholder="Search player or team" aria-label="Search player or team"
            className="w-full py-2.5 text-sm" onChange={e => { setVisible(25); setQuery(e.target.value); }}/>
        </label>
      </div>
      <div className="max-h-96 overflow-auto rounded-xl border border-white/10 bg-[#0d1332]">
        <table className="w-full text-left text-xs tabular-nums sm:text-sm">
          <caption className="sr-only">Compare {x.title} and {y.title}. Select a player to pin them to the chart.</caption>
          <thead className="sticky top-0 bg-[#20294d] text-slate-200">
            <tr>
              <th className="p-3"><button onClick={() => setOrder('both')}>Player</button></th>
              <th className="hidden p-3 sm:table-cell">Minutes</th>
              {(['x','y'] as const).map(k => <th key={k} className="w-1/4 p-2 text-right" aria-sort={order === k ? 'descending' : 'none'}>
                <button onClick={() => setOrder(k)} className="text-right">{data[k].title}{order === k && ' ↓'}</button>
              </th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-white/10">
            {results.slice(0,visible).map(p => <tr key={p.id} className="hover:bg-white/5"
              style={{color:p === focus ? gold : p === pinned ? blue : undefined}}>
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
        {!results.length && <p className="p-4 text-slate-300">No player matches this search.</p>}
      </div>
    </section>
    {results.length > visible && <button className={action + " mt-3"} onClick={()=>setVisible(n=>n+50)}>Show more · {results.length - visible} remaining</button>}
    {showCard && <Card data={data} pinned={pinned} view={view} date={date} close={() => setShowCard(false)} />}
  </main>;
}
