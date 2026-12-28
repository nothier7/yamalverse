import type { Metadata } from 'next';
import { chanceCreationParams, chanceCreationPath, type ChanceCreationFilters, type ChanceCreationReport } from './chanceCreation.ts';
import { versionedChart } from './chartCache.ts';
import { shareUrl } from './engagement.ts';
import { competitionName } from './footballNames.ts';
import type { SiteLanguage } from './siteLanguages.ts';
import { labels, percent } from '../shooting/labels.ts';
import { metric } from '../chance-creation/recipientFinishingLabels.ts';
import { chanceLabels, chanceViewsCopy } from '../chance-creation/labels.ts';
import { recipientMapLabels } from '../chance-creation/recipientMapLabels.ts';
import { recipientFinishingCard } from './recipientFinishing.ts';
import { recipientPitch } from './recipientPitch.ts';
import { recipientQualityCard } from './recipientQuality.ts';
import { qualityLabels } from '../chance-creation/recipientQualityLabels.ts';
import { bigLabels } from '../chance-creation/bigLabels.ts';
import { intervalLabel } from './recipientBigChances.ts';

export function canShareChances(report: ChanceCreationReport) {
  return report.valid && report.chances > 0 && report.players.length > 0 &&
    (!report.filters.player || report.selected?.slug === report.filters.player) &&
    (report.filters.view !== 'map' || recipientPitch(report.shots).marks.length > 0) &&
    (report.filters.view !== 'quality' || !!recipientQualityCard(report)) &&
    (report.filters.view !== 'big' || !!report.big?.games.length) &&
    (report.filters.view !== 'finishing' || !!recipientFinishingCard(report));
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
  const keys = ['locale', 'view', 'team', 'period', 'competition', 'sort', 'player', 'format'];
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
  const { team, period, competition, view } = report.filters;
  const t = labels[locale];
  const covered = view === 'big' ? report.big?.games.length :
    view === 'quality' ? recipientQualityCard(report)?.group.games : report.covered;
  return [
    team === 'club' ? t.Club : team === 'spain' ? t.International : t.both,
    period === 'all' ? chanceLabels[locale].allPeriods : period.replace('-', '/'),
    competition === 'all' ? t.competition : competitionName(competition, locale),
    (covered ?? 0) + '/' + report.matches + ' ' + (report.matches === 1 ? t.game : t.games),
  ].join(' · ');
}

function chanceAlt(locale: SiteLanguage, report: ChanceCreationReport) {
  const t = chanceLabels[locale];
  const stats = report.selected ?? report;
  const view = report.filters.view;
  const heading = ['Lamine Yamal', report.selected?.name,
    view !== 'partners' && chanceViewsCopy[locale][view], chanceScope(locale, report)].filter(Boolean);
  if (view === 'big' && report.big) {
    const b = bigLabels[locale];
    return [...heading, b.missed + ': ' + intervalLabel(report.big),
      b.covered + ': ' + report.big.games.length].join(' · ');
  }
  if (view === 'quality') {
    const card = recipientQualityCard(report);
    if (!card) return '';
    const { group } = card, q = qualityLabels[locale];
    return [...heading, group.model, q.games + ': ' + group.games, q.shots + ': ' + group.shots,
      t.goals + ': ' + group.goals, 'xG: ' + metric(group.xg, locale),
      q.perShot + ': ' + metric(group.xg / group.shots, locale)].join(' · ');
  }
  if (view === 'finishing') {
    const card = recipientFinishingCard(report);
    if (!card) return '';
    const row = card.focus ?? card.group;
    return [...heading, card.group.model, labels[locale].shots + ': ' + row.shots, t.goals + ': ' + row.goals,
      'xG: ' + metric(row.xg, locale), t.goals + ' − xG: ' + metric(row.difference, locale, true)].join(' · ');
  }
  return [...heading, t.chances + ': ' + stats.chances, t.goals + ': ' + stats.goals,
    view === 'map' ? recipientMapLabels[locale].mapped + ': ' + recipientPitch(report.shots).marks.length :
      t.unconverted + ': ' + stats.unconverted, t.conversion + ': ' + percent(100 * stats.goals / stats.chances, locale),
  ].join(' · ');
}

export function chanceShareMetadata(locale: SiteLanguage, report: ChanceCreationReport | null) {
  const images = report && canShareChances(report) ? [{
    url: versionedChart(chanceImage(locale, report.filters), report),
    width: 1200, height: 630, type: 'image/png',
    alt: chanceAlt(locale, report),
  }] : [{ url: '/og-image.jpeg' }];
  return { openGraph: { images }, twitter: { card: 'summary_large_image', images } } satisfies Pick<Metadata, 'openGraph' | 'twitter'>;
}
