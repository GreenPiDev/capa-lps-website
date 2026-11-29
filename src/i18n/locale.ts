export type Locale = 'tr' | 'en';

export const DEFAULT_LOCALE: Locale = 'tr';
// Yeni dil eklenirken buraya, `src/locales/` altına, `src/i18n/index.ts` kaynaklarına
// ve `src/content/navigation.ts` adreslerine eklenir.
export const LOCALES: readonly Locale[] = ['tr', 'en'];

/** Dilin tek doğruluk kaynağı adrestir: `/en` ile başlayan yollar İngilizcedir. */
export function getLocaleFromPathname(pathname: string): Locale {
  return /^\/en(\/|$)/i.test(pathname) ? 'en' : DEFAULT_LOCALE;
}
