import { buildMatchup, compareAt, readSelection, selectionQuery,
  type Game, type Matchup, type Selection } from './careerRace.ts';
import { barRace, type Pacing } from './barRace.ts';
import { comparisonPost } from './comparisonFinding.ts';
import { isSiteLanguage, type SiteLanguage } from './siteLanguages.ts';

export type StudioData = {
  yamal: readonly Game[];
  archive: { messi: readonly Game[]; ronaldo: readonly Game[] };
};
export type Project = Selection & { rival: Matchup; locale: SiteLanguage };

export function readProject(query: Record<string, string | string[] | undefined>): Project {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) if (typeof value === 'string') params.set(key, value);
  return {
    ...readSelection(params),
    mode: query.mode === 'age' ? 'age' : 'games',
    rival: query.rival === 'messi' || query.rival === 'ronaldo' ? query.rival : 'both',
    locale: isSiteLanguage(query.locale) ? query.locale : 'en',
  };
}

export function studioView(data: StudioData, project: Project, pace?:Pacing) {
  const { rival, stat, team, mode, locale } = project;
  const race = buildMatchup(data.yamal, rival === 'both'
    ? { rival, archive: data.archive }
    : { rival, archive: data.archive[rival] }, mode, team);
  if (!race.max) return null;
  const score = compareAt(race, project.at);
  const selected = { ...project, at: score.at };
  const query = selectionQuery(selected);
  query.set('rival', rival);
  query.set('locale', locale);
  const post = comparisonPost({ race, score, stat, locale }, null);
  const film = barRace({ race, stat, at: score.at, pace });
  const complete = score.entries.every(({line}) => line[stat] !== null && line.games > 0);
  return { race, score, selected, post, film, complete, path: '/studio?' + query,
    filename: ['yamal', rival === 'both' ? 'messi-ronaldo' : rival, team, mode, score.at, stat, locale].join('-') };
}

export type StudioView = NonNullable<ReturnType<typeof studioView>>;
