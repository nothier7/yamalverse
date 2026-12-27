import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../../../scripts/backfills/fotmob-shot-events.json' with { type: 'json' };
import type { MatchLogRow } from './queries/getMatchLog';
import { onOffReport, onOffHref, onOffImage, onOffParams, onOffQuery } from './onOff.ts';
import sequences from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import durations from '../../../scripts/backfills/impact-duration.json' with { type: 'json' };
import recipients from '../../../scripts/backfills/assist-recipients.json' with { type: 'json' };
import { languageHref } from './locale.ts';
import { siteLanguages } from './siteLanguages.ts';

const games: MatchLogRow[] = archive.reports.map(g => {
  const year = Number(g.date.slice(0, 4));
  const start = year - Number(g.date.slice(5, 7) < '08');
  const club = g.team === 'Barcelona';
  return {
    id: g.id, date: g.date, team: g.team, opponent: g.opponent, result_score: g.score.replace('-', '–'),
    competition: g.competition, type: club ? 'Club' : 'International', year,
    season: club ? start + '/' + String(start + 1).slice(2) : null, round: null, location: null,
    result_outcome: null, goals: g.goals, assists: recipients.reports.find(r => r.id === g.id)?.assists ?? 0, minutes: null, rating: null,
    yellow_cards: null, red_cards: null, take_ons_successful: null, take_ons_attempted: null,
  };
});

const run = (q = '') => onOffReport(games.toReversed(), new URLSearchParams(q));

test('all score changes and playing intervals reconcile to 208 match reports and seven extra times', () => {
  const report = run();
  assert.equal(report.covered, 208);
  assert.deepEqual(report.visible.map(m => m.id).reverse(), sequences.reports.map(m => m.id));
  assert.deepEqual(durations.reports.map(m => m.id), report.games.map(g => g.id));
  assert.deepEqual([report.on.scored, report.on.conceded, report.off.scored, report.off.conceded], [468,196,86,42]);
  assert.deepEqual([report.on.minutes, report.off.minutes], [15561,3369]);
  assert.equal(report.on.rates?.scored, 468 * 90 / 15561);
  assert.equal(report.off.rates?.conceded, 42 * 90 / 3369);
  const extra = durations.reports.filter(r => r.clock?.startsWith("120'"));
  assert.deepEqual(extra.map(r => r.id), [161,190,235,245,248,254,314]);
  assert.equal(durations.reports.filter(r => r.clock === null).length, 4);
  for (const row of report.visible) {
    const evidence = durations.reports.find(r => r.id === row.id);
    assert.ok(evidence);
    if (!evidence.clock) assert.equal(evidence.finish, 'FULL_TIME');
    const duration = Number.parseInt(evidence.clock ?? '90', 10);
    assert.equal(Number(row.on.minutes) + Number(row.off.minutes), duration);
    assert.equal(row.end.scored, row.on.scored + row.off.scored);
    assert.equal(row.end.conceded, row.on.conceded + row.off.conceded);
  }
});

test('entry state is different from final score; minutes use the same clock basis on and off', () => {
  assert.deepEqual(run().roles.map(r => r.n), [208,175,33]);
  const subs = run('role=sub');
  assert.deepEqual(subs.entries.map(e => e.n), [33,9,12,12]);
  const losing = run('role=sub&entry=behind');
  assert.deepEqual([losing.won, losing.drawn, losing.lost], [3,1,5]);
  assert.deepEqual([losing.on.scored, losing.on.conceded, losing.on.minutes], [11,7,288]);
  for (const game of losing.visible) assert.ok(game.off.scored < game.off.conceded);
  assert.equal(run('role=start').visible.every(g => g.entry === null), true);
  assert.equal(run('team=club&role=sub').visible.every(g => g.entry !== null), true);
  assert.equal(run('entry=behind').filters.role, 'sub');
  assert.equal(run('role=start&entry=behind').filters.entry, 'all');
});

test('event order, not rounded minutes, decides the score split; no rates for fewer than 90 min', () => {
  const one = (id: number) => onOffReport(games.filter(g => g.id === id), new URLSearchParams());
  assert.deepEqual(one(161).visible[0].on, { minutes: 105, scored: 2, conceded: 3 });
  assert.deepEqual(one(226).visible[0].off, { minutes: 1, scored: 1, conceded: 0 });
  assert.deepEqual(one(173).visible[0].off, { minutes: 0, scored: 0, conceded: 1 });
  assert.deepEqual(one(235).visible[0].on, { minutes: 120, scored: 3, conceded: 3 });
  assert.equal(one(173).off.rates, null);
  assert.equal(one(226).on.rates, null);
  assert.equal(one(306).visible[0].clock, '45+9′');
  for (const patch of [{ id: 99999 }, { date: '2020-01-01' }, { opponent: 'Rival' }, { team: null },
    { competition: 'Other' }, { result_score: '0–2' }, { goals: null }, { assists: 5 }]) {
    assert.equal(onOffReport([{ ...games[0], ...patch }], new URLSearchParams()).covered, 0);
  }
});

test('filtered URLs, metadata and chart requests agree across languages; never accept client totals', () => {
  const q = 'team=club&period=season%3A2023%2F24&role=sub&entry=behind';
  const { filters } = run(q);
  assert.equal(onOffParams(filters).toString(), q);
  for (const lang of siteLanguages) {
    const url = onOffHref(lang, filters);
    assert.equal(languageHref(url.split('?')[0], new URLSearchParams(q)), url);
    const image = new URL(onOffImage(lang, filters, true), 'https://www.yamalverse.com');
    assert.equal(onOffQuery(image.searchParams)?.toString(), q);
  }
  for (const input of ['role=sub&entry=nope','entry=ahead&entry=behind','role=all','role=start&entry=ahead',
    'team=esp','role=sub&role=start','on=1','format=tall','minutes=2']) {
    assert.equal(onOffQuery(new URLSearchParams(input)), null);
  }
});
