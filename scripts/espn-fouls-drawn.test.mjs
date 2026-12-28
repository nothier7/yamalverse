import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/espn-fouls-drawn.json' with { type: 'json' };
import context from './backfills/espn-match-context.json' with { type: 'json' };
import duration from './backfills/impact-duration.json' with { type: 'json' };
import lineups from './backfills/espn-lineups.json' with { type: 'json' };

const positive = n => Number.isSafeInteger(n) && n > 0;

test('foul reports join the reviewed appearances in date order without manufacturing roster totals', () => {
  assert.equal(archive.through, context.through);
  assert.equal(archive.playerId, lineups.playerId);
  assert.equal(archive.reports.length, 208);
  const missing = [], differences = [];
  for (const [i, { id, match, opposition, suffered, events, laliga }] of archive.reports.entries()) {
    const report = context.reports[i];
    assert.equal(report.id, id);
    assert.equal(lineups.reports[i].id, id);
    assert.equal(lineups.reports[i].match, match);
    assert.equal(new URL(report.url).searchParams.get('event'), String(match));
    assert.ok(positive(opposition) && opposition !== (report.team === 'Spain' ? 164 : 83));
    assert.notEqual(Boolean(events), Boolean(laliga));
    if (suffered === null) missing.push(id);
    else if ((events ?? laliga).length !== suffered) differences.push(id);
  }
  assert.deepEqual(missing, [172, 173, 185, 219, 225, 229, 238, 245, 276, 281, 286, 288]);
  assert.deepEqual(differences, [138]);
  const dispute = archive.reports.find(r => r.id === archive.conflict.id);
  assert.equal(dispute.id, 288);
  assert.equal(dispute.suffered, null);
  assert.equal(dispute.events.length, archive.conflict.incidents);
  assert.equal(archive.conflict.logged, 5);
  assert.equal(archive.conflict.disputed, 46988330);
  assert.deepEqual(archive.conflict.confirmed, [46979374, 46979397, 46979433, 46979455, 46979492]);
  assert.equal(new URL(archive.conflict.source).hostname, 'www.laliga.com');
  assert.deepEqual(dispute.events.map(e => e[1]), [46979374, 46979397, 46979433, 46979455, 46988330, 46979492]);
});

test('each win has one incident, retains the original clocks, and only linked plays get coordinates', () => {
  const plays = new Set(), players = new Set(), gaps = [], discrepancies = [];
  const zones = {};
  for (const { id, events, laliga } of archive.reports) {
    for (const event of events ?? laliga) {
      const zone = event[events ? 6 : 3];
      zones[zone] = (zones[zone] ?? 0) + 1;
    }
    let last = 0;
    for (const [sequence, play, period, display, seconds, clock, , player, x, y] of events ?? []) {
      assert.ok(positive(sequence) && sequence > last);
      last = sequence;
      assert.match(display, /^\d+'(?:\+\d+')?$/);
      assert.ok(positive(seconds));
      if (typeof player === 'string') assert.deepEqual([id, player], [276, 'Manu Ramírez']);
      else {
        assert.ok(positive(player) && archive.players[player]);
        players.add(player);
      }
      if (play === null) {
        gaps.push(id);
        assert.deepEqual([period, clock, x, y], [null, null, null, null]);
        continue;
      }
      assert.ok(positive(play) && !plays.has(play));
      plays.add(play);
      assert.ok([1, 2, 3, 4].includes(period) && positive(clock));
      if (seconds !== clock) discrepancies.push(id);
      for (const value of [x, y]) assert.ok(Number.isFinite(value) && value >= 0 && value <= 100);
    }
  }
  assert.deepEqual(zones, { right: 146, defensive: 115, attacking: 73, penalty: 14, left: 3 });
  assert.equal(plays.size, 330);
  assert.deepEqual(players, new Set(Object.keys(archive.players).map(Number)));
  assert.deepEqual(gaps, [138, 138, 276, 276, 276, 276, 281, 281, 327]);
  assert.deepEqual(discrepancies, [182, 257, 311, 325, 336]);
});

test('LaLiga fills only four missing Supercopa timelines and agrees with each ESPN total', () => {
  const cups = archive.reports.filter(report => report.laliga);
  assert.deepEqual(cups.map(r => r.id), duration.regulationChecks.map(r => r.id));
  assert.deepEqual(cups.map(r => r.laliga.length), [3, 3, 1, 5]);
  for (const [i, { id, laliga, suffered }] of cups.entries()) {
    assert.equal(context.reports.find(r => r.id === id).score, duration.regulationChecks[i].score);
    assert.equal(suffered, laliga.length);
    let previous = Infinity;
    for (const [index, half, minute, , name] of laliga) {
      assert.ok(positive(index) && index < previous);
      previous = index;
      assert.ok(['FirstHalf', 'SecondHalf'].includes(half));
      assert.ok(positive(minute) && minute <= 90 && name.length > 0);
    }
  }
});
