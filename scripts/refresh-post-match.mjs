import assert from 'node:assert/strict';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { reconcile } from './post-match-evidence.mjs';
import { teams } from '../src/app/lib/matchday.ts';
import { competitionKey } from '../src/app/lib/competitionKey.ts';
import archive from './backfills/score-sequences.json' with { type: 'json' };
import historic from './backfills/team-sheets-2023-26.json' with { type: 'json' };
import autumn from './backfills/team-sheets-2026-autumn.json' with { type: 'json' };

const endpoint = 'https://www.yamalverse.com/api/cron/post-match';
const file = new URL('./backfills/post-match.json', import.meta.url);
const competitions = new Map([
  ['La Liga', 'esp.1'], ['Copa del Rey', 'esp.copa_del_rey'], ['Supercopa de Espana', 'esp.super_cup'],
  ['Champions Lg', 'uefa.champions'], ['UEFA Nations League', 'uefa.nations'], ['UEFA Euro Qualifying', 'uefa.euroq'],
  ['Friendlies (M)', 'fifa.friendly'], ['WCQ', 'fifa.worldq.uefa'], ['FIFA World Cup', 'fifa.world'], ['UEFA Euro', 'uefa.euro'],
]);
const base = 'https://site.api.espn.com/apis/site/v2/sports/soccer/';
const fotmob = 'https://www.fotmob.com';

async function get(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(16000) });
  if (!response.ok) throw Error('Provider unavailable: ' + response.status);
  return response;
}

async function getFotmobId(row, read) {
  const refs = [row.ball_recoveries_source_url, row.expected_source_url].filter(Boolean);
  if (refs.length) {
    const ids = refs.map(r => /^https:\/\/www\.fotmob\.com\/match\/(\d+)\?player=1467236$/.exec(r)?.[1]);
    assert.ok(ids[0] && ids.every(id => id === ids[0]), 'Conflicting FotMob references');
    return ids[0];
  }
  const [team, slug] = row.team === 'Barcelona' ? [8634, 'barcelona'] : [6720, 'spain'];
  const html = await (await read(fotmob + '/teams/' + team + '/fixtures/' + slug)).text();
  const page = JSON.parse(html.match(/<script id="__NEXT_DATA__"[^>]*>(.*?)<\/script>/s)?.[1] ?? '{}');
  const list = page.props.pageProps.fallback['team-' + team].fixtures.allFixtures.fixtures;
  const matches = list.filter(f => f.status?.utcTime?.slice(0,10) === row.date && [f.home.id, f.away.id].includes(team));
  assert.ok(matches.length === 1 && /^[1-9]\d+$/.test(matches[0].id), 'No unique FotMob match');
  return String(matches[0].id);
}

export async function loadEvidence(row, read = get) {
  const league = competitions.get(row.competition);
  assert.ok(league && Object.hasOwn(teams, row.team) && /^\d{4}-\d\d-\d\d$/.test(row.date), 'Unsupported fixture');
  const board = await (await read(base + league + '/scoreboard?dates=' + row.date.replaceAll('-', ''))).json();
  const events = board.events.filter(e => e.competitions?.some(c =>
    c.competitors?.some(p => String(p.team.id) === teams[row.team])));
  assert.ok(events.length === 1 && /^[1-9]\d+$/.test(events[0].id), 'No unique ESPN match');
  const url = base + league + '/summary?event=' + events[0].id;
  const fotmobId = await getFotmobId(row, read);
  const [summary, report] = await Promise.all([
    read(url).then(r => r.json()),
    read(fotmob + '/match/' + fotmobId + '?player=1467236').then(r => r.text()),
  ]);
  return reconcile(row, { summary, url, fotmobId, report });
}

function checkRow(row, sheet, sequence) {
  assert.ok(row && sheet && sequence && sheet.id === row.id && sheet.date === row.date &&
    sheet.team === row.team && sheet.opponent === row.opponent && sheet.location === row.location &&
    competitionKey(sheet.competition) === row.competition && sheet.score === row.result_score.replace('–', '-') &&
    (sheet.selection === 'starting') === row.start && sequence.id === row.id && sequence.score === sheet.score &&
    sequence.goals.filter(e => e.role === 'assist').length === row.assists &&
    sequence.goals.filter(e => e.role === 'goal').length === row.goals, 'Stored match conflicts with evidence: ' + sheet?.id);
}

// Publication is append-only. Any failure aborts the entire run before the file is replaced.
export async function refresh(log, previous, load = loadEvidence) {
  const byId = new Map(log.map(row => [row.id, { ...row, competition: competitionKey(row.competition) }]));
  assert.ok(byId.size === log.length && new Set(log.map(r => r.date)).size === log.length, 'Duplicate matches');
  const known = new Set();
  const sheets = new Map([...historic, ...autumn].filter(s => s.id !== null).map(s => [s.id, s]));
  for (const sequence of archive.reports) {
    const row = byId.get(sequence.id);
    checkRow(row, sheets.get(sequence.id), sequence);
    known.add(row.id);
  }
  for (const { sheet, sequence, shots } of previous) {
    const row = byId.get(sheet.id);
    checkRow(row, sheet, sequence);
    assert.ok(!known.has(row.id) && shots.total_shots === row.shots_total, 'Existing update conflicts: ' + row.id);
    known.add(row.id);
  }
  const pending = [...byId.values()].filter(row => !known.has(row.id)).sort((a,b) => a.date.localeCompare(b.date));
  const results = previous.slice();
  for (const row of pending) {
    assert.ok(Number.isSafeInteger(row.id) && row.id > 0 && row.date > autumn.at(-1).date &&
      /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(row.date), 'Recheck historical or missing fixture: ' + row.id);
    try {
      const entry = await load(row);
      checkRow(row, entry.sheet, entry.sequence);
      assert.ok(entry.shots.total_shots === row.shots_total && entry.detail.id === row.id &&
        entry.recipients.id === row.id && entry.substitution.id === row.id, 'Incomplete evidence');
      results.push(entry);
    } catch (e) {
      const message = e instanceof assert.AssertionError ? e.message.split('\n')[0] : 'Source incomplete or unavailable';
      throw Error('Check match #' + row.id + ' (' + row.date + '): ' + message);
    }
  }
  return results.sort((a,b) => a.sheet.date.localeCompare(b.sheet.date));
}

async function main(args) {
  const write = args.length === 1 && args[0] === '--write';
  assert.ok(write || !args.length, 'Use no flags to preview or --write to update the evidence file');
  const secret = process.env.CRON_SECRET;
  assert.ok(secret, 'Missing CRON_SECRET');
  const response = await fetch(endpoint, { redirect: 'error', headers: { Authorization: 'Bearer ' + secret },
    signal: AbortSignal.timeout(30000) });
  assert.ok(response.ok, 'Post-match queue HTTP ' + response.status);
  const log = await response.json();
  const previous = JSON.parse(readFileSync(file, 'utf8')).appearances;
  const appearances = await refresh(log, previous);
  const added = appearances.length - previous.length;
  if (write && added) {
    // Start the retry window at verification, even for a delayed match import.
    const verifiedAt = new Date().toISOString();
    const published = new Set(previous.map(a => a.sheet.id));
    for (const entry of appearances) {
      if (!published.has(entry.sheet.id)) entry.verifiedAt = verifiedAt;
    }
    const tmp = new URL('./post-match.json.' + process.pid + '.tmp', file);
    writeFileSync(tmp, JSON.stringify({ appearances }, null, 2) + '\n', { flag: 'wx' });
    renameSync(tmp, file);
  }
  console.log(JSON.stringify({ checked: log.length, added, written: write ? added : 0 }));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
