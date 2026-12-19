import { ArrowUpRight, Coffee } from 'lucide-react';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Support the Site',
  description: 'Support Yamalverse and help it grow.',
  alternates: { canonical: '/support' },
  openGraph: {
    title: 'Support Yamalverse',
    description: 'Support Yamalverse and help it grow.',
    url: '/support',
    images: ['/og-image.jpeg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Support Yamalverse',
    description: 'Support Yamalverse and help it grow.',
    images: ['/og-image.jpeg'],
  },
};

export default function SupportPage() {
  return (
    <main className="mx-auto max-w-2xl px-4 py-12 sm:py-20">
      <h1 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Support Yamalverse</h1>
      <p className="mt-4 text-base leading-7 text-slate-200">
        Yamalverse is an independent fan project. Every match, comparison and share card is free to use.
      </p>
      <section className="my-8 border-y border-white/15 py-7">
        <h2 className="text-xl font-semibold text-white">Help keep the archive free</h2>
        <p className="mt-2 leading-7 text-slate-300">
          Contributions help cover hosting and the time it takes to check historical match reports.
          You can see exactly <Link href="/methodology" className="text-indigo-200 underline underline-offset-4">which stats we’ve recorded</Link>.
        </p>
        <a href="https://buymeacoffee.com/yamalverse" target="_blank" rel="noopener noreferrer"
          className="mt-5 inline-flex min-h-12 items-center gap-2 rounded-lg bg-amber-200 px-5 font-semibold text-slate-950 hover:bg-amber-100">
          <Coffee aria-hidden="true" className="size-5" /> Buy me a coffee <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>
        <p className="mt-3 text-xs leading-5 text-slate-300">Optional contribution. Payment is handled on Buy Me a Coffee, not on Yamalverse.</p>
      </section>
      <h2 className="text-xl font-semibold text-white">Other ways to help</h2>
      <p className="mt-2 leading-7 text-slate-300">
        Share a <Link href="/big-games" className="text-indigo-200 underline">Big Games card</Link> with other fans or{' '}
        <Link href="/feedback?type=correction" className="text-indigo-200 underline">send a missing match report</Link>.
      </p>
    </main>
  );
}
