import enCommon from '../locales/en/common.json';
import trCommon from '../locales/tr/common.json';
import type { Locale } from '../i18n/locale';
import type { Messages } from './head';

/** `head.ts` metinleri doğrudan çeviri dosyalarından okur (i18next'in yüklediği dosyaların aynısı). */
export const SEO_MESSAGES: Record<Locale, Messages> = { tr: trCommon, en: enCommon };
