import type { HomeInsightViewModel } from '../lib/ai-insights/getLatestHomeInsight';
import Link from 'next/link';
import type { RecentMatchRow } from '../lib/queries/getRecentMatches';
import { archiveBriefing } from '../lib/briefing';
import { formatMatchDate } from '../lib/matchSummary';

const UPDATE_DATE = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
});

export default function AIInsightCard({ insight, recent }: { insight: HomeInsightViewModel | null; recent: RecentMatchRow[] }) {
  const updatedAt = new Date(insight?.generated_at ?? '');
  if (!insight || insight.isStale || !Number.isFinite(+updatedAt) || (recent[0] && +updatedAt < Date.parse(recent[0].date))) {
    const form = archiveBriefing(recent);
    if (!form) return null;
    return (
      <aside aria-labelledby="home-insight-title" className="min-w-0 border-t border-white/10 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
        <p className="text-xs text-slate-300">Form guide · Through <time dateTime={form.date}>{formatMatchDate(form.date, 'full')}</time></p>
        <h2 id="home-insight-title" className="mt-2 text-lg leading-snug font-semibold text-white">{form.headline}</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-300">{form.detail}</p>
        <Link href="/matches" className="mt-2 inline-block py-2 text-sm font-medium text-indigo-200 hover:underline">See the match log →</Link>
      </aside>
    );
  }

  return (
    <aside aria-labelledby="home-insight-title"
      className="min-w-0 border-t border-white/10 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 id="home-insight-title" className="text-sm font-semibold text-white">AI insight</h2>
          <time dateTime={insight.generated_at} className="text-xs text-slate-400">
            Updated {UPDATE_DATE.format(updatedAt)}
          </time>
      </div>

      <h3 className="mt-2 text-lg leading-snug font-semibold text-white">{insight.headline}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-300">{insight.summary}</p>
      {(insight.bullets.length > 0 || insight.sources.length > 0) && (
            <details className="mt-3 text-sm">
              <summary className="w-fit cursor-pointer rounded-sm py-1 font-medium text-indigo-200
                marker:text-indigo-300 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-300">
                Details and sources
              </summary>
              <div className="mt-3 space-y-3 text-sm leading-relaxed text-slate-300">
                {insight.bullets.length > 0 && (
                  <ul className="list-disc space-y-1 ps-5 marker:text-indigo-300/80">
                    {insight.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}
                  </ul>
                )}
                {insight.sources.length > 0 && (
                  <ul aria-label="Sources" className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
                    {insight.sources.map((source) => (
                      <li key={source.url}>
                        <a href={source.url} target="_blank" rel="noreferrer"
                          className="inline-block rounded-sm py-1 text-indigo-200 underline underline-offset-2
                            hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-300">
                          {source.source}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </details>
      )}
    </aside>
  );
}
