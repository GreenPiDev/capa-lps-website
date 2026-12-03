// Sunucu (`server/sitemap.ts`) ve derleme betiği de bu dosyayı Node kurallarıyla import eder; uzantı bu yüzden yazılır.
import type { Locale } from '../i18n/locale.js';

/**
 * Sayfa adresleri. Her sayfanın her dilde kendi adresi vardır; etiketler `nav.items.<key>` çevirisinden gelir.
 * Adresler o dilde aranan terimlerle yazılır (SEO). Yayındaki bir adres değişirse eskisi `vercel.json` içindeki
 * `redirects` listesine kalıcı yönlendirme olarak eklenir; derleme, yönlendirmelerin hedefini burada arar.
 */
export const ROUTES = {
  home: { tr: '/', en: '/en' },
  about: { tr: '/hakkimizda', en: '/en/about' },
  services: { tr: '/hizmetler', en: '/en/services' },
  products: { tr: '/urunler', en: '/en/products' },
  productsDehn: { tr: '/urunler/dehn', en: '/en/products/dehn' },
  productsCitel: { tr: '/urunler/citel', en: '/en/products/citel' },
  productsAitefuse: { tr: '/urunler/aitefuse', en: '/en/products/aitefuse' },
  productsTe: { tr: '/urunler/te-connectivity', en: '/en/products/te-connectivity' },
  blog: { tr: '/blog', en: '/en/blog' },
  contact: { tr: '/iletisim', en: '/en/contact' },
  assessment: { tr: '/yildirim-risk-on-degerlendirmesi', en: '/en/lightning-risk-pre-assessment' },
  privacy: { tr: '/aydinlatma-metni', en: '/en/privacy-notice' },
  system: { tr: '/hizmetler/yildirimdan-korunma-sistemleri', en: '/en/services/lightning-protection-systems' },
  risk: { tr: '/hizmetler/yildirim-risk-analizi', en: '/en/services/lightning-risk-assessment' },
  project: { tr: '/hizmetler/yildirimdan-korunma-projesi', en: '/en/services/lightning-protection-design' },
  earthing: { tr: '/hizmetler/topraklama-sistemleri', en: '/en/services/earthing-systems' },
  spd: { tr: '/hizmetler/parafudr-asiri-gerilim-korumasi', en: '/en/services/surge-protection' },
  field: { tr: '/hizmetler/saha-uygulama-ve-kontrol', en: '/en/services/installation-and-inspection' },
  measurement: { tr: '/hizmetler/topraklama-olcumu-ve-raporlama', en: '/en/services/earthing-measurement' },
} as const satisfies Record<string, Record<Locale, string>>;

export type RouteKey = keyof typeof ROUTES;

/** Yönetim panelinin adresi. Dil öneki yoktur, sitede bağlantısı bulunmaz. */
export const ADMIN_PATH = '/admin-panel';

/** Menüde görünen ana sayfalar. */
export const NAV_KEYS = ['home', 'about', 'services', 'products', 'blog', 'contact'] as const;
export type MainKey = (typeof NAV_KEYS)[number];
/** Header ve mobil menü bağlantıları. Ana sayfaya logodan gidilir; iletişim en sondadır. */
export const HEADER_KEYS = [...NAV_KEYS.filter((key) => key !== 'home' && key !== 'contact'), 'assessment', 'contact'] as const;
/** Menüde yer almayan, hizmet de olmayan sayfalar. */
const TOOL_KEYS = ['assessment', 'privacy'] as const;
/** Ürünler sayfasının sekmeleri, ekrandaki sırayla. İlki menüdeki ana sayfadır. */
export const PRODUCT_KEYS = ['products', 'productsDehn', 'productsCitel', 'productsAitefuse', 'productsTe'] as const;
export type ProductKey = (typeof PRODUCT_KEYS)[number];
export type ServiceId = Exclude<RouteKey, MainKey | ProductKey | (typeof TOOL_KEYS)[number]>;

export const ROUTE_KEYS = Object.keys(ROUTES) as RouteKey[];

export function isProductKey(key: RouteKey | null): key is ProductKey {
  return (PRODUCT_KEYS as readonly (RouteKey | null)[]).includes(key);
}

export function isServiceId(key: RouteKey | null): key is ServiceId {
  return key !== null && !isProductKey(key) && !([...NAV_KEYS, ...TOOL_KEYS] as readonly string[]).includes(key);
}

/** Sayfanın menüde ait olduğu ana başlık. */
export function getSection(key: RouteKey | null) {
  if (isServiceId(key)) return 'services';
  return isProductKey(key) ? 'products' : key;
}

export const MAIN_CONTENT_ID = 'main';

/** Blog yazıları panelden eklendiği için adresleri sabit değildir: `/blog/<slug>`, `/en/blog/<slug>`. */
export function getPostPath(slug: string, locale: Locale): string {
  return `${ROUTES.blog[locale]}/${slug}`;
}

export function getPostSlug(pathname: string): string | null {
  return /^(?:\/en)?\/blog\/([^/]+)\/*$/i.exec(pathname)?.[1]?.toLowerCase() ?? null;
}

/** Sayfanın dilden bağımsız kimliği: aynı sayfanın iki dildeki adresi aynı değeri verir. */
export function getRouteId(pathname: string): string {
  const slug = getPostSlug(pathname);
  return getRouteKey(pathname) ?? (slug ? `post:${slug}` : pathname);
}

export function getRouteKey(pathname: string): RouteKey | null {
  const path = pathname.replace(/(.)\/+$/, '$1').toLowerCase();
  return ROUTE_KEYS.find((key) => Object.values<string>(ROUTES[key]).includes(path)) ?? null;
}
