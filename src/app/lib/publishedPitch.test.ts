import assert from 'node:assert/strict';
import test from 'node:test';
import { leagues } from './pitchClient.ts';
import { cloudflarePitchSource, publishedPitch } from './publishedPitch.ts';
import { yamalId, type Season, type Snapshot } from './topRight.ts';

function fixture(season: Season, liga: boolean): Snapshot {
  const names = ['La Liga', ...Object.values(leagues), 'Multiple leagues'];
  return {
    season, cutoff: season + '-11-30', matches: liga ? 125 : 500, exclusions: 0,
    players: Array.from({ length: liga ? 100 : 500 }, (_, i) => ({
      id: i ? 'p_' + i : yamalId, name: 'Player ' + i, team: 'Club',
      league: liga ? 'La Liga' : names[i % names.length], attacking: i % 2 === 0, seconds: 270 * 60,
      goals: 1, shots: 3, assists: 0, passes: 12, dribbles: 2, carries: 4, created: 1,
    })),
  };
}

test('only the production Worker can use live Top Right storage instead of the isolated projection', () => {
  const production = { YV_ENVIRONMENT: 'production' };
  assert.equal(cloudflarePitchSource(production), 'live');
  assert.equal(cloudflarePitchSource({ ...production, YV_PRERENDER_SHELL: 'true' }), 'build');
  assert.equal(cloudflarePitchSource({ ...production, VERCEL_ENV: 'preview' }), 'asset');
  assert.equal(cloudflarePitchSource({ YV_ENVIRONMENT: 'staging' }), 'asset');
  assert.equal(cloudflarePitchSource({}), 'asset');
});

test('published charts keep only aggregate fields, in both seasons and scopes', () => {
  for (const season of ['2026', '2025'] as const) for (const liga of [false, true]) {
    const snapshot = fixture(season, liga);
    const raw = {
      ...snapshot, archive: [{ id: 'fixture' }], players: snapshot.players.map(p => ({
        ...p, privateNote: 'secret', lines: [{}],
      })),
    };
    const result = publishedPitch(raw, season, liga);
    assert.deepEqual(result, snapshot);
    assert.notEqual(result.players[0], raw.players[0]);
    assert.throws(() => publishedPitch(raw, season, !liga));
  }
});

test('a wrapper, wrong season, invalid coverage or missing league is not a valid selection', () => {
  const data = fixture('2026', false);
  for (const change of [
    { season: '2025' }, { cutoff: '2026-05-31' }, { cutoff: '2027-02-29' }, { cutoff: '2027-07-01' },
    { matches: 0 }, { matches: [{}] }, { exclusions: -1 }, { players: data.players.slice(1) },
    { players: data.players.map(p => p.league === 'Serie A' ? { ...p, league: 'La Liga' } : p) },
  ]) assert.throws(() => publishedPitch({ ...data, ...change }, '2026', false));
  assert.throws(() => publishedPitch({ all: data }, '2026', false));
});

test('rejects malformed aggregates, duplicate or missing players and foreign league rows', () => {
  const data = fixture('2025', true);
  for (const change of [
    { id: 'p_other' }, { id: 'p_1' }, { name: ' ' }, { team: '<tag>' },
    { league: 'Serie A' }, { league: 'Multiple leagues' }, { attacking: 1 }, { seconds: 1 },
    { seconds: 16201 }, { goals: 4 }, { passes: '5' }, { assists: null }, { shots: -1 },
    { dribbles: NaN }, { created: Infinity }, { carries: 1.5 },
  ]) {
    const players = [{ ...data.players[0], ...change }, ...data.players.slice(1)];
    assert.throws(() => publishedPitch({ ...data, players }, '2025', true));
  }
});
