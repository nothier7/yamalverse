import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { checkFreshness } from './check-freshness.mjs';

const now = Date.parse('2026-12-29T19:00:00Z');
const kickoff = '2026-12-28T12:00Z';
const previous = { id: 322, date: '2026-12-02', team: 'Barcelona', selection: 'starting' };
const fresh = '2026-12-29T16:00:00Z';

function probe({ shown = previous.date, generated = fresh, selection, date = kickoff,
  team = '83', reviewed = [], fail = false, league = 'esp.1', completed = true } = {}) {
  const html = '<section aria-labelledby="latest-match-title"><time dateTime="' + shown + '"></time></section>' +
    '<aside aria-labelledby="home-insight-title">' + (generated
    ? '<h2>AI insight</h2><time dateTime="' + generated + '"></time>' : 'Form guide') + '</aside>';
  const sides = [team, '555'].map((id, i) => ({ homeAway: i ? 'away' : 'home', score: '0',
    team: { id, displayName: i ? 'Other' : 'Team' } }));
  const game = { id: '777', date, competitors: sides, status: { type: { state: 'post', completed, name: 'STATUS_FULL_TIME' } } };
  const header = { id: game.id, date, competitions: [game], league: { slug: league, name: league } };
  const roster = Array.from({ length: 20 }, (_, i) => ({ starter: i < 11, subbedIn: i === 11,
    athlete: { id: String(i + 1) } }));
  const index = { starting: 0, substitute: 11, unused: 12 }[selection];
  if (index !== undefined) roster[index].athlete.id = '362150';
  if (selection === 'unknown') roster.length = 2;
  const request = async (input, options) => {
    const url = new URL(input);
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers, undefined);
    if (url.href === 'https://www.yamalverse.com/') return new Response(html);
    assert.equal(url.origin, 'https://site.api.espn.com');
    const id = url.pathname.match(/teams\/(\d+)\/schedule$/)?.[1];
    if (id) {
      if (fail && id === '164') throw Error('do not log raw errors');
      return Response.json({ team: { id }, events: team === id && selection ? [header] : [] });
    }
    assert.equal(url.search, '?event=777');
    return Response.json({ header, rosters: [{ team: { id: team }, roster }] });
  };
  return checkFreshness({ now, request, sheets: [previous, ...reviewed] });
}

test('do not alert on breaks, absences, unused substitutes, friendlies for clubs or in-flight matches', async () => {
  for (const options of [{}, { selection: 'unused' }, { selection: 'absent' },
    { selection: 'starting', date: '2026-12-29T17:00Z' }, { selection: 'starting', completed: false },
    { selection: 'starting', league: 'club.friendly' }]) {
    assert.deepEqual(await probe(options), []);
  }
});

test('catch missing starts and substitute appearances even if another later match was reviewed', async () => {
  const reviewed = [{ team: 'Barcelona', date: '2026-12-29', id: null, selection: 'absent' }];
  assert.match((await probe({ selection: 'starting', reviewed })).join(), /Barcelona.*2026-12-28.*777.*import/i);
  assert.match((await probe({ selection: 'substitute', team: '164', league: 'fifa.friendly' })).join(),
    /Spain.*2026-12-28.*777.*import/i);
  assert.match((await probe({ selection: 'unknown' })).join(), /verify.*lineup/i);
});

test('the public match must catch up to verified evidence, and old or missing news is flagged independently', async () => {
  const reviewed = [{ team: 'Barcelona', date: '2026-12-28', id: 339, selection: 'starting' }];
  const issues = await probe({ reviewed, generated: null });
  assert.equal(issues.length, 2);
  assert.match(issues.join(), /homepage.*2026-12-28/i);
  assert.match(issues.join(), /form guide/i);
  assert.match((await probe({ generated: '2026-12-29T00:00Z' })).join(), /expired/i);
  assert.deepEqual(await probe({ shown: '2026-12-29', generated: null }), []);
});

test('failed upstream verification must not hide the other results or leak errors', async () => {
  const issues = await probe({ fail: true, generated: null, selection: 'starting' });
  assert.equal(issues.length, 3);
  assert.match(issues.join(), /Spain.*unavailable/i);
  assert.doesNotMatch(issues.join(), /raw errors/);
  const bad = await probe({ selection: 'starting', date: '1 Jan 2026::error::bad-input' });
  assert.match(bad.join(), /Barcelona.*unavailable/i);
  assert.doesNotMatch(bad.join(), /bad-input/);
});

test('the independent watchdog needs no secrets, writes, deployment or paid refresh', async () => {
  const workflow = await readFile(new URL('../.github/workflows/data-freshness.yml', import.meta.url), 'utf8');
  assert.match(workflow, /schedule:\s*- cron:/);
  assert.match(workflow, /contents: read/);
  assert.match(workflow, /persist-credentials: false/);
  assert.match(workflow, /run: node --experimental-strip-types scripts\/check-freshness\.mjs/);
  assert.doesNotMatch(workflow, /secrets\.|: write|refresh-scheduled|workflow_run|deploy/);
});
