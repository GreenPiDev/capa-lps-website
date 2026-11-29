import type { Locale } from '../i18n/locale';
import enCommon from '../locales/en/common.json';
import trCommon from '../locales/tr/common.json';
import type { ServiceId } from './navigation';

interface TextBlock {
  title: string;
  text: string;
}

export interface ServiceCopy {
  title: string;
  summary: string;
  imageAlt: string;
  heroTitle: string;
  lead: string;
  about: { title: string; paragraphs: string[] };
  list: { title: string; items: TextBlock[] };
  highlight?: TextBlock;
  outcome?: TextBlock;
  closing: string;
}

// Hizmet sayfaları paragraf ve madde listesi içerdiği için metinler tip güvenli biçimde doğrudan dil dosyasından okunur.
const COPY: Record<Locale, Record<ServiceId, ServiceCopy>> = {
  tr: trCommon.services,
  en: enCommon.services,
};

export function getServiceCopy(locale: Locale, id: ServiceId): ServiceCopy {
  return COPY[locale][id];
}
