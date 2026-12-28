import { englishPath, spanishPath, localeAlternates, type Locale } from './locale.ts';
import { extraPath, fromExtra, type ExtraLanguage } from './extraRoutes.ts';
import { chancePresetRoot } from './chanceViews.ts';

export type SiteLanguage = Locale | ExtraLanguage;
export const siteLanguages = ['en', 'es', 'fr', 'pt', 'ca'] as const satisfies readonly SiteLanguage[];

export function isSiteLanguage(value: unknown): value is SiteLanguage {
  return siteLanguages.some(code => code === value);
}

export const languageNames = { en: 'English', es: 'Español', fr: 'Français', pt: 'Português (BR)', ca: 'Català' };
export const languageTag = { en: 'en', es: 'es', fr: 'fr', pt: 'pt-BR', ca: 'ca' };
export const ogLocale = { en: 'en_US', es: 'es_ES', fr: 'fr_FR', pt: 'pt_BR', ca: 'ca_ES' };

export function ogAlternates(locale: SiteLanguage) {
  return siteLanguages.filter(code => code !== locale).map(code => ogLocale[code]);
}

export function siteLanguage(pathname: string): SiteLanguage {
  // The prerendered shell sees the rewrite destination; hydration sees
  // the original localized URL. Both must render the same navigation.
  const code = pathname.startsWith(chancePresetRoot + '/')
    ? pathname.slice(chancePresetRoot.length + 1).split('/')[0] : pathname.split(/[/?#]/)[1];
  return isSiteLanguage(code) ? code : 'en';
}

export function canonicalPath(pathname: string) {
  const path = pathname.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  if (path.startsWith(chancePresetRoot + '/')) return '/chance-creation';
  return englishPath(path) ?? fromExtra(path) ?? path;
}

export function localizedPath(english: string, lang: SiteLanguage) {
  if (lang === 'en') return english;
  return lang === 'es' ? spanishPath(english) : extraPath(english, lang);
}

export function siteAlternates(english: string, lang: SiteLanguage) {
  const canonical = localizedPath(english, lang);
  if (!canonical) throw new Error('No ' + lang + ' translation for ' + english);
  return { ...localeAlternates(english, 'en'), canonical };
}
