import { refresh, loadEvidence } from './refresh-post-match.mjs';
import archive from './backfills/score-sequences.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };
import test from 'node:test';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import ts from 'typescript';
import { reconcile } from './post-match-evidence.mjs';

const row = { id: 339, date: '2026-12-22', team: 'Barcelona', opponent: 'Deportivo Coruna', competition: 'La Liga',
  location: 'Away', result_score: '0–0', start: true, goals: 0, assists: 0, shots_total: 0 };
const source = () => {
  const status = { type: { name: 'STATUS_FULL_TIME', state: 'post', completed: true } };
  const sides = ['Deportivo','Barcelona'].map((displayName, i) => ({
    homeAway: i ? 'away' : 'home', score: '0', team: { id: i ? '83' : '111', displayName },
  }));
  const header = { id: '123', league: { slug: 'esp.1', name: 'LALIGA' },
    competitions: [{ id: '123', date: row.date + 'T20:00Z', status, competitors: sides }] };
  const roster = [{ starter: true, subbedIn: false, subbedOut: false, athlete: { id: '362150' } }];
  const integer = (key, value) => ({ key, stat: { type: 'integer', value } });
  const player = { id: 1467236, name: 'Lamine Yamal', teamName: row.team, teamId: 8634, shotmap: [],
    stats: [{ stats: { Recoveries: integer('recoveries', 4), goals: integer('goals', 0),
      assists: integer('assists', 0), shots: integer('total_shots', 0) } }] };
  const report = JSON.stringify({ general: { finished: true, matchId: 99, matchTimeUTCDate: header.competitions[0].date,
    leagueName: 'LaLiga', homeTeam: { name: 'Deportivo A Coruña', id: 555 }, awayTeam: { name: row.team, id: 8634 } },
    header: { status: { scoreStr: '0 - 0' } }, content: { playerStats: { 1467236: player }, matchFacts: { events: { events: [] } } } });
  return { summary: { header, keyEvents: [], rosters: [{ team: { id: '83' }, roster }] }, report, fotmobId: '99',
    url: 'https://site.api.espn.com/apis/site/v2/sports/soccer/esp.1/summary?event=123' };
};

test('ESPN Deportivo preserves the archive spelling, never conflated with Deportivo Alaves', () => {
  const rec = reconcile(row, source());
  assert.equal(rec.sequence.opponent, 'Deportivo Coruna');
  assert.deepEqual(rec.shots.shots, []);
  assert.throws(() => reconcile({ ...row, opponent: 'Deportivo Alaves' }, source()), /fixture mismatch/);
});

test('a missing provider count requires both an explicit empty map and a logged zero', () => {
  const sample = source();
  const game = JSON.parse(sample.report);
  const p = game.content.playerStats[1467236];
  delete p.stats[0].stats.shots;
  const run = record => reconcile(record, { ...sample, report: JSON.stringify(game) });
  assert.equal(run(row).shots.total_shots, 0);
  assert.throws(() => run({ ...row, shots_total: 1 }));
  delete p.shotmap;
  assert.throws(() => run(row));
});

test('the first generated appearance compiles with the report types even when optional stats are absent', () => {
  const appearances = [reconcile(row, source())];
  const config = ts.readConfigFile('tsconfig.json', ts.sys.readFile);
  const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd());
  const file = resolve('scripts/backfills/post-match.json');
  const host = ts.createCompilerHost(options);
  const read = host.readFile.bind(host);
  host.readFile = path => resolve(path) === file ? JSON.stringify({ appearances }) : read(path);
  const program = ts.createProgram([resolve('src/app/lib/postMatch.ts')], options, host);
  assert.deepEqual(program.getSemanticDiagnostics().map(e => ts.flattenDiagnosticMessageText(e.messageText, ' ')), []);
});

test('an unpublished optional xGOT value stays unknown, not zero', () => {
  const sample = source();
  const game = JSON.parse(sample.report);
  game.content.playerStats[1467236].stats[0].stats.xgot = { key: 'expected_goals_on_target_variant', stat: { type: 'double' } };
  const result = reconcile(row, { ...sample, report: JSON.stringify(game) });
  assert.equal(result.shots.expected_goals_on_target_variant, null);
});

const teams = [...historic, ...autumn].filter(s => s.id !== null);
const log = archive.reports.map((r, i) => ({
  ...r, result_score: r.score, start: teams[i].selection === 'starting', location: teams[i].location,
  goals: r.goals.filter(g => g.role === 'goal').length, assists: r.goals.filter(g => g.role === 'assist').length,
}));

test('no work for the existing log; append a verified appearance once; fail closed on inconsistent retries', async () => {
  const offline = () => assert.fail('no provider request expected');
  assert.deepEqual(await refresh(log, [], offline), []);
  const update = [...log, row];
  const entries = await refresh(update, [], record => reconcile(record, source()));
  assert.equal(entries.length, 1);
  assert.deepEqual(await refresh(update, entries, offline), entries);
  await assert.rejects(refresh([...update, row], entries, offline), /Duplicate/);
  await assert.rejects(refresh(log.slice(1), [], offline), /conflicts/);
  await assert.rejects(refresh([...log, { ...row, start: false }], entries, offline), /conflicts/);
  await assert.rejects(refresh([...log, { ...row, goals: 1 }], [], record => reconcile(record, source())), /#339/);
});

test('unfinalized match, mismatched score, incomplete changes and untrusted links cannot be published', async () => {
  const sample = source();
  sample.summary.header.competitions[0].status.type.completed = false;
  assert.throws(() => reconcile(row, sample), /not final/);
  assert.throws(() => reconcile({ ...row, result_score: '1-0' }, source()), /fixture mismatch/);
  assert.throws(() => reconcile({ ...row, start: false }, source()), /selection mismatch/);
  const incomplete = source();
  incomplete.summary.rosters[0].roster[0].subbedOut = true;
  assert.throws(() => reconcile(row, incomplete), /Missing substitution/);
  const board = { events: [{ id: '123', competitions: sample.summary.header.competitions }] };
  const read = async url => {
    assert.ok(url.startsWith('https://site.api.espn.com/'));
    return Response.json(board);
  };
  await assert.rejects(loadEvidence({ ...row, expected_source_url: 'https://other.invalid/?player=1467236' }, read),
    /Conflicting FotMob/);
});
