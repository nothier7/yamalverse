import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { buildChanceCreationReport, chanceCreationPath, shotMinimums } from './chanceCreation.ts';
import { recipientScatter, recipientScatterCard, scatterAxes, scatterCaptions } from './recipientScatter.ts';

const games = ledger.reports.map(r => ({
  id: r.id, date: r.date, team: r.team, opponent: r.opponent, result_score: r.score, competition: r.competition,
  season: null, goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
}));
const archive = buildChanceCreationReport(games, { view: 'scatter' });

test('each threshold ranks shots from Yamal by teammate, without mixing xG providers or losing scope', () => {
  assert.deepEqual([archive.covered, archive.shots.length, archive.filters.minimum], [208, 380, 5]);
  assert.equal(new Set(archive.shots.map(s => s.key)).size, 380);
  for (const minimum of shotMinimums) {
    const filters = { ...archive.filters, minimum };
    const url = new URL(chanceCreationPath('en', filters), 'https://www.yamalverse.com');
    const report = buildChanceCreationReport(games.toReversed(), Object.fromEntries(url.searchParams));
    assert.deepEqual(report.filters, filters);
    const { plots, excludedShots } = recipientScatter(report);
    assert.deepEqual(recipientScatter({ shots: archive.shots.toReversed(), filters }), { plots, excludedShots });
    assert.equal(excludedShots, 0);
    const [main, other] = plots;
    assert.equal(main.model, 'FotMob');
    assert.equal(other.model, '365Scores');
    const expected = { 1: [44, 371, 70], 5: [20, 327, 65], 10: [7, 245, 51], 20: [5, 217, 44] };
    assert.deepEqual([main.rows.length, main.shots, main.goals], expected[minimum]);
    assert.deepEqual([other.rows.length, other.shots, other.goals], minimum === 1 ? [7, 9, 3] : [0, 0, 0]);
    for (const plot of plots) {
      for (const [i, r] of plot.rows.entries()) {
        const shots = report.shots.filter(s => s.player === r.player && s.model === plot.model);
        assert.equal(shots.length, r.shots);
        assert.equal(shots.filter(s => s.outcome === 'goals').length, r.goals);
        assert.ok(r.shots >= minimum && r.smallSample === (r.shots < 10));
        assert.ok(Math.abs(shots.reduce((sum, s) => sum + Number(s.xg), 0) - r.xg) < 1e-9);
        assert.ok(Math.abs(r.goals - r.xg - r.difference) < 1e-9);
        assert.ok(!i || plot.rows[i - 1].difference >= r.difference);
      }
    }
  }
});

test('sharing a selected teammate requires one model to meet the threshold on its own', () => {
  const card = recipientScatterCard(archive);
  assert.ok(card);
  assert.deepEqual([card.model, card.omitted, card.minimum, card.rows.length, card.xg.toFixed(2)],
    ['FotMob', '365Scores', 5, 20, '60.42']);
  assert.equal(recipientScatterCard(buildChanceCreationReport(games, { view: 'scatter', player: 'nacho' })), null);
  const nacho = recipientScatterCard(buildChanceCreationReport(games, { view: 'scatter', player: 'nacho', minimum: '1' }));
  assert.ok(nacho);
  assert.deepEqual([nacho.model, nacho.omitted, nacho.focus?.name, nacho.focus?.shots], ['365Scores', 'FotMob', 'Nacho', 1]);
  const shots = archive.shots.filter(s => s.slug === 'pedri');
  const sample = [...shots.filter(r => r.model === 'FotMob').slice(0, 4), ...shots.filter(r => r.model === '365Scores')];
  const filters = { ...archive.filters, player: 'pedri' };
  assert.equal(sample.length, 6);
  assert.equal(recipientScatterCard({ shots: sample, filters }), null);
  const withMissing = sample.map((s, i) => ({ ...s, xg: i === 0 ? 0 : null }));
  const one = recipientScatterCard({ shots: withMissing, filters: { ...filters, minimum: 1 } });
  assert.ok(one);
  assert.deepEqual([one.excludedShots, one.rows.length, one.shots, one.xg], [5, 1, 1, 0]);
  assert.equal(recipientScatterCard({ shots: [], filters }), null);
});

test('the plot keeps all points in bounds and never moves overlapping attempts to make room for labels', () => {
  const card = recipientScatterCard(archive);
  assert.ok(card);
  const zero = { ...card.rows[0], shots: 1, xg: 0, goals: 0, difference: 0 };
  for (const rows of [[], [zero], [zero, zero], card.rows, [card.rows[0]], [card.rows[card.rows.length - 1]]]) {
    const { zero: baseline, points, xTicks, yTicks } = scatterAxes(rows);
    assert.ok(baseline > 0 && baseline < 1);
    assert.equal(points.length, rows.length);
    assert.ok(yTicks.some(t => t.value === 0 && t.y === baseline));
    assert.equal(xTicks[0].value, 0);
    for (const [i, p] of points.entries()) {
      assert.ok(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1);
      assert.equal(Math.sign(baseline - p.y), Math.sign(rows[i].difference));
    }
    for (const label of scatterCaptions(rows, 0, 708, 194, 18)) {
      assert.ok(label.x > 0 && label.y > 0 && label.x < 1 && label.y < 1);
    }
  }
  const { points } = scatterAxes([zero, zero]);
  assert.deepEqual(points[0], points[1]);
});
