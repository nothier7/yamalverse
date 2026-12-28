import type { Metadata } from 'next';
import { chanceCreationParams, chanceCreationPath, type ChanceCreationFilters, type ChanceCreationReport } from './chanceCreation.ts';
import { versionedChart } from './chartCache.ts';
import { shareUrl } from './engagement.ts';
import { competitionName } from './footballNames.ts';
import type { SiteLanguage } from './siteLanguages.ts';
import { labels, percent } from '../shooting/labels.ts';
import { chanceLabels } from '../chance-creation/labels.ts';

export function canShareChances(report: ChanceCreationReport) {
  return report.valid && report.chances > 0 && report.players.length > 0 &&
    (!report.filters.player || report.selected?.slug === report.filters.player);
}

export function chanceLeaders({ players, selected }: ChanceCreationReport, square: boolean) {
  const ranked = players.map((player, index) => ({ ...player, rank: index + 1 }));
  const limit = square ? 9 : 5;
  const focus = ranked.find(player => player.slug === selected?.slug);
  if (focus && focus.rank > limit) return [...ranked.slice(0, limit - 1), focus];
  return ranked.slice(0, limit);
}

export function chanceShareUrl(locale: SiteLanguage, filters: ChanceCreationFilters) {
  return shareUrl(chanceCreationPath(locale, filters).split('?')[0], chanceCreationParams(filters));
}

export function chanceImage(locale: SiteLanguage, filters: ChanceCreationFilters, square = false) {
  const query = new URLSearchParams({ locale });
  chanceCreationParams(filters).forEach((value, key) => query.set(key, value));
  if (square) query.set('format', 'square');
  return '/chance-creation/chart?' + query;
}

export function chanceChartQuery(params: URLSearchParams) {
  const keys = ['locale', 'team', 'period', 'competition', 'sort', 'player', 'format'];
  for (const [key, value] of params) {
    if (!keys.includes(key) || !value || params.getAll(key).length !== 1) return null;
  }
  if (params.has('format') && params.get('format') !== 'square') return null;
  const query = new URLSearchParams(params);
  query.delete('locale');
  query.delete('format');
  return query;
}

export function chanceScope(locale: SiteLanguage, report: ChanceCreationReport) {
  const { team, period, competition } = report.filters;
  const t = labels[locale];
  return [
    team === 'club' ? t.Club : team === 'spain' ? t.International : t.both,
    period === 'all' ? chanceLabels[locale].allPeriods : period.replace('-', '/'),
    competition === 'all' ? t.competition : competitionName(competition, locale),
    report.covered + '/' + report.matches + ' ' + (report.matches === 1 ? t.game : t.games),
  ].join(' · ');
}

export function chanceShareMetadata(locale: SiteLanguage, report: ChanceCreationReport | null) {
  const t = chanceLabels[locale];
  const stats = report?.selected ?? report;
  const images = report && stats && canShareChances(report) ? [{
    url: versionedChart(chanceImage(locale, report.filters), report),
    width: 1200, height: 630, type: 'image/png',
    alt: [
      'Lamine Yamal', report.selected?.name, chanceScope(locale, report),
      t.chances + ': ' + stats.chances, t.goals + ': ' + stats.goals,
      t.unconverted + ': ' + stats.unconverted, t.conversion + ': ' + percent(100 * stats.goals / stats.chances, locale),
    ].filter(Boolean).join(' · '),
  }] : [{ url: '/og-image.jpeg' }];
  return { openGraph: { images }, twitter: { card: 'summary_large_image', images } } satisfies Pick<Metadata, 'openGraph' | 'twitter'>;
}
