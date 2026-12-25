import test from 'node:test';
import assert from 'node:assert/strict';
import { readEngagement, shareUrl } from './engagement.ts';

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
