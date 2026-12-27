import assert from 'node:assert/strict';
import test from 'node:test';
import cards from './backfills/match-verified-candidates.json' with { type: 'json' };
import sequences from './backfills/score-sequences.json' with { type: 'json' };
import substitutions from './backfills/espn-substitutions.json' with { type: 'json' };
import uefa from './backfills/uefa-match-stats.json' with { type: 'json' };

const byMatch = new Map(cards.reports.map(card => [card.id, card]));
const clock = ({ minute, added }) => minute * 100 + added;

test('booking candidates join the same ESPN fixtures and scoring sequences', () => {
  assert.equal(cards.playerId, sequences.playerId);
  assert.equal(cards.eventType, 'yellow-card');
  assert.equal(byMatch.size, 22);
  assert.equal(cards.reports.length, byMatch.size);
  assert.equal(new Set(cards.reports.map(r => r.event)).size, byMatch.size);
  for (const card of cards.reports) {
    const match = sequences.reports.find(r => r.id === card.id);
    for (const key of ['team', 'opponent', 'date', 'competition', 'score', 'url']) {
      assert.equal(card[key], match[key], '#' + card.id + ' ' + key);
    }
    assert.ok(Number.isSafeInteger(card.event) && card.event > 0);
    assert.ok(!match.goals.some(g => g.event === card.event));
    assert.equal(card.goalsBefore, match.goals.filter(g => clock(g) < clock(card)).length);
    const { change } = substitutions.reports.find(r => r.id === card.id);
    if (change) {
      assert.notEqual(card.event, change.event);
      assert.ok(change.action === 'off' ? clock(card) <= clock(change) : clock(card) >= clock(change));
    }
  }
});

test('keep extra time separate from added time and preserve unreported reasons', () => {
  for (const card of cards.reports) {
    const end = [0, 45, 90, 105, 120];
    assert.ok(card.minute > end[card.period - 1] && card.minute <= end[card.period]);
    assert.ok(Number.isInteger(card.added) && card.added >= 0);
    if (card.added) assert.equal(card.minute, end[card.period]);
    assert.ok([null, 'foul', 'excessive-celebration'].includes(card.reason));
  }
  assert.equal(byMatch.get(161).period, 3);
  assert.equal(byMatch.get(233).reason, 'excessive-celebration');
  assert.equal(cards.reports.filter(card => card.reason === null).length, 5);
});

test('UEFA controls retain the official minute independently of ESPN', () => {
  const differences = [];
  for (const { id, minute, url } of cards.uefaChecks) {
    const match = uefa.find(r => r.id === id);
    assert.ok(url.endsWith('/' + match.url.split('/').at(-1) + '_FR.pdf'));
    if (minute !== byMatch.get(id).minute) differences.push([id, minute, byMatch.get(id).minute]);
  }
  assert.equal(cards.uefaChecks.length, 5);
  assert.deepEqual(differences, [[320, 57, 58]]);
});
