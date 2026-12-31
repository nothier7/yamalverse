import { barExtent, sampleMotion } from '../lib/raceMotion.ts';
import { browserLogo } from '../components/browserLogos.ts';
import { drawIdentity, identityCrest } from './raceIdentity.ts';
import { drawKit, drawPortrait, portraitFor } from './raceKits.ts';
import type { SiteLanguage } from '../lib/siteLanguages.ts';
import type { Brand } from '../lib/studioBrand.ts';
import { presentation, type DisplayEntry, type RaceFilm } from './racePresentation.ts';

export type RacePreview = Pick<Brand, 'colors' | 'template' | 'handle'> & {
  backdrop: string; sheet: string; track: string;
  logo: HTMLImageElement | null; preview: boolean;
};

function light(color:string) {
  const rgb=Number.parseInt(color.slice(1),16);
  return (rgb>>16)*0.299+((rgb>>8)&255)*0.587+(rgb&255)*0.114>143;
}

const white='#ffffff', navy='#08132b', mint='#67ffc7';
const x0=146, span=484, top=310, bottom=1078;
const images=new Map<string,Promise<HTMLImageElement>>();

function localBadge(path:string) {
  const cached=images.get(path);
  if(cached) return cached;
  const image=new Image();
  image.src=path;
  const ready=image.decode().then(()=>image, (error:unknown)=>{
    images.delete(path);
    throw error;
  });
  images.set(path,ready);
  return ready;
}

export function raceCanvas(canvas:HTMLCanvasElement,film:RaceFilm,locale:SiteLanguage,
  family=getComputedStyle(document.body).getPropertyValue('--font-geist-sans').trim() || 'sans-serif',
  skin?:RacePreview,loadBadge=localBadge) {
  const ctx=canvas.getContext('2d',{alpha:false});
  if(!ctx) throw Error('2D canvas unavailable');
  const race=presentation(film,locale,skin);
  const text=(value:string,x:number,y:number,size:number,weight:number,color:string,
    limit:number,align:CanvasTextAlign='left')=>{
    ctx.font=weight+' '+size+'px '+family;
    ctx.fillStyle=color;
    ctx.textAlign=align;
    ctx.fillText(value,x,y,limit);
  };
  const tile=(x:number,y:number,w:number,h:number,color:string,r:number|number[]=0)=>{
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,r);
    ctx.fill();
  };
  const editorial=skin?.template==='editorial';
  const count=Math.max(1,...race.stops.map(s=>s.rows.length));
  const stride=Math.min(295,(bottom-top-26)/count);
  const height=Math.min(124,stride*0.58);
  const firstCenter=(bottom+top-(count-1)*stride)/2;
  const assets=new Map<string,HTMLImageElement>();
  const sources=new Set<string>();
  const mark=typeof window==='undefined' ? '/yamal-logo.png' : browserLogo('navbar');
  if(!skin) sources.add(mark);
  for(const {rows} of race.stops) {
    for(const row of rows) {
      const badge=identityCrest(row);
      if(badge) sources.add(badge);
      const portrait=portraitFor(row,race.kind);
      if(portrait) sources.add('/race/'+portrait+'.png');
    }
  }
  const ready=Promise.all(Array.from(sources,async path=>{
    try { assets.set(path,await loadBadge(path)); } catch { /* Offline: draw the shield or kit. */ }
  }));

  ctx.setTransform(canvas.width/720,0,0,canvas.height/1280,0,0);
  const wash=ctx.createLinearGradient(0,200,700,0);
  wash.addColorStop(0,skin?.backdrop ?? '#1a247c');
  wash.addColorStop(0.44,skin?.sheet ?? '#080d29');
  wash.addColorStop(1,skin?.sheet ?? '#030413');
  const lights=ctx.createRadialGradient(426,770,52,426,770,640);
  lights.addColorStop(0,skin?.track ?? '#233395');
  lights.addColorStop(0.53,skin?.backdrop ?? '#182576');
  lights.addColorStop(1,'transparent');
  const shade=ctx.createLinearGradient(250,880,40,1090);
  shade.addColorStop(0,'#04061700');
  shade.addColorStop(1,skin?.sheet ?? '#040617');

  const title=locale==='en' && race.kind==='league' && race.title==='Successful dribbles'
    ? 'Most Dribbles' : race.title;
  const parts=race.subtitle.split(' · ');
  const tags=race.kind==='career'?[race.unit,race.subtitle]:[parts[0],parts.slice(1).join(' · ')];
  const header=()=>{
    const heading=skin?.template==='broadcast'?title.toLocaleUpperCase(locale):title;
    text(heading,360,187,94,750,white,606,'center');
    ctx.font='500 24px '+family;
    const width=tags.map(t=>Math.min(358,ctx.measureText(t ?? '').width+40));
    const scale=Math.min(1,612/(width[0]+width[1]));
    let x=360-(scale*(width[0]+width[1])+22)/2;
    for(const [i,label] of tags.entries()) {
      const w=width[i]*scale;
      ctx.lineWidth=1.4;
      ctx.strokeStyle='#e3ecffbe';
      ctx.beginPath();
      ctx.roundRect(x,220,w,47,editorial?1:8);
      ctx.stroke();
      text(label ?? '',x+w/2,252,24,500,white,w-26,'center');
      x+=w+22;
    }
  };

  const footer=()=>{
    if(!skin) {
      const logo=assets.get(mark);
      ctx.font='750 40px '+family;
      const wordWidth=Math.min(246,ctx.measureText('Yamalverse').width);
      const start=360-(wordWidth+(logo?74:0))/2;
      if(logo) ctx.drawImage(logo,start,1129,72,72);
      text('Yamalverse',720-start,1179,40,750,white,wordWidth,'right');
    } else {
      const {logo,handle}=skin;
      ctx.font='700 32px '+family;
      const nameWidth=handle?Math.min(390,ctx.measureText('@'+handle).width):0;
      const ratio=logo?Math.min((handle?64:310)/logo.width,64/logo.height):0;
      const w=logo?logo.width*ratio:0;
      const start=(720-w-(logo&&handle?14:0)-nameWidth)/2;
      if(logo) ctx.drawImage(logo,start,1165-logo.height*ratio/2,w,logo.height*ratio);
      if(handle) text('@'+handle,720-start,1176,32,700,white,nameWidth,'right');
      if(skin.preview) {
        tile(218,44,284,48,'#ffda83',6);
        text('CREATOR PREVIEW',360,76,23,800,navy,255,'center');
      }
    }
    if(race.kind==='season' && race.unit) text(race.unit,360,1227,23,500,'#cbd6ff',500,'center');
  };

  const draw=(seconds:number)=>{
    const {rows,label,sweep,glow}=sampleMotion<DisplayEntry>(race,seconds);
    ctx.fillStyle=editorial && skin ? skin.sheet : wash;
    ctx.fillRect(0,0,720,1280);
    if(!editorial) {
      for(const color of [lights,shade]) {
        ctx.fillStyle=color;
        ctx.fillRect(0,0,720,1280);
      }
    }
    header();
    footer();
    tile(x0,top,span,bottom-top,'#c5caff0f');
    for(let i=1;i<5;i++) tile(x0+i*span/5,top,1.5,bottom-top,'#ffffff17');
    const scan=x0+(1-sweep)*span;
    const caption=(label??'').toLocaleUpperCase(locale);
    ctx.font='600 22px '+family;
    const half=Math.min(210,ctx.measureText(caption).width/2);
    text(caption,Math.max(x0+half+8,Math.min(677-half,scan)),300,22,600,white,422,'center');
    if(glow>0 && sweep<1) {
      ctx.save();
      ctx.globalAlpha=glow;
      ctx.shadowColor=mint;
      ctx.shadowBlur=10;
      tile(scan,top,2.5,bottom-top,mint);
      ctx.restore();
    }

    ctx.save();
    ctx.beginPath();
    ctx.rect(8,top,698,bottom-top);
    ctx.clip();
    for(const row of rows.toReversed()) {
      const middle=firstCenter+row.slot*stride;
      const y=middle-height/2;
      const width=span*barExtent(row.width);
      const tip=x0+width;
      const score=row.value===null?'—':String(row.value);
      const accent=row.value===null?'#37466a':row.color;
      const radius=editorial?3:height*0.25;
      const corners=[0,radius,radius,0];
      ctx.save();
      ctx.globalAlpha=row.opacity;
      ctx.shadowColor='#030520aa';
      ctx.shadowOffsetY=5;
      ctx.shadowBlur=10;
      tile(x0,y,width,height,accent,corners);
      ctx.shadowColor='transparent';
      ctx.shadowOffsetY=0;
      ctx.shadowBlur=0;
      if(row.flash>0) {
        ctx.globalAlpha=row.opacity*row.flash*0.23;
        tile(x0,y,width,height,white,corners);
        ctx.globalAlpha=row.opacity;
      }
      const badge=identityCrest(row);
      drawIdentity(ctx,row,badge?assets.get(badge):undefined,92,middle,Math.min(107,height*1.14),family);

      const portrait=portraitFor(row,race.kind);
      const image=portrait && assets.get('/race/'+portrait+'.png');
      const photoHeight=Math.min(146,height*1.32,(width-96)/0.84);
      const photoWidth=photoHeight*0.84;
      const center=x0+photoWidth/2+21;
      if(image && portrait) drawPortrait(ctx,portrait,image,center,y+height,photoHeight);
      else drawKit(ctx,row,center,y+height,Math.min(photoWidth,121),family);

      const size=Math.min(82,height*0.76);
      const room=tip-center-photoWidth/2-16;
      text(score,tip-17,middle+size*0.35,size,750,light(accent)?navy:white,room,'right');
      const captionSize=count>3?22:31;
      const baseline=y+height+captionSize+4;
      // Fade only the caption being overtaken, rather than drawing it on
      // the next shirt or replacing both rows with a separate layout.
      const clearance=Math.min(stride,...rows.filter(r=>r!==row && r.opacity>0.1 && r.slot>=row.slot)
        .map(r=>(r.slot-row.slot)*stride));
      const alpha=Math.max(0,Math.min(1,(clearance-height*1.28-captionSize+1)/12));
      ctx.globalAlpha=row.opacity*alpha;
      ctx.shadowBlur=3;
      ctx.shadowColor='#02051a';
      text(row.name,x0+5,baseline,captionSize,500,white,race.kind==='league'?490:306);
      if(race.kind!=='league') text(row.context,630,baseline,captionSize-2,500,'#d7e3ff',160,'right');
      ctx.shadowBlur=0;
      if(row.gain>0 && glow>0) {
        const r=count>3?23:27;
        const gx=Math.max(tip+r+10,scan);
        ctx.globalAlpha=row.opacity*glow;
        ctx.beginPath();
        ctx.arc(gx,middle,r,0,2*Math.PI);
        ctx.fillStyle='#059d6b';
        ctx.fill();
        ctx.strokeStyle='#a3ffd8';
        ctx.lineWidth=2;
        ctx.stroke();
        text('+'+row.gain,gx,middle+r*0.36,r,750,white,r*1.72,'center');
      }
      ctx.restore();
    }
    ctx.restore();
    tile(x0-2,top,3.5,bottom-top,'#eaf2ff');
    tile(x0-2,bottom-2,span+2,3.5,'#eaf2ff');
  };
  return Object.assign(draw,{ready});
}
