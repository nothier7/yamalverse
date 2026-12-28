import assert from 'node:assert/strict';
import test from 'node:test';
import { teammateCard, type TeammateSelection } from './teammateCard.ts';
import { localizedPath, siteLanguages } from './siteLanguages.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';
import { arrivalAction } from './engagement.ts';

const selection = {
  name: 'Pedri', mode: 'starts', team: 'international', period: '', competition: '',
  query: 'team=international&partner=250465&extra=omit',
  withPlayer: { count: 19, goals: 4, assists: 9, minutes: 1405, per90: 90 * 13 / 1405 },
  withoutPlayer: { count: 14, goals: 6, assists: 4, minutes: 1201, per90: 90 * 10 / 1201 },
} satisfies TeammateSelection;

test('Teammate shares keep the chosen language, mode, partner and period without copying unrelated query data', () => {
  for (const locale of siteLanguages) {
    for (const mode of ['starts', 'pitch'] as const) {
      const card = teammateCard(locale, { ...selection, mode, team: 'club', period: '2025/26', name: 'Marc-André ter Stegen' });
      assert.ok(card.title.endsWith('Marc-André ter Stegen'));
      assert.ok(card.post.caption.includes(card.mode));
      assert.ok(card.context.includes('2025/26'));
      assert.equal(card.filename, 'yamal-marc-andre-ter-stegen-' + mode + '-club-2025-26-' + locale + '.png');
      const url = new URL(card.post.url);
      assert.equal(url.origin, SITE_ORIGIN);
      assert.equal(url.pathname, localizedPath('/teammates', locale));
      assert.equal(url.searchParams.get('partner'), '250465');
      assert.equal(url.searchParams.get('team'), 'club');
      assert.equal(url.searchParams.get('view'), mode === 'pitch' ? 'pitch' : null);
      assert.equal(url.searchParams.get('period'), '2025/26');
      assert.ok(!url.searchParams.has('extra'));
      assert.equal(arrivalAction(url), 'arrival');
    }
  }
});

test('Spain start split preserves sample size, Opta assists, localized rates and paired bar scales', () => {
  const card = teammateCard('en', selection);
  assert.equal(card.left.rate, '0.83');
  assert.equal(card.right.rate, '0.75');
  assert.equal(teammateCard('fr', selection).right.rate, '0,75');
  assert.deepEqual(card.rows.map(r => [r.label, r.left.value, r.right.value]), [
    ['Starts', '19', '14'], ['Minutes', '1,405', '1,201'], ['Goals', '4', '6'], ['Assists', '9', '4'],
  ]);
  assert.equal(card.rows[2].left.fraction, 4 / 6);
  assert.equal(card.rows[2].right.fraction, 1);
  assert.ok(card.alt.includes('Assists: 9 / 4'));
});

test('short, unavailable and empty samples never turn into zero rates or false contributions', () => {
  const empty = { count: 0, goals: 0, assists: 0, minutes: null, per90: null };
  for (const minutes of [null, 0, 89]) {
    const card = teammateCard('en', { ...selection, mode: 'pitch',
      withPlayer: { ...empty, count: 1, minutes, goals: 1 }, withoutPlayer: empty });
    assert.equal(card.left.rate, '–');
    assert.equal(card.right.rate, '–');
    assert.equal(card.rows[0].label, 'Matches');
    assert.equal(card.rows[2].left.value, '1');
    assert.equal(card.rows[3].left.value, '0');
    assert.equal(card.rows[3].right.value, '–');
    assert.ok(card.rows.every(r => Number.isFinite(r.left.fraction) && r.right.fraction === 0));
    assert.doesNotMatch(card.post.caption, /null|NaN|undefined/);
  }
});
