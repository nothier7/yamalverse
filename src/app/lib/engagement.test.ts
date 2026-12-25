import test from 'node:test';
import assert from 'node:assert/strict';
import { engagementSurface, readEngagement, shareUrl } from './engagement.ts';

test('Spanish engagement counts use the existing feature categories without retaining a route or ID', () => {
  assert.equal(engagementSurface('/es/grandes-partidos'), 'big-games');
  assert.equal(engagementSurface('/es/yamal-vs-messi'), 'yamal-vs-messi');
  assert.equal(engagementSurface('/es/partidos/194'), 'matches');
  assert.equal(engagementSurface('/es/rivales'), 'opponents');
  assert.equal(engagementSurface('/es/rivales/francia'), 'opponents');
  assert.equal(engagementSurface('/es/unlisted'), 'other');
});

test('only accepts aggregate event dimensions and rejects extra fields', () => {
  const read = (query: string) => readEngagement(new URLSearchParams(query));
  assert.deepEqual(read('surface=big-games&action=arrival'), { surface: 'big-games', action: 'arrival' });
  assert.equal(read('surface=big-games&action=arrival&q=personal'), null);
  assert.equal(read('surface=big-games&action=arrival&action=share'), null);
  assert.equal(read('surface=unknown&action=share'), null);
  assert.equal(read('surface=other&action=arbitrary'), null);
});

test('share URLs preserve the comparison and label arrivals', () => {
  const link = new URL(shareUrl('/yamal-vs-messi', new URLSearchParams('at=20&stat=goals')));
  assert.equal(link.searchParams.get('at'), '20');
  assert.equal(link.searchParams.get('utm_source'), 'statcard');
});
