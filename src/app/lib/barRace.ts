import { ageInMonths, compareAt, compareMonth, type Metric, type Race } from './careerRace.ts';
import { gameCheckpoints, raceMotion, sampleMotion } from './raceMotion.ts';

export type Pacing = {
  games: 'auto'|5|10|20|25;
  months: 'auto'|3|6|12;
  seconds: 'auto'|15|20|30|45|60;
};
export const autoPacing:Pacing = {games:'auto',months:'auto',seconds:'auto'};

function checkpoints(race:Race,end:number,pace:Pacing): {at:number;months?:number}[] {
  if (race.mode==='games') {
    return gameCheckpoints(end,pace.games==='auto'?undefined:pace.games).map(at=>({at}));
  }
  const start=Math.max(race.min, Math.min(end,...race.series.map(s=>s.points[0]?.at ?? end)));
  const stops:{at:number;months?:number}[]=[{at:start}];
  const step=pace.months==='auto'?6:pace.months;
  // Keep the comparison's exact day as the last stop. Don't introduce an
  // anniversary immediately beside it where calendar-month lengths diverge.
  for (let months=15*12; ageInMonths('yamal',months)<end-4; months+=step) {
    const at=ageInMonths('yamal',months);
    if (at>start+4) stops.push({at,months});
  }
  if (end>start) stops.push({at:end});
  return stops;
}

export function barRace({race,stat,at,pace=autoPacing}: {race: Race; stat: Metric; at: number; pace?:Pacing}) {
  const end=compareAt(race,at).at;
  const points=checkpoints(race,end,pace);
  const stops=points.map(({at,months})=>{
    const entries=months===undefined ? compareAt(race,at).entries : compareMonth(race,months);
    const rows=entries.map(({player,line})=>({player,games:line.games,age:line.age,date:line.date,value:line[stat]}));
    return {at,rows};
  });
  const seconds=pace.seconds==='auto'?undefined:pace.seconds;
  const custom=seconds!==undefined || (race.mode==='age'?pace.months:pace.games)!=='auto';
  return {kind:'career' as const, ...raceMotion(stops,seconds), custom,
    milestones:new Map(points.map(p=>[p.at,p.months])),
    mode:race.mode,team:race.team,rival:race.rival,stat};
}

export type BarRace = ReturnType<typeof barRace>;
export const raceFrame=(film:BarRace,seconds:number)=>sampleMotion(film,seconds);
