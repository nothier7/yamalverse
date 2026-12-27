import { compareAt, type Metric, type Player, type Race } from './careerRace.ts';

type Row = { player: Player; games: number; age?: number; value: number | null; rank: number | null; width: number; slot: number };

export function barRace({race,stat,at}: {race: Race; stat: Metric; at: number}) {
  const end = compareAt(race, at).at;
  const firstScore = Math.min(end, ...race.series.map(s => s.points.find(p => (p[stat] ?? 0) > 0)?.at ?? end));
  const start = race.mode === 'age' ? Math.max(race.min, firstScore - 10) : race.min;
  const order = new Map(race.series.map(({player},slot)=>[player,slot]));
  const stops = Array.from({length:end-start+1}, (_, i) => {
    const at = start+i;
    const {entries} = compareAt(race,at);
    const values = entries.map(({player,line})=>({player, games:line.games, age:line.age, value:line[stat]}));
    // Retain the previous order at a tie: equalising isn't overtaking.
    values.sort((a,b)=>(b.value ?? -1)-(a.value ?? -1) || (order.get(a.player) ?? 0)-(order.get(b.player) ?? 0));
    const scale = Math.max(4,values[0]?.value ?? 0);
    const rows: Row[] = values.map((entry,slot)=>{
      order.set(entry.player,slot);
      const rank = entry.value === null ? null : values.findIndex(v=>v.value===entry.value)+1;
      return {...entry,rank,slot,width:(entry.value ?? 0)/scale};
    });
    return {at,rows};
  });
  const span = (end-start)/(race.mode==='age'?7:1);
  const travel = Math.min(16, Math.max(2, span*0.085));
  return {stops,travel,duration:travel+2,mode:race.mode,team:race.team,rival:race.rival,stat};
}

export type BarRace = ReturnType<typeof barRace>;

// Sample the previous 340 ms rather than mutating animation state. Scrubbing,
// slow encoders and live playback all show the same positions at a given time.
export function raceFrame(film: BarRace, seconds: number) {
  const {stops,travel} = film;
  const progress = Math.max(0, Math.min(1,seconds/travel));
  const position = (time:number)=> Math.floor(Math.max(0,Math.min(1,time/travel))*(stops.length-1));
  const current = stops[position(seconds)];
  const rows = current.rows.map(row=>{
    if (row.value === null || seconds >= travel+0.34) return row;
    let slot = 0, width = 0;
    const segments = 16;
    for (let i=0;i<segments;i++) {
      const u = (i+0.5)/segments;
      const previous = stops[position(seconds-0.34*u)].rows.find(r=>r.player===row.player);
      const weight = (1-Math.cos(2*Math.PI*u))/segments;
      slot += (previous ?? row).slot*weight;
      width += (previous ?? row).width*weight;
    }
    return {...row,slot,width:Math.min(1,width)};
  });
  return {at:current.at,progress,rows};
}
