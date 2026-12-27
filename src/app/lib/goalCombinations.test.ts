import test from 'node:test';
import assert from 'node:assert/strict';
import recipients from '../../../scripts/backfills/assist-recipients.json' with { type: 'json' };
import { identities } from './goalCombinationsEvidence.ts';
import archive from '../../../scripts/backfills/fotmob-shot-events.json' with { type: 'json' };
import type { MatchLogRow } from './queries/getMatchLog';
import { comboHref, comboImage, comboParams, comboQuery, comboReport } from './goalCombinations.ts';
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
    result_outcome: null, goals: g.goals, assists: null, minutes: null, rating: null,
    yellow_cards: null, red_cards: null, take_ons_successful: null, take_ons_attempted: null,
  };
});

const run = (query = '') => comboReport(games.toReversed(), new URLSearchParams(query));

test('incoming goal credits include goals with no shot map and group by ID, not spelling', () => {
  const r = run();
  assert.deepEqual([r.covered, r.total, r.credited, r.unknown, r.ranked.length], [208, 75, 54, 21, 24]);
  assert.equal(r.ranked.reduce((sum, p) => sum + p.count, 0), r.credited);
  assert.equal(new Set(r.goals.map(g => g.event)).size, 75);
  assert.equal(new Set(r.goals.map(g => g.match)).size, 65);
  const first = r.goals.at(-1);
  assert.equal(first?.direction === 'to-yamal' && first.score, '7–1');
  assert.equal(r.goals.at(-1)?.name, 'Nico Williams');
  assert.equal(r.goals.find(g => g.event === 10981417)?.minute, '90+3′');
  assert.deepEqual(r.ranked.slice(0, 3).map(p => [p.name, p.count]), [['Dani Olmo', 7], ['Fermín López', 6], ['Raphinha', 6]]);
  assert.equal(run('partner=361757').goals.filter(g => g.name === 'João Cancelo').length, 2);
  assert.equal(run('partner=none').goals.filter(g => g.name === null).length, 21);
});

test('unverified match totals, identities and out-of-scope credits never enter the results', () => {
  const game = games.find(g => g.id === 133)!;
  for (const change of [{ id: 99999 }, { goals: null }, { goals: 0 }, { opponent: 'Other' }, { date: '2023-09-07' }]) {
    const report = comboReport([{ ...game, ...change }], new URLSearchParams());
    assert.equal(report.covered, 0);
    assert.equal(report.total, 0);
  }
  assert.equal(run('team=club&partner=1202110').filters.partner, '');
});

test('goal credits persist in all five languages, with validated wide and square images', () => {
  const q = 'team=international&period=year%3A2023&partner=1202110';
  const r = run(q);
  assert.equal(comboParams(r.filters).toString(), q);
  for (const locale of siteLanguages) {
    const href = comboHref(locale, r.filters);
    assert.equal(languageHref(href.split('?')[0], new URLSearchParams(q + '&utm_source=copy')), href);
    for (const square of [true, false]) {
      const url = new URL(comboImage(locale, r.filters, square), 'https://www.yamalverse.com');
      assert.equal(url.searchParams.get('locale'), locale);
      assert.equal(url.searchParams.get('format'), square ? 'square' : null);
      assert.equal(comboQuery(url.searchParams)?.toString(), q);
    }
  }
  for (const query of ['partner=0', 'partner=A', 'partner=none&partner=7', 'count=8', 'format=tall']) {
    assert.equal(comboQuery(new URLSearchParams(query)), null);
  }
});

const reviewed = games.map(g => ({ ...g, assists: recipients.reports.find(row => row.id === g.id)?.assists ?? 0 }));
const report = (query = '') => comboReport(reviewed.toReversed(), new URLSearchParams(query));

test('the two directions reconcile by fixture and verified provider identities', () => {
  const r = report();
  assert.deepEqual([r.incoming, r.outgoing, r.total, r.credited, r.sent, r.unknown, r.ranked.length, r.goals.length],
    [208, 208, 75, 54, 73, 21, 31, 148]);
  assert.equal(new Set(r.games.map(g => g.id)).size, 208);
  assert.deepEqual(r.games, reviewed.toSorted((a,b) => a.date.localeCompare(b.date) || a.id - b.id));
  assert.equal(new Set(r.goals.map(g => g.direction + g.event)).size, 148);
  assert.equal(r.ranked.reduce((sum, p) => sum + p.count, 0), 127);
  assert.equal(identities.length, 15);
  assert.equal(new Set(identities.map(p => p.espn)).size, 15);
  for (const p of identities) {
    const pair = r.ranked.find(row => row.id === String(p.fotmob));
    assert.ok(pair && pair.sent && pair.received);
    assert.ok(r.goals.some(g => g.match === p.match && g.direction === 'to-yamal' && g.partner === pair.id));
  }
  const disputed = r.goals.find(g => g.event === 10795051);
  assert.ok(disputed?.direction === 'to-yamal' && disputed.disputed);
  assert.equal(disputed.name, 'Mikel Merino');
  assert.equal(disputed.alternative?.provider, 'Joselu');
  assert.match(disputed.alternative?.uefa ?? '', /2036475/);
  assert.equal(report('partner=none').goals.filter(g => g.direction === 'to-yamal' && g.context).length, 21);
  assert.deepEqual(r.ranked[0], { id: '696679', name: 'Raphinha', received: 6, sent: 13, count: 19 });
  const stale = reviewed.find(g => g.id === 131)!;
  assert.equal(comboReport([{ ...stale, assists: 0 }], new URLSearchParams()).sent, 0);
});

test('both directions share stable localized links and chart parameters', () => {
  for (const q of ['partner=696679&direction=from-yamal', 'partner=614834&direction=to-yamal', 'partner=espn-168531']) {
    const r = report(q);
    assert.ok(r.selected);
    assert.equal(r.goals.length, r.selected.count);
    assert.equal(comboParams(r.filters).toString(), q);
    for (const locale of siteLanguages) {
      const href = comboHref(locale, r.filters);
      assert.equal(languageHref(href.split('?')[0], new URLSearchParams(q)), href);
      for (const square of [true, false]) {
        const image = new URL(comboImage(locale, r.filters, square), 'https://www.yamalverse.com');
        assert.equal(comboQuery(image.searchParams)?.toString(), q);
      }
    }
  }
  for (const q of ['partner=espn-0', 'direction=both', 'direction=to-yamal&direction=from-yamal']) {
    assert.equal(comboQuery(new URLSearchParams(q)), null);
  }
});
