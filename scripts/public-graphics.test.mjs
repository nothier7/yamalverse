import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { ImageResponse } from 'next/og.js';
import { tsImport } from 'tsx/esm/api';
import { matchCard } from '../src/app/lib/matchCard.ts';
import { previewFonts } from '../src/app/lib/previewFonts.ts';
import { siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { chartDesign } from './precompute-charts.mjs';
import { posterKey, publicGraphics } from './public-graphics.mjs';

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'yv-public-graphics-'));
  t.after(() => rm(root, { recursive: true }));
  return { root, dir: join(root, '.next/cache/public-graphics-v1') };
}

test('real localized match posters reuse identical art and only rerender changed inputs', async t => {
  const { root, dir } = await fixture(t);
  const { matchPoster } = await tsImport('../src/app/cards/match/MatchPoster.tsx', import.meta.url);
  const fonts = await previewFonts;
  const artwork = posterKey('match-preview-v1', fonts);
  const logo = 'data:image/png;base64,' + (await readFile('public/yamal-logo.png')).toString('base64');
  const row = { id: 42, team: 'Spain', opponent: 'France', competition: 'UEFA Nations League',
    date: '2025-06-05', rating: '9.7', result_score: '5–4', minutes: 87, goals: 2, assists: 0,
    take_ons_successful: 4, take_ons_attempted: 7, shots_total: 5, key_passes: 3, touches: 56 };
  let renders = 0;
  async function build(changed = false) {
    const cache = await publicGraphics('matches', root);
    const images = [];
    for (const lang of siteLanguages) {
      const match = changed && lang === 'en' ? { ...row, assists: 1 } : row;
      const poster = matchPoster(matchCard(match, lang), 'preview', { logo, team: null, opponent: null });
      images.push(await cache.png(artwork(poster), 630, async () => {
        renders++;
        return Buffer.from(await new ImageResponse(poster, { width: 1200, height: 630, fonts }).arrayBuffer());
      }));
    }
    await cache.finish();
    return images;
  }
  const cold = await build();
  assert.deepEqual(await build(), cold);
  assert.equal(renders, siteLanguages.length);
  assert.notDeepEqual(await build(true), cold);
  assert.equal(renders, siteLanguages.length + 1);
  const names = await readdir(join(dir, 'matches'));
  assert.equal(names.length, siteLanguages.length);
  for (const name of names) assert.match(name, /^[a-f0-9]{64}-[a-f0-9]{64}\.png$/);
});

test('changed fonts, colors, crests and templates cannot reuse the same art', () => {
  const fonts = [{ name: 'Test', data: Buffer.from('a') }];
  const art = { color: 'blue', crest: 'one' };
  const key = posterKey('preview', fonts)(art);
  assert.equal(key, posterKey('preview', fonts)({ ...art, _owner: 'not art' }));
  assert.notEqual(key, posterKey('preview', fonts)({ ...art, color: 'red' }));
  assert.notEqual(key, posterKey('preview', fonts)({ ...art, crest: 'two' }));
  assert.notEqual(key, posterKey('new', fonts)(art));
  assert.notEqual(key, posterKey('preview', [{ name: 'Test', data: Buffer.from('b') }])(art));
});

test('corruption, truncation and valid substitute PNGs are misses; malformed renders fail', async t => {
  const { root, dir } = await fixture(t);
  const canvas = createCanvas(1200, 630);
  const original = canvas.toBuffer('image/png');
  canvas.getContext('2d').fillRect(1, 1, 50, 50);
  const substitute = canvas.toBuffer('image/png');
  const corrupt = Buffer.from(original);
  corrupt[corrupt.length - 14] ^= 1;
  const cache = await publicGraphics('social', root);
  await cache.png('one', 630, () => original);
  await cache.finish();
  const folder = join(dir, 'social');
  const file = join(folder, (await readdir(folder))[0]);
  for (const broken of [substitute, corrupt, original.subarray(0, 50), Buffer.alloc(2 * 1024 * 1024 + 1)]) {
    await writeFile(file, broken);
    const fresh = await publicGraphics('social', root);
    assert.deepEqual(await fresh.png('one', 630, () => original), original);
    await fresh.finish();
    assert.deepEqual(await readFile(file), original);
  }
  await assert.rejects(cache.png('two', 630, () => corrupt), /Invalid PNG/);
  await assert.rejects(cache.png('one', 1200, () => original), /Invalid PNG/);
});

test('cache rejects unrelated files, links and non-public namespaces', async t => {
  const { root, dir } = await fixture(t);
  await assert.rejects(publicGraphics('../studio', root), /Unknown/);
  await publicGraphics('matches', root);
  await writeFile(join(dir, 'matches/match-details.json'), '[]');
  await assert.rejects(publicGraphics('matches', root), /Unexpected/);
  await symlink(root, join(dir, 'charts'));
  await assert.rejects(publicGraphics('charts', root), /Unexpected/);
});

test('chart identity follows the route and its imported artwork, not unrelated pages', async t => {
  const { root } = await fixture(t);
  const fonts = join(root, 'node_modules/@fontsource/geist/files');
  await mkdir(fonts, { recursive: true });
  for (const subset of ['latin-500', 'latin-800', 'latin-ext-800']) {
    await writeFile(join(fonts, 'geist-' + subset + '-normal.woff'), subset);
  }
  const chart = join(root, 'src/app/shooting/chart');
  await mkdir(chart, { recursive: true });
  await writeFile(join(chart, 'route.ts'), "import {poster} from '../Poster';");
  await writeFile(join(chart, '../Poster.tsx'), "import {colors} from './labels';");
  const labels = join(chart, '../labels.ts');
  await writeFile(labels, 'export const colors = ["red"];');
  const version = async () => (await chartDesign(root))('/shooting/chart?locale=en');
  const first = await version();
  await writeFile(join(chart, '../page.tsx'), 'unrelated');
  assert.equal(await version(), first);
  await writeFile(labels, 'export const colors = ["blue"];');
  assert.notEqual(await version(), first);
});
