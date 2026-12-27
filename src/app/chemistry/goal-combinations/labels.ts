import type { ComboReport } from '../../lib/goalCombinations';
import type { SiteLanguage } from '../../lib/siteLanguages';
import { context, labels } from '../../shooting/labels';

export const names = {
  en: {
    title: 'Who sets up Lamine Yamal’s goals?', provided: 'With a named provider', partner: 'Assist by',
    unknown: 'No provider listed', all: 'All goals', more: 'More teammates', covered: 'Matches reviewed',
    score: 'Score after the goal, Yamal’s team first.', missing: 'No goal reports available.',
    note: 'FotMob credits for assists to Yamal, not assists by him. A missing name doesn’t necessarily mean the goal was unassisted.',
  },
  es: {
    title: '¿Quién asiste a Lamine Yamal en sus goles?', provided: 'Con asistente identificado', partner: 'Asistencia de',
    unknown: 'Sin asistente registrado', all: 'Todos los goles', more: 'Más compañeros', covered: 'Partidos revisados',
    score: 'Marcador tras el gol, con el equipo de Yamal primero.', missing: 'No hay informes de goles disponibles.',
    note: 'Asistencias a Yamal según FotMob, no las que da él. Que falte el nombre no implica que el gol fuera sin asistencia.',
  },
  fr: {
    title: 'Qui sert Lamine Yamal sur ses buts ?', provided: 'Avec passeur identifié', partner: 'Passeur',
    unknown: 'Passeur non renseigné', all: 'Tous les buts', more: 'Autres coéquipiers', covered: 'Matchs analysés',
    score: 'Score après le but, équipe de Yamal en premier.', missing: 'Données sur les buts indisponibles.',
    note: 'Passes décisives reçues par Yamal selon FotMob, et non celles qu’il a données. Un nom absent ne signifie pas forcément un but sans passe décisive.',
  },
  pt: {
    title: 'Quem dá assistências para Lamine Yamal?', provided: 'Com autor do passe identificado', partner: 'Assistência de',
    unknown: 'Sem nome registrado', all: 'Todos os gols', more: 'Outros companheiros', covered: 'Jogos analisados',
    score: 'Placar após o gol, com o time de Yamal primeiro.', missing: 'Sem dados de gols disponíveis.',
    note: 'Assistências recebidas por Yamal segundo o FotMob, não as que ele deu. A falta de um nome não significa que o gol foi sem assistência.',
  },
  ca: {
    title: 'Qui assisteix Lamine Yamal en els seus gols?', provided: 'Amb assistent identificat', partner: 'Assistència de',
    unknown: 'Sense assistent registrat', all: 'Tots els gols', more: 'Més companys', covered: 'Partits revisats',
    score: 'Marcador després del gol, amb l’equip de Yamal primer.', missing: 'No hi ha informes de gols disponibles.',
    note: 'Assistències a Yamal segons FotMob, no les que fa ell. Que hi falti el nom no implica que el gol fos sense assistència.',
  },
};

export function heading(report: ComboReport, locale: SiteLanguage) {
  if (report.selected) return report.selected.name + ' → Lamine Yamal';
  const t = names[locale];
  return report.filters.partner ? t.unknown : t.title;
}

export function description(report: ComboReport, locale: SiteLanguage) {
  const t = names[locale];
  return [heading(report, locale), context(report, locale), labels[locale].goals + ': ' + report.goals.length,
    !report.filters.partner && t.provided + ': ' + report.credited].filter(Boolean).join(' · ');
}
