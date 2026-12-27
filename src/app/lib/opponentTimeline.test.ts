import assert from 'node:assert/strict';
import test from 'node:test';
import archive from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import type { RecordMatch } from './competitionRecords';
import { buildHeadToHead } from './headToHead.ts';
import { OPPONENT_PROFILES, profileForOpponent } from './opponents.ts';
import { opponentPreview, opponentTimeline, readOpponentPreview } from './opponentTimeline.ts';

const matches: RecordMatch[] = archive.reports.map(g => ({
  id: g.id, team: g.team, opponent: g.opponent, date: g.date, competition: g.competition, result_score: g.score,
  type: g.team === 'Spain' ? 'International' : 'Club', result_outcome: null, season: null, year: null, round: null,
  goals: g.goals.filter(e => e.role === 'goal').length, assists: g.goals.filter(e => e.role === 'assist').length,
  minutes: null, rating: null,
}));

for (const [name, slug, count, goals, assists] of [
  ['Athletic Bilbao', 'athletic-club', 10, 4, 2], ['Real Betis Balompié', 'real-betis', 8, 3, 4],
  ['Villarreal CF', 'villarreal', 7, 5, 3],
] as const) {
  test(name + ' contributions reconcile chronologically with archived meetings', () => {
    const profile = profileForOpponent(name, 'Club');
    assert.ok(profile);
    assert.equal(profile.slug, slug);
    const report = buildHeadToHead(profile, matches);
    assert.ok(report);
    const timeline = opponentTimeline(report.matches);
    assert.equal(timeline.length, count);
    assert.deepEqual(timeline.map(m => m.id), report.matches.map(m => m.id).toReversed());
    const events = timeline.flatMap(m => m.events ?? []);
    assert.equal(events.filter(e => e.kind === 'goal').length, goals);
    assert.equal(events.filter(e => e.kind === 'assist').length, assists);
    assert.ok(timeline.every(m => m.events?.length === m.total && m.events.every(e => e.match === m.id)));
    assert.ok(events.some(e => e.impact === 'level' || e.impact === 'equalizer'));
    const first = report.matches[0];
    assert.equal(opponentTimeline([{ ...first, assists: null }])[0].total, null);
    assert.equal(opponentTimeline([{ ...first, result_score: '9-9' }])[0].events, null);
  });
}

test('previews accept only named, localized profiles and supported aspect ratios', () => {
  for (const profile of OPPONENT_PROFILES) {
    for (const locale of ['en', 'es'] as const) {
      for (const square of [false, true]) {
        const url = new URL(opponentPreview(profile.slug, locale, square), 'https://www.yamalverse.com');
        assert.equal(url.searchParams.get('format'), square ? 'square' : null);
        assert.deepEqual(readOpponentPreview(url.searchParams), { locale, profile });
      }
    }
  }
  for (const bad of ['opponent=x&locale=en', 'opponent=real-betis&locale=pt', 'opponent=psg&locale=es&goals=88',
    'opponent=psg&locale=en&locale=es', 'opponent=france&locale=en&format=tall']) {
    assert.equal(readOpponentPreview(new URLSearchParams(bad)), null);
  }
});
