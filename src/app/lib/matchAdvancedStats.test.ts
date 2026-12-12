import assert from 'node:assert/strict';
import test from 'node:test';
import { readMatchAdvancedStats } from './matchAdvancedStats.ts';

const matchUrl = 'https://www.sofascore.com/football/match/galatasaray-barcelona/abcd#id:99';

test('keeps recorded zeroes and leaves unreported stats blank', () => {
  assert.deepEqual(readMatchAdvancedStats({ key_passes: 0, duels_won: 8 }, matchUrl), {
    kind: 'recorded',
    stats: {
      key_passes: 0, big_chances_created: null, duels_won: 8, duels_attempted: null,
      fouls_drawn: null, penalties_won: null, crosses_completed: null, crosses_attempted: null,
      advanced_stats_source_url: matchUrl,
    },
  });
  assert.deepEqual(readMatchAdvancedStats({ key_passes: null }, null), { kind: 'missing' });
  assert.deepEqual(readMatchAdvancedStats({}, undefined), { kind: 'missing' });
});

test('retains exact crossing numbers and allows verified pressure stats without other counts', () => {
  assert.deepEqual(readMatchAdvancedStats({ fouls_drawn: 3, penalties_won: 1, crosses_completed: 0, crosses_attempted: 3 }, matchUrl), {
    kind: 'recorded',
    stats: {
      key_passes: null, big_chances_created: null, duels_won: null, duels_attempted: null,
      fouls_drawn: 3, penalties_won: 1, crosses_completed: 0, crosses_attempted: 3,
      advanced_stats_source_url: matchUrl,
    },
  });
  assert.equal(readMatchAdvancedStats({ crosses_completed: 2, crosses_attempted: 1 }, matchUrl).kind, 'invalid');
  assert.equal(readMatchAdvancedStats({ crosses_attempted: 3 }, matchUrl).kind, 'invalid');
  assert.equal(readMatchAdvancedStats({ fouls_drawn: -1 }, matchUrl).kind, 'invalid');
  assert.equal(readMatchAdvancedStats({ penalties_won: 1 }, matchUrl).kind, 'recorded');
});

test('only accepts duel totals that account for the number won', () => {
  assert.equal(readMatchAdvancedStats({ duels_won: 0, duels_attempted: 0 }, matchUrl).kind, 'recorded');
  assert.equal(readMatchAdvancedStats({ duels_won: 8, duels_attempted: 7 }, matchUrl).kind, 'invalid');
  assert.equal(readMatchAdvancedStats({ duels_attempted: 7 }, matchUrl).kind, 'invalid');
  assert.equal(readMatchAdvancedStats({ key_passes: -1 }, matchUrl).kind, 'invalid');
  assert.equal(readMatchAdvancedStats({ big_chances_created: '0' }, matchUrl).kind, 'invalid');
});

test('requires a direct Sofascore match or editorial report link for recorded numbers', () => {
  assert.equal(readMatchAdvancedStats({ key_passes: 6 }, 'https://www.sofascore.com/news/example').kind, 'recorded');
  assert.equal(readMatchAdvancedStats({ key_passes: 6 }, null).kind, 'invalid');
  assert.equal(readMatchAdvancedStats({ key_passes: 6 }, 'not a URL').kind, 'invalid');
  assert.equal(readMatchAdvancedStats({ key_passes: 6 }, 'https://www.sofascore.com.example.com/news/example').kind, 'invalid');
  assert.equal(readMatchAdvancedStats({ key_passes: 6 }, 'https://review:secret@www.sofascore.com/news/example').kind, 'invalid');
});
