import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/goal-context.json' with { type: 'json' };
import detail from './backfills/fotmob-shot-detail.json' with { type: 'json' };
import archive from './backfills/fotmob-shot-events.json' with { type: 'json' };

const through = '2026-12-02';
const matches = detail.reports.filter(row => row.date <= through)
  .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
const byMatch = new Map(archive.reports.map(row => [row.id, row]));
const reports = evidence.reports.filter(row => row.date <= through);

test('goal context is an exact chronological join to unnamed events, not a second assist feed', () => {
  assert.equal(evidence.player_id, 1467236);
  assert.equal(evidence.player_id, detail.player_id);
  assert.equal(evidence.player_id, archive.player_id);
  assert.equal(matches.length, 208);
  const events = matches.flatMap(match => match.goals.toSorted((a, b) =>
    a.time - b.time || (a.added ?? 0) - (b.added ?? 0) || a.eventId - b.eventId)
    .map(goal => ({ match, goal })));
  assert.equal(events.length, 75);
  const missing = events.filter(({ goal }) => goal.assistPlayerId === null);
  assert.equal(missing.length, 21);
  assert.equal(reports.length, missing.length);
  assert.equal(new Set(reports.map(row => row.eventId)).size, missing.length);
  for (const [i, row] of reports.entries()) {
    const { match, goal } = missing[i];
    const source = byMatch.get(match.id);
    assert.equal(goal.assistName, null);
    assert.equal(source.date, match.date);
    assert.equal(source.url, match.url);
    assert.deepEqual([row.id, row.date, row.eventId, row.shotId], [match.id, match.date, goal.eventId, goal.shotId]);
    const shot = source.shots.find(s => s.id === row.shotId);
    assert.equal(shot.eventType, 'Goal');
    assert.equal(shot.min, goal.time);
    assert.equal(shot.minAdded ?? 0, goal.added ?? 0);
    assert.equal(shot.situation, row.situation);
    const fields = ['id', 'date', 'eventId', 'shotId', 'situation', 'context', 'note', 'sources', 'disputed'];
    assert.ok(Object.keys(row).every(key => fields.includes(key)));
    assert.ok(row.sources.length && new Set(row.sources).size === row.sources.length);
    for (const link of row.sources) {
      const url = new URL(link);
      assert.equal(url.protocol, 'https:');
      assert.notEqual(url.hostname, 'www.fotmob.com');
      assert.notEqual(url.pathname, '/');
    }
  }
});

test('direct free kicks remain distinct from second balls and disputed credits stay separate', () => {
  const ids = context => reports.filter(row => row.context === context).map(row => row.id);
  assert.deepEqual(ids('penalty'), [253, 257, 263, 273, 294, 297, 306, 323]);
  assert.deepEqual(ids('direct-free-kick'), [319]);
  assert.deepEqual(ids('ball-recovery'), [165, 199, 326]);
  for (const row of reports) {
    assert.equal(row.context === 'penalty', row.situation === 'Penalty');
    assert.equal(row.context === 'direct-free-kick', row.situation === 'FreeKick');
    assert.equal(row.context.startsWith('set-piece-'), row.situation === 'SetPiece');
    if (row.context !== 'penalty') assert.ok(row.note?.trim());
  }
  assert.deepEqual(reports.filter(row => row.disputed === true).map(r => r.id), [191, 232, 267]);
  for (const id of [191, 232]) {
    assert.ok(reports.find(r => r.id === id).sources.some(url => url.startsWith('https://www.laliga.com/')));
  }
  const disputed = reports.find(row => row.id === 267);
  assert.ok(disputed.sources.some(url => url.includes('/es/noticias/4399120/')));
  assert.ok(disputed.sources.some(url => url.includes('/news/4399120/')));
  assert.ok(disputed.sources.some(url => url.includes('fcbarcelonanoticias.com/')));
});
