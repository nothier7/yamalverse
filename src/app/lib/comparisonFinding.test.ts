import test from 'node:test';
import assert from 'node:assert/strict';
import { buildMatchup, compareAt, readSelection, type Game, type Matchup, type Metric } from './careerRace.ts';
import { comparisonFinding, comparisonPost } from './comparisonFinding.ts';
import { comparisonStory } from './comparisonStories.ts';
import { storySlugs } from './comparisonStorySlugs.ts';
import { arrivalAction, engagementSurface } from './engagement.ts';
import { messiArchive } from './messiArchive.ts';
import { raceMoments } from './raceMoments.ts';
import { ronaldoArchive } from './ronaldoArchive.ts';
import { siteLanguages } from './siteLanguages.ts';
import { draftLinks } from './socialPost.ts';
import { storyPost } from '../comparison/storyCopy.ts';

const rivals = { messi: messiArchive, ronaldo: ronaldoArchive };
const yamal: Game[] = Array.from({ length: 150 }, (_, i) => ({
  type: 'Club', date: new Date(Date.UTC(2023, 3, 29 + i * 8)).toISOString().slice(0, 10),
  goals: i < 40 ? 1 : 0, assists: i < 49 ? 1 : 0, minutes: 90, opponent: 'Example',
}));

function verifyPost(post: ReturnType<typeof comparisonPost> | ReturnType<typeof storyPost>) {
  const url = new URL(post.url);
  assert.equal(arrivalAction(url), 'finding_arrival');
  const drafts = draftLinks(post);
  for (const link of Object.values(drafts)) assert.deepEqual(new URL(link).searchParams.getAll('url'), [post.url]);
  assert.equal(new URL(drafts.x).searchParams.get('text'), post.caption);
  assert.ok(post.caption.length < 250);
  return url;
}

function fullRace(rival: Matchup) {
  return buildMatchup(yamal, rival === 'both' ? { rival, archive: rivals } : { rival, archive: rivals[rival] }, 'games', 'all');
}

for (const locale of siteLanguages) {
  test(locale + ': two head-to-heads and the trio retain the stat, scope, cutoff and lineup', () => {
    for (const rival of ['messi', 'ronaldo', 'both'] as const) {
      const race = fullRace(rival);
      const score = compareAt(race, 150);
      for (const stat of ['ga', 'goals', 'assists'] as const) {
        const view = { race, score, stat, locale };
        const result = comparisonFinding(view, raceMoments(race, stat));
        const post = comparisonPost(view, result);
        const url = verifyPost(post);
        assert.deepEqual(readSelection(url.searchParams), { mode: 'games', team: 'all', at: 150, stat });
        assert.equal(engagementSurface(url.pathname), 'yamal-vs-' + (rival === 'both' ? 'messi-vs-ronaldo' : rival));
        if (rival !== 'ronaldo' && stat === 'ga') {
          assert.equal(result?.kind, 'tie');
          assert.match(post.caption, /Yamal 89 .*Messi 89/);
          assert.match(post.caption, /40 \+ 49.*58 \+ 31/);
        }
        assert.equal(!!result?.story, rival === 'both' && stat === 'ga');
      }
    }
  });

  test(locale + ': milestone drafts use all localized story URLs and correct units', () => {
    for (const slug of storySlugs) {
      const next50 = Array.from({ length: 50 }, (_, i) => ({
        ...yamal[0], date: new Date(Date.UTC(2026, 8, 1 + i)).toISOString().slice(0, 10), goals: i < 48 ? 1 : 0, assists: 0,
      }));
      const story = comparisonStory(slug, { yamal: [...yamal, ...next50], ...rivals });
      assert.ok(story);
      const post = storyPost(story, locale);
      const url = verifyPost(post);
      assert.equal(engagementSurface(url.pathname), 'milestones');
      assert.equal(url.pathname, (locale === 'en' ? '' : '/' + locale) + '/yamal-vs-messi-vs-ronaldo/' + slug);
      if (slug === 'first-50-games') assert.match(post.caption, /Messi 20 .*Ronaldo 11/);
      if (slug === 'first-200-games') assert.match(post.caption, /Messi 138 .*Ronaldo 78/);
      if (slug === '100-goal-contributions') assert.match(post.caption, /100.*\n.*Messi 159 .*Ronaldo 236/);
      if (slug === '50-goal-contributions') assert.match(post.caption, /Messi 98 .*Ronaldo 137/);
    }
  });
}

test('no invented ties, delayed swings or recurring milestone crossings', () => {
  const games = (goals: (number | null)[]) => goals.map((n, i) => ({ ...yamal[i], goals: n, assists: 0 }));
  const race = buildMatchup(games([0, 1, 2, 0, 7, 0, null]),
    { rival: 'messi', archive: games([0, 1, 1, 0, 1, 1, 1]) }, 'games', 'club');
  const at = (position: number, stat: Metric = 'goals') => comparisonFinding({
    score: compareAt(race, position), stat, race, locale: 'en',
  }, raceMoments(race, stat));
  assert.equal(at(1), null);
  assert.equal(at(2)?.kind, 'tie');
  assert.equal(at(3)?.kind, 'swing');
  assert.match(at(3)?.detail ?? '', /1–1 → 3–2/);
  assert.equal(at(4), null);
  assert.equal(at(5)?.kind, 'milestone');
  assert.equal(at(6), null);
  assert.equal(at(7), null);
  assert.equal(at(3, 'assists'), null);
});
