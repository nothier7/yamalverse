import { Check, LockKeyhole } from 'lucide-react';
import type { RacePreview } from '../comparison/raceCanvas';

export const looks = [
  { name:'Yamalverse', backdrop:'#192d54', sheet:'#0c152d', track:'#263658', colors:{yamal:'#76b4ff',messi:'#ff789c',ronaldo:'#ffcf59'} },
  { name:'Floodlights', backdrop:'#143e3f', sheet:'#081c23', track:'#24444a', colors:{yamal:'#88ffb6',messi:'#bc99ff',ronaldo:'#57dcff'} },
  { name:'Extra time', backdrop:'#512035', sheet:'#210f20', track:'#4a2536', colors:{yamal:'#ffd875',messi:'#ff7979',ronaldo:'#a0bdff'} },
] satisfies Omit<RacePreview, 'handle'>[];

export default function Design({index,handle,choose,changeHandle}:{
  index:number; handle:string; choose:(index:number)=>void; changeHandle:(value:string)=>void;
}) {
  return <div className="space-y-5">
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-slate-300">Color palette</legend>
      <div className="grid grid-cols-3 gap-2">
        {looks.map((look,i)=><button type="button" key={look.name} aria-label={look.name + (i===0?'':' · Creator preview')} onClick={()=>choose(i)} aria-pressed={index===i}
          className="group flex flex-col gap-2 text-left text-xs font-semibold text-slate-200 hover:text-white">
          <span className="relative flex w-full flex-col gap-1.5 rounded-lg border border-white/15 p-3.5 transition-colors group-aria-pressed:border-sky-300 group-aria-pressed:ring-1 group-aria-pressed:ring-sky-300"
            style={{backgroundColor:look.sheet}}>
            {Object.values(look.colors).map((color,j)=><span key={color} className="h-1.5 rounded-[2px]" style={{backgroundColor:color,width:(72-j*17)+'%'}}/>)}
            {index===i && <Check size={14} className="absolute right-2 bottom-2 text-sky-200"/>}
          </span>
          <span className="inline-flex items-center gap-1">{look.name}{i!==0 && <LockKeyhole aria-hidden="true" size={11} className="text-amber-200"/>}</span>
        </button>)}
      </div>
    </fieldset>
    <label className="block text-sm font-medium text-slate-300">
      <span className="mb-2 flex items-center gap-2">Your handle <LockKeyhole size={13} className="text-amber-200"/></span>
      <span className="flex min-h-11 items-center rounded-lg border border-white/15 bg-[#080f22] px-3 focus-within:border-sky-300">
        @<input aria-label="Your handle" maxLength={18} autoCapitalize="none" spellCheck={false} autoComplete="off" placeholder="yourpage" value={handle}
          onChange={e=>changeHandle(e.target.value.replace(/[^a-z0-9_.]/gi,''))}
          className="min-w-0 flex-1 pl-1 text-base text-white outline-none placeholder:text-slate-500"/>
      </span>
    </label>
    <p className="text-sm leading-5 text-slate-300">Try your colors and handle on the graphic. They stay on this device. Custom exports and saved presets are planned for Creator.</p>
    <button type="button" disabled={!index && !handle} onClick={()=>{choose(0);changeHandle('');}}
      className="min-h-10 text-sm font-semibold text-sky-200 hover:underline disabled:text-slate-500">Restore Yamalverse design</button>
  </div>;
}
