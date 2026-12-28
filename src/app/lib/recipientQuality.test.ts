import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { buildChanceCreationReport } from './chanceCreation.ts';
import { qualityPlot, recipientQualityCard, summarizeRecipientQuality } from './recipientQuality.ts';

const fixtures = ledger.reports.map(r => {
  const start = Number(r.date.slice(0, 4)) - Number(r.date.slice(5, 7) < '08');
  return { id: r.id, date: r.date, team: r.team, opponent: r.opponent, result_score: r.score,
    competition: r.competition, season: start + '/' + String(start + 1).slice(2),
    goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length };
});
const scope = { view: 'quality' };
const report = buildChanceCreationReport(fixtures, scope);

test('complete games include no-shot appearances, not the five gaps; rolling totals never blend xG models', () => {
  assert.equal(report.timeline.length, 208);
  const summary = summarizeRecipientQuality(report);
  assert.deepEqual(summarizeRecipientQuality(buildChanceCreationReport(fixtures.toReversed(), scope)), summary);
  assert.equal(summary.excluded, 5);
  assert.deepEqual(summary.groups.map(g => [g.model, g.games, g.shots, g.goals, g.xg.toFixed(2),
    g.difference.toFixed(2), g.window, g.series.length]), [
    ['FotMob', 194, 363, 66, '64.89', '1.11', 10, 185], ['365Scores', 9, 9, 3, '1.73', '1.27', 1, 9],
  ]);
  for (const group of summary.groups) {
    const matches = report.timeline.filter(r => !r.gap && r.model === group.model).toReversed();
    const ids = new Set(report.shots.map(s => s.match));
    assert.equal(matches.filter(m => !ids.has(m.id)).length, group.model === 'FotMob' ? 41 : 5);
    for (const [i, point] of group.series.entries()) {
      const games = matches.slice(i, i + group.window);
      const shots = report.shots.filter(s => games.some(g => g.id === s.match));
      const xg = shots.reduce((total, s) => total + Number(s.xg), 0);
      assert.equal(point.id, games.at(-1)?.id);
      assert.equal(point.start, games[0].date);
      assert.equal(point.end, games.at(-1)?.date);
      assert.equal(point.games, group.window);
      assert.equal(point.shots, shots.length);
      assert.equal(point.goals, shots.filter(s => s.outcome === 'goals').length);
      assert.ok(Math.abs(point.xg - xg) < 1e-10);
      if (shots.length) assert.ok(Math.abs(Number(point.perShot) - xg / shots.length) < 1e-10);
      else assert.equal(point.perShot, null);
    }
    for (const key of ['games', 'shots', 'goals', 'xg'] as const) {
      assert.ok(Math.abs(group[key] - group.periods.reduce((sum, p) => sum + p[key], 0)) < 1e-10);
    }
    for (const p of group.periods) assert.match(p.label, p.team === 'Spain' ? /^\d{4}$/ : /^\d{4}\/\d{2}$/);
  }
});

test('the selected recipient filters attempts, not Yamal appearances; the card follows the strongest covered source', () => {
  const sample = buildChanceCreationReport(fixtures, { ...scope, player: 'raphinha' });
  const card = recipientQualityCard(sample);
  assert.ok(card);
  assert.deepEqual([card.group.model, card.group.shots, card.group.goals, card.group.games, card.omitted],
    ['FotMob', 51, 10, 194, '365Scores']);
  const nacho = recipientQualityCard(buildChanceCreationReport(fixtures, { ...scope, player: 'nacho' }));
  assert.deepEqual([nacho?.group.model, nacho?.group.shots, nacho?.group.goals, nacho?.group.perShot],
    ['365Scores', 1, 0, 0.04]);
  const latest = recipientQualityCard(report)?.group.series.at(-1);
  assert.deepEqual([latest?.start, latest?.end, latest?.shots, latest?.goals, latest?.xg.toFixed(2)],
    ['2026-10-13', '2026-12-02', 28, 8, '5.35']);
});

test('unknown or inconsistent observations cannot reduce xG or fill missing matches with zeros', () => {
  const selection = buildChanceCreationReport(fixtures.filter(g => g.id === 158), scope);
  const [shot] = selection.shots;
  const [game] = selection.timeline;
  assert.equal(recipientQualityCard(selection)?.group.games, 1);
  const none = { groups: [], excluded: 1 };
  assert.deepEqual(summarizeRecipientQuality({ timeline: [{ ...game, gap: true }], shots: [shot] }), none);
  assert.deepEqual(summarizeRecipientQuality({ timeline: [{ ...game, model: null }], shots: [] }), none);
  for (const xg of [NaN, -0.1, Infinity, 1.2, null]) {
    const invalid = { timeline: [game], shots: [shot, { ...shot, xg, outcome: 'goals' as const }] };
    assert.deepEqual(summarizeRecipientQuality(invalid), none);
    assert.equal(recipientQualityCard(invalid), null);
  }
  assert.deepEqual(summarizeRecipientQuality({ timeline: [game], shots: [{ ...shot, model: 'FotMob' }] }), none);
  const empty = { timeline: [game], shots: [] };
  assert.equal(recipientQualityCard(empty), null);
  assert.equal(summarizeRecipientQuality(empty).groups[0].perShot, null);
  assert.equal(recipientQualityCard({ timeline: [game], shots: [{ ...shot, xg: 0 }] })?.group.perShot, 0);
});

test('exactly ten complete appearances yield a single window and all graph coordinates stay within the axes', () => {
  const ten = report.timeline.filter(g => !g.gap && g.model === 'FotMob').slice(0, 10);
  const group = summarizeRecipientQuality({ timeline: ten, shots: report.shots }).groups[0];
  assert.equal(group.series.length, 1);
  assert.equal(group.series[0].games, 10);
  assert.equal(qualityPlot(group.series, 400, 200).x(0), 200);
  for (const { series } of summarizeRecipientQuality(report).groups) {
    const plot = qualityPlot(series, 400, 200);
    assert.equal(plot.x(0), 0);
    assert.equal(plot.x(series.length - 1), 400);
    assert.equal(plot.y(0), 200);
    for (const p of series) assert.ok(plot.y(p.xg) >= 0 && plot.y(p.goals) >= 0);
  }
});
