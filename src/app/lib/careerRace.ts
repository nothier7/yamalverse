import type { SiteLanguage } from './siteLanguages';
import type { MatchLogRow } from './queries/getMatchLog';

export type Game = Pick<MatchLogRow,'date'|'opponent'|'goals'|'assists'|'minutes'> & {
  type: 'Club' | 'International';
  id?: number;
};
export type Mode = 'age' | 'games';
export type Scope = 'all' | 'club' | 'international';
export type Metric = 'ga' | 'goals' | 'assists';
export type Selection = { mode: Mode; team: Scope; stat: Metric; at: number | null };
export type Rival = 'messi' | 'ronaldo';
export type Matchup = Rival | 'both';
export type Opponents =
  | { rival: Rival; archive: readonly Game[] }
  | { rival: 'both'; archive: Record<Rival, readonly Game[]> };
export type Player = 'yamal' | Rival;
const born = {yamal:'2007-07-13', messi:'1987-06-24', ronaldo:'1985-02-05'};
const day = 86_400_000;
export const ageDays = (player: Player, date:string) => (Date.parse(date)-Date.parse(born[player]))/day;
function anniversary(player:Player, years:number) {
  const date = born[player];
  return Date.UTC(Number(date.slice(0,4))+years, Number(date.slice(5,7))-1, Number(date.slice(8)));
}
export const birthday = (years:number) => (anniversary('yamal',years)-Date.parse(born.yamal))/day;

// Half-birthdays need not be the same number of days after each birthday.
export function ageInMonths(player:Player, months:number) {
  const date=new Date(born[player]);
  date.setUTCMonth(date.getUTCMonth()+months);
  return ageDays(player,date.toISOString().slice(0,10));
}

// The slider is on Yamal's calendar. Leap days can fall in different years of each career.
function careerAge(player:Player, date:string) {
  const birth=born[player];
  const years=Number(date.slice(0,4))-Number(birth.slice(0,4))-(date.slice(5)<birth.slice(5)?1:0);
  const days=(Date.parse(date)-anniversary(player,years))/day;
  return {years,days};
}

function positionAt(player:Player, date:string) {
  const {years,days}=careerAge(player,date);
  return birthday(years)+days;
}

function dateAtAge(player:Player, days:number) {
  const anchor = new Date(Date.parse(born.yamal)+days*day).toISOString().slice(0,10);
  const age = careerAge('yamal',anchor);
  const target=anniversary(player,age.years)+age.days*day;
  return new Date(Math.min(target,anniversary(player,age.years+1)-day)).toISOString().slice(0,10);
}

export function ageLabel(days:number, locale:SiteLanguage='en', player:Player='yamal') {
  const date = new Date(Date.parse(born[player])+days*day).toISOString().slice(0,10);
  const {years,days:rest}=careerAge(player,date);
  if (locale === 'es') return years+' años'+(rest ? ' y '+rest+(rest===1?' día':' días') : '');
  if (locale === 'fr') return years+' ans'+(rest ? ' et '+rest+(rest===1?' jour':' jours') : '');
  if (locale === 'pt') return years+' anos'+(rest ? ' e '+rest+(rest===1?' dia':' dias') : '');
  if (locale === 'ca') return years+' anys'+(rest ? ' i '+rest+(rest===1?' dia':' dies') : '');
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

export function careerTrack(rows:readonly Game[], player:Player, mode: Mode, team: Scope) {
  let minutes:Count=0, goals:Count=0, assists:Count=0;
  return rows.filter(m => team === 'all' || m.type.toLowerCase() === team)
    .sort((a,b)=>a.date.localeCompare(b.date))
    .map((last,index)=>{
      goals=plus(goals,last.goals);
      assists=plus(assists,last.assists);
      minutes=plus(minutes,last.minutes);
      const age=ageDays(player,last.date);
      const games=index+1;
      return {last, age, games, at:mode==='age'?positionAt(player,last.date):games, goals, assists, ga:plus(goals,assists), minutes};
    });
}
export type Track = ReturnType<typeof careerTrack>;

export function buildMatchup(yamal:readonly Game[], opponents:Opponents, mode:Mode, team:Scope) {
  function prepare(player:Player, games:readonly Game[]) {
    const points=careerTrack(games,player,mode,team);
    // A team filter changes the number of appearances, not the period covered by the archive.
    const through=mode==='age'?Math.max(0,...games.map(m=>positionAt(player,m.date))):points.length;
    return {player,points,through};
  }
  const first=prepare('yamal',yamal);
  const rivals=opponents.rival==='both'
    ? [prepare('messi',opponents.archive.messi),prepare('ronaldo',opponents.archive.ronaldo)]
    : [prepare(opponents.rival,opponents.archive)];
  const max=Math.min(first.through,...rivals.map(r=>r.through));
  const min=Math.min(max,mode==='age'?birthday(15):1);
  const series=[first,...rivals].map(({player,points})=>({player,points:points.filter(p=>p.at<=max)}));
  return {
    mode, team, rival:opponents.rival, min, max, limited:max<first.through, series,
    limitedBy:rivals.filter(r=>r.through===max && max<first.through).map(r=>r.player),
  };
}
export type Race = ReturnType<typeof buildMatchup>;

export function buildRace(yamal:readonly Game[], archive:readonly Game[], mode:Mode, team:Scope, rival:Rival) {
  const race=buildMatchup(yamal,{rival,archive},mode,team);
  return {...race,rival,yamal:race.series[0].points,other:race.series[1].points};
}

function lineAt(points: Track, at:number, mode:Mode, player:Player, months?:number) {
  const limit=months===undefined ? undefined : ageInMonths(player,months);
  const point=points.findLast(p=>limit===undefined ? p.at<=at : p.age<=limit);
  const date=limit!==undefined ? new Date(Date.parse(born[player])+limit*day).toISOString().slice(0,10)
    : mode==='age' ? dateAtAge(player,at) : point?.last.date;
  const age=date ? ageDays(player,date) : undefined;
  const line=point ?? {last:null,games:0,minutes:0,goals:0,assists:0,ga:0};
  return {...line,date,age};
}

export function compareMonth(race: Race, months:number) {
  const at=ageInMonths('yamal',months);
  return race.series.map(({player,points})=>({player,line:lineAt(points,at,'age',player,months)}));
}

export function compareAt(race: Race, position:number | null) {
  const at=Math.max(race.min,Math.min(race.max,position??race.max));
  const entries=race.series.map(({player,points})=>({player,points,line:lineAt(points,at,race.mode,player)}));
  return {at,entries,yamal:entries[0].line,other:entries[1].line};
}
export type Score = ReturnType<typeof compareAt>;
