import type { RecordMatch } from './competitionRecords';
import { teamEs } from './locale.ts';
import { getMatchOutcome, readMatchScore } from './matchSummary.ts';
import type { ArchiveSeason } from './seasonArchive';

const results = new Map([['W', 'Victoria'], ['D', 'Empate'], ['L', 'Derrota']]);

export function outcomeEs(result: string | null) {
  const outcome = getMatchOutcome(result);
  if (!outcome) return null;
  const label = results.get(outcome.code);
  return label ? { label, code: label[0], className: outcome.className } : null;
}

export function scoringLineEs({ goals, assists, appearances }: ArchiveSeason['totals']) {
  const games = `${appearances} ${appearances === 1 ? 'partido' : 'partidos'}`;
  if (goals === null || assists === null) return games;
  return `${goals} ${goals === 1 ? 'gol' : 'goles'} y ${assists} ${assists === 1 ? 'asistencia' : 'asistencias'} en ${games}`;
}

export function performanceLineEs(match: Pick<RecordMatch, 'team' | 'goals' | 'assists' | 'minutes' | 'result_score'>) {
  const { team, goals, assists, minutes } = match;
  const score = readMatchScore(match.result_score);
  const duration = minutes === null ? null : `${minutes} ${minutes === 1 ? 'minuto' : 'minutos'}`;
  const side = team === 'Barcelona' ? 'del Barcelona' : `de ${teamEs(team)}`;
  if (goals !== null && assists !== null && score && team && goals + assists > 0 && goals + assists <= score.teamScore) {
    const share = score.teamScore === 1 ? 'el único gol' : `${goals + assists} de los ${score.teamScore} goles`;
    return `Lamine Yamal participó directamente en ${share} ${side}${duration ? ' en ' + duration : ''}.`;
  }
  if (!duration) return null;
  return `Lamine Yamal jugó ${duration}${goals === 0 && assists === 0 ? ' sin marcar ni asistir' : ''}.`;
}
