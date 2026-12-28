import { COMPETITIONS } from './competitionRecords.ts';
import { competitionName, teamName } from './footballNames.ts';
import { OPPONENT_PROFILES } from './opponents.ts';
import { keeperProfilePath, keeperProfiles } from './goalkeeperProfiles.ts';
import { analysis, reportLinks } from './reportLinks.ts';
import { localizedPath, type SiteLanguage } from './siteLanguages.ts';

export const explorerPath = '/stats';

const groups = [
  {
    key: 'matches',
    heading: { en: 'Matches & opponents', es: 'Partidos y rivales', fr: 'Matchs et adversaires', pt: 'Jogos e adversários', ca: 'Partits i rivals' },
    reports: [
      { path: '/matches', en: 'Match log', es: 'Partidos', fr: 'Matchs', pt: 'Jogos', ca: 'Partits', tags: 'ratings notas notes avaliações' },
      { path: '/calendar', en: 'Match calendar', es: 'Calendario', tags: 'fixtures schedule' },
      { path: '/big-games', en: 'Big games', es: 'Grandes partidos', tags: 'rankings top' },
      { ...analysis.clutch, tags: 'equalizers late goals remontadas' },
      { ...analysis.onOff, tags: 'on off onoff substitutions sustituciones suplente remplaçant substituto suplent impact con y sin yamal' },
      { path: '/opponents', en: 'Opponents', es: 'Rivales' },
      { path: '/competitions', en: 'Competitions', es: 'Competiciones', tags: 'la liga champions league euros mundial world cup' },
      { path: '/knockouts', en: 'Knockouts', es: 'Eliminatorias' },
      { path: '/finals', en: 'Finals', es: 'Finales' },
    ],
  },
  {
    key: 'shots',
    heading: { en: 'Goals & shooting', es: 'Goles y remates', fr: 'Buts et tirs', pt: 'Gols e chutes', ca: 'Gols i xuts' },
    reports: [
      { path: '/shooting', en: 'Shooting', es: 'Remates', tags: 'shots accuracy' },
      analysis.map,
      analysis.evolution,
      analysis.finishing,
      analysis.keepers,
      { path: '/shooting/xg-xa', en: 'xG & xA', es: 'xG y xA', tags: 'expected goals assists' },
      analysis.threat,
    ],
  },
  {
    key: 'creation',
    heading: { en: 'Passing & creation', es: 'Pases y creación', fr: 'Passes et création', pt: 'Passes e criação', ca: 'Passades i creació' },
    reports: [
      { path: '/playmaking', en: 'Playmaking', es: 'Creación de juego', tags: 'assists chances asistencias assistências assistències passes décisives' },
      { ...analysis.chances, tags: 'chance creation key passes conversion misses partnerships ocasiones creadas asistencias remates duos parelles' },
      { ...analysis.pairs, tags: 'combinations combinaciones combinacions passeurs assists partners asistencias assistências assistències passes décisives goles gols buts' },
      analysis.chemistry,
      { ...analysis.teammates, tags: 'lineups starts starting xi alineaciones titulares titularisations escalações alineacions' },
      { path: '/passing', en: 'Passing', es: 'Pases', tags: 'passes progressive progresivos' },
      analysis.lines,
      { path: '/dribbles', en: 'Dribbles', es: 'Regates', tags: 'take ons' },
      { path: '/fouls-drawn', en: 'Fouls drawn', es: 'Faltas recibidas' },
    ],
  },
  {
    key: 'comparison',
    heading: { en: 'Comparisons', es: 'Comparativas', fr: 'Comparaisons', pt: 'Comparações', ca: 'Comparacions' },
    reports: [
      { path: '/yamal-vs-messi', en: 'Yamal vs Messi', es: 'Yamal vs. Messi', tags: 'lionel' },
      { path: '/yamal-vs-ronaldo', en: 'Yamal vs Ronaldo', es: 'Yamal vs. Ronaldo', tags: 'cr7 cristiano' },
      { path: '/yamal-vs-messi-vs-ronaldo', en: 'Yamal, Messi & CR7', es: 'Yamal, Messi y CR7', tags: 'lionel cristiano ronaldo bar race video carrera de barras' },
      { path: '/young-stars', en: 'Young stars' },
      { path: '/top-right-lamine', en: 'Top Right Lamine', es: 'Lamine arriba a la derecha', tags: 'radar' },
      { path: '/progression', en: 'Progression' },
      { path: '/opponents/compare', en: 'Compare opponents', es: 'Comparar rivales' },
    ],
  },
  {
    key: 'movement',
    heading: { en: 'Movement & defense', es: 'Movimiento y defensa', fr: 'Déplacements et défense', pt: 'Movimento e defesa', ca: 'Moviment i defensa' },
    reports: [
      { path: '/pitch-maps', en: 'Pitch maps', es: 'Mapas de campo', tags: 'uefa zones' },
      { path: '/speed', en: 'Speed & distance', es: 'Velocidad y distancia', tags: 'sprints' },
      { path: '/movement', en: 'Off the ball', es: 'Sin balón', tags: 'fifa world cup mundial' },
      { path: '/defense', en: 'Defense & recoveries', es: 'Defensa y recuperaciones', fr: 'Défense et récupérations',
        pt: 'Defesa e recuperações', ca: 'Defensa i recuperacions', tags: 'tackles interceptions' },
      { path: '/availability', en: 'Availability', es: 'Disponibilidad', tags: 'starts absences' },
    ],
  },
  {
    key: 'career',
    heading: { en: 'Career & tools', es: 'Carrera y herramientas', fr: 'Carrière et outils', pt: 'Carreira e ferramentas', ca: 'Trajectòria i eines' },
    reports: [
      { path: '/seasons', en: 'Season archive', es: 'Temporadas' },
      { path: '/club', en: 'Club stats', tags: 'barcelona barça' },
      { path: '/international', en: 'Spain stats', tags: 'spain international' },
      { path: '/per90', en: 'Per 90' },
      { path: '/motm', en: 'MOTM', tags: 'man of the match awards' },
      { path: '/honours', en: 'Honours', es: 'Palmarés', tags: 'titles trophies titulos' },
      { path: '/studio', en: 'Creator Studio', tags: 'graphics video editor bar race branding' },
      { path: '/chart-builder', en: 'Chart builder' },
      { path: '/stat-cards', en: 'Stat cards', es: 'Tarjetas de estadísticas' },
      { path: '/coverage', en: 'Data coverage', es: 'Cobertura de datos' },
    ],
  },
] as const;

type DirectoryItem = { path: string; en: string; tags?: string } & Partial<Record<SiteLanguage, string>>;
export type DirectoryRoster = { opponents: string[]; partners: [string, string][] };
type Result = { label: string; href: string; englishOnly?: boolean };
type DirectoryGroup = { key: typeof groups[number]['key'] | 'direct'; title: string; items: Result[] };

const shortcuts = {
  en: ['Quick links', 'Late goals', 'Late assists'],
  es: ['Enlaces rápidos', 'Goles tardíos', 'Asistencias tardías'],
  fr: ['Accès rapide', 'Buts tardifs', 'Passes décisives tardives'],
  pt: ['Atalhos', 'Gols tardios', 'Assistências tardias'],
  ca: ['Dreceres', 'Gols tardans', 'Assistències tardanes'],
};

function normalized(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-/&.,’'\s]+/g, ' ').trim();
}

function directResults(locale: SiteLanguage, terms: string[], roster?: DirectoryRoster) {
  const words = terms.filter(t => !['vs', 'yamal', 'lamine', 'contra', 'contre'].includes(t));
  const items: Result[] = [];
  const search = words.join(' ');
  if (search.length < 2) return items;

  function add(path: string, label: string, names: string[], params?: Record<string, string>) {
    const aliases = names.map(normalized);
    const tokens = aliases.join(' ').split(' ');
    if (!words.every(w => tokens.some(t => t.startsWith(w)))) return;
    const local = localizedPath(path, locale);
    const href = (local ?? path) + (params ? '?' + new URLSearchParams(params) : '');
    const item = { label, href, englishOnly: !local };
    if (aliases.includes(search)) items.unshift(item);
    else items.push(item);
  }

  for (const p of OPPONENT_PROFILES) {
    const name = teamName(p.name, locale);
    const tags = p.slug === 'real-madrid' ? ['el clásico', 'el clàssic', 'el classico'] : [];
    add('/opponents/' + p.slug, 'Yamal vs ' + name, [name, ...p.names, ...tags]);
  }
  for (const keeper of keeperProfiles) {
    add(keeperProfilePath(keeper.slug), 'Yamal vs ' + keeper.name, [keeper.name, keeper.slug]);
  }
  for (const opponent of roster?.opponents ?? []) {
    const name = teamName(opponent, locale);
    add('/matches', 'Yamal vs ' + name, [name, opponent], { q: opponent });
  }
  for (const [id, name] of roster?.partners ?? []) {
    add(analysis.pairs.path, 'Yamal ↔ ' + name, [name], { partner: id });
  }
  for (const c of COMPETITIONS) {
    const name = competitionName(c.key, locale);
    const tag = c.slug === 'champions-league' ? 'UCL' : c.slug === 'euros' ? 'eurocopa' : '';
    add('/' + c.slug, name, [name, c.name, c.slug, c.key, tag]);
  }
  for (const [type, i] of [['goal', 1], ['assist', 2]] as const) {
    add(analysis.clutch.path, shortcuts[locale][i] + ' · 76′+', Object.values(shortcuts).map(labels => labels[i]), { type, late: '1' });
  }
  return items;
}

export function statsDirectory(locale: SiteLanguage, query = '', roster?: DirectoryRoster): DirectoryGroup[] {
  const translated = locale === 'en' || locale === 'es' ? [] : reportLinks(locale).items;
  const labels = new Map(translated.map(item => [item.href, item.label]));
  const search = normalized(query);
  const terms = search.split(/\s+/).filter(Boolean);
  const result: DirectoryGroup[] = [];
  const direct = directResults(locale, terms, roster);
  if (direct.length) result.push({ key: 'direct', title: shortcuts[locale][0], items: direct });
  for (const group of groups) {
    const title = group.heading[locale];
    const items: DirectoryGroup['items'] = [];
    const reports: readonly DirectoryItem[] = group.reports;
    for (const report of reports) {
      const href = localizedPath(report.path, locale);
      if (!href) continue;
      const label = report[locale] ?? labels.get(href);
      if (!label) continue;
      if (terms.length) {
        const haystack = normalized([title, label, report.en, report.tags].join(' '));
        if (!terms.every(term => haystack.includes(term))) continue;
      }
      if (search && normalized(label) === search) items.unshift({ label, href });
      else items.push({ label, href });
    }
    if (!items.length) continue;
    const entry = { key: group.key, title, items };
    if (search && normalized(items[0].label) === search) result.unshift(entry);
    else result.push(entry);
  }
  return result;
}
