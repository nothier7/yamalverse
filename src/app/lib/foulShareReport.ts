import { context, games, text } from '../fouls-drawn/labels.ts';
import { mapText } from '../fouls-drawn/mapText.ts';
import type { FoulMapData } from './foulMap';
import { foulBreakdown, foulCardFilters, foulZones } from './foulMapSelection.ts';
import type { FoulSelection } from './foulShare';
import type { SiteLanguage } from './siteLanguages';

export function foulMapSummary(map: FoulMapData, { zone, card, filters }: FoulSelection, locale: SiteLanguage) {
  const t = mapText[locale];
  const { fouls, zones: byZone, cards: byCard } = foulBreakdown(map, zone, card);
  const total = fouls.length;
  const points = fouls.flatMap(foul => foul.position
    ? [{ ...foul.position, zone: foul.zone, card: foul.card?.kind ?? null }] : []);
  const zones = foulZones.filter(key => key !== 'all').map(key => ({
    key, label: t[key], count: zone === 'all' || zone === key ? byZone[key] : null,
  }));
  const cards = foulCardFilters.filter(key => key !== 'all').filter(key => card === 'all' || card === key).map(key => ({
    key, label: t[key], count: byCard[key],
  }));
  const title = 'Lamine Yamal · ' + text[locale].fouls;
  const scope = context(filters, locale);
  const coverage = map.verified + '/' + map.games + ' ' + games(map.games, locale);
  const sources = new Set(fouls.map(f => f.match.source.includes('espn.com/') ? 'ESPN' : 'LaLiga'));
  const selected = [t[zone], card === 'all' ? t.allFouls : t[card]].join(' · ');
  const plotted = points.length + '/' + total;
  const summary = total
    ? [scope, selected, text[locale].fouls + ': ' + total, t.plotted + ': ' + plotted, coverage, t.cardNote].join(' · ')
    : scope + ' · ' + t.empty;
  return { total, title, scope, coverage, sources: [...sources].join(' / '), selected, plotted, summary, points, zones, cards };
}

export type FoulMapSummary = ReturnType<typeof foulMapSummary>;
