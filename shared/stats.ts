// Site istatistiklerinin ortak tipleri ve sınırları. Hem arayüz hem de sunucu kullanır.
// Yalnızca toplam sayılar tutulur: kişisel veri, IP veya çerez yoktur.

/** Sayılan sayfalar (`src/content/navigation.ts` içindeki `RouteKey` değerleri). Yazılar `post:<slug>` olur. */
export const STATS_PAGES = [
  'home', 'about', 'services', 'products', 'productsDehn', 'productsCitel', 'productsAitefuse', 'productsTe',
  'blog', 'contact', 'assessment', 'privacy', 'system', 'risk', 'project', 'earthing', 'spd', 'field', 'measurement',
] as const;
export type StatsPage = (typeof STATS_PAGES)[number];

export const CONTACT_CHANNELS = ['phone', 'email', 'whatsapp'] as const;
export type ContactChannel = (typeof CONTACT_CHANNELS)[number];

export function isContactChannel(value: string): value is ContactChannel {
  return (CONTACT_CHANNELS as readonly string[]).includes(value);
}

export const POST_PAGE_PREFIX = 'post:';
export const SLUG_PATTERN = /^[a-z0-9-]{1,120}$/;
/** İndirilen PDF'in `public/catalog/` altındaki uzantısız yolu, ör. `citel/data-centers`. */
export const DOWNLOAD_PATTERN = /^[a-z0-9-]{1,40}\/[a-z0-9-]{1,100}$/;

/** Tarayıcının `POST /api/stats` ile gönderdiği olaylar. Risk talepleri sunucuda sayılır. */
export type StatsEvent =
  | { type: 'view'; page: string; locale: 'tr' | 'en' }
  | { type: 'contact'; channel: ContactChannel }
  | { type: 'download'; id: string }
  | { type: 'catalog'; id: string };

/** Panelde seçilebilen dönemler (gün). */
export const STATS_RANGES = [7, 30, 90] as const;
export type StatsRange = (typeof STATS_RANGES)[number];

export interface StatsCount {
  id: string;
  count: number;
}

export interface StatsDay {
  /** `YYYY-MM-DD`, Türkiye saatiyle. */
  date: string;
  views: number;
  contacts: number;
  downloads: number;
  requests: number;
}

/** `GET /api/admin/stats` yanıtı. Listeler çoktan aza sıralıdır. */
export interface StatsReport {
  /** Eskiden yeniye. */
  days: StatsDay[];
  pages: StatsCount[];
  posts: StatsCount[];
  locales: StatsCount[];
  contacts: StatsCount[];
  catalogs: StatsCount[];
  downloads: StatsCount[];
  risk: { levels: StatsCount[]; provinces: StatsCount[]; buildings: StatsCount[] };
}
