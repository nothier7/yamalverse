import assert from 'node:assert/strict';
import test from 'node:test';
import { comparisonPack } from './comparison-pack.mjs';
import archive from './backfills/score-sequences.json' with { type: 'json' };
import { ageDays, readSelection } from '../src/app/lib/careerRace.ts';
import { ronaldoArchive } from '../src/app/lib/ronaldoArchive.ts';
import { messiArchive } from '../src/app/lib/messiArchive.ts';

const history = archive.reports;
const next = { id: 339, date: '2026-12-22', team: 'Spain', opponent: 'Example', score: '1-0',
  goals: [{ event: 1001, side: 'for', role: 'assist' }] };

test('each caption, share link and film ends at the verified appearance, including ties', () => {
  const pack = comparisonPack(322);
  assert.equal(pack.date, '2026-12-02');
  assert.equal(pack.games, 208);
  assert.deepEqual(pack.clips.map(c => c.slug), ['yamal-vs-messi-vs-ronaldo', 'yamal-vs-messi', 'yamal-vs-ronaldo']);
  const totals = [{ yamal: 148, messi: 148, ronaldo: 80 }, { yamal: 148, messi: 148 }, { yamal: 148, ronaldo: 80 }];
  for (const [i, { slug, film, url, caption }] of pack.clips.entries()) {
    const link = new URL(url);
    assert.equal(link.origin + link.pathname, 'https://www.yamalverse.com/' + slug);
    assert.deepEqual(readSelection(link.searchParams), { mode: 'games', team: 'all', stat: 'ga', at: 208 });
    assert.ok(caption.endsWith(url));
    assert.match(caption, /Barcelona vs Atletico Madrid .*1 goal, 0 assists/);
    assert.match(caption, /First 208 games/);
    const final = film.stops.at(-1);
    assert.equal(final.at, 208);
    assert.deepEqual(Object.fromEntries(final.rows.map(r => [r.player, r.value])), totals[i]);
    for (const { player, value } of final.rows) assert.ok(caption.toLowerCase().includes(player + ' ' + value));
  }
  assert.deepEqual(pack.clips[0].film.stops.at(-1).rows.map(r => r.rank), [1, 1, 3]);
});

test('an older pack ignores later matches, even when IDs do not increase with date', () => {
  const previous = comparisonPack(321, [...history, next]);
  assert.equal(previous.games, 207);
  assert.deepEqual(previous, comparisonPack(321, history.slice(0, 207)));
  assert.match(previous.clips[0].caption, /Yamal 147 \/ Messi 145 \/ Ronaldo 80/);
  const current = comparisonPack(next.id, [...history, next]);
  assert.equal(current.games, 209);
  assert.match(current.clips[0].caption, /Spain vs Example .*0 goals, 1 assist/);
  assert.match(current.clips[0].caption, /Yamal 149/);
});

test('only a limited matchup switches to equal age; a stale age cannot be published', () => {
  const length = Math.min(ronaldoArchive.length, messiArchive.length) + 1;
  const games = Array.from({ length }, (_, i) => ({
    ...next, id: i + 1, date: new Date(Date.UTC(2023, 3, 29 + i)).toISOString().slice(0, 10),
    score: '0-0', goals: [],
  }));
  const { clips } = comparisonPack(length, games);
  const at = ageDays('yamal', games.at(-1).date);
  for (const { film, url, caption } of clips) {
    const limited = film.rival === 'both' || (film.rival === 'ronaldo' ? ronaldoArchive : messiArchive).length < length;
    const selection = readSelection(new URL(url).searchParams);
    assert.equal(selection.mode, limited ? 'age' : 'games');
    assert.equal(selection.at, limited ? at : length);
    assert.equal(film.mode, selection.mode);
    assert.equal(film.stops.at(-1).rows.find(r => r.player === 'yamal').games, length);
    if (limited) assert.match(caption, /Age /);
  }
  games.at(-1).date = '2040-01-01';
  assert.throws(() => comparisonPack(length, games), /Extend/);
});

test('reject missing, ambiguous or malformed appearances and disputed credits', () => {
  const pack = row => comparisonPack(next.id, [row]);
  assert.throws(() => comparisonPack(339, history), /No verified/);
  assert.throws(() => comparisonPack(339, [next, next]), /duplicate fixture/);
  assert.throws(() => comparisonPack(339, [next, history[0]]), /unordered/);
  assert.throws(() => pack({ ...next, id: null }), /fixture ID/);
  assert.throws(() => pack({ ...next, date: '2026-02-29' }), /date/);
  assert.throws(() => pack({ ...next, score: '0-0' }), /Score/);
  assert.throws(() => pack({ ...next, score: '2-0', goals: [...next.goals, ...next.goals] }), /duplicate scoring/);
  assert.throws(() => pack({ ...next, score: '0-1', goals: [{ ...next.goals[0], side: 'against' }] }), /attribution/);
  assert.throws(() => pack({ ...next, goals: [{ ...next.goals[0], role: undefined }] }), /attribution/);
});
