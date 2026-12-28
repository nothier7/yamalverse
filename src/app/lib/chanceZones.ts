import assists from '../../../scripts/backfills/assist-recipients.json' with { type: 'json' };
import { laneReports, lanes } from './chanceZoneEvidence.ts';
import { recipientPosition } from './recipientPitch.ts';
import type { RecipientShot } from './recipientShots';

const credits = new Map(assists.reports.flatMap(match => match.goals.map(goal =>
  [match.id + ':goal:' + goal.eventId, { match, goal }] as const)));

function evidence(shot: RecipientShot) {
  const credit = credits.get(shot.key);
  if (!credit || shot.outcome !== 'goals') return;
  const { match, goal } = credit;
  if (match.id !== shot.match || match.date !== shot.date || match.team !== shot.team ||
      match.opponent !== shot.opponent || goal.playerId !== shot.player ||
      goal.minute.replaceAll("'", '') + '′' !== shot.minute) return;
  return laneReports.get(shot.key);
}

type Citation = { key: string; source: string; url: string };
function laneGroups() {
  return lanes.map(lane => ({ lane, events: Array<Citation>() }));
}

// Same orientation as the individual shots: goal at the top, FotMob y=68
// at the attacker's left touchline. Bin before display rounding. Include
// the boundaries at the right touchline and halfway in the last cells.
function shotCell(shot: RecipientShot) {
  if (!shot.modelUrl || shot.x === null || shot.y === null || !recipientPosition(shot)) return;
  const column = Math.min(4, Math.floor((68 - shot.y) * 5 / 68));
  const row = Math.min(5, Math.floor((105 - shot.x) / 8.75));
  return row * 5 + column;
}

export function chanceZones(shots: readonly RecipientShot[]) {
  const delivery = laneGroups(), reception = laneGroups();
  const cells = Array.from({ length: 30 }, () => ({ keys: Array<string>(), goals: 0 }));
  const fixtures = new Set<number>();
  let mapped = 0, goals = 0, approximate = 0, rows = 4;
  // Discard conflicting identities rather than picking the first record.
  const unique = new Map<string, RecipientShot | null>();
  for (const shot of shots) unique.set(shot.key, unique.has(shot.key) ? null : shot);
  const ordered = Array.from(unique.values()).filter(s => s !== null)
    .sort((a, b) => b.date.localeCompare(a.date) || a.key.localeCompare(b.key));
  for (const shot of ordered) {
    const isGoal = shot.outcome === 'goals';
    if (isGoal) goals++;
    const event = evidence(shot);
    for (const [groups, end] of [[delivery, event?.from], [reception, event?.to]] as const) {
      if (end) groups[lanes.indexOf(end.lane)].events.push({ key: shot.key, source: end.source, url: end.url });
    }
    const index = shotCell(shot);
    if (index === undefined) continue;
    cells[index].keys.push(shot.key);
    if (isGoal) cells[index].goals++;
    rows = Math.max(rows, Math.floor(index / 5) + 1);
    if (shot.model === '365Scores') approximate++;
    fixtures.add(shot.match);
    mapped++;
  }
  return {
    mapped, matches: fixtures.size, goals, approximate, rows, cells: cells.slice(0, rows * 5),
    delivery, reception,
    origins: delivery.reduce((n, group) => n + group.events.length, 0),
    receipts: reception.reduce((n, group) => n + group.events.length, 0),
  };
}

export type ZoneReport = ReturnType<typeof chanceZones>;
