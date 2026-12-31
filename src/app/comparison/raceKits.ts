import type { DisplayEntry, RaceFilm } from './racePresentation.ts';

// Native 86 × 94 crops from the supplied film. Clip the original bar out
// while drawing so the same art works on custom colors and in the encoder.
type Shot = {center:number; top:number; bottom:number; outline?:number[]};
const fromClip=(outline:number[]):Shot=>({center:43,top:0,bottom:94,outline});
const portraits = {
  yamal:fromClip([13,82,13,66,15,47,19,44,34,39,35,34,30,25,28,15,31,8,37,4,47,3,54,7,56,13,53,25,50,32,51,39,68,43,73,48,75,67,73,83,69,87,56,87,55,93,27,93,27,88,17,89]),
  diomande:fromClip([6,92,6,79,4,79,6,55,9,50,29,41,33,41,32,31,27,31,30,10,34,5,41,3,49,4,54,9,56,30,52,32,53,41,74,50,79,55,82,79,80,79,80,93]),
  'diomande-madrid':fromClip([8,92,8,80,6,79,8,55,12,49,31,42,32,33,30,23,32,10,36,5,44,3,52,8,55,24,54,33,60,43,74,51,79,63,79,77,77,92]),
  doku:fromClip([13,85,9,69,13,56,16,50,32,43,27,38,27,19,30,11,38,5,45,5,54,10,59,26,59,42,70,50,74,54,78,76,75,77,72,92,19,92]),
  nusa:fromClip([10,92,8,76,11,53,15,48,32,42,34,39,34,32,30,24,31,15,34,9,41,4,50,7,54,15,54,24,51,31,51,40,70,48,74,56,76,75,74,78,74,92]),
  olise:fromClip([6,93,6,82,4,82,7,57,11,51,26,45,28,22,31,11,38,6,46,5,54,11,58,26,57,45,72,51,75,57,79,81,77,82,77,93]),
  // Coordinates are in the original squad shots. The first two need an
  // outline at render time; the later two already have transparency.
  'yamal-2023':{center:250,top:14,bottom:500,outline:[
    34,500,41,399,44,364,53,340,68,319,148,277,187,256,191,244,190,194,
    177,193,165,176,161,150,164,137,178,143,174,119,158,94,163,70,183,49,
    201,27,232,20,263,25,290,35,313,55,328,83,314,118,310,143,324,137,
    328,152,323,174,314,190,304,194,308,245,331,263,432,316,451,340,458,368,470,500,
  ]},
  'yamal-2024':{center:255,top:16,bottom:500,outline:[
    24,500,36,383,40,354,52,330,65,316,97,304,148,272,184,259,195,248,
    190,187,177,188,167,170,165,145,168,134,177,137,160,105,160,86,171,61,
    199,35,229,27,259,23,289,33,310,51,328,90,320,123,313,134,329,129,
    332,143,323,175,307,186,314,246,333,259,371,278,407,296,436,301,459,333,
    470,362,491,500,
  ]},
  'yamal-2025':{center:500,top:24,bottom:876},
  'yamal-2026':{center:580,top:52,bottom:813},
} satisfies Record<string,Shot>;

type Portrait = keyof typeof portraits;
const barcelonaSeasons = new Map<string,{number:string;portrait?:Portrait}>([
  ['2022/23',{number:'41'}],
  ['2023/24',{number:'27',portrait:'yamal-2023'}],
  ['2024/25',{number:'19',portrait:'yamal-2024'}],
  ['2025/26',{number:'10',portrait:'yamal-2025'}],
  ['2026/27',{number:'10',portrait:'yamal-2026'}],
]);

// Club seasons start in July. Career races use each player's own cutoff
// date; a season race uses the row key even when it changes rank.
function clubSeason(row:DisplayEntry) {
  if (row.crest!=='/crests/barcelona.png') return;
  if (row.id!=='yamal' || !row.date) return row.id;
  const start=Number(row.date.slice(0,4))-(row.date.slice(5,7)<'07'?1:0);
  return start+'/'+String(start+1).slice(-2);
}

export function portraitFor(row:DisplayEntry,kind:RaceFilm['kind']):Portrait|undefined {
  if(kind==='season' || row.id==='yamal') {
    const season=clubSeason(row);
    return season ? barcelonaSeasons.get(season)?.portrait : undefined;
  }
  switch(row.id) {
    case 'p_2e0FPo': return row.context==='Barcelona' ? 'yamal' : undefined;
    case 'p_1SIUEE': return row.context==='Real Madrid' ? 'diomande-madrid' : row.context==='RB Leipzig' ? 'diomande' : undefined;
    case 'p_4OENcP': return row.context==='Manchester City' ? 'doku' : undefined;
    case 'p_3wmmvm': return row.context==='RB Leipzig' ? 'nusa' : undefined;
    case 'p_2HDCEW': return row.context==='Bayern München' ? 'olise' : undefined;
  }
}

export function drawPortrait(ctx:CanvasRenderingContext2D,portrait:Portrait,image:HTMLImageElement,x:number,bottom:number,h:number) {
  const shot:Shot=portraits[portrait];
  const {center,top,bottom:edge,outline}=shot;
  const scale=h/(edge-top);
  ctx.save();
  ctx.translate(x-center*scale,bottom-edge*scale);
  ctx.scale(scale,scale);
  if(outline) {
    ctx.beginPath();
    for(let i=0;i<outline.length;i+=2) ctx.lineTo(outline[i],outline[i+1]);
    ctx.clip();
  }
  ctx.drawImage(image,0,top,image.width,edge-top,0,top,image.width,edge-top);
  ctx.restore();
}

const kits = new Map([
  ['/race/sporting.png',['#fafafa','#008555']],
  ['/race/manchester-united.webp',['#e32b32','#ffffff']],
  ['/crests/barcelona.png',['#153b97','#ba1545']],
  ['/crests/argentina.png',['#f9fcff','#7dd1ff']],
  ['/crests/portugal.png',['#bc0b28','#0c7254']],
  ['/spain.png',['#df152a','#ffcc46']],
  ['/race/rb-leipzig.webp',['#fff','#d4173c']],
  ['/crests/real-madrid.png',['#fff','#d1a955']],
  ['/race/juventus.webp',['#fff','#1a2032']],
]);

function clubShirt(ctx:CanvasRenderingContext2D,season:string) {
  if(season==='2024/25') {
    ctx.fillRect(0,0,50,100);
    return;
  }
  if(season==='2025/26') {
    const stripes=ctx.createLinearGradient(0,8,0,98);
    stripes.addColorStop(0,'#c8124d');
    stripes.addColorStop(1,'#1442b3');
    const reverse=ctx.createLinearGradient(0,8,0,98);
    reverse.addColorStop(0,'#1442b3');
    reverse.addColorStop(1,'#c8124d');
    for(let i=0;i<8;i++) {
      ctx.fillStyle=i%2?stripes:reverse;
      ctx.fillRect(i*13,0,13,100);
    }
    return;
  }
  if(season==='2022/23') {
    ctx.fillStyle='#0a193c';
    ctx.fillRect(0,0,100,100);
    for(let x=24;x<76;x+=20) {
      ctx.fillStyle='#005ab8';
      ctx.fillRect(x,24,8,76);
      ctx.fillStyle='#c11345';
      ctx.fillRect(x+8,24,8,76);
    }
    return;
  }
  for(let i=23;i<76;i+=35) ctx.fillRect(i,0,18,100);
}

export function drawKit(ctx:CanvasRenderingContext2D,row:DisplayEntry,x:number,bottom:number,h:number,family:string) {
  const crest=row.crest ?? '';
  const key=clubSeason(row);
  const season=key ? barcelonaSeasons.get(key) : undefined;
  const [base,trim]=kits.get(crest) ?? [row.color,'#ffffff'];
  ctx.save();
  ctx.translate(x-h/2,bottom-h);
  ctx.scale(h/100,h/100);
  ctx.beginPath();
  ctx.moveTo(37,6);
  ctx.quadraticCurveTo(50,12,63,6);
  for (const [u,v] of [[82,14],[98,41],[81,51],[75,44],[76,96],[24,96],[25,44],[19,51],[2,41],[18,14]]) ctx.lineTo(u,v);
  ctx.closePath();
  ctx.shadowColor='#03072599';
  ctx.shadowBlur=7;
  ctx.fillStyle=base;
  ctx.fill();
  ctx.shadowBlur=0;
  ctx.strokeStyle='#ffffff80';
  ctx.lineWidth=1.5;
  ctx.stroke();
  ctx.clip();
  ctx.fillStyle=trim;
  if(key && season) {
    clubShirt(ctx,key);
  } else if(crest==='/race/sporting.png') {
    for(let i=22;i<96;i+=22) ctx.fillRect(0,i,100,11);
  } else if(['barcelona','argentina','juventus'].some(s=>crest.includes(s))) {
    for(let i=30;i<76;i+=28) ctx.fillRect(i,6,13,92);
  }
  const light=ctx.createLinearGradient(0,0,100,20);
  for (const [i,color] of ['#0004','#fff4','#0004','#fff3','#0001','#fff2','#0004','#fff3','#0004'].entries()) {
    light.addColorStop(i/8,color);
  }
  ctx.fillStyle=light;
  ctx.fillRect(0,0,100,100);
  ctx.strokeStyle=season?'#ffdc74':trim;
  ctx.lineWidth=4;
  ctx.beginPath();
  ctx.moveTo(37,6);
  ctx.bezierCurveTo(39,21,61,21,63,6);
  ctx.moveTo(1,35);
  ctx.lineTo(22,47);
  ctx.moveTo(78,47);
  ctx.lineTo(99,35);
  ctx.stroke();
  const words=row.name.split(' ');
  const initials=row.flag ? row.flag==='ronaldo'?'CR':row.flag==='messi'?'LM':'LY'
    : /^\d/.test(row.name) ? 'LY' : words.map(w=>w[0]).join('').slice(0,2).toUpperCase();
  if(season) {
    ctx.font='800 10px '+family;
    ctx.textAlign='center';
    ctx.fillStyle='#fff';
    ctx.fillText('YAMAL',50,39,40);
  }
  const mark=season?.number ?? initials;
  const baseline=season?79:63;
  ctx.font='900 '+(season?44:28)+'px '+family;
  ctx.textAlign='center';
  ctx.lineWidth=4;
  ctx.strokeStyle='#0a1530';
  ctx.strokeText(mark,50,baseline,43);
  ctx.fillStyle=season?'#ffdf64':'#ffffff';
  ctx.fillText(mark,50,baseline,43);
  ctx.restore();
}
