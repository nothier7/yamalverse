import assert from 'node:assert/strict';
import test from 'node:test';
import { siteLanguages } from './siteLanguages.ts';
import { teammateSelection } from './teammateSelection.ts';
import { readTeammatePreview, teammatePreviewUrl } from './teammatePreview.ts';

const game = {
  id: 1, date: '2025-05-11', match: 330, opponent: 'Real Madrid', team: 'club',
  period: '2024/25', competition: 'La Liga', goals: 1, assists: 2, minutes: 90,
} as const;
const archive: Parameters<typeof teammateSelection>[0] = {
  starts: [{ ...game, teammates: [250465], rating: 8 }],
  pitch: [{ ...game, end: 90, overlaps: [[250465, 0, 58, 1, 0]] }],
  players: { 250465: 'Pedri' }, verified: 1, appearances: 1, through: game.date,
};

test('teammate previews recover the selected stats without analytics tags or user text', () => {
  for (const locale of siteLanguages) for (const mode of ['starts', 'pitch']) {
    const query = (mode === 'pitch' ? 'view=pitch&' : '') + 'team=club&period=2024%2F25&partner=250465';
    const selection = teammateSelection(archive, new URLSearchParams(query + '&utm_source=statcard&goals=45'));
    assert.ok(selection);
    const url = teammatePreviewUrl(locale, selection);
    assert.equal(url, '/teammates-preview?locale=' + locale + '&' + query);
    const request = readTeammatePreview(new URL(url, 'https://local.invalid').searchParams);
    assert.equal(request?.locale, locale);
    assert.ok(request);
    const restored = teammateSelection(archive, request.filters);
    assert.deepEqual(restored, selection);
    assert.equal(restored.withPlayer.goals, 1);
    assert.equal(restored.withPlayer.assists, mode === 'pitch' ? 0 : 2);
  }
});

test('image filters cannot change player identity, reuse a missing player, or inject extra fields', () => {
  const base = 'locale=en&partner=250465';
  for (const query of ['locale=en', 'partner=1', 'locale=it&partner=1', 'locale=en&partner=00',
    'locale=fr&partner=9.1', 'locale=fr&partner=12345678901', base + '&view=other',
    base + '&team=club&team=club', base + '&period=2024-25', base + '&partner=1',
    base + '&locale=es', base + '&name=Sam', base + '&club=Barca', base + '&utm_source=statcard',
    base + '&competition=unknown', base + '&competition=constructor', base + '&competition=laliga&competition=ucl']) {
    assert.equal(readTeammatePreview(new URLSearchParams(query)), null, query);
  }
  for (const query of ['partner=11', 'partner=250465&team=international', 'partner=250465&period=2027']) {
    const request = readTeammatePreview(new URLSearchParams('locale=en&' + query));
    assert.ok(request);
    assert.equal(teammateSelection(archive, request.filters), null);
  }
});
