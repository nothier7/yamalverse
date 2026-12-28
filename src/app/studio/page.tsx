import type { Metadata } from 'next';
import Link from 'next/link';
import { ChartNoAxesCombined, PanelsTopLeft } from 'lucide-react';
import { getRaceSnapshot, raceData } from '../comparison/raceData';
import { readMatches, type MatchIndexProps } from '../matches/readView';
import { studioShell } from './shell';
import Editor, { SharedEditor } from './Editor';
import { comparisonArtwork, readArtwork, topRightArtwork } from '../lib/studioArtwork';
import { getShootingLog } from '../lib/queries/getMatchLog';
import { cachedSnapshot } from '../lib/chartSnapshot';
import { studioGraphic, studioGraphics } from '../lib/chanceStudio';
import GraphicEditor from './GraphicEditor';

const title = 'Lamine Yamal Creator Studio · Football videos and graphics';
const description = 'Create Lamine Yamal graphics and videos. Share Messi and Ronaldo comparisons, Top Right Lamine scatter plots and radars, assist networks and expected assists.';
const images = ['/og-image.jpeg'];
export const metadata: Metadata = {
  title, description, alternates: { canonical: '/studio' },
  openGraph: { type: 'website', title, description, url: '/studio', images, siteName: 'Yamalverse' },
  twitter: { card: 'summary_large_image', title, description, images },
};

async function graphicFor(query: Awaited<MatchIndexProps['searchParams']>) {
  const project = readArtwork(query);
  if (project?.kind === 'top-right') {
    const { season, league } = project.view;
    const snapshot = await cachedSnapshot(season, league === 'La Liga').catch(() => null);
    return snapshot && topRightArtwork(project, snapshot);
  }
  if (project?.kind === 'comparison') {
    const result = await getRaceSnapshot(project.rival, project.selection);
    return result && comparisonArtwork(project, result.race);
  }
  if (!studioGraphics.some(view => view === query.graphic)) return null;
  const rows = await getShootingLog();
  return rows && studioGraphic(rows, query);
}

export default async function Page({ searchParams }: MatchIndexProps) {
  const query = await searchParams;
  const graphics = query.graphic !== undefined;
  const chart = graphics ? await graphicFor(query) : null;
  const data = graphics ? null : raceData(await readMatches(), 'both');
  const shared = process.env.YV_PRERENDER_SHELL === 'true' && query.__yv_shell === '1';
  const shell = studioShell(shared ? {} : query);
  const link = 'inline-flex min-h-10 items-center gap-2 text-sm font-medium text-slate-300 hover:text-white aria-[current=page]:text-teal-200';
  const pitch = chart?.kind === 'top-right' ? chart : null;
  return <main data-yv-studio={pitch ? studioShell({}).snapshot : data ? shell.snapshot : undefined}
    data-yv-pitch={pitch ? pitch.view.chart + ':' + pitch.snapshot.season + ':' + pitch.snapshot.cutoff : undefined}
    className="mx-auto max-w-[1160px] px-3 pb-14 pt-5 text-white sm:px-6 sm:pt-7">
    <header className="mb-4 flex flex-wrap items-center justify-between gap-x-4">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Creator Studio</h1>
      <nav className="flex flex-wrap gap-x-5" aria-label="Studio editors">
        <Link className={link} href="/studio" prefetch={false}
          aria-current={!graphics ? 'page' : undefined}>Comparison videos</Link>
        <Link className={link} href="/studio?graphic=comparison&rival=messi" prefetch={false}
          aria-current={chart?.kind === 'comparison' ? 'page' : undefined}>Comparison graphics</Link>
        <Link className={link} href="/studio?graphic=top-right" prefetch={false}
          aria-current={chart?.kind === 'top-right' ? 'page' : undefined}>Top Right Lamine</Link>
        <Link className={link} href="/studio?graphic=network" prefetch={false}
          aria-current={chart?.kind === 'chance' ? 'page' : undefined}>Chance graphics</Link>
        <Link className={link} href="/stat-cards" prefetch={false}><PanelsTopLeft size={16}/>Match cards</Link>
        <Link className={link} href="/chart-builder" prefetch={false}><ChartNoAxesCombined size={16}/>Chart builder</Link>
      </nav>
    </header>
    {graphics ? chart ? <GraphicEditor chart={chart} enabled={shell.enabled}/> :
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
