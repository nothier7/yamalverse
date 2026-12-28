import assert from 'node:assert/strict';
import test from 'node:test';
import { assets, verifyHandoff } from './verify-handoff.mjs';

const origin = 'https://www.yamalverse.com';
const root = '/_next/static/';
const old = root + 'immutable/';
const references = base => '<script defer src="' + base + 'chunks/app.js"></script>' +
  '<link rel="stylesheet" href="' + base + 'chunks/app.css">' +
  '<link as="font" href="' + base + 'media/site.woff2">';

function site(worker, override) {
  return async (url, options) => {
    assert.equal(options.redirect, 'manual');
    assert.equal(options.credentials, 'omit');
    const path = new URL(url).pathname;
    if (url.startsWith('https://yamalverse.com/')) {
      return Response.redirect(origin + '/chance-creation?view=zones', 308);
    }
    assert.equal(new URL(url).origin, origin);
    if (path.startsWith(root)) {
      const type = { js: 'application/javascript', css: 'text/css', woff2: 'font/woff2' }[path.split('.').at(-1)];
      return override?.(path) ?? new Response(path, { headers: { 'content-type': type } });
    }
    const canonical = origin + (path === '/' ? '' : path);
    return new Response('<link rel="canonical" href="' + canonical + '">' + references(worker ? root : old),
      { headers: worker ? { 'cf-ray': 'ray', 'x-yv-page': 'prebuilt' } : { 'x-vercel-id': 'iad' } });
  };
}

test('one baseline checks old tabs after a switch and a rollback, deduplicating shared files', async () => {
  const prior = await verifyHandoff('vercel', undefined, site(false));
  assert.equal(prior.current, 3);
  for (const worker of [true, false]) {
    const result = await verifyHandoff(worker ? 'worker' : 'vercel', prior, site(worker));
    assert.equal(result.legacyVerified, 3);
    assert.equal(result.current, 3);
  }
});

test('a working new homepage cannot hide a changed chunk, missing font, or wrong origin', async () => {
  const prior = await verifyHandoff('vercel', undefined, site(false));
  await assert.rejects(verifyHandoff('worker', prior, site(false)), /Wrong host/);
  await assert.rejects(verifyHandoff('worker', prior, site(true, path =>
    path === old + 'chunks/app.js' ? new Response('changed', { headers: { 'content-type': 'text/javascript' } }) : null
  )), /Changed asset/);
  await assert.rejects(verifyHandoff('worker', prior, site(true, path =>
    path.endsWith('.woff2') ? new Response('not a font') : null
  )), /Broken asset/);
});

test('no requests on a missing or malformed baseline, including paths escaping the asset prefix', async () => {
  let calls = 0;
  for (const path of ['//example.org/app.js', old + 'chunks/../app.js', old + 'chunks/app.js?token=1']) {
    const baseline = { host: 'vercel', assets: { [path]: '0'.repeat(64) } };
    await assert.rejects(verifyHandoff('worker', baseline, () => calls++), /Unexpected static/);
  }
  await assert.rejects(verifyHandoff('worker', undefined, () => calls++), /Vercel baseline/);
  const incomplete = await verifyHandoff('vercel', undefined, site(false));
  incomplete.current++;
  for (const mode of ['worker', 'vercel']) {
    await assert.rejects(verifyHandoff(mode, incomplete, () => calls++), /Incomplete Vercel baseline/);
  }
  assert.equal(calls, 0);
  assert.throws(() => assets(references(old) + references(root), true), /Unexpected static/);
});
