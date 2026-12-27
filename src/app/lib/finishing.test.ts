import test from 'node:test';
import assert from 'node:assert/strict';
import source from '../../../docs/backfills/expected-review.json' with { type: 'json' };
import { finishingReport, finishHref, finishImage } from './finishing.ts';

const rows = source.map(({id,date,team,competition,opponent,score,url,fotmob,archive}) => ({
  id,date,team,competition,opponent,result_score:score.replace('-', '–'),
  expected_source_url:url, fotmob_xg:fotmob.xg, goals:archive.goals,
}));
const run = (params = '') => finishingReport(rows, new URLSearchParams(params));

test('FotMob xG, post-shot xG and recorded goals share one reviewed sample in chronological order', () => {
  const report = finishingReport(rows.toReversed(), new URLSearchParams());
  assert.equal(report.count,208);
  assert.equal(report.games.length,133);
  assert.deepEqual(report.summary,{ goals:72, xg:58.69, xgot:70.83, delta:12.14 });
  assert.equal(report.games[0].goals,0);
  assert.ok(report.games.every((game,i) => !i || game.date > report.games[i-1].date));
  assert.equal(report.games.some(g => g.id === 136),false);
  assert.equal(run('team=club').games.length,108);
  assert.equal(run('team=international').games.length,25);
});

test('missing, negative and misattributed observations never become zero estimates', () => {
  for (const update of [{ goals:null }, { fotmob_xg:null }, { fotmob_xg:-1 },
    { date:'2026-01-01' }, { result_score:'4–1' }, { opponent:'Celta Vigo' },
    { expected_source_url:rows[1].expected_source_url }]) {
    const empty = finishingReport([{ ...rows[0], ...update }], new URLSearchParams());
    assert.equal(empty.summary,null);
    assert.deepEqual(empty.trend,[]);
  }
});

test('rolling totals only use full windows of covered games and fall back to single games', () => {
  const report = run('team=club&season=2025-26&window=5');
  assert.equal(report.games.length,33);
  assert.equal(report.trend.length,29);
  for (const [i,p] of report.trend.entries()) {
    const games = report.games.slice(i,i+5);
    assert.equal(p.start,games[0].date);
    assert.equal(p.end,games[4].date);
    for (const key of ['goals','xg','xgot'] as const) {
      assert.equal(p[key],games.reduce((n,g)=>n+Math.round(100*g[key]),0)/100);
    }
  }
  assert.equal(run('season=2022-23').span,1);
  assert.equal(run('team=international&season=2026').games.length,9);
  assert.equal(run('team=international&season=2025-26').filters.season,'all');
});

test('localized links and both chart formats retain only validated filters', () => {
  const { filters } = run('team=club&season=2025-26&window=5&goals=100');
  assert.equal(finishHref('es',filters),'/es/definicion?team=club&season=2025-26&window=5');
  assert.equal(finishImage('pt',filters,true),'/finishing/chart?team=club&season=2025-26&window=5&locale=pt&format=square');
  assert.equal(finishImage('ca',run('team=bogus&window=0').filters),'/finishing/chart?locale=ca');
});
