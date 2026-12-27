import Link from 'next/link';
import type { ReactNode } from 'react';

const scopes = [
  { id: 'international', label: 'International', href: '/young-stars' },
  { id: 'club', label: 'Club', href: '/young-stars/club' },
];

export default function StarHeader({ scope, children }: { scope: 'club' | 'international'; children: ReactNode }) {
  return (
    <header className="mb-6">
      <p className="mb-2 text-xs font-semibold tracking-[.18em] text-[#ffcf59] uppercase">
        {scope === 'club' ? 'Senior club football' : 'Senior internationals'}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Young stars</h1>
        <nav aria-label="Young stars comparisons" className="flex border-b border-white/15 text-sm font-semibold">
          {scopes.map(({ id, label, href }) => (
            <Link key={id} href={href} aria-current={scope === id ? 'page' : undefined}
              className="-mb-px flex min-h-11 items-center border-b-2 border-transparent px-4 text-slate-300 transition-colors hover:text-white aria-[current=page]:border-[#ffcf59] aria-[current=page]:text-white">
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <p className="mt-2 text-[15px] text-slate-200 sm:text-lg">{children}</p>
    </header>
  );
}
