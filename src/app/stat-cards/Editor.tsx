'use client';

import { Check, Link2 } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { shareUrl, track } from '../lib/engagement';
import { FORMATS } from '../lib/matchCardFormat';
import { localizedPath, type SiteLanguage } from '../lib/siteLanguages';
import { formats, styles, studioImage, studioQuery, type Metric, type Selection } from '../lib/studio';
import { cardText, gameHref } from '../localizedGames/matchText';
import { PreviewImage } from '../matches/ShareMatch';
import { text } from './labels';

type Props = {
  id: number;
  matches: { id: number; label: string }[];
  locale: SiteLanguage;
  title: string;
  options: Metric[];
  initial: Selection;
};

const select = 'w-full min-w-0 min-h-11 rounded-lg border border-slate-600 bg-[#121d33] px-2 text-sm text-white hover:border-indigo-300';
const choice = 'flex min-h-11 min-w-0 flex-wrap items-center justify-center gap-1.5 rounded-lg px-1 text-sm text-slate-300 hover:bg-white/10 aria-pressed:bg-slate-700 aria-pressed:text-white';
const segment = 'mt-2 grid grid-cols-3 gap-1 rounded-xl bg-slate-950/70 p-1';
const swatch = { paper: 'bg-[#f6f8fc]', ink: 'bg-[#0e1729]', club: 'bg-[#142778]' };

export default function Editor({ id, matches, locale, title, options, initial }: Props) {
  const t = text[locale];
  const [design, setDesign] = useState(initial);
  const [copy, setCopy] = useState<'idle' | 'copied' | 'manual'>('idle');
  const [changing, startTransition] = useTransition();
  const router = useRouter();
  const path = localizedPath('/stat-cards', locale)!;
  const image = studioImage(id, locale, design, design.format);
  const link = shareUrl(path, studioQuery(id, design));
  const metrics = design.stats.map(key => options.find(m => m.key === key)!);
  const alt = [title, ...metrics.map(m => m.label + ': ' + m.value)].join(' · ');

  function update(change: Partial<Selection>) {
    const next = { ...design, ...change };
    setDesign(next);
    setCopy('idle');
    window.history.replaceState(null, '', path + '?' + studioQuery(id, next));
    track('filter');
  }

  function changeMetric(index: number, value: string) {
    const selected = options.find(m => m.key === value);
    if (!selected) return;
    const stats = design.stats.slice();
    const existing = stats.indexOf(selected.key);
    if (existing !== -1) stats[existing] = stats[index];
    stats[index] = selected.key;
    update({ stats });
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(link);
      setCopy('copied');
      track('copy_link');
    } catch {
      setCopy('manual');
    }
  }

  return <div className="mt-6 grid min-w-0 items-start gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] md:gap-x-8 md:grid-rows-[auto_1fr]">
    <fieldset disabled={changing} className="grid min-w-0 gap-5 text-sm font-semibold">
      <label className="min-w-0">{t.match}
        <select className={'mt-2 ' + select} value={id} onChange={event => {
          const next = Number(event.target.value);
          startTransition(() => router.replace(path + '?' + studioQuery(next, design), { scroll: false }));
          track('filter');
        }}>
          {matches.map(game => <option key={game.id} value={game.id}>{game.label}</option>)}
        </select>
      </label>
      <fieldset className="min-w-0">
        <legend>{t.metrics}</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {metrics.map((metric, index) =>
            <select className={select} key={index} value={metric.key} aria-label={t.metrics + ' ' + (index + 1)}
              onChange={event => changeMetric(index, event.target.value)}>
              {options.map(m => <option key={m.key} value={m.key}>{m.label} · {m.value}</option>)}
            </select>)}
        </div>
      </fieldset>
      <fieldset className="min-w-0">
        <legend>{t.theme}</legend>
        <div className={segment}>
          {styles.map(style => <button key={style} type="button" aria-pressed={style === design.style}
            className={choice} onClick={() => update({ style })}>
            <span className={'size-3 rounded-full border border-white/50 ' + swatch[style]} />{t[style]}
          </button>)}
        </div>
      </fieldset>
      <fieldset className="min-w-0">
        <legend>{t.format}</legend>
        <div className={segment}>
          {formats.map(format => <button key={format} type="button" aria-pressed={format === design.format}
            className={choice} onClick={() => update({ format })}>
            <span className="h-4 rounded-[2px] border border-current"
              style={{ aspectRatio: FORMATS[format].width / FORMATS[format].height }} />
            {FORMATS[format][locale]}
          </button>)}
        </div>
      </fieldset>
    </fieldset>
    <div className="order-last text-sm md:order-none md:col-start-1">
      <p className="mb-2 leading-6 text-slate-300">{t.note}</p>
      <div className="flex flex-wrap gap-x-5 text-indigo-200">
        <Link className="py-2 hover:underline" href={gameHref(id, locale)}>{cardText[locale].details} →</Link>
        <Link className="py-2 hover:underline" href={localizedPath('/calendar', locale)!}>{t.calendar} →</Link>
      </div>
    </div>
    <div className="min-w-0 md:col-start-2 md:row-span-2 md:row-start-1" aria-busy={changing}>
      <fieldset className="min-w-0 disabled:opacity-50" disabled={changing} inert={changing}>
        <PreviewImage key={image} id={id} locale={locale} size={design.format} imagePath={image} alt={alt} />
        <button type="button" className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg text-sm font-semibold text-indigo-200 hover:bg-white/10"
          onClick={copyLink}>
          {copy === 'copied' ? <Check size={16} /> : <Link2 size={16} />}
          <span role="status">{copy === 'copied' ? t.copied : t.link}</span>
        </button>
        {copy === 'manual' && <input className={select} readOnly aria-label={t.link} value={link} onFocus={e => e.target.select()} />}
      </fieldset>
    </div>
  </div>;
}
