import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { readGraphicFiles } from '../cloudflare/graphic-files.mjs';

const files = {
  'public/spain.png': 'c3BhaW4=',
  'public/yamal-logo.png': 'eWFtYWw=',
  'public/crests/barcelona.png': 'YmFyY2E=',
  'node_modules/@fontsource/geist/files/geist-latin-500-normal.woff': 'YWJj',
  'node_modules/@fontsource/geist/files/geist-latin-800-normal.woff': 'YWJj',
  'node_modules/@fontsource/geist/files/geist-latin-ext-800-normal.woff': 'YWJj',
};

test('the graphic text module accepts only the expected static files and encoded values', () => {
  const result = readGraphicFiles(JSON.stringify(files));
  assert.deepEqual(result, files);
  assert.ok(Object.isFrozen(result));
  for (const invalid of ['not JSON', '[]', 'null', '{}',
    JSON.stringify({ ...files, 'public/../.env': 'c3BhaW4=' }),
    JSON.stringify({ ...files, 'public/spain.png': 'not an image' }),
    JSON.stringify({ ...files, 'public/yamal-logo.png': undefined }),
    JSON.stringify({ ...files, 'node_modules/@fontsource/geist/files/geist-latin-500-normal.woff': undefined }),
  ]) assert.throws(() => readGraphicFiles(invalid), /graphic/i);
});

test('prebuilt pages and charts skip OpenNext, graphic files and the shared preview renderer', async t => {
  // Stub the generated artifacts only. This exercises the real Worker entry
  // and both cache paths without a build, network access or production env.
  const modules = {
    'release.json': 'export default { id: "release" }',
    'pages.json': 'export default { paths: { "/finals": "build" } }',
    'charts.json': 'export default { "/finals/chart?v=abc": "/chart-archive/finals.png" }',
    'cloudflare/next-env.mjs': 'export const production = {}',
    'graphic-files.txt': 'export default ' + JSON.stringify(JSON.stringify(files)),
    'worker.js': 'export default { fetch(...args) { return [...args, globalThis.__yvGraphicFiles] } }',
  };
  const loaded = [];
  const hooks = registerHooks({
    resolve(specifier, context, next) {
      if (specifier.endsWith('/shared.mjs')) loaded.push('preview');
      if (!specifier.startsWith('../.open-next/')) return next(specifier, context);
      const name = specifier.slice('../.open-next/'.length);
      assert.ok(Object.hasOwn(modules, name), name);
      loaded.push(name);
      return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(modules[name]) };
    },
  });
  t.after(() => {
    hooks.deregister();
    delete globalThis.caches;
    delete globalThis.__yvGraphicFiles;
  });
  globalThis.caches = { default: {} };
  const { default: worker } = await import('../cloudflare/worker.mjs');
  const env = { ASSETS: {
    fetch: req => new Response(null, { headers: {
      'content-type': req.url.endsWith('.png') ? 'image/png' : 'application/gzip',
    } }),
  } };
  const request = path => new Request('https://example.org' + path, { headers: { 'accept-encoding': 'gzip' } });
  const page = await worker.fetch(request('/finals'), env, {});
  assert.equal(page.headers.get('x-yv-page'), 'prebuilt');
  const chart = await worker.fetch(request('/finals/chart?v=abc'), env, {});
  assert.equal(chart.headers.get('x-yv-graphic'), 'prebuilt');
  for (const name of ['preview', 'worker.js', 'graphic-files.txt']) assert.ok(!loaded.includes(name), name);

  // Concurrent first fallbacks must not capture each other's request state.
  await Promise.all([1, 2].map(async id => {
    const args = [request('/dynamic/' + id), { ...env, id }, { id }];
    const result = await worker.fetch(...args);
    args.forEach((arg, index) => assert.equal(result[index], arg));
    assert.equal(result[3], globalThis.__yvGraphicFiles);
    assert.deepEqual(result[3], files);
  }));
});
