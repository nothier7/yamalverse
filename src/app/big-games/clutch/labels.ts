import type { ClutchReport } from '../../lib/clutch';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { context } from '../../shooting/labels';
import { analysis } from '../../lib/reportLinks';

export const names = {
  en: {
    all: 'All scores', level: 'Took the lead', behind: 'From behind', equalizer: 'Drew level', narrow: 'Cut the deficit',
    ahead: 'Extended the lead', goal: 'Goals', assist: 'Assists', both: 'Goals + assists', late: 'After 75′',
    score: 'Score before and after', log: 'Match log', empty: 'No contributions match these filters.', missing: 'Scoring events unavailable.',
    note: 'Yamal’s team is shown first. “From behind” includes equalizers. The score is for this match, not the aggregate. Added time stays in its half. Extra time counts; shootouts don’t.',
  },
  es: {
    all: 'Todo marcador', level: 'Dio la ventaja', behind: 'En desventaja', equalizer: 'Empató', narrow: 'Recortó distancias',
    ahead: 'Amplió la ventaja', goal: 'Goles', assist: 'Asistencias', both: 'Goles + asistencias', late: 'Tras el 75′',
    score: 'Marcador antes y después', log: 'Partidos', empty: 'No hay contribuciones con estos filtros.', missing: 'Sin datos de goles.',
    note: 'El equipo de Yamal aparece primero. «En desventaja» incluye los empates logrados. Cuenta el marcador del partido, no el global. El descuento se asigna a su parte. Se incluye la prórroga, no las tandas.',
  },
  fr: {
    all: 'Tous les scores', level: 'Avantage pris', behind: 'Équipe menée', equalizer: 'Égalisation', narrow: 'Écart réduit',
    ahead: 'Avance creusée', goal: 'Buts', assist: 'Passes décisives', both: 'Buts + passes décisives', late: 'Après la 75e',
    score: 'Score avant et après', log: 'Matchs', empty: 'Aucune action avec ces filtres.', missing: 'Données de buts indisponibles.',
    note: 'L’équipe de Yamal apparaît en premier. « Équipe menée » inclut les égalisations. Seul le score du match compte. Le temps additionnel reste dans sa période. Prolongation incluse, tirs au but exclus.',
  },
  pt: {
    all: 'Todos os placares', level: 'Abriu vantagem', behind: 'Em desvantagem', equalizer: 'Empatou', narrow: 'Diminuiu a diferença',
    ahead: 'Ampliou a vantagem', goal: 'Gols', assist: 'Assistências', both: 'Gols + assistências', late: 'Após os 75′',
    score: 'Placar antes e depois', log: 'Jogos', empty: 'Nenhuma participação com esses filtros.', missing: 'Dados dos gols indisponíveis.',
    note: 'O time de Yamal aparece primeiro. “Em desvantagem” inclui os empates conquistados. Vale o placar do jogo, não o agregado. Os acréscimos ficam no seu tempo. Inclui prorrogação, sem disputas de pênaltis.',
  },
  ca: {
    all: 'Tots els marcadors', level: 'Va avançar l’equip', behind: 'En desavantatge', equalizer: 'Va empatar', narrow: 'Va retallar distàncies',
    ahead: 'Va ampliar l’avantatge', goal: 'Gols', assist: 'Assistències', both: 'Gols + assistències', late: 'Després del 75′',
    score: 'Marcador abans i després', log: 'Partits', empty: 'Cap contribució amb aquests filtres.', missing: 'Sense dades dels gols.',
    note: 'L’equip de Yamal apareix primer. «En desavantatge» inclou els empats aconseguits. Compta el marcador del partit, no el global. El descompte es manté a cada part. S’hi inclou la pròrroga, no les tandes.',
  },
};

export function selection(report: ClutchReport, locale: SiteLanguage) {
  const { filters } = report, t = names[locale];
  return [t[filters.state], filters.late && t.late].filter(Boolean).join(' · ');
}

export function description(report: ClutchReport, locale: SiteLanguage) {
  const t = names[locale], s = report.summary;
  return [analysis.clutch[locale], context(report, locale), selection(report, locale),
    t.goal + ': ' + s.goals, t.assist + ': ' + s.assists].join(' · ');
}
