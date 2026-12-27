import assert from 'node:assert/strict';
import test from 'node:test';
import reports from './backfills/uefa-match-stats.json' with { type: 'json' };
import detail from './backfills/uefa-match-detail.json' with { type: 'json' };

const fixtures = new Map(reports.map(row => [row.id, row]));
const sum = (rows, get) => rows.reduce((n, r) => n + get(r), 0);
const count = n => Number.isSafeInteger(n) && n >= 0;
const historical = detail.filter(row => fixtures.get(row.id)?.date <= '2026-12-02');

function checkShots({ id, url, shots: s, dribbles, chances_created: chances }) {
  const fixture = fixtures.get(id);
  assert.equal(url, fixture?.url, 'UEFA source must match the reviewed fixture');
  assert.ok(count(s.attempts));
  const groups = [[s.on_target, s.off_target, s.blocked], [s.open_play, s.set_pieces]];
  if (fixture.touches) {
    groups.push([s.location.inside_box, s.location.outside_box],
      [s.distance.under_10m, s.distance.from_10_to_20m, s.distance.from_20_to_30m, s.distance.over_30m],
      [s.body_part.left, s.body_part.right, s.body_part.head, s.body_part.other]);
    assert.ok(count(dribbles.successful) && count(dribbles.attempted) && dribbles.successful <= dribbles.attempted);
  } else {
    // Partial reports frequently classify every non-goal as shot_other_part_of_body.
    for (const value of [s.location, s.distance, s.body_part, dribbles]) assert.equal(value, undefined);
  }
  if (chances !== undefined) assert.ok(count(chances));
  for (const group of groups) {
    assert.ok(group.every(count), 'Incomplete shot breakdown #' + id);
    assert.equal(group.reduce((a, b) => a + b), s.attempts, 'Shot total #' + id);
  }
}

test('UEFA shot breakdowns reconcile and match the original player report URLs', () => {
  assert.equal(new Set(detail.map(r => r.id)).size, detail.length);
  assert.equal(historical.length, 62);
  for (const row of detail) checkShots(row);
  assert.equal(historical.filter(r => r.shots.distance).length, 46);
  assert.equal(historical.filter(r => r.chances_created !== undefined).length, 27);
  assert.equal(sum(historical, r => r.shots.attempts), 208);
  const zero = detail.find(r => r.id === 151);
  assert.equal(zero.shots.attempts, 0);
  assert.throws(() => checkShots({ ...zero, url: fixtures.get(136).url }), /reviewed fixture/);
  assert.throws(() => checkShots({ ...zero, shots: { ...zero.shots, blocked: null } }), /Incomplete/);
  assert.throws(() => checkShots({ ...zero, shots: { ...zero.shots, on_target: 1 } }), /Shot total/);
});

test('UEFA walking through sprinting distances use observed metres and tolerate source precision', () => {
  assert.equal(historical.filter(r => r.activity).length, 58);
  assert.equal(historical.filter(r => r.activity?.high_intensity_runs !== undefined).length, 41);
  for (const { id, activity } of detail) {
    const running = fixtures.get(id).running;
    assert.equal(Boolean(activity), Boolean(running));
    if (!running) continue;
    const { walking_m, jogging_m, low_intensity_m, standing_m } = activity;
    const distances = [walking_m, jogging_m, low_intensity_m, running.high_intensity_m, running.sprint_m];
    if (standing_m !== undefined) distances.push(standing_m);
    assert.ok(distances.every(m => Number.isFinite(m) && m >= 0));
    // The six-band reports truncate metres; five-band reports round to hundredths.
    const error = distances.reduce((a, b) => a + b) - running.distance_m;
    assert.ok(standing_m === undefined ? Math.abs(error) <= 0.03 : error <= 0 && error > -6, '#' + id);
    const runs = [activity.walks, activity.jogs, activity.low_intensity_runs, activity.high_intensity_runs];
    if (runs.some(n => n !== undefined)) assert.ok(runs.every(count));
  }
  assert.equal(detail.find(r => r.id === 186).activity.high_intensity_runs, undefined);
  assert.equal(detail.find(r => r.id === 197).activity.standing_m, undefined);
  assert.equal(detail.find(r => r.id === 197).activity.high_intensity_runs, 55);
});

// compstats.uefa.com/v1/player-statistics, playerId=250176450, phase=TOURNAMENT.
// UEFA EURO (3), Champions League (1), Nations League (2014), season ending year.
test('tournament shot outcomes agree with independent competition summaries', () => {
  for (const [competition, year, appearances, shots, on, off, blocked] of [
    ['UEFA Euro', 2024, 7, 18, 7, 7, 4],
    ['Champions Lg', 2024, 10, 20, 2, 10, 8],
    ['Champions Lg', 2025, 13, 52, 25, 14, 13],
    ['Champions Lg', 2026, 10, 35, 15, 9, 11],
    ['Champions Lg', 2027, 4, 18, 7, 7, 4],
    ['UEFA Nations League', 2025, 7, 25, 10, 5, 10],
    ['UEFA Nations League', 2027, 5, 21, 5, 7, 9],
  ]) {
    const sample = historical.filter(row => {
      const match = fixtures.get(row.id);
      if (match.competition !== competition) return false;
      if (competition === 'UEFA Euro') return match.date.startsWith(year + '-');
      return match.date >= (year - 1) + '-07-01' && match.date <= year + '-06-30';
    });
    assert.equal(sample.length, appearances);
    assert.deepEqual(['attempts', 'on_target', 'off_target', 'blocked'].map(k => sum(sample, r => r.shots[k])),
      [shots, on, off, blocked], competition + ' ' + year);
  }
});
