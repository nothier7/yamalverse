import assert from 'node:assert/strict';
import test from 'node:test';
import { competitiveDribbles } from './competitive-dribbles.mjs';
import { leagues } from '../src/app/lib/pitchClient.ts';

const player = (id, dribbles, team = 'First') => ({
  id:'p_' + id, name:'Name ' + id, team, dribbles, private:'not published',
});

function sample() {
  const source = 'Reviewed provider';
  const fixtures = [], reports = [];
  function add(day, league, kind, lines, senior = true) {
    const id = 'm_' + fixtures.length;
    const date = '2026-' + day;
    fixtures.push({id, date, league, kind, senior, outfield:lines.map(p => p.id)});
    reports.push({id, date, league, source, lines});
  }
  for (const [i, league] of Object.values(leagues).entries()) {
    add('03-0' + (i + 1), league, 'league', [player(i, 10 - i)]);
  }
  add('01-01', 'World Cup', 'international', [player(5, 2, 'Nation'), player(6, 90, 'Other')]);
  add('02-01', 'Domestic Cup', 'cup', [player(5, 3), player(6, 35)]);
  add('06-01', 'La Liga', 'league', [player(5, 0)]);
  add('08-01', 'Serie A', 'league', [player(5, 4, 'Second')]);
  add('09-01', 'Nations League', 'international', [player(5, 5, 'Nation')]);
  add('04-01', 'Friendly', 'friendly', [player(4, 99)]);
  add('05-01', 'Youth Cup', 'cup', [player(4, 88)], false);
  return {manifest:{year:2026, source, fixtures}, reports, add};
}

test('select year-end leaders first and keep all competitive months, including pre-eligibility games', () => {
  const {manifest, reports} = sample();
  const input = structuredClone({manifest, reports});
  const race = competitiveDribbles(manifest, reports);
  assert.equal(race.year, 2026);
  assert.deepEqual(race.players.map(p => p.id), ['p_5','p_0','p_1','p_2','p_3']);
  assert.deepEqual(race.players[0], {id:'p_5', name:'Name 5', club:'First',
    transfer:{month:8, club:'Second'}, totals:[2,5,5,5,5,5,5,9,14,14,14,14]});
  assert.deepEqual(race.players[1].totals, [0,0,10,10,10,10,10,10,10,10,10,10]);
  assert.deepEqual({manifest, reports}, input);
  assert.deepEqual(competitiveDribbles(manifest, reports.slice(0, -2).reverse()), race);
  assert.doesNotMatch(JSON.stringify(race), /private|source|provider|Nation/);
});

test('the year is not hardcoded, ties are stable and multiple entrants can transfer', () => {
  const {manifest, reports, add} = sample();
  add('12-31','Premier League','league',[player(4, 1), player(0, 4, 'Last')]);
  manifest.year = 2027;
  for (const row of [...manifest.fixtures, ...reports]) row.date = '2027' + row.date.slice(4);
  const race = competitiveDribbles(manifest, reports.reverse());
  assert.equal(race.year, 2027);
  assert.deepEqual(race.players.map(p => p.id), ['p_0','p_5','p_1','p_2','p_3']);
  assert.deepEqual(race.players[0].transfer, {month:12,club:'Last'});
  assert.equal(race.players[0].totals[11], 14);
  assert.equal(race.players[1].transfer.month, 8);
});

test('reject omitted, mismatched or duplicate games and incomplete competition coverage', () => {
  const {manifest, reports} = sample();
  assert.throws(() => competitiveDribbles(manifest, reports.slice(1)), /Missing fixture/);
  assert.throws(() => competitiveDribbles(manifest, [...reports, reports[0]]), /duplicate/);
  assert.throws(() => competitiveDribbles({...manifest, fixtures:[...manifest.fixtures, manifest.fixtures[0]]}, reports), /manifest/);
  assert.throws(() => competitiveDribbles({...manifest, fixtures:manifest.fixtures.slice(1)}, reports.slice(1)), /coverage/);
  for (const mismatch of [{date:'2026-01-01'}, {league:'other'}, {source:'second provider'}, {id:'m_unknown'}]) {
    assert.throws(() => competitiveDribbles(manifest, [{...reports[0], ...mismatch}, ...reports.slice(1)]), /fixture/);
  }
  for (const bad of [{date:'2025-12-31'}, {date:'2026-02-29'}, {senior:null}, {kind:'unknown'}]) {
    const changed = [{...manifest.fixtures[0], ...bad}, ...manifest.fixtures.slice(1)];
    assert.throws(() => competitiveDribbles({...manifest, fixtures:changed}, reports), /manifest/);
  }
});

test('verify every outfield player, even when the affected player is not in the top five', () => {
  const {manifest, reports} = sample();
  const report = reports[5];
  const [a, b] = report.lines;
  for (const lines of [[a], [a, a], [a, player(9, 1)], [a, {...b,source:'other'}],
    ...[null, undefined, -1, 1.5, '1', Infinity].map(dribbles => [a, {...b,dribbles}])]) {
    report.lines = lines;
    assert.throws(() => competitiveDribbles(manifest, reports), /roster|player/);
  }
});

test('a second club transfer for a finalist cannot silently overwrite the first', () => {
  const {manifest, reports, add} = sample();
  add('11-21','International Club Cup','cup',[player(5, 0, 'Third')]);
  assert.throws(() => competitiveDribbles(manifest, reports), /Multiple transfers/);
});
