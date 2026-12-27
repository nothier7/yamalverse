import test from 'node:test';
import assert from 'node:assert/strict';
import archive from './backfills/fotmob-passing-context.json' with { type: 'json' };
import lineBreaks from './backfills/fotmob-line-breaks.json' with { type: 'json' };
import shots from './backfills/fotmob-shot-detail.json' with { type: 'json' };
import possession from './backfills/fotmob-possession.json' with { type: 'json' };

const through = '2026-12-02';
const rows = archive.reports.filter(r => r.date <= through);
const existing = lineBreaks.reports.filter(r => r.date <= through);
const schedule = shots.reports.filter(r => r.date <= through)
  .sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
const byId = new Map(possession.map(r => [r.id, r]));
const ids = records => records.map(r => r.id);
const count = value => Number.isSafeInteger(value) && value >= 0;

test('the two passing archives partition the reviewed fixtures by published line-break coverage', () => {
  assert.equal(archive.provider, 'FotMob');
  assert.equal(archive.player_id, 1467236);
  assert.equal(archive.player_id, shots.player_id);
  assert.equal(archive.player_id, lineBreaks.player_id);
  assert.equal(rows.length, 137);
  assert.equal(existing.length, 71);
  const missing = schedule.filter(r => r.line_breaking_passes == null);
  assert.deepEqual(ids(rows), ids(missing));
  assert.deepEqual(ids(existing), ids(schedule.filter(r => r.line_breaking_passes != null)));
  assert.equal(new Set([...rows, ...existing].map(r => r.url)).size, 208);
  for (const [i, r] of rows.entries()) {
    const source = missing[i];
    const fixture = byId.get(r.id);
    assert.equal(r.date, source.date);
    assert.equal(r.url, source.url);
    assert.equal(r.opponentId, source.opponentId);
    assert.equal(r.url, fixture.url);
    assert.equal(r.date, fixture.date);
    assert.match(r.url, /^https:\/\/www\.fotmob\.com\/match\/[1-9]\d*\?player=1467236$/);
    assert.equal(r.line_breaking_passes, null);
    assert.equal(r.utc, r.date);
  }
});

test('passing fractions require a complete reported pair; missing counts stay distinct from zero', () => {
  const all = [...rows, ...existing];
  const delivery = archive.delivery.filter(r => r.date <= through);
  assert.deepEqual(ids(delivery), ids(schedule));
  const stats = new Map(all.map(r => [r.id, r]));
  for (const r of all) {
    assert.ok(count(r.minutes_played) && r.minutes_played > 0 && r.minutes_played <= 120);
    assert.ok(count(r.passes_completed) && count(r.passes_attempted) && r.passes_completed <= r.passes_attempted);
  }
  for (const r of delivery) {
    const match = stats.get(r.id);
    assert.equal(r.date, match.date);
    assert.equal(match.url, 'https://www.fotmob.com/match/' + r.match_id + '?player=' + archive.player_id);
    assert.equal(byId.get(r.id).url, match.url);
    for (const field of ['long_balls', 'crosses']) {
      const completed = r[field + '_completed'];
      const attempted = r[field + '_attempted'];
      if (completed === null || attempted === null) {
        assert.equal(completed, null);
        assert.equal(attempted, null);
      } else {
        assert.ok(count(completed) && count(attempted) && completed <= attempted, field + ' #' + r.id);
      }
    }
  }

  const sum = (records, key) => records.reduce((n, r) => n + r[key], 0);
  for (const [sample, minutes, complete, attempts] of [[rows, 9630, 3764, 4633], [all, 15550, 6314, 7802]]) {
    assert.equal(sum(sample, 'minutes_played'), minutes);
    assert.equal(sum(sample, 'passes_completed'), complete);
    assert.equal(sum(sample, 'passes_attempted'), attempts);
  }
  for (const [field, coverage, completed, attempted, zeros] of [
    ['long_balls', 150, 172, 329, 41], ['crosses', 184, 137, 602, 86],
  ]) {
    const available = delivery.filter(r => r[field + '_attempted'] !== null);
    assert.equal(available.length, coverage);
    assert.equal(sum(available, field + '_completed'), completed);
    assert.equal(sum(available, field + '_attempted'), attempted);
    assert.equal(available.filter(r => r[field + '_completed'] === 0).length, zeros);
  }
});
