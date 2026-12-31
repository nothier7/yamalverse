import assert from 'node:assert/strict';
import test from 'node:test';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { drawIdentity, identityCrest } from '../src/app/comparison/raceIdentity.ts';
import { leagueRace } from '../src/app/lib/leagueRace.ts';

const entrant = (player, crest) => ({ player, id: player, crest, context: 'Barcelona', color: '#3978ff' });

async function render(row) {
  const ctx = createCanvas(120, 120).getContext('2d');
  const path = identityCrest(row);
  const icon = path && await loadImage('public' + path);
  ctx.fillStyle = '#abcdef';
  drawIdentity(ctx, row, icon, 60, 60, 100, 'sans-serif');
  assert.equal(ctx.fillStyle, '#abcdef');
  const data = ctx.getImageData(0, 0, 120, 120).data;
  const pixel = (x, y) => [...data.slice((120 * y + x) * 4, (120 * y + x + 1) * 4)];
  for (let i = 0; i < 120; i++) {
    for (const edge of [9, 110]) {
      assert.equal(pixel(i, edge)[3], 0);
      assert.equal(pixel(edge, i)[3], 0);
    }
  }
  return pixel;
}

test('unknown players get a shield without inferring nationality from their club', async () => {
  for (const unsafe of ['https://example.com/crest.png', '/race/../user.png', '/private.png']) {
    assert.equal(identityCrest(entrant('unknown', unsafe)), undefined);
  }
  const shield = await render(entrant('unknown'));
  assert.equal(shield(60, 60)[3], 255);
  assert.equal(shield(18, 88)[3], 0);
  const barca = await render(entrant('unknown', '/crests/barcelona.png'));
  assert.equal(barca(18, 88)[3], 0);
});

test('career and season flags overlap the lower left of the badge without overflowing', async () => {
  const rows = [
    ['yamal', '/crests/barcelona.png', [255, 207, 39]],
    ['2026/27', '/crests/barcelona.png', [255, 207, 39]],
    ['2026', '/spain.png', [255, 207, 39]],
    ['messi', '/crests/argentina.png', [255, 255, 255]],
    ['ronaldo', '/race/sporting.png', [0, 122, 78]],
    ['p_4OENcP', '/race/manchester-city.webp', [17, 17, 17]],
  ];
  for (const [player, crest, rgb] of rows) {
    const row = entrant(player, crest);
    assert.equal(identityCrest(row), crest);
    const pixel = await render(row);
    assert.deepEqual(pixel(18, 88), [...rgb, 255], player);
  }
});

test('the sporting flag stays attached to the player across a transfer', async () => {
  const film = leagueRace({ period: 'year-2026', stat: 'dribbles', locale: 'en' });
  const badges = await Promise.all([4, 5].map(index => {
    const row = film.stops[index].rows.find(r => r.name === 'Yan Diomande');
    return render({ ...row, player: row.id });
  }));
  for (const pixel of badges) {
    assert.deepEqual(pixel(18, 88), [255, 129, 36, 255]);
    assert.deepEqual(pixel(32, 88), [255, 255, 255, 255]);
    assert.deepEqual(pixel(46, 88), [7, 150, 83, 255]);
  }
});
