import type { Pacing } from '../lib/barRace';

const field='min-h-10 cursor-pointer rounded-md border border-white/20 bg-[#101a32] px-2 text-sm text-white';

export function TimingChoice<T extends number | 'auto'>({label,value,options,suffix,onChange}:{
  label:string;value:T;options:readonly T[];suffix:string;onChange:(value:T)=>void;
}) {
  return <label className="flex w-full flex-wrap items-center justify-between gap-2 text-sm text-slate-200">
    {label}
    <select className={field} value={value} onChange={e=>{
      const next=options.find(option=>String(option)===e.target.value);
      if(next!==undefined) onChange(next);
    }}>
      {options.map(option=><option key={option} value={option}>{option==='auto'?'Auto':option+' '+suffix}</option>)}
    </select>
  </label>;
}

export function Duration({label,value,onChange}:{label:string;value:Pacing['seconds'];onChange:(value:Pacing['seconds'])=>void}) {
  return <TimingChoice label={label} value={value} onChange={onChange} options={['auto',15,20,30,45,60]} suffix="s"/>;
}
