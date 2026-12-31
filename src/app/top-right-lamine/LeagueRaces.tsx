'use client';

import { ChartBarDecreasing, ChevronDown } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { TopRightCopy } from '../lib/topRightCopy';

const Controls = dynamic(() => import('./LeagueRaceControls'));
const titles = {
  en: 'Monthly leaders', es: 'Líderes mes a mes', fr: 'Classement mois par mois',
  pt: 'Líderes mês a mês', ca: 'Líders mes a mes',
};

export default function LeagueRaces({ lang, t }: { lang: SiteLanguage; t: TopRightCopy }) {
  // The monthly projection is independent of the live scatter and radar cohorts.
  const [visible, setVisible] = useState(false);
  return <details className="group mb-4 border-y border-white/10" onToggle={e => setVisible(e.currentTarget.open)}>
    <summary className="flex min-h-12 cursor-pointer list-none items-center gap-2.5 py-2 text-sm font-semibold text-teal-200 hover:text-teal-100 [&::-webkit-details-marker]:hidden">
      <ChartBarDecreasing aria-hidden size={19} className="shrink-0" />
      <span>{titles[lang]} <span className="font-normal text-slate-300">· {t.shortLeagues}</span></span>
      <ChevronDown aria-hidden size={16} className="ml-auto shrink-0 group-open:rotate-180" />
    </summary>
    {visible && <Controls lang={lang} t={t} />}
  </details>;
}
