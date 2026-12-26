import { readSelection, selectionQuery, type Matchup, type Score, type Selection } from './careerRace.ts';
import { cutoff, labels, names, racePath, teams } from './careerRaceLabels.ts';
import type { SiteLanguage } from './siteLanguages';

export type RaceQuery = Record<string, string | string[] | undefined>;

export function readRaceQuery(query: RaceQuery) {
  const params = new URLSearchParams();
  for (const key of ['mode', 'team', 'stat', 'at']) {
    const value = query[key];
    if (typeof value === 'string') params.set(key, value);
  }
  return readSelection(params);
}

export function comparisonSocial(score: Score, selection: Selection, rival: Matchup, locale: SiteLanguage) {
  const { mode, team, stat } = selection;
  const selected = selectionQuery({ ...selection, at: score.at });
  const query = new URLSearchParams({ locale, rival });
  selected.forEach((value, key) => query.set(key, value));
  const path = racePath(rival, locale);
  const isDefault = mode === 'age' && team === 'all' && stat === 'ga' && selection.at === null;
  const values = score.entries.map(({ player, line }) => {
    const { first, name } = labels[player];
    return first + ' ' + name + ' ' + (line[stat] ?? '—');
  });
  const summary = [cutoff(mode, score.at, locale), teams(locale, rival)[team],
    names[locale][stat] + ': ' + values.join(', ')].join(' · ');
  return {
    url: isDefault ? path : path + '?' + selected,
    summary,
    image: { url: '/comparison-preview?' + query, width: 1200, height: 630, alt: summary, type: 'image/png' },
  };
}
