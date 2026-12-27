import test from 'node:test';
import assert from 'node:assert/strict';
import { matchCard } from './matchCard.ts';
import { matchSocialImage, previewVersion } from './matchPreview.ts';
import { cardPath, FORMATS, matchShareUrl, parseCardPath } from './matchCardFormat.ts';
import { siteLanguages } from './siteLanguages.ts';

const fixture = {
  id: 42, team: 'Spain', opponent: 'France', competition: 'UEFA Nations League', date: '2025-06-05',
  rating: '9.7', result_score: '5–4', minutes: 87, goals: 2, assists: 0,
  take_ons_successful: 4, take_ons_attempted: 7, pass_completion_pct: 83.33, passes_attempted: 24,
  key_passes: 3, big_chances_created: null, fouls_drawn: 0, shots_total: 5, touches: 56,
};

test('both languages keep the team-first result, zero assists and unavailable grades distinct', () => {
  const english = matchCard(fixture, 'en');
  const spanish = matchCard(fixture, 'es');
  assert.equal(english.result, '5–4');
  assert.equal(spanish.result, english.result);
  assert.equal(spanish.team, 'España');
  assert.equal(spanish.opponent, 'Francia');
  assert.equal(spanish.grade, '9,7');
  assert.equal(spanish.headline[1].value, 0);
  assert.equal(spanish.details[2].value, '83,3%');
  assert.equal(english.details.find(row => row.label === 'Fouls drawn')?.value, 0);
  const blank = matchCard({ ...fixture, rating: null, minutes: null, result_score: null,
    take_ons_attempted: null, passes_attempted: 0, key_passes: null }, 'en');
  assert.equal(blank.grade, '–');
  assert.equal(blank.result, 'vs');
  assert.equal(blank.headline[2].value, '–');
  assert.deepEqual(blank.details.map(x => x.label), ['Fouls drawn', 'Shots', 'Touches']);
});

test('localized cards omit missing touches but retain confirmed zeros and later backfills', () => {
  for (const lang of siteLanguages) {
    const label = { en: 'Touches', es: 'Toques', fr: 'Ballons touchés', pt: 'Toques na bola', ca: 'Tocs de pilota' }[lang];
    const touches = (id: number, value: number | null) =>
      matchCard({ ...fixture, id, touches: value }, lang).details.find(detail => detail.label === label)?.value;
    assert.equal(touches(133, 0), undefined);
    assert.equal(touches(133, 42), 42);
    assert.equal(touches(135, 0), 0);
    assert.equal(touches(135, null), undefined);
  }
});

test('match preview metadata points at a localized PNG with meaningful alt text', () => {
  const results = {
    en: 'Spain 5–4 France', es: 'España 5–4 Francia', fr: 'Espagne 5–4 France',
    pt: 'Espanha 5–4 França', ca: 'Espanya 5–4 França',
  };
  for (const lang of siteLanguages) {
    const picture = matchSocialImage(fixture, lang);
    assert.equal(picture.url, 'https://www.yamalverse.com/cards/match/42/' + lang + '-preview.png');
    assert.ok(picture.alt.includes(results[lang]));
    assert.equal(picture.width, 1200);
    assert.equal(picture.height, 630);
    for (const format of ['preview', 'square', 'portrait', 'story'] as const) {
      assert.deepEqual(parseCardPath('42', cardPath(42, lang, format).split('/').at(-1) ?? ''), { id: 42, locale: lang, format });
    }
  }
  assert.deepEqual([FORMATS.square.height, FORMATS.portrait.height, FORMATS.story.height], [1080, 1350, 1920]);
});

test('new card translations keep the display language for link shares, grades and reported zeroes', () => {
  const copy = {
    fr: ['fr/matchs', 'Ligue des nations', 'Passes décisives', 'Passes clés', 'Fautes subies', 'Note'],
    pt: ['pt/jogos', 'Liga das Nações', 'Assistências', 'Passes-chave', 'Faltas sofridas', 'Nota'],
    ca: ['ca/partits', 'Lliga de les Nacions', 'Assistències', 'Passades clau', 'Faltes rebudes', 'Nota'],
  };
  for (const lang of ['fr', 'pt', 'ca'] as const) {
    const [path, competition, assists, key, fouls, rating] = copy[lang];
    const card = matchCard(fixture, lang);
    assert.equal(matchShareUrl(fixture.id, lang), 'https://www.yamalverse.com/' + path + '/42?utm_source=statcard&utm_medium=share');
    assert.equal(card.competition, competition);
    assert.ok(card.alt.includes(rating + ': 9,7'));
    assert.ok(card.alt.includes(assists + ': 0'));
    assert.deepEqual(card.details[1], { label: key, value: 3 });
    assert.equal(card.details.find(entry => entry.label === fouls)?.value, 0);
  }
});

test('card endpoint accepts only canonical positive integer IDs and supported file variants', () => {
  for (const id of ['0', '1.2', '-4', '01', '2147483648', '1e2', ' 1']) {
    assert.equal(parseCardPath(id, 'es-square.png'), null);
  }
  for (const name of ['de-story.png', 'pt-BR-story.png', 'es-square.svg', 'en-anything.png', 'square.png', 'en-preview.png/']) {
    assert.equal(parseCardPath('1', name), null);
  }
});

test('a correction or a new game always bypasses the pre-rendered match card', () => {
  const version = previewVersion(fixture);
  const archive = { '42': version };
  const preview = (row: typeof fixture) => matchSocialImage(row, 'pt', archive).url;
  assert.equal(preview(fixture), 'https://www.yamalverse.com/card-archive/42/' + version + '/pt-preview.png');
  assert.match(preview({ ...fixture, rating: '9.8' }), /\/cards\/match\/42\/pt-preview.png$/);
  assert.match(preview({ ...fixture, id: 43 }), /\/cards\/match\/43\/pt-preview.png$/);
});
