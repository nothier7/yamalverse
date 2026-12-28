import { isSiteLanguage, type SiteLanguage } from './siteLanguages.ts';
import type { TeammateSelection } from './teammateCard.ts';
import { isTeammateCompetition } from './teammates.ts';

export function teammatePreviewUrl(locale: SiteLanguage, selection: TeammateSelection) {
  return '/teammates-preview?locale=' + locale + '&' + selection.query;
}

// Images require an explicit player. Do not render a default comparison for
// ambiguous filters or accept caller-supplied text, stats or graphics.
export function readTeammatePreview(params: URLSearchParams) {
  const locale = params.get('locale');
  if (!isSiteLanguage(locale) || !params.has('partner') || params.size > 6) return null;
  const filters = new URLSearchParams();
  for (const [key, value] of params) {
    if (params.getAll(key).length !== 1) return null;
    if (key === 'locale') continue;
    if (key === 'partner' && !/^[1-9]\d{0,9}$/.test(value)) return null;
    if (key === 'view' && value !== 'pitch') return null;
    if (key === 'period' && !/^\d{4}(?:\/\d{2})?$/.test(value)) return null;
    if (key === 'team' && value !== 'club' && value !== 'international') return null;
    if (key === 'competition' && !isTeammateCompetition(value)) return null;
    if (!['partner', 'view', 'period', 'team', 'competition'].includes(key)) return null;
    filters.set(key, value);
  }
  return { locale, filters };
}
