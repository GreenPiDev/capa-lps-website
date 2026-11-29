import type { ProductKey } from './navigation';

// `src/brand-logos/` içindeki dosyalar derlemede taranır; dosyası olmayan markanın logosu görünmez.
const FILES = import.meta.glob<string>('../brand-logos/*.{svg,png,webp,jpg,jpeg}', {
  eager: true,
  query: '?url',
  import: 'default',
  caseSensitive: false,
});

/** Her sekmenin beklenen dosya adı (uzantısız). */
const FILE_NAMES: Record<ProductKey, string> = {
  products: 'capa',
  productsDehn: 'dehn',
  productsCitel: 'citel',
  productsAitefuse: 'aitefuse',
  productsTe: 'te',
};

const URLS = new Map(
  Object.entries(FILES).map(([path, url]) => [path.replace(/^.*\/|\.[^.]+$/g, '').toLowerCase(), url]),
);

/** Logonun adresi; dosyası yoksa `null`. */
export function getBrandLogo(tab: ProductKey): string | null {
  return URLS.get(FILE_NAMES[tab]) ?? null;
}
