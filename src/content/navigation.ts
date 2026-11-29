import type { Locale } from '../i18n/locale';

/** Sayfa adresleri. Her sayfanın her dilde kendi adresi vardır; etiketler `nav.items.<key>` çevirisinden gelir. */
export const ROUTES = {
  home: { tr: '/', en: '/en' },
  about: { tr: '/about', en: '/en/about' },
  services: { tr: '/services', en: '/en/services' },
  products: { tr: '/products', en: '/en/products' },
  contact: { tr: '/contact', en: '/en/contact' },
  system: { tr: '/services/lightning-protection-systems', en: '/en/services/lightning-protection-systems' },
  risk: { tr: '/services/risk-analysis', en: '/en/services/risk-analysis' },
  project: { tr: '/services/technical-design', en: '/en/services/technical-design' },
  earthing: { tr: '/services/earthing-systems', en: '/en/services/earthing-systems' },
  spd: { tr: '/services/surge-protection', en: '/en/services/surge-protection' },
  field: { tr: '/services/installation-and-inspection', en: '/en/services/installation-and-inspection' },
  measurement: { tr: '/services/earthing-measurement', en: '/en/services/earthing-measurement' },
} as const satisfies Record<string, Record<Locale, string>>;

export type RouteKey = keyof typeof ROUTES;

/** Menüde görünen ana sayfalar. */
export const NAV_KEYS = ['home', 'about', 'services', 'products', 'contact'] as const;
export type MainKey = (typeof NAV_KEYS)[number];
export type ServiceId = Exclude<RouteKey, MainKey>;

export const ROUTE_KEYS = Object.keys(ROUTES) as RouteKey[];

export function isServiceId(key: RouteKey | null): key is ServiceId {
  return key !== null && !(NAV_KEYS as readonly string[]).includes(key);
}

export const MAIN_CONTENT_ID = 'main';

export function getRouteKey(pathname: string): RouteKey | null {
  const path = pathname.replace(/(.)\/+$/, '$1').toLowerCase();
  return ROUTE_KEYS.find((key) => Object.values<string>(ROUTES[key]).includes(path)) ?? null;
}
