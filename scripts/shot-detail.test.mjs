import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/fotmob-shot-events.json' with { type: 'json' };
import detail from './backfills/fotmob-shot-detail.json' with { type: 'json' };

const through = '2026-12-02';
const rows = detail.reports.filter(r => r.date <= through);
const fixtures = new Map(archive.reports.map(r => [r.id, r]));
const positiveId = n => Number.isSafeInteger(n) && n > 0;
const count = n => Number.isSafeInteger(n) && n >= 0;
const coord = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;

test('FotMob shot details match the reviewed schedule, including matches with no map', () => {
  assert.equal(detail.player_id, archive.player_id);
  assert.deepEqual(rows.map(r => r.id), archive.reports.filter(r => r.date <= through)
    .sort((a,b) => a.date.localeCompare(b.date) || a.id - b.id).map(r => r.id));
  assert.equal(rows.length, 208);
  for (const r of rows) {
    const match = fixtures.get(r.id);
    assert.equal(r.date, match.date);
    assert.equal(r.url, match.url);
    assert.equal(typeof r.home, 'boolean');
    assert.ok(positiveId(r.opponentId));
    assert.equal(r.events === null, match.shots === null);
    if (r.ShotsOffTarget !== undefined && match.total_shots !== null && match.ShotsOnTarget !== null) {
      const remaining = match.total_shots - match.ShotsOnTarget - r.ShotsOffTarget;
      if (r.blocked_shots !== undefined) assert.equal(r.blocked_shots, remaining);
      else assert.equal(remaining, 0);
    }
    if (r.events === null) continue;
    assert.deepEqual(r.events.map(e => e.id), match.shots.map(s => s.id));
    for (const [key, select] of [
      ['ShotsOffTarget', s => s.eventType === 'Miss' || s.eventType === 'Post'],
      ['shots_woodwork', s => s.eventType === 'Post'],
      ['blocked_shots', s => s.isBlocked],
    ]) {
      if (key in r) assert.equal(r[key], match.shots.filter(select).length, key + ' #' + r.id);
    }
  }
  // Only published fields are counted. Omission is not a reported zero.
  for (const [key, reported, total] of [
    ['ShotsOffTarget', 187, 248], ['blocked_shots', 119, 199], ['shots_woodwork', 19, 20],
    ['line_breaking_passes', 71, 531], ['corners', 83, 174], ['penalties_won', 14, 14],
  ]) {
    const values = rows.filter(r => key in r).map(r => r[key]);
    assert.ok(values.every(count));
    assert.equal(values.length, reported);
    assert.equal(values.reduce((sum, n) => sum + n, 0), total);
  }
});

test('shot coordinates and keeper references remain independent of save and block flags', () => {
  for (const { id, events, keepers } of rows) {
    const match = fixtures.get(id);
    for (const [index, e] of (events ?? []).entries()) {
      assert.notEqual(e.id, 2791332581, 'shootout attempt');
      assert.equal(typeof e.isSavedOffLine, 'boolean');
      if (e.isSavedOffLine) assert.equal(match.shots[index].eventType, 'AttemptSaved');
      assert.equal(e.blockedX === null, e.blockedY === null);
      if (e.blockedX !== null) assert.ok(coord(e.blockedX, 105) && coord(e.blockedY, 68));
      if ('isFromInsideBox' in e) assert.equal(typeof e.isFromInsideBox, 'boolean');
      if (e.keeperId != null) assert.ok(positiveId(e.keeperId) && keepers[e.keeperId]?.trim());
    }
  }
  const shots = rows.flatMap(r => r.events ?? []);
  assert.equal(shots.length, 675);
  assert.equal(shots.filter(s => s.blockedX !== null).length, 398);
  assert.equal(shots.filter(s => s.isSavedOffLine).length, 3);
  assert.equal(shots.filter(s => 'isFromInsideBox' in s).length, 634);
  assert.equal(shots.filter(s => s.isFromInsideBox).length, 367);
  assert.equal(shots.filter(s => s.keeperId != null).length, 193);
  assert.equal(new Set(rows.flatMap(r => Object.keys(r.keepers))).size, 60);
});

test('goal records include unmapped goals without inventing shot coordinates or assists', () => {
  for (const { id, goals, home } of rows) {
    const match = fixtures.get(id);
    assert.equal(goals.length, match.goals);
    const final = match.score.split('-').map(Number);
    if (!home) final.reverse();
    for (const g of goals) {
      assert.ok(positiveId(g.eventId));
      assert.equal(g.score.length, 2);
      assert.ok(g.score.every((n, i) => count(n) && n <= final[i]));
      assert.ok(g.score[home ? 0 : 1] > 0);
      assert.equal(g.assistPlayerId === null, g.assistName === null);
      if (g.assistPlayerId !== null) {
        assert.ok(positiveId(g.assistPlayerId) && g.assistName.trim());
        assert.notEqual(g.assistPlayerId, detail.player_id);
      }
      if (match.shots === null) {
        assert.equal(g.shotId, null);
        continue;
      }
      const shot = match.shots.find(s => s.id === g.shotId);
      assert.equal(shot?.eventType, 'Goal');
      assert.equal(g.time, shot.min);
      assert.equal(g.added ?? 0, shot.minAdded ?? 0);
    }
  }
  const goals = rows.flatMap(r => r.goals);
  assert.equal(goals.length, 75);
  assert.equal(new Set(goals.map(g => g.eventId)).size, 75);
  assert.equal(new Set(goals.map(g => g.shotId).filter(positiveId)).size, 72);
  const links = goals.filter(g => g.assistPlayerId !== null);
  assert.equal(links.length, 54);
  assert.equal(new Set(links.map(g => g.assistPlayerId)).size, 24);
});
