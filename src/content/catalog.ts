import type { Locale } from '../i18n/locale';
import type { ResponsiveImage } from './images';
import type { ProductKey } from './navigation';
import { SITE } from './site';

/** Bölüm etiketlerinin çeviri anahtarları. */
type SectionLabel =
  | `home.catalog.categories.${'connectors' | 'earthing' | 'protection'}`
  | `catalog.sections.${'surge' | 'bonding' | 'lightning'}`;

export interface CatalogDownload {
  language: Locale;
  href: string;
  fileName: string;
  megabytes: number;
}

export interface Catalog {
  pageCount: number;
  /** Büyük sayfa görselinin piksel ölçüsü; görüntüleyicinin sayfa oranı da buradan gelir. */
  pageSize: { width: number; height: number };
  /** Bölümlerin başladığı sayfalar. */
  sections: readonly { label: SectionLabel; start: number }[];
  pageImage: (page: number) => ResponsiveImage;
  /** İlki vurgulu gösterilir. */
  downloads: readonly CatalogDownload[];
}

/** Ürün sekmelerindeki marka adları. Başlık ve açıklamalar çeviri dosyalarındadır. */
export const BRAND_NAMES: Record<ProductKey, string> = {
  products: SITE.brand,
  productsDehn: 'DEHN',
  productsCitel: 'CITEL',
  productsAitefuse: 'AITEFUSE',
  productsTe: 'TE Connectivity',
};

const A4 = { width: 1055, height: 1491 };

// Katalog dosyaları `public/catalog/` altındadır; sayfa görselleri `<klasör>/<sayfa>-<boyut>.webp` adıyla durur.
export function pageImages(folder: string, { width, height } = A4): Pick<Catalog, 'pageSize' | 'pageImage'> {
  return {
    pageSize: { width, height },
    pageImage: (page) => {
      const path = (size: string) => `/catalog/${folder}/${page}-${size}.webp`;
      return { src: path('full'), srcSet: `${path('600')} 600w, ${path('full')} ${width}w`, width, height };
    },
  };
}

const CAPA_DOWNLOADS: Record<Locale, CatalogDownload> = {
  tr: {
    language: 'tr',
    href: '/catalog/capa-lps-catalog-tr.pdf',
    fileName: 'capa-lps-urun-katalogu-tr.pdf',
    megabytes: 9,
  },
  en: {
    language: 'en',
    href: '/catalog/capa-lps-catalog-en.pdf',
    fileName: 'capa-lps-product-catalogue-en.pdf',
    megabytes: 9,
  },
};

// Sayfanın dilindeki Çapa kataloğu gösterilir; indirmede de o dil önce gelir.
function capaCatalog(locale: Locale, other: Locale): Catalog {
  return {
    pageCount: 43,
    sections: [
      { label: 'home.catalog.categories.connectors', start: 4 },
      { label: 'home.catalog.categories.earthing', start: 16 },
      { label: 'home.catalog.categories.protection', start: 36 },
    ],
    ...pageImages(locale),
    downloads: [CAPA_DOWNLOADS[locale], CAPA_DOWNLOADS[other]],
  };
}

const CAPA_CATALOGS: Record<Locale, Catalog> = { tr: capaCatalog('tr', 'en'), en: capaCatalog('en', 'tr') };

// Dış markaların katalogları tek dildedir. Dosyası henüz gelmeyen marka bu listede yer almaz.
const BRAND_CATALOGS: Partial<Record<ProductKey, Catalog>> = {
  productsDehn: {
    pageCount: 380,
    sections: [
      { label: 'catalog.sections.surge', start: 11 },
      { label: 'catalog.sections.bonding', start: 117 },
      { label: 'catalog.sections.lightning', start: 123 },
    ],
    ...pageImages('dehn/pages'),
    downloads: [
      {
        language: 'en',
        href: '/catalog/dehn/dehn-catalogue-2023-en.pdf',
        fileName: 'dehn-catalogue-2023-en.pdf',
        megabytes: 19,
      },
    ],
  },
};

/** Sekmenin kataloğu; yoksa `null` döner ve sekmede bilgi notu görünür. */
export function getCatalog(tab: ProductKey, locale: Locale): Catalog | null {
  if (tab === 'products') return CAPA_CATALOGS[locale];
  return BRAND_CATALOGS[tab] ?? null;
}
