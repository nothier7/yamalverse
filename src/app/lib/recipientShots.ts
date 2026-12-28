import attempts from '../../../scripts/backfills/recipient-shot-maps.json' with { type: 'json' };
import goals from '../../../scripts/backfills/recipient-goal-maps.json' with { type: 'json' };
import type { chanceGame, ChanceEvent } from './chanceCreationArchive.ts';
import type { ChanceCreationPlayer } from './chanceCreation.ts';
import { shotOrigin } from './supplementalShots.ts';

// Empty arrays are observed zeroes. The absence of an entire report or a
// disagreement between the two ledgers is not a zero-shot appearance.
function providers(ledger: typeof attempts | typeof goals) {
  return new Map(ledger.reports.map(r => [r.id,
    r.shots ? 'FotMob' : r.chart ? '365Scores' : null] as const));
}
const attemptModels = providers(attempts);
const goalModels = providers(goals);
export function recipientModel(match: number) {
  const model = attemptModels.get(match);
  return model && goalModels.get(match) === model ? model : null;
}

type Projection = {
  modelMinute?: string;
  model: 'FotMob' | '365Scores' | null;
  modelUrl: string | null;
  x: number | null;
  y: number | null;
  xg: number | null;
};

export type RecipientShot = Projection & {
  key: string;
  match: number;
  date: string;
  opponent: string;
  team: string;
  competition: string;
  player: number;
  name: string;
  slug: string;
  minute: string;
  outcome: ChanceEvent['outcome'];
  source: ChanceEvent['source'];
  sourceUrl: string;
};

type Evidence = Projection & { player: number; minute: string; outcome: string };
const missing = { model: null, modelUrl: null, x: null, y: null, xg: null };
const index = new Map<string, Evidence | null>();
function register(key: string, evidence: Evidence) {
  index.set(key, index.has(key) ? null : evidence);
}

// Event IDs are scoped to the match and the source namespace. Never match
// on the clock alone: a single minute can contain multiple attempts.
for (const ledger of [attempts, goals]) {
  const players: Record<number, { espn: number }> = ledger.players;
  const members: Record<number, { espn: number }> = ledger.members;
  for (const report of ledger.reports) {
    if (!report.url) continue;
    for (const s of report.shots ?? []) {
      // Reviewed clock differences belong to individual events, never to
      // every shot within a minute of a particular player or match.
      const review = attempts.clockReviews.find(r => r.id === report.id && r.link === s.link &&
        r.candidate === s.id && r.minute === s.min && s.minAdded === null);
      register(report.id + ':' + s.link, {
        model: 'FotMob', modelUrl: report.url, player: players[s.playerId]?.espn,
        minute: review?.espnMinute ?? (s.min + "'" + (s.minAdded ? '+' + s.minAdded + "'" : '')),
        ...(review && { modelMinute: s.min + '′' }),
        outcome: s.eventType === 'Goal' ? 'goals' : s.isBlocked || s.isSavedOffLine ? 'blocked'
          : s.isOnTarget ? 'saved' : s.eventType === 'Post' ? 'woodwork' : 'missed',
        x: s.x, y: s.y, xg: s.expectedGoals,
      });
    }
    for (const s of report.chart ?? []) {
      const position = s.side >= 69.5 && s.side <= 98.9 && s.line >= 0 && s.line <= 100
        ? shotOrigin(s.side, s.line) : { x: null, y: null };
      register(report.id + ':' + s.link, {
        model: '365Scores', modelUrl: report.url, player: members[s.memberId]?.espn,
        minute: s.time.replaceAll(' ', ''), outcome: s.result === 'Goal' ? 'goals' : s.result.toLowerCase(), ...position,
        xg: s.xg.trim() ? Number(s.xg) : null,
      });
    }
  }
}

function projection(key: string, event: ChanceEvent): Projection {
  const data = index.get(key);
  if (!data || data.player !== event.player || data.minute !== event.minute ||
      data.outcome !== event.outcome) return missing;
  const { x, y, xg, model, modelUrl } = data;
  const onPitch = x !== null && y !== null && x >= 0 && x <= 105 && y >= 0 && y <= 68;
  return { model, modelUrl, ...(data.modelMinute && { modelMinute: data.modelMinute }),
    x: onPitch ? x : null, y: onPitch ? y : null,
    xg: xg !== null && xg >= 0 && xg <= 1 ? xg : null };
}

export function recipientShots(
  games: readonly NonNullable<ReturnType<typeof chanceGame>>[],
  players: readonly ChanceCreationPlayer[], onlyPlayer?: number,
): RecipientShot[] {
  const names = new Map(players.map(player => [player.id, player]));
  return games.flatMap(({ id, date, opponent, team, competition, events }) => events.flatMap(event => {
    const player = names.get(event.player);
    if (!player || (onlyPlayer !== undefined && player.id !== onlyPlayer)) return [];
    const key = id + ':' + event.link;
    return [{ key, match: id, date, opponent, team, competition, player: player.id,
      name: player.name, slug: player.slug, minute: event.minute.replaceAll("'", '') + '′',
      outcome: event.outcome, source: event.source, sourceUrl: event.url, ...projection(key, event) }];
  }));
}
