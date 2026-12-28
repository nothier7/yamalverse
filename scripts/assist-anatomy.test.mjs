import assert from 'node:assert/strict';
import test from 'node:test';
import assists from './backfills/assist-recipients.json' with { type: 'json' };
import goals from './backfills/recipient-goal-maps.json' with { type: 'json' };
import review from './backfills/assist-anatomy.json' with { type: 'json' };
import { describeAssist, verifyObservation } from './collect-assist-anatomy.mjs';

const events = review.events;

test('all 73 deliveries join to exactly one existing goal, in either order', () => {
  assert.equal(review.through, assists.through);
  assert.equal(review.through, goals.through);
  assert.equal(events.length, 73);
  assert.equal(new Set(events.map(e => e.link)).size, 73);
  assert.deepEqual(events.map(e => e.link), assists.reports.flatMap(r => r.goals.map(g => 'goal:' + g.eventId)));
  const byId = new Map(goals.reports.map(m => [m.id, m]));
  for (const reversed of [false, true]) {
    const samples = reversed ? events.toReversed() : events;
    for (const event of samples) {
      const fixture = assists.reports.find(r => r.id === event.id);
      const map = byId.get(event.id);
      const hits = (map.shots ?? map.chart).filter(s => s.link === event.link);
      assert.equal(hits.length, 1);
      assert.equal(hits[0].eventType ?? hits[0].result, 'Goal');
      assert.equal(fixture.goals.filter(g => event.link === 'goal:' + g.eventId).length, 1);
      assert.equal(event.espnUrl, 'https://www.espn.com/soccer/commentary/_/gameId/' +
        new URL(fixture.url).searchParams.get('event'));
      if (event.delivery === null) {
        assert.equal(event.url, null);
        assert.equal(event.source, null);
      } else if (event.source === 'ESPN') {
        assert.equal(event.url, event.espnUrl);
        assert.ok(['cross', 'through'].includes(event.delivery));
      } else {
        assert.ok(event.source && event.note);
        assert.equal(new URL(event.url).protocol, 'https:');
        assert.notEqual(event.url, event.espnUrl);
      }
    }
  }
});

test('phase, delivery, and attribution remain separate even on multi-assist days', () => {
  const counts = key => Object.fromEntries(Object.entries(Object.groupBy(events, e => e[key]))
    .map(([k, rows]) => [k, rows.length]));
  assert.deepEqual(counts('delivery'), { cross: 26, through: 21, cutback: 8, other: 17, null: 1 });
  assert.deepEqual(events.filter(e => e.delivery === null).map(e => [e.id, e.link]), [[263, 'goal:46199095']]);
  assert.equal(events.find(e => e.id === 228).delivery, 'other');
  assert.deepEqual(counts('phase'), { corner: 12, counter: 16, 'set-piece': 1, open: 3, null: 41 });
  assert.equal(counts('source').ESPN, 31);
  assert.deepEqual(events.filter(e => e.phase === 'open').map(e => [e.id, e.delivery]),
    [[173, 'other'], [185, 'cross'], [185, 'cross']]);
  assert.deepEqual(events.filter(e => e.id === 259).map(e => [e.delivery, e.phase]),
    [['cutback', 'counter'], ['other', 'counter']]);
  assert.deepEqual(events.filter(e => [290, 331].includes(e.id) && e.phase === 'corner').map(e => e.delivery),
    ['other', 'cross']);
  assert.deepEqual(events.filter(e => e.id === 319).map(e => e.delivery), ['other', 'cross']);
  assert.deepEqual(events.filter(e => e.id === 324).map(e => e.source), ['Onda Cero', 'La Vanguardia']);
  assert.deepEqual(events.filter(e => e.id === 331).map(e => [e.delivery, e.phase]),
    [['cross', 'corner'], ['cutback', null]]);
  assert.deepEqual(events.filter(e => e.id === 245).map(e => [e.delivery, e.phase]),
    [['cutback', 'counter'], ['through', 'counter']]);
  assert.deepEqual(events.filter(e => e.id === 321).map(e => e.delivery), ['cross', 'cross']);
  assert.equal(events.find(e => e.id === 338).delivery, 'through');
  assert.equal(events.find(e => e.id === 232).delivery, 'other');
});

test('only explicit assist clauses can assign ESPN pass type or phase', () => {
  const parse = suffix => describeAssist('Finish to the bottom corner. Assisted by Lamine Yamal' + suffix);
  assert.deepEqual(parse('.'), { delivery: null, phase: null });
  assert.deepEqual(parse(' following a corner.'), { delivery: null, phase: 'corner' });
  assert.deepEqual(parse(' with a cross   following a set piece situation.'), { delivery: 'cross', phase: 'set-piece' });
  assert.deepEqual(parse(' with a through ball following a fast break.'), { delivery: 'through', phase: 'counter' });
  assert.throws(() => describeAssist('Cross by Lamine Yamal. Assisted by someone else.'));
  const [event] = events;
  verifyObservation(event, event);
  for (const change of [{ id: 100 }, { link: 'goal:1' }, { espnUrl: null }, { delivery: null }, { phase: null }]) {
    assert.throws(() => verifyObservation({ ...event, ...change }, event));
  }
});
