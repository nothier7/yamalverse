import { createHash } from 'node:crypto';
import { verifiedGap } from './availability.ts';
import { availability } from './matchday.ts';
import type { Matchday } from './queries/getMatchday.ts';
import type { HomeAIInsight } from './ai-insights/types.ts';

// Only inputs that affect the public render. Exclude fetch timestamps,
// provider diagnostics, and any insight already replaced by the form guide.
export function homeRevision(data: Matchday, latest: string, insight?: HomeAIInsight | null) {
  const { fixture, now, partial, selection } = data;
  const active = insight && Date.parse(insight.expires_at) > now &&
    Date.parse(insight.generated_at) >= Date.parse(latest) ? insight : null;
  const inputs = [
    latest, fixture, partial, fixture && availability(fixture, selection, latest, now),
    verifiedGap(latest, now),
    active && [active.generated_at, active.expires_at, active.headline, active.summary,
      active.bullets, active.sources.map(s => [s.source, s.title, s.url])],
  ];
  return createHash('sha256').update(JSON.stringify(inputs)).digest('hex');
}
