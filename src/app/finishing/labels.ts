import type { FinishReport } from '../lib/finishing';
import type { SiteLanguage } from '../lib/siteLanguages';
import { labels, decimal } from '../shooting/labels';

export const copy = {
  en: {
    title: 'Finishing: xG vs xGOT', season: 'Season', years: 'Year', all: 'All seasons', allYears: 'All years',
    sample: 'Games with both estimates', trend: 'Rolling totals', single: 'By match', end: 'Last match', recent: 'Recent matches',
    note: 'xG rates chances before the shot. xGOT accounts for where shots on target went. Match totals cover different shots, so the gap does not isolate placement.',
    coverage: 'Only games with both FotMob estimates count. This favours matches with shots on target. Missing values are not zero.',
    absent: 'No paired reports for this selection.', next: 'Explore xG and xA',
  },
  es: {
    title: 'Definición: xG vs xGOT', season: 'Temporada', years: 'Año', all: 'Todas las temporadas', allYears: 'Todos los años',
    sample: 'Partidos con ambos datos', trend: 'Totales móviles', single: 'Por partido', end: 'Último partido', recent: 'Partidos recientes',
    note: 'El xG valora la ocasión antes del remate. El xGOT tiene en cuenta la colocación de los tiros a puerta. Los totales incluyen tiros distintos, así que la diferencia no mide solo la colocación.',
    coverage: 'Solo se cuentan partidos con ambas estimaciones de FotMob. Esto favorece los partidos con tiros a puerta. Un dato ausente no equivale a cero.',
    absent: 'No hay partidos con ambos datos.', next: 'Explorar xG y xA',
  },
  fr: {
    title: 'Finition : xG et xGOT', season: 'Saison', years: 'Année', all: 'Toutes les saisons', allYears: 'Toutes les années',
    sample: 'Matchs avec les deux données', trend: 'Totaux glissants', single: 'Par match', end: 'Dernier match', recent: 'Matchs récents',
    note: 'Les xG évaluent les occasions avant la frappe. Les xGOT tiennent compte du placement des tirs cadrés. Les totaux ne couvrent pas les mêmes tirs : leur écart ne mesure pas uniquement le placement.',
    coverage: 'Seuls les matchs avec les deux estimations de FotMob comptent. Les matchs avec des tirs cadrés sont donc surreprésentés. Une valeur absente ne vaut pas zéro.',
    absent: 'Aucun match avec les deux données.', next: 'Voir les xG et xA',
  },
  pt: {
    title: 'Finalização: xG e xGOT', season: 'Temporada', years: 'Ano', all: 'Todas as temporadas', allYears: 'Todos os anos',
    sample: 'Jogos com os dois dados', trend: 'Totais móveis', single: 'Por jogo', end: 'Último jogo', recent: 'Jogos recentes',
    note: 'O xG avalia a chance antes do chute. O xGOT considera a colocação dos chutes no alvo. Os totais incluem chutes diferentes, então a diferença não mede apenas a colocação.',
    coverage: 'Só entram jogos com as duas estimativas do FotMob. Isso favorece jogos com chutes no alvo. Dados ausentes não valem zero.',
    absent: 'Nenhum jogo com os dois dados.', next: 'Explorar xG e xA',
  },
  ca: {
    title: 'Definició: xG i xGOT', season: 'Temporada', years: 'Any', all: 'Totes les temporades', allYears: 'Tots els anys',
    sample: 'Partits amb totes dues dades', trend: 'Totals mòbils', single: 'Per partit', end: 'Últim partit', recent: 'Partits recents',
    note: 'L’xG valora les ocasions abans del xut. L’xGOT té en compte la col·locació dels xuts a porteria. Els totals inclouen xuts diferents, així que la diferència no mesura només la col·locació.',
    coverage: 'Només compten els partits amb les dues estimacions de FotMob. Això afavoreix els partits amb xuts a porteria. Una dada absent no equival a zero.',
    absent: 'No hi ha partits amb totes dues dades.', next: 'Explora xG i xA',
  },
};

export function subject({ filters }: FinishReport, lang: SiteLanguage) {
  const t = labels[lang];
  const team = filters.team === 'club' ? t.Club : filters.team === 'international' ? t.International : t.both;
  return team + (filters.season === 'all' ? '' : ' · ' + filters.season.replace('-', '/'));
}

export function describe({ goals, xg, xgot }: NonNullable<FinishReport['summary']>, lang: SiteLanguage) {
  return [goals + ' ' + labels[lang].goals, decimal(xg, lang) + ' xG', decimal(xgot, lang) + ' xGOT'].join(' · ');
}

export function rolling(span: number, lang: SiteLanguage) {
  const t = copy[lang];
  return span === 1 ? t.single : t.trend + ' · ' + span + ' ' + labels[lang].games;
}
