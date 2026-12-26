import type { DefenseReport, Metric } from '../lib/defense';
import { competitionName, teamName } from '../lib/footballNames';
import { languageTag, type SiteLanguage } from '../lib/siteLanguages';

type Copy = Record<Metric, string> & {
  title: string; description: string; matches: string; periods: string; best: string; recent: string;
  totals: string; per90: string; note: string; empty: string; coverage: string; all: string;
};

export const labels = {
  en: {
    title: 'Defensive work & ball recoveries',
    description: 'Explore Lamine Yamal’s ball recoveries, tackles, interceptions and blocks for Barcelona and Spain. Compare seasons, competitions and match ratings.',
    ball_recoveries: 'Ball recoveries', tackles: 'Tackles', interceptions: 'Interceptions', blocks: 'Blocks',
    matches: 'Matches', periods: 'Seasons & years', best: 'Top matches', recent: 'Last 10 appearances',
    totals: 'Totals', per90: 'Per 90', coverage: 'Matches with data', all: 'All competitions',
    note: 'Recoveries count loose balls won back, as recorded by FotMob. Tackles, interceptions and blocks are separate actions. Rates only include minutes from matches with data for that stat. Match rows show actual counts.',
    empty: 'No data available for this selection.',
  },
  es: {
    title: 'Trabajo defensivo y recuperaciones',
    description: 'Consulta las recuperaciones, entradas, intercepciones y bloqueos de Lamine Yamal con el Barcelona y España por temporada, competición y partido.',
    ball_recoveries: 'Recuperaciones', tackles: 'Entradas', interceptions: 'Intercepciones', blocks: 'Bloqueos',
    matches: 'Partidos', periods: 'Temporadas y años', best: 'Mejores partidos', recent: 'Últimas 10 apariciones',
    totals: 'Totales', per90: 'Por 90 min', coverage: 'Partidos con datos', all: 'Todas las competiciones',
    note: 'Las recuperaciones son balones sueltos ganados según FotMob. Las entradas, intercepciones y bloqueos se cuentan aparte. Las tasas solo incluyen minutos de partidos con datos para esa métrica. Las filas de cada partido muestran los totales.',
    empty: 'No hay datos para esta selección.',
  },
  fr: {
    title: 'Travail défensif et récupérations',
    description: 'Retrouvez les récupérations, tacles, interceptions et contres de Lamine Yamal avec Barcelone et l’Espagne par saison, compétition et match.',
    ball_recoveries: 'Récupérations', tackles: 'Tacles', interceptions: 'Interceptions', blocks: 'Contres',
    matches: 'Matchs', periods: 'Saisons et années', best: 'Meilleurs matchs', recent: '10 derniers matchs',
    totals: 'Totaux', per90: 'Par 90 min', coverage: 'Matchs renseignés', all: 'Toutes compétitions',
    note: 'Les récupérations correspondent aux ballons libres gagnés selon FotMob. Les tacles, interceptions et contres sont comptés séparément. Les moyennes ne portent que sur les minutes des matchs renseignés pour cet indicateur. Les chiffres par match sont des totaux.',
    empty: 'Aucune donnée pour cette sélection.',
  },
  pt: {
    title: 'Desempenho defensivo e recuperações',
    description: 'Veja as recuperações de bola, desarmes, interceptações e bloqueios de Lamine Yamal pelo Barcelona e pela Espanha por temporada, competição e jogo.',
    ball_recoveries: 'Recuperações', tackles: 'Desarmes', interceptions: 'Interceptações', blocks: 'Bloqueios',
    matches: 'Jogos', periods: 'Temporadas e anos', best: 'Melhores jogos', recent: 'Últimos 10 jogos',
    totals: 'Totais', per90: 'Por 90 min', coverage: 'Jogos com dados', all: 'Todas as competições',
    note: 'As recuperações são bolas soltas ganhas, segundo o FotMob. Desarmes, interceptações e bloqueios são ações distintas. As médias usam apenas os minutos de jogos com dados para a estatística. Os valores por jogo são totais.',
    empty: 'Não há dados para esta seleção.',
  },
  ca: {
    title: 'Treball defensiu i recuperacions',
    description: 'Consulta les recuperacions, entrades, intercepcions i bloquejos de Lamine Yamal amb el Barcelona i Espanya per temporada, competició i partit.',
    ball_recoveries: 'Recuperacions', tackles: 'Entrades', interceptions: 'Intercepcions', blocks: 'Bloquejos',
    matches: 'Partits', periods: 'Temporades i anys', best: 'Millors partits', recent: 'Últims 10 partits',
    totals: 'Totals', per90: 'Per 90 min', coverage: 'Partits amb dades', all: 'Totes les competicions',
    note: 'Les recuperacions són pilotes dividides guanyades segons FotMob. Les entrades, intercepcions i bloquejos es compten a part. Les mitjanes només inclouen els minuts dels partits amb dades per a cada mètrica. Les xifres per partit són totals.',
    empty: 'No hi ha dades per a aquesta selecció.',
  },
} satisfies Record<SiteLanguage, Copy>;

const compactNames = new Map(Object.entries({
  'Deportivo Alaves': 'Alavés', 'Deportivo Coruna': 'Dépor',
  'Atletico Madrid': 'Atlético', 'Bayern Munich': 'Bayern', 'Real Sociedad': 'La Real',
  'Athletic Club': 'Athletic', 'Paris S-G': 'PSG', 'Rayo Vallecano': 'Rayo',
  'R. Racing Club': 'Racing', Shaktar: 'Shakhtar', 'Club Brugge': 'Brugge',
}));

export function chartName(name: string | null, locale: SiteLanguage) {
  return compactNames.get(name ?? '') ?? teamName(name, locale);
}

export function context({ filters: f }: DefenseReport, lang: SiteLanguage) {
  const spain = teamName('Spain', lang);
  return [f.scope === 'all' ? teamName('Barcelona', lang) + ' · ' + spain : f.scope === 'Club' ? teamName('Barcelona', lang) : spain,
    f.period?.split(':')[1], f.competition ? competitionName(f.competition, lang) : labels[lang].all].filter(Boolean).join(' · ');
}

export function format(value: number | null, locale: SiteLanguage, mode: 'total' | 'per90') {
  return value === null ? '–' : value.toLocaleString(languageTag[locale], { minimumFractionDigits: mode === 'total' ? 0 : 2, maximumFractionDigits: 2 });
}
