import type { Locale } from '../i18n/locale';

// Katalog dosyaları `public/catalog/` altındadır; sayfa görselleri `<dil>/<sayfa>-<boyut>.webp` adıyla durur.
export const CATALOG_PAGE_COUNT = 43;

/** Bölümlerin başladığı sayfalar. Etiketler `home.catalog.categories.<id>` çevirisinden gelir. */
export const CATALOG_SECTIONS = [
  { id: 'connectors', start: 4 },
  { id: 'earthing', start: 16 },
  { id: 'protection', start: 36 },
] as const;

export const CATALOG_PDFS: Record<Locale, { href: string; fileName: string; megabytes: number }> = {
  tr: { href: '/catalog/capa-lps-catalog-tr.pdf', fileName: 'capa-lps-urun-katalogu-tr.pdf', megabytes: 9 },
  en: { href: '/catalog/capa-lps-catalog-en.pdf', fileName: 'capa-lps-product-catalogue-en.pdf', megabytes: 9 },
};

export function catalogPageImage(locale: Locale, page: number) {
  const path = (size: string) => `/catalog/${locale}/${page}-${size}.webp`;
  return { src: path('full'), srcSet: `${path('600')} 600w, ${path('full')} 1055w`, width: 1055, height: 1491 };
}
