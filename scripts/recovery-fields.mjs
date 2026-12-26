import assert from 'node:assert/strict';

export function recoveryFields(count, source) {
  assert.ok(Number.isSafeInteger(count) && count >= 0 && count <= 100, 'Invalid ball recoveries');
  assert.ok(typeof source === 'string' && /^https:\/\/www\.fotmob\.com\/match\/[1-9]\d*\?player=1467236$/.test(source),
    'Expected a FotMob match report for Lamine Yamal');
  return { ball_recoveries: count, ball_recoveries_source_url: source };
}
