import assert from 'node:assert/strict';
import test from 'node:test';
import attempts from '../../../scripts/backfills/recipient-shot-maps.json' with { type: 'json' };
import goals from '../../../scripts/backfills/recipient-goal-maps.json' with { type: 'json' };
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { buildChanceCreationReport, chanceCreationParams } from './chanceCreation.ts';
import { chanceGame } from './chanceCreationArchive.ts';
import { recipientPitch } from './recipientPitch.ts';
import { recipientShots } from './recipientShots.ts';
import { shotOrigin } from './supplementalShots.ts';

const fixtures = ledger.reports.map(r => {
  const start = Number(r.date.slice(0, 4)) - Number(r.date.slice(5, 7) < '08');
  return {
    id: r.id, team: r.team, date: r.date, competition: r.competition, opponent: r.opponent, result_score: r.score,
    goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
    season: start + '/' + String(start + 1).slice(2),
  };
});
const all = buildChanceCreationReport(fixtures, { view: 'map' });
const byKey = new Map(all.shots.map(s => [s.key, s]));

test('join the 208-fixture ledgers by match and credit, retaining the pass and shot sources separately', () => {
  assert.deepEqual([all.matches, all.covered, all.chances, all.shots.length, byKey.size], [208, 208, 380, 380, 380]);
  assert.deepEqual(buildChanceCreationReport(fixtures.toReversed(), { view: 'map' }).shots, all.shots);
  assert.deepEqual(['goal', 'play', 'commentary', 'laliga'].map(source =>
    all.shots.filter(s => s.key.includes(':' + source + ':')).length), [73, 291, 12, 4]);
  for (const shot of all.shots) {
    assert.equal(shot.source, shot.key.includes(':laliga:') ? 'LaLiga' : 'ESPN');
    assert.equal(new URL(shot.sourceUrl).hostname, shot.source === 'LaLiga' ? 'www.laliga.com' : 'www.espn.com');
    assert.equal(shot.outcome === 'goals', shot.key.includes(':goal:'));
  }
  for (const archive of [attempts, goals]) {
    assert.deepEqual(archive.reports.map(r => r.id), fixtures.map(f => f.id));
    for (const r of archive.reports) {
      for (const s of r.shots ?? []) {
        const shot = byKey.get(r.id + ':' + s.link);
        assert.ok(shot);
        assert.deepEqual([shot.model, shot.modelUrl, shot.x, shot.y, shot.xg], ['FotMob', r.url, s.x, s.y, s.expectedGoals]);
      }
      for (const s of r.chart ?? []) {
        const shot = byKey.get(r.id + ':' + s.link);
        assert.ok(shot);
        const { x, y } = shotOrigin(s.side, s.line);
        assert.deepEqual([shot.model, shot.modelUrl, shot.x, shot.y, shot.xg], ['365Scores', r.url, x, y, Number(s.xg)]);
      }
    }
  }
  const { marks, missing } = recipientPitch(all.shots);
  assert.deepEqual([marks.length, marks.filter(mark => mark.outcome === 'goals').length], [380, 73]);
  assert.deepEqual(missing, []);
  assert.deepEqual(all.shots.filter(s => s.modelMinute).map(s => [s.key, s.slug, s.minute, s.modelMinute, s.xg]),
    [['318:play:52019852', 'anthony-gordon', '49′', '48′', 0.06240382790565491]]);
});

test('keep only the credited attempt in repeated sequences and respect the shot clock and goal-line clearance', () => {
  const repeated = all.shots.filter(s => s.match === 325 && s.minute === '78′');
  assert.deepEqual(repeated.map(s => [s.key, s.slug, s.xg]), [['325:play:52654228', 'anthony-gordon', 0.2569166421890259]]);
  assert.equal(byKey.get('261:play:46038899')?.outcome, 'blocked');
  assert.equal(byKey.get('193:goal:43570082')?.minute, '45+6′');
  assert.equal(byKey.get('250:goal:45267551')?.minute, '90+6′');
  assert.equal(byKey.get('217:laliga:104')?.model, '365Scores');
  assert.equal(byKey.get('140:commentary:61')?.outcome, 'saved');
});

test('duplicate or stale fixtures and mismatched player, minute, outcome or evidence IDs cannot attach shot data', () => {
  const row = fixtures.find(f => f.id === 129);
  assert.ok(row);
  const game = chanceGame(row);
  assert.ok(game);
  const [event] = game.events;
  assert.ok(event);
  assert.equal(recipientShots([game], all.players)[0].model, 'FotMob');
  assert.deepEqual(recipientShots([game], []), []);
  for (const rows of [[row, row], [{ ...row, date: '1999-01-01' }], [{ ...row, opponent: 'Other' }]]) {
    assert.deepEqual(buildChanceCreationReport(rows, { view: 'map' }).shots, []);
  }
  const mismatches: typeof game.events = [
    { ...event, player: 231050 }, { ...event, minute: "80'+1'" },
    { ...event, link: event.link.replace('play:', 'goal:') }, { ...event, link: 'play:0' },
    { ...event, outcome: 'goals' }, { ...event, outcome: 'saved' },
  ];
  for (const patch of mismatches) {
    const [shot] = recipientShots([{ ...game, events: [patch] }], all.players);
    assert.deepEqual([shot.model, shot.modelUrl, shot.x, shot.y, shot.xg], [null, null, null, null, null]);
  }
});

test('the map isolates a recipient while the finishing comparison keeps peers in the same scope', () => {
  const scope = { team: 'club', competition: 'La Liga', period: '2025-26' };
  const player = 'fermin-lopez';
  const peers = buildChanceCreationReport(fixtures, { view: 'map', ...scope });
  const single = buildChanceCreationReport(fixtures, { view: 'map', player, ...scope });
  const comparison = buildChanceCreationReport(fixtures, { view: 'finishing', player, ...scope });
  assert.equal(peers.shots.length, 71);
  assert.ok(peers.shots.every(s => s.team === 'Barcelona' && s.competition === 'La Liga' &&
    s.date >= '2025-08-01' && s.date < '2026-08-01'));
  assert.ok(single.valid && comparison.valid && single.selected && comparison.selected);
  assert.equal(single.selected.id, comparison.selected.id);
  assert.equal(single.shots.length, single.selected.chances);
  assert.deepEqual(single.shots, peers.shots.filter(s => s.slug === player));
  assert.deepEqual(comparison.shots, peers.shots);
  assert.deepEqual(single.players, peers.players);
  assert.deepEqual(Object.fromEntries(chanceCreationParams(single.filters)), { view: 'map', ...scope, player });
  assert.deepEqual(Object.fromEntries(chanceCreationParams(comparison.filters)), { view: 'finishing', ...scope, player });
  const spain = buildChanceCreationReport(fixtures, { view: 'map', team: 'spain', period: '2025' });
  assert.deepEqual(spain.shots, all.shots.filter(s => s.team === 'Spain' && s.date.startsWith('2025')));
  assert.equal(spain.shots.length, 10);
});

test('invalid and ambiguous filters cannot fall back to unfiltered shots; the default report has no map payload', () => {
  for (const query of [{ view: 'constructor' }, { view: ['map', 'finishing'] }, { view: 'finishing', player: 'unknown' },
    { view: 'map', player: ['raphinha', 'pedri'] }, { view: 'map', team: 'spain', player: 'raphinha' },
    { view: 'map', competition: 'unknown' }, { view: 'map', period: '1900' }]) {
    const report = buildChanceCreationReport(fixtures, query);
    assert.equal(report.valid, false);
    assert.deepEqual(report.shots, []);
  }
  assert.deepEqual(buildChanceCreationReport(fixtures, { player: 'raphinha' }).shots, []);
  assert.deepEqual(buildChanceCreationReport([], { view: 'map' }).shots, []);
});
