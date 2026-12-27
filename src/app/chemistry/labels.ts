import { labels as common } from '../pitch-maps/labels';
import { competitionName, teamName } from '../lib/footballNames';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { PartnerReport } from '../lib/chemistry';
import { gameDate } from '../localizedGames/matchText';

export const copy = {
  en: {
    title: 'Lamine Yamal’s passing partners', report: 'Passing network', partner: 'Teammate', total: 'Exchanges',
    sent: 'From Yamal', received: 'To Yamal', partners: 'Partners', linked: 'Matches with an exchange',
    note: 'UEFA counts completed passes in both directions. Thicker lines mean more passes. Positions show rank, not where players stood. The count is not adjusted for minutes together.',
    empty: 'No passing data available.', select: 'Select a teammate', games: 'Most exchanges by match',
  },
  es: {
    title: 'Socios de pase de Lamine Yamal', report: 'Red de pases', partner: 'Compañero', total: 'Intercambios',
    sent: 'De Yamal', received: 'A Yamal', partners: 'Socios', linked: 'Partidos con intercambio',
    note: 'La UEFA cuenta los pases completados en ambos sentidos. A mayor grosor, más pases. La posición indica el orden, no la ubicación en el campo. No se ajusta por minutos juntos.',
    empty: 'No hay datos de pases.', select: 'Elige un compañero', games: 'Más intercambios por partido',
  },
  fr: {
    title: 'Les partenaires de passe de Lamine Yamal', report: 'Réseau de passes', partner: 'Coéquipier', total: 'Échanges',
    sent: 'De Yamal', received: 'Vers Yamal', partners: 'Partenaires', linked: 'Matchs avec un échange',
    note: 'L’UEFA compte les passes réussies dans les deux sens. Un trait plus épais indique plus de passes. Les positions illustrent le classement, pas le placement sur le terrain. Le temps de jeu en commun n’est pas pris en compte.',
    empty: 'Données de passes indisponibles.', select: 'Choisir un coéquipier', games: 'Matchs avec le plus d’échanges',
  },
  pt: {
    title: 'Parceiros de passe de Lamine Yamal', report: 'Rede de passes', partner: 'Companheiro', total: 'Trocas',
    sent: 'De Yamal', received: 'Para Yamal', partners: 'Parceiros', linked: 'Jogos com trocas de passes',
    note: 'A UEFA conta os passes certos nos dois sentidos. Linhas mais grossas indicam mais passes. As posições mostram a classificação, não a disposição em campo. Não há ajuste pelos minutos juntos.',
    empty: 'Sem dados de passes.', select: 'Escolha um companheiro', games: 'Jogos com mais trocas',
  },
  ca: {
    title: 'Socis de passada de Lamine Yamal', report: 'Xarxa de passades', partner: 'Company', total: 'Intercanvis',
    sent: 'De Yamal', received: 'A Yamal', partners: 'Socis', linked: 'Partits amb intercanvis',
    note: 'La UEFA compta les passades completades en tots dos sentits. Les línies més gruixudes indiquen més passades. Les posicions indiquen la classificació, no la ubicació al camp. No s’ajusta pels minuts junts.',
    empty: 'Sense dades de passades.', select: 'Tria un company', games: 'Partits amb més intercanvis',
  },
};

export function scope({ match, filters, tournament }: PartnerReport, lang: SiteLanguage) {
  if (match) return teamName(match.team, lang) + ' ' + match.score.replace('-', '–') + ' ' +
    teamName(match.opponent, lang) + ' · ' + gameDate(match.date, lang, true);
  const name = tournament ? competitionName(tournament, lang) : common[lang].all;
  return [name, filters.period.replace('-', '/')].filter(Boolean).join(' · ');
}
