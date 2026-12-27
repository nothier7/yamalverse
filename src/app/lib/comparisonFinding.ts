import { birthday, selectionQuery, type Metric, type Race, type Score } from './careerRace.ts';
import { cutoff, labels, names, racePath, teams } from './careerRaceLabels.ts';
import { storyPath } from './comparisonStories.ts';
import { momentLabel, type raceMoments } from './raceMoments.ts';
import { shareUrl } from './engagement.ts';
import type { SiteLanguage } from './siteLanguages.ts';

type View = { race: Race; score: Score; stat: Metric; locale: SiteLanguage };
type Swings = ReturnType<typeof raceMoments>;
const phrases = {
  en: { last: 'Last 10 games each', crossed: 'reaches', age: 'Games played', tie: 'Share this tie', share: 'Share result', read: 'Full story' },
  es: { last: 'Últimos 10 partidos de cada uno', crossed: 'alcanza', age: 'Partidos jugados', tie: 'Compartir empate', share: 'Compartir resultado', read: 'Ver historia' },
  fr: { last: '10 derniers matchs de chacun', crossed: 'atteint', age: 'Matchs joués', tie: 'Partager l’égalité', share: 'Partager le résultat', read: 'Lire le récit' },
  pt: { last: 'Últimos 10 jogos de cada um', crossed: 'chega a', age: 'Jogos disputados', tie: 'Compartilhar empate', share: 'Compartilhar resultado', read: 'Ver história' },
  ca: { last: 'Últims 10 partits de cadascun', crossed: 'arriba a', age: 'Partits disputats', tie: 'Comparteix l’empat', share: 'Comparteix el resultat', read: 'Llegeix la història' },
};

function storyAt({ race, score, stat }: View) {
  if (race.rival !== 'both' || race.team !== 'all' || stat !== 'ga') return;
  if (race.mode === 'age') {
    if (score.at === birthday(18)) return 'age-18';
    if (score.at === birthday(19)) return 'age-19';
  } else {
    if (score.at === 50) return 'first-50-games';
    if (score.at === 200) return 'first-200-games';
    if (score.at === 100) return 'first-100-games';
    if (score.at === 150) return 'first-150-games';
  }
}

export function comparisonFinding(view: View, swings: Swings) {
  const { race, score, stat, locale } = view;
  const t = phrases[locale];
  const metric = names[locale][stat];
  const { entries, at } = score;
  if (entries.some(({ line }) => line[stat] === null || !line.games)) return null;
  const slug = storyAt(view);
  const story = slug && { href: storyPath(slug, locale), label: t.read };
  const tied = entries.find(({ player, line }) =>
    player !== 'yamal' && score.yamal[stat] !== 0 && line[stat] === score.yamal[stat]);
  if (tied && tied.player !== 'yamal') {
    const headline = momentLabel({ at, kind: 'tie', rival: tied.player }, locale) + ' · ' + score.yamal[stat];
    const detail = stat === 'ga'
      ? [entries[0], tied].map(({ player, line }) => labels[player].name + ' ' + line.goals + ' + ' + line.assists).join(' · ')
      : metric;
    return { kind: 'tie', headline, detail, action: t.tie, story };
  }
  const swing = swings.find(m => m.at === at);
  if (swing) {
    const previous = entries.filter(e => e.player === 'yamal' || e.player === swing.rival)
      .map(e => e.points.findLast(p => p.at < at)?.[stat] ?? 0);
    const current = entries.find(e => e.player === swing.rival)?.line[stat];
    const detail = previous.join('–') + ' → ' + score.yamal[stat] + '–' + current + ' · Yamal / ' + labels[swing.rival].name;
    return { kind: 'swing', headline: momentLabel(swing, locale), detail, action: t.share, story };
  }
  for (const { player, line, points } of entries) {
    const value = line[stat];
    if (value === null || points[line.games - 1]?.at !== at) continue;
    const previous = points.findLast(p => p.at < at)?.[stat] ?? 0;
    const reached = [100, 75, 50, 25, 10].find(n => value >= n && previous < n);
    if (reached) return {
      kind: 'milestone', headline: labels[player].name + ' ' + t.crossed + ' ' + reached + (value > reached ? '+' : ''),
      detail: metric + ' · ' + cutoff(race.mode, at, locale), action: t.share, story,
    };
  }
  if (race.mode === 'age' && slug) {
    return {
      kind: 'birthday', headline: t.age + ' · ' + cutoff(race.mode, at, locale),
      detail: entries.map(e => labels[e.player].name + ' ' + e.line.games).join(' · '), action: t.share, story,
    };
  }
  if (entries.some(e => e.line.games <= 10)) return null;
  const lastTen = entries.map(({ player, points, line }) => {
    const before = points[line.games - 11][stat];
    if (before === null || line[stat] === null) return null;
    return labels[player].name + ' ' + (line[stat] - before);
  });
  if (lastTen.includes(null)) return null;
  return { kind: 'form', headline: t.last + ' · ' + metric, detail: lastTen.join(' · '), action: t.share, story };
}

export function comparisonPost(view: View, finding: ReturnType<typeof comparisonFinding>) {
  const { race, score, stat, locale } = view;
  const { mode, team, rival } = race;
  const query = selectionQuery({ mode, team, stat, at: score.at });
  if (finding) query.set('utm_content', 'finding');
  const url = shareUrl(racePath(rival, locale), query);
  const key = [cutoff(mode, score.at, locale), teams(locale, rival)[team], names[locale][stat]].join(' · ');
  const scores = score.entries.map(({ player, line }) => labels[player].name + ' ' + (line[stat] ?? '—'));
  let note = finding ? finding.headline + ' · ' + finding.detail : '';
  if (finding?.kind === 'tie') note = stat === 'ga' ? finding.detail : finding.headline;
  if (finding?.kind === 'milestone') note = finding.headline;
  const standings = scores.join(' / ');
  const caption = [key, standings, note].filter(Boolean).join('\n');
  return { caption, url, standings };
}
