import { createClient } from '@supabase/supabase-js';
import { fotmobExpected } from '../src/app/lib/expectedStats.ts';
import { archiveHealth } from '../src/app/lib/archiveHealth.ts';
import { archiveCoverage } from '../src/app/lib/archiveCoverage.ts';
import { competitionKey } from '../src/app/lib/competitionKey.ts';
import { ratingSource } from '../src/app/lib/ratingSource.mjs';
import { readMatchAdvancedStats } from '../src/app/lib/matchAdvancedStats.ts';
import { matchIntegrity } from '../src/app/lib/matchIntegrity.ts';
import { progressPair } from '../src/app/lib/passing.ts';
import shots from './backfills/reviewed-corrections-006.json' with { type: 'json' };
import verified from './backfills/reviewed-corrections-001.json' with { type: 'json' };
import recovered from './backfills/reviewed-corrections-002.json' with { type: 'json' };
import touches from './backfills/reviewed-corrections-003.json' with { type: 'json' };
import progression from './backfills/reviewed-corrections-004.json' with { type: 'json' };
import defense from './backfills/reviewed-corrections-005.json' with { type: 'json' };
import recoveries from './backfills/recoveries-fotmob.json' with { type: 'json' };
import blocks from './backfills/blocks-fbref.json' with { type: 'json' };
import uefa from './backfills/uefa-match-stats.json' with { type: 'json' };
import { expectedUpdates } from './expected-evidence.mjs';
import { recoveryFields } from './recovery-fields.mjs';
import { supplementalReports } from './backfills/supplements.mjs';
import { validateSupplement } from './validate-supplement.mjs';
import assistRecipients from './backfills/assist-recipients.json' with { type: 'json' };
import { checkTeamSheets } from './team-sheets.mjs';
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
issues.push(...checkTeamSheets(rows));
// Fixed windows: future appearances must not change the reviewed historical totals.
// Opta Analyst club and senior national-team career tables, plus the friendly logs
// linked in docs/production-readiness.md. Never overwrite a discrepancy here.
const reviewed = rows.filter(row => row.date <= '2026-12-02');
const { ballRecoveries, blocks: totalBlocks } = archiveCoverage(reviewed);
if (ballRecoveries !== recoveries.length || totalBlocks !== blocks.length) {
  issues.push({ reason: 'Check defensive coverage through 2026-12-02',
    expected: { ballRecoveries: recoveries.length, totalBlocks: blocks.length }, actual: { ballRecoveries, totalBlocks } });
}
for (const [team, competition, games, assists] of [
  ['Barcelona','La Liga',116,40],
  ['Barcelona','Champions Lg',37,13],
  ['Barcelona','Copa del Rey',11,7],
  ['Barcelona','Supercopa de Espana',6,0],
  ['Spain','UEFA Euro Qualifying',4,0],
  ['Spain','UEFA Euro',7,4],
  ['Spain','UEFA Nations League',12,3],
  ['Spain','WCQ',2,3],
  ['Spain','FIFA World Cup',8,0],
  ['Spain','Friendlies (M)',5,3],
]) {
  const matches = reviewed.filter(row => row.team === team && competitionKey(row.competition) === competition);
  const recorded = matches.reduce((total, row) => total + row.assists, 0);
  if (matches.length !== games || matches.some(row => row.assists == null) || recorded !== assists) {
    issues.push({ team, competition, reason: 'Review Opta assist baseline through 2026-12-02',
      expected: { games, assists }, actual: { games: matches.length, assists: recorded } });
  }
}
// Competition sums can still match if an assist moves between two games.
const assisted = rows.filter(row => row.date <= assistRecipients.through && row.assists > 0);
const recipients = new Map(assistRecipients.reports.map(report => [report.id, report]));
if (assisted.length !== recipients.size || recipients.size !== assistRecipients.reports.length) {
  issues.push({ reason: 'Check assist recipient fixture coverage' });
}
for (const row of assisted) {
  const report = recipients.get(row.id);
  if (!report || report.date !== row.date || report.team !== row.team || report.opponent !== row.opponent ||
      report.score !== row.result_score?.replace('–', '-') || report.goals.length !== row.assists) {
    issues.push({ id: row.id, reason: 'Assist recipient evidence differs from match log' });
  }
}
const byId = new Map(rows.map(r => [r.id, r]));
// UEFA and match-log passes use different definitions. Only the fixture must match.
for (const report of uefa) {
  const row = byId.get(report.id);
  if (!row || ['date', 'team', 'opponent', 'competition'].some(key => row[key] !== report[key])
    || row.result_score?.replace('–', '-') !== report.score) {
    issues.push({ id: report.id, reason: 'Fixture differs from UEFA report', source: report.url });
  }
}
const supplements = supplementalReports.map(row => {
  validateSupplement(row);
  return { ...row, after: { ...row.check, ...row.stats } };
});
const defensiveStats = [
  ...recoveries.map(row => ({ ...row, sources: [row.url], after: recoveryFields(row.ball_recoveries, row.url) })),
  ...blocks.map(row => ({ ...row, sources: [row.url], after: { blocks: row.blocks } })),
];
for (const evidence of [...verified, ...recovered, ...touches, ...progression, ...shots, ...defense, ...defensiveStats, ...expectedUpdates(), ...supplements]) {
  const { id, score, after, sources } = evidence;
  const row = byId.get(id);
  if (!row || ['date', 'team', 'opponent', 'competition'].some(key => row[key] !== evidence[key])
    || row.result_score?.replace('–', '-') !== score) {
    issues.push({ id, reason: 'Fixture differs from reviewed correction', sources });
    continue;
  }
  // The shared preflight checks the official league round by fixture date.
  for (const [field, expected] of Object.entries(after)) {
    if (field === 'round' && row.competition === 'La Liga') continue;
    if (row[field] !== expected) issues.push({ id, reason: 'Reviewed ' + field, expected, actual: row[field], sources });
  }
}
// UEFA's full-time reports explicitly book Yamal, not another player in the XI.
for (const [id, date, opponent, report] of [
  [274, '2025-12-09', 'Frankfurt', '2045995'], // 56'
  [284, '2026-01-28', 'FC Copenhagen', '2046033'], // 38'
]) {
  const row = byId.get(id);
  if (row?.date !== date || row.team !== 'Barcelona' || row.competition !== 'Champions Lg'
      || row.opponent !== opponent || row.yellow_cards !== 1) {
    issues.push({ id, reason: 'Review UEFA yellow card', source: `https://www.uefa.com/newsfiles/UCL/2026/${report}_FR.pdf` });
  }
}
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
const history = [];
const review = new Map();
for (const row of rows) {
  const checks = matchIntegrity(row, history, verified);
  for (const reason of checks.errors) issues.push({ id: row.id, reason });
  for (const { code, reason } of checks.review) {
    if (!review.has(code)) review.set(code, { code, reason, ids: [] });
    review.get(code).ids.push(row.id);
  }
  history.push(row);
  for (const [part, total] of [['shots_on_target', 'shots_total'],
    ['penalty_goals', 'penalty_attempts'], ['penalty_goals', 'goals'], ['npxg', 'xg']]) {
    if (row[part] != null && row[total] != null && row[part] > row[total]) {
      issues.push({ id: row.id, reason: part + ' exceeds ' + total });
    }
  }
  const result = readMatchAdvancedStats(row, row.advanced_stats_source_url);
  if (!Object.hasOwn(row, 'advanced_stats_source_url') || result.kind === 'invalid'
      || (result.kind === 'missing' && row.advanced_stats_source_url)) issues.push({ id: row.id, reason: 'Check advanced data and migration' });
}
const missing = (field) => rows.filter(row => row[field] == null).map(row => row.id);
const archivePairs = rows.filter(row => progressPair(row, 'archive'));
const providerPairs = rows.filter(row => progressPair(row, 'pitchapi'));
const coveredIds = new Set([...archivePairs, ...providerPairs].map(row => row.id));
if (reviewed.some(row => !Object.hasOwn(row, 'pitchapi_match_id')) ||
    providerPairs.filter(row => row.date <= '2026-12-02').length !== 65) {
  issues.push({ reason: 'Check PitchAPI migration and progression sync through 2026-12-02' });
}
const expected = new Map(rows.map(row => [row.id, fotmobExpected(row)]));
const reported = [...expected.values()].filter(Boolean);
const unresolved = field => (review.get('zero-' + field)?.ids ?? []).filter(id => expected.get(id)?.[field] == null);
console.log(JSON.stringify({ latest: latest.date, ...coverage, issues,
  assistRecipients: { through: assistRecipients.through, matches: recipients.size,
    goals: assistRecipients.reports.reduce((sum, report) => sum + report.goals.length, 0) },
  expectedCoverage: {
    reports: reported.length, xg: reported.filter(v => v.xg != null).length,
    npxg: reported.filter(v => v.npxg != null).length, xa: reported.filter(v => v.xa != null).length,
    unresolvedXg: unresolved('xg'), unresolvedXa: unresolved('xa'),
  },
  defenseCoverage: { through: '2026-12-02', appearances: reviewed.length, ballRecoveries, totalBlocks },
  uefaReports: { matches: uefa.length, running: uefa.filter(r => r.running).length,
    touches: uefa.filter(r => r.touches).length, passLengths: uefa.filter(r => r.by_length).length },
  progression: { archive: archivePairs.length, pitchapi: providerPairs.length, covered: coveredIds.size,
    missing: rows.filter(row => !coveredIds.has(row.id)).map(row => row.id) },
  review: [...review.values()],
  reviewZeroXgWithShots: review.get('zero-xg')?.ids ?? [],
  unrated: missing('rating').filter(id => !unavailable.has(id)),
  noProviderRating: missing('rating').filter(id => unavailable.has(id)),
  missingByColumn: Object.fromEntries(Object.keys(rows[0]).map(k => [k, missing(k).length]).filter(([,n]) => n)),
}, null, 2));
if (issues.length) process.exitCode = 1;
