import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/espn-match-context.json' with { type: 'json' };
import sequences from './backfills/score-sequences.json' with { type: 'json' };
import sheets from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };
import uefa from './backfills/uefa-match-stats.json' with { type: 'json' };

const byId = new Map(archive.reports.map(row => [row.id, row]));
const identity = ({ id, date, team, opponent, score, url }) => ({ id, date, team, opponent, score, url });

test('every match context belongs to a played team sheet and the same scoring fixture', () => {
  assert.equal(archive.playerId, sequences.playerId);
  assert.equal(archive.through, sequences.through);
  assert.equal(byId.size, 208);
  assert.equal(archive.reports.length, byId.size);
  const appearances = [...sheets, ...autumn].filter(r => ['starting', 'substitute'].includes(r.selection));
  assert.equal(appearances.length, byId.size);
  for (const row of archive.reports) {
    const key = identity(row);
    assert.deepEqual(key, identity(appearances.find(r => r.id === row.id)));
    assert.deepEqual(key, identity(sequences.reports.find(r => r.id === row.id)));
    assert.ok(Object.hasOwn(archive.venues, row.venue));
    assert.ok(archive.venues[row.venue].trim());
    assert.ok(Number.isSafeInteger(row.attendance) && row.attendance > 0);
  }
  assert.equal(byId.get(309).date, '2026-06-26');
  assert.equal(archive.venues[byId.get(309).venue], 'Estadio Akron');
  assert.equal(new Set(archive.reports.map(r => new URL(r.url).searchParams.get('event'))).size, byId.size);
});

test('club shirt history and competitive Spain number changes stay distinct', () => {
  const club = archive.reports.filter(r => r.team === 'Barcelona');
  const spain = archive.reports.filter(r => r.team === 'Spain');
  assert.deepEqual(club.filter((r, i) => r.jersey !== club[i - 1]?.jersey).map(r => r.jersey), [41, 27, 19, 10]);
  assert.deepEqual(spain.filter(r => r.jersey !== 19).map(r => [r.id, r.jersey]),
    [[134, 15], [148, 17], [149, 17], [206, 10], [320, 10]]);
  assert.equal(byId.get(128).attendance, 88530);
  assert.equal(byId.get(192).jersey, 19);
  for (const { id, jersey, url } of archive.shirtChecks) {
    assert.equal(jersey, byId.get(id).jersey);
    if (byId.get(id).team === 'Spain') {
      const event = uefa.find(r => r.id === id).url.split('/').at(-1);
      assert.ok(url.endsWith('/' + event + '_FR.pdf'));
    }
  }
});

test('the only four ESPN zeroes have independent positive attendance evidence', () => {
  const replacements = archive.attendanceChecks.filter(check => check.espn === 0);
  assert.deepEqual(replacements.map(({ id, attendance }) => [id, attendance]),
    [[318, 47319], [319, 45838], [320, 63788], [338, 59034]]);
  for (const { id, attendance, espn, url } of archive.attendanceChecks) {
    assert.equal(byId.get(id).attendance, attendance);
    assert.ok(espn === 0 || espn === attendance);
    assert.equal(new URL(url).protocol, 'https:');
    assert.notEqual(url, byId.get(id).url);
  }
});

test('UEFA live attendance is separate when published final reports support the ESPN value', () => {
  assert.equal(archive.uefaChecks.length, 62);
  assert.equal(new Set(archive.uefaChecks.map(row => row.id)).size, 62);
  const conflicts = [];
  for (const { id, url, attendance } of archive.uefaChecks) {
    const fixture = uefa.find(r => r.id === id);
    assert.deepEqual(identity(byId.get(id)), identity({ ...fixture, url: byId.get(id).url }));
    const event = fixture.url.split('/').at(-1);
    assert.equal(url, 'https://match.uefa.com/v5/matches/' + event);
    if (attendance === byId.get(id).attendance) continue;
    const final = archive.attendanceChecks.find(row => row.id === id);
    assert.equal(final.url, 'https://www.uefa.com/newsfiles/EURO/2024/' + event + '_FR.pdf');
    assert.equal(final.espn, final.attendance);
    conflicts.push([id, final.attendance, attendance]);
  }
  assert.deepEqual(conflicts, [[190, 54000, 50224], [191, 62042, 64042], [192, 65600, 70016]]);
});
