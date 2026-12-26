import { gameLabels } from '../localizedGames/labels.ts';
import { statLabels } from '../localizedGames/statLabels.ts';
import { competitionName, teamName } from './footballNames.ts';
import { cardPath, FORMATS } from './matchCardFormat.ts';
import { presentTouches } from './matchConfidence.ts';
import { readMatchRating, readMatchScore } from './matchSummary.ts';
import { languageTag, type SiteLanguage } from './siteLanguages.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';
import type { MatchDetail } from './queries/getMatchDetail';

type Source = Pick<MatchDetail, 'id' | 'date' | 'team' | 'opponent' | 'competition' | 'result_score'
  | 'minutes' | 'goals' | 'assists' | 'rating' | 'take_ons_successful' | 'take_ons_attempted'
  | 'pass_completion_pct' | 'passes_attempted' | 'shots_total' | 'touches' | 'key_passes'
  | 'big_chances_created' | 'fouls_drawn'>;

export const matchCardLabels = {
  en: { goals: 'Goals', assists: 'Assists', minutes: 'Minutes', dribbles: 'Dribbles', key: 'Key passes',
    accuracy: 'Pass accuracy', chances: 'Big chances created', fouls: 'Fouls drawn', shooting: 'Shots', touches: 'Touches', rating: 'Rating' },
  es: { goals: 'Goles', assists: 'Asistencias', minutes: 'Minutos', dribbles: 'Regates', key: 'Pases clave',
    accuracy: 'Precisión de pase', chances: 'Grandes ocasiones creadas', fouls: 'Faltas recibidas', shooting: 'Remates', touches: 'Toques', rating: 'Nota' },
  fr: { ...gameLabels.fr, ...statLabels.fr, dribbles: 'Dribbles', rating: 'Note' },
  pt: { ...gameLabels.pt, ...statLabels.pt, dribbles: 'Dribles', rating: 'Nota' },
  ca: { ...gameLabels.ca, ...statLabels.ca, dribbles: 'Regats', rating: 'Nota' },
};

export function matchCard(row: Source, locale: SiteLanguage) {
  const t = matchCardLabels[locale];
  const score = readMatchScore(row.result_score);
  const rating = readMatchRating(row.rating);
  const number = new Intl.NumberFormat(languageTag[locale], { maximumFractionDigits: 1 });
  const date = new Intl.DateTimeFormat(locale === 'en' ? 'en-GB' : languageTag[locale], {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  }).format(new Date(row.date));
  const team = teamName(row.team, locale);
  const opponent = teamName(row.opponent, locale);
  const competition = competitionName(row.competition, locale);
  const result = score ? `${score.teamScore}–${score.opponentScore}` : 'vs';
  const grade = rating === null ? '–' : number.format(rating);
  const headline = [
    { label: t.goals, value: row.goals ?? '–' },
    { label: t.assists, value: row.assists ?? '–' },
    { label: t.minutes, value: row.minutes ?? '–' },
  ];
  const dribbles = row.take_ons_successful;
  const details = [
    { label: t.dribbles, value: dribbles == null || row.take_ons_attempted == null
      ? null : dribbles + '/' + row.take_ons_attempted },
    { label: t.key, value: row.key_passes },
    { label: t.accuracy, value:
      row.passes_attempted && row.pass_completion_pct != null ? number.format(row.pass_completion_pct) + '%' : null },
    { label: t.chances, value: row.big_chances_created },
    { label: t.fouls, value: row.fouls_drawn },
    { label: t.shooting, value: row.shots_total },
    { label: t.touches, value: presentTouches(row) },
  ].flatMap(({ label, value }) => value == null ? [] : [{ label, value }]);
  const ratingLabel = t.rating;
  const alt = ['Lamine Yamal', team + ' ' + result + ' ' + opponent, competition, date,
    ratingLabel + ': ' + grade, ...headline.map(s => s.label + ': ' + s.value)].join(' · ');
  return { team, opponent, competition, date, result, rating, grade, ratingLabel, headline, details, alt };
}

export function matchSocialImage(match: Source, locale: SiteLanguage) {
  const { width, height } = FORMATS.preview;
  return { url: SITE_ORIGIN + cardPath(match.id, locale, 'preview'), width, height,
    type: 'image/png', alt: matchCard(match, locale).alt };
}
