import assert from 'node:assert/strict';
import test from 'node:test';
import { extractExpected } from './fotmob-expected.mjs';

const fixture = {
  id: 253, date: '2025-06-05', team: 'Spain', opponent: 'France',
  competition: 'UEFA Nations League', score: '5-4',
};
const field = (key, value, type = 'double') => ({ key, stat: { type, value } });

function read(stats, shotmap, check = fixture) {
  const pageProps = {
    general: {
      matchId: '4679452', matchTimeUTCDate: '2025-06-05T19:00:00Z', finished: true,
      homeTeam: { name: 'Spain', id: 6720 }, awayTeam: { name: 'France' }, leagueName: 'UEFA Nations League',
    },
    header: { status: { scoreStr: '5 - 4' } },
    content: { playerStats: { 1467236: {
      id: 1467236, name: 'Lamine Yamal', teamId: 6720, teamName: 'Spain', shotmap,
      stats: [{ stats: { Recoveries: field('recoveries', 10, 'integer'), ...stats } }],
    } } },
  };
  const html = '<script id="__NEXT_DATA__">' + JSON.stringify({ props: { pageProps } }) + '</script>';
  return extractExpected('4679452', check, html);
}

test('missing fields stay null, including when goals, xGOT or xAG are present', () => {
  const row = read({
    goals: field('goals', 2, 'integer'), xAG: field('expected_assisted_goals', 0.71),
    xGOT: field('expected_goals_on_target_variant', 0.87),
  });
  assert.deepEqual(row.fotmob, {
    shots_total: null, assists: null, goals: 2, penalty_attempts: null, xg: null, npxg: null, xa: null,
  });
});

test('explicit zeroes stay zero; malformed and duplicate fields or changed fixtures fail', () => {
  const stats = { xg: field('expected_goals', 0), xa: field('expected_assists', 0) };
  const row = read(stats, []);
  assert.equal(row.fotmob.xg, 0);
  assert.equal(row.fotmob.xa, 0);
  assert.equal(row.fotmob.npxg, null);
  for (const value of [null, undefined, false, -1, '0']) {
    assert.throws(() => read({ xa: field('expected_assists', value) }), /expected_assists/);
  }
  assert.throws(() => read({ ...stats, copy: stats.xa }), /expected_assists/);
  assert.throws(() => read(stats, [], { ...fixture, opponent: 'Germany' }), /opponent/);
});

test('keeps provider non-penalty xG, excluding the shootout from penalty and shot counts', () => {
  const stats = {
    shots: field('total_shots', 2, 'integer'), xg: field('expected_goals', 0.95),
    npxg: field('expected_goals_non_penalty', 0.16), xa: field('expected_assists', 0.31),
  };
  const shots = [
    { min: 40, period: 'FirstHalf', situation: 'RegularPlay', expectedGoals: 0.16 },
    { min: 54, period: 'SecondHalf', situation: 'Penalty', expectedGoals: 0.7884 },
    { min: 126, period: 'PenaltyShootout', situation: 'Penalty', expectedGoals: 0.7884 },
  ];
  const row = read(stats, shots);
  assert.equal(row.fotmob.npxg, 0.16);
  assert.equal(row.fotmob.penalty_attempts, 1);
  assert.equal(row.penalty_events.length, 2);
  assert.throws(() => read(stats, shots.slice(1)), /shot count/);
});
