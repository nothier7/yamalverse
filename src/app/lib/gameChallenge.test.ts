import assert from 'node:assert/strict';
import test from 'node:test';
import { challengeHash, readChallenge } from '../games/challenge.ts';
import { appendMove, dailyResults, games, practiceCard, startDay } from '../games/daily.ts';
import { packKick } from '../games/kickRules.ts';
import { missingRound } from '../games/missingRules.ts';
import { rankRound } from '../games/rankRules.ts';

const today = 20_818;

test('only the active finished game contributes a target, even on zero points', () => {
  const blank = startDay(today, 14);
  const solved = appendMove(blank, 'missing-five', missingRound(today).answer);
  assert.equal(challengeHash(solved, 'missing-five'), '#missing-five/20818/5');
  assert.equal(challengeHash(solved, 'dead-ball'), '#dead-ball');
  const wrong = rankRound(today).answer.slice(0, 5).map(slot => (slot + 1) % 5);
  const draft = wrong.reduce((card, slot) => appendMove(card, 'blind-rank', slot), solved);
  assert.equal(challengeHash(draft, 'blind-rank'), '#blind-rank');
  const done = appendMove(draft, 'blind-rank', 5);
  assert.equal(challengeHash(done, 'blind-rank'), '#blind-rank/20818/0');
  assert.equal(challengeHash(done, 'missing-five'), '#missing-five/20818/5');
  const practice = practiceCard(today, 1);
  const win = appendMove(practice, 'missing-five', missingRound(practice.day).answer);
  assert.equal(challengeHash(win, 'missing-five'), '#missing-five');
});

test('all three finished games produce a single daily target on every tab', () => {
  let card = appendMove(startDay(today), 'missing-five', missingRound(today).answer);
  const kick = packKick({ aim: { x: 175, y: 85 }, bend: -1, tick: 120 });
  for (let i = 0; i < 5; i++) card = appendMove(card, 'dead-ball', kick);
  for (const move of rankRound(today).answer) card = appendMove(card, 'blind-rank', move);
  const { total } = dailyResults(card);
  for (const game of games) {
    const hash = challengeHash(card, game);
    assert.equal(hash, '#all/20818/' + total);
    assert.deepEqual(readChallenge(hash, today), { game: 'all', points: total });
    assert.deepEqual(readChallenge(hash + '/' + game, today), { game: 'all', points: total });
  }
});

test('challenge targets expire at midnight and require exact, bounded links', () => {
  for (const game of [...games, 'all']) {
    const max = game === 'all' ? 15 : 5;
    for (const points of [0, 3, max]) {
      const hash = `#${game}/20818/${points}`;
      assert.deepEqual(readChallenge(hash, today), { game, points });
      assert.equal(readChallenge(hash, today + 1), null);
      assert.equal(readChallenge(hash, today - 1), null);
    }
    assert.equal(readChallenge(`#${game}/20818/${max + 1}`, today), null);
  }
  for (const hash of [
    '', '#all', '#dead-ball', '#dead-ball/20818', 'all/20818/3', '##all/20818/3',
    '#stat-duel/20818/3', '#all/020818/3', '#all/20818.0/3', '#all/20818/3/',
    '#all/20818/3/unknown', '#dead-ball/20818/3/blind-rank', '#all/20818/3/missing-five/x',
    ...['', '-1', '01', '5.0', '1e1', '0x5', '+3', '3 ', '3\n', 'NaN', 'Infinity', '3?x', '%33', '9'.repeat(1000)]
      .map(value => '#all/20818/' + value),
  ]) assert.equal(readChallenge(hash, today), null, hash);
  assert.equal(readChallenge('#all/-1/5', -1), null);
  assert.equal(readChallenge('#all/NaN/5', NaN), null);
});
