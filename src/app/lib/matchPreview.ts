import { createHash } from 'node:crypto';
import { matchCard } from './matchCard.ts';
import { cardPath, FORMATS } from './matchCardFormat.ts';
import type { SiteLanguage } from './siteLanguages.ts';
import { SITE_ORIGIN } from './siteOrigin.ts';

type Source = Parameters<typeof matchCard>[0];
export const previewFields = [
  'id', 'date', 'team', 'opponent', 'competition', 'result_score', 'minutes', 'goals', 'assists',
  'rating', 'take_ons_successful', 'take_ons_attempted', 'pass_completion_pct', 'passes_attempted',
  'shots_total', 'touches', 'key_passes', 'big_chances_created', 'fouls_drawn',
] as const satisfies readonly (keyof Source)[];

// Shared by the build and live metadata. Bump for visual/template changes.
export function previewVersion(match: Source) {
  return createHash('sha256').update('preview-v1:').update(JSON.stringify(previewFields.map(key => match[key])))
    .digest('hex').slice(0, 16);
}

const generated: Record<string, string> = JSON.parse(process.env.YV_CARD_ARCHIVE || '{}');

export function matchSocialImage(match: Source, locale: SiteLanguage, archive = generated) {
  const { width, height } = FORMATS.preview;
  const version = archive[match.id];
  const path = version && version === previewVersion(match)
    ? '/card-archive/' + match.id + '/' + version + '/' + locale + '-preview.png'
    : cardPath(match.id, locale, 'preview');
  return { url: SITE_ORIGIN + path, width, height,
    type: 'image/png', alt: matchCard(match, locale).alt };
}
