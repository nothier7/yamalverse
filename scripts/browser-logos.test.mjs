import assert from 'node:assert/strict';
import { stat } from 'node:fs/promises';
import test from 'node:test';
import sharp from 'sharp';
import { browserLogo, browserLogos } from '../src/app/components/browserLogos.ts';
import { renderBrowserLogos } from './browser-logos.mjs';

test('only Workers use the compact browser assets', () => {
  assert.equal(browserLogo('navbar', 'vercel'), '/yamal-logo.png');
  assert.equal(browserLogo('matchday', ''), '/yamal-logo.png');
  assert.equal(browserLogo('nations', 'vercel'), '/nationsleague.png');
  assert.notEqual(browserLogo('navbar', 'cloudflare'), browserLogo('matchday', 'cloudflare'));
});

test('each Worker logo decodes at its display density, preserves transparency and saves bytes', async () => {
  const logos = new Map(await renderBrowserLogos());
  assert.equal(logos.size, Object.keys(browserLogos).length);
  for (const [key, { width }] of Object.entries(browserLogos)) {
    const path = browserLogo(key, 'cloudflare');
    const data = logos.get(path);
    assert.match(path, /^\/[a-z-]+-\d+\.webp$/);
    const original = 'public' + browserLogo(key, 'vercel');
    const { size } = await stat(original);
    assert.ok(data.length < size / 4, path);
    const source = await sharp(original).metadata();
    const image = sharp(data);
    const meta = await image.metadata();
    assert.equal(meta.format, 'webp');
    assert.equal(meta.width, width);
    assert.equal(meta.height, Math.round(source.height * width / source.width));
    assert.equal(meta.hasAlpha, true);
    const alpha = (await image.stats()).channels[3];
    assert.equal(alpha.min, 0);
    assert.equal(alpha.max, 255);
  }
});
