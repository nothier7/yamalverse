import ledger from '../../../scripts/backfills/recipient-keepers.json' with { type: 'json' };
import attempts from '../../../scripts/backfills/recipient-shot-maps.json' with { type: 'json' };
import goals from '../../../scripts/backfills/recipient-goal-maps.json' with { type: 'json' };
import { position } from '../shot-map/geometry.ts';
import type { ChanceCreationFilters } from './chanceCreation.ts';
import type { RecipientShot } from './recipientShots.ts';
import { placement } from './supplementalShots.ts';

type Fixture = typeof ledger.reports[number];
type Link = Fixture['events'][number];
type Target = {
  player: number; outcome: 'goals' | 'saved'; goalY: number; goalZ: number;
  model: 'FotMob' | '365Scores'; url: string;
};

const names = new Map<number, string>();
const keepers = new Map<string, { fixture: Fixture; event: Link }>();
for (const fixture of ledger.reports) {
  // Keep the accented spelling when a keeper has more than one display name.
  const old = names.get(fixture.keeperId);
  if (!old || fixture.name.normalize('NFD').length > old.normalize('NFD').length) {
    names.set(fixture.keeperId, fixture.name);
  }
  for (const event of fixture.events) keepers.set(fixture.id + ':' + event.link, { fixture, event });
}

// Match the provider event as well as the original pass. A keeper in a
// lineup does not turn an off-line clearance, block or wide shot into a save.
const targets = new Map<string, Target>();
for (const archive of [attempts, goals]) {
  const players: Record<number, { espn: number }> = archive.players;
  const members: Record<number, { espn: number }> = archive.members;
  for (const match of archive.reports) {
    const { url } = match;
    if (!url) continue;
    for (const s of match.shots ?? []) {
      const key = match.id + ':' + s.link;
      if (keepers.get(key)?.event.event !== s.id || !s.isOnTarget || s.isBlocked || s.isSavedOffLine ||
          (s.eventType !== 'Goal' && s.eventType !== 'AttemptSaved')) continue;
      targets.set(key, { player: players[s.playerId].espn, model: 'FotMob', url,
        outcome: s.eventType === 'Goal' ? 'goals' : 'saved', goalY: s.goalCrossedY, goalZ: s.goalCrossedZ });
    }
    for (const s of match.chart ?? []) {
      const key = match.id + ':' + s.link;
      if (keepers.get(key)?.event.event !== s.key || (s.result !== 'Goal' && s.result !== 'Saved') ||
          typeof s.y !== 'number' || typeof s.z !== 'number') continue;
      targets.set(key, { player: members[s.memberId].espn, model: '365Scores', url,
        outcome: s.result === 'Goal' ? 'goals' : 'saved', ...placement(s.y, s.z) });
    }
  }
}

function linkedDuel(shot: RecipientShot) {
  const link = keepers.get(shot.key), target = targets.get(shot.key);
  if (!link || !target || target.player !== shot.player || target.outcome !== shot.outcome ||
      target.model !== shot.model || target.url !== shot.modelUrl ||
      link.fixture.id !== shot.match || link.fixture.date !== shot.date) return null;
  const { keeperId, url, name } = link.fixture;
  const { basis } = link.event;
  if (basis !== 'event' && basis !== 'lineup') return null;
  const { goalY, goalZ } = target;
  if (!(goalY >= 30.34 && goalY <= 37.66 && goalZ >= 0 && goalZ <= 2.44)) return null;
  const point = position({ x: 0, y: 0, goalY, goalZ }, 'goal');
  return {
    ...point, key: shot.key, outcome: target.outcome, keeperId, keeper: names.get(keeperId) ?? name,
    match: shot.match, opponent: shot.opponent, date: shot.date, minute: shot.minute, shooter: shot.name,
    basis, keeperUrl: url.replace('?player=1467236', '?player=' + keeperId), model: target.model,
    shotUrl: target.url, source: shot.source, passUrl: shot.sourceUrl,
  };
}

export type RecipientDuel = NonNullable<ReturnType<typeof linkedDuel>>;
type Row = { keeperId: number; name: string; saves: number; goals: number; total: number };

export function recipientKeepers({ shots, filters }: { shots: readonly RecipientShot[]; filters: ChanceCreationFilters }) {
  const table = new Map<number, Row>();
  const duels: RecipientDuel[] = [];
  const seen = new Set<string>();
  let missing = 0;
  for (const shot of shots) {
    if ((shot.outcome !== 'goals' && shot.outcome !== 'saved') || seen.has(shot.key)) continue;
    seen.add(shot.key);
    const duel = linkedDuel(shot);
    if (!duel) { missing++; continue; }
    const { keeperId, keeper: name } = duel;
    const row = table.get(keeperId) ?? { keeperId, name, saves: 0, goals: 0, total: 0 };
    row.total++;
    if (duel.outcome === 'saved') row.saves++;
    else row.goals++;
    table.set(keeperId, row);
    if (!filters.keeper || filters.keeper === String(keeperId)) duels.push(duel);
  }
  const rows = [...table.values()].sort((a, b) =>
    b.saves - a.saves || b.total - a.total || a.name.localeCompare(b.name, 'en') || a.keeperId - b.keeperId);
  const selected = rows.find(r => String(r.keeperId) === filters.keeper);
  const total = duels.length, direct = duels.filter(s => s.basis === 'event').length;
  const saves = duels.filter(s => s.outcome === 'saved').length;
  return { rows, selected, duels, total, saves, goals: total - saves, direct, lineup: total - direct,
    games: new Set(duels.map(s => s.match)).size, missing };
}
