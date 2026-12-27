import assert from 'node:assert/strict';
import test from 'node:test';
import { starClubArchive } from './starClubArchive.ts';
import { youngStars, opponents } from './youngStars.ts';

// Split at season ends and club changes so a missing cup match cannot hide in a career total.
const periods: Record<string, [through: string, games: number, goals: number][]> = {
  mbappe: [
    ['2016-04-10', 14, 1], ['2017-05-20', 44, 26], ['2017-08-04', 2, 0],
    ['2018-05-12', 44, 21], ['2019-05-24', 43, 39], ['2020-08-23', 37, 30], ['2021-05-23', 47, 42],
  ],
  neymar: [
    ['2009-12-06', 48, 14], ['2010-12-05', 60, 42], ['2011-12-18', 47, 24], ['2012-12-01', 47, 43],
  ],
  vinicius: [
    ['2017-12-13', 37, 4], ['2018-06-13', 32, 10], ['2019-05-19', 31, 4],
    ['2020-07-19', 38, 5], ['2021-05-22', 49, 6], ['2022-05-28', 52, 22],
  ],
  haaland: [
    ['2016-10-30', 16, 0], ['2017-11-26', 20, 4], ['2018-10-29', 30, 16],
    ['2019-05-12', 5, 1], ['2019-12-10', 22, 28], ['2020-06-27', 18, 16],
    ['2021-05-22', 41, 41], ['2022-05-14', 30, 29], ['2023-06-10', 53, 52],
  ],
  bellingham: [
    ['2020-07-22', 44, 4], ['2021-05-22', 46, 4], ['2022-05-14', 44, 6],
    ['2023-05-13', 42, 14], ['2024-06-01', 42, 23],
  ],
};

test('club archives use unique player IDs and the same birthdays as the international archive', () => {
  assert.deepEqual(starClubArchive.map(p => p.id).sort(), Object.keys(periods).sort());
  for (const id of opponents) {
    assert.equal(starClubArchive.find(p => p.id === id)?.born, youngStars[id].born);
  }
});

for (const { id, born, matches, through, sources } of starClubArchive) {
  test(id + ': valid dated goals from debut through the final covered appearance', () => {
    assert.ok(sources.length > 0 && sources.every(source => new URL(source.url).protocol === 'https:'));
    assert.equal(new Date(born).toISOString().slice(0, 10), born);
    let previous = born;
    for (const [date, goals] of matches) {
      assert.equal(new Date(date).toISOString().slice(0, 10), date);
      assert.ok(date > previous && date <= through, date);
      assert.ok(Number.isInteger(goals) && goals >= 0, date);
      previous = date;
    }
    assert.equal(previous, through);
  });

  test(id + ': every covered season and club reconciles to the published totals', () => {
    let start = born;
    for (const [end, games, goals] of periods[id]) {
      const segment = matches.filter(([date]) => date > start && date <= end);
      assert.equal(segment.length, games, end);
      assert.equal(segment.reduce((total, [, n]) => total + n, 0), goals, end);
      start = end;
    }
    assert.equal(start, through);
  });
}

test('includes competitive cup goals and excludes the Flamengo friendly and reserve-team appearances', () => {
  const goals = (id: string, date: string) =>
    starClubArchive.find(p => p.id === id)?.matches.find(([day]) => day === date)?.[1];
  assert.equal(goals('mbappe', '2017-02-01'), 1);
  assert.equal(goals('neymar', '2009-07-15'), 1);
  assert.equal(goals('neymar', '2010-04-14'), 5);
  assert.equal(goals('neymar', '2011-10-29'), 4);
  assert.equal(goals('vinicius', '2018-04-07'), undefined);
  assert.equal(goals('vinicius', '2018-09-02'), undefined);
  assert.equal(goals('haaland', '2018-08-16'), 2);
  assert.equal(goals('haaland', '2019-07-19'), 3);
  assert.equal(goals('bellingham', '2019-08-06'), 0);
});
