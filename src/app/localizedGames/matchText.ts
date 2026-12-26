import { outcomeEs } from '../lib/archiveEs.ts';
import { formatMatchDate, getMatchOutcome, matchHref } from '../lib/matchSummary.ts';
import { languageTag, localizedPath, type SiteLanguage } from '../lib/siteLanguages.ts';

export const cardText = {
  en: { latest: 'Latest match', all: 'All matches', loading: 'Loading latest match…', empty: 'No recent match has been logged yet.', details: 'Match details' },
  es: { latest: 'Último partido', all: 'Todos los partidos', loading: 'Cargando el último partido…', empty: 'Aún no hay partidos registrados.', details: 'Ficha del partido' },
  fr: { latest: 'Dernier match', all: 'Tous les matchs', loading: 'Chargement du dernier match…', empty: 'Aucun match enregistré.', details: 'Fiche du match' },
  pt: { latest: 'Último jogo', all: 'Todos os jogos', loading: 'Carregando o último jogo…', empty: 'Nenhum jogo registrado.', details: 'Ficha do jogo' },
  ca: { latest: 'Últim partit', all: 'Tots els partits', loading: 'S’està carregant l’últim partit…', empty: 'Encara no hi ha partits registrats.', details: 'Fitxa del partit' },
};

const outcomes = {
  fr: { W: 'Victoire', D: 'Nul', L: 'Défaite' },
  pt: { W: 'Vitória', D: 'Empate', L: 'Derrota' },
  ca: { W: 'Victòria', D: 'Empat', L: 'Derrota' },
};

export function gameOutcome(result: string | null, lang: SiteLanguage) {
  if (lang === 'es') return outcomeEs(result);
  const outcome = getMatchOutcome(result);
  if (lang === 'en' || !outcome) return outcome;
  const label = outcomes[lang][outcome.code];
  return { label, code: label[0], className: outcome.className };
}

export function gameHref(id: number, lang: SiteLanguage) {
  const path = matchHref(id);
  return localizedPath(path, lang) ?? path;
}

export function gameDate(iso: string, lang: SiteLanguage, full = false) {
  if (lang === 'en') return formatMatchDate(iso, full ? 'full' : 'compact');
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '–' : date.toLocaleDateString(languageTag[lang], {
    day: 'numeric', month: full ? 'long' : 'short', year: full ? 'numeric' : undefined, timeZone: 'UTC',
  });
}
