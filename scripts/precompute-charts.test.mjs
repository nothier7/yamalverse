import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { localizedPath, siteLanguages } from '../src/app/lib/siteLanguages.ts';
import test from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { precomputeCharts } from './precompute-charts.mjs';
import { foulViews } from './foul-map-variants.mjs';
import { chartViews } from './chance-views.mjs';

const settings = {
  NEXT_PUBLIC_SUPABASE_URL: 'https://fixture.invalid',
  NEXT_PUBLIC_SUPABASE_ANON_KEY: 'anon',
  STRIPE_SECRET_KEY: 'private', SUPABASE_SERVICE_ROLE_KEY: 'private', CRON_SECRET: 'private',
};
const wide = createCanvas(1200, 630).toBuffer('image/png');
const square = createCanvas(1200, 1200).toBuffer('image/png');
const pages = ['chemistry/goal-combinations', 'shooting/shot-map', 'shooting/goalkeepers', 'movement', 'chance-creation',
  'finishing', 'pitch-maps', 'chemistry', 'passing/line-breaking', 'speed', 'big-games/clutch', 'on-off',
  'attacking-threat', 'shooting/evolution'];
const wideOnly = ['passing', 'shooting', 'shooting/xg-xa', 'fouls-drawn', 'defense', 'playmaking'];
function chartPath(page, lang) {
  const periods = page === 'shooting/evolution' ? 'from=2024-25&to=2025-26&' : '';
  return '/' + page + '/chart?' + periods + 'locale=' + lang;
}

async function fixture(t, fault = '') {
  const root = await mkdtemp(join(tmpdir(), 'yv-chart-test-'));
  t.after(() => rm(root, { recursive: true }));
  const dir = join(root, '.next/standalone');
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, 'wide.png'), wide);
  await writeFile(join(dir, 'square.png'), square);
  for (const page of [...pages, ...wideOnly]) {
    for (const lang of siteLanguages) {
      const version = fault === 'stale' ? 'deadbeefdeadbeef' : '0123456789abcdef';
      const host = fault === 'metadata' ? 'unknown.invalid' : 'www.yamalverse.com';
      const image = 'https://' + host + chartPath(page, lang) + '&v=' + version;
      const file = join(root, '.open-next/assets/_yv-pages', localizedPath('/' + page, lang) + '.html.gz');
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, gzipSync('<meta property="og:image" content="' + image.replaceAll('&', '&amp;') + '">'));
      const variants = chartViews.filter(v => v.page === page);
      if (!variants.length) continue;
      const base = file.slice(0, -'.html.gz'.length);
      await mkdir(base, { recursive: true });
      for (const view of variants) {
        const path = view.chart(lang);
        const chart = fault === 'wrongMap' ? path.replace('card=red', 'card=yellow') :
          fault === 'wrongPart' ? path.replace('part=left&goals=1', 'part=right&goals=1') :
          fault === 'wrongView' ? path.replace('view=finishing', 'view=map') : path;
        await writeFile(base + view.stem + '.html.gz', gzipSync(
          '<meta property="og:image" content="https://' + host + chart.replaceAll('&', '&amp;') + '&amp;v=' + version + '">'));
      }
    }
  }
  await writeFile(join(dir, 'server.js'), `
    const { createServer } = require('node:http');
    const { readFileSync, writeFileSync, existsSync } = require('node:fs');
    const fault = ${JSON.stringify(fault)};
    const env = process.env;
    if (env.HOSTNAME !== '127.0.0.1' || env.__NEXT_PROCESSED_ENV !== 'true' ||
        env.NEXT_PUBLIC_SUPABASE_ANON_KEY !== 'anon' || env.SUPABASE_SERVICE_ROLE_KEY ||
        env.CRON_SECRET || env.STRIPE_SECRET_KEY) process.exit(2);
    process.on('SIGTERM', () => {
      writeFileSync('stopped', 'yes');
      process.exit(0);
    });
    createServer((req, res) => {
      if (req.method !== 'GET') return res.writeHead(405).end();
      if (!req.url.includes('&v=')) {
        let location = req.url + '&v=0123456789abcdef';
        if (fault === 'external' || existsSync('bad-location')) location = 'https://example.invalid' + location;
        if (fault === 'query') location += '&x=1';
        if (fault === 'version') location = req.url + '&v=xyz';
        return res.writeHead(307, { location }).end();
      }
      if (fault === 'second') return res.writeHead(307, { location: 'https://example.invalid' }).end();
      const square = req.url.includes('format=square');
      const data = readFileSync(square && fault !== 'size' ? 'square.png' : 'wide.png');
      if (fault === 'magic') data[0] = 0;
      res.writeHead(200, { 'Content-Type': 'image/png' }).end(data);
    }).listen(Number(env.PORT), env.HOSTNAME, () => console.info('Ready in 1ms'));
  `);
  return { root, stopped: join(dir, 'stopped'), manifest: join(root, '.open-next/charts.json') };
}

test('archives default, square and localized pitch PNGs with exact versioned keys', async t => {
  const { root, stopped, manifest } = await fixture(t);
  await precomputeCharts(settings, root);
  assert.equal(await readFile(stopped, 'utf8'), 'yes');
  const entries = JSON.parse(await readFile(manifest, 'utf8'));
  const shots = ['goals=1', ...['left', 'right', 'head'].flatMap(part => ['part=' + part, 'part=' + part + '&goals=1'])];
  const total = (2 * (pages.length + shots.length) + wideOnly.length + foulViews.length + 20) * siteLanguages.length;
  assert.equal(Object.keys(entries).length, total);
  assert.equal(new Set(Object.values(entries)).size, total);
  for (const lang of siteLanguages) {
    for (const query of shots) {
      for (const format of ['', '&format=square']) {
        const path = '/shooting/shot-map/chart?' + query + '&locale=' + lang + format + '&v=0123456789abcdef';
        assert.match(entries[path], /^\/chart-archive\/[a-f0-9]{64}\.png$/);
        assert.deepEqual(await readFile(join(root, '.open-next/assets', entries[path])), format ? square : wide);
      }
    }
    for (const view of ['map', 'finishing', 'quality', 'big', 'keepers', 'scatter', 'assists', 'network', 'zones', 'expected']) {
      for (const format of ['', '&format=square']) {
        const path = '/chance-creation/chart?locale=' + lang + '&view=' + view + format + '&v=0123456789abcdef';
        assert.match(entries[path], /^\/chart-archive\/[a-f0-9]{64}\.png$/);
        assert.deepEqual(await readFile(join(root, '.open-next/assets', entries[path])), format ? square : wide);
      }
    }
    for (const suffix of ['', '&card=red', '&zone=right', '&competition=all', '&team=international']) {
      const asset = entries['/fouls-drawn/map/chart?locale=' + lang + suffix + '&v=0123456789abcdef'];
      assert.match(asset, /^\/chart-archive\/[a-f0-9]{64}\.png$/);
      assert.deepEqual(await readFile(join(root, '.open-next/assets', asset)), wide);
    }
  }
  for (const page of [...pages, ...wideOnly]) {
    const formats = wideOnly.includes(page) ? [''] : ['', '&format=square'];
    for (const lang of siteLanguages) for (const format of formats) {
      const path = entries[chartPath(page, lang) + format + '&v=0123456789abcdef'];
      assert.match(path, /^\/chart-archive\/[a-f0-9]{64}\.png$/);
      assert.deepEqual(await readFile(join(root, '.open-next/assets', path)), format ? square : wide);
    }
  }

  // A warm build still rebuilds the manifest and checks every canonical
  // redirect, but should not request any previously verified PNG bytes.
  const server = join(root, '.next/standalone');
  await rm(manifest);
  for (const file of ['wide.png', 'square.png']) await writeFile(join(server, file), 'render unavailable');
  assert.deepEqual(await precomputeCharts(settings, root), entries);
  assert.deepEqual(JSON.parse(await readFile(manifest, 'utf8')), entries);
  await writeFile(join(server, 'bad-location'), '');
  await assert.rejects(precomputeCharts(settings, root), /Invalid chart redirect/);
});

for (const [fault, error] of [
  ['wrongMap', /Invalid default chart URL/],
  ['wrongPart', /Invalid default chart URL/],
  ['wrongView', /Invalid default chart URL/],
  ['metadata', /Invalid default chart URL/], ['stale', /Invalid chart redirect/],
  ['external', /Invalid chart redirect/], ['query', /Invalid chart redirect/], ['version', /Invalid chart redirect/],
  ['second', /Invalid chart response/], ['magic', /Invalid PNG/], ['size', /Invalid PNG/],
]) {
  test('rejects ' + fault + ' and stops the server without publishing a manifest', async t => {
    const { root, stopped, manifest } = await fixture(t, fault);
    await assert.rejects(precomputeCharts(settings, root), error);
    assert.equal(await readFile(stopped, 'utf8'), 'yes');
    await assert.rejects(readFile(manifest), { code: 'ENOENT' });
  });
}
