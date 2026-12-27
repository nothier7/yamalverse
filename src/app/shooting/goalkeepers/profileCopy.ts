import type { SiteLanguage } from '../../lib/siteLanguages';
import type { KeeperRivalry } from '../../lib/goalkeeperRivalry';
import { percent } from '../labels';

export const profileLabels = {
  en: { timeline: 'Match by match', meetings: 'Verified meetings', none: 'No goal or save', rate: 'Goals per duel', related: 'Other goalkeepers', explore: 'Filter these duels' },
  es: { timeline: 'Partido a partido', meetings: 'Partidos verificados', none: 'Sin goles ni paradas', rate: 'Goles por duelo', related: 'Otros porteros', explore: 'Filtrar estos duelos' },
  fr: { timeline: 'Match par match', meetings: 'Matchs vérifiés', none: 'Aucun but ni arrêt', rate: 'Buts par duel', related: 'Autres gardiens', explore: 'Filtrer ces duels' },
  pt: { timeline: 'Jogo a jogo', meetings: 'Jogos verificados', none: 'Sem gols nem defesas', rate: 'Gols por duelo', related: 'Outros goleiros', explore: 'Filtrar estes duelos' },
  ca: { timeline: 'Partit a partit', meetings: 'Partits verificats', none: 'Sense gols ni aturades', rate: 'Gols per duel', related: 'Altres porters', explore: 'Filtra aquests duels' },
};

export function profileSummary({ report, profile, conversion, timeline }: KeeperRivalry, locale: SiteLanguage) {
  const { goals, total, saves } = report.summary;
  const rate = percent(conversion, locale);
  const count = timeline.length;
  const name = profile.name;
  return {
    en: `Lamine Yamal scored in ${goals} of ${total} duels with ${name} (${rate}). The keeper made ${saves} saves across ${count} verified meetings.`,
    es: `Lamine Yamal marcó en ${goals} de ${total} duelos con ${name} (${rate}). El portero hizo ${saves} paradas en ${count} partidos verificados.`,
    fr: `Lamine Yamal a marqué dans ${goals} de ses ${total} duels avec ${name} (${rate}). Le gardien a réalisé ${saves} arrêts en ${count} matchs vérifiés.`,
    pt: `Lamine Yamal marcou em ${goals} de ${total} duelos com ${name} (${rate}). O goleiro fez ${saves} defesas em ${count} jogos verificados.`,
    ca: `Lamine Yamal ha marcat en ${goals} de ${total} duels amb ${name} (${rate}). El porter ha fet ${saves} aturades en ${count} partits verificats.`,
  }[locale];
}
