import type { SiteLanguage } from '../lib/siteLanguages.ts';

const en = {
  games: 'Matches', shots: 'Shots', perShot: 'xG/shot', rolling: 'Rolling 10 matches', individual: 'Match by match',
  periods: 'Season or year', excluded: 'Incomplete matches excluded', peak: 'Highest xG', latest: 'Latest',
  method: 'Each point totals ten of Yamal’s appearances with complete data from the same provider. Matches without a shot count, even if the selected teammate did not play. Shorter samples show one match at a time.',
  select: 'Choose the last match', more: 'Other model', none: 'No shots in fully covered matches.',
};

export const qualityLabels = {
  en,
  es: {
    games: 'Partidos', shots: 'Tiros', perShot: 'xG/tiro', rolling: 'Ventanas de 10 partidos', individual: 'Partido a partido',
    periods: 'Temporada o año', excluded: 'Partidos incompletos excluidos', peak: 'Máximo xG', latest: 'Más reciente',
    method: 'Cada punto suma diez partidos de Yamal con datos completos del mismo proveedor. Cuentan los partidos sin tiros aunque el compañero elegido no haya jugado. Si hay menos de diez, se muestra cada partido.',
    select: 'Elige el último partido', more: 'Otro modelo', none: 'No hay tiros en los partidos con cobertura completa.',
  },
  fr: {
    games: 'Matchs', shots: 'Tirs', perShot: 'xG/tir', rolling: '10 matchs glissants', individual: 'Match par match',
    periods: 'Saison ou année', excluded: 'Matchs incomplets exclus', peak: 'Pic de xG', latest: 'Plus récent',
    method: 'Chaque point cumule dix matchs de Yamal avec des données complètes du même fournisseur. Les matchs sans tir comptent, même si le coéquipier choisi n’a pas joué. En dessous de dix, chaque match est affiché.',
    select: 'Choisir le dernier match', more: 'Autre modèle', none: 'Aucun tir dans les matchs entièrement couverts.',
  },
  pt: {
    games: 'Jogos', shots: 'Chutes', perShot: 'xG/chute', rolling: 'Janelas de 10 jogos', individual: 'Jogo a jogo',
    periods: 'Temporada ou ano', excluded: 'Jogos incompletos excluídos', peak: 'Maior xG', latest: 'Mais recente',
    method: 'Cada ponto soma dez jogos de Yamal com dados completos do mesmo provedor. Jogos sem chutes contam mesmo que o companheiro selecionado não tenha jogado. Com menos de dez, cada jogo é exibido.',
    select: 'Escolha o último jogo', more: 'Outro modelo', none: 'Nenhum chute nos jogos com cobertura completa.',
  },
  ca: {
    games: 'Partits', shots: 'Xuts', perShot: 'xG/xut', rolling: 'Finestres de 10 partits', individual: 'Partit a partit',
    periods: 'Temporada o any', excluded: 'Partits incomplets exclosos', peak: 'Màxim d’xG', latest: 'Més recent',
    method: 'Cada punt suma deu partits de Yamal amb dades completes del mateix proveïdor. Compten els partits sense xuts encara que el company triat no hagi jugat. Si n’hi ha menys de deu, es mostra cada partit.',
    select: 'Tria l’últim partit', more: 'Altre model', none: 'No hi ha xuts als partits amb cobertura completa.',
  },
} satisfies Record<SiteLanguage, typeof en>;
