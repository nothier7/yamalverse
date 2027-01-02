import { gameLabels } from '../localizedGames/labels.ts';
import { statLabels } from '../localizedGames/statLabels.ts';
import { competitionName, teamName } from './footballNames.ts';
import { presentTouches } from './matchConfidence.ts';
import { readMatchRating, readMatchScore } from './matchSummary.ts';
import { languageTag, type SiteLanguage } from './siteLanguages.ts';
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

export const highlightLabels = {
  en: { goal: 'Goal', assist: 'Assist', minute: 'Minute', dribbles: 'Successful dribbles', pass: 'Key pass', chance: 'Big chance created' },
  es: { goal: 'Gol', assist: 'Asistencia', minute: 'Minuto', dribbles: 'Regates completados', pass: 'Pase clave', chance: 'Gran ocasión creada' },
  fr: { goal: 'But', assist: 'Passe décisive', minute: 'Minute', dribbles: gameLabels.fr.dribbles, pass: 'Passe clé', chance: 'Grosse occasion créée' },
  pt: { goal: 'Gol', assist: 'Assistência', minute: 'Minuto', dribbles: gameLabels.pt.dribbles, pass: 'Passe-chave', chance: 'Grande chance criada' },
  ca: { goal: 'Gol', assist: 'Assistència', minute: 'Minut', dribbles: gameLabels.ca.dribbles, pass: 'Passada clau', chance: 'Gran ocasió creada' },
};

type Highlight = { label: string; value: number | string };

export function matchCard(row: Source, locale: SiteLanguage) {
  const t = matchCardLabels[locale];
  const h = highlightLabels[locale];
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
  const showRating = rating !== null && rating >= 7;
  const headline: Highlight[] = [];
  const details: Highlight[] = [];
  if (row.goals && row.goals > 0) headline.push({ label: row.goals === 1 ? h.goal : t.goals, value: row.goals });
  if (row.assists && row.assists > 0) headline.push({ label: row.assists === 1 ? h.assist : t.assists, value: row.assists });

  // Automatic cards spotlight contributions, leaving the full stat line in the editor and match log.
  const dribbles = row.take_ons_successful;
  if (dribbles != null && dribbles >= 2 && (row.take_ons_attempted == null || dribbles <= row.take_ons_attempted)) {
    details.push({ label: h.dribbles, value: dribbles });
  }
  const chances = row.big_chances_created;
  if (chances != null && chances > 0) details.push({ label: chances === 1 ? h.chance : t.chances, value: chances });
  const key = row.key_passes;
  if (key != null && key > 0) details.push({ label: key === 1 ? h.pass : t.key, value: key });
  if (row.fouls_drawn != null && row.fouls_drawn >= 2) details.push({ label: t.fouls, value: row.fouls_drawn });
  if (row.shots_total != null && row.shots_total >= 3) details.push({ label: t.shooting, value: row.shots_total });
  const accuracy = row.pass_completion_pct;
  if (row.passes_attempted != null && row.passes_attempted >= 10 && accuracy != null && accuracy >= 85 && accuracy <= 100) {
    details.push({ label: t.accuracy, value: number.format(accuracy) + '%' });
  }
  const touches = presentTouches(row);
  if (touches != null && touches >= 50) details.push({ label: t.touches, value: touches });
  if (!headline.length && details.length) headline.push(...details.splice(0, 1));
  if (row.minutes != null && row.minutes > 0) headline.push({ label: row.minutes === 1 ? h.minute : t.minutes, value: row.minutes });

  const preview = [...headline, ...details.slice(0, 1)];
  const ratingLabel = t.rating;
  const alt = ['Lamine Yamal', team + ' ' + result + ' ' + opponent, competition, date,
    ...(showRating ? [ratingLabel + ': ' + grade] : []), ...preview.map(s => s.label + ': ' + s.value)].join(' · ');
  return { team, opponent, competition, date, result, rating, grade, ratingLabel, showRating, headline, details, preview, alt };
}
