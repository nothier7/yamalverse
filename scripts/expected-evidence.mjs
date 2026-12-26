import assert from 'node:assert/strict';
import reports from '../docs/backfills/expected-review.json' with { type: 'json' };
import recoveries from './backfills/recoveries-fotmob.json' with { type: 'json' };

const fixtures = new Map(recoveries.map(row => [row.id, row]));
const fields = ['fotmob_xg', 'fotmob_npxg', 'fotmob_xa', 'expected_source_url'];

export function expectedUpdate({ id, date, team, opponent, competition, score, url, archive, fotmob }) {
  const fixture = { id, date, team, opponent, competition, score, url };
  const known = fixtures.get(id);
  assert.ok(known && Object.entries(fixture).every(([k, v]) => known[k] === v), 'Expected-stat fixture mismatch #' + id);
  const { xg, npxg, xa } = fotmob;
  assert.ok([xg, npxg, xa].every(v => v === null || (Number.isFinite(v) && v >= 0 && v <= 30)), 'Invalid expected metric #' + id);
  assert.ok(npxg === null || (xg !== null && npxg <= xg), 'Invalid non-penalty xG #' + id);
  assert.ok(fotmob.goals === archive.goals && fotmob.assists === archive.assists &&
    (fotmob.penalty_attempts === null || fotmob.penalty_attempts === archive.penalty_attempts), 'Scoring mismatch #' + id);
  if (xg === null && xa === null) return null;
  return {
    ...fixture, sources: [url], check: { goals: archive.goals, assists: archive.assists,
      penalty_attempts: archive.penalty_attempts, ball_recoveries_source_url: url },
    before: Object.fromEntries(fields.map(key => [key, null])),
    after: { fotmob_xg: xg, fotmob_npxg: npxg, fotmob_xa: xa, expected_source_url: url },
  };
}

export function expectedUpdates() {
  assert.equal(new Set(reports.map(row => row.id)).size, reports.length);
  assert.equal(new Set(reports.map(row => row.url)).size, reports.length);
  return reports.map(expectedUpdate).filter(Boolean);
}
