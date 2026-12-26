'use client';

import { useRouter } from 'next/navigation';
import { track } from '../lib/engagement';

export default function Filter({ label, value, choices }: {
  label: string; value: string; choices: { href: string; name: string }[];
}) {
  const router = useRouter();
  return (
    <select aria-label={label} value={value} onChange={event => {
      track('filter');
      router.push(event.currentTarget.value, { scroll: false });
    }} className="min-h-11 w-full min-w-0 cursor-pointer truncate rounded-lg border border-white/15 bg-slate-900 px-2 text-sm text-white focus-visible:outline-2 focus-visible:outline-indigo-300">
      {choices.map(choice => <option key={choice.href} value={choice.href}>{choice.name}</option>)}
    </select>
  );
}
