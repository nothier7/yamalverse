import { localizedPath, siteLanguage } from '../src/app/lib/siteLanguages.ts';
import { teamName } from '../src/app/lib/footballNames.ts';
import { bigGameReport } from '../src/app/lib/bigGameReport.ts';
import { bigGameSocial } from '../src/app/lib/bigGameSocial.ts';
import { bigGameSeasons } from '../src/app/lib/bigGameSeasons.ts';
import { seasonPresentation } from '../src/app/big-games/seasonText.ts';
import { logText } from '../src/app/big-games/logText.ts';
import { statsText } from '../src/app/lib/bigGamesText.ts';
import { escape, indexedDocument as indexed, previewDocument as preview } from './preview-document.mjs';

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

export function indexedDocument(bytes, kind, url, data) {
  return indexed(bytes, kind, url, data, reportPreview);
}

export function previewDocument(html, kind, url, data) {
  return preview(html, kind, url, data, reportPreview);
}
