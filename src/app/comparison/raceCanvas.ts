import { raceFrame, type BarRace } from '../lib/barRace.ts';
import { ageLabel } from '../lib/careerRace.ts';
import { cutoff, gameCount, labels, names, teams } from '../lib/careerRaceLabels.ts';
import { playerStyle } from '../lib/raceGraphic.ts';
import { chartColors as c } from '../lib/chartColors.ts';
import type { SiteLanguage } from '../lib/siteLanguages.ts';
import { copy } from './copy.ts';

export function raceCanvas(canvas: HTMLCanvasElement, film: BarRace, locale: SiteLanguage,
  family = getComputedStyle(document.body).getPropertyValue('--font-geist-sans').trim() || 'sans-serif') {
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) throw Error('2D canvas unavailable');
  const text = (value:string, x:number, y:number, size:number, weight:number, color:string,
                limit:number, align:CanvasTextAlign='left')=>{
    ctx.font=weight+' '+size+'px '+family;
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.fillText(value,x,y,limit);
  };
  const tile=(x:number,y:number,w:number,h:number,color:string,r=0)=>{
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  };
  ctx.setTransform(canvas.width/720,0,0,canvas.height/1280,0,0);
  const gradient=ctx.createLinearGradient(0,0,680,1280);
  gradient.addColorStop(0,'#192d54');
  gradient.addColorStop(0.46,c.sheet);
  gradient.addColorStop(1,'#091129');
  const caption = teams(locale,film.rival)[film.team];
  const same = film.mode==='age'?copy[locale].age:copy[locale].appearances;
  const all=film.stops.at(-1)?.at ?? 0;

  return (seconds:number)=>{
    const {rows,progress,at}=raceFrame(film,seconds);
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,720,1280);
    ctx.lineWidth=2;
    ctx.strokeStyle='rgba(165,202,255,0.07)';
    ctx.beginPath();
    ctx.arc(675,64,258,0,Math.PI*2);
    ctx.stroke();
    ctx.strokeRect(530,-60,300,226);
    ctx.strokeRect(614,-40,134,122);

    const lead=rows[0];
    const accent=lead.rank===1 && rows[1].rank!==1 ? playerStyle[lead.player].color : c.title;
    for (const [i,h] of [13,22,32].entries()) tile(48+i*13,104-h,9,h,c.focus,2);
    text('YAMALVERSE',98,104,25,800,c.title,245);
    text(same.toLocaleUpperCase(locale),662,104,21,700,c.muted,315,'right');
    text(names[locale][film.stat],44,211,66,800,c.title,618);
    text(caption,48,259,30,500,c.muted,615);
    tile(48,304,614,2,c.grid);

    // During a pass the higher-ranked row travels in front of the other.
    for(const row of rows.toReversed()){
      const color=playerStyle[row.player].color;
      const y=rows.length===3 ? 400+row.slot*195 : 457+row.slot*260;
      const label=labels[row.player];
      const context=film.mode==='age' ? gameCount(row.games,locale)
        : row.age===undefined ? '' : ageLabel(row.age,locale,row.player);
      if(rows.some(r=>r!==row && Math.abs(r.slot-row.slot)<0.84)) tile(28,y-66,654,160,c.sheet,12);
      text(row.rank===null?'–':'0'+row.rank,48,y,29,700,color,52);
      text(label.first+' '+label.name,113,y,37,700,c.title,370);
      text(row.value===null?'—':String(row.value),663,y+4,58,800,color,160,'right');
      tile(48,y+24,614,34,c.grid,5);
      if(row.width>0) tile(48,y+24,614*row.width,34,color,5);
      text(context,48,y+89,23,500,c.muted,440);
    }

    tile(48,951,614,2,c.grid);
    text(cutoff(film.mode,at,locale),46,1032,49,750,c.title,615);
    tile(48,1068,614,8,c.grid,4);
    if(progress>0) tile(48,1068,614*progress,8,accent,4);
    ctx.beginPath();
    ctx.arc(48+614*progress,1072,10,0,Math.PI*2);
    ctx.fillStyle=accent;
    ctx.fill();
    text('yamalverse.com',48,1146,28,700,c.title,280);
    text(film.mode==='age'?ageLabel(all,locale):gameCount(all,locale),662,1146,24,500,c.muted,310,'right');
  };
}
