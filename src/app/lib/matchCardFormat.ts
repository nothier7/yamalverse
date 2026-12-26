import { shareUrl } from './engagement.ts';
import { matchHref } from './matchSummary.ts';
import { localizedPath, siteLanguages, type SiteLanguage } from './siteLanguages.ts';

export const FORMATS = {
  square: { width: 1080, height: 1080, en: 'Square', es: 'Cuadrado', fr: 'Carré', pt: 'Quadrado', ca: 'Quadrat' },
  portrait: { width: 1080, height: 1350, en: 'Portrait', es: 'Vertical', fr: 'Portrait', pt: 'Vertical', ca: 'Vertical' },
  story: { width: 1080, height: 1920, en: 'Story', es: 'Historia', fr: 'Story', pt: 'Story', ca: 'Història' },
  preview: { width: 1200, height: 630, en: 'Link', es: 'Enlace', fr: 'Lien', pt: 'Link', ca: 'Enllaç' },
} satisfies Record<string, { width: number; height: number } & Record<SiteLanguage, string>>;
export type CardFormat = keyof typeof FORMATS;

export function matchShareUrl(id: number, locale: SiteLanguage) {
  const path = matchHref(id);
  return shareUrl(localizedPath(path, locale) ?? path, new URLSearchParams());
}

export function cardPath(id: number, locale: SiteLanguage, format: CardFormat) {
  return `/cards/match/${id}/${locale}-${format}.png`;
}

export function parseCardPath(rawId: string, filename: string) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647 || String(id) !== rawId) return null;
  for (const locale of siteLanguages) {
    for (const format of ['square', 'portrait', 'story', 'preview'] as const) {
      if (filename === `${locale}-${format}.png`) return { id, locale, format };
    }
  }
  return null;
}
