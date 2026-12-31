import type { DisplayEntry } from './racePresentation.ts';

// Sporting affiliations, not birthplace or club country. The IDs stay with
// the player through transfers. Omit the chip until an entrant is verified.
// Sources: supplied clip, UEFA/FIFA/CAF squads, DFB Datencenter, La Liga,
// Serie A and club rosters. Use the sporting nationality, not eligibility.
const affiliations = [
  ['ES','yamal','p_2e0FPo','p_2WCkgQ','p_3Q4cON','p_3cON52','p_3sJ0Ji','p_3b7jEz','p_40qdIy',
    'p_0AaeSg','p_2GVvtq','p_0zIMoi','p_1YmTii','p_1Xk5JK','p_1EvcZJ','p_3xEYEY'],
  ['AR','messi','p_16jERU','p_1STDeC','p_3yMbwU'],
  ['PT','ronaldo','p_0pG7uM','p_0hSwTd','p_17yWWC'],
  ['CI','p_1SIUEE','p_4BqgCG','p_1nzQD9'],
  ['NO','p_3wmmvm','p_3WzTQX'],
  ['BE','p_4OENcP','p_0gyPDI'],
  ['FR','p_2HDCEW','p_217YMB','p_3ZaT4X','p_3LVhBd','p_27qUDv','p_3XciD6'],
  ['DE','p_1ntSR4','p_1E6mbi','p_2QcUKx','p_06lEAz','p_2Crnq3','p_1hO2yI'],
  ['IT','p_44VTDO','p_0j0IkP','p_0sM49c'],
  ['BR','p_2DQMAL','p_2LE0rN','p_45Flbu'],
  ['ENG','p_4SOI8C','p_4A3eca','p_2GtD0C','p_2ASvp8'],
  ['TR','p_3mrDnB','p_1Fu3UE','p_4Kpucs'],
  ['HR','p_1iJGKA','p_22x1OI','p_277DkO'],
  ['MA','p_43V8Wh','p_2ySwt7','p_4gGVvq'],
  ['CF','p_0wfhzt'], ['GE','p_3OTiDD'], ['GM','p_0DiQ2L'], ['CA','p_0cVeyV'],
  ['NL','p_3lf3TC'], ['AT','p_30L5kP'], ['CZ','p_0mvFmY'], ['XK','p_1X4SzU'],
  ['CO','p_3cmo8f'], ['GH','p_1qIZBJ'], ['GN','p_1LqpX3'],
] as const;
type Country = typeof affiliations[number][0];
const flags = new Map<string,Country>();
for (const [country,...ids] of affiliations) {
  for (const id of ids) flags.set(id,country);
}

export function identityCrest(row:DisplayEntry) {
  const path = row.crest;
  return path && /^\/(?:(?:crests|race)\/[a-z0-9-]+\.(?:png|webp)|spain\.png)$/.test(path) ? path : undefined;
}

function shield(ctx:CanvasRenderingContext2D,row:DisplayEntry,family:string) {
  const label = row.flag ? {yamal:'LY',messi:'LM',ronaldo:'CR7'}[row.flag]
    : row.crest==='/spain.png' ? 'ESP' : row.crest==='/crests/barcelona.png' ? 'FCB'
    : row.context.normalize('NFD').replace(/[^a-z]/gi,'').slice(0,3).toUpperCase();
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-38,-39); ctx.quadraticCurveTo(0,-49,38,-39);
  ctx.lineTo(36,4); ctx.quadraticCurveTo(35,30,0,44);
  ctx.quadraticCurveTo(-35,30,-36,4); ctx.closePath();
  ctx.fillStyle='#0b1431'; ctx.fill();
  ctx.strokeStyle='#eff6ff'; ctx.lineWidth=3; ctx.stroke();
  ctx.clip();
  ctx.fillStyle=row.color;
  ctx.fillRect(-38,-46,76,16);
  for (let i=-1;i<=1;i++) ctx.fillRect(i*22-6,14,12,28);
  ctx.fillStyle='#fff'; ctx.font='800 30px '+family; ctx.textAlign='center';
  ctx.textBaseline='middle'; ctx.fillText(label,0,-6,65);
  ctx.restore();
}

function flag(ctx:CanvasRenderingContext2D,country:Country) {
  const white='#fff', red='#df1733', blue='#123e8b', gold='#ffcf27', green='#079653';
  const rect=(color:string,x=-20,y=-20,w=40,h=40)=>{
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  };
  const disc=(color:string,x:number,y:number,r:number)=>{
    ctx.fillStyle=color;
    ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill();
  };
  const vertical=(a:string,b:string,c:string)=>{rect(b);rect(a,-20,-20,13);rect(c,7,-20,13);};
  const horizontal=(a:string,b:string,c:string)=>{rect(b);rect(a,-20,-20,40,13);rect(c,-20,7,40,13);};
  const cross=(color:string,left:number,w:number)=>{
    rect(color,left-w/2,-20,w,40);rect(color,-20,-w/2,40,w);
  };
  const star=(color:string,x:number,y:number,r:number)=>{
    ctx.fillStyle=color;ctx.beginPath();
    for(let i=0;i<10;i++) {
      const d=i%2?r*0.42:r;
      ctx.lineTo(x+Math.sin(i*Math.PI/5)*d,y-Math.cos(i*Math.PI/5)*d);
    }
    ctx.closePath();ctx.fill();
  };
  ctx.save();
  ctx.translate(-28,28);
  disc('#07142b',0,0,22);disc(white,0,0,20);
  ctx.beginPath();ctx.arc(0,0,19,0,Math.PI*2);ctx.clip();
  switch(country) {
    case 'ES': rect(red);rect(gold,-20,-10,40,20);rect(red,-9,-4,7,8);rect(white,-7,-3,3,4);break;
    case 'AR': horizontal('#75b8eb',white,'#75b8eb');disc('#edab12',0,0,4);break;
    case 'PT': rect(red);rect('#007a4e',-20,-20,16);disc(gold,-4,0,6);disc(red,-4,0,4);rect(white,-6,-3,4,5);break;
    case 'CI': vertical('#ff8124',white,green);break;
    case 'NO': rect('#cc1235');cross(white,-4,10);cross('#00205b',-4,5);break;
    case 'BE': vertical('#111',gold,red);break;
    case 'FR': vertical('#002395',white,red);break;
    case 'DE': horizontal('#101010',red,gold);break;
    case 'IT': vertical(green,white,red);break;
    case 'ENG': rect(white);cross('#d61226',0,7);break;
    case 'AT': horizontal(red,white,red);break;
    case 'NL': horizontal('#b71931',white,blue);break;
    case 'GN': vertical(red,gold,green);break;
    case 'GH': horizontal(red,gold,green);star('#111',0,0,7);break;
    case 'CO': rect(gold);rect(blue,-20,0,40,10);rect(red,-20,10,40,10);break;
    case 'TR': rect(red);disc(white,-4,0,10);disc(red,-1,0,8);star(white,9,0,5);break;
    case 'MA':
      rect('#c1272d');ctx.strokeStyle='#006233';ctx.lineWidth=2;ctx.beginPath();
      for(let i=0;i<5;i++) ctx.lineTo(Math.sin(i*Math.PI*0.8)*12,-Math.cos(i*Math.PI*0.8)*12);
      ctx.closePath();ctx.stroke();break;
    case 'GM': horizontal(red,white,green);rect(blue,-20,-5,40,10);break;
    case 'CF':
      rect(blue);rect(white,-20,-10,40,10);rect(green,-20,0,40,10);rect(gold,-20,10,40,10);
      rect(red,-4,-20,8,40);star(gold,-8,-13,4);break;
    case 'HR':
      horizontal(red,white,blue);
      for(let i=0;i<25;i++) rect(i%2?white:red,i%5*3-7.5,Math.floor(i/5)*3-8,3,3);
      rect(blue,-6,-10,12,2);break;
    case 'GE':
      rect(white);cross(red,0,7);
      for (const x of [-10,10]) for (const y of [-10,10]) {
        rect(red,x-4,y-1,8,2);rect(red,x-1,y-4,2,8);
      }
      break;
    case 'CA':
      rect(red);rect(white,-10,-20,20);
      ctx.fillStyle=red;ctx.beginPath();
      for (const [x,y] of [[0,-10],[3,-5],[5,-6],[4,0],[9,-3],[8,1],[10,2],[5,6],[1,6],[1,10],
        [-1,10],[-1,6],[-5,6],[-10,2],[-8,1],[-9,-3],[-4,0],[-5,-6],[-3,-5]]) ctx.lineTo(x,y);
      ctx.fill();break;
    case 'CZ':
      rect(white);rect(red,-20,0,40,20);
      ctx.fillStyle=blue;ctx.beginPath();ctx.moveTo(-20,-20);ctx.lineTo(1,0);ctx.lineTo(-20,20);ctx.fill();break;
    case 'BR':
      rect(green);ctx.fillStyle=gold;ctx.beginPath();ctx.moveTo(-18,0);ctx.lineTo(0,-12);
      ctx.lineTo(18,0);ctx.lineTo(0,12);ctx.fill();disc('#002776',0,0,7);break;
    case 'XK':
      rect('#244fa3');
      for(let i=-2.5;i<=2.5;i++) star(white,5*i,-10+i*i*0.6,2);
      ctx.fillStyle=gold;ctx.beginPath();ctx.moveTo(-10,2);ctx.lineTo(0,-5);ctx.lineTo(9,3);
      ctx.lineTo(5,7);ctx.lineTo(-2,7);ctx.lineTo(-5,12);ctx.fill();break;
  }
  ctx.restore();
}

// Draw in a 100×100 box so the flag stays pinned to the crest during overtakes.
export function drawIdentity(ctx:CanvasRenderingContext2D,row:DisplayEntry,icon:HTMLImageElement|undefined,
  x:number,y:number,size:number,family:string) {
  const season=(row.crest==='/spain.png' || row.crest==='/crests/barcelona.png') && /^\d{4}(?:\/\d{2})?$/.test(row.id);
  const country=flags.get(row.player) ?? (season?'ES':undefined);
  ctx.save();
  ctx.translate(x,y);
  ctx.scale(size/100,size/100);
  ctx.save();
  if(country) ctx.translate(4,-4);
  if(icon && icon.width && icon.height) {
    const factor=90/Math.max(icon.width,icon.height);
    const w=icon.width*factor,h=icon.height*factor;
    ctx.drawImage(icon,-w/2,-h/2,w,h);
  } else shield(ctx,row,family);
  ctx.restore();
  if(country) flag(ctx,country);
  ctx.restore();
}
