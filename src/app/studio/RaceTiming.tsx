import { LockKeyhole } from 'lucide-react';
import { Duration, TimingChoice } from '../comparison/Timing';
import { autoPacing, type Pacing } from '../lib/barRace';
import { gameStride } from '../lib/raceMotion';
import type { StudioView } from '../lib/creatorStudio';

export default function RaceTiming({view,pace,change}:{
  view:StudioView;pace:Pacing;change?: (pace:Pacing)=>void;
}) {
  const {film,selected}=view;
  const games=film.mode==='games';
  const step=games ? (pace.games==='auto'?gameStride(selected.at):pace.games)
    : (pace.months==='auto'?6:pace.months);
  return <fieldset className="mt-4 grid min-w-0 gap-3 border-t border-white/10 pt-4">
    <legend className="sr-only">Race timing</legend>
    <div className="flex items-center justify-between gap-3 text-sm font-semibold">
      <span>Race timing</span>
      <span className="inline-flex items-center gap-1.5 text-xs text-amber-200">
        {!change && <LockKeyhole size={13}/>}Creator Pro
      </span>
    </div>
    {change && <>
      {games ? <TimingChoice label="Advance by" value={pace.games} suffix="games"
        options={['auto',5,10,20,25]} onChange={games=>change({...pace,games})}/>
        : <TimingChoice label="Advance by" value={pace.months} suffix="months"
          options={['auto',3,6,12]} onChange={months=>change({...pace,months})}/>}
      <Duration label="Video length" value={pace.seconds} onChange={seconds=>change({...pace,seconds})}/>
    </>}
    <div className="flex items-center justify-between gap-2 text-xs leading-5 text-slate-300">
      <span aria-live="polite">
        {film.stops.length===1 ? 'Single frame' : (step===1?'Every game':'Every '+step+(games?' games':' months'))+
          ' · '+film.stops.length+' stops'} · {film.duration}s
      </span>
      {change && film.custom && <button type="button" className="py-1 text-sky-200 hover:underline"
        onClick={()=>change(autoPacing)}>Reset timing</button>}
    </div>
    {!change && <p className="text-xs text-slate-300">Customize the interval and video length with Pro.</p>}
  </fieldset>;
}
