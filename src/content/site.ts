// Dile bağlı olmayan marka verileri. İletişim bilgileri `contact.ts` içindedir.
export const SITE = {
  brand: 'Çapa LPS',
  /** Sitenin yayındaki asıl adresi (sonunda `/` yok). Canonical, hreflang ve site haritası bundan üretilir. */
  url: 'https://www.capalps.com',
  logo: { src: '/logo/capa-lps-logo.webp', width: 780, height: 287 },
  /** Siteyi hazırlayan firma; footer'ın en altında görünür. */
  developer: { name: 'Green Pi Works', url: 'https://greenpiworks.com' },
} as const;

/** Site içi yolu tam adrese çevirir: `/about` → `https://www.capalps.com/about`. */
export function absoluteUrl(path: string): string {
  return `${SITE.url}${path}`;
}
