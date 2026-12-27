import { ChevronDown, Minus, Plus } from 'lucide-react';
import { ageLabel } from '../lib/careerRace';
import { languageNames, siteLanguages } from '../lib/siteLanguages';
import type { Project, StudioView } from '../lib/creatorStudio';

type Choices<T extends string> = {label:string; value:T; options:readonly (readonly [T,string])[]; change:(v:T)=>void};
const labelClass = 'text-sm font-medium text-slate-300';
const field = 'min-h-11 rounded-lg border border-white/15 bg-[#111d37] text-sm font-medium text-white';
function Choice<T extends string>({label,value,options,change}:Choices<T>) {
  return <fieldset className="min-w-0">
    <legend className={labelClass+' mb-2'}>{label}</legend>
    <div className="flex rounded-lg bg-[#080f22] p-1">
      {options.map(([id,title])=><button key={id} type="button" aria-pressed={value===id} onClick={()=>change(id)}
        className="min-h-10 flex-1 rounded-md px-1 text-[13px] font-medium text-slate-300 transition-colors hover:text-white aria-pressed:bg-[#293a5a] aria-pressed:text-white sm:text-sm">
        {title}
      </button>)}
    </div>
  </fieldset>;
}

function Select<T extends string>({label,value,options,change}:Choices<T>) {
  return <label className={labelClass+' grid min-w-0 gap-2'}>
    {label}
    <span className="relative">
      <select className={field+' w-full cursor-pointer appearance-none pr-7 pl-2.5'} value={value} onChange={e=>{
        const item=options.find(([key])=>key===e.target.value);
        if(item) change(item[0]);
      }}>{options.map(([id,title])=><option key={id} value={id}>{title}</option>)}</select>
      <ChevronDown size={15} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2"/>
    </span>
  </label>;
}

export default function Controls({view,update}:{view:StudioView;update:(patch:Partial<Project>)=>void}) {
  const {race,selected}=view;
  const {rival,team,locale,stat,at,mode}=selected;
  const games=mode==='games';
  const label=games ? at+' '+(at===1?'game':'games') : ageLabel(at);
  const step='grid size-9 shrink-0 place-items-center rounded-md border border-white/15 hover:bg-white/10 disabled:opacity-30';

  return <div className="grid gap-4">
    <Choice label="Compare Yamal with" value={rival} change={rival=>update({rival})}
      options={[['both','Messi + CR7'],['messi','Messi'],['ronaldo','Ronaldo']]}/>
    <Choice label="Statistic" value={stat} change={stat=>update({stat})}
      options={[['ga','Goals + assists'],['goals','Goals'],['assists','Assists']]}/>
    <div className="grid grid-cols-2 gap-3">
      <Select label="Appearances" value={team} change={team=>update({team,at:null})}
        options={[['all','Club & country'],['club','Club only'],['international','Country only']]}/>
      <Select label="Export language" value={locale} change={locale=>update({locale})}
        options={siteLanguages.map(code=>[code,languageNames[code]])}/>
    </div>
    <Choice label="Compare at" value={mode} change={mode=>update({mode,at:null})}
      options={[['games','Same games'],['age','Same age']]}/>
    <div>
      <div className="flex items-center justify-between text-sm">
        <label htmlFor="studio-cutoff" className="font-medium tabular-nums">{label}</label>
        <button type="button" onClick={()=>update({at:null})} disabled={at===race.max}
          className="min-h-8 text-[13px] text-sky-200 enabled:hover:underline disabled:text-slate-400">
          {at===race.max ? 'Latest shared cutoff' : 'Jump to latest'}
        </button>
      </div>
      <div className="mt-1 flex items-center gap-3">
        <button type="button" className={step} aria-label={games?'One game earlier':'One day earlier'} disabled={at<=race.min} onClick={()=>update({at:at-1})}><Minus size={16}/></button>
        <input type="range" id="studio-cutoff" aria-label="Comparison cutoff" aria-valuetext={label} min={race.min} max={race.max} step={1}
          value={at} className="h-10 min-w-0 flex-1 cursor-pointer accent-[#88c5ff]" onChange={e=>update({at:e.currentTarget.valueAsNumber})}/>
        <button type="button" className={step} aria-label={games?'One game later':'One day later'} disabled={at>=race.max} onClick={()=>update({at:at+1})}><Plus size={16}/></button>
      </div>
    </div>
    {race.limited && <p className="text-xs text-slate-300">The slider stops at the last point covered for all selected players.</p>}
  </div>;
}
