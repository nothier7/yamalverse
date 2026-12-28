import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { localizedPath, siteLanguages } from '../src/app/lib/siteLanguages.ts';
import { readView, viewQuery } from '../src/app/lib/topRight.ts';
import { artworkPath } from '../src/app/lib/studioArtwork.ts';
import { shareUrl } from '../src/app/lib/engagement.ts';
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

// Render real public HTML, including the exact cohort for client-side filtering.
// Anything not explicitly prepared is handled by Next using the same projection.
export async function preparePitchPages({ root, pitch, manifest, render, validatePage }) {
  for (const chart of ['scatter', 'radar']) {
    const view = readView(new URLSearchParams({ chart }));
    const { season } = view;
    const expected = chart + ':' + season + ':' + pitch.snapshots[season].all.cutoff;
    await Promise.all([...siteLanguages, 'studio'].map(async target => {
      const studio = target === 'studio';
      const locale = studio ? 'en' : target;
      const path = studio ? '/studio' : localizedPath('/top-right-lamine', locale);
      const params = new URLSearchParams();
      if (studio) params.set('graphic', 'top-right');
      if (chart === 'radar') params.set('chart', chart);
      const url = params.size ? path + '?' + params : path;
      const html = await render(url);
      validatePage(path, html, locale);
      if (!html.includes('data-yv-pitch="' + expected + '"')) throw Error('Missing Top Right chart: ' + url);
      const stem = params.size ? path + '/pitch-' + chart : path;
      if (params.size) manifest.variants[url] = stem;
      else manifest.paths[path] = 'build';
      // Links from the chart editor include even the default filters. Only
      // alias those exact links, never a different cohort or a pinned player.
      if (studio) {
        manifest.variants[artworkPath({ kind: 'top-right', locale, view })] = stem;
      } else {
        const share = new URL(shareUrl(path, viewQuery(view)));
        manifest.variants[path + '?' + viewQuery(view)] = stem;
        manifest.variants[path + share.search] = stem;
      }
      const file = join(root, '.open-next/assets/_yv-pages', stem + '.html.gz');
      await mkdir(dirname(file), { recursive: true });
      await writeFile(file, gzipSync(html));
    }));
  }
}
