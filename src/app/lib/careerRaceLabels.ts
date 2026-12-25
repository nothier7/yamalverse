import { ageLabel, type Matchup, type Metric, type Race, type Rival, type Scope } from './careerRace.ts';
import { dateEs, teamEs, type Locale } from './locale.ts';
import { formatMatchDate, matchHref } from './matchSummary.ts';

export const names = {
  en: {ga:'Goals + assists', goals:'Goals', assists:'Assists'},
  es: {ga:'Goles + asistencias', goals:'Goles', assists:'Asistencias'},
} satisfies Record<Locale,Record<Metric,string>>;

export const rivals = {
  messi: {first:'Lionel', name:'Messi', color:'#71d6ff'},
  ronaldo: {first:'Cristiano', name:'Ronaldo', color:'#ff8493'},
} satisfies Record<Rival,{first:string;name:string;color:string}>;

export const labels = {yamal:{first:'Lamine',name:'Yamal',color:'#ffda73'},...rivals};

export function racePath(rival:Matchup,locale:Locale) {
  return (locale==='es'?'/es':'')+'/yamal-vs-'+(rival==='both'?'messi-vs-ronaldo':rival);
}

export function teams(locale:Locale,rival:Matchup): Record<Scope,string> {
  const club=rival==='messi'?'Barcelona':locale==='es'?'Solo clubes':'Clubs only';
  return locale==='es'
    ? {all:'Club y selección', club, international:'Selecciones'}
    : {all:'Club & country', club, international:'National teams'};
}

export function cutoff(mode:Race['mode'], at:number, locale:Locale) {
  if (mode==='age') return (locale==='es'?'':'Age ')+ageLabel(at,locale);
  if (locale==='es') return at===1 ? 'Primer partido' : 'Primeros '+at+' partidos';
  return at===1 ? 'First appearance' : 'First '+at+' games';
}

const archiveNames = new Map(Object.entries({
  Azerbaijan:'Azerbaiyán', Canada:'Canadá', Finland:'Finlandia', Iran:'Irán',
  Kazakhstan:'Kazajistán', Latvia:'Letonia', Lithuania:'Lituania', Luxembourg:'Luxemburgo',
  Poland:'Polonia', Russia:'Rusia', Slovakia:'Eslovaquia', Sweden:'Suecia',
  'Partizan Belgrade':'Partizán de Belgrado',
  Alaves:'Alavés', 'Albacete Balompie':'Albacete Balompié', Algeria:'Argelia',
  'Deportivo La Coruna':'Deportivo de La Coruña', 'Dynamo Kyiv':'Dinamo de Kiev',
  'FC Basel':'Basilea', 'FC Porto':'Oporto', Gimnastic:'Gimnàstic', Greece:'Grecia',
  Hercules:'Hércules', Hungary:'Hungría', 'Inter Milan':'Inter de Milán', Japan:'Japón',
  Malaga:'Málaga', Mexico:'México', Norway:'Noruega', Peru:'Perú', Qatar:'Catar',
  'Racing Santander':'Racing de Santander', 'Republic of Ireland':'Irlanda',
  'Rubin Kazan':'Rubín Kazán', 'Serbia and Montenegro':'Serbia y Montenegro',
  'South Korea':'Corea del Sur', 'Sporting Gijon':'Sporting de Gijón', USA:'Estados Unidos',
}));

export function raceOpponent(name:string|null, locale:Locale) {
  if (!name) return locale==='es' ? 'Rival desconocido' : 'Unknown';
  return locale==='es' ? archiveNames.get(name) ?? teamEs(name) : name;
}

export function raceMatch(id:number, locale:Locale) {
  return locale==='es' ? '/es/partidos/'+id : matchHref(id);
}

export function raceDate(date:string, locale:Locale) {
  return locale==='es' ? dateEs(date,'full') : formatMatchDate(date,'full');
}

const compact = {
  en:new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}),
  es:new Intl.DateTimeFormat('es-ES',{dateStyle:'medium',timeZone:'UTC'}),
};

export function shortDate(date:string, locale:Locale) {
  return compact[locale].format(new Date(date));
}

export function rate(value:number|null, locale:Locale) {
  if (value===null) return '—';
  const text = value.toFixed(2);
  return locale==='es' ? text.replace('.',',') : text;
}
