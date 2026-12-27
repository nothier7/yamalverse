import test from 'node:test';
import reviewed26 from './backfills/supplemental-026.json' with { type: 'json' };
import reviewed25 from './backfills/supplemental-025.json' with { type: 'json' };
import reviewed24 from './backfills/supplemental-024.json' with { type: 'json' };
import reviewed23 from './backfills/supplemental-023.json' with { type: 'json' };
import reviewed22 from './backfills/supplemental-022.json' with { type: 'json' };
import assert from 'node:assert/strict';
import { validateSupplement } from './validate-supplement.mjs';
import { penaltyLogs, penaltyReports } from './backfills/penalties-won.mjs';
import reviewed21 from './backfills/supplemental-021.json' with { type: 'json' };
import reviewed20 from './backfills/supplemental-020.json' with { type: 'json' };
import keyReports from './backfills/supplemental-016.json' with { type: 'json' };
import nationsCrosses from './backfills/supplemental-018.json' with { type: 'json' };
import spainCrosses from './backfills/supplemental-017.json' with { type: 'json' };
import spainFouls from './backfills/supplemental-019.json' with { type: 'json' };
import fouls from './backfills/supplemental-015.json' with { type: 'json' };
import tournaments from './backfills/supplemental-014.json' with { type: 'json' };
import crosses from './backfills/supplemental-010.json' with { type: 'json' };
import cup from './backfills/supplemental-011.json' with { type: 'json' };
import ucl from './backfills/supplemental-012.json' with { type: 'json' };
import clubKeys from './backfills/supplemental-013.json' with { type: 'json' };
import keys from './backfills/supplemental-008.json' with { type: 'json' };
import duels from './backfills/supplemental-009.json' with { type: 'json' };
import reports from './backfills/supplemental-007.json' with { type: 'json' };

test('reviewed key passes and explicit zero fouls drawn have paired match evidence', () => {
  for (const row of reports) validateSupplement(row);
});

test('Spain foul reports must match the year, competition, player and metric', () => {
  const row = reports.find(item => item.id === 149);
  const [espn, second] = row.sources;
  const nations = reports.find(item => item.id === 329);
  for (const change of [
    { date: '2024-11-19' }, { competition: 'UEFA Euro' }, { team: 'Barcelona' },
    { sources: [espn, espn] }, { sources: [espn, nations.sources[1]] },
    { sources: [{ ...espn, url: espn.url.replace('362150', '1234') }, second] },
    { stats: { fouls_drawn: 0, key_passes: 1 } }, { stats: { fouls_drawn: null } },
  ]) assert.throws(() => validateSupplement({ ...row, ...change }), /Invalid supplemental evidence/);
});

test('additional evidence must use the player report and corroborating fixture or season', () => {
  for (const row of [...keys, ...duels, ...clubKeys]) {
    validateSupplement(row);
    const [primary, secondary, ...additional] = row.sources;
    for (const sources of [[primary, primary], [primary, { ...secondary, url: secondary.url + '/wrong' }, ...additional],
      [{ ...primary, url: primary.url.replace('1467236', '1') }, secondary, ...additional]]) {
      assert.throws(() => validateSupplement({ ...row, sources }));
    }
  }
  for (const change of [{ check: {} }, { check: { assists: 1 } }, { stats: { key_passes: 1 } }]) {
    for (const row of [keys[0], clubKeys[0]]) assert.throws(() => validateSupplement({ ...row, ...change }));
  }
  for (const stats of [{ duels_won: 0 }, { duels_attempted: 4 }, { duels_won: 5, duels_attempted: 4 }]) {
    assert.throws(() => validateSupplement({ ...duels[0], stats }));
  }
});

test('crossing and big-chance reports are tied to the correct competition, date, season and player', () => {
  for (const row of [...crosses, ...cup, ...ucl]) {
    validateSupplement(row);
    const [first, second] = row.sources;
    for (const change of [
      { date: '2020-01-01' }, { team: 'Other' }, { sources: [first, first] },
      { sources: [first, { ...second, url: second.url + '?wrong' }] },
      { stats: { crosses_completed: 2, crosses_attempted: 1 } },
    ]) assert.throws(() => validateSupplement({ ...row, ...change }));
  }
});

test('an international zero requires both the player match and the correct tournament evidence', () => {
  for (const row of tournaments) {
    validateSupplement(row);
    assert.throws(() => validateSupplement({ ...row, stats: { big_chances_created: 1 } }));
    for (const source of row.sources) {
      assert.throws(() => validateSupplement({ ...row, sources: row.sources.filter(s => s !== source) }));
    }
  }
});

test('explicit zeroes require the right player, season, tournament and second match log', () => {
  for (const row of [...fouls, ...spainFouls]) {
    validateSupplement(row);
    for (const change of [
      { date: '2022-01-01' }, { stats: { fouls_drawn: 1 } }, { stats: { key_passes: 0 } },
      { sources: row.sources.slice(1) },
      { sources: row.sources.map(s => ({ url: s.url.replace('/season/20', '/season/19') })) },
      { sources: row.sources.map(s => ({ url: s.url.replace('/362150/', '/362151/') })) },
    ]) assert.throws(() => validateSupplement({ ...row, ...change }));
  }
});

test('only reviewed PKwon zeroes pass; the known positives stay out of the write plan', () => {
  assert.equal(penaltyReports.length, 194);
  assert.deepEqual(penaltyLogs.flatMap(log => log.entries.filter(([, n]) => n)).map(([id]) => id), [166, 180, 201, 213, 221]);
  assert.equal(new Set(penaltyReports.map(r => r.id)).size, 194);
  assert.ok(!penaltyReports.some(r => [257, 306, 323, 338, 322].includes(r.id)));
  assert.deepEqual(penaltyReports.filter(r => r.sources[0].name === 'SportFeeds').map(r => r.id), [284, 291, 303, 305, 310]);
  assert.equal(penaltyReports.find(r => r.id === 261).sources[1].url,
    'https://www.statmuse.com/fc/ask?l=ucl&q=Lamine+Yamal+penalties+won+on+October+1+2025');
  assert.deepEqual(penaltyReports.filter(r => r.team === 'Spain').map(r => r.id), [186, 187, 188, 189, 190, 191, 192, 310, 133, 134, 148, 149, 172, 185, 197, 198, 206, 234, 235, 254, 258, 259, 307, 308, 309, 311, 312, 314, 326, 327, 328, 329, 300, 301]);
  assert.deepEqual(penaltyReports.filter(r => r.sources.length === 3).map(r => r.id), [289, 294, 295, 297, 315, 324, 235, 218, 292]);
  for (const row of penaltyReports) {
    for (const source of row.sources) {
      assert.throws(() => validateSupplement({ ...row, sources: row.sources.filter(s => s !== source) }));
    }
    validateSupplement(row);
    for (const change of [
      { date: '2020-06-30' }, { score: '0-99' }, { opponent: 'Other' }, { id: 166 }, { competition: 'Unknown' },
      { stats: { penalties_won: 1 } }, { stats: { penalties_won: 0, assists: 1 } },
      { sources: row.sources.map(s => ({ ...s, url: s.url + '?wrong' })) },
    ]) assert.throws(() => validateSupplement({ ...row, ...change }));
  }
});

test('reconciled games preserve earlier wins, protect fixture evidence and leave Osasuna creation open', () => {
  assert.deepEqual(reviewed26.map(({ id, stats }) => [id, stats]), [
    [133, { big_chances_created: 0 }], [134, { big_chances_created: 0 }],
    [149, { crosses_completed: 0, crosses_attempted: 2 }], [158, { crosses_completed: 0, crosses_attempted: 2 }],
    [159, { crosses_completed: 0, crosses_attempted: 1 }], [279, { crosses_completed: 0, crosses_attempted: 1 }],
    [295, { duels_won: 0, duels_attempted: 0 }], [303, { duels_attempted: 24 }], [317, { duels_attempted: 18 }],
  ]);
  assert.deepEqual(reviewed26.filter(r => 'duels_won' in r.check).map(r => [r.id, r.check.duels_won]), [[303, 16], [317, 11]]);
  for (const row of reviewed26) {
    validateSupplement(row);
    const field = Object.keys(row.stats)[0];
    assert.throws(() => validateSupplement({ ...row, stats: { ...row.stats, [field]: row.stats[field] + 1 } }));
    assert.throws(() => validateSupplement({ ...row, date: '2020-01-01' }));
    assert.throws(() => validateSupplement({ ...row, check: {} }));
    assert.throws(() => validateSupplement({ ...row, sources: row.sources.slice(0, -1) }));
  }
});

test('friendly chance reviews guard player key passes, assists and all three reports', () => {
  assert.deepEqual(reviewed25.map(row => row.id), [300, 301]);
  for (const row of reviewed25) {
    validateSupplement(row);
    assert.deepEqual(row.stats, { big_chances_created: 0 });
    assert.deepEqual(row.check, { goals: 0, assists: 0, key_passes: 0 });
    assert.throws(() => validateSupplement({ ...row, check: { ...row.check, key_passes: 1 } }));
    assert.throws(() => validateSupplement({ ...row, sources: row.sources.slice(0, 2) }));
  }
});

test('cross reviews require an exact player, fixture, both counts and all corroborating sources', () => {
  assert.deepEqual(reviewed24.map(row => [row.id, row.stats.crosses_completed, row.stats.crosses_attempted]),
    [[133,0,1],[134,2,7],[148,0,3],[151,0,0],[161,0,1],[172,0,0],[173,1,6],[177,0,0],[185,1,3],[190,0,0],[198,0,1],[206,0,3],[217,0,0],[223,0,0],[225,0,0],[234,0,0],[238,0,0],[300,0,0]]);
  for (const row of reviewed24) {
    assert.ok(row.sources.length >= 2 && row.stats.crosses_completed <= row.stats.crosses_attempted);
    validateSupplement(row);
    assert.throws(() => validateSupplement({ ...row, sources: row.sources.slice(0, 1) }));
    assert.throws(() => validateSupplement({ ...row, stats: { ...row.stats, crosses_attempted: 100 } }));
    assert.throws(() => validateSupplement({ ...row, stats: { crosses_completed: 0 } }));
  }
});

test('match reviews pin Opta key passes, cross pairs and the cup chance checks', () => {
  assert.deepEqual(reviewed23.filter(r => 'key_passes' in r.stats).map(r => [r.id, r.stats.key_passes, r.check.assists]),
    [[148, 0, 0], [172, 0, 0], [196, 2, 2], [294, 0, 0]]);
  assert.deepEqual(reviewed23.filter(r => 'crosses_attempted' in r.stats)
    .map(r => [r.id, r.stats.crosses_completed, r.stats.crosses_attempted]),
    [[259, 1, 2], [301, 0, 1], [326, 0, 1], [328, 0, 3], [329, 0, 8]]);
  assert.deepEqual(reviewed23.filter(r => r.stats.big_chances_created === 0).map(r => r.id),
    [159, 161, 217, 218, 219, 279, 288]);
  for (const row of reviewed23) {
    validateSupplement(row);
    const key = Object.keys(row.stats)[0];
    for (const change of [
      { check: { ...row.check, assists: row.check.assists + 1 } },
      { stats: { ...row.stats, [key]: row.stats[key] + 1 } },
      { stats: { ...row.stats, goals: 1 } },
      { sources: row.sources.slice(0, 1) }, { date: '2020-01-01' },
    ]) assert.throws(() => validateSupplement({ ...row, ...change }));
  }
});

test('Spain chance reports pin the comparator, match and Opta assist dependency', () => {
  assert.deepEqual(reviewed22.map(r => r.id), [148, 149, 172, 206, 234, 235, 328]);
  for (const row of reviewed22) {
    validateSupplement(row);
    assert.deepEqual(row.stats, row.id === 172 ? { big_chances_created: 0, fouls_drawn: 0 } : { big_chances_created: 0 });
    assert.throws(() => validateSupplement({ ...row, check: { ...row.check, assists: 1 } }));
    assert.throws(() => validateSupplement({ ...row, sources: row.sources.slice(0, 1) }));
    assert.throws(() => validateSupplement({ ...row, stats: { big_chances_created: 1 } }));
  }
});

test('reviewed league chances include misses and keep the existing assist counts', () => {
  assert.deepEqual(reviewed21.map(r => [r.id, r.stats.big_chances_created, r.check.assists]),
    [[181, 0, 0], [184, 0, 0], [196, 3, 2], [302, 1, 0]]);
});

test('new key passes, big chances and crossing pairs bind to exact reports and assist dependencies', () => {
  for (const row of [...keyReports, ...reviewed20, ...reviewed21, ...spainCrosses, ...nationsCrosses]) {
    validateSupplement(row);
    for (const source of row.sources) {
      assert.throws(() => validateSupplement({ ...row, sources: row.sources.filter(s => s !== source) }));
    }
    for (const field of Object.keys(row.stats)) {
      assert.throws(() => validateSupplement({ ...row, stats: { ...row.stats, [field]: 9 } }));
    }
    assert.throws(() => validateSupplement({ ...row, check: { assists: 3 } }));
  }
});
