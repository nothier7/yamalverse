import assert from 'node:assert/strict';
import test from 'node:test';
import maps from './backfills/recipient-goal-maps.json' with { type: 'json' };
import misses from './backfills/recipient-shot-maps.json' with { type: 'json' };
import assists from './backfills/assist-recipients.json' with { type: 'json' };
import fixtures from './backfills/fotmob-shot-events.json' with { type: 'json' };
import detail from './backfills/fotmob-shot-detail.json' with { type: 'json' };
import gaps from './backfills/365scores-shot-gaps.json' with { type: 'json' };
import sequences from './backfills/score-sequences.json' with { type: 'json' };
import lineups from './backfills/espn-lineups.json' with { type: 'json' };

const shots = maps.reports.flatMap(r => r.shots ?? []);
const charts = maps.reports.flatMap(r => r.chart ?? []);
const between = (n, low, high) => Number.isFinite(n) && n >= low && n <= high;
const normalize = name => name.normalize('NFD').replace(/\p{M}/gu, '');

test('each mapped goal is one reviewed assist for the same teammate and scoring sequence', () => {
  const ids = fixtures.reports.map(r => r.id);
  assert.equal(ids.length, 208);
  for (const archive of [maps, misses, detail, sequences, lineups]) {
    assert.equal(archive.through, fixtures.through);
    assert.deepEqual(archive.reports.map(r => r.id), ids);
  }
  const credits = new Map(assists.reports.map(r => [r.id, r.goals]));
  assert.equal(credits.size, 62);
  assert.deepEqual(maps.unresolved, []);
  assert.equal(new Set([...shots, ...charts].map(s => s.link)).size, 73);
  const scorers = new Set();
  for (const [i, row] of maps.reports.entries()) {
    const fixture = fixtures.reports[i];
    const gap = gaps.reports.find(g => g.id === row.id);
    assert.equal(fixture.shots === null, Boolean(gap));
    assert.equal(row.url, (gap ?? fixture).url);
    assert.equal(Array.isArray(row.shots), !gap);
    assert.equal(Array.isArray(row.chart), Boolean(gap));
    const goals = credits.get(row.id) ?? [];
    const events = row.shots ?? row.chart;
    assert.deepEqual(events.map(e => e.link), goals.map(g => 'goal:' + g.eventId), '#' + row.id);
    const lineup = lineups.reports[i];
    const squad = new Set([...lineup.xi, ...lineup.changes].map(([id]) => id));
    const sequence = sequences.reports[i].goals;
    assert.deepEqual(sequence.filter(e => e.role === 'assist').map(e => e.event), goals.map(g => g.eventId));
    for (const [j, s] of events.entries()) {
      const g = goals[j];
      assert.ok(squad.has(g.playerId) && g.playerId !== assists.playerId);
      assert.equal(lineups.players[g.playerId], g.name);
      scorers.add(g.playerId);
      const index = sequence.findIndex(e => e.event === g.eventId);
      assert.equal(sequence[index].side, 'for');
      if (gap) {
        const member = maps.members[s.memberId];
        assert.deepEqual([member.espn, member.name], [g.playerId, g.name]);
        if (misses.members[s.memberId]) assert.deepEqual(member, misses.members[s.memberId]);
        assert.equal(s.num, index + 1);
        assert.equal(s.time, g.minute);
        assert.ok(s.key.endsWith(String(gap.gameId)));
      } else {
        const player = maps.players[s.playerId];
        assert.equal(player.espn, g.playerId);
        if (misses.players[s.playerId]) assert.equal(misses.players[s.playerId].espn, g.playerId);
        assert.ok(player.names.includes(s.playerName));
        assert.equal(normalize(s.playerName), normalize(g.playerId === 168531 ? 'Daniel Carvajal' : g.name));
        assert.equal(s.min + "'" + (s.minAdded ? '+' + s.minAdded + "'" : ''), g.minute);
        assert.equal(s.period, s.min <= 45 ? 'FirstHalf' : 'SecondHalf');
        assert.equal(s.shotType === 'Header', g.type === 'Goal - Header');
        const us = sequence.slice(0, index + 1).filter(e => e.side === 'for').length;
        const them = index + 1 - us;
        assert.deepEqual(s.score, detail.reports[i].home ? [us, them] : [them, us]);
      }
    }
  }
  assert.equal(scorers.size, 22);
});

test('goal IDs are disjoint from non-goals and Yamal’s shots; xG models retain their native fields', () => {
  const seen = new Set([...fixtures.reports, ...misses.reports].flatMap(r => r.shots?.map(s => s.id) ?? []));
  const events = new Set(detail.reports.flatMap(r => r.goals.map(g => g.eventId)));
  const keys = new Set([...gaps.reports, ...misses.reports].flatMap(r => r.shots?.map(s => s.key) ?? r.chart?.map(s => s.key) ?? []));
  assert.equal(shots.length, 70);
  assert.equal(charts.length, 3);
  for (const s of shots) {
    assert.ok(Number.isSafeInteger(s.id) && !seen.has(s.id));
    assert.ok(Number.isSafeInteger(s.eventId) && !events.has(s.eventId));
    seen.add(s.id);
    events.add(s.eventId);
    assert.equal(s.eventType, 'Goal');
    assert.deepEqual([s.isOnTarget, s.isBlocked, s.isSavedOffLine], [true, false, false]);
    assert.ok(['RegularPlay', 'SetPiece', 'FromCorner', 'FastBreak'].includes(s.situation));
    assert.ok(['Header', 'RightFoot', 'LeftFoot'].includes(s.shotType));
    assert.ok(between(s.x, 0, 105) && between(s.y, 0, 68));
    assert.ok(between(s.goalCrossedY, 30.34, 37.66) && between(s.goalCrossedZ, 0, 2.44));
    assert.ok(between(s.expectedGoals, 0, 1) && between(s.expectedGoalsOnTarget, 0, 1));
    assert.ok(!('xg' in s));
  }
  for (const s of charts) {
    assert.ok(!keys.has(s.key));
    keys.add(s.key);
    assert.equal(s.result, 'Goal');
    assert.ok([s.line, s.side, s.y, s.z].every(v => between(v, 0, 100)));
    assert.match(s.xg, /^0\.\d\d$/);
    assert.match(s.xgot, /^0\.\d\d$/);
    assert.ok(!('expectedGoals' in s));
  }
  assert.equal(shots.reduce((sum, s) => sum + s.expectedGoals, 0).toFixed(6), '24.588199');
  assert.equal(charts.reduce((sum, s) => sum + Number(s.xg), 0).toFixed(2), '1.14');
});

test('FotMob summary clock differences and absent event credits stay explicit', () => {
  assert.deepEqual(maps.reviews.map(r => r.id), [193, 250, 263, 276]);
  assert.deepEqual(shots.filter(s => s.assistPlayerId !== 1467236).map(s => s.id), [2862259595, 2883997069]);
  for (const review of maps.reviews) {
    const goal = maps.reports.find(r => r.id === review.id).shots.find(s => s.link === review.link);
    assert.equal(goal.id, review.event);
    if (review.overloadTime != null) assert.deepEqual([review.overloadTime, goal.minAdded], [5, 6]);
    else assert.equal(goal.assistPlayerId, null);
  }
});
