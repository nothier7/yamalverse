import evidence from '../../../scripts/backfills/recipient-big-chances.json' with { type: 'json' };
import review from '../../../scripts/backfills/recipient-extra-review.json' with { type: 'json' };
import { analyzeBigChances, type Classification } from './recipientBigChances.ts';

const reports = new Map(evidence.reports.map(r => [r.id, r]));
const supplements = new Map(review.reports.map(r => [r.id, r]));
const flags = new Map<string, Classification>();
for (const { id, shots, url } of evidence.reports) {
  const supplement = supplements.get(id);
  for (const shot of shots) {
    if (shot.bigChance !== null && shot.evidence === 'reconciled' && shot.url && shot.source) {
      flags.set(id + ':' + shot.link, { bigChance: shot.bigChance, source: shot.source, url: shot.url });
    } else if (shot.bigChance === null && url && supplement?.url === url) {
      const extra = supplement.shots.find(s => s.link === shot.link && s.event === shot.event);
      if (extra) flags.set(id + ':' + shot.link, { bigChance: extra.bigChance, source: 'FotMob', url });
    }
  }
}

export function buildBigChances(scope: Parameters<typeof analyzeBigChances>[0]) {
  // Agreement is required only when both providers actually publish a
  // count. Missing FotMob rows are never read as a zero.
  const conflicts = new Map<number, { site: number; other: number; url: string }>();
  const counts = scope.counts.map(fixture => {
    const report = reports.get(fixture.id);
    if (!report?.url || fixture.created === null || report.creator == null || report.creator === fixture.created) return fixture;
    conflicts.set(fixture.id, { site: fixture.created, other: report.creator, url: report.url });
    return { ...fixture, created: null };
  });
  const summary = analyzeBigChances({ ...scope, counts }, flags);
  return { ...summary, excluded: summary.excluded.map(game => ({ ...game, conflict: conflicts.get(game.id) })) };
}
