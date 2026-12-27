import assert from 'node:assert/strict';
import test from 'node:test';
import { cupGames, movementReport, movementHref, movementImage, readMovementChart } from './movement.ts';
import { siteLanguages } from './siteLanguages.ts';

test('aggregate only the eight 2026 FIFA reports, separating movement and breaking lines', () => {
  const report = movementReport();
  assert.ok(report);
  assert.equal(report.game, null);
  assert.deepEqual([report.received, report.total, report.completed, report.attempted], [139, 317, 49, 74]);
  assert.deepEqual(report.moves.map(row => row.count), [118, 21, 30, 29, 3, 116]);
  assert.deepEqual(report.directions.map(row => row.count), [18, 38, 18]);
  assert.deepEqual(report.deliveries.map(row => row.count), [35, 15, 24]);
});

test('every opponent selects the correct numbers, including explicit zeroes and alternate PDF pages', () => {
  assert.deepEqual(cupGames.map(g => g.code), ['CPV', 'KSA', 'URU', 'AUT', 'POR', 'BEL', 'FRA', 'ARG']);
  for (const game of cupGames) {
    const report = movementReport(String(game.id));
    assert.ok(report);
    assert.deepEqual([report.total, report.received], [game.offers.total, game.offers.received]);
    assert.deepEqual([report.attempted, report.completed], [game.breaks.attempted, game.breaks.completed]);
    assert.equal(report.moves[0].count, game.offers.movement.in_behind);
    assert.equal(report.directions.reduce((n, row) => n + row.count, 0), report.attempted);
  }
  assert.match(movementReport('312')?.game?.offersPdf ?? '', /BEL-ALT.pdf#page=43$/);
  assert.match(movementReport('313')?.game?.breaksPdf ?? '', /FRA-V-ESP.pdf#page=11$/);
  assert.deepEqual(movementReport('310')?.deliveries.map(m => m.count), [2, 0, 4]);
});

test('share URLs preserve exactly the same selection in five languages and both sizes', () => {
  const base = 'https://www.yamalverse.com';
  for (const locale of siteLanguages) {
    for (const game of [undefined, ...cupGames]) {
      const page = new URL(movementHref(locale, game?.id), base);
      assert.equal(page.searchParams.get('fixture'), game ? String(game.id) : null);
      assert.ok(locale === 'en' ? page.pathname === '/movement' : page.pathname.startsWith('/' + locale + '/'));
      for (const square of [true, false]) {
        const selection = readMovementChart(new URL(movementImage(locale, game?.id, square), base));
        assert.equal(selection.status, 200);
        assert.equal(selection.locale, locale);
        assert.equal(selection.square, square);
        assert.equal(selection.report.game?.id, game?.id);
      }
    }
  }
});

test('reject forged values, duplicate parameters and unsupported fixtures', () => {
  const request = (query: string) => readMovementChart(new URL('https://www.yamalverse.com/movement/chart?' + query));
  for (const query of ['locale=de', 'locale=es&locale=pt', 'locale=fr&format=wide', 'locale=ca&completed=999',
    'locale=en&fixture=314&fixture=307', 'locale=pt&format=square&format=square', 'fixture=308']) {
    assert.equal(request(query).status, 400, query);
  }
  for (const id of ['', '0314', '314.0', '-1', '315']) {
    assert.equal(movementReport(id), null);
    assert.equal(request('locale=en&fixture=' + id).status, 404);
  }
  assert.equal(movementReport(['307', '308']), null);
});
