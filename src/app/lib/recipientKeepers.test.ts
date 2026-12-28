import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import evidence from '../../../scripts/backfills/recipient-keepers.json' with { type: 'json' };
import { buildChanceCreationReport, chanceCreationParams } from './chanceCreation.ts';
import { recipientKeepers, type RecipientDuel } from './recipientKeepers.ts';
import { pickRecipient } from './recipientPitch.ts';
import { frames } from '../shot-map/geometry.ts';
import { keeperLabels } from '../chance-creation/keeperLabels.ts';
import { siteLanguages } from './siteLanguages.ts';

const fixtures = ledger.reports.map(r => ({
  id: r.id, team: r.team, date: r.date, competition: r.competition, opponent: r.opponent, result_score: r.score,
  goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
  season: null,
}));
const report = buildChanceCreationReport(fixtures, { view: 'keepers' });
const all = recipientKeepers(report);

test('only linked recipient goals and saves enter the keeper table, independent of fixture order', () => {
  assert.deepEqual(recipientKeepers(buildChanceCreationReport(fixtures.toReversed(), { view: 'keepers' })), all);
  assert.deepEqual([report.matches, report.shots.length, all.total, all.games, all.rows.length], [208, 380, 164, 109, 67]);
  assert.deepEqual([all.saves, all.goals, all.direct, all.lineup, all.missing], [91, 73, 115, 49, 0]);
  assert.deepEqual(all.rows[0], { keeperId: 389050, name: 'Juan Musso', saves: 10, goals: 3, total: 13 });
  const links = new Map(all.duels.map(d => [d.key, d]));
  assert.equal(links.size, 164);
  assert.ok(!links.has('261:play:46038899'), 'a clearance on the line is not a goalkeeper save');
  for (const r of evidence.reports) {
    for (const e of r.events) {
      const d = links.get(r.id + ':' + e.link);
      assert.ok(d);
      assert.equal(d.keeperId, r.keeperId);
      assert.equal(d.basis, e.basis);
      assert.equal(d.outcome, e.link.startsWith('goal:') ? 'goals' : 'saved');
      assert.equal(new URL(d.keeperUrl).searchParams.get('player'), String(r.keeperId));
      assert.ok(d.x >= 30.6 && d.x <= 689.4 && d.y >= 30.2 && d.y <= 249.8);
    }
  }
  for (const lang of siteLanguages) assert.ok(Object.values(keeperLabels[lang]).every(s => s.trim()));
});

test('keeper and recipient filters preserve their scope, including the no-match case', () => {
  for (const row of all.rows) {
    const keeper = String(row.keeperId);
    const scoped = buildChanceCreationReport(fixtures, { view: 'keepers', keeper });
    const filtered = recipientKeepers(scoped);
    assert.equal(chanceCreationParams(scoped.filters).get('keeper'), keeper);
    assert.deepEqual(filtered.selected, row);
    assert.deepEqual(filtered.rows, all.rows);
    assert.deepEqual(filtered.duels, all.duels.filter(d => d.keeperId === row.keeperId));
    assert.equal(filtered.saves, row.saves);
    assert.equal(filtered.goals, row.goals);
  }
  const sample = { view: 'keepers', player: 'nacho', keeper: '698500' };
  const nacho = recipientKeepers(buildChanceCreationReport(fixtures, sample));
  assert.deepEqual([nacho.total, nacho.saves, nacho.lineup, nacho.duels[0].shooter], [1, 1, 1, 'Nacho']);
  for (const keeper of ['389050', '999999999', '001', '0', 'abc', ['698500', '389050']]) {
    const invalid = recipientKeepers(buildChanceCreationReport(fixtures, { ...sample, keeper }));
    assert.equal(invalid.total, 0);
    assert.equal(invalid.selected, undefined);
  }
});

test('FotMob geometry and calibrated 365Scores placements use the same shooter-facing net', () => {
  const fotmob = all.duels.find(d => d.match === 130);
  const extra = all.duels.find(d => d.key === '185:play:43279871');
  assert.ok(fotmob && extra);
  // #130: 33.5425 m across the field is to the shooter's right of center.
  assert.deepEqual([fotmob.model, fotmob.x, fotmob.y], ['FotMob', 401.2, 147.5]);
  assert.deepEqual([extra.model, extra.x, extra.y], ['365Scores', 277.7, 198.4]);
  assert.equal(all.duels.filter(d => d.model === '365Scores' && d.basis === 'lineup').length, 4);
  assert.equal(frames.pitch.width, frames.goal.width);
  for (const width of [260, 720]) {
    const tap: { x: number; y: number; width: number } = {
      x: extra.x * width / frames.goal.width, y: extra.y * width / frames.goal.width, width,
    };
    const overlap: RecipientDuel[] = [extra, { ...extra, key: 'same location' }];
    const first = pickRecipient(overlap, tap);
    assert.equal(first?.key, extra.key);
    assert.equal(pickRecipient(overlap, tap, first)?.key, 'same location');
  }
});

test('no duplicate, stale, misidentified or unverified shot creates a keeper credit', () => {
  const shot = report.shots.find(s => s.match === 130 && s.outcome === 'saved');
  assert.ok(shot);
  assert.equal(recipientKeepers({ ...report, shots: [shot, shot] }).total, 1);
  for (const patch of [{ player: -1 }, { match: 129 }, { date: '1999-01-01' }, { model: null },
    { modelUrl: null }, { key: '130:play:0' }, { outcome: 'goals' as const }]) {
    const linked = recipientKeepers({ ...report, shots: [{ ...shot, ...patch }] });
    assert.deepEqual([linked.total, linked.missing], [0, 1]);
  }
});
