import type { LineReport } from '../../lib/lineBreaking';
import { teamName } from '../../lib/footballNames';
import { analysis } from '../../lib/reportLinks';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { gameDate } from '../../localizedGames/matchText';
import { context, decimal } from '../../shooting/labels';

export const names = {
  en: {
    title: analysis.lines.en, passing: 'Passing', per90: 'Per 90', coverage: 'Matches with data', high: 'Highest match totals',
    compare: 'Selected match vs. highest totals', missing: 'FotMob has no count for this selection.',
    note: 'A line-breaking pass gets the ball through a line of opponents. This is distinct from a progressive pass. The per-90 rate uses only matches where FotMob reports both a count and minutes played. A dash means no data, not zero.',
  },
  es: {
    title: analysis.lines.es, passing: 'Pases', per90: 'Por 90 min', coverage: 'Partidos con datos', high: 'Partidos con más pases que rompen líneas',
    compare: 'Partido elegido frente a los mejores registros', missing: 'FotMob no ofrece esta cifra para la selección.',
    note: 'Estos pases superan una línea de rivales. No equivalen a los pases progresivos. La media por 90 minutos solo incluye partidos en los que FotMob indica la cifra y los minutos jugados. Un guion no equivale a cero.',
  },
  fr: {
    title: analysis.lines.fr, passing: 'Passes', per90: 'Par 90 min', coverage: 'Matchs renseignés', high: 'Meilleurs totaux par match',
    compare: 'Match choisi et meilleurs totaux', missing: 'FotMob ne donne aucun chiffre pour cette sélection.',
    note: 'Ces passes franchissent une ligne adverse. Elles se distinguent des passes progressives. La moyenne par 90 minutes ne retient que les matchs où FotMob indique le total et le temps de jeu. Un tiret ne vaut pas zéro.',
  },
  pt: {
    title: analysis.lines.pt, passing: 'Passes', per90: 'Por 90 min', coverage: 'Jogos com dados', high: 'Maiores totais por jogo',
    compare: 'Jogo escolhido e maiores totais', missing: 'O FotMob não informa o total para esta seleção.',
    note: 'Esses passes superam uma linha de adversários. São diferentes dos passes progressivos. A média por 90 minutos só inclui jogos em que o FotMob informa o total e os minutos jogados. Um traço não equivale a zero.',
  },
  ca: {
    title: analysis.lines.ca, passing: 'Passades', per90: 'Per 90 min', coverage: 'Partits amb dades', high: 'Màxims per partit',
    compare: 'Partit triat i millors registres', missing: 'FotMob no dona cap xifra per a aquesta selecció.',
    note: 'Aquestes passades superen una línia de rivals. Es diferencien de les passades progressives. La mitjana per 90 minuts només inclou partits en què FotMob indica el total i els minuts jugats. Un guió no equival a zero.',
  },
};

export function scope(report: LineReport, locale: SiteLanguage) {
  const game = report.selected?.game;
  if (!game) return context(report, locale);
  return [teamName(game.team ?? '', locale), game.result_score, teamName(game.opponent ?? '', locale)]
    .join(' ') + ' · ' + gameDate(game.date, locale, true);
}

export function metrics({ summary }: LineReport, locale: SiteLanguage) {
  const t = names[locale];
  return [
    { label: t.title, value: summary.total ?? '–' },
    { label: t.per90, value: summary.per90 === null ? '–' : decimal(summary.per90, locale) },
    { label: 'Min', value: summary.minutes || '–' },
    { label: t.coverage, value: summary.covered + '/' + summary.count },
  ];
}

export function description(report: LineReport, locale: SiteLanguage) {
  return ['Lamine Yamal', scope(report, locale), ...metrics(report, locale).map(m => m.label + ': ' + m.value)].join(' · ');
}
