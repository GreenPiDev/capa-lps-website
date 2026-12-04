import type { Locale } from '../i18n/locale';
import type { ResponsiveImage } from './images';
import type { ProductKey } from './navigation';
import { SITE } from './site';

/** Bölüm etiketlerinin çeviri anahtarları. */
type SectionLabel =
  | `home.catalog.categories.${'external' | 'earthing' | 'welding' | 'aviation'}`
  | `catalog.sections.${'surge' | 'bonding' | 'lightning' | 'standards'}`;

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

// Katalog dosyaları R2'dedir, `/catalog/` adresinden sunulur (`server/catalog.ts`); sayfa görselleri `<klasör>/<sayfa>-<boyut>.webp` adıyla durur.
export function pageImages(folder: string, { width, height } = A4): Pick<Catalog, 'pageSize' | 'pageImage'> {
  return {
    pageSize: { width, height },
    pageImage: (page) => {
      const path = (size: string) => `/catalog/${folder}/${page}-${size}.webp`;
      return { src: path('full'), srcSet: `${path('600')} 600w, ${path('full')} ${width}w`, width, height };
    },
  };
}

// Çapa kataloğu yalnızca Türkçedir; İngilizce sayfada da aynı katalog gösterilir.
const CAPA_CATALOG: Catalog = {
  pageCount: 133,
  sections: [
    { label: 'home.catalog.categories.external', start: 5 },
    { label: 'home.catalog.categories.earthing', start: 42 },
    { label: 'home.catalog.categories.welding', start: 89 },
    { label: 'home.catalog.categories.aviation', start: 124 },
    { label: 'catalog.sections.standards', start: 129 },
  ],
  ...pageImages('capa/pages', { width: 1055, height: 1481 }),
  downloads: [
    {
      language: 'tr',
      href: '/catalog/capa/capa-lps-urun-katalogu-2027.pdf',
      fileName: 'capa-lps-urun-katalogu-2027.pdf',
      megabytes: 19,
    },
  ],
};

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
export function getCatalog(tab: ProductKey): Catalog | null {
  if (tab === 'products') return CAPA_CATALOG;
  return BRAND_CATALOGS[tab] ?? null;
}
