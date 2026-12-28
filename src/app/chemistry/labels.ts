import { competitionName, teamName } from '../lib/footballNames';
import type { SiteLanguage } from '../lib/siteLanguages';
import type { PartnerReport } from '../lib/chemistry';
import { gameDate } from '../localizedGames/matchText';

export const copy = {
  en: {
    title: 'Lamine Yamal’s passing partners', report: 'Passing network', partner: 'Teammate', total: 'Exchanges',
    sent: 'From Yamal', received: 'To Yamal', partners: 'Partners', linked: 'Matches with an exchange',
    all: 'All competitions', sort: 'Rank by', coverage: 'Matches with passing data',
    gap: 'One completed pass against Belgium has no named recipient and is excluded.',
    note: 'Only passes between named players count. Thicker arrows mean more passes. Positions show rank, not pitch location. Totals are not adjusted for time together.',
    empty: 'No passing data available.', select: 'Select a teammate', games: 'By match', recent: 'Latest matches',
  },
  es: {
    title: 'Socios de pase de Lamine Yamal', report: 'Red de pases', partner: 'Compañero', total: 'Intercambios',
    sent: 'De Yamal', received: 'A Yamal', partners: 'Socios', linked: 'Partidos con intercambio',
    all: 'Todas las competiciones', sort: 'Ordenar por', coverage: 'Partidos con datos de pases',
    gap: 'Se excluye un pase completado ante Bélgica sin receptor identificado.',
    note: 'Solo cuentan los pases entre jugadores identificados. Las flechas más gruesas indican más pases. La posición refleja el orden, no la ubicación en el campo. No se ajusta por minutos juntos.',
    empty: 'No hay datos de pases.', select: 'Elige un compañero', games: 'Por partido', recent: 'Últimos partidos',
  },
  fr: {
    title: 'Les partenaires de passe de Lamine Yamal', report: 'Réseau de passes', partner: 'Coéquipier', total: 'Échanges',
    sent: 'De Yamal', received: 'Vers Yamal', partners: 'Partenaires', linked: 'Matchs avec un échange',
    all: 'Toutes les compétitions', sort: 'Trier par', coverage: 'Matchs avec données de passes',
    gap: 'Une passe réussie contre la Belgique sans destinataire identifié est exclue.',
    note: 'Seules les passes entre joueurs identifiés comptent. Les flèches épaisses indiquent plus de passes. Les positions illustrent le classement, pas le placement sur le terrain. Le temps de jeu en commun n’est pas pris en compte.',
    empty: 'Données de passes indisponibles.', select: 'Choisir un coéquipier', games: 'Par match', recent: 'Derniers matchs',
  },
  pt: {
    title: 'Parceiros de passe de Lamine Yamal', report: 'Rede de passes', partner: 'Companheiro', total: 'Trocas',
    sent: 'De Yamal', received: 'Para Yamal', partners: 'Parceiros', linked: 'Jogos com trocas de passes',
    all: 'Todas as competições', sort: 'Ordenar por', coverage: 'Jogos com dados de passes',
    gap: 'Um passe certo contra a Bélgica sem destinatário identificado foi excluído.',
    note: 'Só contam passes entre jogadores identificados. Setas mais grossas indicam mais passes. As posições mostram a classificação, não a disposição em campo. Não há ajuste pelos minutos juntos.',
    empty: 'Sem dados de passes.', select: 'Escolha um companheiro', games: 'Por jogo', recent: 'Últimos jogos',
  },
  ca: {
    title: 'Socis de passada de Lamine Yamal', report: 'Xarxa de passades', partner: 'Company', total: 'Intercanvis',
    sent: 'De Yamal', received: 'A Yamal', partners: 'Socis', linked: 'Partits amb intercanvis',
    all: 'Totes les competicions', sort: 'Ordena per', coverage: 'Partits amb dades de passades',
    gap: 'S’exclou una passada completada contra Bèlgica sense receptor identificat.',
    note: 'Només compten les passades entre jugadors identificats. Les fletxes més gruixudes indiquen més passades. Les posicions indiquen la classificació, no la ubicació al camp. No s’ajusta pels minuts junts.',
    empty: 'Sense dades de passades.', select: 'Tria un company', games: 'Per partit', recent: 'Últims partits',
  },
};

export function scope({ match, filters, tournament }: PartnerReport, lang: SiteLanguage) {
  if (match) return teamName(match.team, lang) + ' ' + match.score.replace('-', '–') + ' ' +
    teamName(match.opponent, lang) + ' · ' + gameDate(match.date, lang, true);
  const name = tournament ? competitionName(tournament, lang) : copy[lang].all;
  return [name, filters.period.replace('-', '/')].filter(Boolean).join(' · ');
}

export function sources({ coverage: { uefa, fifa } }: PartnerReport) {
  return [uefa && 'UEFA · ' + uefa, fifa && 'FIFA · ' + fifa].filter(Boolean).join('  /  ');
}
