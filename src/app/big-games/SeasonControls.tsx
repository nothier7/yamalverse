'use client';

import Form from 'next/form';
import dynamic from 'next/dynamic';
import { Share2 } from 'lucide-react';
import { useState } from 'react';
import type { BigGameSeasons } from '../lib/bigGameSeasons';
import { bigGamesPath } from '../lib/bigGames';
import { track } from '../lib/engagement';
import type { SiteLanguage } from '../lib/siteLanguages';
import { seasonText, type SeasonPresentation } from './seasonText';

const SeasonCard = dynamic(() => import('./SeasonCard'));
type Picker = Pick<BigGameSeasons, 'seasons' | 'filters' | 'sample'> & { first: string; second: string; locale: SiteLanguage };

export function SeasonPicker({ locale, seasons, first, second, filters, sample }: Picker) {
  const t = seasonText[locale];
  return <Form action={bigGamesPath(locale)} prefetch={false} scroll={false} aria-label={t.title}
    className="grid grid-cols-2 gap-2 md:grid-cols-[1fr_1fr_2fr]"
    onChange={event => event.currentTarget.requestSubmit()} onSubmit={() => track('compare')}>
    {filters.map(([name, value]) => <input key={name} type="hidden" name={name} value={value} />)}
    {[['season', first, second, t.first], ['against', second, first, t.second]].map(([name, value, other, label]) =>
      <select key={name} name={name} defaultValue={value} aria-label={label}
        className="min-h-11 min-w-0 cursor-pointer rounded-lg border border-white/15 bg-slate-950/60 px-2 text-sm font-medium text-white scheme-dark focus-visible:outline-2 focus-visible:outline-indigo-300">
        {seasons.map(season => <option key={season} value={season} disabled={season === other}>{season}</option>)}
      </select>)}
    <div className="col-span-2 grid grid-cols-2 gap-1 rounded-lg bg-slate-950/60 p-1 md:col-span-1">
      {(['equal', 'all'] as const).map(value => <label key={value}>
        <input className="peer sr-only" type="radio" name="sample" value={value} defaultChecked={sample === value} />
        <span className="flex min-h-10 cursor-pointer items-center justify-center rounded-md px-1 text-center text-xs font-medium text-slate-200 peer-checked:bg-indigo-200 peer-checked:text-slate-950 peer-focus-visible:outline-2 peer-focus-visible:outline-indigo-300 sm:text-sm">{t[value]}</span>
      </label>)}
    </div>
    <noscript><button type="submit">{t.title}</button></noscript>
  </Form>;
}

export function ShareSeasons({ panel, locale, url }: { panel: SeasonPresentation; locale: SiteLanguage; url: string }) {
  const [open, setOpen] = useState(false);
  return <>
    <button type="button" aria-haspopup="dialog" onClick={() => setOpen(true)}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 text-sm font-semibold hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-300">
      <Share2 className="size-4" aria-hidden="true" />{seasonText[locale].share}
    </button>
    {open && <SeasonCard panel={panel} locale={locale} url={url} close={() => setOpen(false)} />}
  </>;
}
