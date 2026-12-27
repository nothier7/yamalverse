import assert from 'node:assert/strict';
import test from 'node:test';
import partners from '../../../scripts/backfills/uefa-pass-partners.json' with { type: 'json' };
import fixtures from '../../../scripts/backfills/uefa-match-stats.json' with { type: 'json' };
import { chemistryArchive as archive, chemistryGame } from './chemistryData.ts';
import { partnerReport, partnerHref, partnerImage, readChemistryChart } from './chemistry.ts';
import { siteLanguages } from './siteLanguages.ts';

function select(query = '') {
  const report = partnerReport(archive, new URLSearchParams(query));
  assert.ok(report);
  return report;
}
const chart = (path: string) => readChemistryChart(archive, new URL(path, 'https://www.yamalverse.com'));

test('both directions reconcile by fixture; ranking measures passes, not matches played together', () => {
  const reports = [...fixtures].sort((a,b) => a.date.localeCompare(b.date));
  assert.deepEqual(archive.games.map(g => g.id), reports.map(r => r.id));
  for (const game of reports) {
    const { match, ranking, games } = select('fixture=' + game.id);
    assert.equal(match?.date, game.date);
    assert.equal(ranking.reduce((sum, p) => sum + p.sent, 0), game.passing.completed);
    assert.equal(ranking.reduce((sum, p) => sum + p.received, 0), game.passing.received);
    assert.equal(games.length, 1);
  }
  const all = select();
  assert.deepEqual(all.selected, { id: '250096309', name: 'Jules Koundé', sent: 240, received: 344, total: 584, games: 29 });
  assert.equal(all.ranking.length, 70);
  assert.equal(all.ranking.reduce((sum, p) => sum + p.total, 0), 4500);
  assert.equal(all.games[0].game.id, 274);
  assert.equal(all.games[0].total, 71);
  assert.equal(select('partner=50327423').selected.total, 203);
  for (const fixture of [167,175,177]) assert.equal(select('fixture=' + fixture + '&partner=50327423').selected.name, 'Frenkie de Jong');
});

test('incomplete distributions and mismatched references are not displayed as zeroes', () => {
  const g = partners.matches[0];
  assert.equal(chemistryGame({ ...g, date: '2024-01-01' }), null);
  assert.equal(chemistryGame({ ...g, team_id: '50080' }), null);
  const partial = structuredClone(g);
  const first = Object.keys(partial.passing_distribution_received)[0];
  Reflect.deleteProperty(partial.passing_distribution_received, first);
  assert.equal(chemistryGame(partial), null);
  const short = select('fixture=151&partner=250005335');
  assert.equal(short.selected.sent, 0);
  assert.equal(short.selected.received, 1);
  assert.equal(short.nodes.length, 2);
});

test('competition filters scope periods, matches and partners together', () => {
  assert.equal(select('competition=ucl').count, 37);
  assert.equal(select('competition=euro&period=2024').count, 7);
  assert.equal(select('competition=ucl&period=2023-24&fixture=151').match?.id, 151);
  assert.equal(select('competition=ucl&period=2023-24&fixture=320').filters.fixture, '');
  assert.equal(select('fixture=151&partner=250096309').filters.partner, '');
  assert.equal(select('fixture=151&partner=250096309').selected.name, 'Pedri');
  assert.equal(partnerReport({ players: {}, games: [] }, new URLSearchParams()), null);
});

test('every teammate is selectable even outside the top six, and links preserve the selected pair', () => {
  for (const pair of select().ranking) {
    const { filters, nodes, games } = select('partner=' + pair.id);
    assert.ok(nodes.some(p => p.id === pair.id));
    assert.equal(games.length, pair.games);
    assert.equal(games.reduce((n, g) => n + g.total, 0), pair.total);
    for (const lang of siteLanguages) {
      assert.ok(partnerHref(lang, filters).endsWith('partner=' + pair.id));
      const png = chart(partnerImage(lang, filters, true));
      assert.equal(png.status, 200);
      assert.equal(png.report.selected.id, pair.id);
      assert.equal(png.locale, lang);
      assert.equal(png.square, true);
    }
  }
});

test('chart URLs cannot fabricate totals or silently fall back to another fixture or partner', () => {
  for (const q of ['locale=en&total=1','locale=fr&fixture=000151','locale=it','locale=pt&partner=1&partner=2','locale=es&format=foo']) {
    assert.equal(chart('/chemistry/chart?' + q).status, 400);
  }
  for (const q of ['fixture=999', 'fixture=151&partner=250096309','fixture=151&competition=euro','period=2042']) {
    assert.equal(chart('/chemistry/chart?locale=en&' + q).status, 404);
  }
});
