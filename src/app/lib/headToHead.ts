import { recordSummary, scoringLine, type RecordMatch } from './competitionRecords.ts';
import { clasicoMatches } from './clasico.ts';
import { scoringLineEs } from './archiveEs.ts';
import { teamEs } from './locale.ts';
import { readMatchRating } from './matchSummary.ts';
import { profileForOpponent, type OpponentProfile } from './opponents.ts';
import { getTeamPeriods, summarizeTeamMatches } from './teamStats.ts';

export function buildHeadToHead(profile: OpponentProfile, rows: readonly RecordMatch[]) {
  const matches = rows
    .filter(({ opponent, type, team, competition }) => {
      if (!opponent || profileForOpponent(opponent, type)?.slug !== profile.slug) return false;
      if (profile.slug !== 'real-madrid') return true;
      return team === 'Barcelona' && !!competition?.trim() && !/\bfriendly\b|\bfriendlies\b/i.test(competition);
    })
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  if (!matches.length) return null;

  const rated = matches.flatMap(match => {
    const rating = readMatchRating(match.rating);
    return rating === null ? [] : [{ match, rating }];
  }).sort((a, b) => b.rating - a.rating);

  return {
    matches,
    ...recordSummary(matches),
    best: rated.length < 2 ? [] : rated.slice(0, 3).map(({ match }) => match),
    rated,
    periods: getTeamPeriods(matches, profile.type).map((period) => ({
      label: period.label,
      totals: summarizeTeamMatches(period.matches),
    })),
  };
}

export type HeadToHead = NonNullable<ReturnType<typeof buildHeadToHead>>;

export function describeMatchup(profile: OpponentProfile, { totals, results, matches }: HeadToHead) {
  const team = profile.type === 'Club' ? 'Barcelona' : 'Spain';
  const opponent = profile.slug === 'psg' ? 'Paris Saint-Germain (PSG)' : profile.name;
  const { goals, assists } = totals;
  const scoring = goals === null || assists === null ? 'Match History'
    : `${goals} ${goals === 1 ? 'Goal' : 'Goals'} & ${assists} ${assists === 1 ? 'Assist' : 'Assists'}`;
  const clasico = profile.slug === 'real-madrid';
  const title = `Lamine Yamal vs ${profile.name}: ${clasico ? 'El Clásico Stats' : scoring}`;
  const record = `Lamine Yamal has ${scoringLine(totals)} for ${team} against ${opponent}.`;
  if (clasico) {
    const finals = summarizeTeamMatches(clasicoMatches(matches, 'Finals'));
    if (finals.appearances && finals.goals !== null && finals.assists !== null) {
      const label = finals.appearances === 1 ? 'final' : 'finals';
      const detail = `${finals.appearances} El Clásico ${label}: ${finals.goals} ${finals.goals === 1 ? 'goal' : 'goals'} and ${finals.assists} ${finals.assists === 1 ? 'assist' : 'assists'}.`;
      return { title, summary: `${record} ${detail}` };
    }
  }
  const { wins, draws, losses, unknown } = results;
  const summary = unknown || totals.appearances < 2 ? record
    : `${record} ${team} won ${wins}, drew ${draws} and lost ${losses}.`;
  return { title, summary };
}

export function describeMatchupEs(profile: OpponentProfile, totals: HeadToHead['totals']) {
  const club = profile.type === 'Club';
  const team = club ? 'el Barcelona' : 'España';
  const name = teamEs(profile.name);
  const rival = profile.slug === 'psg' ? 'Paris Saint-Germain (PSG)' : name;
  const summary = `Lamine Yamal suma ${scoringLineEs(totals)} con ${team} ante ${club ? 'el ' : ''}${rival}.`;
  const clasico = profile.slug === 'real-madrid';
  const title = `Lamine Yamal vs. ${name}: ${clasico ? 'estadísticas de El Clásico' : 'goles y asistencias'}`;
  const detail = clasico ? 'Compara sus goles, asistencias y valoraciones en Liga y en finales.'
    : `Consulta los resultados y las valoraciones por ${club ? 'temporada' : 'año'}.`;
  return { summary, title, description: summary + ' ' + detail };
}
