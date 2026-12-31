import assert from 'node:assert/strict';
import test from 'node:test';
import evidence from './backfills/league-aerial-duels.json' with { type: 'json' };
import primary from './backfills/league-ground-duels.json' with { type: 'json' };
import club from './backfills/club-duels.json' with { type: 'json' };
import archive from './backfills/recoveries-fotmob.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

test('dated aerial summaries match the league team sheets, not another meeting with the same club', () => {
  const sheets = [...historic, ...autumn];
  for (const row of evidence.reports) {
    const sheet = sheets.find(r => r.id === row.id);
    for (const key of ['date', 'location', 'score', 'opponent']) assert.equal(row[key], sheet[key]);
    assert.equal(sheet.team, evidence.team);
    assert.equal(sheet.competition, evidence.competition);
    const season = club.reports.find(r => r.id === row.id).season;
    assert.equal(row.season, season);
    const suffix = row.id === 295 ? 'on march 15 2026' : 'by game ' + season;
    for (const [field, term] of [['won', 'aerial duels won'], ['lost', 'aer-l']]) {
      const url = new URL(row[field]);
      assert.equal(url.origin + url.pathname, 'https://www.statmuse.com/fc/ask');
      assert.equal(url.searchParams.get('l'), 'laliga');
      assert.equal(url.searchParams.get('q'), 'lamine yamal ' + term + ' ' + suffix);
      const count = row['aerial_' + field];
      assert.ok(Number.isSafeInteger(count) && count >= 0);
    }
  }
  const sevilla = evidence.reports.find(r => r.id === 295);
  assert.equal(sevilla.control, archive.find(r => r.id === sevilla.id).url);
  assert.deepEqual([sevilla.aerial_won, sevilla.aerial_lost], [0, 0]);
});

test('two independent fixtures agree and four gaps gain explicit non-attempts, not fabricated rates', () => {
  const rows = [...primary.reports, ...primary.missing].sort((a, b) => a.id - b.id);
  assert.deepEqual(rows.map(r => r.id), club.reports.map(r => r.id));
  const extra = new Map(evidence.reports.map(r => [r.id, r]));
  assert.equal(extra.size, evidence.reports.length);
  const checks = [], additions = [], missing = [];
  for (const prior of rows) {
    const report = extra.get(prior.id);
    if (prior.aerial_total === null) {
      if (!report) missing.push(prior.id);
      else additions.push([report.id, report.aerial_won, report.aerial_lost]);
    } else if (report) {
      assert.equal(report.aerial_won, prior.aerial_won);
      assert.equal(report.aerial_won + report.aerial_lost, prior.aerial_total);
      checks.push(report.id);
    }
  }
  assert.deepEqual(checks, [128, 322]);
  assert.deepEqual(additions, [[184, 0, 0], [252, 0, 0], [295, 0, 0], [306, 0, 0]]);
  assert.equal(missing.length, 91);
});
