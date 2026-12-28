import { buildChanceCreationReport, chanceCreationParams, chanceCreationPath, type ChanceCreationFilters } from './chanceCreation.ts';
import { canShareChances, chanceImage, chanceShareMetadata, chanceShareUrl } from './chanceShare.ts';
import { versionedChart } from './chartCache.ts';
import { chanceViewsCopy } from '../chance-creation/labels.ts';
import { isSiteLanguage, siteLanguages, type SiteLanguage } from './siteLanguages.ts';

export const studioGraphics = ['network', 'zones', 'assists', 'keepers', 'scatter', 'expected'] as const;
type Graphic = typeof studioGraphics[number];
const titles: Record<Graphic, string> = {
  network: 'Assist network', zones: 'Heatmaps', assists: 'Assist breakdown',
  keepers: 'Goalkeepers', scatter: 'Teammate finishing', expected: 'Actual vs expected',
};

export function graphicPath(locale: SiteLanguage, filters: ChanceCreationFilters) {
  const view = studioGraphics.find(v => v === filters.view);
  if (!view) return null;
  const params = chanceCreationParams(filters);
  params.delete('view');
  const query = new URLSearchParams({ graphic: view, locale });
  params.forEach((value, key) => query.set(key, value));
  return '/studio?' + query;
}

type Query = Record<string, string | string[] | undefined>;
const allowed = new Set(['graphic', 'locale', 'player', 'team', 'period', 'competition', 'sort', 'pass', 'finish', 'minimum', 'keeper']);
export function studioGraphic(rows: Parameters<typeof buildChanceCreationReport>[0], query: Query) {
  const { graphic, locale = 'en', ...params } = query;
  const view = studioGraphics.find(v => v === graphic);
  if (!view || typeof locale !== 'string' || !isSiteLanguage(locale) ||
    Object.entries(query).some(([key, value]) => !allowed.has(key) || typeof value !== 'string' || !value)) return null;
  const report = buildChanceCreationReport(rows, { ...params, view });
  if (!canShareChances(report)) return null;
  const { filters } = report;
  const preview = chanceShareMetadata(locale, report).openGraph.images[0];
  if (!('alt' in preview)) return null;
  const path = (next: Graphic, lang: SiteLanguage) => graphicPath(lang, { ...filters, view: next });
  return {
    kind: 'chance' as const, view, locale, title: chanceViewsCopy[locale][view], alt: preview.alt,
    wide: preview.url, square: versionedChart(chanceImage(locale, filters, true), report),
    report: chanceCreationPath(locale, filters), share: chanceShareUrl(locale, filters),
    filename: 'yamal-' + [view, filters.player, locale].filter(Boolean).join('-'),
    choices: studioGraphics.map(key => {
      const next = { ...filters, view: key };
      const available = key === view || canShareChances(buildChanceCreationReport(
        rows, Object.fromEntries(chanceCreationParams(next)),
      ));
      return { key, label: titles[key], href: available ? graphicPath(locale, next) : null };
    }),
    languages: siteLanguages.map(lang => ({ lang, href: path(view, lang) })),
  };
}
export type StudioGraphic = NonNullable<ReturnType<typeof studioGraphic>>;
