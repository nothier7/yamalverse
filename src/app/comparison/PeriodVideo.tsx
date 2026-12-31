'use client';

import { useMemo, useState } from 'react';
import { LockKeyhole } from 'lucide-react';
import Link from 'next/link';
import { defaultPeriodPace, periodFilm, type PeriodPace, type PeriodRace } from '../lib/periodRace';
import type { SiteLanguage } from '../lib/siteLanguages';
import { authorizeExport, useAccount } from '../studio/member';
import { VideoDialog } from './RaceVideo';
import { Duration, TimingChoice } from './Timing';

const timing={en:'Timing',es:'Duración',fr:'Durée',pt:'Duração',ca:'Durada'};
const interval={en:'Interval',es:'Intervalo',fr:'Intervalle',pt:'Intervalo',ca:'Interval'};
const steps={en:'steps',es:'pasos',fr:'étapes',pt:'etapas',ca:'passos'};

export default function PeriodVideo({race,locale,slug,close}:{
  race:PeriodRace;locale:SiteLanguage;slug:string;close:()=>void;
}) {
  const [editing,setEditing]=useState(false);
  const {account}=useAccount(editing);
  const member=editing && account.kind==='member' && account.pro ? account.id : null;
  const [settings,setSettings]=useState<{id:string;pace:PeriodPace}>();
  const pace=member && settings?.id===member ? settings.pace : defaultPeriodPace;
  const film=useMemo(()=>periodFilm(race,pace),[race,pace]);
  const last=film.stops[film.stops.length-1];
  const label=[race.title,race.subtitle,last.label].join(' · ');
  const finalResult=last.rows.map(r=>r.name+': '+(r.value??'—')).join(', ');
  return <VideoDialog key={pace.seconds+':'+pace.stride} {...{film,locale,slug,label,finalResult,close}}
    authorize={member && film.custom ? signal=>authorizeExport(member,signal) : undefined}>
    <div className="flex min-h-10 items-center justify-between gap-2 text-sm">
      {member ? <div className="grid w-full grid-cols-2 gap-3 pt-2">
          {race.stops.length>2 && <TimingChoice label={interval[locale]} value={pace.stride}
            suffix={steps[locale]} options={race.stops.length>3?['auto',2,3]:['auto',2]}
            onChange={stride=>setSettings({id:member,pace:{...pace,stride}})}/>}
          <Duration label={timing[locale]} value={pace.seconds}
            onChange={seconds=>setSettings({id:member,pace:{...pace,seconds}})}/>
        </div>
        : editing ? <Link prefetch={false} className="py-2 text-amber-200 underline" href="/studio">Creator Pro · {timing[locale]} ↗</Link>
        : <button type="button" className="flex items-center gap-2 py-2 text-amber-200" onClick={()=>setEditing(true)}>
          <LockKeyhole size={14}/>{timing[locale]} · Creator Pro
        </button>}
    </div>
  </VideoDialog>;
}
