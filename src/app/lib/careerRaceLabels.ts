import { ageLabel, type Metric, type Race, type Scope } from './careerRace.ts';
import { dateEs, teamEs, type Locale } from './locale.ts';
import { formatMatchDate, matchHref } from './matchSummary.ts';

export const names = {
  en: {ga:'Goals + assists', goals:'Goals', assists:'Assists'},
  es: {ga:'Goles + asistencias', goals:'Goles', assists:'Asistencias'},
} satisfies Record<Locale,Record<Metric,string>>;

export const teams = {
  en: {all:'Club & country', club:'Barcelona', international:'National teams'},
  es: {all:'Club y selección', club:'Barcelona', international:'Selecciones'},
} satisfies Record<Locale,Record<Scope,string>>;

export function cutoff(mode:Race['mode'], at:number, locale:Locale) {
  if (mode==='age') return (locale==='es'?'':'Age ')+ageLabel(at,locale);
  if (locale==='es') return at===1 ? 'Primer partido' : 'Primeros '+at+' partidos';
  return at===1 ? 'First appearance' : 'First '+at+' games';
}

const archiveNames = new Map(Object.entries({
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

export function rate(value:number|null, locale:Locale) {
  if (value===null) return '—';
  const text = value.toFixed(2);
  return locale==='es' ? text.replace('.',',') : text;
}
