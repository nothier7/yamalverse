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
      { ...analysis.pairs, tags: 'combinations combinaciones combinacions passeurs assists partners asistencias assistências assistències passes décisives goles gols buts' },
      analysis.chemistry,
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
      { path: '/yamal-vs-messi-vs-ronaldo', en: 'Yamal, Messi & CR7', es: 'Yamal, Messi y CR7', tags: 'lionel cristiano ronaldo' },
      { path: '/yamal-vs-messi', en: 'Yamal vs Messi', es: 'Yamal vs. Messi', tags: 'lionel' },
      { path: '/yamal-vs-ronaldo', en: 'Yamal vs Ronaldo', es: 'Yamal vs. Ronaldo', tags: 'cr7 cristiano' },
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
      { path: '/chart-builder', en: 'Chart builder' },
      { path: '/stat-cards', en: 'Stat cards', es: 'Tarjetas de estadísticas' },
      { path: '/coverage', en: 'Data coverage', es: 'Cobertura de datos' },
    ],
  },
] as const;

type DirectoryItem = { path: string; en: string; tags?: string } & Partial<Record<SiteLanguage, string>>;
type DirectoryGroup = { key: typeof groups[number]['key']; title: string; items: { label: string; href: string }[] };

function normalized(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[-/&.,]/g, ' ').trim();
}

export function statsDirectory(locale: SiteLanguage, query = ''): DirectoryGroup[] {
  const translated = locale === 'en' || locale === 'es' ? [] : reportLinks(locale).items;
  const labels = new Map(translated.map(item => [item.href, item.label]));
  const search = normalized(query);
  const terms = search.split(/\s+/).filter(Boolean);
  const result: DirectoryGroup[] = [];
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
