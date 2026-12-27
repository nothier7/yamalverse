import { languageTag, type SiteLanguage } from '../../lib/siteLanguages';
import type { Evolution, Period } from '../../lib/shotEvolution';
import { labels } from '../labels';

const messages = {
  en: ['Shot evolution', 'Average distance', 'Change', 'From', 'To', 'xG per shot', 'Other shots',
    'The dashed arc marks the mean distance to the centre of goal. Includes penalties. Only mapped shots count, including for xG and conversion.',
    'August–July', 'Calendar years', 'No shots', 'Percentage points'],
  es: ['Evolución de los remates', 'Distancia media', 'Cambio', 'Desde', 'Hasta', 'xG por remate', 'Otros remates',
    'El arco discontinuo indica la distancia media al centro de la portería. Se incluyen los penaltis. Solo cuentan los remates con mapa, también para el xG y la conversión.',
    'Agosto–julio', 'Años naturales', 'Sin remates', 'Puntos porcentuales'],
  fr: ['Évolution des tirs', 'Distance moyenne', 'Écart', 'Départ', 'Arrivée', 'xG par tir', 'Autres tirs',
    'L’arc en pointillé indique la distance moyenne au centre du but. Penaltys inclus. Seuls les tirs cartographiés comptent, y compris pour les xG et la conversion.',
    'Août–juillet', 'Années civiles', 'Aucun tir', 'Points de pourcentage'],
  pt: ['Evolução das finalizações', 'Distância média', 'Variação', 'De', 'Até', 'xG por chute', 'Outros chutes',
    'O arco tracejado indica a distância média ao centro do gol. Inclui pênaltis. Só contam os chutes mapeados, inclusive para xG e conversão.',
    'Agosto–julho', 'Anos civis', 'Sem chutes', 'Pontos percentuais'],
  ca: ['Evolució dels xuts', 'Distància mitjana', 'Canvi', 'Des de', 'Fins a', 'xG per xut', 'Altres xuts',
    'L’arc discontinu indica la distància mitjana al centre de la porteria. Inclou penals. Només compten els xuts amb mapa, també per a l’xG i la conversió.',
    'Agost–juliol', 'Anys naturals', 'Sense xuts', 'Punts percentuals'],
};

export function copy(locale: SiteLanguage) {
  const [title, distance, change, from, to, quality, other, note, season, years, zero, pp] = messages[locale];
  return { title, distance, change, from, to, quality, other, note, season, years, zero, pp };
}

export function scope({ scope }: Evolution, locale: SiteLanguage) {
  const t = copy(locale);
  return labels[locale][scope === 'all' ? 'both' : scope] + ' · ' + (scope === 'International' ? t.years : t.season);
}

export function distance(p: Period, locale: SiteLanguage) {
  return p.distance === null ? '—' : p.distance.toLocaleString(languageTag[locale], { maximumFractionDigits: 1 }) + ' m';
}

export function metrics({ from, to }: Evolution, locale: SiteLanguage) {
  const t = copy(locale), l = labels[locale];
  function row(label: string, value: (p: Period) => number | null, digits: number, unit = '') {
    const a = value(from), b = value(to);
    const format = (n: number | null, signed = false) => n === null ? '—' : n.toLocaleString(languageTag[locale], {
      minimumFractionDigits: digits, maximumFractionDigits: digits, signDisplay: signed ? 'exceptZero' : 'auto',
    }) + (signed && unit === '%' ? ' pp' : unit);
    return { label, left: format(a), right: format(b), delta: format(a === null || b === null ? null : b-a, true), rate: unit === '%' };
  }
  return [
    row(t.distance, p => p.distance, 1, ' m'),
    row(l.conversion, p => p.conversion === null ? null : p.conversion * 100, 1, '%'),
    row(t.quality, p => p.xgPerShot, 3),
    row(l.accuracy, p => p.attempts ? 100 * p.target / p.attempts : null, 1, '%'),
    row(l.shots, p => p.covered ? p.attempts : null, 0),
    row(l.goals, p => p.covered ? p.goals : null, 0),
  ];
}
