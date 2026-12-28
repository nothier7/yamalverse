import assert from 'node:assert/strict';
import test from 'node:test';
import ledger from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import { birthday, buildMatchup, compareAt, readSelection, type Game, type Opponents } from './careerRace.ts';
import { labels, racePath } from './careerRaceLabels.ts';
import { messiArchive } from './messiArchive.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';
import { aggregate } from './pitchAggregate.ts';
import type { Match } from './pitchMatches.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';
import { siteLanguages } from './siteLanguages.ts';
import { artworkPath, comparisonArtwork, readArtwork, topRightArtwork, type Artwork } from './studioArtwork.ts';
import { readView, yamalId } from './topRight.ts';

const yamal: Game[] = ledger.reports.map(({ id, date, opponent, team, goals }) => ({
  id, date, opponent, type: team === 'Spain' ? 'International' : 'Club', minutes: null,
  goals: goals.filter(g => g.role === 'goal').length,
  assists: goals.filter(g => g.role === 'assist').length,
}));
const rivals: Opponents[] = [
  { rival: 'messi', archive: messiArchive },
  { rival: 'ronaldo', archive: ronaldoArchive },
  { rival: 'both', archive: { messi: messiArchive, ronaldo: ronaldoArchive } },
];

function studio(href: string) {
  const url = new URL(href, SITE_ORIGIN);
  assert.equal(url.pathname, '/studio');
  return readArtwork(Object.fromEntries(url.searchParams));
}

function checkLinks(chart: Artwork, project: NonNullable<ReturnType<typeof readArtwork>>) {
  const post = new URL(chart.share);
  assert.equal(post.origin, SITE_ORIGIN);
  assert.equal(post.searchParams.get('utm_source'), 'statcard');
  assert.equal(post.searchParams.get('utm_medium'), 'share');
  post.searchParams.delete('utm_source');
  post.searchParams.delete('utm_medium');
  assert.equal(post.pathname + post.search, chart.report);
  assert.deepEqual(chart.languages.map(l => l.lang), siteLanguages);
  for (const { lang, href } of chart.languages) {
    assert.deepEqual(studio(href), { ...project, locale: lang });
  }
}

test('Studio preserves the chosen comparison, metric, scope and milestone in every language', () => {
  for (const opponents of rivals) for (const mode of ['age', 'games'] as const) {
    const { rival } = opponents;
    const selection = mode === 'age'
      ? { mode, team: 'all', at: birthday(19), stat: 'assists' } as const
      : { mode, team: 'club', at: 100, stat: 'goals' } as const;
    const race = buildMatchup(yamal, opponents, mode, selection.team);
    for (const locale of siteLanguages) {
      const project = { kind: 'comparison', rival, selection, locale } as const;
      assert.deepEqual(studio(artworkPath(project)), project);
      const chart = comparisonArtwork(project, race);
      assert.ok(chart);
      const report = new URL(chart.report, SITE_ORIGIN);
      assert.equal(report.pathname, racePath(rival, locale));
      assert.deepEqual(readSelection(report.searchParams), selection);
      for (const { player, line } of compareAt(race, selection.at).entries) {
        assert.ok(chart.alt.includes(labels[player].name + ': ' + line[selection.stat]));
      }
      checkLinks(chart, project);
      for (const { key, href } of chart.choices) assert.deepEqual(studio(href), { ...project, rival: key });
    }
  }
});

test('the latest comparison freezes at a shared cutoff; unavailable cutoffs are never clamped', () => {
  const race = buildMatchup(yamal, rivals[2], 'age', 'all');
  const project = readArtwork({ graphic: 'comparison', rival: 'both' });
  assert.ok(project?.kind === 'comparison');
  const chart = comparisonArtwork(project, race);
  assert.ok(chart);
  assert.equal(chart.at, race.max);
  checkLinks(chart, { ...project, selection: { ...project.selection, at: race.max } });
  for (const at of [race.min - 1, race.max + 1]) {
    assert.equal(comparisonArtwork({ ...project, selection: { ...project.selection, at } }, race), null);
  }
  assert.equal(comparisonArtwork({ ...project, rival: 'messi' }, race), null);
  assert.equal(comparisonArtwork(project, buildMatchup(yamal, rivals[2], 'games', 'all')), null);
  assert.equal(comparisonArtwork(project, buildMatchup(yamal, rivals[2], 'age', 'club')), null);
});

// Use the same PitchAPI aggregation path as the explorer, with one
// eligible peer, one midfielder and a forward below the minutes cutoff.
const matches: Match[] = Array.from({ length: 5 }, (_, i) => ({
  id: 'm_' + i, date: '2026-01-0' + (i + 1), score: '1-0', league: 'La Liga',
  home: 'Barcelona', homeId: 'home', away: 'Opponent', awayId: 'away', fetched: '2026-01-06',
  lines: [yamalId, 'p_peer', 'p_other', 'p_sub'].map((id, index) => ({
    id, team: 'Barcelona', name: id, minutes: index === 3 ? 60 : 90,
    role: index === 2 ? 'other' : 'forward', goals: index === 1 ? 1 : 0, assists: index ? 0 : 1,
    passes: 3, carries: 1, created: 2, shots: 1, dribbles: 4,
  })),
}));
const snapshot = aggregate(matches, '2025', true);
const pinned = { graphic: 'top-right', season: '2025', league: 'La Liga', pair: 'progression',
  minutes: '450', mode: 'totals', group: 'attackers', pin: 'p_peer' };

test('both Top Right graphics retain player, season, axes and eligible population across language switches', () => {
  for (const chart of ['scatter', 'radar']) for (const locale of siteLanguages) {
    const project = readArtwork({ ...pinned, locale, chart });
    assert.ok(project?.kind === 'top-right');
    const result = topRightArtwork(project, snapshot);
    assert.ok(result);
    const url = new URL(result.report, SITE_ORIGIN);
    assert.equal(url.pathname, (locale === 'en' ? '' : '/' + locale) + '/top-right-lamine');
    assert.deepEqual(readView(url.searchParams), project.view);
    assert.deepEqual(result.snapshot.players.map(p => p.id), [yamalId, pinned.pin]);
    assert.ok(result.alt.includes(pinned.pin));
    checkLinks(result, project);
    for (const { key, href } of result.choices) {
      assert.deepEqual(studio(href), { ...project, view: { ...project.view, chart: key } });
    }
  }
});

test('unfiltered Studio opens the current scatter without a pin and rejects a missing Yamal', () => {
  const project = readArtwork({ graphic: 'top-right' });
  assert.ok(project?.kind === 'top-right');
  const current = aggregate(matches, project.view.season);
  const chart = topRightArtwork(project, current);
  assert.ok(chart);
  assert.equal(chart.view.chart, 'scatter');
  assert.equal(new URL(chart.share).searchParams.has('pin'), false);
  checkLinks(chart, project);
  const withoutYamal = current.players.filter(p => p.id !== yamalId);
  assert.equal(topRightArtwork(project, { ...current, players: withoutYamal }), null);
});

test('a different season, minutes floor or unavailable pin cannot produce a substitute graphic', () => {
  for (const change of [{ season: '2026' }, { minutes: '900' }, { pin: 'p_other' }, { pin: 'p_sub' }, { pin: 'p_absent' }]) {
    const project = readArtwork({ ...pinned, ...change });
    assert.ok(project?.kind === 'top-right');
    assert.equal(topRightArtwork(project, snapshot), null);
  }
});

test('duplicated, malformed or foreign controls are rejected instead of falling back to explorer defaults', () => {
  const comparison = { graphic: 'comparison', rival: 'ronaldo' };
  for (const query of [
    { graphic: 'comparison' }, { ...comparison, rival: 'other' }, { ...comparison, at: '01' },
    { ...comparison, mode: 'minutes' }, { ...comparison, team: 'spain' }, { ...comparison, stat: ['ga','goals'] },
    { ...comparison, goals: '75' }, { ...comparison, locale: 'it' }, { ...comparison, pin: 'p_peer' },
    { ...pinned, graphic: ['top-right','comparison'] }, { ...pinned, chart: 'other' }, { ...pinned, pair: 'other' },
    { ...pinned, minutes: '451' }, { ...pinned, pin: yamalId }, { ...pinned, pin: '' }, { ...pinned, locale: ['en','fr'] },
    { ...pinned, season: '2024' }, { ...pinned, logo: 'external' },
  ]) assert.equal(readArtwork(query), null);
});
