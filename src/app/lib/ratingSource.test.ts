import assert from 'node:assert/strict';
import test from 'node:test';
import { ratingSource } from './ratingSource.mjs';

test('labels original and quoted Sofascore numbers separately', () => {
  const match = 'https://www.sofascore.com/football/match/a-b/test#id:123';
  assert.deepEqual(ratingSource(match), { href: match, label: 'Sofascore' });
  for (const [article, publisher] of [
    ['https://www.fcbarca.com/123-match-report.html', 'FCBarca.com'],
    ['https://as.com/us/futbol/match-report-n/', 'AS'],
  ]) {
    assert.equal(ratingSource(article), null);
    assert.equal(ratingSource(article, 'FotMob'), null);
    assert.equal(ratingSource(article, 'Sofascore')?.label, 'Sofascore via ' + publisher);
  }
});

test('invalid or unrelated sources cannot be imported or displayed', () => {
  for (const url of ['bad-url', 'https://www.sofascore.com/', 'http://as.com/us/futbol/fixture-n/',
    'https://www.fcbarca.com.example.com/123-match-report.html', 'https://user@www.sofascore.com/news/game']) {
    assert.equal(ratingSource(url, 'Sofascore'), null);
  }
});
