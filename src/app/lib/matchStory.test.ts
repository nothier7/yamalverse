import test from 'node:test';
import assert from 'node:assert/strict';
import fixtures from '../../../scripts/backfills/score-sequences.json' with { type: 'json' };
import stints from '../../../scripts/backfills/espn-substitutions.json' with { type: 'json' };
import { siteLanguages } from './siteLanguages.ts';
import { matchCompetition, matchStory, type StoryMatch } from './matchStory.ts';

function row(id: number): StoryMatch {
  const game = fixtures.reports.find(f => f.id === id);
  const stint = stints.reports.find(f => f.id === id);
  assert.ok(game && stint);
  return {
    id, date: game.date, team: game.team, opponent: game.opponent, competition: game.competition,
    result_score: game.score, start: stint.change?.action !== 'on', goals: game.goals.filter(g => g.role === 'goal').length,
    assists: game.goals.filter(g => g.role === 'assist').length, minutes: null, rating: null,
    type: game.team === 'Barcelona' ? 'Club' : 'International', season: null, year: null,
    location: null, round: null, result_outcome: null, yellow_cards: null, red_cards: null,
    take_ons_attempted: null, take_ons_successful: null, shots_total: null,
  };
}

test('credits the scorer, not Yamal, on a stoppage-time equaliser and uses the team-first running score', () => {
  const game = row(193);
  const story = matchStory(game, 'en');
  assert.match(story[0], /set up Robert Lewandowski.*equaliser.*45\+6′.*1–1/);
  assert.match(matchStory(row(222), 'fr')[0], /Frenkie de Jong.*3′.*1–0/);
  assert.match(matchStory(row(161), 'en')[0], /32′.*2–1/);
  assert.match(matchStory(row(161), 'en')[0], /Jules Koundé/);
  assert.doesNotMatch(matchStory(row(148), 'en').join(' '), /Joselu|Merino/);
});

test('substitute context uses the actual score when Yamal came on, not his rating or the final score', () => {
  const cameo = row(151);
  assert.equal(cameo.start, false);
  assert.match(matchStory(cameo, 'en')[0], /came on.*90′.*2–1/);
  assert.match(matchStory(row(129), 'en')[0], /came on.*0–0/);
  assert.match(matchStory(row(314), 'es')[0], /Yamal.*xG.*FotMob/);
});

test('knockout snippets distinguish the final from other games without duplicating the competition', () => {
  const final = { ...row(314), round: 'Final' };
  assert.deepEqual(siteLanguages.map(lang => matchCompetition(final, lang)), [
    'FIFA World Cup final', 'Mundial · Final', 'Coupe du monde · Finale', 'Copa do Mundo · Final', 'Mundial · Final',
  ]);
  assert.equal(matchCompetition({ ...row(313), round: 'Semifinals' }, 'en'), 'FIFA World Cup semi-final');
  assert.equal(matchCompetition({ ...row(130), round: 'Matchweek 2' }, 'en'), 'La Liga');
  assert.match(matchStory(row(130), 'en')[1], /^He went off at 85′/);
});

test('withholds context for mismatched or unverified evidence', () => {
  const game = row(193);
  for (const correction of [{ assists: null }, { assists: 0 }, { id: 151 }, { date: '2024-08-18' },
    { team: 'Spain' }, { result_score: '1–2' }, { competition: 'Copa del Rey' }, { opponent: 'Barcelona' }]) {
    assert.deepEqual(matchStory({ ...game, ...correction }, 'en'), []);
  }
  assert.deepEqual(matchStory({ ...row(151), start: true }, 'en'), []);
  assert.deepEqual(matchStory({ ...row(314), shots_total: 0 }, 'en'), []);
});

test('all five languages use the same verified events across the complete historical archive', () => {
  let contributions = 0;
  for (const { id, goals } of fixtures.reports) {
    const match = row(id);
    const events = goals.filter(e => e.role);
    contributions += events.length;
    const translations = siteLanguages.map(lang => matchStory(match, lang));
    assert.equal(new Set(translations.map(lines => lines.join(' '))).size, 5, String(id));
    for (const lines of translations) {
      assert.match(lines[0], /Lamine Yamal/);
      assert.doesNotMatch(lines.join(' '), /null|undefined|NaN/);
      for (const e of events) assert.ok(lines.some(line => line.includes(e.minute + (e.added ? '+' + e.added : '') + '′')));
    }
  }
  assert.equal(contributions, 148);
});
