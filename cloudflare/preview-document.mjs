import { SITE_ORIGIN } from '../src/app/lib/siteOrigin.ts';
import { Buffer } from 'node:buffer';
import { gunzipSync } from 'node:zlib';
import { readProject } from '../src/app/lib/creatorStudio.ts';
import { birthday } from '../src/app/lib/careerRace.ts';
import { cutoff, labels, names, teams } from '../src/app/lib/careerRaceLabels.ts';

export const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Cumulative milestones come from careerTrack at build time. Age uses the
// whole career horizon even when the selected team played no recent games.
function projectPreview(tracks, params) {
  const { rival, mode, team, stat, at, locale } = readProject(Object.fromEntries(params));
  const players = rival === 'both' ? ['yamal', 'messi', 'ronaldo'] : ['yamal', rival];
  const games = mode === 'games';
  const max = Math.min(...players.map(p => games ? tracks[p][team].length : tracks[p].all.at(-1)?.at ?? 0));
  if (!max) return null;
  const position = Math.min(max, Math.max(at ?? max, games ? 1 : birthday(15)));
  const title = [cutoff(mode, position, locale), teams(locale, rival)[team], names[locale][stat]].join(' · ');
  const scores = players.map(player => {
    const track = tracks[player][team];
    const point = games ? track[position - 1] : track.findLast(p => p.at <= position);
    return labels[player].name + ' ' + (point ? point[stat] ?? '—' : 0);
  });
  const summary = title + ' · ' + scores.join(' / ');
  return { summary, url: '/studio?' + params, image: '/og-image.jpeg',
    body: '<p lang="' + locale + '">' + escape(summary) + '</p>' };
}

// Only the head and the no-script preview vary between shared Studio links.
// Split before bundling so the Worker never scans the React payload.
export function studioTemplate(html) {
  const slot = '<noscript><a';
  const offset = html.indexOf(slot);
  if (offset < 0 || !html.slice(0, offset).includes('data-yv-shell="studio"')) {
    throw Error('Missing Studio preview slot');
  }
  const end = offset + slot.length;
  return { prefix: html.slice(0, end), suffix: html.slice(end) };
}

// The shell already contains the complete React payload. Validate the
// compressed asset before responding, but decode only the editable prefix.
export function indexedDocument(bytes, kind, url, data, reportPreview) {
  const html = gunzipSync(new Uint8Array(bytes), { maxOutputLength: 2 * 1024 * 1024 });
  const slot = '<noscript><a';
  const offset = html.indexOf(slot);
  if (offset < 0) return null;
  const end = offset + slot.length;
  const prefix = previewDocument(html.toString('utf8', 0, end), kind, url, data, reportPreview);
  return prefix && Buffer.concat([Buffer.from(prefix), html.subarray(end)]);
}

// Edit only the known document head and the non-script fallback. Never
// substitute user text in a React payload, script, URL host or asset path.
export function previewDocument(html, kind, url, data, reportPreview) {
  const end = html.indexOf('</head>');
  if (end < 0 || !html.includes('data-yv-shell="' + kind + '"')) return null;
  const preview = kind === 'studio' ? projectPreview(data.tracks, url.searchParams)
    : reportPreview?.(data.entries, url.searchParams, url.pathname);
  if (!preview) return null;
  const type = preview.image === '/og-image.jpeg' ? 'image/jpeg' : 'image/png';
  const values = {
    'og:url': SITE_ORIGIN + preview.url,
    'og:description': preview.summary, 'twitter:description': preview.summary,
    'og:image': SITE_ORIGIN + preview.image, 'twitter:image': SITE_ORIGIN + preview.image,
    'og:image:type': type, 'twitter:image:type': type,
    'og:image:alt': preview.summary, 'twitter:image:alt': preview.summary,
  };
  const head = html.slice(0, end).replace(/<meta (?:name|property)="([^"]+)" content="[^"]*"\/>/g,
    (tag, key) => Object.hasOwn(values, key) ? tag.replace(/content="[^"]*"/, () => 'content="' + escape(values[key]) + '"') : tag);
  if (!head.includes('property="og:image" content="' + escape(values['og:image']) + '"') ||
      !head.includes('name="twitter:description" content="' + escape(preview.summary) + '"')) return null;
  const rest = html.slice(end);
  const slot = rest.indexOf('<noscript><a');
  if (slot < 0) return null;
  return head + rest.slice(0, slot) + '<noscript><section data-yv-result="' + kind + '">' +
    preview.body + '</section>' + rest.slice(slot + '<noscript>'.length);
}
