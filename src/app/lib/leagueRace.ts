import { getTeamCrest } from '../components/teamCrests.ts';
import { competitive2026 } from './competitiveDribbles.ts';
import boards from './leagueRaceData.json' with { type: 'json' };
import type { PeriodRace } from './periodRace.ts';
import type { SiteLanguage } from './siteLanguages.ts';
import { topRightCopy } from './topRightCopy.ts';

export const leagueMetrics = ['dribbles', 'created', 'goals'] as const;
export type LeagueMetric = typeof leagueMetrics[number];
export const leaguePeriods = boards.map(({ id, label, cutoff, matches }) => ({ id, label, cutoff, matches }));

const raceClubs = new Map([
  ['Hoffenheim', '/race/hoffenheim.webp'],
  ['Brentford', '/race/brentford.webp'],
  ['Mainz 05', '/race/mainz-05.webp'],
  ['Parma', '/race/parma.webp'],
  ['1. FC Köln', '/race/1-fc-koln.webp'],
  ['Cagliari', '/race/cagliari.webp'],
  ['Juventus', '/race/juventus.webp'],
  ['RB Leipzig', '/race/rb-leipzig.webp'],
  ['Manchester United', '/race/manchester-united.webp'],
  ['VfB Stuttgart', '/race/vfb-stuttgart.webp'],
  ['Como', '/race/como.webp'],
  ['Lens', '/race/lens.webp'],
  ['Roma', '/race/roma.webp'],
  ['Nottingham Forest', '/race/nottingham-forest.webp'],
  ['Rennes', '/race/rennes.webp'],
  ['Manchester City', '/race/manchester-city.webp'],
  ['Bayer Leverkusen', '/race/bayer-leverkusen.webp'],
  ['Brighton & Hove Albion', '/race/brighton-hove-albion.webp'],
  ['Le Mans', '/race/le-mans.webp'],
  ['Angers', '/race/angers.webp'],
  ['Frosinone', '/race/frosinone.webp'],
  ['Málaga', '/race/malaga.webp'],
  ['Strasbourg', '/race/strasbourg.webp'],
  ['Monza', '/race/monza.webp'],
  ['Liverpool', '/race/liverpool.webp'],
  ['Toulouse', '/race/toulouse.webp'],
  ['Paris FC', '/race/paris-fc.webp'],
  ['Tottenham Hotspur', '/race/tottenham-hotspur.webp'],
  ['Marseille', '/race/marseille.webp'],
  ['Werder Bremen', '/race/werder-bremen.webp'],
  ['Genoa', '/race/genoa.webp'],
]);

// A transfer changes the kit, never the player's identity or the running total.
const colors = new Map(Object.entries({
  '1. FC Köln': '#f45763', Angers: '#dce3ec', 'Athletic Club': '#ed3d5a',
  'Atlético Madrid': '#ff4355', Barcelona: '#0b2054', 'Bayer Leverkusen': '#ff334d',
  'Bayern München': '#841b12', 'Borussia Dortmund': '#ffe12d', Brentford: '#ef4553',
  'Brighton & Hove Albion': '#40a1ff', Cagliari: '#d53762', Como: '#4b8dfa',
  'Eintracht Frankfurt': '#e8354f', Espanyol: '#478ffd', Frosinone: '#ffe148',
  Genoa: '#e34961', Getafe: '#3569fd', Hoffenheim: '#5a9fff', Inter: '#4781f7',
  Juventus: '#ced3e2', 'Le Mans': '#ffd237', Lens: '#ffd045', Liverpool: '#ed2151',
  'Mainz 05': '#ff525e', Mallorca: '#fa4655', 'Manchester City': '#4078a9',
  'Manchester United': '#fc3744', Marseille: '#55cdff', Monza: '#f64952',
  Málaga: '#80dbf9', 'Nottingham Forest': '#f33f50', Osasuna: '#d53565',
  'Paris FC': '#8bdcff', 'Paris Saint-Germain': '#5467eb', Parma: '#ffda3d',
  'RB Leipzig': '#c40639', 'Racing Santander': '#29ca95', 'Rayo Vallecano': '#fb4b59',
  'Real Madrid': '#f9f8ff', 'Real Sociedad': '#59b2ff', Rennes: '#e53945',
  Roma: '#bc3759', Sevilla: '#ff465f', Strasbourg: '#578fff',
  'Tottenham Hotspur': '#ebefff', Toulouse: '#9878fa', 'VfB Stuttgart': '#f14255',
  Villarreal: '#ffe54b', 'Werder Bremen': '#37d196',
}));

export const competitionLabels = {
  en: { competitive: 'Club & country', domestic: 'League only' },
  es: { competitive: 'Club y selección', domestic: 'Solo liga' },
  fr: { competitive: 'Club et sélection', domestic: 'Championnat seul' },
  pt: { competitive: 'Clube e seleção', domestic: 'Só liga' },
  ca: { competitive: 'Club i selecció', domestic: 'Només lliga' },
};

function entry(id:string, name:string, team:string, value:number, previous:number) {
  const crest = getTeamCrest(team === 'Eintracht Frankfurt' ? 'Frankfurt' : team) ?? raceClubs.get(team);
  return {id, name, context:team, value, previous, color:colors.get(team) ?? '#91a4ff',
    ...(crest ? {crest} : {})};
}

export const competitivePeriod = 'year-' + competitive2026.year;

// The annual finishers stay in the race for all twelve months. A tie
// preserves last month's order rather than using the year-end order.
export function competitiveRace(locale:SiteLanguage):PeriodRace {
  const {year,players}=competitive2026;
  const monthName=new Intl.DateTimeFormat(locale,{month:'long',timeZone:'UTC'});
  let order=players.slice();
  return {
    kind:'league',
    title:topRightCopy[locale].metrics.dribbles,
    subtitle:year+' · '+competitionLabels[locale].competitive,
    stops:Array.from({length:12},(_,i)=>{
      order=order.toSorted((a,b)=>b.totals[i]-a.totals[i]);
      return {
        label:monthName.format(Date.UTC(year,i,1)),
        rows:order.map(({id,name,club,transfer,totals})=>{
          const team=transfer && i+1>=transfer.month ? transfer.club : club;
          return entry(id,name,team,totals[i],i===0?0:totals[i-1]);
        }),
      };
    }),
  };
}

export function leagueRace({ period, stat, locale }: {
  period: string; stat: LeagueMetric; locale: SiteLanguage;
}): PeriodRace {
  const board = boards.find(b => b.id === period);
  if (!board) throw Error('Unknown league race period');
  const t = topRightCopy[locale];
  const monthName = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
  const through = new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
  return {
    kind: 'league',
    title: t.metrics[stat],
    subtitle: [board.label, t.shortLeagues, competitionLabels[locale].domestic].join(' · '),
    unit: 'PitchAPI',
    stops: board.frames.map((frame, i) => ({
      label: i === board.frames.length - 1 ? through.format(Date.parse(board.cutoff))
        : monthName.format(Date.parse(frame.month + '-01')),
      rows: frame[stat].map(({ id, name, team, previous, value }) => entry(id,name,team,value,previous)),
    })),
  };
}
