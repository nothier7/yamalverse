import assert from 'node:assert/strict';
import test from 'node:test';
import { leagues } from '../src/app/lib/pitchClient.ts';
import { yamalId } from '../src/app/lib/topRight.ts';
import { exportPitch, pitchProjection, verifyPitch } from './prepare-pitch.mjs';

const now = Date.UTC(2026, 11, 28);
const day = 24 * 60 * 60 * 1000;

function publication(season) {
  const names = Object.values(leagues);
  const players = Array.from({ length: 500 }, (_, i) => ({
    id: i === 1 ? yamalId : 'p_' + i, name: 'Player ' + i, team: 'Club',
    league: names[i % names.length], seconds: 27000, attacking: false,
    dribbles: 4, created: 7, shots: 3, goals: 0, assists: 1, carries: 15, passes: 26,
    lines: ['private fixture'],
  }));
  return {
    archive: ['private fixture'],
    all: { season, cutoff: season + '-12-20', matches: 750, exclusions: 2, players, token: 'private key' },
    liga: { season, cutoff: season + '-12-19', matches: 150, exclusions: 0,
      players: players.filter(p => p.league === 'La Liga') },
  };
}

test('one read per season supplies all four public charts without raw data or credentials', async () => {
  const reads = [];
  const file = await exportPitch(season => {
    reads.push(season);
    return publication(season);
  }, () => now);
  assert.deepEqual(reads.sort(), ['2025', '2026']);
  assert.deepEqual(Object.keys(file.snapshots).sort(), reads);
  assert.match(file.digest, /^[a-f0-9]{64}$/);
  assert.doesNotMatch(JSON.stringify(file), /archive|private|lines|token/);
  for (const source of Object.values(file.snapshots)) {
    assert.deepEqual([source.all.players.length, source.liga.players.length], [500, 100]);
    assert.notEqual(source.all.cutoff, source.liga.cutoff);
  }
  const restored = JSON.parse(JSON.stringify(file));
  restored.snapshots['2026'].all.players[0].lines = ['private fixture'];
  assert.deepEqual(verifyPitch(restored, now), { digest: file.digest, snapshots: file.snapshots });
});

test('the restore window includes export time but excludes 24 hours, future timestamps and other versions', async () => {
  const file = await exportPitch(publication, () => now);
  assert.equal(file.checked, now);
  assert.equal(verifyPitch(file, now + day - 1).digest, file.digest);
  for (const invalid of [null, {}, { ...file, version: 2 }, { ...file, version: '1' },
    { ...file, checked: now + 1 }, { ...file, checked: now - day }, { ...file, checked: String(now) },
    { ...file, checked: now - 0.5 }]) {
    assert.throws(() => verifyPitch(invalid, now), /Missing or expired/);
  }
});

test('a partial read, a swapped group or a season from another publication cannot enter the cache', async () => {
  await assert.rejects(exportPitch(season => {
    if (season === '2025') throw Error('Read failure');
    return publication(season);
  }), /Read failure/);
  await assert.rejects(exportPitch(() => publication('2026')), /Incomplete/);
  await assert.rejects(exportPitch(season => ({ all: publication(season).all })), /Incomplete/);
  const file = await exportPitch(publication, () => now);
  const current = file.snapshots['2026'];
  current.liga = current.all;
  assert.throws(() => verifyPitch(file, now), /Invalid published group/);
});

test('the content digest ignores export time but catches same-count corrections in every cohort', async () => {
  const file = await exportPitch(publication, () => now);
  const later = await exportPitch(publication, () => now + 1);
  assert.equal(later.digest, file.digest);
  for (const season of Object.keys(file.snapshots)) {
    for (const scope of ['all', 'liga']) {
      const corrected = structuredClone(file);
      corrected.snapshots[season][scope].players[0].created++;
      assert.throws(() => verifyPitch(corrected, now), /export changed/);
      const next = pitchProjection(corrected.snapshots);
      assert.notEqual(next.digest, file.digest);
      assert.equal(verifyPitch({ ...corrected, digest: next.digest }, now).digest, next.digest);
    }
  }
});
