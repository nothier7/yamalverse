import assert from 'node:assert/strict';
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { discoverFixtures } from './auto-fixtures.mjs';
import { fotmobStats } from './auto-fotmob.mjs';
import { importMatch, parseAppearance } from './match-archive.mjs';
import { reconcile } from './post-match-evidence.mjs';
import reviewed from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };
import published from './backfills/post-match.json' with { type: 'json' };

const day = 86_400_000;
const floor = Date.parse(reviewed.at(-1).date) + day;

export async function saveAppearance(fixture, provider, { write = false, request, env } = {}) {
  const match = parseAppearance(fixture, provider);
  const { fotmobId, report } = provider;
  const summary = fixture.report;
  const league = summary.header.league.slug;
  assert.ok(/^[a-z0-9._]+$/.test(league) && /^[1-9]\d+$/.test(fixture.espnId), 'Invalid ESPN reference');
  const url = 'https://site.api.espn.com/apis/site/v2/sports/soccer/' + league + '/summary?event=' + fixture.espnId;
  return importMatch(match, undefined, write, { request, env, verify(row) {
    reconcile(row, { summary, url, fotmobId, report });
  } });
}

export function allowWrite(args, env) {
  if (!args.length) return false;
  assert.ok(args.length === 1 && args[0] === '--write' && env.GITHUB_ACTIONS === 'true' &&
    env.GITHUB_REPOSITORY === 'nothier7/yamalverse' && env.GITHUB_EVENT_NAME === 'schedule' &&
    env.GITHUB_REF === 'refs/heads/main' && env.GITHUB_REF_PROTECTED === 'true' &&
    env.GITHUB_WORKFLOW_REF === 'nothier7/yamalverse/.github/workflows/import-appearances.yml@refs/heads/main' &&
    env.RUN_REFRESH_JOBS_IN_ACTIONS === 'true', 'Writes require the protected scheduled importer');
  return true;
}

export async function runImport({ now = Date.now(), write = false, discover = discoverFixtures,
  load = fotmobStats, save = saveAppearance, known = published.appearances } = {}) {
  const result = { inserted: 0, matches: [], pending: [] };
  // A later game must not advance a high-water mark past an earlier delayed report.
  const since = new Date(Math.max(floor, now - 30 * day)).toISOString().slice(0, 10);
  const fixtures = await discover({
    now, since,
    skip(team, date, opponent, competition, score) {
      const sheet = known.find(entry => entry.sheet.date === date)?.sheet;
      if (!sheet) return false;
      if (sheet.team !== team || sheet.opponent !== opponent || sheet.competition !== competition || sheet.score !== score) {
        result.pending.push({ date, stage: 'published fixture conflict' });
      }
      return true;
    },
    onError(id) { result.pending.push({ id, stage: 'ESPN summary' }); },
  });
  for (const fixture of fixtures) {
    const { espnId: id, date, participation } = fixture;
    if (participation === 'unused' || participation === 'absent') {
      result.matches.push({ id, date, status: participation });
      continue;
    }
    let stage = 'appearance';
    try {
      assert.ok(['starting', 'substitute'].includes(participation));
      stage = 'FotMob report';
      const provider = await load(fixture);
      stage = 'evidence and archive validation';
      const saved = await save(fixture, provider, { write });
      if (saved.status === 'inserted') result.inserted++;
      result.matches.push({ id, date, status: saved.status, match: saved.row.id });
    } catch (error) {
      // Do not print third-party payloads or database error details into Actions logs.
      if (/^Invalid (dribble attempts|touches|tackles|interceptions|passes_attempted|passes_completed)$/.test(error.message)) {
        stage = error.message;
      }
      result.pending.push({ id, date, stage });
    }
  }
  return result;
}

async function main() {
  const write = allowWrite(process.argv.slice(2), process.env);
  const result = await runImport({ write });
  console.log(JSON.stringify({ write, ...result }));
  if (write && process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, 'inserted=' + result.inserted + '\n');
  }
  if (result.pending.length) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    console.error('Match import failed. Check schedule access, credentials and published fixtures.');
    process.exitCode = 1;
  });
}
