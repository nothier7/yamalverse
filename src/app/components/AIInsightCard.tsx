import type { HomeInsightViewModel } from '../lib/ai-insights/getLatestHomeInsight';
import Link from 'next/link';
import type { RecentMatchRow } from '../lib/queries/getRecentMatches';
import { archiveBriefing } from '../lib/briefing';
import { formatMatchDate } from '../lib/matchSummary';
import { insightMarkup } from '../lib/ai-insights/insightMarkup';

export default function AIInsightCard({ insight, recent }: { insight: HomeInsightViewModel | null; recent: RecentMatchRow[] }) {
  const updatedAt = new Date(insight?.generated_at ?? '');
  if (insight && !insight.isStale && Number.isFinite(+updatedAt) && (!recent[0] || +updatedAt >= Date.parse(recent[0].date))) {
    let markup;
    try {
      markup = insightMarkup(insight);
    } catch {
      console.warn('Invalid home insight; using the form guide');
    }
    if (markup) return <aside aria-labelledby="home-insight-title" className="min-w-0 border-t border-white/10 pt-4 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6"
      dangerouslySetInnerHTML={{ __html: markup }} />;
  }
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
