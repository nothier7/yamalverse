import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { localizedPath, siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { floors, readView, viewQuery, yamalId } from '../src/app/lib/topRight.ts';
import { artworkPath } from '../src/app/lib/studioArtwork.ts';
import { pitchKey } from '../cloudflare/pages.mjs';
import { readPitchFile } from './prepare-pitch.mjs';

export async function preparePitchAssets(root, isolated) {
  const pitch = await readPitchFile();
  const assets = join(root, '.open-next/assets/_yv-pages');
  for (const [season, scopes] of Object.entries(pitch.snapshots)) {
    for (const [scope, snapshot] of Object.entries(scopes)) {
      const file = 'pitch-' + season + '-' + scope + '.json';
      const body = JSON.stringify(snapshot);
      await Promise.all([isolated, assets].map(dir => writeFile(join(dir, file), body)));
    }
  }
  return pitch;
}

// Index only the default per-90 dribbles cohort. Each slot has one real HTML
// document; compact, full and reordered URLs share the same exact key.
export function pitchPresets(pitch, manifest) {
  const defaults = Object.fromEntries(viewQuery(readView(new URLSearchParams())));
  const paths = siteLanguages.map(lang => localizedPath('/top-right-lamine', lang));
  const index = manifest.pitch = { paths: [...paths, '/studio'], defaults, pages: {} };
  const jobs = [];
  for (const [season, scopes] of Object.entries(pitch.snapshots)) {
    for (const [scope, snapshot] of Object.entries(scopes)) {
      const league = scope === 'liga' ? 'La Liga' : defaults.league;
      const focus = snapshot.players.find(p => p.id === yamalId);
      for (const minutes of floors) {
        if (!focus || focus.seconds < minutes * 60) continue;
        for (const chart of ['scatter', 'radar']) {
          const view = readView(new URLSearchParams({ season, league, chart, minutes }));
          const id = [season, scope, chart, minutes].join('-');
          for (const locale of siteLanguages) {
            const report = localizedPath('/top-right-lamine', locale) + '?' + viewQuery(view);
            const editor = artworkPath({ kind: 'top-right', locale, view });
            for (const studio of [false, true]) {
              const url = new URL(studio ? editor : report, 'https://www.yamalverse.com');
              const key = pitchKey(url, defaults);
              const path = url.pathname;
              const bare = key === path + '?';
              const stem = bare ? path : path + '/pitch-' + locale + '-' + id;
              if (!key || index.pages[key]) throw Error('Ambiguous Top Right preset: ' + key);
              if (bare) manifest.paths[path] = 'build';
              index.pages[key] = stem;
              // Fast path for full links emitted by the public report and editor.
              const full = path + url.search;
              if (index.pages[full] && index.pages[full] !== stem) throw Error('Conflicting Top Right link: ' + full);
              index.pages[full] = stem;
              jobs.push({ path, url: bare ? path : key, locale: studio ? 'en' : locale, stem,
                marker: [chart, season, snapshot.cutoff].join(':'), link: studio ? report : editor });
            }
          }
        }
      }
    }
  }
  if (paths.some(path => manifest.paths[path] !== 'build')) throw Error('Missing Top Right default');
  return jobs;
}

export async function preparePitchPages({ root, pitch, manifest, render, validatePage }) {
  const jobs = pitchPresets(pitch, manifest);
  async function save({ path, url, locale, marker, link, stem }) {
    const html = await render(url);
    validatePage(path, html, locale);
    if (!html.includes('data-yv-pitch="' + marker + '"') ||
        !html.includes('href="' + link.replaceAll('&', '&amp;') + '"')) {
      throw Error('Missing or mismatched Top Right chart: ' + url);
    }
    const file = join(root, '.open-next/assets/_yv-pages', stem + '.html.gz');
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, gzipSync(html));
  }
  for (let i = 0; i < jobs.length; i += 5) await Promise.all(jobs.slice(i, i + 5).map(save));
}
