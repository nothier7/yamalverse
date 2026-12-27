import test from 'node:test';
import assert from 'node:assert/strict';
import archive from '../../../scripts/backfills/fotmob-shot-events.json' with { type: 'json' };
import type { MatchLogRow } from './queries/getMatchLog';
import { clutchReport, impactHref, impactImage, impactParams, impactQuery } from './clutch.ts';
import sequences from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import detail from '../../../scripts/backfills/fotmob-shot-detail.json' with { type: 'json' };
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

const run = (q = '') => clutchReport(games.toReversed(), new URLSearchParams(q));

test('792 scoring events reconcile to every final score and both contribution archives', () => {
  const r = run();
  assert.equal(r.covered, 208);
  assert.deepEqual(sequences.reports.map(m => m.id), r.games.map(g => g.id));
  const ids = new Set();
  for (const m of sequences.reports) {
    const source = detail.reports.find(g => g.id === m.id);
    assert.ok(source);
    const incoming = [], outgoing = [];
    let us = 0, them = 0, last = 0;
    for (const e of m.goals) {
      assert.ok(!ids.has(e.event) && e.event > 0);
      ids.add(e.event);
      const t = e.minute * 100 + e.added;
      assert.ok(t >= last && e.minute >= 1 && e.minute <= 120);
      last = t;
      if (e.side === 'for') us++;
      else { assert.equal(e.side, 'against'); them++; }
      if (e.role === null) continue;
      assert.equal(e.side, 'for');
      if (e.role === 'goal') incoming.push([e.minute, e.added, us, them]);
      else {
        assert.equal(e.role, 'assist');
        outgoing.push([e.event, e.minute + "'" + (e.added ? '+' + e.added + "'" : '')]);
      }
    }
    assert.equal(m.score, us + '-' + them);
    assert.deepEqual(incoming, source.goals.map(g => [g.time, g.added ?? 0, ...(source.home ? g.score : g.score.toReversed())]));
    assert.deepEqual(outgoing, recipients.reports.find(g => g.id === m.id)?.goals.map(g => [g.eventId, g.minute]) ?? []);
  }
  assert.equal(ids.size, 792);
});

test('clutch counts use pre-goal score and distinguish equalizing from reducing a deficit', () => {
  const r = run();
  assert.deepEqual(r.summary, { total: 148, goals: 75, assists: 73 });
  assert.deepEqual(r.breakdown.map(b => b.total), [148, 63, 22, 17, 63]);
  assert.equal(run('state=equalizer&type=goal').summary.total, 10);
  assert.equal(run('state=level&type=assist').summary.total, 31);
  assert.equal(run('state=behind&type=goal').summary.total, 13);
  assert.equal(run('late=1').summary.total, 30);
  assert.equal(run('late=1').visible.some(e => e.minute <= 75), false);
  assert.equal(r.intervals.at(-1)?.total, 1);
  assert.equal(r.intervals.reduce((s, t) => s + t.total, 0), 148);
  const france = run('team=international&state=equalizer').visible.find(e => e.match === 191);
  assert.deepEqual([france?.before, france?.after, france?.clock], ['0–1','1–1','21′']);
  for (const change of [{ goals: null }, { assists: 10 }, { date: '2020-01-01' }, { opponent: 'X' }]) {
    assert.equal(clutchReport([{ ...games[0], ...change }], new URLSearchParams()).covered, 0);
  }
});

test('shootout scores stay separate and source links open readable match commentary', () => {
  const spain = games.find(g => g.id === 235);
  assert.ok(spain);
  const report = clutchReport([{ ...spain, result_score: '3–3 (5–4 pens)' }], new URLSearchParams());
  assert.equal(report.covered, 1);
  assert.equal(report.visible[0]?.clock, '103′');
  assert.equal(report.visible[0]?.url, 'https://www.espn.com/soccer/commentary/_/gameId/723708');
  assert.ok(run().visible.every(e => /^https:\/\/www\.espn\.com\/soccer\/commentary\/_\/gameId\/\d+$/.test(e.url)));
});

test('game state filters survive localized views and exports without taking client-provided totals', () => {
  const q = 'team=club&period=season%3A2025%2F26&state=level&type=goal&late=1';
  const { filters } = run(q);
  assert.equal(impactParams(filters).toString(), q);
  for (const lang of siteLanguages) {
    const url = impactHref(lang, filters);
    assert.equal(languageHref(url.split('?')[0], new URLSearchParams(q)), url);
    const png = new URL(impactImage(lang, filters, true), 'https://www.yamalverse.com');
    assert.equal(impactQuery(png.searchParams)?.toString(), q);
  }
  for (const bad of ['state=x','state=level&state=behind','goals=33','late=true','format=tall','type=all']) {
    assert.equal(impactQuery(new URLSearchParams(bad)), null);
  }
});
