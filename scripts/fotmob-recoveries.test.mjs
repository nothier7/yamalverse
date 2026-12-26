import assert from 'node:assert/strict';
import test from 'node:test';
import { extractRecoveries } from './fotmob-recoveries.mjs';

const fixture = {
  id: 309, date: '2026-06-26', team: 'Spain', opponent: 'Uruguay',
  competition: 'FIFA World Cup', score: '1-0',
};

function report() {
  const Recoveries = { key: 'recoveries', stat: { type: 'integer', value: 2 } };
  return {
    general: {
      matchId: '4667802', matchTimeUTCDate: '2026-06-27T00:00:00.000Z', finished: true,
      homeTeam: { name: 'Uruguay' }, awayTeam: { name: 'Spain', id: 6720 }, leagueName: 'World Cup Grp. H',
    },
    header: { status: { scoreStr: '0 - 1' } },
    content: { playerStats: { 1467236: {
      id: 1467236, name: 'Lamine Yamal', teamId: 6720, teamName: 'Spain',
      stats: [{ stats: { Recoveries } }],
    } } },
  };
}

test('returns a team-first row for a match crossing midnight UTC at a verified venue', () => {
  const html = '<script id="__NEXT_DATA__" type="application/json">' +
    JSON.stringify({ props: { pageProps: report() } }) + '</script>';
  assert.deepEqual(extractRecoveries('4667802', fixture, html, 'America/Mexico_City'), {
    ...fixture, ball_recoveries: 2, url: 'https://www.fotmob.com/match/4667802?player=1467236',
  });
});

const utcFixture = { ...fixture, date: '2026-06-27' };
const read = data => extractRecoveries('4667802', utcFixture, JSON.stringify(data));

test('accepts explicit zero in pageProps but rejects missing, invalid or ambiguous values', () => {
  const data = report();
  const groups = data.content.playerStats[1467236].stats;
  for (const value of [null, undefined, false, -1, 0.1, '0']) {
    groups[0].stats.Recoveries.stat.value = value;
    assert.throws(() => read(data), /Recoveries/);
  }
  groups[0].stats.Recoveries.stat.value = 0;
  assert.equal(read(data).ball_recoveries, 0);
  groups.push(groups[0]);
  assert.throws(() => read(data), /Recoveries/);
  groups.length = 0;
  assert.throws(() => read(data), /Recoveries/);
});

test('fails closed on incomplete reports and identity mismatches', () => {
  for (const change of [
    d => { d.general.finished = false; },
    d => { d.general.matchId = '100'; },
    d => { d.general.homeTeam.name = 'Portugal'; },
    d => { d.general.leagueName = 'World Cup Qualification UEFA'; },
    d => { d.header.status.scoreStr = '1 - 0'; },
    d => { d.content.playerStats[1467236].id = 99; },
    d => { d.content.playerStats[1467236].teamName = 'Uruguay'; },
    d => { d.content.playerStats[1467236].name = 'Another player'; },
  ]) {
    const data = report();
    change(data);
    assert.throws(() => read(data));
  }
  assert.throws(() => extractRecoveries('4667802', fixture, JSON.stringify(report())), /date/);
  assert.throws(() => extractRecoveries(undefined, utcFixture, JSON.stringify(report())), /ID/);
});
