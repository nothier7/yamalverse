import type { Metadata } from 'next';
import Link from 'next/link';
import { formatMatchDate } from '../lib/matchSummary';
import { STORIES, europeanAnalysis, finalsAnalysis } from '../lib/insights';
import { getStoryRecord } from '../lib/queries/getRecords';
import { clasicoAnalysis } from '../lib/clasico';

const title = 'Lamine Yamal Insights & Match Analysis';
const description = 'Read original analysis of Lamine Yamal’s performances for Barcelona and Spain, with interactive charts and the match logs behind each comparison.';
const url = '/insights';
const images = ['/og-image.jpeg'];
export const metadata: Metadata = { title, description, alternates: { canonical: url },
  openGraph: { title, description, url, images }, twitter: { card: 'summary_large_image', title, description, images } };
export const revalidate = 300;

export default async function Insights() {
  const stories = await Promise.all(STORIES.map(async story => {
    const { matches } = await getStoryRecord(story);
    const latest = matches[0].date;
    if (story.slug === 'el-clasico') {
      const { finals } = clasicoAnalysis(matches);
      const figure = { number: finals.totals.per90?.toFixed(2) ?? '–', label: 'G+A per 90 in Clásico finals' };
      return { ...story, latest, figure };
    }
    if (story.slug === 'finals') {
      const { involved, known } = finalsAnalysis(matches);
      return { ...story, latest, figure: { number: known ? `${involved.length}/${known}` : '–', label: 'Finals with a goal or assist' } };
    }
    const figure = { number: europeanAnalysis(matches).all[1].per90?.toFixed(2) ?? '–', label: 'Knockout G+A per 90' };
    return { ...story, latest, figure };
  }));
  return (
    <main className="mx-auto w-full max-w-4xl px-5 py-10 text-white sm:py-14">
      <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">Yamalverse Insights</h1>
      <p className="mt-3 text-slate-300">Lamine Yamal’s career, one question at a time. Every figure links back to the match archive.</p>
      <div className="mt-8 divide-y divide-white/20 border-y border-white/20">
        {stories.map(story => (
          <article key={story.slug}>
            <Link href={`/insights/${story.slug}`} className="group grid items-center gap-5 py-8 sm:grid-cols-[1fr_11rem] sm:gap-10">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-indigo-200">{story.section}</p>
                <h2 className="mt-3 text-balance text-2xl font-semibold leading-tight tracking-tight group-hover:underline sm:text-3xl">
                  {story.title}
                </h2>
                <p className="mt-3 text-sm leading-6 text-slate-300 sm:text-base">{story.deck}</p>
                <p className="mt-4 text-sm text-indigo-200">Read analysis →</p>
              </div>
              <div className="flex items-center gap-4 sm:block sm:border-l sm:border-white/20 sm:ps-6">
                <span className="text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">{story.figure.number}</span>
                <div className="text-sm sm:mt-2">
                  {story.figure.label}
                  <p className="mt-1 text-xs text-slate-300">Through {formatMatchDate(story.latest, 'full')}</p>
                </div>
              </div>
            </Link>
          </article>
        ))}
      </div>
      <Link href="/methodology" className="mt-7 inline-block text-sm text-indigo-200 hover:underline">How we count the stats →</Link>
    </main>
  );
}
