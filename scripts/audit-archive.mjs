import { createClient } from '@supabase/supabase-js';
import { archiveHealth } from '../src/app/lib/archiveHealth.ts';
import { ratingSource } from '../src/app/lib/ratingSource.mjs';
import { readMatchAdvancedStats } from '../src/app/lib/matchAdvancedStats.ts';
import { readdirSync, readFileSync } from 'node:fs';

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
const rows = [];
for (let start = 0; ; start += 500) {
  const { data, count, error } = await db.from('yamal_matches').select('*', { count: 'exact' }).order('id').range(start, start + 499);
  if (error) throw new Error(error.message);
  rows.push(...data);
  if (rows.length === count && count > 0) break;
  if (data.length < 500 || rows.length > count) throw new Error('Archive missing or changed during pagination');
}
const { latest, issues, ...coverage } = archiveHealth(rows);
const byId = new Map(rows.map(r => [r.id, r]));
const directory = new URL('./backfills/', import.meta.url);
const unavailable = new Set();
for (const name of readdirSync(directory).filter(name => /^(sofascore-ratings|advanced)-.*\.json$/.test(name))) {
  for (const evidence of JSON.parse(readFileSync(new URL(name, directory), 'utf8'))) {
    const { id, rating, score } = evidence;
    const current = byId.get(id);
    if (!current || ['date','team','opponent','competition'].some(k => current[k] !== evidence[k])
      || current.result_score?.replace('–', '-') !== score) {
      issues.push({ id, reason: 'Fixture differs from ' + name });
    } else if (name.startsWith('advanced-')) {
      const expected = readMatchAdvancedStats(evidence.stats, evidence.source);
      if (expected.kind !== 'recorded' || Object.entries(expected.stats).some(([key, value]) =>
        value !== null && current[key] !== value)) {
        issues.push({ id, reason: 'Advanced stats differ from ' + name });
      }
    } else if (!ratingSource(evidence.source, evidence.provider)) {
      issues.push({ id, reason: 'Check rating source in ' + name });
    } else if (rating === undefined && evidence.reason) {
      unavailable.add(id);
    } else if (current.rating === null || Number(current.rating) !== rating) {
      issues.push({ id, reason: 'Rating differs from ' + name });
    }
  }
}
for (const row of rows) {
  for (const [part, total] of [['passes_completed', 'passes_attempted'], ['shots_on_target', 'shots_total'],
    ['goals', 'shots_on_target'], ['penalty_goals', 'penalty_attempts'], ['penalty_goals', 'goals'], ['npxg', 'xg']]) {
    if (row[part] != null && row[total] != null && row[part] > row[total]) {
      issues.push({ id: row.id, reason: part + ' exceeds ' + total });
    }
  }
  const result = readMatchAdvancedStats(row, row.advanced_stats_source_url);
  if (!Object.hasOwn(row, 'advanced_stats_source_url') || result.kind === 'invalid'
      || (result.kind === 'missing' && row.advanced_stats_source_url)) issues.push({ id: row.id, reason: 'Check advanced data and migration' });
}
const missing = (field) => rows.filter(row => row[field] == null).map(row => row.id);
console.log(JSON.stringify({ latest: latest.date, ...coverage, issues,
  reviewZeroXgWithShots: rows.filter(row => row.xg === 0 && row.shots_total > 0).map(row => row.id),
  unrated: missing('rating').filter(id => !unavailable.has(id)),
  noProviderRating: missing('rating').filter(id => unavailable.has(id)),
  missingByColumn: Object.fromEntries(Object.keys(rows[0]).map(k => [k, missing(k).length]).filter(([,n]) => n)),
}, null, 2));
if (issues.length) process.exitCode = 1;
