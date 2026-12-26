import assert from 'node:assert/strict';
import test from 'node:test';
import { createClient } from '@supabase/supabase-js';
import { donationReport, reportWindow } from './donation-report.mjs';

const today = new Date('2027-01-02T00:01Z');
const period = reportWindow([], today);

test('inclusive UTC window defaults to 28 days and validates overrides', () => {
  assert.deepEqual(period, { from: '2026-12-06', to: '2027-01-02' });
  assert.equal(reportWindow(['--days', '1'], today).from, period.to);
  for (const invalid of ['0', '366', '-1', '1.5', '3d']) {
    assert.throws(() => reportWindow(['--days', invalid]));
  }
});

function client(fetch) {
  return createClient('https://example.invalid', 'test', { global: { fetch } });
}

test('reads every page in key order, weights CTR by views and isolates support clicks', async () => {
  const rows = [
    { surface: 'matches', action: 'prompt_view', total: 10 },
    { surface: 'matches', action: 'prompt_click', total: 2 },
    { surface: 'matches', action: 'prompt_dismiss', total: 4 },
    { surface: 'support', action: 'support_click', total: 7 },
    { surface: 'matches', action: 'prompt_view', total: '10' },
    { surface: 'passing', action: 'prompt_view', total: 30 },
  ];
  const offsets = [];
  const db = client(async (url, options) => {
    const { pathname, searchParams } = new URL(url);
    assert.equal(options.method, 'GET');
    assert.equal(pathname, '/rest/v1/engagement_daily');
    assert.deepEqual(searchParams.getAll('day'), ['gte.' + period.from, 'lte.' + period.to]);
    assert.equal(searchParams.get('order'), 'day.asc,surface.asc,action.asc');
    assert.equal(searchParams.get('action'), 'in.(prompt_view,prompt_click,prompt_dismiss,support_click)');
    const offset = Number(searchParams.get('offset'));
    offsets.push(offset);
    return Response.json(rows.slice(offset, offset + 2), {
      headers: { 'content-range': `${offset}-${offset + 1}/6` },
    });
  });
  const result = await donationReport(db, period);
  assert.deepEqual(offsets, [0, 2, 4]);
  assert.deepEqual(result.map(row => [row.surface, row['prompt CTR']]), [
    ['matches', '10.00%'], ['passing', '0.00%'], ['support', 'N/A'], ['Overall', '4.00%'],
  ]);
  assert.deepEqual(result.at(-1), {
    surface: 'Overall', views: 50, clicks: 2, dismissals: 4,
    'prompt CTR': '4.00%', 'non-prompt support clicks': 7,
  });
});

test('distinguishes no events from incomplete data', async () => {
  const db = count => client(async () => Response.json([], { headers: { 'content-range': '*/' + count } }));
  const [overall] = await donationReport(db(0), period);
  assert.equal(overall.views, 0);
  assert.equal(overall['prompt CTR'], 'N/A');
  await assert.rejects(donationReport(db(1), period), /Incomplete/);
});
