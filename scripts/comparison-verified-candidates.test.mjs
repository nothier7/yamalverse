import assert from 'node:assert/strict';
import test from 'node:test';
import { messiArchive } from '../src/app/lib/messiArchive.ts';
import candidates from './backfills/comparison-verified-candidates.json' with { type: 'json' };

test('the Racing minutes discrepancy has explicit evidence on both sides', () => {
  const [item] = candidates;
  assert.equal(item.status, 'review-only');
  assert.equal(item.player, 'messi');
  assert.equal(item.field, 'minutes');
  const match = messiArchive[item.appearance - 1];
  assert.deepEqual([match.date, match.type, match.opponent, match.goals, match.assists],
    [item.date, item.type, item.opponent, 1, 0]);
  assert.ok([item.archived, item.candidate].includes(match.minutes));
  const hosts = minutes => new Set(item.sources.filter(s => s.minutes === minutes).map(s => new URL(s.url).hostname));
  assert.ok(hosts(item.candidate).size >= 2);
  assert.ok(hosts(item.archived).size >= 1);
});

test('the one-minute alternative reconciles club and combined totals without changing international minutes', () => {
  const [item] = candidates;
  const year = messiArchive.filter(m => m.date.startsWith('2008-'));
  assert.equal(year.length, 48);
  const total = (type, value) => year.filter(m => m.type === type)
    .reduce((sum, m) => sum + (m.date === item.date ? value : m.minutes), 0);
  const club = total('Club', item.candidate);
  const caps = total('International', item.candidate);
  assert.equal(total('Club', item.archived) - club, 1);
  assert.equal(club, item.calendarYear.clubMinutes);
  assert.equal(caps, item.calendarYear.internationalMinutes);
  assert.equal(club + caps, item.calendarYear.minutes);
});
