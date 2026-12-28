import Link from 'next/link';
import { filterLink } from './filterLink';
import { chanceCreationPath, type ChanceCreationReport } from '../lib/chanceCreation';
import { teamName } from '../lib/footballNames';
import type { SiteLanguage } from '../lib/siteLanguages';
import { gameDate, gameHref } from '../localizedGames/matchText';
import { assistFlow, flowColors } from './assistFlow';
import { assistLabels } from './assistLabels';
import { chanceLabels } from './labels';

export default function AssistAnatomy({ report, locale }: { report: ChanceCreationReport; locale: SiteLanguage }) {
  const { anatomy, filters } = report;
  if (!anatomy) return null;
  const { events, selected, classified, counts } = anatomy;
  const a = assistLabels[locale], t = chanceLabels[locale];
  if (!events.length) return <p role="status" className="mt-6 text-sm text-slate-300">{a.empty}</p>;
  const { left, right, ribbons } = assistFlow(anatomy, filters);
  const { pass, finish } = filters;
  const narrowed = !!(pass || finish);
  const clear = chanceCreationPath(locale, { ...filters, pass: undefined, finish: undefined });
  const control = 'absolute grid h-11 w-full -translate-y-1/2 content-center gap-0.5 text-xs leading-tight text-slate-300 hover:text-white focus-visible:outline-2 aria-current:text-white sm:text-sm';
  return <div className="mt-5 border-t border-white/15 pt-4">
    <div className="grid gap-x-7 gap-y-4 lg:grid-cols-[minmax(0,1fr)_17rem]">
      <section>
        <div className="flex items-center justify-between text-sm font-semibold text-slate-200">
          <span>{a.delivery}</span><span>{a.strike}</span>
        </div>
        <div className="mt-2 grid h-80 grid-cols-[31%_1fr_27%] items-stretch sm:grid-cols-[9rem_1fr_8rem]">
          <div className="relative mr-2 sm:mr-4">
            {left.map(({ key, center, count }) => <Link prefetch={false} scroll={false} key={key}
              {...filterLink(chanceCreationPath(locale, { ...filters, pass: pass === key ? undefined : key }))}
              aria-current={pass === key ? 'true' : undefined}
              className={control + ' text-right'} style={{ top: center / 4 + '%' }}>
              <span className={pass === key ? 'underline underline-offset-2' : undefined}>{a[key]}</span>
              <strong className="text-base" style={{ color: flowColors[key] }}>{count}</strong>
            </Link>)}
          </div>
          <svg aria-hidden="true" viewBox="0 0 400 400" className="h-full w-full" preserveAspectRatio="none">
            {ribbons.map(r => <path key={r.from + r.to} fill={flowColors[r.from]}
              fillOpacity={r.active ? 0.78 : 0.09} d={r.path} stroke="#0b1330" strokeWidth="0.7" />)}
            {left.map(r => <rect key={r.key} y={r.top} width="6" height={r.height} fill={flowColors[r.key]} />)}
            {right.map(r => <rect key={r.key} x="394" y={r.top} width="6" height={r.height} fill="#cddbf5" />)}
          </svg>
          <div className="relative ml-2 sm:ml-4">
            {right.map(({ key, center, count }) => <Link prefetch={false} scroll={false} key={key}
              {...filterLink(chanceCreationPath(locale, { ...filters, finish: finish === key ? undefined : key }))}
              aria-current={finish === key ? 'true' : undefined} className={control} style={{ top: center / 4 + '%' }}>
              <span className={finish === key ? 'underline underline-offset-2' : undefined}>{a[key]}</span>
              <strong className="text-base text-white">{count}</strong>
            </Link>)}
          </div>
        </div>
        <p className="text-xs leading-relaxed text-slate-300">{a.note}</p>
      </section>
      <div className="border-t border-white/15 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
        <div aria-live="polite">
          <p className="text-sm font-medium text-slate-200">{[pass && a[pass], finish && a[finish]].filter(Boolean).join(' → ') || a.assists}</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight text-teal-200">{selected.length}
            {narrowed && <span className="text-xl text-slate-400"> / {events.length}</span>}</p>
          {selected.length > 0 && <p className="mt-2 text-xs text-slate-300">{a.documented}: {classified}/{selected.length}</p>}
        </div>
        {narrowed && <Link prefetch={false} scroll={false} className="inline-block py-3 text-sm text-teal-200 hover:underline" {...filterLink(clear)}>{a.clear} ↗</Link>}
        <h3 className="mt-4 text-sm font-semibold">{a.situation}</h3>
        <dl className="mt-2 text-sm">
          {counts.filter(r => r.count > 0).map(r => <div key={r.phase} className="flex justify-between gap-2 border-t border-white/10 py-2">
            <dt className="text-slate-300">{a[r.phase]}</dt><dd className="font-semibold">{r.count}</dd></div>)}
        </dl>
        <p className="mt-2 text-xs leading-relaxed text-slate-400">{a.context}</p>
      </div>
    </div>
    <h3 className="mt-6 text-lg font-semibold">{t.evidence}</h3>
    {!selected.length && <p className="mt-2 text-sm text-slate-300">{a.empty}</p>}
    <ol className="mt-2 max-h-[30rem] overflow-y-auto">
      {selected.map(s => <li key={s.key} className="grid gap-1 border-t border-white/10 py-3 pr-2 text-sm sm:grid-cols-[1.2fr_1fr_1.2fr_1fr] sm:gap-3">
        <Link prefetch={false} href={gameHref(s.match, locale)} className="text-teal-200 hover:underline">
          {teamName(s.opponent, locale)} ↗<time dateTime={s.date} className="ml-2 text-xs text-slate-400 sm:ml-0 sm:block">{gameDate(s.date, locale, true)}</time>
        </Link>
        <span>{s.minute} · {s.name}</span>
        <div><span style={{ color: flowColors[s.pass] }}>{a[s.pass]}</span> → {a[s.finish]}
          <span className="ml-2 text-xs text-slate-400 sm:ml-0 sm:block">{a[s.phase]}</span>
        </div>
        <a className="text-sm text-slate-300 hover:underline sm:text-right" href={s.reference ?? s.sourceUrl}>
          {s.publisher ?? s.source} ↗
        </a>
      </li>)}
    </ol>
  </div>;
}
