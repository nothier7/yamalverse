import assert from 'node:assert/strict';
import test from 'node:test';
import rows from '../../../scripts/backfills/uefa-match-stats.json' with { type: 'json' };
import { worldCupMoments } from '../competitions/worldCupMoments.ts';
import { speedHref, speedImage, speedReport } from './speed.ts';
import { languageHref } from './locale.ts';

const games = rows.map(({ id, date, opponent, team, competition, score }) => {
  const year = Number(date.slice(0, 4)) - Number(date.slice(5, 7) < '07');
  return { id, date, opponent, team, competition, result_score: score.replace('-', '–'),
    minutes: 90, goals: 0, assists: 0, season: year + '/' + String(year + 1).slice(2) };
});
const archive = [...games, ...worldCupMoments.map(g => ({ ...g, competition: 'FIFA World Cup',
  team: 'Spain', minutes: 90, result_score: g.score, season: null }))];
const report = (s = '') => speedReport(archive, new URLSearchParams(s));

test('physical records match the exact fixture and do not invent running stats on qualifiers', () => {
  const r = report();
  assert.ok(r);
  assert.equal(r.count, 58);
  assert.equal(r.peak.id, 192);
  assert.equal(r.peak.speed, 33.3);
  assert.equal(r.sprints * r.count, 804);
  assert.equal(r.games.every(g => g.source === 'uefa' && g.bands !== null), true);
  assert.equal(speedReport(games.map(g => ({ ...g, opponent: 'Unknown' })), new URLSearchParams()), null);
  assert.equal(speedReport(games.map(g => ({ ...g, result_score: '0-19' })), new URLSearchParams()), null);
  assert.equal(report('competition=euro')?.count, 7);
});

test('FIFA is an independent sample with numeric zones and its own match source links', () => {
  const r = report('source=fifa&competition=ucl&metric=sprints');
  assert.ok(r);
  assert.equal(r.count, 8);
  assert.equal(r.peak.speed, 32.9);
  assert.equal(r.sprints * r.count, 262);
  assert.ok(r.games.every(g => g.source === 'fifa' && g.bands?.length === 5));
  assert.match(r.games.find(g => g.id === 312)?.url ?? '', /ALT.pdf#page=50$/);
  assert.equal(speedHref('es', r.filters), '/es/velocidad?source=fifa&metric=sprints');
  assert.equal(r.ranked[0].sprints, 50);
});

test('season drilldown, locale switch and download keep the same ranking and coverage', () => {
  const query = 'competition=ucl&metric=distance&period=2024-25';
  const r = report(query);
  assert.ok(r);
  assert.equal(r.count, 13);
  assert.equal(r.periods.length, 4);
  assert.equal(r.ranked[0].id, 248);
  assert.equal(r.ranked[0].distance, 12.735);
  assert.equal(speedHref('fr', r.filters), '/fr/vitesse?' + query);
  assert.equal(languageHref('/ca/velocitat', new URLSearchParams(query + '&utm_medium=share')), '/ca/velocitat?' + query);
  assert.equal(speedImage('pt', r.filters, true), '/speed/chart?' + query + '&locale=pt&format=square');
  assert.deepEqual(report('source=abc&metric=bad&competition=no&period=2022')?.filters, report()?.filters);
});
