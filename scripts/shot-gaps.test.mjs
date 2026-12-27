import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/shot-gaps.json' with { type: 'json' };
import sheets from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import shots from './backfills/fotmob-shot-events.json' with { type: 'json' };
import detail from './backfills/fotmob-shot-detail.json' with { type: 'json' };

const { reports } = archive;
const events = reports.flatMap(r => r.shots);

test('each supplemental report resolves to exactly one reviewed fixture without a shot map', () => {
  const gaps = shots.reports.filter(g => g.shots === null && g.date <= '2026-12-02');
  assert.deepEqual(reports.map(r => r.id), gaps.map(g => g.id));
  assert.equal(new Set(reports.map(r => r.url)).size, 9);
  for (const r of reports) {
    const sheet = sheets.find(g => g.id === r.id);
    const match = gaps.find(g => g.id === r.id);
    for (const key of ['date', 'team', 'opponent', 'score']) {
      assert.equal(r[key], sheet[key]);
      assert.equal(r[key], match[key]);
    }
    const d = detail.reports.find(g => g.id === r.id);
    const count = result => r.shots.filter(s => s.result === result).length;
    assert.equal(r.shots.length, match.total_shots);
    assert.equal(count('goal') + count('saved'), match.ShotsOnTarget);
    assert.equal(count('miss') + count('post'), d.ShotsOffTarget);
    if (d.blocked_shots != null) assert.equal(count('blocked'), d.blocked_shots);
    if (d.shots_woodwork != null) assert.equal(count('post'), d.shots_woodwork);
    assert.equal(count('goal'), match.goals);
    assert.deepEqual(r.shots.filter(s => s.result === 'goal').map(s => [s.minute, s.added ?? null]),
      d.goals.map(g => [g.time, g.added]));
    if (match.ShotsOnTarget > 0) assert.ok(r.opposingStarter.name);
  }
});

test('ESPN coordinates are raw play values and LaLiga descriptions never become points', () => {
  const ids = new Set();
  for (const r of reports) {
    const minutes = r.shots.map(s => s.minute);
    assert.deepEqual(minutes, minutes.toSorted((a, b) => a - b));
    for (const s of r.shots) {
      assert.equal(s.part, 'left');
      assert.ok(['centre-box', 'right-box', 'outside-box'].includes(s.origin));
      assert.ok(!('x' in s || 'y' in s || 'expectedGoals' in s));
      if (r.provider === 'ESPN') {
        assert.equal(r.url, sheets.find(g => g.id === r.id).url);
        assert.match(s.playId, /^\d+$/);
        ids.add(s.playId);
        for (const pos of [s.fieldPositionX, s.fieldPositionY]) assert.ok(Number.isFinite(pos) && pos > 0 && pos < 1);
      } else {
        assert.equal(r.provider, 'LaLiga');
        assert.equal(r.matchId, ({ 217: 95267, 218: 95269 })[r.id]);
        assert.equal(new URL(r.url).origin, 'https://www.laliga.com');
        assert.equal(s.result, ({ 1: 'blocked', 2: 'saved', 8: 'goal', 10: 'miss' })[s.commentKind]);
        assert.ok(!('fieldPositionX' in s || 'fieldPositionY' in s || 'playId' in s));
      }
    }
  }
  assert.equal(ids.size, 10);
  assert.equal(events.length, 16);
  assert.deepEqual(['goal', 'saved', 'blocked', 'post', 'miss'].map(outcome =>
    events.filter(s => s.result === outcome).length), [3, 3, 2, 1, 7]);
});
