import assert from 'node:assert/strict';
import test from 'node:test';
import gaps from './backfills/recipient-gap-review.json' with { type: 'json' };
import conflicts from './backfills/recipient-conflict-review.json' with { type: 'json' };
import archive from './backfills/fotmob-shot-events.json' with { type: 'json' };
import contexts from './backfills/espn-match-context.json' with { type: 'json' };
import lineups from './backfills/espn-lineups.json' with { type: 'json' };
import passes from './backfills/espn-shot-recipients.json' with { type: 'json' };
import maps from './backfills/recipient-shot-maps.json' with { type: 'json' };
import totals from './backfills/recipient-big-chances.json' with { type: 'json' };

// Independent replay of FotMob's team maps and ESPN core plays. The first
// two reports have narrative evidence only, not a corresponding pass ID.
const noShot = new Map([
  [208, [125824, [2738011245, 2738017963, 2738049589], null]],
  [264, [231692, [2864815235], null]],
  [325, [368992, [2972384367], [[52640732, 'cross'], [52640733, 'out'], [52640734, 'goal-kick']]]],
  [329, [227765, [2978155123, 2978178599], [[53277050, 'cross'], [53277053, 'out'], [53277055, 'goal-kick']]]],
  [332, [274913, [], [[53809920, 'pass'], [53809921, 'take-on'], [53809922, 'tackle'], [53809923, 'pass']]]],
]);
const ids = [158, 208, 264, 282, 285, 317, 325, 329, 332];
const reviews = [...gaps.reports, ...conflicts.reports].sort((a, b) => a.id - b.id);
assert.deepEqual(reviews.map(r => r.id), ids);
assert.deepEqual(gaps.reports.map(r => r.id), [...noShot.keys()]);

for (const review of reviews) {
  const { id } = review;
  test('recipient exclusion #' + id + ' preserves the fixture and separate evidence', () => {
    const get = ledger => ledger.reports.find(r => r.id === id);
    const fixture = get(archive), espn = get(contexts), sheet = get(lineups);
    const big = get(totals), shots = get(maps), credits = get(passes);
    for (const key of ['date', 'team', 'opponent', 'score']) assert.equal(fixture[key], espn[key]);
    assert.equal(sheet.date, fixture.date);
    assert.equal(new URL(espn.url).searchParams.get('event'), String(sheet.match));
    assert.equal(big.url, big.shots.length && fixture.shots !== null ? fixture.url : null);
    if (id !== 158) assert.equal(shots.url, fixture.url);
    if (noShot.has(id)) {
      const [player, shotIds, sequence] = noShot.get(id);
      assert.equal(review.team, fixture.team);
      assert.equal(review.recipient, lineups.players[player]);
      assert.ok([...sheet.xi, ...sheet.changes].some(([n]) => n === player));
      assert.deepEqual(review.sequence, sequence);
      assert.deepEqual(review.fotmobShotIds, shotIds);
      assert.ok(shotIds.every(key => !big.shots.some(s => s.event === key)));
      const gap = passes.gaps.find(g => g.id === id);
      assert.equal(fixture.chances_created, gap.fotmob[0]);
      assert.equal(fixture.chances_created, big.shots.length + 1);
      assert.equal(gap.goals.length, gap.fotmob[1]);
      assert.deepEqual(gap.shots, credits.shots.map(s => s[1]));
      return;
    }

    assert.equal(review.date, fixture.date);
    assert.equal(review.opponent, fixture.opponent);
    assert.equal(review.fotmob, fixture.url);
    if (id === 158) {
      assert.equal(big.creator, null);
      assert.equal(fixture.shots, null);
      assert.equal(fixture.chances_created, 1);
      const [attempt] = shots.chart;
      assert.equal(attempt.link, review.link);
      assert.equal(big.shots[0].event, attempt.key);
      assert.equal(maps.members[attempt.memberId].espn, credits.shots[0][6]);
      assert.equal(review.link, 'play:' + credits.shots[0][1]);
      assert.equal(big.shots[0].bigChance, null);
      return;
    }

    assert.equal(review.creator.fotmob, big.creator);
    assert.equal(review.teamMissed.fotmob, big.teamMissed);
    assert.notEqual(review.creator.statMuse, big.creator);
    for (const url of [review.statMuseCreator, review.statMuseFinishers]) {
      assert.equal(new URL(url).hostname, 'www.statmuse.com');
      assert.ok(new URL(url).searchParams.get('q').endsWith(fixture.date));
    }
    assert.ok(review.finishers.length);
    for (const player of review.finishers) {
      const data = big.players.find(p => p.playerId === player.fotmobId);
      assert.equal(player.shots, data.shots);
      assert.equal(player.fotmobMissed, data.missed);
      const linked = shots.shots.filter(s => s.playerId === player.fotmobId);
      assert.deepEqual(player.links, linked.map(s => s.link));
      assert.ok(linked.length);
      for (const attempt of linked) {
        assert.equal(attempt.playerName, player.name);
        assert.ok(data.ids.includes(attempt.id));
        assert.ok(big.shots.some(s => s.link === attempt.link && s.event === attempt.id && s.player === player.fotmobId));
      }
    }
  });
}
