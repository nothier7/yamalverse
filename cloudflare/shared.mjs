import { SITE_ORIGIN } from '../src/app/lib/siteOrigin.ts';
import { Buffer } from 'node:buffer';
import { gunzipSync } from 'node:zlib';
import { localizedPath, siteLanguage } from '../src/app/lib/siteLanguages.ts';
import { teamName } from '../src/app/lib/footballNames.ts';
import { bigGameReport } from '../src/app/lib/bigGameReport.ts';
import { bigGameSocial } from '../src/app/lib/bigGameSocial.ts';
import { bigGameSeasons } from '../src/app/lib/bigGameSeasons.ts';
import { seasonPresentation } from '../src/app/big-games/seasonText.ts';
import { logText } from '../src/app/big-games/logText.ts';
import { statsText } from '../src/app/lib/bigGamesText.ts';
import { readProject } from '../src/app/lib/creatorStudio.ts';
import { birthday } from '../src/app/lib/careerRace.ts';
import { cutoff, labels, names, teams } from '../src/app/lib/careerRaceLabels.ts';

const escape = value => String(value).replaceAll('&', '&amp;').replaceAll('"', '&quot;')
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

function reportPreview(entries, params, path) {
  const locale = siteLanguage(path);
  const report = bigGameReport(entries, params, locale);
  const comparison = params.has('season') && params.has('against') && bigGameSeasons(entries, report, params, locale);
  const social = comparison?.expanded && comparison.comparable
    ? { summary: seasonPresentation(comparison, locale).caption, url: comparison.href, image: { url: comparison.image } }
    : bigGameSocial(report, locale);
  const summary = social?.summary ?? logText[locale].empty;
  const t = statsText[locale];
  const games = report.qualifying;
  const start = 20 * Math.min(Math.ceil(games.length / 20) - 1, Number(params.get('page') ?? 1) - 1);
  const links = games.slice(start, start + 20).map(({ match: m }) => {
    const label = [m.date, teamName(m.team, locale), m.result_score, teamName(m.opponent, locale),
      t.goals + ': ' + (m.goals ?? '–'), t.assists + ': ' + (m.assists ?? '–'), t.minutes + ': ' + (m.minutes ?? '–')];
    return '<li><a href="' + localizedPath('/matches/' + m.id, locale) + '">' + escape(label.join(' · ')) + '</a></li>';
  });
  return { summary, url: social?.url ?? path, image: social?.image.url ?? '/og-image.jpeg',
    body: '<p>' + escape(summary) + '</p><ul>' + links.join('') + '</ul>' };
}

// The shell already contains the complete React payload. Validate the
// compressed asset before responding, but decode only the editable prefix.
export function indexedDocument(bytes, kind, url, data) {
  const html = gunzipSync(new Uint8Array(bytes), { maxOutputLength: 2 * 1024 * 1024 });
  const slot = '<noscript><a';
  const offset = html.indexOf(slot);
  if (offset < 0) return null;
  const end = offset + slot.length;
  const prefix = previewDocument(html.toString('utf8', 0, end), kind, url, data);
  return prefix && Buffer.concat([Buffer.from(prefix), html.subarray(end)]);
}

// Edit only the known document head and the non-script fallback. Never
// substitute user text in a React payload, script, URL host or asset path.
export function previewDocument(html, kind, url, data) {
  const end = html.indexOf('</head>');
  if (end < 0 || !html.includes('data-yv-shell="' + kind + '"')) return null;
  const preview = kind === 'studio' ? projectPreview(data.tracks, url.searchParams)
    : reportPreview(data.entries, url.searchParams, url.pathname);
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
