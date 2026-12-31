import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/european-duels.json' with { type: 'json' };
import archive from './backfills/recoveries-fotmob.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };
import previous from './backfills/appearance-evidence-98.json' with { type: 'json' };
import club from './backfills/club-duels.json' with { type: 'json' };
import lineups from './backfills/365scores-final-third-gaps.json' with { type: 'json' };

const { reports } = evidence;
const ids = rows => rows.map(row => row.id);

test('Champions League split review accounts for every appearance once', () => {
  const games = archive.filter(row => row.team === 'Barcelona' && row.competition === 'Champions Lg' &&
    row.date <= evidence.through);
  assert.equal(games.length, 37);
  assert.deepEqual(ids(reports), ids(games).sort((a, b) => a - b));
});

test('Porto is a matching control; the Dortmund denominator remains provider-specific', () => {
  const porto = reports.find(row => row.id === 151);
  const link = previous.reports.find(row => row.id === 151)['365scores'];
  assert.equal(porto.url, link.url);
  assert.equal(porto.ground_won + '/' + porto.ground_total, link.groundDuelsWon.split(' ')[0]);
  const dortmund = reports.find(row => row.id === 242);
  const quoted = club.quotedGroundDuels.find(row => row.id === 242);
  assert.deepEqual([dortmund.ground_won, dortmund.ground_total], [3, 11]);
  assert.deepEqual([quoted.ground_won, quoted.ground_total], [3, 12]);
});

test('365Scores reports match the player, competition, team sheets and prior game links', () => {
  assert.equal(evidence.provider, '365Scores');
  assert.deepEqual([evidence.player, evidence.athleteId, evidence.memberId], ['Lamine Yamal', 131182, 67787784]);
  assert.deepEqual([evidence.team, evidence.teamId, evidence.competition, evidence.competitionId],
    ['Barcelona', 132, 'Champions Lg', 572]);
  assert.equal(new Set(reports.map(row => row.gameId)).size, reports.length);
  const sheets = [...historic, ...autumn];
  const known = [...lineups.reports, ...lineups.controls];
  for (const row of reports) {
    for (const source of [archive, sheets]) {
      const matches = source.filter(game => game.id === row.id);
      assert.equal(matches.length, 1);
      const [game] = matches;
      assert.equal(game.team, evidence.team);
      assert.equal(game.competition, evidence.competition);
      for (const field of ['date', 'opponent', 'score']) assert.equal(row[field], game[field]);
    }
    const link = known.find(game => game.id === row.id);
    if (link) assert.equal(row.gameId, link.gameId);
    assert.equal(row.url, 'https://webws.365scores.com/web/game/?appTypeId=5&langId=1&timezoneName=UTC&userCountryId=1&gameId=' + row.gameId);
  }
});

test('all ground counts are explicit and omitted aerial counts remain unknown', () => {
  const aerials = reports.filter(row => row.aerial_won !== null || row.aerial_total !== null);
  assert.deepEqual(aerials.map(r => [r.id, r.aerial_won, r.aerial_total]),
    [[154, 0, 1], [167, 1, 4], [170, 0, 1], [223, 1, 1], [336, 1, 1]]);
  for (const row of reports) {
    assert.ok(Number.isSafeInteger(row.ground_won) && row.ground_won >= 0);
    assert.ok(Number.isSafeInteger(row.ground_total) && row.ground_total >= row.ground_won);
  }
  assert.equal(reports.reduce((n, r) => n + r.ground_won, 0), 260);
  assert.equal(reports.reduce((n, r) => n + r.ground_total, 0), 475);
});
