import type { Metadata } from 'next';
import { cache } from 'react';
import { buildChart, chartArchive, chartQuery, readChart } from '../lib/chartBuilder';
import { formatMatchDate } from '../lib/matchSummary';
import { readMatches, type MatchIndexProps } from '../matches/readView';
import Editor from './Editor';

const title = 'Lamine Yamal Chart Builder';
const canonical = '/chart-builder';
const readRows = cache(async () => chartArchive(await readMatches() ?? []));

async function readSelection(search: MatchIndexProps['searchParams']) {
  const [rows, query] = await Promise.all([readRows(), search]);
  return { rows, initial: readChart(query, rows) };
}

export async function generateMetadata({ searchParams }: MatchIndexProps): Promise<Metadata> {
  const { rows, initial } = await readSelection(searchParams);
  const chart = buildChart(rows, initial);
  const last = chart.matches.at(-1);
  const query = chartQuery(initial);
  const values = chart.series.map(s =>
    `${s.label}: ${s.total ?? 'unavailable'} (${s.coverage}/${chart.matches.length} matches)`).join(' · ');
  const description = last
    ? `Lamine Yamal · ${chart.team} · ${chart.period} through ${formatMatchDate(last.date, 'full')}. ${values}.`
    : 'Plot goals, assists, dribbles and minutes for Barcelona or Spain. Share the chart or save a PNG.';
  const mode = chart.view === 'form' ? 'Per match' : 'Running total';
  const images = chart.hasData ? [{
    url: canonical + '/preview?' + query, type: 'image/png', width: 1200, height: 630,
    alt: `${mode} ${chart.style} chart. ${description}`,
  }] : ['/og-image.jpeg'];
  const url = rows.length ? canonical + '?' + query : canonical;
  return {
    title, description, alternates: { canonical },
    openGraph: { type: 'website', siteName: 'Yamalverse', title, description, url, images },
    twitter: { card: 'summary_large_image', title, description, images },
  };
}

export default async function ChartBuilder({ searchParams }: MatchIndexProps) {
  const { rows, initial } = await readSelection(searchParams);
  return <main className="mx-auto w-full max-w-6xl px-4 pt-6 pb-14 text-white sm:px-6 sm:pt-9"
    style={{ fontFamily: 'var(--font-geist-sans), sans-serif' }}>
    <header className="mb-5 sm:mb-7">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Chart builder</h1>
      <p className="mt-1.5 text-sm text-slate-300 sm:text-base">Plot one or two stats from Lamine Yamal’s match log.</p>
    </header>
    {rows.length ? <Editor key={chartQuery(initial).toString()} rows={rows} initial={initial}/>
      : <p role="alert" className="text-slate-300">The match log is unavailable. Try refreshing the page.</p>}
  </main>;
}
