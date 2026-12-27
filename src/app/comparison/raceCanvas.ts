import { raceFrame, type BarRace } from '../lib/barRace.ts';
import { ageLabel } from '../lib/careerRace.ts';
import { cutoff, gameCount, labels, names, teams } from '../lib/careerRaceLabels.ts';
import { playerStyle } from '../lib/raceGraphic.ts';
import { chartColors as c } from '../lib/chartColors.ts';
import type { SiteLanguage } from '../lib/siteLanguages.ts';
import type { Brand } from '../lib/studioBrand.ts';
import { copy } from './copy.ts';

export type RacePreview = Pick<Brand, 'colors' | 'template' | 'handle'> & {
  backdrop: string;
  sheet: string;
  track: string;
  logo: HTMLImageElement | null;
  preview: boolean;
};

// Keep the creator's exact bar color, but never set a dark score on a dark sheet.
function light(color: string) {
  const rgb = Number.parseInt(color.slice(1),16);
  return (rgb>>16)*0.299 + ((rgb>>8)&255)*0.587 + (rgb&255)*0.114 > 135;
}

export function raceCanvas(canvas: HTMLCanvasElement, film: BarRace, locale: SiteLanguage,
  family = getComputedStyle(document.body).getPropertyValue('--font-geist-sans').trim() || 'sans-serif', skin?: RacePreview) {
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
  const colorOf = (player:keyof typeof playerStyle) => skin?.colors[player] ?? playerStyle[player].color;
  const sheet = skin?.sheet ?? c.sheet;
  const grid = skin?.track ?? c.grid;
  const template = skin?.template ?? 'classic';
  const gradient=ctx.createLinearGradient(0,0,680,1280);
  gradient.addColorStop(0,skin?.backdrop ?? '#192d54');
  gradient.addColorStop(0.46,sheet);
  gradient.addColorStop(1,skin?.sheet ?? '#091129');
  const caption = teams(locale,film.rival)[film.team];
  const same = film.mode==='age'?copy[locale].age:copy[locale].appearances;
  const all=film.stops.at(-1)?.at ?? 0;

  return (seconds:number)=>{
    const {rows,progress,at}=raceFrame(film,seconds);
    ctx.fillStyle=template==='editorial' ? sheet : gradient;
    ctx.fillRect(0,0,720,1280);
    if (template==='classic') {
      ctx.lineWidth=2;
      ctx.strokeStyle='rgba(165,202,255,0.07)';
      ctx.beginPath();
      ctx.arc(675,64,258,0,Math.PI*2);
      ctx.stroke();
      ctx.strokeRect(530,-60,300,226);
      ctx.strokeRect(614,-40,134,122);
    }

    const lead=rows[0];
    const leadColor=colorOf(lead.player);
    const accent=lead.rank===1 && rows[1].rank!==1 && (!skin || light(leadColor)) ? leadColor : c.title;
    if (!skin) {
      for (const [i,h] of [13,22,32].entries()) tile(48+i*13,104-h,9,h,colorOf('yamal'),2);
      text('YAMALVERSE',98,104,25,800,c.title,245);
    } else {
      const {logo,handle}=skin;
      if (logo) {
        const scale=Math.min((handle?56:280)/logo.width,56/logo.height);
        const w=logo.width*scale, h=logo.height*scale;
        ctx.drawImage(logo,48,94-h/2,w,h);
      }
      if (handle) text('@'+handle,logo?116:48,104,25,800,c.title,logo?220:290);
    }
    const empty=skin && !skin.logo && !skin.handle;
    text(same.toLocaleUpperCase(locale),empty?48:662,104,21,700,c.muted,315,empty?'left':'right');
    const title=names[locale][film.stat];
    if (template==='editorial') {
      tile(48,141,614,2,grid);
      text(title,355,225,72,800,c.title,614,'center');
      text(caption,355,270,28,500,c.muted,615,'center');
    } else if (template==='broadcast') {
      tile(48,159,9,103,accent);
      text(title.toLocaleUpperCase(locale),78,212,69,800,c.title,584);
      text(caption,81,260,29,500,c.muted,580);
    } else {
      text(title,44,211,66,800,c.title,618);
      text(caption,48,259,30,500,c.muted,615);
    }
    tile(48,304,614,2,grid);

    // During a pass the higher-ranked row travels in front of the other.
    for(const row of rows.toReversed()){
      const color=colorOf(row.player);
      const y=rows.length===3 ? 400+row.slot*195 : 457+row.slot*260;
      const label=labels[row.player];
      const context=film.mode==='age' ? gameCount(row.games,locale)
        : row.age===undefined ? '' : ageLabel(row.age,locale,row.player);
      const rank=row.rank===null?'–':'0'+row.rank;
      const value=row.value===null?'—':String(row.value);
      const name=label.first+' '+label.name;
      const ink=!skin || light(color) ? color : c.title;
      if(rows.some(r=>r!==row && Math.abs(r.slot-row.slot)<0.84)) tile(28,y-66,654,160,sheet,12);
      if (template==='broadcast') {
        tile(48,y-52,614,132,grid);
        tile(496,y-52,166,132,color);
        text(rank,66,y,27,800,ink,47);
        text(name.toLocaleUpperCase(locale),122,y,34,800,c.title,354);
        text(context,66,y+41,24,500,c.muted,410);
        text(value,579,y+42,80,800,light(color)?sheet:c.title,146,'center');
        if(row.width>0) tile(48,y+60,435*row.width,20,color);
      } else if (template==='editorial') {
        text(rank,45,y+36,82,800,ink,106);
        text(name,174,y-4,39,700,c.title,325);
        text(context,175,y+35,24,500,c.muted,320);
        text(value,663,y+29,78,800,c.title,155,'right');
        tile(48,y+63,614,12,grid);
        if(row.width>0) tile(48,y+63,614*row.width,12,color);
      } else {
        text(rank,48,y,29,700,ink,52);
        text(name,113,y,37,700,c.title,370);
        text(value,663,y+4,58,800,ink,160,'right');
        tile(48,y+24,614,34,grid,5);
        if(row.width>0) tile(48,y+24,614*row.width,34,color,5);
        text(context,48,y+89,23,500,c.muted,440);
      }
    }

    tile(48,951,614,2,grid);
    text(cutoff(film.mode,at,locale),46,1032,49,750,c.title,615);
    tile(48,1068,614,8,grid,4);
    if(progress>0) tile(48,1068,614*progress,8,accent,4);
    ctx.beginPath();
    ctx.arc(48+614*progress,1072,10,0,Math.PI*2);
    ctx.fillStyle=accent;
    ctx.fill();
    if (!skin) text('yamalverse.com',48,1146,28,700,c.title,280);
    else if (skin.preview) {
      tile(48,1109,276,51,'#ffda83',6);
      text('CREATOR PREVIEW',186,1143,24,800,'#0c152d',245,'center');
    }
    text(film.mode==='age'?ageLabel(all,locale):gameCount(all,locale),662,1146,24,500,c.muted,310,'right');
  };
}
