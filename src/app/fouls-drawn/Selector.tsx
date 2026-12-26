'use client';

import { useRouter } from 'next/navigation';
import { track } from '../lib/engagement';

export default function Selector({ label, value, options }: {
  label: string;
  value: string;
  options: { value: string; label: string; href: string }[];
}) {
  const router = useRouter();
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-medium text-slate-300">
      {label}
      <select className="h-10 w-full cursor-pointer rounded-md border border-white/15 bg-[#151b35] px-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-indigo-300"
        value={value} onChange={event => {
          const next = options.find(option => option.value === event.target.value);
          if (next) {
            track('filter');
            router.push(next.href, { scroll: false });
          }
        }}>
        {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
    </label>
  );
}
