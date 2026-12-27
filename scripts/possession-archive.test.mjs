import assert from 'node:assert/strict';
import test from 'node:test';
import partners from './backfills/uefa-pass-partners.json' with { type: 'json' };
import uefa from './backfills/uefa-match-stats.json' with { type: 'json' };
import possession from './backfills/fotmob-possession.json' with { type: 'json' };
import fotmob from './backfills/recoveries-fotmob.json' with { type: 'json' };

const through = '2026-12-02';
// The original reports follow database IDs, not necessarily fixture dates.
const reviewedIds = rows => rows.filter(row => row.date <= through).map(row => row.id).sort((a, b) => a - b);
const count = n => Number.isSafeInteger(n) && n >= 0;

test('UEFA partners account for every completed pass and reception, including historical IDs', () => {
  assert.deepEqual(reviewedIds(partners.matches), reviewedIds(uefa));
  const fixtures = new Map(uefa.map(match => [match.id, match]));
  for (const match of partners.matches) {
    const fixture = fixtures.get(match.id);
    assert.equal(match.date, fixture.date);
    assert.equal(match.url, fixture.url);
    assert.equal(match.team_id, fixture.team === 'Barcelona' ? '50080' : '122');
    assert.equal(match.lineup, 'https://match.uefa.com/v5/matches/' + match.url.split('/').at(-1) + '/lineups');
    for (const [distribution, expected] of [
      [match.passing_distribution_performed, fixture.passing.completed],
      [match.passing_distribution_received, fixture.passing.received],
    ]) {
      let total = 0;
      const seen = new Set();
      for (const [id, passes] of Object.entries(distribution)) {
        const alias = partners.aliases[id];
        if (alias) assert.ok(alias.matches.includes(match.id));
        const teammate = alias?.player_id ?? id;
        assert.notEqual(teammate, partners.player_id);
        assert.ok(partners.players[teammate] && !seen.has(teammate));
        seen.add(teammate);
        assert.ok(count(passes) && passes > 0);
        total += passes;
      }
      assert.equal(total, expected, 'UEFA match #' + match.id);
    }
  }
});

test('FotMob possession matches reviewed player reports and omitted values stay unknown', () => {
  assert.deepEqual(reviewedIds(possession), reviewedIds(fotmob));
  const fixtures = new Map(fotmob.map(match => [match.id, match]));
  for (const row of possession) {
    for (const field of ['date', 'team', 'opponent', 'competition', 'score', 'url']) {
      assert.equal(row[field], fixtures.get(row.id)[field], 'FotMob match #' + row.id);
    }
    assert.ok([row.touches, row.touches_opp_box, row.dispossessed, row.dribbled_past].every(count));
    assert.ok(row.touches_opp_box <= row.touches);
    for (const n of [row.passes_into_final_third, row.ShotsOnTarget]) assert.ok(n === null || count(n));
    const xgot = row.expected_goals_on_target_variant;
    if (xgot !== null) assert.ok(Number.isFinite(xgot) && xgot >= 0 && count(row.ShotsOnTarget) && xgot <= row.ShotsOnTarget);
  }
  const archive = possession.filter(row => row.date <= through);
  assert.equal(archive.filter(row => row.passes_into_final_third !== null).length, 181);
  assert.equal(archive.filter(row => row.expected_goals_on_target_variant !== null).length, 133);
  const league = archive.filter(row => row.competition === 'La Liga' && row.date >= '2026-08-01');
  assert.equal(league.length, 15);
  assert.equal(league.reduce((sum, row) => sum + row.touches_opp_box, 0), 152);
});
