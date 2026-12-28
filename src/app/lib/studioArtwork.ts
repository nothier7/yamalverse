import { compareAt, readSelection, selectionQuery, type Matchup, type Race, type Selection } from './careerRace.ts';
import { cutoff, labels, names, racePath, teams } from './careerRaceLabels.ts';
import { shareUrl } from './engagement.ts';
import { isSiteLanguage, languageTag, localizedPath, siteLanguages, type SiteLanguage } from './siteLanguages.ts';
import { comparePlayers, inGroup, readView, seasons, viewQuery, yamalId, type Snapshot, type View } from './topRight.ts';
import { topRightCopy } from './topRightCopy.ts';

type Params = Record<string, string | string[] | undefined>;
type Project =
  | { kind: 'comparison'; locale: SiteLanguage; rival: Matchup; selection: Selection }
  | { kind: 'top-right'; locale: SiteLanguage; view: View };

export function artworkPath(project: Project) {
  const query = new URLSearchParams({ graphic: project.kind, locale: project.locale });
  if (project.kind === 'comparison') query.set('rival', project.rival);
  const filters = project.kind === 'comparison' ? selectionQuery(project.selection) : viewQuery(project.view);
  return '/studio?' + query + '&' + filters;
}

// Require every supplied field to survive parsing. The public explorers
// may tolerate typos; a creator should never export a substituted chart.
export function readArtwork({ graphic, locale = 'en', ...filters }: Params): Project | null {
  if (typeof locale !== 'string' || !isSiteLanguage(locale)) return null;
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (typeof value !== 'string' || !value) return null;
    q.set(key, value);
  }
  const rival = q.get('rival');
  let project: Project;
  if (graphic === 'comparison' && (rival === 'both' || rival === 'messi' || rival === 'ronaldo')) {
    project = { kind: graphic, locale, rival, selection: readSelection(q) };
  } else if (graphic === 'top-right') {
    project = { kind: graphic, locale, view: readView(q) };
  } else return null;
  const canonical = new URLSearchParams(artworkPath(project).split('?')[1]);
  return [...q].every(([key, value]) => canonical.get(key) === value) ? project : null;
}

function links(project: Project, path: string, filters: URLSearchParams) {
  return {
    locale: project.locale, report: path + '?' + filters, share: shareUrl(path, filters),
    languages: siteLanguages.map(lang => ({lang, href: artworkPath({...project, locale: lang})})),
  };
}

export function comparisonArtwork(project: Extract<Project, {kind: 'comparison'}>, race: Race) {
  const { selection, rival, locale } = project;
  const { at, mode, team, stat } = selection;
  if (race.rival !== rival || race.mode !== mode || race.team !== team || !race.max ||
    (at !== null && (at < race.min || at > race.max))) return null;
  const score = compareAt(race, at);
  const frozen = { ...selection, at: score.at };
  const title = names[locale][stat];
  return {
    kind: project.kind, race, at: score.at, stat, title,
    ...links({...project, selection:frozen}, racePath(rival, locale), selectionQuery(frozen)),
    filename: ['yamal',rival,mode,score.at,team,stat,locale].join('-'),
    alt: [title, cutoff(mode, score.at, locale), teams(locale, rival)[team],
      ...score.entries.map(({player,line}) => labels[player].name + ': ' + (line[stat] ?? '—'))].join(' · '),
    choices: (['messi','ronaldo','both'] as const).map(key => ({
      key, label: key === 'messi' ? 'Messi' : key === 'ronaldo' ? 'Ronaldo' : 'Messi & Ronaldo',
      href: artworkPath({...project, rival:key, selection: at === null ? selection : frozen}),
    })),
  };
}

export function topRightArtwork(project: Extract<Project, {kind: 'top-right'}>, snapshot: Snapshot) {
  const {locale, view} = project;
  if (snapshot.season !== view.season) return null;
  const t = topRightCopy[locale];
  const {rows, focus, x, y} = comparePlayers(snapshot.players, yamalId, view, { metrics:t.metrics, locale:languageTag[locale] });
  const peer = rows.find(p => p.id === view.pin);
  if (!focus || (view.pin && !peer)) return null;
  const title = (view.league === 'La Liga' ? view.league : t.shortLeagues) + ' · ' + seasons[view.season];
  return {
    kind: project.kind, view, title, snapshot: {...snapshot, players: snapshot.players.filter(p => inGroup(p,view))},
    ...links(project, localizedPath('/top-right-lamine', locale) ?? '/top-right-lamine', viewQuery(view)),
    filename: ['top-right-lamine',view.season,view.chart,view.pair,locale].join('-'),
    alt: [t.heading,title,view.chart === 'radar' ? t.cardRadar : x.title + ' × ' + y.title,
      peer?.name, rows.length + ' ' + (view.attackers ? t.cardAttack : t.cardGroup),view.minutes + '+ ' + t.cardMinutes,
      view.totals ? t.totals : t.per90].filter(Boolean).join(' · '),
    choices: (['scatter','radar'] as const).map(key => ({
      key, label: key === 'scatter' ? 'Scatter plot' : 'Radar', href: artworkPath({...project,view:{...view,chart:key}}),
    })),
  };
}

export type Artwork = NonNullable<ReturnType<typeof comparisonArtwork | typeof topRightArtwork>>;
