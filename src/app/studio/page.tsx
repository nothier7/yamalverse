import type { Metadata } from 'next';
import Link from 'next/link';
import { ChartNoAxesCombined, PanelsTopLeft } from 'lucide-react';
import { raceData } from '../comparison/raceData';
import { readMatches, type MatchIndexProps } from '../matches/readView';
import { studioShell } from './shell';
import Editor, { SharedEditor } from './Editor';
import { studioGraphic } from '../lib/chanceStudio';
import GraphicEditor from './GraphicEditor';

const title = 'Lamine Yamal Creator Studio · Football videos and graphics';
const description = 'Create Lamine Yamal assist networks, heatmaps and finishing graphics, or compare him with Messi and Ronaldo in a video. Download and share your post.';
const images = ['/og-image.jpeg'];
export const metadata: Metadata = {
  title, description, alternates: { canonical: '/studio' },
  openGraph: { type: 'website', title, description, url: '/studio', images, siteName: 'Yamalverse' },
  twitter: { card: 'summary_large_image', title, description, images },
};

export default async function Page({ searchParams }: MatchIndexProps) {
  const [matches, query] = await Promise.all([readMatches(), searchParams]);
  const graphics = query.graphic !== undefined;
  const chart = graphics && matches ? studioGraphic(matches, query) : null;
  const data = graphics ? null : raceData(matches, 'both');
  const shared = process.env.YV_PRERENDER_SHELL === 'true' && query.__yv_shell === '1';
  const shell = studioShell(shared ? {} : query);
  const link = 'inline-flex min-h-10 items-center gap-2 text-sm font-medium text-slate-300 hover:text-white';
  return <main data-yv-studio={data ? shell.snapshot : undefined}
    className="mx-auto max-w-[1160px] px-3 pb-14 pt-5 text-white sm:px-6 sm:pt-7">
    <header className="mb-4 flex flex-wrap items-center justify-between gap-x-4">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Creator Studio</h1>
      <nav className="flex flex-wrap gap-x-5" aria-label="Other editors">
        <Link className={link + ' text-teal-200'} href={graphics ? '/studio' : '/studio?graphic=network'} prefetch={false}>
          {graphics ? 'Comparison videos' : 'Chance graphics'}
        </Link>
        <Link className={link} href="/stat-cards" prefetch={false}><PanelsTopLeft size={16}/>Match cards</Link>
        <Link className={link} href="/chart-builder" prefetch={false}><ChartNoAxesCombined size={16}/>Chart builder</Link>
      </nav>
    </header>
    {graphics && matches ? chart ? <GraphicEditor chart={chart} enabled={shell.enabled}/> :
      <div role="status" className="rounded-xl border border-white/15 bg-[#101a32] p-6">
        <p>No graphic is available for this selection.</p>
        <Link href="/studio?graphic=network" className={link + ' underline'}>Reset to all assists</Link>
      </div> : data?.opponents.rival === 'both'
      ? shared && shell.snapshot === 'public'
        ? <SharedEditor data={{ yamal: data.yamal, archive: data.opponents.archive }} />
        : <Editor automatic={shell.automatic} enabled={shell.enabled} initial={shell.initial}
          data={{ yamal: data.yamal, archive: data.opponents.archive }} />
      : <p role="alert">The match log is unavailable. Please refresh to try again.</p>}
  </main>;
}
