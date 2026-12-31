import { raceMotion } from './raceMotion.ts';
import type { Pacing } from './barRace.ts';

export type PeriodEntry = {
  id:string; name:string; color:string; context:string;
  value:number|null; crest?:string; previous?:number|null;
};
export type PeriodStop = {label:string;rows:PeriodEntry[]};
export type PeriodRace = {
  kind:'season'|'league'; title:string; subtitle:string; unit?:string; stops:PeriodStop[];
};

export type PeriodPace={seconds:Pacing['seconds']; stride:'auto'|2|3};
export const defaultPeriodPace:PeriodPace={seconds:'auto',stride:'auto'};

export function periodFilm(race:PeriodRace,{seconds,stride}:PeriodPace=defaultPeriodPace) {
  const step=stride==='auto'?1:stride;
  const stops=race.stops.flatMap(({rows,label},at)=>{
    if(at%step!==0 && at!==race.stops.length-1) return [];
    // A top-five entrant may not have a known score at the previous displayed
    // checkpoint. Never show a one-month gain for a multi-month interval.
    const adjacent=at===0 || (at-1)%step===0;
    return [{at,label,rows:rows.map(entry=>({...entry,player:entry.id,
      previous:adjacent?entry.previous:undefined}))}];
  });
  return {
    kind:race.kind, title:race.title, subtitle:race.subtitle, unit:race.unit,
    custom:seconds!=='auto' || stride!=='auto',
    ...raceMotion(stops,seconds==='auto'?undefined:seconds,{fromZero:race.kind==='league'}),
  };
}

export type PeriodFilm = ReturnType<typeof periodFilm>;
