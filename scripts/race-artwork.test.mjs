import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { raceCanvas } from '../src/app/comparison/raceCanvas.ts';
import { portraitFor } from '../src/app/comparison/raceKits.ts';
import { presentation } from '../src/app/comparison/racePresentation.ts';
import { competitiveRace, leagueMetrics, leaguePeriods, leagueRace } from '../src/app/lib/leagueRace.ts';
import { periodFilm } from '../src/app/lib/periodRace.ts';
import { comparisonPack } from './comparison-pack.mjs';
import { loadFont } from './render-comparisons.mjs';

before(loadFont);

async function localImage(path) {
  assert.match(path, /^\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:png|webp)$/);
  const image = await loadImage(fileURLToPath(new URL('../public' + path, import.meta.url)));
  assert.ok(image.width && image.height, 'Empty artwork: ' + path);
  return image;
}

test('every published league entrant has a decodable local crest at every checkpoint', async () => {
  const crests = new Set();
  for (const { id: period } of leaguePeriods) {
    for (const stat of leagueMetrics) {
      const board = leagueRace({ period, stat, locale: 'en' });
      for (const { rows } of board.stops) {
        for (const { context, crest } of rows) {
          assert.ok(crest, 'No crest for ' + context);
          crests.add(crest);
        }
      }
    }
  }
  assert.ok(crests.size);
  await Promise.all(Array.from(crests, localImage));
});

async function verifyReplay(film, time) {
  const canvas = createCanvas(1080, 1920);
  const loaded = new Set();
  const failures = [];
  const draw = raceCanvas(canvas, film, 'en', 'Geist', undefined, async path => {
    try {
      const image = await localImage(path);
      loaded.add(path);
      return image;
    } catch (error) {
      // The renderer deliberately falls back to a shield when offline.
      failures.push(path + ': ' + error.message);
      throw error;
    }
  });
  await draw.ready;
  assert.deepEqual(failures, []);
  assert.ok(loaded.has('/yamal-logo.png'));
  const expected = new Set(presentation(film, 'en').stops.flatMap(s => s.rows.map(r => r.crest)));
  for (const path of expected) assert.ok(loaded.has(path), 'Renderer skipped ' + path);

  draw(time);
  const frame = Buffer.from(canvas.data());
  draw(film.duration);
  assert.ok(!frame.equals(canvas.data()), 'Race did not advance');
  draw(time);
  assert.ok(frame.equals(canvas.data()), 'Seeking changed the same frame');

  const offline = raceCanvas(canvas, film, 'en', 'Geist', undefined, async () => { throw Error('Offline'); });
  await offline.ready;
  offline(time);
  assert.ok(!frame.equals(canvas.data()), 'Decoded artwork was not drawn');
}

test('league export replays the April dribbles sweep pixel for pixel', () => {
  const film = periodFilm(leagueRace({ period: 'year-2026', stat: 'dribbles', locale: 'en' }));
  return verifyReplay(film, 14.1);
});

test('club and country export replays the August tie and new club crest', () => {
  return verifyReplay(periodFilm(competitiveRace('en')), 32.9);
});

test('career export replays a three-player comparison pixel for pixel', () => {
  const { film } = comparisonPack(322).clips[0];
  return verifyReplay(film, 1 + film.interval * 2.4);
});

test('season portraits stay with the club season through an overtake and never spill into Spain', async () => {
  const rows = ['2023/24','2024/25','2025/26','2026/27'].map((id, i) => ({
    id, name:id, value:i, context:'4 games', color:'#8e2145', crest:'/crests/barcelona.png',
  }));
  const film = periodFilm({ kind:'season', title:'Goals', subtitle:'Yamal · Barcelona',
    stops:[{ label:'August', rows },{ label:'September', rows:rows.map((r,i)=>({...r,value:10-i})) }] });
  for (const {rows: standings} of film.stops) {
    for (const row of standings) {
      const portrait = portraitFor(row,'season');
      assert.equal(portrait, 'yamal-' + row.id.slice(0,4));
      await localImage('/race/' + portrait + '.png');
      assert.equal(portraitFor({...row, crest:'/spain.png'},'season'), undefined);
    }
  }
  assert.equal(portraitFor({...rows[0], id:'2022/23'}, 'season'), undefined);
  await verifyReplay(film,2);
});

test('career art follows the July boundary without borrowing Barcelona photos for Spain', () => {
  const row={id:'yamal',crest:'/crests/barcelona.png'};
  assert.equal(portraitFor({...row,date:'2025-06-30'},'career'),'yamal-2024');
  assert.equal(portraitFor({...row,date:'2025-07-01'},'career'),'yamal-2025');
  assert.equal(portraitFor({...row,date:'2025-07-01',crest:'/spain.png'},'career'), undefined);
});
