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

test('the Atlético share highlights a goal in 62 minutes and fills the remaining space with positive contributions', () => {
  const card = matchCard({
    id: 322, date: '2026-12-02', team: 'Barcelona', opponent: 'Atletico Madrid', competition: 'La Liga',
    result_score: '2-1', rating: '8.2', goals: 1, assists: 0, minutes: 62, take_ons_successful: 7,
    take_ons_attempted: 14, key_passes: 0, big_chances_created: 0, pass_completion_pct: 72,
    passes_attempted: 18, fouls_drawn: 2, shots_total: 3, touches: 46,
  }, 'en');
  assert.equal(card.result, '2–1');
  assert.deepEqual(card.headline, [{ label: 'Goal', value: 1 }, { label: 'Minutes', value: 62 }]);
  assert.deepEqual(card.details, [
    { label: 'Successful dribbles', value: 7 }, { label: 'Fouls drawn', value: 2 }, { label: 'Shots', value: 3 },
  ]);
  assert.deepEqual(card.preview, [...card.headline, card.details[0]]);
  assert.match(card.alt, /Rating: 8.2 · Goal: 1 · Minutes: 62 · Successful dribbles: 7$/);
  assert.doesNotMatch(card.alt, /Assist|Key pass|72%|7\/14/);
});

test('highlight selection preserves the score but never invents metrics, placeholder grades or positive ratios', () => {
  const quiet = { ...fixture, goals: 0, assists: null, result_score: '0-0', rating: '6.9', minutes: 1,
    take_ons_successful: 0, key_passes: 0, passes_attempted: 1, pass_completion_pct: 100, shots_total: 0, touches: 0 };
  const cameo = matchCard(quiet, 'en');
  assert.deepEqual(cameo.headline, [{ label: 'Minute', value: 1 }]);
  assert.equal(cameo.showRating, false);
  assert.equal(cameo.grade, '6.9'); // Still available for manual designs.
  assert.match(cameo.alt, /Spain 0–0 France.*Minute: 1$/);
  assert.doesNotMatch(cameo.alt, /Rating|Assists|Goals/);
  const blank = matchCard({ ...quiet, minutes: null, rating: null, result_score: null, take_ons_successful: 8 }, 'en');
  assert.equal(blank.result, 'vs');
  assert.deepEqual(blank.headline, []);
  assert.deepEqual(blank.details, []);
  assert.deepEqual(blank.preview, []);
  assert.doesNotMatch(blank.alt, /–|Rating|null|undefined/);
});

test('a positive contribution leads instead of a blank goal line and never repeats below', () => {
  const card = matchCard({ ...fixture, rating: '7', goals: 0, take_ons_successful: null, key_passes: 1,
    pass_completion_pct: 87.5 }, 'es');
  assert.equal(card.showRating, true);
  assert.deepEqual(card.headline, [{ label: 'Pase clave', value: 1 }, { label: 'Minutos', value: 87 }]);
  assert.ok(!card.details.some(m => m.label === 'Pase clave'));
  assert.ok(card.details.some(m => m.value === '87,5%'));
});

test('localized cards hide both unverified and recorded zero touches, but show meaningful later backfills', () => {
  for (const lang of siteLanguages) {
    const label = { en: 'Touches', es: 'Toques', fr: 'Ballons touchés', pt: 'Toques na bola', ca: 'Tocs de pilota' }[lang];
    const touches = (id: number, value: number | null) =>
      matchCard({ ...fixture, id, touches: value }, lang).details.find(detail => detail.label === label)?.value;
    assert.equal(touches(133, 0), undefined);
    assert.equal(touches(133, 58), 58);
    assert.equal(touches(135, 0), undefined);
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

test('link shares use localized singular and plural highlights, never zero contributions', () => {
  const copy = {
    en: ['matches', 'Goal', 'Goals', 'Assist', 'Assists', 'Rating: 9.7'],
    es: ['es/partidos', 'Gol', 'Goles', 'Asistencia', 'Asistencias', 'Nota: 9,7'],
    fr: ['fr/matchs', 'But', 'Buts', 'Passe décisive', 'Passes décisives', 'Note: 9,7'],
    pt: ['pt/jogos', 'Gol', 'Gols', 'Assistência', 'Assistências', 'Nota: 9,7'],
    ca: ['ca/partits', 'Gol', 'Gols', 'Assistència', 'Assistències', 'Nota: 9,7'],
  };
  for (const lang of siteLanguages) {
    const [path, goal, goals, assist, assists, rating] = copy[lang];
    const card = matchCard(fixture, lang);
    assert.equal(matchShareUrl(fixture.id, lang), 'https://www.yamalverse.com/' + path + '/42?utm_source=statcard&utm_medium=share');
    assert.ok(card.alt.includes(rating));
    assert.ok(card.alt.includes(goals + ': 2'));
    assert.ok(!card.alt.includes(assists + ': 0'));
    assert.ok(!card.details.some(m => m.value === 0));
    const oneEach = matchCard({ ...fixture, goals: 1, assists: 1 }, lang);
    assert.deepEqual(oneEach.headline.slice(0, 2), [{ label: goal, value: 1 }, { label: assist, value: 1 }]);
    assert.equal(matchCard({ ...fixture, goals: 0, assists: 2 }, lang).headline[0].label, assists);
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
  const old = matchSocialImage(fixture, 'pt', { '42': 'c0c7dc1b6b873e1e' }); // Before highlight selection.
  assert.match(old.url, /\/cards\/match\/42\/pt-preview.png$/);
  const version = previewVersion(fixture);
  const archive = { '42': version };
  const preview = (row: typeof fixture) => matchSocialImage(row, 'pt', archive).url;
  assert.equal(preview(fixture), 'https://www.yamalverse.com/card-archive/42/' + version + '/pt-preview.png');
  assert.match(preview({ ...fixture, rating: '9.8' }), /\/cards\/match\/42\/pt-preview.png$/);
  assert.match(preview({ ...fixture, id: 43 }), /\/cards\/match\/43\/pt-preview.png$/);
});
