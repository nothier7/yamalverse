import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/league-ground-duels.json' with { type: 'json' };
import club from './backfills/club-duels.json' with { type: 'json' };
import shots from './backfills/shot-calibration.json' with { type: 'json' };
import passes from './backfills/365scores-final-third-gaps.json' with { type: 'json' };
import expected from './backfills/365scores-expected-assist-gaps.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const { reports, missing } = evidence;
const reviewed = [...reports, ...missing].sort((a, b) => a.id - b.id);
const links = [...shots.reports, ...passes.reports, ...passes.controls, ...expected.reports];

test('one player review for every league appearance, including the 30 previously linked games', () => {
  assert.equal(evidence.provider, '365Scores');
  assert.deepEqual([evidence.player, evidence.athleteId, evidence.memberId], ['Lamine Yamal', 131182, 67787784]);
  assert.deepEqual([evidence.team, evidence.teamId, evidence.competition, evidence.competitionId],
    ['Barcelona', 132, 'La Liga', 11]);
  const linked = club.reports.filter(game => links.some(link => link.id === game.id));
  assert.equal(linked.length, 30);
  assert.deepEqual(reviewed.map(row => row.id), club.reports.filter(r => r.date <= evidence.through).map(row => row.id));
  assert.equal(new Set(reviewed.map(row => row.gameId)).size, 116);
  for (const row of reviewed) {
    for (const link of links.filter(game => game.id === row.id)) {
      assert.equal(row.gameId, link.gameId);
      assert.equal(row.url, link.url);
      if (link.opponentId !== undefined) assert.equal(row.opponentId, link.opponentId);
    }
    assert.equal(row.url, 'https://webws.365scores.com/web/game/?appTypeId=5&langId=1&timezoneName=UTC&userCountryId=1&gameId=' + row.gameId);
  }
});

test('the lineup matches the league fixture, including Barcelona-first away scores', () => {
  const sheets = [...historic, ...autumn];
  const opponents = new Map();
  for (const row of reviewed) {
    if (opponents.has(row.opponent)) assert.equal(row.opponentId, opponents.get(row.opponent));
    opponents.set(row.opponent, row.opponentId);
    const sheet = sheets.find(game => game.id === row.id);
    const league = club.reports.find(game => game.id === row.id);
    assert.equal(sheet.team, evidence.team);
    assert.equal(sheet.competition, evidence.competition);
    assert.equal(sheet.location, row.venue);
    assert.equal(league.venue, row.venue);
    for (const key of ['date', 'opponent', 'score']) {
      assert.equal(row[key], sheet[key]);
      assert.equal(row[key], league[key]);
    }
  }
});

test('ground fractions retain explicit zero wins and absent aerial stats remain unknown', () => {
  assert.deepEqual(missing.map(r => r.id), [295]);
  for (const key of ['ground_won', 'ground_total', 'aerial_won', 'aerial_total']) assert.equal(missing[0][key], null);
  for (const row of reports) {
    assert.ok(Number.isSafeInteger(row.ground_won) && row.ground_won >= 0);
    assert.ok(Number.isSafeInteger(row.ground_total) && row.ground_total > 0 && row.ground_total >= row.ground_won);
  }
  assert.deepEqual(reports.filter(row => row.ground_won === 0).map(row => row.id), [128]);
  assert.equal(reports.reduce((sum, row) => sum + row.ground_won, 0), 772);
  assert.equal(reports.reduce((sum, row) => sum + row.ground_total, 0), 1421);
  const aerials = reports.filter(row => row.aerial_won !== null || row.aerial_total !== null);
  assert.deepEqual(aerials.map(row => [row.id, row.aerial_won, row.aerial_total]), [
    [128, 0, 1], [132, 0, 1], [137, 0, 1], [139, 0, 1], [141, 1, 1], [147, 1, 1], [157, 0, 1],
    [160, 0, 1], [164, 0, 2], [165, 0, 1], [166, 0, 2], [169, 0, 1], [193, 0, 1], [237, 1, 1],
    [250, 0, 2], [257, 0, 1], [265, 0, 1], [270, 0, 1], [271, 0, 1], [283, 0, 1], [322, 0, 1],
  ]);
});
