import { competitionEs, teamEs } from './locale.ts';
import { cardPath, FORMATS, type CardLanguage } from './matchCardFormat.ts';
import { presentTouches } from './matchConfidence.ts';
import { readMatchRating, readMatchScore } from './matchSummary.ts';
import { competitionLabel } from './progression.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';
import type { MatchDetail } from './queries/getMatchDetail';

type Source = Pick<MatchDetail, 'id' | 'date' | 'team' | 'opponent' | 'competition' | 'result_score'
  | 'minutes' | 'goals' | 'assists' | 'rating' | 'take_ons_successful' | 'take_ons_attempted'
  | 'pass_completion_pct' | 'passes_attempted' | 'shots_total' | 'touches' | 'key_passes'
  | 'big_chances_created' | 'fouls_drawn'>;

export function matchCard(row: Source, locale: CardLanguage) {
  const es = locale === 'es';
  const score = readMatchScore(row.result_score);
  const rating = readMatchRating(row.rating);
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(es ? 'es-ES' : 'en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(row.date));
  const team = es ? teamEs(row.team) : row.team ?? '–';
  const opponent = es ? teamEs(row.opponent) : row.opponent ?? '–';
  const competition = es ? competitionEs(row.competition) : competitionLabel(row.competition ?? '–');
  const result = score ? `${score.teamScore}–${score.opponentScore}` : 'vs';
  const grade = rating === null ? '–' : number.format(rating);
  const headline = [
    { label: es ? 'Goles' : 'Goals', value: row.goals ?? '–' },
    { label: es ? 'Asistencias' : 'Assists', value: row.assists ?? '–' },
    { label: es ? 'Minutos' : 'Minutes', value: row.minutes ?? '–' },
  ];
  const dribbles = row.take_ons_successful;
  const details = [
    { label: es ? 'Regates' : 'Dribbles', value: dribbles == null || row.take_ons_attempted == null
      ? null : dribbles + '/' + row.take_ons_attempted },
    { label: es ? 'Pases clave' : 'Key passes', value: row.key_passes },
    { label: es ? 'Precisión de pase' : 'Pass accuracy', value:
      row.passes_attempted && row.pass_completion_pct != null ? number.format(row.pass_completion_pct) + '%' : null },
    { label: es ? 'Grandes ocasiones creadas' : 'Big chances created', value: row.big_chances_created },
    { label: es ? 'Faltas recibidas' : 'Fouls drawn', value: row.fouls_drawn },
    { label: es ? 'Remates' : 'Shots', value: row.shots_total },
    { label: es ? 'Toques' : 'Touches', value: presentTouches(row) },
  ].flatMap(({ label, value }) => value == null ? [] : [{ label, value }]);
  const ratingLabel = es ? 'Nota' : 'Rating';
  const alt = ['Lamine Yamal', team + ' ' + result + ' ' + opponent, competition, date,
    ratingLabel + ': ' + grade, ...headline.map(s => s.label + ': ' + s.value)].join(' · ');
  return { team, opponent, competition, date, result, rating, grade, ratingLabel, headline, details, alt };
}

export function matchSocialImage(match: Source, locale: CardLanguage) {
  const { width, height } = FORMATS.preview;
  return { url: SITE_ORIGIN + cardPath(match.id, locale, 'preview'), width, height,
    type: 'image/png', alt: matchCard(match, locale).alt };
}
