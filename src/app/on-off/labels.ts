import type { SiteLanguage } from '../lib/siteLanguages';
import type { OnOff } from '../lib/onOff';
import { context, decimal, labels } from '../shooting/labels';

export const text = {
  en: {
    title: 'Team goals with and without Lamine Yamal',
    all: 'All appearances', start: 'Starts', sub: 'Off the bench', role: 'Role', atEntry: 'Score when he came on',
    behind: 'Behind', level: 'Level', ahead: 'Ahead', any: 'Any score',
    on: 'On the pitch', off: 'Off the pitch', scored: 'Goals scored', conceded: 'Goals conceded',
    per90: 'Goals per 90', difference: 'Goal difference', results: 'Final scores', wdl: ['Wins', 'Draws', 'Losses'],
    log: 'Match log', change: 'Substitution', full: 'Full match', final: 'Final', cameOn: 'On', wentOff: 'Off',
    note: 'Only matches Yamal played. Off the pitch means before he came on or after he left. The split describes the team, not the effect of one player.',
    rate: 'Minutes use the substitution clock and 90 or 120 minutes per match. Added-time goals count, but added minutes and shootouts don’t. Rates require at least 90 minutes on that side.',
    empty: 'No appearances match these filters.', missing: 'No verified scoring timelines available.', reviewed: 'Reviewed',
  },
  es: {
    title: 'Goles del equipo con y sin Lamine Yamal',
    all: 'Todos los partidos', start: 'De titular', sub: 'Desde el banquillo', role: 'Rol', atEntry: 'Marcador al entrar',
    behind: 'Perdiendo', level: 'Empatando', ahead: 'Ganando', any: 'Todos',
    on: 'En el campo', off: 'Fuera del campo', scored: 'Goles a favor', conceded: 'Goles en contra',
    per90: 'Goles por 90', difference: 'Diferencia de goles', results: 'Resultados', wdl: ['Victorias', 'Empates', 'Derrotas'],
    log: 'Partidos', change: 'Cambio', full: 'Partido completo', final: 'Final', cameOn: 'Entró', wentOff: 'Salió',
    note: 'Solo partidos en los que jugó Yamal. Fuera del campo incluye el tiempo anterior a su entrada o posterior a su salida. Los datos describen al equipo y no aíslan su impacto individual.',
    rate: 'Se usa el minuto del cambio y una duración de 90 o 120 minutos. Se cuentan los goles del descuento, pero no los minutos añadidos ni las tandas de penaltis. Se exigen 90 minutos por grupo para calcular la tasa.',
    empty: 'No hay partidos con estos filtros.', missing: 'No hay secuencias de goles verificadas.', reviewed: 'Revisados',
  },
  fr: {
    title: 'Buts de l’équipe avec et sans Lamine Yamal',
    all: 'Tous les matchs', start: 'Titulaire', sub: 'Remplaçant', role: 'Rôle', atEntry: 'Score à son entrée',
    behind: 'Menée', level: 'À égalité', ahead: 'En tête', any: 'Tous',
    on: 'Sur le terrain', off: 'Hors du terrain', scored: 'Buts marqués', conceded: 'Buts encaissés',
    per90: 'Buts par 90 min', difference: 'Différence de buts', results: 'Résultats', wdl: ['Victoires', 'Nuls', 'Défaites'],
    log: 'Feuilles de match', change: 'Remplacement', full: 'Match complet', final: 'Fin', cameOn: 'Entrée', wentOff: 'Sortie',
    note: 'Seuls les matchs joués par Yamal sont inclus. Hors du terrain correspond à la période avant son entrée ou après sa sortie. Ces chiffres décrivent l’équipe, sans isoler son effet individuel.',
    rate: 'Calcul d’après la minute du changement et une durée de 90 ou 120 minutes. Les buts dans le temps additionnel comptent, mais pas les minutes ajoutées ni les tirs au but. Minimum de 90 minutes par groupe pour le calcul des moyennes.',
    empty: 'Aucun match pour ces filtres.', missing: 'Aucune chronologie des buts vérifiée.', reviewed: 'Vérifiés',
  },
  pt: {
    title: 'Gols do time com e sem Lamine Yamal',
    all: 'Todos os jogos', start: 'Titular', sub: 'Saiu do banco', role: 'Função', atEntry: 'Placar quando entrou',
    behind: 'Perdendo', level: 'Empatando', ahead: 'Vencendo', any: 'Todos',
    on: 'Em campo', off: 'Fora de campo', scored: 'Gols marcados', conceded: 'Gols sofridos',
    per90: 'Gols por 90 min', difference: 'Saldo de gols', results: 'Resultados', wdl: ['Vitórias', 'Empates', 'Derrotas'],
    log: 'Partidas', change: 'Substituição', full: 'Jogo completo', final: 'Final', cameOn: 'Entrou', wentOff: 'Saiu',
    note: 'Apenas jogos em que Yamal atuou. Fora de campo considera o tempo antes de entrar ou depois de sair. A comparação descreve a equipe, sem isolar seu impacto individual.',
    rate: 'O cálculo usa o minuto da substituição e 90 ou 120 minutos por jogo. Os gols nos acréscimos contam, mas os minutos extras e as disputas de pênaltis não. Mínimo de 90 minutos por grupo para exibir a média.',
    empty: 'Nenhum jogo com esses filtros.', missing: 'Não há sequências de gols verificadas.', reviewed: 'Verificados',
  },
  ca: {
    title: 'Gols de l’equip amb i sense Lamine Yamal',
    all: 'Tots els partits', start: 'De titular', sub: 'Des de la banqueta', role: 'Rol', atEntry: 'Marcador en entrar',
    behind: 'Perdent', level: 'Empatant', ahead: 'Guanyant', any: 'Tots',
    on: 'Al camp', off: 'Fora del camp', scored: 'Gols a favor', conceded: 'Gols en contra',
    per90: 'Gols per 90 min', difference: 'Diferència de gols', results: 'Resultats', wdl: ['Victòries', 'Empats', 'Derrotes'],
    log: 'Partits', change: 'Canvi', full: 'Partit complet', final: 'Final', cameOn: 'Entrada', wentOff: 'Sortida',
    note: 'Només partits en què Yamal ha jugat. Fora del camp inclou el temps abans d’entrar o després de sortir. La comparació descriu l’equip, sense aïllar l’impacte d’un jugador.',
    rate: 'El càlcul fa servir el minut del canvi i 90 o 120 minuts per partit. Es compten els gols del descompte, però no els minuts afegits ni les tandes de penals. Calen 90 minuts per grup per calcular la mitjana.',
    empty: 'Cap partit amb aquests filtres.', missing: 'No hi ha seqüències de gols verificades.', reviewed: 'Revisats',
  },
};

export function selection({ filters, visible }: OnOff, locale: SiteLanguage) {
  const t = text[locale];
  const games = visible.length === 1 ? labels[locale].game : labels[locale].games;
  return [filters.role !== 'all' && t[filters.role], filters.entry !== 'all' && t[filters.entry], visible.length + ' ' + games]
    .filter(Boolean).join(' · ');
}

export function line(report: OnOff, locale: SiteLanguage) {
  const t = text[locale];
  if (!report.visible.length) return report.covered ? t.empty : t.missing;
  const score = (side: OnOff['on']) => side.scored + '–' + side.conceded;
  return [context(report, locale), selection(report, locale), t.on + ': ' + score(report.on),
    t.off + ': ' + score(report.off)].join(' · ');
}

export function rate(value: number | undefined, locale: SiteLanguage) {
  return value === undefined ? '—' : decimal(value, locale);
}
