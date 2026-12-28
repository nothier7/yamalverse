import evidence from '../../../scripts/backfills/assist-anatomy.json' with { type: 'json' };
import goals from '../../../scripts/backfills/recipient-goal-maps.json' with { type: 'json' };
import type { RecipientShot } from './recipientShots.ts';

export const deliveries = ['cross', 'through', 'cutback', 'other', 'unknown'] as const;
export const finishes = ['right', 'left', 'header', 'unmapped'] as const;
export const phases = ['open', 'counter', 'corner', 'set-piece', 'unclassified'] as const;
export type Delivery = typeof deliveries[number];
export type Finish = typeof finishes[number];
export type Phase = typeof phases[number];
type Filter = { pass?: Delivery; finish?: Finish };

const passByKey = new Map(evidence.events.map(s => [s.id + ':' + s.link, s]));
const strikeByKey = new Map<string, { finish: Finish; phase?: Phase }>();
function foot(part: string): Finish {
  switch (part.replaceAll(' ', '').toLowerCase()) {
    case 'leftfoot': return 'left';
    case 'rightfoot': return 'right';
    case 'header': return 'header';
    default: return 'unmapped';
  }
}

for (const fixture of goals.reports) {
  for (const goal of fixture.shots ?? []) {
    const phase = goal.situation === 'FromCorner' ? 'corner' : goal.situation === 'SetPiece' ? 'set-piece'
      : goal.situation === 'FastBreak' ? 'counter' : goal.situation === 'RegularPlay' ? 'open' : undefined;
    strikeByKey.set(fixture.id + ':' + goal.link, { finish: foot(goal.shotType), phase });
  }
  for (const goal of fixture.chart ?? []) {
    strikeByKey.set(fixture.id + ':' + goal.link, { finish: foot(goal.bodyPart) });
  }
}

export function analyzeAssists(shots: readonly RecipientShot[], filters: Filter) {
  const events = shots.filter(s => s.outcome === 'goals').map(s => {
    const credit = passByKey.get(s.key);
    // The shot map uses the independently matched scorer and clock. Never
    // assign a delivery from the shot position or from the game situation.
    const strike = s.model ? strikeByKey.get(s.key) : undefined;
    const pass: Delivery = deliveries.find(k => k === credit?.delivery) ?? 'unknown';
    const phase: Phase = strike?.phase ?? phases.find(k => k === credit?.phase) ?? 'unclassified';
    const finish: Finish = strike?.finish ?? 'unmapped';
    return { ...s, pass, phase, finish, reference: credit?.url ?? null, publisher: credit?.source ?? null };
  });
  const selected = events.filter(e => (!filters.pass || filters.pass === e.pass) && (!filters.finish || filters.finish === e.finish));
  const counts = phases.map(phase => ({ phase, count: selected.filter(s => s.phase === phase).length }));
  return { events, selected, counts, matches: new Set(selected.map(s => s.match)).size,
    classified: selected.filter(s => s.pass !== 'unknown').length };
}

export type Anatomy = ReturnType<typeof analyzeAssists>;
