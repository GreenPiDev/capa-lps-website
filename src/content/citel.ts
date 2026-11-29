import type { Catalog } from './catalog';
import { pageImages } from './catalog';
import { type ResponsiveImage, responsive } from './images';

// US Letter oranındaki sayfa görsellerinin piksel ölçüsü.
const LETTER = { width: 1055, height: 1366 };
// Üç kırımlı broşürün tek paneli.
const PANEL = { width: 700, height: 1623 };

/**
 * CITEL sektör katalogları ve DAC serisi broşürü, galerideki sırayla.
 * Başlıklar `catalog.citel.<slug>` anahtarından gelir.
 */
const DOCUMENTS = [
  { slug: 'data-centers', megabytes: 2 },
  { slug: 'energy-storage', megabytes: 9 },
  { slug: 'ev-charging', megabytes: 3 },
  { slug: 'industrial-machinery', megabytes: 4 },
  { slug: 'its', megabytes: 4 },
  { slug: 'led-lighting', megabytes: 2 },
  { slug: 'oil-and-gas', megabytes: 4 },
  { slug: 'pv-systems', megabytes: 3 },
  { slug: 'power-generation', megabytes: 3 },
  { slug: 'security-systems', megabytes: 4 },
  { slug: 'water-treatment', megabytes: 5 },
  { slug: 'wireless', megabytes: 2 },
  { slug: 'dac-us', megabytes: 1, pageSize: PANEL },
] as const;

export interface ShelfItem {
  slug: (typeof DOCUMENTS)[number]['slug'];
  catalog: Catalog;
  /** Firmanın hazırladığı, üzerinde Türkçe başlık bulunan 16:9 kapak. */
  banner: ResponsiveImage;
}

export const CITEL_SHELF: readonly ShelfItem[] = DOCUMENTS.map((document) => {
  const { slug, megabytes } = document;
  return {
    slug,
    banner: responsive(`/catalog/citel/covers/${slug}`, [640, 960, 1600], 1600, 900),
    catalog: {
      pageCount: 6,
      sections: [],
      ...pageImages(`citel/pages/${slug}`, 'pageSize' in document ? document.pageSize : LETTER),
      downloads: [
        { language: 'en', href: `/catalog/citel/${slug}.pdf`, fileName: `citel-${slug}-en.pdf`, megabytes },
      ],
    },
  };
});
