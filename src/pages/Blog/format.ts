import type { LocalizedText } from '../../../shared/blog';
import type { Locale } from '../../i18n/locale';

/** İngilizce boş bırakılmışsa Türkçe metin gösterilir. */
export function localized(text: LocalizedText, locale: Locale): string {
  return text[locale] || text.tr;
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(new Date(iso));
}
