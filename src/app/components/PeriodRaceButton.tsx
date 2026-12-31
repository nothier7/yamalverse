'use client';

import { Play } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { track } from '../lib/engagement';
import type { PeriodRace } from '../lib/periodRace';
import type { SiteLanguage } from '../lib/siteLanguages';

const PeriodVideo = dynamic(() => import('../comparison/PeriodVideo'), { ssr: false });

export default function PeriodRaceButton({ race, slug, locale = 'en', label, className }: {
  race: PeriodRace; slug: string; locale?: SiteLanguage; label: string; className: string;
}) {
  const [open, setOpen] = useState(false);
  if (!race.stops.length) return null;
  return <>
    <button type="button" className={className} aria-haspopup="dialog" onClick={() => {
      track('preview');
      setOpen(true);
    }}>
      <Play size={15} aria-hidden fill="currentColor" />{label}
    </button>
    {open && <PeriodVideo key={slug} race={race} slug={slug} locale={locale} close={() => setOpen(false)} />}
  </>;
}
