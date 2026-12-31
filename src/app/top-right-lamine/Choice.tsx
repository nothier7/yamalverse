import { ChevronDown } from 'lucide-react';

export default function Choice({label,value,items,onChange}: {
  label: string; value: string; items: [string,string][]; onChange:(v:string)=>void;
}) {
  return <label className="relative block min-w-0 text-xs text-slate-300">{label}
    <select value={value} className="mt-1 block min-h-10 w-full appearance-none truncate rounded-lg border border-white/15 bg-[#171e40] pl-2.5 pr-7 text-sm font-medium text-white scheme-dark hover:border-indigo-300 focus-visible:outline-2 focus-visible:outline-indigo-300 sm:pl-3"
      onChange={e => onChange(e.target.value)}>
      {items.map(([k,v]) => <option key={k} value={k}>{v}</option>)}
    </select>
    <ChevronDown aria-hidden size={15} className="pointer-events-none absolute bottom-3 right-2"/>
  </label>;
}
