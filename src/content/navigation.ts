import type { Locale } from '../i18n/locale';

/** Sayfa adresleri. Her sayfanın her dilde kendi adresi vardır; etiketler `nav.items.<key>` çevirisinden gelir. */
export const ROUTES = {
  home: { tr: '/', en: '/en' },
  about: { tr: '/hakkimizda', en: '/en/about' },
  services: { tr: '/hizmetler', en: '/en/services' },
  products: { tr: '/urunler', en: '/en/products' },
  contact: { tr: '/iletisim', en: '/en/contact' },
  system: { tr: '/hizmetler/yildirimdan-korunma-sistemleri', en: '/en/services/lightning-protection-systems' },
  risk: { tr: '/hizmetler/risk-analizi', en: '/en/services/risk-analysis' },
  project: { tr: '/hizmetler/teknik-projelendirme', en: '/en/services/technical-design' },
  earthing: { tr: '/hizmetler/topraklama-sistemleri', en: '/en/services/earthing-systems' },
  spd: { tr: '/hizmetler/asiri-gerilim-korumasi', en: '/en/services/surge-protection' },
  field: { tr: '/hizmetler/saha-uygulama-ve-kontrol', en: '/en/services/installation-and-inspection' },
  measurement: { tr: '/hizmetler/topraklama-olcum-ve-raporlama', en: '/en/services/earthing-measurement' },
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
