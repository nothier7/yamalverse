import assert from 'node:assert/strict';
import test from 'node:test';
import archive from './backfills/recoveries-fotmob.json' with { type: 'json' };
import rows from './backfills/uefa-match-stats.json' with { type: 'json' };

const sum = (items, get) => items.reduce((n, item) => n + get(item), 0);
const count = n => Number.isSafeInteger(n) && n >= 0;
const bands = ['short', 'medium', 'long'];

test('each UEFA record identifies a unique senior appearance and a matching report', () => {
  const competitions = new Set(['Champions Lg', 'UEFA Euro', 'UEFA Euro Qualifying', 'UEFA Nations League', 'WCQ']);
  const reviewed = archive.filter(r => competitions.has(r.competition) && r.date <= '2026-12-02');
  const batch = rows.filter(r => r.date <= '2026-12-02');
  assert.equal(batch.length, 62);
  assert.deepEqual(new Set(batch.map(r => r.id)), new Set(reviewed.map(r => r.id)));
  assert.equal(new Set(rows.map(r => r.id)).size, rows.length);
  assert.equal(new Set(rows.map(r => r.url)).size, rows.length);
  for (const r of rows) {
    const fixture = archive.find(f => f.id === r.id);
    for (const key of ['date', 'team', 'competition', 'opponent', 'score']) {
      assert.equal(r[key], fixture[key], '#' + r.id + ' ' + key);
    }
    assert.match(r.url, /^https:\/\/matchstats\.uefa\.com\/v1\/player-statistics\/\d{7}$/);
    if (r.report) {
      const type = { 'Champions Lg': 'UCL', 'UEFA Euro': 'EURO', 'UEFA Nations League': 'UNL' }[r.competition];
      const year = Number(r.date.slice(0, 4)) + Number(type === 'UCL' && r.date.slice(5, 7) >= '07');
      assert.equal(r.report, 'https://www.uefa.com/newsfiles/' + type + '/' + year + '/' + r.url.split('/').at(-1) + '_TPD.pdf');
    }
  }
});

test('UEFA distributions reconcile within their own source and unavailable splits stay absent', () => {
  for (const r of rows) {
    const label = '#' + r.id;
    const checkPair = p => {
      assert.ok(count(p.completed) && count(p.attempted) && p.completed <= p.attempted, label);
      assert.ok(p.completed <= r.passing.completed && p.attempted <= r.passing.attempted, label);
    };
    checkPair(r.passing);
    assert.ok(count(r.passing.received), label);
    if (r.by_length) {
      bands.forEach(k => checkPair(r.by_length[k]));
      for (const stat of ['completed', 'attempted']) {
        assert.equal(sum(bands, k => r.by_length[k][stat]), r.passing[stat], label);
      }
    }
    if (r.touches) {
      checkPair(r.forward);
      checkPair(r.into_box);
      assert.ok(bands.every(k => count(r.received_by_length[k])), label);
      assert.equal(sum(bands, k => r.received_by_length[k]), r.passing.received, label);
      const t = r.touches;
      assert.ok([...Object.values(t), ...Object.values(r.entries)].every(count), label);
      assert.equal(t.defensive + t.middle + t.attacking, t.own_half + t.opposition_half, label);
      assert.ok(t.box <= t.attacking, label);
    }
  }
  const france = rows.find(r => r.id === 191);
  assert.equal(france.by_length, undefined);
  assert.deepEqual(france.passing, { completed: 24, attempted: 31, received: 34 });
  assert.deepEqual(rows.find(r => r.id === 242).by_length.long, { completed: 1, attempted: 4 });
  assert.deepEqual(rows.find(r => r.id === 188).by_length.long, { completed: 0, attempted: 0 });
});

test('coverage and physical data use UEFA metres, not rounded kilometre labels', () => {
  const batch = rows.filter(r => r.date <= '2026-12-02');
  for (const [field, expected] of [['by_length', 45], ['running', 58], ['touches', 46]]) {
    assert.equal(batch.filter(r => r[field]).length, expected);
  }
  const tracked = batch.filter(r => r.running);
  for (const { id, running: r } of tracked) {
    assert.ok(count(r.sprints) && r.top_speed_kmh > 0 && r.top_speed_kmh < 50, '#' + id);
    assert.ok(Number.isFinite(r.distance_m) && r.distance_m > 0 && r.distance_m < 20000, '#' + id);
    for (const d of [r.sprint_m, r.high_intensity_m]) {
      assert.ok(Number.isFinite(d) && d >= 0 && d <= r.distance_m, '#' + id);
    }
  }
  assert.equal(Math.round(sum(tracked, r => r.running.distance_m) * 100), 49010766);
  assert.equal(sum(tracked, r => r.running.sprints), 804);
  const euro = batch.filter(r => r.competition === 'UEFA Euro');
  assert.equal(sum(euro, r => r.running.distance_m), 55344);
  assert.equal(Math.max(...euro.map(r => r.running.top_speed_kmh)), 33.3);
  assert.equal(sum(euro, r => r.passing.received), 219);
});
