import type { Catalog } from './catalog';
import { pageImages } from './catalog';

// US Letter oranındaki sayfa görsellerinin piksel ölçüsü.
const LETTER = { width: 1055, height: 1366 };

/**
 * CITEL sektör katalogları, galerideki sırayla. `name` kataloğun özgün adıdır; sayfa dilindeki başlık
 * `catalog.citel.<slug>` anahtarından gelir.
 */
const DOCUMENTS = [
  { slug: 'data-centers', name: 'SPDs for Data Centers', megabytes: 2 },
  { slug: 'energy-storage', name: 'SPDs for Energy Storage', megabytes: 9 },
  { slug: 'ev-charging', name: 'SPDs for EV Charging', megabytes: 3 },
  { slug: 'industrial-machinery', name: 'SPDs for Industrial Machinery', megabytes: 4 },
  { slug: 'its', name: 'SPDs for ITS', megabytes: 4 },
  { slug: 'led-lighting', name: 'SPDs for LED Lighting', megabytes: 2 },
  { slug: 'oil-and-gas', name: 'SPDs for Oil and Gas', megabytes: 4 },
  { slug: 'pv-systems', name: 'SPDs for PV Systems', megabytes: 3 },
  { slug: 'power-generation', name: 'SPDs for Power Generation', megabytes: 3 },
  { slug: 'security-systems', name: 'SPDs for Security Systems', megabytes: 4 },
  { slug: 'water-treatment', name: 'SPDs for Water and WWT', megabytes: 5 },
  { slug: 'wireless', name: 'SPDs for Wireless Installations', megabytes: 2 },
] as const;

export interface ShelfItem {
  slug: (typeof DOCUMENTS)[number]['slug'];
  name: string;
  catalog: Catalog;
}

export const CITEL_SHELF: readonly ShelfItem[] = DOCUMENTS.map(({ slug, name, megabytes }) => ({
  slug,
  name,
  catalog: {
    pageCount: 6,
    sections: [],
    ...pageImages(`citel/pages/${slug}`, LETTER),
    downloads: [
      { language: 'en', href: `/catalog/citel/${slug}.pdf`, fileName: `citel-${slug}-en.pdf`, megabytes },
    ],
  },
}));
