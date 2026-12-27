import { worldCupMoments } from '../competitions/worldCupMoments.ts';
import { recordSummary, scoringLine, stageLabel, type RecordMatch } from './competitionRecords.ts';
import { roundEs, teamEs, type Locale } from './locale.ts';
import { getMatchOutcome, readMatchRating } from './matchSummary.ts';

export function worldCupRuns(matches: readonly RecordMatch[]) {
  const editions = new Map<string, RecordMatch[]>();
  for (const match of matches) {
    if (match.competition !== 'FIFA World Cup' || match.team !== 'Spain' || match.type !== 'International') continue;
    const year = match.date.slice(0, 4);
    const rows = editions.get(year) ?? [];
    rows.push(match);
    editions.set(year, rows);
  }
  return [...editions].sort(([a], [b]) => b.localeCompare(a)).map(([year, rows]) => {
    const games = rows.sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id).map(match => {
      const moment = worldCupMoments.find(item => item.id === match.id && item.date === match.date &&
        item.opponent === match.opponent && item.score === match.result_score?.replace('–', '-') &&
        item.goals === match.goals && item.assists === match.assists);
      return { match, moment, rating: readMatchRating(match.rating), stage: stageLabel(match) };
    });
    const speeds = games.flatMap(g => g.moment ? [g.moment.fifa.topSpeed] : []);
    const final = games.find(g => g.stage === 'Final');
    return {
      year, games, ...recordSummary(rows),
      peakSpeed: speeds.length === games.length ? Math.max(...speeds) : null,
      won: final !== undefined && getMatchOutcome(final.match.result_outcome)?.code === 'W',
    };
  });
}

export type WorldCupRun = ReturnType<typeof worldCupRuns>[number];
export type CupGame = WorldCupRun['games'][number];

export function gameLabels(game: CupGame, locale: Locale) {
  const { match, stage } = game;
  const es = locale === 'es';
  const opponent = es ? teamEs(match.opponent) : match.opponent;
  return {
    opponent: opponent || (es ? 'Rival' : 'Opponent'),
    stage: es ? roundEs(stage) : stage,
    score: match.result_score?.replace('-', '–') ?? '–',
    rating: game.rating?.toFixed(1).replace('.', es ? ',' : '.') ?? '–',
  };
}

export function worldCupCopy(matches: readonly RecordMatch[], locale: Locale) {
  const { totals } = recordSummary(matches);
  const es = locale === 'es';
  const onlyGoal = totals.goals === 1 && matches.find(m => m.goals === 1);
  const rival = onlyGoal && onlyGoal.opponent;
  const opponent = rival && (es ? teamEs(rival) : rival);
  const goal = opponent ? es ? ` Marcó contra ${opponent}.` : ` He scored against ${opponent}.` : '';
  const line = scoringLine(totals, locale);
  const goalCount = totals.goals === null ? null : totals.goals + (es
    ? totals.goals === 1 ? ' gol' : ' goles' : totals.goals === 1 ? ' goal' : ' goals');
  const games = totals.appearances;
  return es
    ? { title: 'Lamine Yamal en el Mundial: ' + (goalCount ? `${goalCount} en ${games} ${games === 1 ? 'partido' : 'partidos'}` : 'estadísticas'),
        description: `Lamine Yamal suma ${line} en el Mundial.${goal} Consulta sus minutos y valoraciones partido a partido.` }
    : { title: 'Lamine Yamal World Cup stats: ' + (goalCount ? `${goalCount} in ${games} ${games === 1 ? 'game' : 'games'}` : 'Goals and assists'),
        description: `Lamine Yamal has ${line} at the FIFA World Cup.${goal} See his minutes and ratings from each match.` };
}
