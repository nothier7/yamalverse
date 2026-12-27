import test from 'node:test';
import assert from 'node:assert/strict';
import type { MatchLogRow } from './queries/getMatchLog';
import { evolution, evolutionQuery, evolutionImage, evolutionHref, selection } from './shotEvolution.ts';
import { siteLanguages } from './siteLanguages.ts';
import { languageHref } from './locale.ts';
import archive from '../../../scripts/backfills/fotmob-possession.json' with { type: 'json' };
const games: MatchLogRow[] = archive.filter(g => g.date <= '2026-12-02').map(g => ({
    ...g, result_score: g.score, type: g.team === 'Barcelona' ? 'Club' : 'International', year: +g.date.slice(0,4),
    season: null, round: null, location: null, result_outcome: null, goals: null, assists: null, minutes: null, rating: null,
    yellow_cards: null, red_cards: null, take_ons_successful: null, take_ons_attempted: null,
  }));

test('five periods reconcile mapped attempts, goals, empty and missing games in date/id order', () => {
  const all = evolution(games.toReversed(), new URLSearchParams());
  assert.ok(all);
  assert.equal(evolutionHref('en', selection(all)), '/shooting/evolution?from=2025-26&to=2026-27');
  assert.equal(evolutionImage('en', all), '/shooting/evolution/chart?from=2025-26&to=2026-27&locale=en');
  assert.match(evolutionImage('en', all, true), /from=2025-26&to=2026-27/);
  assert.equal(evolutionQuery(new URLSearchParams('locale=en')), false);
  assert.equal(evolutionQuery(new URLSearchParams('from=2026-27&locale=en')), false);
  const periods = all.options.toReversed().map(from => {
    const to = all.options.find(key => key !== from);
    assert.ok(to);
    const r = evolution(games.toReversed(), new URLSearchParams({ from, to }));
    assert.ok(r);
    return r.from;
  });
  const rows = periods.flatMap(p => p.games);
  assert.deepEqual(rows.map(r => r.game.id), games.toSorted((a,b) => a.date.localeCompare(b.date) || a.id-b.id).map(g => g.id));
  assert.deepEqual([rows.length, rows.filter(r => r.shots === 0).length, rows.filter(r => r.shots === null).length], [208,21,9]);
  assert.equal(new Set(periods.flatMap(p => p.points.map(s => s.id))).size, 675);
  assert.deepEqual(periods.map(p => [p.attempts,p.goals,p.target]), [[1,0,1],[107,9,36],[241,19,90],[206,25,74],[120,19,37]]);
  assert.equal(all.to.distance?.toFixed(3), '17.907');
  assert.equal(all.to.conversion, 19/120);
  assert.equal(all.from.xgPerShot?.toFixed(3), '0.113');
});

test('identity mismatch, no attempts and absent comparison do not invent rates', () => {
  const empty = games.find(g => g.id === 129);
  const other = games[0];
  assert.ok(empty);
  const r = evolution([empty, { ...other, opponent: 'Mismatch' }], new URLSearchParams());
  assert.ok(r);
  assert.equal(r.from.covered, 0);
  assert.equal(r.to.covered, 1);
  assert.equal(r.from.distance, null);
  assert.equal(r.to.conversion, null);
  assert.equal(evolution([empty],new URLSearchParams()), null);
});

test('team, period and format are bounded and shareable', () => {
  const r = evolution(games, new URLSearchParams('team=international&from=2024&to=2025'));
  assert.ok(r);
  assert.ok(r.from.games.every(g => g.game.year === 2024 && g.game.type === 'International'));
  for (const lang of siteLanguages) {
    const href = evolutionHref(lang, selection(r));
    const [path, query] = href.split('?');
    assert.equal(query, 'team=international&from=2024&to=2025');
    assert.equal(languageHref(path, new URLSearchParams(query + '&utm_source=copy')), href);
    const url: URL = new URL(evolutionImage(lang, r, true), 'https://www.yamalverse.com');
    assert.ok(evolutionQuery(url.searchParams));
    for (const bad of ['&team=club','&locale=en','&to=2026','&unknown=1']) {
      assert.equal(evolutionQuery(new URLSearchParams(url.search + bad)), false);
    }
  }
});
