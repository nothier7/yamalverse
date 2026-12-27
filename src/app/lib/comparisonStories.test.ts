import assert from 'node:assert/strict';
import test from 'node:test';
import { storyDetail, storySummary } from '../comparison/storyCopy.ts';
import { birthday, type Game } from './careerRace.ts';
import { comparisonStory, storyChart, storyPath } from './comparisonStories.ts';
import { storySlug, storySlugs } from './comparisonStorySlugs.ts';
import { messiArchive } from './messiArchive.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';
import { canonicalPath, localizedPath, siteAlternates, siteLanguages } from './siteLanguages.ts';

const game: Game = { date: '2023-04-29', type: 'Club', goals: 0, assists: 0, minutes: 10, opponent: 'Betis' };
const rivals = { messi: messiArchive, ronaldo: ronaldoArchive };
const yamal = Array.from({ length: 150 }, (_, i) => ({
  ...game, date: new Date(Date.parse(game.date) + i * 86_400_000).toISOString().slice(0, 10),
  goals: i < 40 ? 1 : 0, assists: i < 49 ? 1 : 0,
}));

test('birthdays include games on the cutoff, not games the day after', () => {
  const archive = { ...rivals, yamal: [game, { ...game, date: '2026-07-13' }, { ...game, date: '2026-07-14' }] };
  const story = comparisonStory('age-19', archive);
  assert.ok(story);
  assert.deepEqual(story.entries.map(e => e.games), [2, 44, 55]);
  assert.equal(story.entries[1].last.opponent, 'Mexico');
  assert.deepEqual(story.entries.map(e => e.added), [0, 16, 4]);
  assert.equal(story.query.get('at'), String(birthday(19)));
  assert.equal(comparisonStory('age-18', archive)?.entries[2].last.date, '2003-02-05');
  assert.equal(comparisonStory('age-19', { ...rivals, yamal: [game] }), null);
});

test('fixed stories cannot silently clamp to shorter or incomplete archives', () => {
  const story = comparisonStory('first-150-games', { ...rivals, yamal: yamal.toReversed() });
  assert.ok(story);
  assert.deepEqual(story.entries.map(e => [e.goals, e.assists, e.value]), [[40,49,89],[58,31,89],[30,26,56]]);
  assert.match(storySummary(story, 'en'), /18 more assists/);
  assert.match(storyDetail(story, 'en'), /101–150.*Messi 36 and Ronaldo 20/);
  assert.equal(comparisonStory('first-150-games', { ...rivals, yamal: yamal.slice(1) }), null);
  assert.equal(comparisonStory('first-100-games', { ...rivals, yamal: [{ ...game, assists: null }, ...yamal] }), null);
  const unknown = comparisonStory('first-100-games', { ...rivals, yamal: [{ ...game, minutes: null }, ...yamal] });
  assert.equal(unknown?.entries[0].minutes, null);
  assert.deepEqual(unknown?.entries.slice(1).map(e => e.ga), [53, 36]);
});

test('50 contributions counts the full crossing match independently for each player', () => {
  const story = comparisonStory('50-goal-contributions', { ...rivals, yamal: yamal.slice(0, 25) });
  assert.ok(story);
  assert.deepEqual(story.entries.map(e => [e.value, e.ga]), [[25,50],[98,51],[137,52]]);
  assert.deepEqual(story.entries.map(e => e.previousGames), [13,69,83]);
  assert.equal(story.query.get('at'), '25');
  assert.equal(story.maximum, 137);
  assert.equal(comparisonStory('50-goal-contributions', { ...rivals, yamal: yamal.slice(0, 24) }), null);
});

test('every story has five equivalent language paths and a locale-specific preview', () => {
  for (const slug of storySlugs) {
    const english = storyPath(slug, 'en');
    for (const locale of siteLanguages) {
      const localized = storyPath(slug, locale);
      assert.equal(localizedPath(english, locale), localized);
      assert.equal(canonicalPath(localized), english);
      assert.equal(siteAlternates(english, locale).canonical, localized);
      assert.equal(storyChart(slug, locale), english + '/chart?locale=' + locale);
    }
  }
  assert.equal(storySlug('age-20'), undefined);
  assert.equal(storySlug('first-100-games/chart'), undefined);
});
