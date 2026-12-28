import clocks from '../../../scripts/backfills/espn-team-changes.json' with { type: 'json' };
import durations from '../../../scripts/backfills/impact-duration.json' with { type: 'json' };
import type { Overlap } from './partnership.ts';

const changes = new Map(clocks.reports.map(r => [r.id, r]));
const lengths = new Map(durations.reports.map(r => [r.id, r]));
type Game = {
  id: number; match: number; xi: number[]; yamal: number;
  goals: readonly { role: string | null }[];
};

// Track both boundaries: a nominal minute for duration and an event ordinal
// for scoring. A goal at 90+2 precedes a change at 90+4 even though both
// have the same nominal minute. Never infer added minutes from a goal clock.
export function sharedIntervals({ id, match, xi, yamal, goals }: Game) {
  const record = changes.get(id), duration = lengths.get(id);
  if (!record || !duration || record.match !== match || duration.match !== match) return null;
  const end = duration.finish === 'FULL_TIME' ? 90 :
    duration.finish === 'FINAL_AET' ? 120 : Number.parseInt(duration.clock ?? '', 10);
  if (end !== 90 && end !== 120) return null;
  const spans = new Map<number, { start: number; first: number; stop: number; last: number }>();
  function enter(player: number, minute: number, split: number) {
    if (spans.has(player)) return false;
    spans.set(player, { start: minute, first: split, stop: end, last: goals.length });
    return true;
  }
  for (const player of xi) enter(player, 0, 0);
  const active = new Set(xi);
  const events = record.changes.map(([incoming, player, , , minute, , goalsBefore]) =>
    ({ incoming, player, minute, goalsBefore }));
  const red = record.red;
  if (red?.onPitch) events.splice(red.changesBefore, 0, { ...red, incoming: 0 });
  let clock = 0, ordinal = 0;
  for (const { incoming, player, minute, goalsBefore } of events) {
    const span = spans.get(player);
    if (!span || !active.delete(player) || minute < clock || minute > end ||
        goalsBefore < ordinal || goalsBefore > goals.length) return null;
    clock = span.stop = minute;
    ordinal = span.last = goalsBefore;
    if (incoming) {
      if (!enter(incoming, minute, goalsBefore)) return null;
      active.add(incoming);
    }
  }
  const y = spans.get(yamal);
  if (!y || goals.some((g, i) => g.role && (i < y.first || i >= y.last))) return null;
  const overlaps: Overlap[] = [];
  for (const [player, span] of spans) {
    if (player === yamal) continue;
    const start = Math.max(y.start, span.start), stop = Math.min(y.stop, span.stop);
    const shared = goals.slice(span.first, span.last);
    const scored = shared.filter(g => g.role === 'goal').length;
    const assists = shared.filter(g => g.role === 'assist').length;
    if (stop > start || scored || assists) overlaps.push([player, start, stop, scored, assists]);
  }
  return { minutes: y.stop - y.start, end, overlaps };
}
