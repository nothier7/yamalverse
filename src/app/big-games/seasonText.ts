import { cardKinds } from '../lib/bigGameCard.ts';
import { performanceText, type BigGameMetric } from '../lib/bigGameReport.ts';
import { statsText } from '../lib/bigGamesText.ts';
import type { BigGameSeasons } from '../lib/bigGameSeasons';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages.ts';
import { comparisonText } from './comparisonText.ts';

export const seasonText = {
  en: {
    title: 'Compare Barcelona seasons', first: 'First season', second: 'Second season',
    equal: 'Same number of games', all: 'All games', share: 'Share comparison',
    sample: (n: number) => n === 1 ? 'First game in each season' : 'First ' + n + ' games in each season',
    empty: 'No qualifying games in at least one season. Change seasons or broaden the filters.',
    matches: 'Qualifying games', opponents: 'Filtered opponents', order: 'Ratings · earliest first',
  },
  es: {
    title: 'Comparar temporadas del Barça', first: 'Primera temporada', second: 'Segunda temporada',
    equal: 'Mismo nº de partidos', all: 'Todos los partidos', share: 'Compartir comparación',
    sample: (n: number) => n === 1 ? 'Primer partido de cada temporada' : 'Primeros ' + n + ' partidos de cada temporada',
    empty: 'Faltan partidos en al menos una temporada. Cambia de temporada o amplía los filtros.',
    matches: 'Partidos que cumplen los criterios', opponents: 'Rivales filtrados', order: 'Notas · del más antiguo al más reciente',
  },
  fr: {
    title: 'Comparer les saisons du Barça', first: 'Première saison', second: 'Deuxième saison',
    equal: 'Même nombre de matchs', all: 'Tous les matchs', share: 'Partager la comparaison',
    sample: (n: number) => n === 1 ? 'Premier match de chaque saison' : n + ' premiers matchs de chaque saison',
    empty: 'Aucun match pour au moins une saison. Changez de saison ou élargissez les filtres.',
    matches: 'Matchs retenus', opponents: 'Adversaires filtrés', order: 'Notes · du plus ancien au plus récent',
  },
  pt: {
    title: 'Comparar temporadas do Barça', first: 'Primeira temporada', second: 'Segunda temporada',
    equal: 'Mesmo nº de jogos', all: 'Todos os jogos', share: 'Compartilhar comparação',
    sample: (n: number) => n === 1 ? 'Primeiro jogo de cada temporada' : 'Primeiros ' + n + ' jogos de cada temporada',
    empty: 'Pelo menos uma temporada não tem jogos. Altere as temporadas ou amplie os filtros.',
    matches: 'Jogos selecionados', opponents: 'Adversários filtrados', order: 'Notas · do mais antigo ao mais recente',
  },
  ca: {
    title: 'Compara temporades del Barça', first: 'Primera temporada', second: 'Segona temporada',
    equal: 'Mateix nombre de partits', all: 'Tots els partits', share: 'Comparteix la comparació',
    sample: (n: number) => n === 1 ? 'Primer partit de cada temporada' : 'Primers ' + n + ' partits de cada temporada',
    empty: 'Falten partits en almenys una temporada. Canvia de temporada o amplia els filtres.',
    matches: 'Partits que compleixen els criteris', opponents: 'Rivals filtrats', order: 'Notes · del més antic al més recent',
  },
};

type Metric = Extract<BigGameMetric, 'ga' | 'keyPasses' | 'dribbles' | 'rating'>;
type Total = 'appearances' | 'goals' | 'assists' | 'minutes';
type Side = BigGameSeasons['sides'][number];

const metrics: (Total | Metric)[] = ['appearances', 'minutes', 'goals', 'assists', 'ga', 'dribbles', 'keyPasses', 'rating'];

export function seasonPresentation(model: BigGameSeasons, locale: SiteLanguage) {
  const t = seasonText[locale], s = statsText[locale];
  const [left, right] = model.sides;
  const label = { ...s, ga: s.per90, dribbles: comparisonText[locale].dribbles, keyPasses: comparisonText[locale].keyPasses };
  const rows = metrics.map(metric => {
    const cell = ({ totals, selected }: Side) => {
      if (metric === 'appearances' || metric === 'minutes' || metric === 'goals' || metric === 'assists') {
        const value = totals[metric];
        return { value, display: value?.toLocaleString(languageTag[locale]) ?? '–', coverage: '' };
      }
      const { value, count } = selected[metric];
      const coverage = count < totals.appearances ? count + '/' + totals.appearances : '';
      return { value, display: performanceText(metric, value, locale), coverage };
    };
    const a = cell(left), b = cell(right);
    const max = metric === 'rating' ? 10 : Math.max(a.value ?? 0, b.value ?? 0);
    return { metric, label: label[metric], a, b, max };
  });
  const sample = model.sample === 'equal' ? t.sample(model.count) : t.all;
  const opponent = model.opponent?.startsWith(s.vs + ' ') ? model.opponent : model.opponent ? t.opponents : '';
  const context = [model.criteria, opponent].filter(Boolean).join(' · ');
  const title = 'Lamine Yamal · ' + cardKinds[locale]['Big games'] + ' · Barcelona';
  const caption = [title, context + ' · ' + sample, ...model.sides.map(side =>
    side.name + ' · ' + side.totals.appearances + ' ' + (side.totals.appearances === 1 ? s.single : s.matches.toLowerCase()) +
      ' · ' + s.per90 + ': ' + performanceText('ga', side.selected.ga.value, locale)
  )].join('\n');
  return { rows, sample, context, title, caption, left: left.name, right: right.name };
}

export type SeasonPresentation = ReturnType<typeof seasonPresentation>;
