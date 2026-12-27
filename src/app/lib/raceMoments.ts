import type { Metric, Race, Rival } from './careerRace.ts';
import { labels } from './careerRaceLabels.ts';
import type { SiteLanguage } from './siteLanguages.ts';

type Moment = { at: number; rival: Rival; kind: 'tie' | 'ahead' | 'behind' };

// Read both totals at a shared cutoff before detecting a change, including
// when both players scored on the same appearance number or calendar age.
export function raceMoments(race: Race, metric: Metric) {
  const moments: Moment[] = [];
  const first = race.series[0].points;
  for (const { player, points } of race.series) {
    if (player === 'yamal') continue;
    let i = 0, j = 0, previous = 0;
    while (i < first.length || j < points.length) {
      const at = Math.min(first[i]?.at ?? Infinity, points[j]?.at ?? Infinity);
      while (first[i]?.at === at) i++;
      while (points[j]?.at === at) j++;
      if (!i || !j) continue;
      const a = first[i - 1][metric], b = points[j - 1][metric];
      if (a === null || b === null) break;
      const direction = Math.sign(a - b);
      if (direction !== previous && a > 0 && b > 0) {
        moments.push({ at, rival: player, kind: direction === 0 ? 'tie' : direction > 0 ? 'ahead' : 'behind' });
      }
      previous = direction;
    }
  }
  return moments.sort((a,b) => b.at - a.at);
}

export function featuredMoment(race: Race) {
  const latest = raceMoments(race, 'ga')[0];
  return latest && race.max - latest.at <= 5 ? latest : null;
}

const copy = {
  en: { tie: 'Yamal level with #', ahead: 'Yamal moves ahead of #', behind: '# moves ahead of Yamal' },
  es: { tie: 'Yamal empata con #', ahead: 'Yamal supera a #', behind: '# supera a Yamal' },
  fr: { tie: 'Yamal à égalité avec #', ahead: 'Yamal passe devant #', behind: '# passe devant Yamal' },
  pt: { tie: 'Yamal empata com #', ahead: 'Yamal ultrapassa #', behind: '# ultrapassa Yamal' },
  ca: { tie: 'Yamal empata amb #', ahead: 'Yamal supera #', behind: '# supera Yamal' },
};

export function momentLabel(moment: Moment, locale: SiteLanguage) {
  return copy[locale][moment.kind].replace('#', labels[moment.rival].name);
}
