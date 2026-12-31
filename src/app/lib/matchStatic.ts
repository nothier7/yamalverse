import { withKeyPasses } from './keyPasses.ts';
import { positiveInteger, validMatchId } from './matchArchive.ts';
import { previewVersion } from './matchPreview.ts';
import type { MatchDetail } from './queries/getMatchDetail';

function cardVersions(source: string) {
  const manifest: unknown = JSON.parse(source);
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) {
    throw new Error('Invalid match preview manifest');
  }
  const versions = new Map<number, string>();
  for (const [key, version] of Object.entries(manifest)) {
    const id = positiveInteger(key);
    if (!id || !validMatchId(id) || String(id) !== key ||
        typeof version !== 'string' || !/^[a-f0-9]{16}$/.test(version)) {
      throw new Error('Invalid match preview entry');
    }
    versions.set(id, version);
  }
  return versions;
}

export function matchParams(source = process.env.YV_CARD_ARCHIVE || '{}') {
  return Array.from(cardVersions(source).keys(), id => ({ id: String(id) }));
}

// The second rendering pass is a standalone Node process, not next build.
// Its isolated cache contains the same verified archive. Never use it on a
// deployed Worker, even if the prerender flag was accidentally inherited.
export function buildingMatches(env: Record<string, string | undefined> = process.env) {
  return !env.YV_ENVIRONMENT &&
    (env.NEXT_PHASE === 'phase-production-build' || env.YV_PRERENDER_SHELL === 'true');
}

const number = (value: unknown) => value === null || typeof value === 'number';
const text = (value: unknown) => value === null || typeof value === 'string';
const flag = (value: unknown) => value === null || typeof value === 'boolean';
const optionalNumber = (value: unknown) => value === undefined || number(value);
const optionalText = (value: unknown) => value === undefined || text(value);

// Never publish a partial or mismatched build snapshot as a successful match.
const fields = {
  id: value => typeof value === 'number' && validMatchId(value),
  date: value => typeof value === 'string' && Number.isFinite(Date.parse(value)),
  type: value => value === 'Club' || value === 'International' || value === null,
  rating: value => number(value) || typeof value === 'string',
  season: text, year: number, team: text, opponent: text, competition: text, round: text,
  result_score: text, result_outcome: text, location: text, position: text, motm: flag, start: flag,
  goals: number, assists: number, minutes: number, yellow_cards: number, red_cards: number,
  shots_total: number, shots_on_target: number, penalty_attempts: number, penalty_goals: number,
  xg: number, npxg: number, xa: number, touches: number, passes_attempted: number, passes_completed: number,
  pass_completion_pct: number, progressive_passes: number, progressive_carries: number,
  pitchapi_match_id: text, pitchapi_progressive_passes: number, pitchapi_progressive_carries: number,
  take_ons_successful: number, take_ons_attempted: number, tackles: number, interceptions: number, blocks: number,
  duels_won: optionalNumber, duels_attempted: optionalNumber, crosses_completed: optionalNumber,
  crosses_attempted: optionalNumber, key_passes: optionalNumber, big_chances_created: optionalNumber,
  fouls_drawn: optionalNumber, penalties_won: optionalNumber, advanced_stats_source_url: optionalText,
  fotmob_xg: optionalNumber, fotmob_npxg: optionalNumber, fotmob_xa: optionalNumber,
  expected_source_url: optionalText, ball_recoveries: optionalNumber, ball_recoveries_source_url: optionalText,
} satisfies Record<keyof MatchDetail, (value: unknown) => boolean>;

export function isDetail(row: unknown): row is MatchDetail {
  return !!row && typeof row === 'object' && !Array.isArray(row)
    && Object.entries(fields).every(([key, valid]) => valid(Reflect.get(row, key)));
}

export function readBuildMatches(data: string, manifest: string) {
  const rows: unknown = JSON.parse(data);
  const versions = cardVersions(manifest);
  if (!Array.isArray(rows) || rows.length !== versions.size) throw new Error('Incomplete match snapshot');
  const index = new Map<number, MatchDetail>();
  for (const row of rows) {
    if (!isDetail(row) || index.has(row.id)) {
      throw new Error('Invalid or outdated match snapshot');
    }
    const match = withKeyPasses(row);
    if (previewVersion(match) !== versions.get(row.id)) throw new Error('Invalid or outdated match snapshot');
    index.set(row.id, match);
  }
  return index;
}
