import type { ExtraLanguage } from '../lib/extraRoutes';

const rounds = new Map([
  ['group stage', ['Phase de groupes', 'Fase de grupos', 'Fase de grups']],
  ['league phase', ['Phase de ligue', 'Fase de liga', 'Fase de lliga']],
  ['league a', ['Ligue A', 'Liga A', 'Lliga A']],
  ['first round', ['Premier tour', 'Primeira rodada', 'Primera ronda']],
  ['second round', ['Deuxième tour', 'Segunda rodada', 'Segona ronda']],
  ['third round', ['Troisième tour', 'Terceira rodada', 'Tercera ronda']],
  ['fourth round', ['Quatrième tour', 'Quarta rodada', 'Quarta ronda']],
  ['fifth round', ['Cinquième tour', 'Quinta rodada', 'Cinquena ronda']],
  ['sixth round', ['Sixième tour', 'Sexta rodada', 'Sisena ronda']],
  ['round of 128', ['64es de finale', 'Fase de 128', 'Ronda de 128']],
  ['round of 64', ['32es de finale', 'Fase de 64', 'Ronda de 64']],
  ['round of 32', ['16es de finale', 'Fase de 32', 'Setzens de final']],
  ['round of 16', ['Huitièmes de finale', 'Oitavas de final', 'Vuitens de final']],
  ['quarter-final', ['Quarts de finale', 'Quartas de final', 'Quarts de final']],
  ['semi-final', ['Demi-finale', 'Semifinal', 'Semifinal']],
  ['final', ['Finale', 'Final', 'Final']],
  ['play-off', ['Barrages', 'Repescagem', 'Repesca']],
  ['knockout round', ['Tour à élimination directe', 'Mata-mata', 'Eliminatòria']],
  ['first knockout round', ['Premier tour à élimination directe', 'Primeira fase do mata-mata', 'Primera eliminatòria']],
  ['second knockout round', ['Deuxième tour à élimination directe', 'Segunda fase do mata-mata', 'Segona eliminatòria']],
]);

export function roundName(round: string | null, lang: ExtraLanguage) {
  if (!round) return null;
  const key = round.trim().toLowerCase().replace(/^(semi|quarter)[ -]?finals?$/, '$1-final');
  const week = /^matchweek (\d+)$/.exec(key)?.[1];
  if (week) return { fr: 'Journée ' + week, pt: week + 'ª rodada', ca: 'Jornada ' + week }[lang];
  return rounds.get(key)?.[{ fr: 0, pt: 1, ca: 2 }[lang]] ?? null;
}
