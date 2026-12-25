export type CardLanguage = 'en' | 'es';
export const FORMATS = {
  square: { width: 1080, height: 1080, en: 'Square', es: 'Cuadrado' },
  portrait: { width: 1080, height: 1350, en: 'Portrait', es: 'Vertical' },
  story: { width: 1080, height: 1920, en: 'Story', es: 'Historia' },
  preview: { width: 1200, height: 630, en: 'Link', es: 'Enlace' },
};
export type CardFormat = keyof typeof FORMATS;

export function cardPath(id: number, locale: CardLanguage, format: CardFormat) {
  return `/cards/match/${id}/${locale}-${format}.png`;
}

export function parseCardPath(rawId: string, filename: string) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647 || String(id) !== rawId) return null;
  for (const locale of ['en', 'es'] as const) {
    for (const format of ['square', 'portrait', 'story', 'preview'] as const) {
      if (filename === `${locale}-${format}.png`) return { id, locale, format };
    }
  }
  return null;
}
