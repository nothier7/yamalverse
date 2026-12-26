import { ageLabel, type Matchup, type Metric, type Race, type Rival, type Scope } from './careerRace.ts';
import { teamName } from './footballNames.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';
import { gameDate, gameHref } from '../localizedGames/matchText.ts';

export const names = {
  en: {ga:'Goals + assists', goals:'Goals', assists:'Assists'},
  es: {ga:'Goles + asistencias', goals:'Goles', assists:'Asistencias'},
  fr: {ga:'Buts + passes décisives', goals:'Buts', assists:'Passes décisives'},
  pt: {ga:'Gols + assistências', goals:'Gols', assists:'Assistências'},
  ca: {ga:'Gols + assistències', goals:'Gols', assists:'Assistències'},
} satisfies Record<SiteLanguage,Record<Metric,string>>;

export const rivals = {
  messi: {first:'Lionel', name:'Messi', color:'#71d6ff'},
  ronaldo: {first:'Cristiano', name:'Ronaldo', color:'#ff8493'},
} satisfies Record<Rival,{first:string;name:string;color:string}>;

export const labels = {yamal:{first:'Lamine',name:'Yamal',color:'#ffda73'},...rivals};

export function racePath(rival:Matchup,locale:SiteLanguage) {
  const path = '/yamal-vs-'+(rival==='both'?'messi-vs-ronaldo':rival);
  return localizedPath(path, locale) ?? path;
}

const scopes = {
  en: {all:'Club & country', club:'Clubs only', international:'National teams'},
  es: {all:'Club y selección', club:'Solo clubes', international:'Selecciones'},
  fr: {all:'Club et sélection', club:'Clubs uniquement', international:'Sélections'},
  pt: {all:'Clube e seleção', club:'Apenas clubes', international:'Seleções'},
  ca: {all:'Club i selecció', club:'Només clubs', international:'Seleccions'},
} satisfies Record<SiteLanguage,Record<Scope,string>>;

export function teams(locale:SiteLanguage,rival:Matchup): Record<Scope,string> {
  return rival==='messi' ? {...scopes[locale], club:teamName('Barcelona',locale)} : scopes[locale];
}

export function cutoff(mode:Race['mode'], at:number, locale:SiteLanguage) {
  if (mode==='age') return (locale==='en'?'Age ':'')+ageLabel(at,locale);
  if (locale==='es') return at===1 ? 'Primer partido' : 'Primeros '+at+' partidos';
  if (locale==='fr') return at===1 ? 'Premier match' : at+' premiers matchs';
  if (locale==='pt') return at===1 ? 'Primeiro jogo' : 'Primeiros '+at+' jogos';
  if (locale==='ca') return at===1 ? 'Primer partit' : 'Primers '+at+' partits';
  return at===1 ? 'First appearance' : 'First '+at+' games';
}

export function gameCount(count:number, locale:SiteLanguage) {
  const unit = {en:'game',es:'partido',fr:'match',pt:'jogo',ca:'partit'}[locale];
  return count+' '+unit+(count===1 || (locale==='fr' && count===0) ? '' : 's');
}

export const yearSuffix = {en:'y',es:' a',fr:' a',pt:' a',ca:' a'};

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

const historicalNames: Record<string, [string, string, string]> = {
  Algeria:['Algérie','Argélia','Algèria'], Australia:['Australie','Austrália','Austràlia'],
  Azerbaijan:['Azerbaïdjan','Azerbaijão','Azerbaidjan'], Bolivia:['Bolivie','Bolívia','Bolívia'],
  Canada:['Canada','Canadá','Canadà'], Chile:['Chili','Chile','Xile'], Ecuador:['Équateur','Equador','Equador'],
  Estonia:['Estonie','Estônia','Estònia'], Finland:['Finlande','Finlândia','Finlàndia'],
  Greece:['Grèce','Grécia','Grècia'], Hungary:['Hongrie','Hungria','Hongria'], Iran:['Iran','Irã','Iran'],
  Japan:['Japon','Japão','Japó'], Kazakhstan:['Kazakhstan','Cazaquistão','Kazakhstan'],
  Latvia:['Lettonie','Letônia','Letònia'], Lithuania:['Lituanie','Lituânia','Lituània'],
  Luxembourg:['Luxembourg','Luxemburgo','Luxemburg'], Mexico:['Mexique','México','Mèxic'],
  Nigeria:['Nigeria','Nigéria','Nigèria'], Norway:['Norvège','Noruega','Noruega'],
  Paraguay:['Paraguay','Paraguai','Paraguai'], Peru:['Pérou','Peru','Perú'], Poland:['Pologne','Polônia','Polònia'],
  Qatar:['Qatar','Catar','Qatar'], 'Republic of Ireland':['Irlande','Irlanda','Irlanda'],
  Russia:['Russie','Rússia','Rússia'], 'Serbia and Montenegro':['Serbie-et-Monténégro','Sérvia e Montenegro','Sèrbia i Montenegro'],
  Slovakia:['Slovaquie','Eslováquia','Eslovàquia'], 'South Korea':['Corée du Sud','Coreia do Sul','Corea del Sud'],
  Sweden:['Suède','Suécia','Suècia'], USA:['États-Unis','Estados Unidos','Estats Units'],
  'Inter Milan':['Inter Milan','Inter de Milão','Inter de Milà'],
  'Partizan Belgrade':['Partizan Belgrade','Partizan de Belgrado','Partizan de Belgrad'],
  'Dinamo Bucharest':['Dinamo Bucarest','Dinamo Bucareste','Dinamo de Bucarest'],
  'Dynamo Kyiv':['Dynamo Kyiv','Dínamo de Kiev','Dinamo de Kíiv'],
  'FC Basel':['FC Bâle','Basel','Basilea'], 'Sparta Prague':['Sparta Prague','Sparta Praga','Sparta de Praga'],
  'Deportivo La Coruna':['Deportivo La Corogne','Deportivo La Coruña','Deportivo de la Corunya'],
};

export function raceOpponent(name:string|null, locale:SiteLanguage) {
  if (!name) return {en:'Unknown',es:'Rival desconocido',fr:'Adversaire inconnu',pt:'Adversário desconhecido',ca:'Rival desconegut'}[locale];
  if (locale==='es') return archiveNames.get(name) ?? teamName(name,locale);
  if (locale==='en') return name;
  return historicalNames[name]?.[{fr:0,pt:1,ca:2}[locale]] ?? teamName(name,locale);
}

export const raceMatch = gameHref;

export function raceDate(date:string, locale:SiteLanguage) {
  return gameDate(date,locale,true);
}

const compact = {
  en:new Intl.DateTimeFormat('en-GB',{dateStyle:'medium',timeZone:'UTC'}),
  es:new Intl.DateTimeFormat('es-ES',{dateStyle:'medium',timeZone:'UTC'}),
  fr:new Intl.DateTimeFormat('fr-FR',{dateStyle:'medium',timeZone:'UTC'}),
  pt:new Intl.DateTimeFormat('pt-BR',{dateStyle:'medium',timeZone:'UTC'}),
  ca:new Intl.DateTimeFormat('ca-ES',{dateStyle:'medium',timeZone:'UTC'}),
};

export function shortDate(date:string, locale:SiteLanguage) {
  return compact[locale].format(new Date(date));
}

export function rate(value:number|null, locale:SiteLanguage) {
  if (value===null) return '—';
  const text = value.toFixed(2);
  return locale==='en' ? text : text.replace('.',',');
}
