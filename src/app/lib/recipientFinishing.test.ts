import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { buildChanceCreationReport } from './chanceCreation.ts';
import { finishingCardRows, recipientFinishingCard, summarizeRecipientFinishing } from './recipientFinishing.ts';
import type { RecipientShot } from './recipientShots.ts';

function shot(key: string, props: Partial<RecipientShot> = {}): RecipientShot {
  return {
    key, match: 1, date: '2025-01-15', opponent: 'Betis', team: 'Barcelona', competition: 'Copa del Rey',
    player: 1, slug: 'a', name: 'A', minute: "62'", outcome: 'saved', source: 'ESPN', sourceUrl: 'https://www.espn.com',
    model: 'FotMob', modelUrl: 'https://www.fotmob.com', x: 95, y: 34, xg: 0.25, ...props,
  };
}

test('count only goals and shots with xG from the same model, including genuine zeroes', () => {
  const missing = [
    shot('a', { xg: null, outcome: 'goals' }), shot('b', { xg: null, outcome: 'missed' }),
    shot('c', { model: null, outcome: 'goals' }), shot('d', { xg: NaN }), shot('e', { xg: 1.2 }),
  ];
  assert.deepEqual(summarizeRecipientFinishing(missing), { groups: [], excludedShots: 5, excludedGoals: 2 });
  const { groups, excludedGoals, excludedShots } = summarizeRecipientFinishing([
    ...missing, shot('f', { xg: 0 }), shot('g', { xg: 0.4, outcome: 'goals', x: null, y: null }),
    shot('h', { model: '365Scores' }),
  ]);
  assert.deepEqual([excludedShots, excludedGoals], [5, 2]);
  assert.deepEqual(groups.map(g => [g.model, g.shots, g.goals, g.xg, g.difference]), [
    ['FotMob', 2, 1, 0.4, 0.6], ['365Scores', 1, 0, 0.25, -0.25],
  ]);
  for (const group of groups) {
    assert.equal(group.rows.length, 1);
    assert.equal(group.rows[0].difference, group.difference);
  }
});

test('rank on the unrounded difference with stable ties and flag fewer than ten covered shots per model', () => {
  const b = { player: 2, slug: 'b', name: 'B' }, c = { player: 3, slug: 'c', name: 'C' };
  const samples = [
    ...Array.from({ length: 10 }, (_, i) => shot('a' + i, { xg: 0.1, outcome: i ? 'blocked' : 'goals' })),
    ...Array.from({ length: 9 }, (_, i) => shot('b' + i, { ...b, xg: 0.001 })),
    shot('b9', { ...b, xg: null }), shot('b10', { ...b, model: '365Scores' }),
    shot('c', { ...c, xg: 0.009 }), shot('d', { player: 4, name: 'D', slug: 'd', xg: 0.73, outcome: 'goals' }),
  ];
  const result = summarizeRecipientFinishing(samples);
  assert.deepEqual(summarizeRecipientFinishing(samples.toReversed()), result);
  assert.deepEqual(result.groups[0].rows.map(r => [r.name, r.shots, r.difference, r.smallSample]), [
    ['D', 1, 0.27, true], ['A', 10, 0, false], ['B', 9, -0.009, true], ['C', 1, -0.009, true],
  ]);
});

test('the 208-fixture ledger keeps the same recipients and order when highlighting a player or reversing the fixtures', () => {
  const fixtures = ledger.reports.map(r => ({
    id: r.id, date: r.date, team: r.team, opponent: r.opponent, result_score: r.score, competition: r.competition,
    season: null, goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
  }));
  const report = buildChanceCreationReport(fixtures, { view: 'finishing' });
  const reversed = buildChanceCreationReport(fixtures.toReversed(), { view: 'finishing', player: 'raphinha' });
  assert.deepEqual([report.covered, report.shots.length, report.goals], [208, 380, 73]);
  assert.equal(reversed.selected?.slug, 'raphinha');
  const summary = summarizeRecipientFinishing(report.shots);
  assert.deepEqual(summarizeRecipientFinishing(reversed.shots), summary);
  assert.deepEqual([summary.excludedShots, summary.excludedGoals], [0, 0]);
  assert.deepEqual(summary.groups.map(g => [g.model, g.shots, g.goals, g.rows.length, g.xg.toFixed(2), g.difference.toFixed(2)]), [
    ['FotMob', 371, 70, 44, '66.81', '3.19'], ['365Scores', 9, 3, 7, '1.73', '1.27'],
  ]);
  const card = recipientFinishingCard(reversed);
  assert.ok(card);
  assert.deepEqual([card.group.model, card.omitted, card.focus?.name], ['FotMob', '365Scores', 'Raphinha']);
  for (const square of [true, false]) {
    const visible = finishingCardRows(card.group, card.focus, square);
    assert.equal(visible.length, square ? 10 : 5);
    assert.equal(visible[0].rank, 1);
    assert.equal(visible.at(-1)?.rank, card.group.rows.length);
    assert.equal(visible.find(row => row.slug === 'raphinha')?.rank, 26);
    assert.equal(new Set(visible.map(row => row.player)).size, visible.length);
  }
  for (const group of summary.groups) {
    const shots = report.shots.filter(s => s.model === group.model && s.xg !== null);
    assert.equal(group.shots, shots.length);
    assert.equal(group.goals, shots.filter(s => s.outcome === 'goals').length);
    assert.equal(group.rows.length, new Set(shots.map(s => s.player)).size);
    assert.ok(Math.abs(group.xg - shots.reduce((total, shot) => total + Number(shot.xg), 0)) < 1e-9);
    for (const [i, row] of group.rows.entries()) {
      assert.ok(!i || row.difference <= group.rows[i - 1].difference);
      const attempts = shots.filter(s => s.player === row.player);
      assert.equal(row.shots, attempts.length);
      assert.equal(row.goals, attempts.filter(s => s.outcome === 'goals').length);
      assert.ok(Math.abs(row.difference - (row.goals - row.xg)) < 1e-9);
    }
  }
});

test('a share card chooses one model for the selected recipient, or no card if all their shots lack xG', () => {
  const filters = { ...buildChanceCreationReport([], { view: 'finishing' }).filters, player: 'a' };
  const peers = Array.from({ length: 5 }, (_, i) => shot('b' + i, { player: 2, name: 'B', slug: 'b' }));
  assert.equal(recipientFinishingCard({ filters, shots: [...peers, shot('a', { xg: null })] }), null);
  const shots = [...peers, shot('a'), shot('a1', { model: '365Scores' }), shot('a2', { model: '365Scores' })];
  const card = recipientFinishingCard({ filters, shots });
  assert.ok(card);
  assert.deepEqual([card.group.model, card.omitted, card.focus?.shots], ['365Scores', 'FotMob', 2]);
  assert.equal(finishingCardRows(card.group, card.focus, true).length, 1);
  assert.equal(recipientFinishingCard({ filters, shots: shots.slice(0, -1) })?.group.model, 'FotMob');
});
