import assert from 'node:assert/strict';
import { test, type TestContext } from 'node:test';
import {
  appendMove, dailyResults, practiceCard, restoreCard, score, startDay, streak, utcDay,
  type Game, type Scorecard,
} from '../games/daily.ts';
import { shareText } from '../games/challenge.ts';
import { gameStore, storageKey } from '../games/gameStore.ts';
import { freeKick, packKick, shotPath } from '../games/kickRules.ts';
import { missingRound } from '../games/missingRules.ts';
import { rankRound } from '../games/rankRules.ts';

const midnight = Date.parse('2027-01-01T00:00:00Z');
const today = utcDay(midnight - 1);
const tomorrow = utcDay(midnight);
const strike = { aim: { x: 175, y: 85 }, bend: -1, tick: 120 };
const kick = packKick(strike);
const lineup = missingRound(today);
const misses = [31, 62, 124, 248, 496, 992].filter(mask => mask !== lineup.answer).slice(0, 5);
const ranking = rankRound(today);

function play(card: Scorecard, game: Game, moves: readonly number[]) {
  return moves.reduce((current, move) => appendMove(current, game, move), card);
}

test('each game enforces its own rules, finishes independently and locks the result on reload', () => {
  const blank = startDay(today);
  assert.equal(appendMove(blank, 'dead-ball', 1), blank);
  assert.equal(appendMove(blank, 'missing-five', kick), blank);
  assert.equal(appendMove(blank, 'blind-rank', 5), blank);
  const four = play(blank, 'dead-ball', Array(4).fill(kick));
  const guess = appendMove(four, 'missing-five', misses[0]);
  assert.equal(appendMove(guess, 'missing-five', misses[0]), guess);
  const draft = play(guess, 'blind-rank', ranking.answer.slice(0, 5));
  assert.equal(appendMove(draft, 'blind-rank', ranking.answer[0]), draft);
  assert.deepEqual(dailyResults(draft), { completed: [], total: 0 });
  assert.equal(streak(draft), 0);
  assert.deepEqual(restoreCard(JSON.stringify(draft), today), draft);

  const solved = appendMove(draft, 'missing-five', lineup.answer);
  assert.equal(score(solved, 'missing-five'), 4);
  const ranked = appendMove(solved, 'blind-rank', ranking.answer[5]);
  const finished = appendMove(ranked, 'dead-ball', kick);
  const goals = [0, 1, 2, 3, 4].filter(i => shotPath(freeKick(today, i), strike).verdict === 'Goal').length;
  const restored = restoreCard(JSON.stringify(finished), today);
  assert.deepEqual(restored, finished);
  assert.deepEqual(dailyResults(restored), {
    completed: [{ game: 'dead-ball', points: goals }, { game: 'missing-five', points: 4 }, { game: 'blind-rank', points: 5 }],
    total: goals + 9,
  });
  assert.equal(streak(restored), 1);
  assert.equal(appendMove(restored, 'dead-ball', kick), restored);
  assert.equal(appendMove(restored, 'missing-five', misses[1]), restored);
  assert.equal(appendMove(restored, 'blind-rank', 6), restored);
  assert.deepEqual(blank, startDay(today));
});

test('one streak day per UTC day, even on a loss; incomplete days and gaps break it', () => {
  assert.equal(tomorrow, today + 1);
  const lost = play(startDay(today, 3), 'missing-five', misses);
  assert.equal(score(lost, 'missing-five'), 0);
  assert.equal(streak(lost), 4);
  const twoDone = play(lost, 'blind-rank', ranking.answer);
  assert.equal(streak(twoDone), 4);
  const fresh = restoreCard(JSON.stringify(twoDone), tomorrow);
  assert.deepEqual(fresh, startDay(tomorrow, 4));
  const partial = appendMove(fresh, 'dead-ball', kick);
  assert.equal(streak(partial), 4);
  assert.equal(streak(appendMove(partial, 'missing-five', missingRound(tomorrow).answer)), 5);
  assert.deepEqual(restoreCard(JSON.stringify(partial), tomorrow + 1), startDay(tomorrow + 1));
  assert.deepEqual(restoreCard(JSON.stringify(twoDone), tomorrow + 1), startDay(tomorrow + 1));
});

test('sharing reveals only completed scores, never the fixture, player names or moves', () => {
  const solved = appendMove(startDay(today), 'missing-five', lineup.answer);
  const partial = appendMove(solved, 'blind-rank', ranking.answer[0]);
  const first = shareText(partial, 'missing-five');
  assert.match(first, /31 Dec 2026/);
  assert.match(first, /Missing Five.*5\/5/);
  assert.doesNotMatch(first, /Dead Ball|Blind Rank|\/15/);
  const complete = play(play(solved, 'blind-rank', ranking.answer), 'dead-ball', Array(5).fill(kick));
  const full = shareText(complete, 'dead-ball');
  assert.match(full, /Dead Ball.*\/5/);
  assert.match(full, /Blind Rank.*5\/5/);
  assert.ok(full.includes(dailyResults(complete).total + '/15'));
  for (const text of [first, full]) {
    assert.match(text, /yamalverse\.com\/games/);
    for (const secret of [lineup.match.opponent, ...lineup.choices, ...ranking.players.map(p => p.name),
      String(kick), String(lineup.answer), JSON.stringify(ranking.answer)]) {
      assert.ok(!text.includes(secret));
    }
  }
});

test('malformed, oversized, future and forged saves cannot inject results or streaks', () => {
  const empty = startDay(today);
  const solved = appendMove(empty, 'missing-five', lineup.answer);
  for (const raw of [null, 'bad', '{}', 'null', '[]', JSON.stringify({ ...solved, moves: null }),
    JSON.stringify({ ...solved, day: tomorrow }), JSON.stringify(solved) + ' '.repeat(1025)]) {
    assert.deepEqual(restoreCard(raw, today), empty);
  }
  for (const previousStreak of [-1, 2.5, '4', tomorrow]) {
    const forged = { ...solved, previousStreak, total: 999, completed: [{ game: 'blind-rank', points: 5 }] };
    assert.deepEqual(restoreCard(JSON.stringify(forged), today), solved);
  }
  const moves = {
    'missing-five': [lineup.answer, misses[0]],
    'dead-ball': [kick, String(kick), kick],
    'blind-rank': [1, 1, 2, 3, 4, 5],
  };
  const expected = appendMove(appendMove(solved, 'dead-ball', kick), 'blind-rank', 1);
  assert.deepEqual(restoreCard(JSON.stringify({ day: today, moves }), today), expected);
  const tooMany = { 'missing-five': null, 'dead-ball': Array(6).fill(kick), 'blind-rank': [...ranking.answer, 6] };
  assert.deepEqual(restoreCard(JSON.stringify({ day: today, moves: tooMany }), today), empty);
});

function browser(t: TestContext, blocked?: 'read' | 'write') {
  t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: midnight - 1 });
  const data = new Map<string, string>();
  const localStorage = {
    getItem(key: string) {
      if (blocked === 'read') throw new Error('No storage access');
      return data.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      if (blocked === 'write') throw new Error('Quota exceeded');
      data.set(key, value);
    },
  };
  const win = Object.assign(new EventTarget(), { localStorage, setTimeout, clearTimeout });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: win });
  Object.defineProperty(globalThis, 'document', { configurable: true, value: new EventTarget() });
  const cleanups: (() => void)[] = [];
  t.after(() => {
    for (const stop of cleanups) stop();
    Reflect.deleteProperty(globalThis, 'window');
    Reflect.deleteProperty(globalThis, 'document');
  });
  function openTab() {
    const store = gameStore();
    assert.equal(store.snapshot(), null);
    cleanups.push(store.subscribe(() => {}));
    return { ...store, card: () => store.snapshot()!.card };
  }
  return { data, openTab };
}

test('a stale click cannot answer twice, overwrite another tab or enter the new UTC day', t => {
  const { data, openTab } = browser(t);
  const a = openTab();
  const b = openTab();
  const first = a.card();
  const next = a.play(first, 'dead-ball', kick);
  assert.ok(next);
  assert.equal(a.play(first, 'dead-ball', kick), undefined);
  assert.equal(b.play(b.card(), 'blind-rank', 1), undefined);
  assert.deepEqual(b.card(), next);
  const finished = b.play(b.card(), 'missing-five', lineup.answer);
  assert.ok(finished);
  assert.equal(data.get(storageKey), JSON.stringify(finished));
  window.dispatchEvent(Object.assign(new Event('storage'), { key: storageKey }));
  assert.deepEqual(a.card(), finished);
  t.mock.timers.tick(1);
  assert.deepEqual(a.card(), startDay(tomorrow, 1));
  assert.deepEqual(b.card(), startDay(tomorrow, 1));
  assert.equal(b.play(finished, 'blind-rank', 1), undefined);
  assert.equal(data.get(storageKey), JSON.stringify(finished));
});

test('practice seeds are distinct and cannot replace the saved daily score or streak', t => {
  const { data, openTab } = browser(t);
  const tab = openTab();
  const daily = tab.play(tab.card(), 'dead-ball', kick);
  assert.ok(daily);
  const practice = practiceCard(today, 1);
  assert.ok(practice.day < 0);
  assert.notEqual(practice.day, practiceCard(today, 2).day);
  const perfect = play(practice, 'blind-rank', rankRound(practice.day).answer);
  assert.equal(score(perfect, 'blind-rank'), 5);
  assert.equal(tab.play(perfect, 'dead-ball', kick), undefined);
  assert.deepEqual(restoreCard(JSON.stringify(perfect), today), startDay(today));
  assert.equal(tab.card(), daily);
  assert.equal(streak(tab.card()), 0);
  assert.equal(data.get(storageKey), JSON.stringify(daily));
});

for (const blocked of ['read', 'write'] as const) {
  test('blocked storage (' + blocked + ') keeps games playable in memory through focus and rollover', t => {
    const { data, openTab } = browser(t, blocked);
    const tab = openTab();
    const card = tab.play(tab.card(), 'missing-five', lineup.answer);
    assert.ok(card);
    assert.equal(tab.snapshot()?.temporary, true);
    window.dispatchEvent(new Event('focus'));
    assert.equal(tab.card(), card);
    assert.equal(data.size, 0);
    t.mock.timers.setTime(midnight);
    document.dispatchEvent(new Event('visibilitychange'));
    assert.deepEqual(tab.card(), startDay(tomorrow, 1));
    assert.equal(tab.snapshot()?.temporary, true);
  });
}
