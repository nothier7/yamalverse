import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { once } from 'node:events';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { localizedPath, siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { SITE_ORIGIN } from '../src/app/lib/siteOrigin.ts';
import { chartViews } from './chance-views.mjs';

const host = '127.0.0.1';
const wideOnly = new Set(['shooting', 'shooting/xg-xa', 'passing', 'defense', 'playmaking', 'fouls-drawn']);
const pages = [
  'chemistry/goal-combinations', 'shooting/shot-map', 'shooting/goalkeepers', 'movement', 'chance-creation',
  'finishing', 'pitch-maps', 'chemistry', 'passing/line-breaking',
  'on-off', 'attacking-threat', 'speed', 'big-games/clutch', 'shooting/evolution', ...wideOnly,
];
const pngHeader = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');

async function freePort() {
  // standalone/server.js interprets PORT=0 as port 3000.
  const probe = createServer();
  probe.listen(0, host);
  await once(probe, 'listening');
  const { port } = probe.address();
  await new Promise((resolve, reject) => probe.close(error => error ? reject(error) : resolve()));
  return port;
}

// Use the exact report version published by the corresponding document.
// Never follow an origin or arbitrary filters from generated markup.
async function defaultChart(output, page, locale, view) {
  const route = localizedPath('/' + page, locale) + (view?.stem ?? '');
  const bytes = await readFile(join(output, 'assets/_yv-pages', route + '.html.gz'));
  const html = gunzipSync(bytes).toString();
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1].replaceAll('&amp;', '&');
  const prefix = '/' + page + '/chart?';
  const seasons = page === 'shooting/evolution'
    ? image?.match(/\?(from=20\d\d-\d\d&to=20\d\d-\d\d&)/)?.[1] : '';
  const base = view ? view.chart(locale) : prefix + seasons + 'locale=' + locale;
  const version = image?.slice(-16);
  if (seasons === undefined || !/^[0-9a-f]{16}$/.test(version) || image !== SITE_ORIGIN + base + '&v=' + version) {
    throw new Error('Invalid default chart URL: ' + route);
  }
  return { base, version };
}

async function readChart(port, path, version) {
  const origin = 'http://' + host + ':' + port;
  const get = url => fetch(origin + url, { redirect: 'manual', signal: AbortSignal.timeout(30000) });
  const redirect = await get(path);
  const location = redirect.headers.get('location') ?? '';
  await redirect.body?.cancel();
  const canonical = path + '&v=' + version;
  if (redirect.status !== 307 ||
      (location !== canonical && location !== origin + canonical)) {
    throw new Error('Invalid chart redirect (' + redirect.status + '): ' + path);
  }

  // Reconstruct both requests locally. Never follow a supplied Location URL.
  const response = await get(canonical);
  if (response.status !== 200 || response.headers.get('content-type') !== 'image/png') {
    await response.body?.cancel();
    throw new Error('Invalid chart response (' + response.status + '): ' + path);
  }
  const data = Buffer.from(await response.arrayBuffer());
  const height = path.endsWith('&format=square') ? 1200 : 630;
  if (data.length < 33 || !data.subarray(0, 16).equals(pngHeader) ||
      data.readUInt32BE(16) !== 1200 || data.readUInt32BE(20) !== height) {
    throw new Error('Invalid PNG or dimensions: ' + path);
  }
  return { canonical, data };
}

function waitForReady(child) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error('Timed out starting chart server')), 30000);
    let output = '';
    function finish(error) {
      clearTimeout(timeout);
      child.stdout.off('data', check);
      child.stdout.resume();
      if (error) reject(error);
      else resolve();
    }
    function check(chunk) {
      output = output.slice(-64) + chunk;
      if (output.includes('Ready in ')) finish();
    }
    child.stdout.on('data', check);
    child.once('error', finish);
    child.once('exit', code => finish(new Error('Chart server exited: ' + code)));
  });
}

export async function withStandalone(settings, root, render) {
  const port = await freePort();
  const child = spawn(process.execPath, ['server.js'], {
    cwd: join(root, '.next/standalone'),
    stdio: ['ignore', 'pipe', 'inherit'],
    env: {
      HOSTNAME: host, PORT: String(port), NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1',
      // Standalone Next otherwise reloads .env files copied from the build.
      __NEXT_PROCESSED_ENV: 'true',
      YV_PRERENDER_SHELL: 'true',
      YV_PRERENDER_TEAMMATES: 'true',
      NEXT_PUBLIC_SUPABASE_URL: settings.NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: settings.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    },
  });
  const closed = new Promise(resolve => child.once('close', resolve));
  try {
    await waitForReady(child);
    return await render(port);
  } finally {
    child.kill('SIGTERM');
    const kill = setTimeout(() => child.kill('SIGKILL'), 3000);
    await closed;
    clearTimeout(kill);
  }
}

export async function precomputeCharts(settings = process.env, root = process.cwd()) {
  const output = join(root, '.open-next');
  const manifest = {};
  return withStandalone(settings, root, async port => {
    await mkdir(join(output, 'assets/chart-archive'), { recursive: true });
    const reports = [...pages.map(page => ({ page })), ...chartViews.map(view => ({ page: view.page, view }))];
    for (const { page, view } of reports) {
      for (const locale of siteLanguages) {
        const { base, version } = await defaultChart(output, page, locale, view);
        const square = view?.square ?? !wideOnly.has(page);
        const paths = square ? [base, base + '&format=square'] : [base];
        const charts = await Promise.all(paths.map(path => readChart(port, path, version)));
        for (const { canonical, data } of charts) {
          const key = createHash('sha256').update(canonical).digest('hex');
          const asset = '/chart-archive/' + key + '.png';
          await writeFile(join(output, 'assets', asset), data);
          manifest[canonical] = asset;
        }
      }
    }
    await writeFile(join(output, 'charts.json'), JSON.stringify(manifest) + '\n');
    return manifest;
  });
}
