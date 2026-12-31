import type { BarRace } from '../lib/barRace.ts';
import { ageLabel, type Player } from '../lib/careerRace.ts';
import { cutoff, gameCount, labels, names, teams, yearSuffix } from '../lib/careerRaceLabels.ts';
import type { PeriodEntry, PeriodFilm } from '../lib/periodRace.ts';
import type { SiteLanguage } from '../lib/siteLanguages.ts';
import type { Brand } from '../lib/studioBrand.ts';
import { copy } from './copy.ts';

export type RaceFilm = BarRace | PeriodFilm;
export type DisplayEntry = PeriodEntry & {player:string;flag?:Player;date?:string};
const colors = {yamal:'#0b2054',messi:'#4078a9',ronaldo:'#bb1032'};
const nations = {yamal:'/spain.png',messi:'/crests/argentina.png',ronaldo:'/crests/portugal.png'};

function ageMark(months:number,locale:SiteLanguage) {
  const suffix={en:'mo',es:' meses',ca:' mesos',pt:' meses',fr:' mois'}[locale];
  return Math.floor(months/12)+yearSuffix[locale]+(months%12?' '+months%12+suffix:'');
}

export function presentation(film:RaceFilm,locale:SiteLanguage,skin?:Pick<Brand,'colors'>) {
  if (film.kind!=='career') return film;
  const {mode}=film;
  return {
    ...film, title:names[locale][film.stat], subtitle:teams(locale,film.rival)[film.team],
    unit:mode==='age'?copy[locale].age:copy[locale].appearances,
    stops:film.stops.map(stop=>{
      const months=film.milestones.get(stop.at);
      const label=months===undefined ? cutoff(mode,stop.at,locale) : ageMark(months,locale);
      return {...stop,label,rows:stop.rows.map(row=>{
        const {player}=row;
        const name=labels[player].first+' '+labels[player].name;
        const context=mode==='age'?gameCount(row.games,locale)
          :row.age===undefined?'':ageLabel(row.age,locale,player);
        const club=player!=='ronaldo' ? '/crests/barcelona.png'
          : row.date && row.date>='2003-08-16' ? '/race/manchester-united.webp' : '/race/sporting.png';
        const crest=film.team==='international' ? nations[player] : club;
        return {...row,id:player, name, context, color:skin?.colors[player] ?? colors[player], flag:player,crest};
      })};
    }),
  };
}
