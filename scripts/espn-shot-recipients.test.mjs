import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/espn-shot-recipients.json' with { type: 'json' };
import fixtures from './backfills/espn-match-context.json' with { type: 'json' };
import lineups from './backfills/espn-lineups.json' with { type: 'json' };
import scorers from './backfills/assist-recipients.json' with { type: 'json' };
import scores from './backfills/score-sequences.json' with { type: 'json' };
import chances from './backfills/fotmob-shot-events.json' with { type: 'json' };
import duration from './backfills/impact-duration.json' with { type: 'json' };

const assists = new Map(scorers.reports.map(r => [r.id, r.goals]));
const goals = new Set(scores.reports.flatMap(r => r.goals.map(g => g.event)));
const positive = n => Number.isSafeInteger(n) && n > 0;
const count = r => (r.shots?.length ?? 0) + (r.commentary?.length ?? 0) + (r.laliga?.length ?? 0);

test('shot recipients use the same fixtures, roster and scoring exclusions as the assist log', () => {
  const ids = fixtures.reports.map(r => r.id);
  assert.equal(ids.length, 208);
  for (const data of [lineups, scores, archive]) {
    assert.equal(data.through, fixtures.through);
    assert.equal(data.playerId, fixtures.playerId);
    assert.deepEqual(data.reports.map(r => r.id), ids);
  }
  const discrepancies = [], shotDifferences = [];
  for (const [index, { id, roster, logged }] of archive.reports.entries()) {
    const fixture = fixtures.reports[index];
    assert.equal(new URL(fixture.url).searchParams.get('event'), String(lineups.reports[index].match));
    assert.ok([logged, ...roster].every(n => Number.isSafeInteger(n) && n >= 0));
    assert.equal(roster.length, 2);
    const credits = assists.get(id) ?? [];
    assert.deepEqual(credits.map(g => g.eventId), scores.reports[index].goals.filter(g => g.role === 'assist').map(g => g.event));
    if (roster[1] !== credits.length) discrepancies.push([id, roster[1], credits.length]);
    if (roster[0] !== count(archive.reports[index]) + credits.length) shotDifferences.push(id);
  }
  assert.deepEqual(discrepancies, [[219, 2, 1]]);
  assert.deepEqual(shotDifferences, [
    138, 140, 144, 146, 153, 160, 186, 195, 196, 197, 216, 217, 219, 220, 230, 236, 264, 280, 325, 329, 332,
  ]);
  assert.equal(assists.size, 62);
  assert.equal([...assists.values()].flat().length, 73);
  assert.ok(!goals.has(44518117), 'overturned Koundé goal');
});

test('paired plays are non-scoring shots and unpaired lines have no inferred fields', () => {
  const plays = new Set(), unpaired = [], reviews = [], outcomes = {};
  const cupIds = duration.regulationChecks.map(r => r.id);
  let other = 0, mismatchedClocks = 0, largerScale = 0;
  for (const [i, row] of archive.reports.entries()) {
    const lineup = lineups.reports[i];
    const teammates = new Set([...lineup.xi, ...lineup.changes].map(pair => pair[0]));
    assert.ok(teammates.delete(archive.playerId));
    const seen = new Set();
    function details(result, part, delivery, context) {
      assert.ok(['left', 'right', 'head'].includes(part));
      assert.ok([null, 'through', 'cross', 'head'].includes(delivery));
      assert.ok([null, 'corner', 'break', 'set piece'].includes(context));
      outcomes[result] = (outcomes[result] ?? 0) + 1;
    }
    function check(sequence, time, seconds, shooter) {
      assert.ok(positive(sequence) && !seen.has(sequence));
      seen.add(sequence);
      assert.match(time, /^\d+'(?:\+\d+')?$/);
      assert.ok(positive(seconds) && teammates.has(shooter) && lineups.players[shooter]);
    }
    assert.equal(row.shots === undefined, cupIds.includes(row.id));
    for (const event of row.shots ?? []) {
      assert.equal(event.length, 13);
      const [seq, play, period, display, seconds, clock, shooter, result, part, delivery, context, x, y] = event;
      check(seq, display, seconds, shooter);
      assert.ok(positive(play) && !plays.has(play) && !goals.has(play));
      plays.add(play);
      assert.ok([1, 2, 3, 4].includes(period) && positive(clock));
      if (clock !== seconds) mismatchedClocks++;
      assert.ok([x, y].every(n => Number.isFinite(n) && n >= 0 && n <= 100));
      if (x > 1 || y > 1) largerScale++;
      details(result, part, delivery, context);
    }
    for (const event of row.commentary ?? []) {
      assert.equal(event.length, 8);
      const [seq, display, seconds, shooter, ...shot] = event;
      check(seq, display, seconds, shooter);
      details(...shot);
      unpaired.push(row.id);
    }
    if (row.laliga) {
      reviews.push(row.id);
      let previous = Infinity;
      for (const event of row.laliga) {
        assert.equal(event.length, 8);
        const [index, half, minute, name, ...shot] = event;
        assert.ok(positive(index) && index < previous);
        previous = index;
        assert.ok(['FirstHalf', 'SecondHalf'].includes(half) && positive(minute) && minute <= 90);
        assert.equal([...teammates].filter(id => lineups.players[id] === name).length, 1);
        details(...shot);
        other++;
      }
    }
  }
  assert.equal(plays.size, 291);
  assert.equal(largerScale, 59);
  assert.equal(mismatchedClocks, 11);
  assert.deepEqual(unpaired, [140, 195, 230, 236, 276, 281, 281, 281, 281, 283, 284, 289]);
  assert.deepEqual(reviews, [144, ...cupIds]);
  assert.equal(other, 4);
  assert.deepEqual(outcomes, { missed: 119, blocked: 88, saved: 91, 'left post': 1, 'right post': 4, bar: 4 });
  assert.deepEqual(archive.reviews.filter(r => !plays.has(r.play)).map(r => r.id), [140, 144, 147, 216, 219, 238]);
});

test('retain missing shots and mixed counting conventions instead of changing assists', () => {
  const byId = new Map(chances.reports.map(row => [row.id, row]));
  const gaps = [], excluding = [], neither = [];
  let inclusive = 0;
  for (const [i, row] of archive.reports.entries()) {
    const report = byId.get(row.id);
    for (const key of ['date', 'team', 'opponent', 'score']) assert.equal(report[key], fixtures.reports[i][key]);
    const credited = assists.get(row.id)?.length ?? 0;
    const difference = report.chances_created - count(row) - credited;
    if (difference !== 0) gaps.push([row.id, difference]);
    if (credited === 0) continue;
    if (row.logged === report.chances_created) inclusive++;
    else if (row.logged === report.chances_created - credited) excluding.push(row.id);
    else neither.push(row.id);
  }
  assert.equal(archive.reports.reduce((n, row) => n + count(row), 0), 307);
  assert.equal(archive.reports.filter(row => count(row) > 0).length, 148);
  assert.deepEqual(gaps, [[208, 1], [264, 1], [325, 1], [329, 1], [332, 1]]);
  assert.deepEqual(archive.gaps.map(r => r.id), gaps.map(([id]) => id));
  const creditIds = new Set();
  for (const gap of archive.gaps) {
    const row = archive.reports.find(r => r.id === gap.id);
    const credited = assists.get(gap.id) ?? [];
    assert.deepEqual(gap.fotmob, [byId.get(gap.id).chances_created, credited.length]);
    assert.deepEqual(gap.goals, credited.map(g => g.eventId));
    assert.deepEqual(gap.shots, row.shots.map(s => s[1]));
    assert.equal(gap.shotCredits.length, gap.shots.length);
    for (const id of gap.shotCredits) {
      assert.ok(positive(id) && !goals.has(id) && !gap.shots.includes(id) && !creditIds.has(id));
      creditIds.add(id);
    }
  }
  assert.equal(creditIds.size, 4);
  assert.deepEqual(archive.gaps.map(r => r.corePlays), [209, 252, 1438, 1495, 1560]);
  assert.equal(inclusive, 56);
  assert.deepEqual(excluding, [131, 196, 201, 207]);
  assert.deepEqual(neither, [229, 238]);
});
