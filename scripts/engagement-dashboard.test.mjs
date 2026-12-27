import assert from 'node:assert/strict';
import test from 'node:test';
import { Script } from 'node:vm';
import { createClient } from '@supabase/supabase-js';
import { dashboardHtml, engagementSnapshot, summarize } from './engagement-dashboard.mjs';

const now = new Date('2027-01-02T00:15Z');
const row = (day, action, total, surface = 'matches') => ({ day, surface, action, total });

function mock(rows, { count = rows.length, offsets = [] } = {}) {
  return createClient('https://test.invalid', 'private-test-key', { global: {
    fetch: async (url, options) => {
      const { searchParams, pathname } = new URL(url);
      assert.equal(options.method, 'GET');
      assert.equal(pathname, '/rest/v1/engagement_daily');
      assert.equal(searchParams.get('select'), 'day,surface,action,total');
      assert.deepEqual(searchParams.getAll('day'), ['gte.2026-07-07', 'lte.2027-01-02']);
      assert.equal(searchParams.get('order'), 'day.asc,surface.asc,action.asc');
      const start = Number(searchParams.get('offset'));
      offsets.push(start);
      const data = rows.slice(start, start + 2);
      const range = data.length ? start + '-' + (start + data.length - 1) : '*';
      return Response.json(data, { headers: { 'content-range': range + '/' + count } });
    },
  } });
}

test('paginates all 180 UTC dates and keeps filters, trend and prior period in sync', async () => {
  const offsets = [];
  const snapshot = await engagementSnapshot(mock([
    row('2026-07-07', 'download', 9),
    row('2026-12-19', 'download', 8),
    row('2026-12-20', 'download', 7),
    row('2026-12-26', 'copy_link', 6),
    row('2026-12-27', 'download', '5'),
    row('2027-01-02', 'download', 4),
    row('2027-01-02', 'download', 3, 'shooting'),
  ], { offsets }), now);
  assert.deepEqual(offsets, [0, 2, 4, 6]);
  assert.equal(summarize(snapshot, 90).previous.sum, 9);
  assert.equal(summarize(snapshot, 28).current.sum, 33);
  assert.equal(summarize(snapshot, 7).current.sum, 12);
  const filtered = summarize(snapshot, 7, 'matches', 'download');
  assert.equal(filtered.current.active, 2);
  assert.deepEqual(filtered.current.counts, [5, 0, 0, 0, 0, 0, 4]);
  assert.deepEqual(filtered.previous.counts, [7, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(filtered.pairs, [{ surface: 'matches', action: 'download', current: 9, previous: 7 }]);
});

test('Studio reports download requests, preview interest and waitlist responses without addresses', async () => {
  const totals = { studio_open: 15, export_png: 7, export_video: 4, creator_preview: 9, waitlist_open: 8, waitlist_accepted: 2 };
  const snapshot = await engagementSnapshot(mock([
    row('2026-12-25', 'waitlist_accepted', 3, 'studio'),
    row('2027-01-01', 'download', 4, 'matches'),
    ...Object.entries(totals).map(([action, total]) => ({
      ...row('2027-01-02', action, total, 'studio'), email: 'hidden@example.org',
    })),
  ]), now);
  const report = summarize(snapshot, 7, 'studio', 'waitlist_accepted');
  assert.deepEqual(report.totals, totals);
  assert.equal(report.current.sum, 2);
  assert.equal(report.previous.sum, 3);
  const html = await dashboardHtml(snapshot);
  for (const label of ['Creator Studio', 'PNG export requests', 'Video export requests', 'Creator previews', 'Waitlist opens', 'Waitlist requests accepted']) {
    assert.ok(html.includes(label), label);
  }
  assert.doesNotMatch(html, /hidden@example.org/);
  await assert.rejects(engagementSnapshot(mock([row('2027-01-01', 'waitlist_accepted', 4)]), now), /Invalid/);
});

test('uses a weighted prompt CTR for the selected feature, separate from ordinary support clicks', async () => {
  const snapshot = await engagementSnapshot(mock([
    row('2027-01-01', 'prompt_view', 20),
    row('2027-01-01', 'prompt_click', 2),
    row('2027-01-01', 'prompt_view', 80, 'passing'),
    row('2027-01-01', 'support_click', 7, 'support'),
  ]), now);
  assert.equal(summarize(snapshot, 28).ctr, 0.02);
  assert.equal(summarize(snapshot, 28, 'matches', 'prompt_click').ctr, 0.1);
  assert.equal(summarize(snapshot, 28, 'passing').ctr, 0);
  assert.equal(summarize(snapshot, 28, 'support').ctr, null);
});

test('sharing opportunities are not slider changes, previews or arrivals', async () => {
  const surface = 'yamal-vs-messi-vs-ronaldo';
  const snapshot = await engagementSnapshot(mock([
    row('2027-01-01', 'finding_view', 4, surface),
    row('2027-01-01', 'finding_open', 1, surface),
    row('2027-01-01', 'compare', 30, surface),
    row('2027-01-01', 'preview', 3, surface),
    row('2027-01-01', 'finding_arrival', 5, 'milestones'),
    row('2027-01-01', 'finding_view', 6, 'milestones'),
  ]), now);
  assert.equal(summarize(snapshot, 28, surface).findingRate, .25);
  assert.equal(summarize(snapshot, 28).findingRate, .1);
  assert.equal(summarize(snapshot, 28, 'milestones').findingRate, 0);
  assert.equal(summarize(snapshot, 28, 'availability').findingRate, null);
});

test('accepts no events but rejects truncated, duplicate, invalid or unexpected counters', async () => {
  const empty = summarize(await engagementSnapshot(mock([]), now), 28);
  assert.equal(empty.current.sum, 0);
  assert.equal(empty.ctr, null);
  assert.deepEqual(empty.pairs, []);
  await assert.rejects(engagementSnapshot(mock([], { count: 1 }), now), /Incomplete/);
  const valid = row('2027-01-02', 'share', 2);
  for (const rows of [
    [valid, valid], [{ ...valid, day: '2027-01-03' }], [{ ...valid, action: 'unexpected' }],
    [{ ...valid, surface: '</script>' }], [{ ...valid, total: 0 }], [{ ...valid, total: true }],
    [valid, row('2027-01-02', 'arrival', Number.MAX_SAFE_INTEGER)],
  ]) await assert.rejects(engagementSnapshot(mock(rows), now), /Invalid/);
});

test('embeds only allowlisted fields and offline resources, with no database connection in the page', async () => {
  const snapshot = await engagementSnapshot(mock([
    { ...row('2027-01-02', 'filter', 92), detail: 'private-detail' },
  ]), now);
  const html = await dashboardHtml(snapshot);
  assert.doesNotMatch(html, /private-detail|test\.invalid|private-test-key|process\.env|https?:\/\/|fetch\(/);
  assert.match(html, /default-src 'none'/);
  assert.match(html, /"action":"filter","total":92/);
  const code = html.match(/<script>([\s\S]+)<\/script>/)[1];
  assert.doesNotThrow(() => new Script(code));
});
