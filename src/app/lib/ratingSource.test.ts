import assert from 'node:assert/strict';
import test from 'node:test';
import { ratingSource } from './ratingSource.mjs';

test('labels original and quoted Sofascore numbers separately', () => {
  const match = 'https://www.sofascore.com/football/match/a-b/test#id:123';
  assert.deepEqual(ratingSource(match), { href: match, label: 'Sofascore' });
  for (const [article, publisher] of [
    ['https://www.fcbarca.com/123-match-report.html', 'FCBarca.com'],
    ['https://as.com/us/futbol/match-report-n/', 'AS'],
    ['https://www.comuniate.com/partido/23/6/21/betis-barcelona', 'Comuniate'],
    ['https://webapp.comuniate.com/partido/23/0/27/athletic-club-barcelona', 'Comuniate'],
    ['https://sport.detik.com/sepakbola/uefa/d-8252349/barcelona-frankfurt', 'detikSport'],
    ['https://terrikon.com/posts/459753', 'Terrikon'],
  ]) {
    assert.equal(ratingSource(article), null);
    assert.equal(ratingSource(article, 'FotMob'), null);
    assert.equal(ratingSource(article, 'Sofascore')?.label, 'Sofascore via ' + publisher);
  }
});

test('invalid or unrelated sources cannot be imported or displayed', () => {
  for (const url of ['bad-url', 'https://www.sofascore.com/', 'http://as.com/us/futbol/fixture-n/',
    'https://www.comuniate.com/partido/2024/betis-barcelona',
    'https://terrikon.com/posts/live', 'https://terrikon.com.example.com/posts/459753',
    'https://www.fcbarca.com.example.com/123-match-report.html', 'https://user@www.sofascore.com/news/game']) {
    assert.equal(ratingSource(url, 'Sofascore'), null);
  }
});
