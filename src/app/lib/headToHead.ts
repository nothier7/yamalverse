import { recordSummary, scoringLine, scoringTitle, type RecordMatch } from './competitionRecords.ts';
import { clasicoMatches } from './clasico.ts';
import { scoringLineEs } from './archiveEs.ts';
import { dateEs, teamEs, type Locale } from './locale.ts';
import { formatMatchDate, readMatchRating } from './matchSummary.ts';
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

function bestRating(rated: HeadToHead['rated'], locale: Locale) {
  if (rated.length < 2) return null;
  const { match, rating } = rated[0];
  const date = locale === 'es' ? dateEs(match.date, 'full') : formatMatchDate(match.date, 'full');
  if (date === '–') return null;
  return locale === 'es'
    ? `Mejor nota registrada: ${rating.toFixed(1).replace('.', ',')} el ${date}.`
    : `Best recorded rating: ${rating.toFixed(1)} on ${date}.`;
}

export function describeMatchup(profile: OpponentProfile, { totals, results, matches, rated }: HeadToHead) {
  const team = profile.type === 'Club' ? 'Barcelona' : 'Spain';
  const opponent = profile.slug === 'psg' ? 'Paris Saint-Germain (PSG)' : profile.name;
  const { goals } = totals;
  const clasico = profile.slug === 'real-madrid';
  const headline = clasico
    ? goals === null ? 'El Clásico Stats' : `${goals} El Clásico ${goals === 1 ? 'Goal' : 'Goals'}`
    : scoringTitle(totals, 'en') ?? 'Match History';
  const title = `Lamine Yamal vs ${profile.name}: ${headline}`;
  const record = `Lamine Yamal has ${scoringLine(totals)} for ${team} against ${opponent}.`;
  if (clasico) {
    const finals = summarizeTeamMatches(clasicoMatches(matches, 'Finals'));
    if (finals.appearances && finals.goals !== null && finals.assists !== null) {
      const label = finals.appearances === 1 ? 'final' : 'finals';
      const detail = `${finals.appearances} El Clásico ${label}: ${finals.goals} ${finals.goals === 1 ? 'goal' : 'goals'} and ${finals.assists} ${finals.assists === 1 ? 'assist' : 'assists'}.`;
      const summary = `${record} ${detail}`;
      return { title, summary, description: summary };
    }
  }
  const { wins, draws, losses, unknown } = results;
  const summary = unknown || totals.appearances < 2 ? record
    : `${record} ${team} won ${wins}, drew ${draws} and lost ${losses}.`;
  const peak = bestRating(rated, 'en');
  return { title, summary, description: peak ? `${record} ${peak}` : summary };
}

export function describeMatchupEs(profile: OpponentProfile, { totals, rated }: HeadToHead) {
  const club = profile.type === 'Club';
  const team = club ? 'el Barcelona' : 'España';
  const name = teamEs(profile.name);
  const rival = profile.slug === 'psg' ? 'Paris Saint-Germain (PSG)' : name;
  const summary = `Lamine Yamal suma ${scoringLineEs(totals)} con ${team} ante ${club ? 'el ' : ''}${rival}.`;
  const clasico = profile.slug === 'real-madrid';
  const { goals } = totals;
  const headline = clasico
    ? goals === null ? 'estadísticas del Clásico' : `${goals} ${goals === 1 ? 'gol' : 'goles'} en el Clásico`
    : scoringTitle(totals, 'es') ?? 'historial de partidos';
  const title = `Lamine Yamal vs. ${name}: ${headline}`;
  const detail = clasico ? 'Compara sus goles, asistencias y valoraciones en Liga y en finales.'
    : bestRating(rated, 'es') ?? `Consulta los resultados por ${club ? 'temporada' : 'año'}.`;
  return { summary, title, description: summary + ' ' + detail };
}
