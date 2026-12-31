import { yamalId } from './topRight.ts';

type SeasonTotals = readonly [number,number,number,number,number,number,number,number,number,number,number,number];
type Finisher = {
  id:string; name:string; club:string; totals:SeasonTotals;
  transfer?:{ month:number; club:string };
};

// Source: the supplied Sofascore 2026 year-end race, not the league feed.
// Jan–Dec cumulative scores for the five featured finishers. No monthly
// inference about players outside this set. See docs/top-right-lamine.md.
export const competitive2026: {year:number; players:readonly Finisher[]} = {
  year:2026,
  players:[
    {id:yamalId, name:'Lamine Yamal', club:'Barcelona',
      totals:[39,65,85,118,118,127,145,157,184,204,222,229]},
    {id:'p_1SIUEE', name:'Yan Diomande', club:'RB Leipzig', transfer:{month:8,club:'Real Madrid'},
      totals:[27,52,62,83,93,103,103,106,133,150,179,191]},
    {id:'p_4OENcP', name:'Jérémy Doku', club:'Manchester City',
      totals:[26,26,49,67,91,96,104,106,106,140,170,188]},
    {id:'p_2HDCEW', name:'Michael Olise', club:'Bayern München',
      totals:[18,29,32,52,65,73,81,86,110,123,133,150]},
    {id:'p_3wmmvm', name:'Antonio Nusa', club:'RB Leipzig',
      totals:[19,28,36,43,45,49,51,60,86,102,118,144]},
  ],
};
