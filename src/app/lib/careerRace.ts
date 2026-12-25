import type { Locale } from './locale';
import type { MatchLogRow } from './queries/getMatchLog';

export type Game = Pick<MatchLogRow,'date'|'opponent'|'goals'|'assists'|'minutes'> & {
  type: 'Club' | 'International';
  id?: number;
};
export type Mode = 'age' | 'games';
export type Scope = 'all' | 'club' | 'international';
export type Metric = 'ga' | 'goals' | 'assists';
export type Selection = { mode: Mode; team: Scope; stat: Metric; at: number | null };
export type Player = 'yamal' | 'messi';
const born = {yamal:'2007-07-13', messi:'1987-06-24'};
const day = 86_400_000;
export const ageDays = (player: Player, date:string) => (Date.parse(date)-Date.parse(born[player]))/day;
export const birthday = (years:number) => ageDays('yamal', (2007+years)+'-07-13');

function dateAtAge(player:Player, days:number) {
  return new Date(Date.parse(born[player]) + days * day).toISOString().slice(0,10);
}

export function ageLabel(days:number, locale:Locale='en') {
  const date = dateAtAge('yamal',days);
  const years = Number(date.slice(0,4))-2007-(date.slice(5)<'07-13'?1:0);
  const rest = days - birthday(years);
  if (locale === 'es') return years+' años'+(rest ? ' y '+rest+(rest===1?' día':' días') : '');
  return years+'y '+rest+'d';
}

export function readSelection(params: URLSearchParams): Selection {
  const team = params.get('team');
  const stat = params.get('stat');
  const at = params.get('at');
  return {
    mode: params.get('mode') === 'games' ? 'games' : 'age',
    team: team === 'club' || team === 'international' ? team : 'all',
    stat: stat === 'goals' || stat === 'assists' ? stat : 'ga',
    at: at && /^[1-9]\d{0,5}$/.test(at) ? Number(at) : null,
  };
}

export function selectionQuery({mode,team,stat,at}:Selection) {
  const query = new URLSearchParams({mode,team,stat});
  if (at !== null) query.set('at',String(at));
  return query;
}

type Count = number | null;
function plus(total:Count, add:Count) {
  return total === null || add === null ? null : total + add;
}
export function per90(total:Count, minutes:Count) {
  return total !== null && minutes !== null && minutes > 0 ? 90*total/minutes : null;
}

function track(rows:readonly Game[], player:Player, mode: Mode, team: Scope) {
  let minutes:Count=0, goals:Count=0, assists:Count=0;
  return rows.filter(m => team === 'all' || m.type.toLowerCase() === team)
    .sort((a,b)=>a.date.localeCompare(b.date))
    .map((last,index)=>{
      goals=plus(goals,last.goals);
      assists=plus(assists,last.assists);
      minutes=plus(minutes,last.minutes);
      const age=ageDays(player,last.date);
      const games=index+1;
      return {last, age, games, at:mode==='age'?age:games, goals, assists, ga:plus(goals,assists), minutes};
    });
}
export type Track = ReturnType<typeof track>;

export function buildRace(yamal: readonly Game[], messi: readonly Game[], mode:Mode, team:Scope) {
  const first=track(yamal,'yamal',mode,team);
  const second=track(messi,'messi',mode,team);
  const latest= Math.max(0,...yamal.map(m=>ageDays('yamal',m.date)));
  const requested = mode==='age' ? latest : first.length;
  const available = mode==='age' ? Math.max(0,...messi.map(m=>ageDays('messi',m.date))) : second.length;
  const max=Math.min(requested,available);
  const min=Math.min(max,mode==='age'?birthday(15):1);
  return {
    mode, team, min, max, limited: max<requested,
    yamal:first.filter(p=>p.at<=max), messi:second.filter(p=>p.at<=max),
  };
}
export type Race = ReturnType<typeof buildRace>;

function lineAt(points: Track, at:number, mode:Mode, player:Player) {
  const point=points.findLast(p=>p.at<=at);
  const date=mode==='age' ? dateAtAge(player,at) : point?.last.date;
  const age=mode==='age' ? at : point?.age;
  const line=point ?? {last:null,games:0,minutes:0,goals:0,assists:0,ga:0};
  return {...line,date,age};
}

export function compareAt(race: Race, position:number | null) {
  const at=Math.max(race.min,Math.min(race.max,position??race.max));
  return {
    at, yamal:lineAt(race.yamal,at,race.mode,'yamal'),
    messi:lineAt(race.messi,at,race.mode,'messi'),
  };
}
export type Score = ReturnType<typeof compareAt>;
