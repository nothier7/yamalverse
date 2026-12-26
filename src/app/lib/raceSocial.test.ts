import assert from 'node:assert/strict';
import test from 'node:test';
import { birthday, buildMatchup, compareAt, type Game } from './careerRace.ts';
import { comparisonSocial, readRaceQuery } from './raceSocial.ts';
import { parsePreviewParams } from './comparisonPreview.ts';
import { raceMatch, raceOpponent, racePath, cutoff, rate, teams } from './careerRaceLabels.ts';
import { languageHref } from './locale.ts';

const game: Game = { date: '2023-04-29', opponent: 'Betis', goals: 0, assists: 1, minutes: 9, type: 'Club' };
const race = buildMatchup([game], { rival: 'messi', archive: [{ ...game, date:'2004-10-16', assists: null }] }, 'games', 'club');

test('localized comparisons preserve filters, match routes and preview language', () => {
  const selection = readRaceQuery({ mode:'games', team:'club', stat:'assists', at:'1' });
  const query = 'mode=games&team=club&stat=assists&at=1';
  const archive = {
    messi: [{ ...game, date:'2004-10-16', assists:0 }],
    ronaldo: [{ ...game, date:'2002-08-14', assists:2 }],
  };
  for (const [lang, path, opponent, age, metric] of [
    ['fr','/fr/matchs/42','Hongrie','18 ans et 1 jour','Passes décisives'],
    ['pt','/pt/jogos/42','Hungria','18 anos e 1 dia','Assistências'],
    ['ca','/ca/partits/42','Hongria','18 anys i 1 dia','Assistències'],
  ] as const) {
    assert.equal(raceMatch(42,lang),path);
    assert.equal(raceOpponent('Hungary',lang),opponent);
    assert.equal(cutoff('age',birthday(18)+1,lang),age);
    assert.equal(rate(1.2,lang),'1,20');
    assert.notEqual(teams(lang,'both').club,teams(lang,'messi').club);
    for (const rival of ['messi','ronaldo','both'] as const) {
      const localized = '/'+lang+racePath(rival,'en')+'?'+query;
      assert.equal(languageHref(racePath(rival,lang), new URLSearchParams(query)), localized);
      const matchup = buildMatchup([game], rival === 'both'
        ? { rival, archive } : { rival, archive:archive[rival] }, selection.mode, selection.team);
      const social = comparisonSocial(compareAt(matchup,1),selection,rival,lang);
      assert.equal(social.url,localized);
      assert.ok(social.image.alt.includes(metric));
      assert.equal(social.image.alt.includes('Lionel Messi 0'), rival !== 'ronaldo');
      assert.equal(social.image.alt.includes('Cristiano Ronaldo 2'), rival !== 'messi');
      const params = new URL(social.image.url,'https://www.yamalverse.com').searchParams;
      assert.deepEqual(parsePreviewParams(params),{locale:lang,rival,selection});
    }
  }
});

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
