import assert from 'node:assert/strict';
import test from 'node:test';
import partners from './backfills/uefa-pass-partners.json' with { type: 'json' };
import uefa from './backfills/uefa-match-stats.json' with { type: 'json' };
import possession from './backfills/fotmob-possession.json' with { type: 'json' };
import fotmob from './backfills/recoveries-fotmob.json' with { type: 'json' };
import events from './backfills/fotmob-shot-events.json' with { type: 'json' };
import zones from './backfills/uefa-attacking-zones.json' with { type: 'json' };
import detail from './backfills/uefa-match-detail.json' with { type: 'json' };

const through = '2026-12-02';
// The original reports follow database IDs, not necessarily fixture dates.
const reviewedIds = rows => rows.filter(row => row.date <= through).map(row => row.id).sort((a, b) => a - b);
const count = n => Number.isSafeInteger(n) && n >= 0;

test('UEFA partners account for every completed pass and reception, including historical IDs', () => {
  assert.deepEqual(reviewedIds(partners.matches), reviewedIds(uefa));
  const fixtures = new Map(uefa.map(match => [match.id, match]));
  for (const match of partners.matches) {
    const fixture = fixtures.get(match.id);
    assert.equal(match.date, fixture.date);
    assert.equal(match.url, fixture.url);
    assert.equal(match.team_id, fixture.team === 'Barcelona' ? '50080' : '122');
    assert.equal(match.lineup, 'https://match.uefa.com/v5/matches/' + match.url.split('/').at(-1) + '/lineups');
    for (const [distribution, expected] of [
      [match.passing_distribution_performed, fixture.passing.completed],
      [match.passing_distribution_received, fixture.passing.received],
    ]) {
      let total = 0;
      const seen = new Set();
      for (const [id, passes] of Object.entries(distribution)) {
        const alias = partners.aliases[id];
        if (alias) assert.ok(alias.matches.includes(match.id));
        const teammate = alias?.player_id ?? id;
        assert.notEqual(teammate, partners.player_id);
        assert.ok(partners.players[teammate] && !seen.has(teammate));
        seen.add(teammate);
        assert.ok(count(passes) && passes > 0);
        total += passes;
      }
      assert.equal(total, expected, 'UEFA match #' + match.id);
    }
  }
});

test('FotMob possession matches reviewed player reports and omitted values stay unknown', () => {
  assert.deepEqual(reviewedIds(possession), reviewedIds(fotmob));
  const fixtures = new Map(fotmob.map(match => [match.id, match]));
  for (const row of possession) {
    for (const field of ['date', 'team', 'opponent', 'competition', 'score', 'url']) {
      assert.equal(row[field], fixtures.get(row.id)[field], 'FotMob match #' + row.id);
    }
    assert.ok([row.touches, row.touches_opp_box, row.dispossessed, row.dribbled_past].every(count));
    assert.ok(row.touches_opp_box <= row.touches);
    for (const n of [row.passes_into_final_third, row.ShotsOnTarget]) assert.ok(n === null || count(n));
    const xgot = row.expected_goals_on_target_variant;
    if (xgot !== null) assert.ok(Number.isFinite(xgot) && xgot >= 0 && count(row.ShotsOnTarget) && xgot <= row.ShotsOnTarget);
  }
  const archive = possession.filter(row => row.date <= through);
  assert.equal(archive.filter(row => row.passes_into_final_third !== null).length, 181);
  assert.equal(archive.filter(row => row.expected_goals_on_target_variant !== null).length, 133);
  const league = archive.filter(row => row.competition === 'La Liga' && row.date >= '2026-08-01');
  assert.equal(league.length, 15);
  assert.equal(league.reduce((sum, row) => sum + row.touches_opp_box, 0), 152);
});

test('UEFA attacking grids reconcile to independent passing and shot totals, without filling absent grids', () => {
  const fixtures = new Map(uefa.map(match => [match.id, match]));
  const attempts = new Map(detail.map(m => [m.id, m.shots.attempts]));
  assert.deepEqual(zones.map(r => r.id).sort((a, b) => a - b), reviewedIds(uefa));
  for (const row of zones) {
    const match = fixtures.get(row.id);
    assert.equal(row.url, match.url);
    assert.equal(row.player_id, '250176450');
    assert.ok(count(row.played_time) && count(row.minutes_played_official));
    assert.ok(row.played_time >= row.minutes_played_official);
    if (match.touches) assert.ok(count(row.one_touch_play));
    else assert.equal(row.one_touch_play, undefined);
    for (const [grid, expected] of [
      [row.passing_distribution_by_delivery_zone, match.passing.completed],
      [row.received_passing_distribution_by_reception_zone, match.passing.received],
      [row.attempts_heatmap, attempts.get(row.id)],
    ]) {
      assert.ok(count(expected));
      if (!match.touches || !expected) {
        assert.equal(grid, undefined, 'Unexpected grid #' + row.id);
        continue;
      }
      // Only empty cells within a populated grid stand for zero.
      const cells = grid.split(',');
      assert.equal(cells.length, 18);
      assert.ok(cells.every(cell => cell === '' || /^\d+$/.test(cell)));
      assert.equal(cells.reduce((n, cell) => n + Number(cell), 0), expected, 'UEFA grid #' + row.id);
    }
  }
});

const onTarget = shot => shot.isOnTarget && !shot.isBlocked;
const inRange = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;

test('FotMob shot maps distinguish missing reports from empty maps and exclude blocked shots from shots on target', () => {
  assert.equal(events.player_id, 1467236);
  const fixtures = new Map(possession.map(r => [r.id, r]));
  assert.deepEqual(reviewedIds(events.reports), reviewedIds(possession));
  const ids = new Set();
  for (const row of events.reports) {
    for (const key of ['date', 'team', 'opponent', 'competition', 'score', 'url', 'ShotsOnTarget', 'expected_goals_on_target_variant']) {
      assert.equal(row[key], fixtures.get(row.id)[key], 'Report #' + row.id + ' ' + key);
    }
    assert.ok(count(row.chances_created) && count(row.goals));
    assert.ok(row.big_chance_missed_title === null || count(row.big_chance_missed_title));
    if (row.shots === null) continue;
    for (const shot of row.shots) {
      assert.ok(count(shot.id) && shot.id > 0 && !ids.has(shot.id));
      ids.add(shot.id);
      assert.ok(['FirstHalf', 'SecondHalf', 'FirstHalfExtra', 'SecondHalfExtra'].includes(shot.period));
      assert.ok(count(shot.min) && (shot.minAdded === null || count(shot.minAdded)));
      assert.ok(inRange(shot.x, 105) && inRange(shot.y, 68));
      assert.ok(inRange(shot.goalCrossedY, 68) && Number.isFinite(shot.goalCrossedZ) && shot.goalCrossedZ >= 0);
      assert.equal(typeof shot.isBlocked, 'boolean');
      assert.equal(typeof shot.isOnTarget, 'boolean');
      assert.ok(['Header', 'LeftFoot', 'RightFoot'].includes(shot.shotType), 'Unsupported body part #' + shot.id);
      assert.ok(['Goal', 'AttemptSaved', 'Miss', 'Post'].includes(shot.eventType), 'Unrecognized outcome #' + shot.id);
      assert.ok(inRange(shot.expectedGoals, 1));
      assert.ok(shot.expectedGoalsOnTarget === null || inRange(shot.expectedGoalsOnTarget, 1));
    }
    if (row.total_shots !== null) assert.equal(row.shots.length, row.total_shots);
    if (row.ShotsOnTarget !== null) assert.equal(row.shots.filter(onTarget).length, row.ShotsOnTarget);
    assert.equal(row.shots.filter(s => s.eventType === 'Goal').length, row.goals);
  }
  const archive = events.reports.filter(r => r.date <= through);
  assert.equal(archive.filter(r => r.shots === null).length, 9);
  assert.equal(archive.filter(r => r.shots?.length === 0).length, 21);
  const shots = archive.flatMap(r => r.shots ?? []);
  assert.equal(shots.length, 675);
  assert.equal(shots.filter(onTarget).length, 238);
  assert.equal(shots.filter(s => onTarget(s) && s.expectedGoalsOnTarget !== null).length, 237);
});

test('review flags preserve discrepancies between individual shot values and published totals', () => {
  for (const row of events.reports) {
    const review = [];
    if (row.shots !== null) {
      for (const [field, key, shots] of [
        ['expected_goals', 'expectedGoals', row.shots],
        ['expected_goals_on_target_variant', 'expectedGoalsOnTarget', row.shots.filter(onTarget)],
      ]) {
        if (row[field] === null || shots.some(shot => shot[key] === null)) continue;
        const sum = shots.reduce((n, shot) => n + shot[key], 0);
        if (Math.abs(sum - row[field]) > 0.005) review.push(field);
      }
    }
    assert.deepEqual(row.review, review, 'Review flags #' + row.id);
  }
  assert.equal(events.reports.filter(r => r.date <= through && r.review.length).length, 11);
});
