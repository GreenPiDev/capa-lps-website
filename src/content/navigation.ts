import type { Locale } from '../i18n/locale';

/** Sayfa adresleri. Her sayfanın her dilde kendi adresi vardır; etiketler `nav.items.<key>` çevirisinden gelir. */
export const ROUTES = {
  home: { tr: '/', en: '/en' },
  about: { tr: '/about', en: '/en/about' },
  services: { tr: '/services', en: '/en/services' },
  products: { tr: '/products', en: '/en/products' },
  productsDehn: { tr: '/products/dehn', en: '/en/products/dehn' },
  productsCitel: { tr: '/products/citel', en: '/en/products/citel' },
  productsAitefuse: { tr: '/products/aitefuse', en: '/en/products/aitefuse' },
  productsTe: { tr: '/products/te-connectivity', en: '/en/products/te-connectivity' },
  blog: { tr: '/blog', en: '/en/blog' },
  contact: { tr: '/contact', en: '/en/contact' },
  assessment: { tr: '/risk-assessment', en: '/en/risk-assessment' },
  privacy: { tr: '/privacy-notice', en: '/en/privacy-notice' },
  system: { tr: '/services/lightning-protection-systems', en: '/en/services/lightning-protection-systems' },
  risk: { tr: '/services/risk-analysis', en: '/en/services/risk-analysis' },
  project: { tr: '/services/technical-design', en: '/en/services/technical-design' },
  earthing: { tr: '/services/earthing-systems', en: '/en/services/earthing-systems' },
  spd: { tr: '/services/surge-protection', en: '/en/services/surge-protection' },
  field: { tr: '/services/installation-and-inspection', en: '/en/services/installation-and-inspection' },
  measurement: { tr: '/services/earthing-measurement', en: '/en/services/earthing-measurement' },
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
