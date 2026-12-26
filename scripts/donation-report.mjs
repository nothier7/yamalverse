import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { createSupabaseServiceClient } from '../src/app/lib/supabaseServer.ts';

const actions = ['prompt_view', 'prompt_click', 'prompt_dismiss', 'support_click'];

export function reportWindow(args, today = new Date()) {
  const { values: { days } } = parseArgs({ args, options: { days: { type: 'string', default: '28' } } });
  if (!/^[1-9]\d{0,2}$/.test(days) || Number(days) > 365) throw new Error('Invalid days');
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - Number(days) + 1);
  return { from: start.toISOString().slice(0, 10), to: today.toISOString().slice(0, 10) };
}

function counters() {
  return Object.fromEntries(actions.map(action => [action, 0]));
}

function reportRow(surface, counts) {
  const { prompt_view: views, prompt_click: clicks } = counts;
  return {
    surface, views, clicks, dismissals: counts.prompt_dismiss,
    'prompt CTR': views ? (100 * clicks / views).toFixed(2) + '%' : 'N/A',
    'non-prompt support clicks': counts.support_click,
  };
}

export async function donationReport(db, { from, to }) {
  const bySurface = new Map();
  const overall = counters();
  let expected;
  for (let offset = 0; ; ) {
    const { data, count, error } = await db.from('engagement_daily')
      .select('surface,action,total', { count: 'exact' })
      .gte('day', from).lte('day', to).in('action', actions)
      .order('day').order('surface').order('action').range(offset, offset + 499);
    if (error || count == null) throw new Error('Cannot read engagement counters');
    expected ??= count;
    if (count !== expected || offset + data.length > count || (!data.length && offset < count)) {
      throw new Error('Incomplete or changing engagement data');
    }
    for (const { surface, action, total } of data) {
      if (!bySurface.has(surface)) bySurface.set(surface, counters());
      const amount = Number(total);
      if (amount <= 0 || !Number.isSafeInteger(amount) || !Number.isSafeInteger(overall[action] + amount)) {
        throw new Error('Invalid engagement counter');
      }
      bySurface.get(surface)[action] += amount;
      overall[action] += amount;
    }
    offset += data.length;
    if (offset === count) break;
  }
  return [...Array.from(bySurface.keys()).sort().map(surface => reportRow(surface, bySurface.get(surface))),
    reportRow('Overall', overall)];
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  let period;
  try {
    period = reportWindow(process.argv.slice(2));
    const rows = await donationReport(createSupabaseServiceClient(), period);
    console.log(`Donation prompt: ${period.from} through ${period.to} UTC (today partial)`);
    console.table(rows);
    console.log('Event counts, not unique visitors or donations. Prompt CTR = prompt clicks / prompt views.');
  } catch {
    console.error(period
      ? 'Report unavailable. Check Supabase service credentials and engagement_daily access, then retry.'
      : 'Usage: npm run report:donations -- [--days 1-365]');
    process.exitCode = 1;
  }
}
