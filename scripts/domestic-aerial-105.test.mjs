import assert from 'node:assert/strict';
import test from 'node:test';
import supplement from './backfills/domestic-aerial-105.json' with { type: 'json' };
import cups from './backfills/domestic-cup-duels.json' with { type: 'json' };
import recovery from './backfills/recoveries-fotmob.json' with { type: 'json' };
import sheets from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import appearances from './backfills/appearance-evidence-98.json' with { type: 'json' };
import progression from './backfills/progression-evidence-98.json' with { type: 'json' };

const { reports } = supplement;
const ids = rows => rows.map(row => row.id);
const scope = recovery.filter(row => row.team === 'Barcelona' && row.date <= supplement.through
  && ['Copa del Rey', 'Supercopa de Espana'].includes(row.competition));

test('only uncovered domestic cup aerial splits are added, in archive order', () => {
  assert.equal(scope.length, 17);
  assert.deepEqual(ids(cups.reports), ids(scope));
  const known = new Set([
    ...ids(cups.reports.filter(row => row.aerial_total !== null)),
    ...ids(appearances.reports.filter(row => row.fotmob.aerials_won?.total != null)),
    ...ids(progression.reports.filter(row => row.aerial_total != null)),
  ]);
  assert.deepEqual(ids(scope.filter(row => known.has(row.id))), [158, 161, 229, 276, 288]);
  assert.deepEqual(ids(reports), ids(scope.filter(row => !known.has(row.id))));
  assert.equal(new Set(reports.map(row => row.url)).size, 12);
});

test('each linked FotMob report identifies the archived player and fixture', () => {
  assert.equal(supplement.provider, 'FotMob');
  assert.equal(supplement.player, 'Lamine Yamal');
  assert.equal(supplement.player_id, 1467236);
  for (const row of reports) {
    assert.match(row.url, /^https:\/\/www\.fotmob\.com\/match\/[1-9]\d*\?player=1467236$/);
    for (const source of [scope, sheets]) {
      const matches = source.filter(m => m.id === row.id);
      assert.equal(matches.length, 1);
      const [fixture] = matches;
      assert.equal(fixture.team, supplement.team);
      for (const key of ['date', 'competition', 'opponent', 'score']) assert.equal(row[key], fixture[key]);
      if (source === scope) assert.equal(row.url, fixture.url);
    }
  }
});

test('explicit FotMob zero attempts are distinct from omitted 365Scores rows', () => {
  for (const row of reports) {
    const lineup = cups.reports.find(entry => entry.id === row.id);
    assert.deepEqual([row.aerial_won, row.aerial_total], [0, 0]);
    assert.deepEqual([lineup.aerial_won, lineup.aerial_total], [null, null]);
    assert.deepEqual([row.ground_won, row.ground_total], [lineup.ground_won, lineup.ground_total]);
  }
  const ground = rows => rows.find(row => row.id === 292).ground_total;
  assert.equal(ground(reports), 23);
  assert.equal(ground(cups.pressReports), 24);
});
