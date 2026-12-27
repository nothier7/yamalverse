import assert from 'node:assert/strict';
import test from 'node:test';
import fixtures from './backfills/uefa-match-stats.json' with { type: 'json' };
import defending from './backfills/uefa-defending.json' with { type: 'json' };

const byId = new Map(fixtures.map(f => [f.id, f]));
const sum = values => values.reduce((a, b) => a + b, 0);
const count = x => Number.isSafeInteger(x) && x >= 0;
const historical = defending.filter(r => byId.get(r.id)?.date <= '2026-12-02');

// UEFA FAME recovered_ball, lost_balls and blocked (defensive blocks, not attempts_blocked).
// These are not replacements for FotMob ball_recoveries or FBref blocks.
test('UEFA defensive reports match each dated player and team once', () => {
  assert.equal(historical.length, 62);
  assert.equal(new Set(defending.map(r => r.id)).size, defending.length);
  let date = '';
  for (const row of defending) {
    const f = byId.get(row.id);
    assert.ok(f && f.date >= date);
    date = f.date;
    assert.equal(row.url, f.url);
    assert.equal(row.player_id, '250176450');
    assert.equal(row.team_id, { Spain: '122', Barcelona: '50080' }[f.team]);
    const { recoveries, losses, tackles, clearances, blocks, fouls_committed: fouls } = row;
    assert.ok([recoveries.total, losses.total, tackles.total, clearances.attempted, blocks, fouls.total].every(count));
    if (!f.touches) {
      for (const item of [recoveries, losses, tackles, clearances, fouls]) assert.equal(Object.keys(item).length, 1);
      continue;
    }
    assert.ok([tackles.won, tackles.lost, clearances.completed, clearances.unsuccessful, fouls.defensive_third].every(count));
    assert.equal(tackles.won + tackles.lost, tackles.total);
    assert.equal(clearances.completed + clearances.unsuccessful, clearances.attempted);
    assert.ok(fouls.defensive_third <= fouls.own_half);
    for (const split of [recoveries, losses, fouls]) {
      assert.ok(count(split.own_half) && count(split.opposition_half));
      assert.equal(split.own_half + split.opposition_half, split.total);
    }
  }
});

// recovery_heatmap and lost_ball_heatmap retain UEFA's 18-cell sequence, not
// tracking coordinates. Empty cells inside a populated grid mean no event;
// an absent or empty heatmap is omitted, even when its explicit total is zero.
test('each populated grid reconciles with the independent half counts', () => {
  for (const key of ['recoveries', 'losses']) {
    const full = historical.map(r => r[key]).filter(s => s.own_half !== undefined);
    assert.equal(full.length, 46);
    assert.equal(full.filter(s => s.zones).length, key === 'recoveries' ? 38 : 46);
    for (const { zones, total, own_half, opposition_half } of full) {
      if (total === 0) {
        assert.equal(zones, undefined);
        continue;
      }
      assert.equal(zones.length, 18);
      assert.ok(zones.every(count));
      assert.equal(sum(zones.filter((_, i) => i % 6 < 3)), own_half);
      assert.equal(sum(zones.filter((_, i) => i % 6 >= 3)), opposition_half);
    }
  }
});

// compstats.uefa.com/v1/player-statistics?competitionId=3&seasonYear=2024&phase=TOURNAMENT&playerId=250176450&stats=matches_appearance,recovered_ball,lost_balls,tackles,clearance_attempted,blocked,fouls_committed
// IDs: Champions Lg 1, EURO 3, Nations League 2014, WCQ 17. Use QUALIFYING for both qualifiers.
test('all nine UEFA campaign summaries match the 62 individual reports', () => {
  for (const [competition, year, ...expected] of [
    ['UEFA Euro Qualifying', 2024, 4, 3, 21, 1, 0, 0, 2],
    ['Champions Lg', 2024, 10, 22, 65, 7, 1, 0, 8],
    ['UEFA Euro', 2024, 7, 13, 42, 10, 1, 0, 7],
    ['Champions Lg', 2025, 13, 19, 119, 10, 2, 0, 10],
    ['UEFA Nations League', 2025, 7, 22, 52, 4, 0, 0, 5],
    ['WCQ', 2026, 2, 8, 17, 2, 1, 0, 1],
    ['Champions Lg', 2026, 10, 24, 112, 7, 2, 0, 4],
    ['Champions Lg', 2027, 4, 8, 48, 7, 0, 0, 6],
    ['UEFA Nations League', 2027, 5, 4, 56, 1, 2, 0, 0],
  ]) {
    const sample = historical.filter(r => {
      const f = byId.get(r.id);
      if (f.competition !== competition) return false;
      if (competition === 'UEFA Euro') return f.date.startsWith(year + '-');
      return f.date >= (year - 1) + '-07-01' && f.date <= year + '-06-30';
    });
    assert.deepEqual([sample.length, sum(sample.map(r => r.recoveries.total)), sum(sample.map(r => r.losses.total)),
      sum(sample.map(r => r.tackles.total)), sum(sample.map(r => r.clearances.attempted)),
      sum(sample.map(r => r.blocks)), sum(sample.map(r => r.fouls_committed.total))], expected, competition + ' ' + year);
  }
});
