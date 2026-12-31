import assert from 'node:assert/strict';
import test from 'node:test';
import cups from './backfills/domestic-cup-duels.json' with { type: 'json' };
import recovery from './backfills/recoveries-fotmob.json' with { type: 'json' };
import sheets from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import club from './backfills/club-duels.json' with { type: 'json' };
import appearances from './backfills/appearance-evidence-98.json' with { type: 'json' };
import progression from './backfills/progression-evidence-98.json' with { type: 'json' };

const { reports, pressReports } = cups;
const ids = rows => rows.map(r => r.id);

test('domestic cup reports cover all Barcelona cup fixtures in archive order', () => {
  assert.equal(cups.player, 'Lamine Yamal');
  assert.equal(cups.team, 'Barcelona');
  const scope = recovery.filter(m => m.team === cups.team && m.date <= cups.through
    && ['Copa del Rey', 'Supercopa de Espana'].includes(m.competition));
  assert.deepEqual(ids(scope), [158, 159, 161, 217, 218, 219, 225, 229, 238, 245, 276, 279, 280, 281, 286, 288, 292]);
  assert.deepEqual(ids(reports), ids(scope));
  assert.deepEqual(ids(pressReports), [280, 288, 292]);
  for (const row of [...reports, ...pressReports]) {
    for (const source of [scope, sheets]) {
      const matches = source.filter(m => m.id === row.id);
      assert.equal(matches.length, 1);
      const [fixture] = matches;
      assert.equal(fixture.team, cups.team);
      for (const key of ['date', 'competition', 'opponent', 'score']) assert.equal(row[key], fixture[key]);
      if (source === sheets) assert.equal(row.venue, fixture.location);
    }
    assert.ok(Number.isSafeInteger(row.ground_won) && row.ground_won >= 0);
    assert.ok(row.ground_total === null || (Number.isSafeInteger(row.ground_total) && row.ground_total >= row.ground_won));
  }
});

test('365Scores lineup counts retain explicit aerial losses and omitted splits', () => {
  assert.equal(cups.provider, '365Scores');
  assert.deepEqual([cups.athleteId, cups.memberId], [131182, 67787784]);
  assert.equal(new Set(reports.map(r => r.gameId)).size, reports.length);
  for (const row of reports) {
    assert.equal(row.url, 'https://webws.365scores.com/web/game/?appTypeId=5&langId=1&timezoneName=UTC&userCountryId=1&gameId=' + row.gameId);
    assert.ok(row.ground_total > 0);
    const attempts = new Map([[161, 2], [229, 1], [288, 1]]).get(row.id);
    assert.deepEqual([row.aerial_won, row.aerial_total], attempts ? [0, attempts] : [null, null]);
  }
  assert.equal(reports.reduce((sum, r) => sum + r.ground_won, 0), 130);
  assert.equal(reports.reduce((sum, r) => sum + r.ground_total, 0), 241);
});

test('three earlier sources corroborate ground duels without filling absent 365Scores aerial counts', () => {
  const osasuna = appearances.reports.find(r => r.id === 158).fotmob.ground_duels_won;
  const ground = row => [row.ground_won, row.ground_total];
  const controls = [
    [158, [osasuna.value, osasuna.total]],
    [219, ground(club.quotedGroundDuels.find(r => r.id === 219))],
    [276, ground(progression.reports.find(r => r.id === 276))],
  ];
  for (const [id, counts] of controls) {
    const row = reports.find(r => r.id === id);
    assert.deepEqual(ground(row), counts);
    assert.deepEqual([row.aerial_won, row.aerial_total], [null, null]);
  }
});

test('publisher-specific ordering and missing counts are preserved', () => {
  const [final, firstLeg] = pressReports;
  for (const row of pressReports) assert.deepEqual([row.aerial_won, row.aerial_total], [null, null]);
  assert.equal(final.publisher, 'Camel Live');
  assert.equal(new URL(final.url).hostname, 'www.camel1.to');
  assert.equal(final.quote, 'Ground Duels (Attempted/Won) | 21/12');
  assert.equal(final.quote, `Ground Duels (Attempted/Won) | ${final.ground_total}/${final.ground_won}`);
  assert.equal(final.aerial_quote, 'Aerial Duels | None');
  assert.equal(firstLeg.publisher, 'GOAL');
  assert.equal(new URL(firstLeg.url).hostname, 'www.goal.com');
  assert.equal(firstLeg.quote, 'winning 13 ground duels');
  assert.equal(firstLeg.ground_won, 13);
  assert.equal(firstLeg.ground_total, null);
  assert.equal(reports.find(r => r.id === firstLeg.id).ground_total, 20);
  assert.equal(firstLeg.aerial_quote, null);
});

test('the Barcelona 3–0 return leg keeps the two publishers’ different denominators separate', () => {
  const row = pressReports.find(r => r.id === 292);
  const lineup = reports.find(r => r.id === row.id);
  assert.deepEqual([lineup.ground_won, lineup.ground_total], [14, 23]);
  assert.equal(row.date, '2026-03-03');
  assert.equal(row.score, '3-0');
  assert.deepEqual([row.ground_won, row.ground_total], [14, 24]);
  assert.equal(row.publisher, 'Zhibo8');
  assert.match(row.url, /^https:\/\/news\.zhibo8\.com\/zuqiu\/2026-03-04\//);
  assert.equal(row.quote, `地面对抗${row.ground_total}\n地面对抗成功${row.ground_won}`);
  assert.equal(row.corroboration.quote, 'Ground duels won 14/24');
  assert.equal(row.corroboration.quote, `Ground duels won ${row.ground_won}/${row.ground_total}`);
  assert.equal(new URL(row.corroboration.url).hostname, 'www.youtube.com');
  assert.equal(row.aerial_quote, null);
});
