import assert from 'node:assert/strict';
import test from 'node:test';
import { localizedPath, siteLanguages } from './siteLanguages.ts';
import { teammatesArchive } from './teammatesArchive.ts';
import { readTeammatePreview } from './teammatePreview.ts';
import { teammateSearch, teammateSelection, teammateSocial, teammateView } from './teammateSelection.ts';

const fixture = { id: 1, date: '2025-09-02', match: 101, opponent: 'Madrid', competition: 'La Liga', minutes: 90, goals: 1, assists: 1 };
const archive = {
  ...teammatesArchive([]),
  players: { 1: 'Pau Cubarsí', 250465: 'Pedri' },
  starts: [{ ...fixture, rating: null, teammates: [1, 250465], team: 'club', period: '2025/26' }],
  pitch: [
    { ...fixture, end: 90, overlaps: [[1, 0, 90, 1, 1], [250465, 0, 45, 0, 1]], team: 'club', period: '2025/26' },
    { ...fixture, id: 2, end: 90, overlaps: [[250465, 0, 90, 1, 1]], team: 'international', period: '2025', competition: 'WCQ' },
  ],
} satisfies ReturnType<typeof teammatesArchive>;

test('Next and browser filters resolve the same player, mode and sample before hydration', () => {
  const query = { partner: '250465', view: 'pitch', team: 'club', period: '2025/26', utm_source: 'statcard', extra: 'ignored' };
  const initial = teammateSearch(query);
  assert.equal(initial, 'view=pitch&team=club&period=2025%2F26&partner=250465');
  const selected = teammateSelection(archive, new URLSearchParams(initial));
  assert.deepEqual(selected, teammateSelection(archive, new URLSearchParams(query)));
  assert.equal(selected?.name, 'Pedri');
  assert.equal(selected?.withPlayer.minutes, 45);
  assert.equal(selected?.withPlayer.per90, null);
  assert.equal(teammateSelection(archive, new URLSearchParams('partner=250465'))?.withPlayer.minutes, 90);
  assert.equal(teammateSelection(archive, new URLSearchParams())?.name, 'Pau Cubarsí');
  assert.equal(teammateSearch({ utm_source: 'statcard', other: 'unknown' }), '');
});

test('valid team and year pin the default partner in five localized social and image links', () => {
  const params = new URLSearchParams('view=pitch&team=international&period=2025');
  const selected = teammateSelection(archive, params);
  assert.ok(selected);
  assert.equal(selected.query, params + '&partner=250465');
  for (const locale of siteLanguages) {
    const social = teammateSocial(locale, selected);
    assert.equal(social.url, localizedPath('/teammates', locale) + '?' + selected.query);
    assert.match(social.title, /Lamine Yamal × Pedri/);
    assert.ok(social.description.includes('2025'));
    assert.equal(social.image.url, '/teammates-preview?locale=' + locale + '&' + selected.query);
    const image = readTeammatePreview(new URL(social.image.url, 'https://example.org').searchParams);
    assert.ok(image);
    assert.deepEqual(teammateSelection(archive, image.filters), selected);
  }
});

test('ambiguous or unavailable filters never advertise a different player or sample', () => {
  for (const filter of [
    'partner=2', 'partner=', 'team=unknown', 'period=2020', 'view=other', 'view=pitch&team=club&period=2025',
    'view=pitch&team=international&partner=1', 'partner=1&partner=250465', 'view=pitch&view=pitch',
    'view=pitch&competition=wcq&partner=1', 'view=pitch&competition=laliga&period=2025',
    'competition=bad', 'competition=', 'competition=laliga&competition=laliga', 'team=club&competition=wcq',
    teammateSearch({ partner: ['250465', '1'] }), teammateSearch({ team: 'club', partner: 'a'.repeat(100) }),
  ]) {
    const params = new URLSearchParams(filter);
    assert.equal(teammateView(archive, params), null, filter);
    assert.equal(teammateSelection(archive, params), null, filter);
  }
  assert.equal(teammateSelection({ ...archive, pitch: [] }, new URLSearchParams('view=pitch')), null);
  assert.equal(teammateSelection(teammatesArchive([]), new URLSearchParams()), null);
});
