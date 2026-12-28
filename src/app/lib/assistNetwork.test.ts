import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import assists from '../../../scripts/backfills/assist-recipients.json' with { type: 'json' };
import { assistNetwork, networkLayout } from './assistNetwork.ts';
import { buildChanceCreationReport, chanceCreationPath } from './chanceCreation.ts';
import { siteLanguages } from './siteLanguages.ts';
import { networkLabels } from '../chance-creation/networkLabels.ts';

const fixtures = ledger.reports.map(r => ({
  id: r.id, date: r.date, team: r.team, opponent: r.opponent, result_score: r.score, competition: r.competition,
  goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
  season: null,
}));
const report = buildChanceCreationReport(fixtures, { view: 'network' });
const all = assistNetwork(report);

test('connections reconcile to Yamal’s recorded assists, not shots, positions, or inferred deliveries', () => {
  assert.deepEqual(assistNetwork(buildChanceCreationReport(fixtures.toReversed(), { view: 'network' })), all);
  assert.deepEqual([report.shots.length, all.total, all.rows.length, all.matches], [380, 73, 22, 62]);
  const links = new Map(all.goals.map(g => [g.key, g.player]));
  assert.equal(links.size, all.total);
  for (const fixture of assists.reports) {
    for (const credit of fixture.goals) assert.equal(links.get(fixture.id + ':goal:' + credit.eventId), credit.playerId);
  }
  assert.deepEqual(all.rows.slice(0, 3).map(r => [r.name, r.assists]), [
    ['Raphinha', 13], ['Ferran Torres', 11], ['Robert Lewandowski', 8],
  ]);
  assert.deepEqual(all.rows.filter(r => r.club && r.spain).map(r => [r.name, r.club, r.spain]), [
    ['Ferran Torres', 10, 1], ['Dani Olmo', 4, 2],
  ]);
  assert.deepEqual(assistNetwork({ ...report, shots: [...report.shots, ...all.goals] }), all);
  const withoutMap = all.goals.map(g => ({ ...g, x: null, y: null, xg: null, model: null, modelUrl: null }));
  assert.deepEqual(assistNetwork({ ...report, shots: withoutMap.toReversed() }).rows, all.rows);
});

test('selecting a scorer keeps all links and isolates their evidence, including with team and time filters', () => {
  for (const row of all.rows) {
    const query = { view: 'network', player: row.slug };
    const scoped = buildChanceCreationReport(fixtures, query);
    const selected = assistNetwork(scoped);
    assert.deepEqual(selected.rows, all.rows);
    assert.deepEqual(selected.selected, row);
    assert.deepEqual(selected.goals, all.goals.filter(g => g.player === row.id));
    assert.equal(selected.matches, row.matches);
    assert.equal(row.rank, 1 + all.rows.filter(other => other.assists > row.assists).length);
    for (const locale of siteLanguages) {
      const url = new URL(chanceCreationPath(locale, scoped.filters), 'https://www.yamalverse.com');
      assert.deepEqual(Object.fromEntries(url.searchParams), query);
      assert.ok(Object.values(networkLabels[locale]).every(Boolean));
    }
  }
  const [club, spain] = ['club', 'spain'].map(team => assistNetwork(buildChanceCreationReport(fixtures, {
    view: 'network', team,
  })));
  assert.deepEqual([club.spain, spain.club, club.total, spain.total], [0, 0, all.club, all.spain]);
  const sample = assistNetwork(buildChanceCreationReport(fixtures, { view: 'network', team: 'club', period: '2026',
    competition: 'La Liga', player: 'raphinha' }));
  assert.ok(sample.goals.length);
  assert.deepEqual(sample.goals, all.goals.filter(g => g.slug === 'raphinha' && g.team === 'Barcelona' &&
    g.date.startsWith('2026-') && g.competition === 'La Liga'));
  const empty = buildChanceCreationReport(fixtures, { view: 'network', player: 'nacho' });
  assert.ok(empty.valid && empty.selected);
  assert.deepEqual(assistNetwork(empty).goals, []);
});

test('every scorer owns a unique endpoint and edge weight follows assist count in either image format', () => {
  for (const [width, height] of [[100, 100], [568, 296], [440, 760]]) {
    for (let n = 0; n <= all.rows.length; n++) {
      const nodes = networkLayout(all.rows.slice(0, n), width, height);
      assert.equal(nodes.length, n);
      assert.equal(new Set(nodes.map(p => p.path)).size, n);
      for (const { y, row, path, weight } of nodes) {
        assert.ok(y > 0 && y < height && !path.includes('NaN'));
        assert.equal(weight, row.assists / all.rows[0].assists);
      }
    }
  }
});
