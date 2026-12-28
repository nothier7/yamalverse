import assert from 'node:assert/strict';
import test from 'node:test';
import partners from '../../../scripts/backfills/uefa-pass-partners.json' with { type: 'json' };
import fixtures from '../../../scripts/backfills/uefa-match-stats.json' with { type: 'json' };
import cup from '../../../scripts/backfills/fifa-pass-partners.json' with { type: 'json' };
import { chemistryArchive as archive, chemistryGame, cupNetwork } from './chemistryData.ts';
import { partnerReport, partnerHref, partnerImage, readChemistryChart, readPartnerSelection, passingCombinationHref } from './chemistry.ts';
import { siteLanguages } from './siteLanguages.ts';

function select(query = '') {
  const report = partnerReport(archive, new URLSearchParams(query));
  assert.ok(report);
  return report;
}
const chart = (path: string) => readChemistryChart(archive, new URL(path, 'https://www.yamalverse.com'));

test('both directions reconcile by fixture; ranking measures passes, not matches played together', () => {
  const reports = [...fixtures].sort((a,b) => a.date.localeCompare(b.date));
  assert.deepEqual(archive.games.filter(g => g.provider === 'UEFA').map(g => g.id), reports.map(r => r.id));
  for (const game of reports) {
    const { match, ranking, games } = select('fixture=' + game.id);
    assert.equal(match?.date, game.date);
    assert.equal(ranking.reduce((sum, p) => sum + p.sent, 0), game.passing.completed);
    assert.equal(ranking.reduce((sum, p) => sum + p.received, 0), game.passing.received);
    assert.equal(games.length, 1);
  }
  const all = select();
  assert.deepEqual(all.selected, { id: '250096309', name: 'Jules Koundé', sent: 240, received: 344, total: 584, games: 29 });
  assert.equal(all.ranking.length, 71);
  assert.deepEqual(all.totals, { sent: 2101, received: 2954, total: 5055 });
  assert.equal(all.coverage.uefa, 62);
  assert.equal(all.coverage.fifa, 8);
  assert.equal(all.count, 70);
  assert.equal(all.games[0].game.id, 274);
  assert.equal(all.games[0].total, 71);
  assert.equal(select('partner=50327423').selected.total, 203);
  for (const fixture of [167,175,177]) assert.equal(select('fixture=' + fixture + '&partner=50327423').selected.name, 'Frenkie de Jong');
});

test('World Cup shirt numbers map to stable identities; an unknown recipient never becomes a partner', () => {
  const tournament = select('competition=wc&period=2026');
  assert.deepEqual(tournament.totals, { sent: 224, received: 331, total: 555 });
  assert.deepEqual(tournament.selected, { id: '150562676', name: 'Pedro Porro', games: 6, sent: 79, received: 93, total: 172 });
  assert.equal(tournament.ranking.length, 16);
  assert.equal(tournament.coverage.missing?.id, 312);
  assert.equal(select('fixture=312').totals.sent, 40);
  assert.equal(select('fixture=314').coverage.missing, undefined);
  assert.equal(select('fixture=314').selected.total, 41);
  assert.equal(select('partner=150562676').selected.total, 310);
  const players = new Map(Object.entries(cup.players));
  for (const fixture of cup.reports) {
    const { ranking, match } = select('fixture=' + fixture.id);
    assert.equal(match?.source, fixture.source + '#page=' + fixture.page);
    const incoming = new Map(Object.entries(fixture.received));
    for (const [shirt, sent] of Object.entries(fixture.sent)) {
      const received = incoming.get(shirt);
      const pair = ranking.find(p => p.name === players.get(shirt));
      if (!sent && !received) assert.equal(pair, undefined);
      else assert.deepEqual([pair?.sent, pair?.received], [sent, received]);
    }
  }
  const partial = structuredClone(cup.reports[0]);
  Reflect.deleteProperty(partial.received, '5');
  assert.equal(cupNetwork(partial), null);
  assert.equal(cupNetwork({ ...cup.reports[0], opponent: 'Belgium' }), null);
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
  for (const q of ['locale=en&total=1','locale=fr&fixture=000151','locale=it','locale=pt&partner=1&partner=2','locale=es&format=foo',
    'locale=en&direction=unknown', 'locale=es&direction=sent&direction=received', 'locale=en&partner=wc26-05']) {
    assert.equal(chart('/chemistry/chart?' + q).status, 400);
  }
  for (const q of ['fixture=999', 'fixture=151&partner=250096309','fixture=151&competition=euro','period=2042',
    'competition=wc&partner=250096309', 'competition=wc&partner=wc26-11', 'fixture=307&partner=150562676']) {
    assert.equal(chart('/chemistry/chart?locale=en&' + q).status, 404);
  }
});

test('direction rankings and exports preserve both axes for every fixture in either archive order', () => {
  const reversed = { ...archive, games: archive.games.toReversed() };
  for (const direction of ['sent', 'received']) {
    for (const game of [null, ...archive.games]) {
      const query = 'direction=' + direction + (game ? '&fixture=' + game.id : '');
      const { ranking, games, metric, selected, filters, peak } = select(query);
      const other = partnerReport(reversed, new URLSearchParams(query));
      assert.equal(metric, direction);
      assert.deepEqual(other?.ranking, ranking);
      assert.deepEqual(other?.games, games);
      assert.ok(ranking.every((p, i) => p.total <= peak && (!i || p[metric] <= ranking[i-1][metric])));
      assert.ok(games.every((g, i) => !i || g[metric] <= games[i-1][metric]));
      assert.equal(selected.id, ranking[0].id);
      for (const lang of siteLanguages) {
        const focus = ranking.at(-1);
        assert.ok(focus);
        const pinned = { ...filters, partner: focus.id };
        const png = chart(partnerImage(lang, pinned, true));
        assert.equal(png.status, 200);
        assert.deepEqual(png.report.filters, pinned);
        assert.deepEqual(png.report.selected, focus);
        assert.ok(png.report.nodes.some(node => node.id === focus.id));
      }
    }
  }
});

test('recent combinations stay chronological, and drilldowns and passing links retain available filters', () => {
  const scope = 'competition=wc&partner=150562676&direction=sent';
  const report = select(scope);
  assert.deepEqual(report.recent.map(r => r.game.id), [308, 310, 311, 312, 313, 314]);
  assert.equal(report.games[0].game.id, 312);
  assert.equal(select().recent.length, 8);
  for (const { game, sent, received } of report.recent) {
    const focus = readPartnerSelection(archive, new URLSearchParams(scope + '&fixture=' + game.id));
    assert.deepEqual([focus?.selected.sent, focus?.selected.received], [sent, received]);
  }
  for (const bad of ['&direction=received', '&fixture=307', '&partner=1', '&period=2025']) {
    assert.equal(readPartnerSelection(archive, new URLSearchParams(scope + bad)), null);
  }
  assert.equal(passingCombinationHref(archive, 'es', { competition: 'FIFA World Cup', period: 'year:2026' }),
    '/es/quimica?competition=wc&period=2026');
  assert.equal(passingCombinationHref(archive, 'en', { competition: 'Champions Lg', period: 'season:2024/25' }),
    '/chemistry?competition=ucl&period=2024-25');
});
