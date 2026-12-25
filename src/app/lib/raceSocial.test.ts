import assert from 'node:assert/strict';
import test from 'node:test';
import { buildMatchup, compareAt, type Game } from './careerRace.ts';
import { comparisonSocial, readRaceQuery } from './raceSocial.ts';
import { parsePreviewParams } from './comparisonPreview.ts';

const game: Game = { date: '2023-04-29', opponent: 'Betis', goals: 0, assists: 1, minutes: 9, type: 'Club' };
const race = buildMatchup([game], { rival: 'messi', archive: [{ ...game, date:'2004-10-16', assists: null }] }, 'games', 'club');

test('page and image agree on cutoff, missing stats, scope and language after stripping tracking', () => {
  const selected = readRaceQuery({ at: '9999', mode: 'games', team: 'club', stat: 'assists', utm_medium: 'share', locale: 'en' });
  const social = comparisonSocial(compareAt(race, selected.at), selected, 'messi', 'es');
  assert.equal(social.url, '/es/yamal-vs-messi?mode=games&team=club&stat=assists&at=1');
  assert.equal(social.image.alt, 'Primer partido · Barcelona · Asistencias: Lamine Yamal 1, Lionel Messi —');
  const preview = new URL(social.image.url, 'https://www.yamalverse.com');
  assert.deepEqual(parsePreviewParams(preview.searchParams), {
    locale: 'es', rival: 'messi', selection: { ...selected, at: 1 },
  });
});

test('duplicate or invalid page filters collapse to the same defaults as the visible chart', () => {
  const selection = readRaceQuery({ at: ['10', '40'], mode: ['age','games'], stat: 'other', team: 'all' });
  assert.deepEqual(selection, { at: null, mode: 'age', team: 'all', stat: 'ga' });
});
