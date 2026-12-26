import { statLabels } from '../localizedGames/statLabels.ts';
import { fotmobExpected } from './expectedStats.ts';
import { readMatchAdvancedStats } from './matchAdvancedStats.ts';
import { presentBlocks, presentMatchStats } from './matchConfidence.ts';
import { matchProgression } from './passing.ts';
import type { MatchDetail } from './queries/getMatchDetail';
import type { SiteLanguage } from './siteLanguages.ts';

export const breakdownLabels = {
  en: {
    shooting: 'Shooting', shots: 'Total shots', target: 'Shots on target', scored: 'Penalty goals', attempts: 'Penalty attempts',
    creation: 'Chance creation', key: 'Key passes', chances: 'Big chances created', crosses: 'Crosses completed',
    passing: 'Passing and progression', completed: 'Passes completed', accuracy: 'Pass accuracy',
    possession: 'On the ball', touches: 'Touches', successful: 'Dribbles won', duels: 'Duels won',
    fouls: 'Fouls drawn', penalties: 'Penalties won', defense: 'Defending and discipline',
    recoveries: 'Ball recoveries', tackles: 'Tackles', interceptions: 'Interceptions', blocks: 'Blocks',
    yellow: 'Yellow cards', red: 'Red cards',
  },
  es: {
    shooting: 'Remates', shots: 'Remates totales', target: 'A puerta', scored: 'Penaltis marcados', attempts: 'Penaltis lanzados',
    creation: 'Creación de ocasiones', key: 'Pases clave', chances: 'Grandes ocasiones creadas', crosses: 'Centros acertados',
    passing: 'Pases y progresión', completed: 'Pases acertados', accuracy: 'Precisión de pase',
    possession: 'Con balón', touches: 'Toques', successful: 'Regates completados', duels: 'Duelos ganados',
    fouls: 'Faltas recibidas', penalties: 'Penaltis provocados', defense: 'Defensa y disciplina',
    recoveries: 'Recuperaciones', tackles: 'Entradas', interceptions: 'Intercepciones', blocks: 'Bloqueos',
    yellow: 'Tarjetas amarillas', red: 'Tarjetas rojas',
  },
  fr: {
    ...statLabels.fr, creation: 'Création d’occasions', passing: 'Passes et progression',
    completed: 'Passes réussies', successful: 'Dribbles réussis',
  },
  pt: {
    ...statLabels.pt, creation: 'Criação de chances', passing: 'Passes e progressão',
    completed: 'Passes certos', successful: 'Dribles certos',
  },
  ca: {
    ...statLabels.ca, creation: 'Creació d’ocasions', passing: 'Passades i progressió',
    completed: 'Passades bones', successful: 'Regats reeixits',
  },
};

export type BreakdownStat = {
  label: string;
  value: number | null;
  total?: number | null;
  percent?: boolean;
  card?: 'yellow' | 'red';
};

export function successRate({ value, total }: BreakdownStat) {
  if (value === null || total == null || total <= 0 || value < 0 || value > total ||
    !Number.isSafeInteger(value) || !Number.isSafeInteger(total)) return null;
  return value / total;
}

type Group = {
  key: 'shooting' | 'creation' | 'passing' | 'possession' | 'defense';
  rows: BreakdownStat[];
};

export function matchBreakdown(match: MatchDetail, locale: SiteLanguage) {
  const t = breakdownLabels[locale];
  const stats = presentMatchStats(match);
  const fotmob = fotmobExpected(match);
  const advanced = readMatchAdvancedStats(match, match.advanced_stats_source_url);
  const extra = advanced.kind === 'recorded' ? advanced.stats : null;
  const groups: Group[] = [
    { key: 'shooting', rows: [
      { label: t.target, value: match.shots_on_target, total: match.shots_total },
      { label: t.shots, value: match.shots_total },
      { label: t.scored, value: match.penalty_goals },
      { label: t.attempts, value: match.penalty_attempts },
    ] },
    { key: 'creation', rows: [
      { label: t.key, value: extra?.key_passes ?? null },
      { label: t.chances, value: extra?.big_chances_created ?? null },
      { label: t.crosses, value: extra?.crosses_completed ?? null, total: extra?.crosses_attempted },
    ] },
    { key: 'passing', rows: [
      { label: t.completed, value: match.passes_completed, total: match.passes_attempted },
      { label: t.accuracy, value: match.passes_attempted === 0 ? null : match.pass_completion_pct, percent: true },
      ...matchProgression(match, locale),
    ] },
    { key: 'possession', rows: [
      { label: t.successful, value: match.take_ons_successful, total: match.take_ons_attempted },
      { label: t.touches, value: stats.touches },
      { label: t.duels, value: extra?.duels_won ?? null, total: extra?.duels_attempted },
      { label: t.fouls, value: extra?.fouls_drawn ?? null },
      { label: t.penalties, value: extra?.penalties_won ?? null },
    ] },
    { key: 'defense', rows: [
      { label: t.recoveries, value: match.ball_recoveries ?? null },
      { label: t.tackles, value: match.tackles },
      { label: t.interceptions, value: match.interceptions },
      { label: t.blocks, value: presentBlocks(match) },
      { label: t.yellow, value: match.yellow_cards, card: 'yellow' },
      { label: t.red, value: match.red_cards, card: 'red' },
    ] },
  ];
  const sections = groups.flatMap(({ key, rows }) => {
    const lead = rows.find(row => row.value !== null) ?? rows.find(row => row.total != null);
    return lead ? [{ key, title: t[key], lead, rows: rows.filter(row => row !== lead) }] : [];
  });
  return { stats, fotmob, advanced, sections };
}
