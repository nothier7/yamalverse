export const gameStride = (count:number) => count<=12 ? 1 : count<=60 ? 5 : count<=120 ? 10 : 20;

export function gameCheckpoints(count:number, step:1|5|10|20|25=gameStride(count)) {
  const stops=[1];
  for (let i=step; i<count; i+=step) if (i>1) stops.push(i);
  if (count>1) stops.push(count);
  return stops;
}

type Entry = {player:string; value:number|null; previous?:number|null};
type Standing = {rank:number|null; width:number; slot:number};
type Stop<T> = {at:number; label?:string; rows:T[]};
const clamp = (n:number) => Math.max(0,Math.min(1,n));
const smooth = (n:number) => (1-Math.cos(Math.PI*clamp(n)))/2;

// The first 38% holds the player and score, even for a score of zero.
export const barExtent = (width:number) => 0.38+0.62*width;
const scanStart=0.04, scanTime=0.56, rollDelay=0.04, rollTime=0.25;

type Cue = {from:number|null; gain:number; pickup:number; oldSlot:number};
function count(cue:Cue,beat:number) {
  return cue.from===null ? null : cue.from+cue.gain*smooth((beat-cue.pickup-rollDelay)/rollTime);
}

// Invert the easing curve at the half-integer where a counter ticks up.
function tick(cue:Cue,added:number) {
  if (added<=0) return 0;
  return cue.pickup+rollDelay+rollTime*Math.acos(1-(2*added-1)/cue.gain)/Math.PI;
}

// Rounding can produce several temporary ties in one beat. Use the last
// tie-break, so the challenged player cannot catch up during the pass.
function overtake(a:Cue,b:Cue) {
  if(a.from===null || b.from===null || a.from+a.gain<=b.from+b.gain) return 0.5;
  for(let added=b.gain; added>=0; added--) {
    const lead=tick(a,b.from+added+1-a.from);
    if (lead>tick(b,added)) return lead;
  }
  return 0;
}

function planBeat(rows:(Entry & Standing)[],before:(Entry & Standing)[],scale:number,zero:boolean) {
  const cues=rows.map(row=>{
    const prior=before.find(r=>r.player===row.player);
    const from=zero && row.value!==null ? 0 : prior ? prior.value : row.previous ?? null;
    const gain=from===null || row.value===null ? 0 : row.value-from;
    const pickup=scanStart+scanTime*(1-barExtent((from ?? 0)/scale));
    return {from,gain,pickup,oldSlot:prior?.slot ?? before.length};
  });
  // A single permutation keeps whole groups together through a multi-way pass.
  let switchAt=before.some(p=>!rows.some(r=>r.player===p.player)) ? 0.46 : 0;
  for (const [i,cue] of cues.entries()) {
    for (const lower of cues.slice(i+1)) {
      if (cue.oldSlot>lower.oldSlot) switchAt=Math.max(switchAt,overtake(cue,lower));
    }
  }
  return {cues,switchAt};
}

// A single scale for the whole film keeps unchanged scores still.
export function raceMotion<T extends Entry>(input:Stop<T>[], seconds?:number, {fromZero=false}={}) {
  if (!input.length) throw Error('Missing race checkpoints');
  const scale=Math.max(1,...input.flatMap(s=>s.rows.map(r=>r.value ?? 0)))*1.05;
  const order=new Map<string,number>();
  const stops=input.map(({at,label,rows})=>{
    const sorted=rows.toSorted((a,b)=>(b.value ?? -1)-(a.value ?? -1)
      || (order.get(a.player) ?? Infinity)-(order.get(b.player) ?? Infinity));
    order.clear();
    const visible=sorted.slice(0,5).map((entry,slot)=>{
      order.set(entry.player,slot);
      const rank=entry.value===null ? null : sorted.findIndex(r=>r.value===entry.value)+1;
      return {...entry,rank,slot,width:(entry.value ?? 0)/scale};
    });
    return {at,label,rows:visible};
  });
  const beats=stops.length-(fromZero?0:1);
  const duration=seconds ?? Math.min(60,Math.max(4,2+beats*4));
  const interval=(duration-2)/Math.max(1,beats);
  const plan=stops.map(({rows},i)=>planBeat(rows,stops[Math.max(0,i-1)].rows,scale,fromZero && i===0));
  // First visible count-up in the final transition.
  const firstChange=Math.min(1,...plan[plan.length-1].cues.filter(c=>c.gain>0).map(c=>tick(c,1)));
  const travel=beats ? 1+(beats-1+firstChange)*interval : 0;
  return {stops,scale,duration,interval,travel,plan,fromZero};
}

type Motion<T extends Entry> = {
  stops:Stop<T & Standing>[]; interval:number; duration:number; scale:number;
  plan:ReturnType<typeof planBeat>[]; fromZero:boolean;
};

// The same time produces the same pixel positions on replay, seek and export.
export function sampleMotion<T extends Entry>(film:Motion<T>,seconds:number) {
  const {stops,interval,scale,fromZero}=film;
  const beats=stops.length-(fromZero?0:1);
  const t=Math.min(beats, Math.max(0,(seconds-1)/interval));
  const index=Math.max(0,Math.ceil(t)-(fromZero?1:0));
  const now=stops[index];
  const before=stops[Math.max(0,index-1)];
  const {cues,switchAt}=film.plan[index];
  const beat=t===0 && fromZero ? 0 : t-Math.ceil(t)+1;
  const sweep=clamp((beat-scanStart)/scanTime);
  const shift=smooth((beat-switchAt)/0.2);
  const glow=smooth(beat/0.06)*(1-smooth((beat-0.89)/0.11));
  const rows=now.rows.map((row,i)=>{
    const {gain,pickup,oldSlot}=cues[i];
    const value=row.value===null ? null : count(cues[i],beat) ?? row.value;
    const age=beat-pickup;
    const flash=gain>0 ? smooth(age/0.12)*(1-smooth((age-0.14)/0.16)) : 0;
    return {...row, value:value===null?null:Math.round(value),width:(value ?? 0)/scale,
      gain,flash, opacity:oldSlot<before.rows.length?1:shift, slot:oldSlot+(row.slot-oldSlot)*shift};
  });
  if (shift<1) {
    for (const row of before.rows) {
      if (!now.rows.some(r=>r.player===row.player)) {
        rows.push({...row,slot:row.slot+(before.rows.length-row.slot)*shift,gain:0,flash:0,opacity:1-shift});
      }
    }
  }
  return {index,at:now.at,label:now.label,rows,progress:beats?t/beats:1,sweep,glow};
}
