import assert from 'node:assert/strict';
import test from 'node:test';
import { fotmobExpected } from './expectedStats.ts';
import { presentMatchStats } from './matchConfidence.ts';

const url = 'https://www.fotmob.com/match/3918249?player=1467236';

test('a matching FotMob report preserves differences from the reviewed archive', () => {
  const match = Object.freeze({
    id: 128, touches: null, xg: 0.4, npxg: 0.4, xa: 0,
    expected_source_url: url, fotmob_xg: 0.35, fotmob_npxg: 0.35, fotmob_xa: 0.33,
  });
  assert.deepEqual(fotmobExpected(match), { url, xg: 0.35, npxg: 0.35, xa: 0.33 });
  assert.deepEqual(presentMatchStats(match), { touches: null, xg: 0.4, npxg: 0.4, xa: 0 });
});

test('a reported zero is not a missing value and does not fill an unverified archive zero', () => {
  const match = { id: 245, touches: 44, xg: 0, npxg: 0, xa: 0,
    expected_source_url: url, fotmob_xg: 0, fotmob_xa: 0 };
  assert.deepEqual(fotmobExpected(match), { url, xg: 0, npxg: null, xa: 0 });
  assert.deepEqual(presentMatchStats(match), { touches: 44, xg: null, npxg: null, xa: null });
});

test('partial FotMob reports never infer missing totals or non-penalty xG', () => {
  const partial = { expected_source_url: url, fotmob_xa: 0.11 };
  assert.deepEqual(fotmobExpected(partial), { url, xg: null, npxg: null, xa: 0.11 });
  assert.deepEqual(fotmobExpected({ ...partial, fotmob_npxg: 0.2 }), { url, xg: null, npxg: null, xa: 0.11 });
  assert.deepEqual(fotmobExpected({ ...partial, fotmob_xg: 0.3, fotmob_npxg: 0.31 }),
    { url, xg: 0.3, npxg: null, xa: 0.11 });
  assert.equal(fotmobExpected({ expected_source_url: url, fotmob_npxg: 0.3 }), null);
  for (const invalid of [NaN, Infinity, -1, 31]) {
    assert.equal(fotmobExpected({ expected_source_url: url, fotmob_xg: invalid, fotmob_xa: invalid }), null);
  }
});

test('missing, unrelated or unverified FotMob links cannot introduce a source column', () => {
  assert.equal(fotmobExpected({}), null);
  for (const source of [null, undefined, 'https://www.fotmob.com/match/3918249',
    url.replace('1467236', '12345'), url.replace('www.fotmob.com', 'example.com'), url + '&other=1']) {
    assert.equal(fotmobExpected({ expected_source_url: source, fotmob_xg: 0.4 }), null);
  }
});
