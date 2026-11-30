import { ADMIN_PATH } from './navigation';

/**
 * Yönetim panelinin menüsü. Yeni bölüm eklerken: buraya bir kayıt, `admin` çevirisine `nav.<id>`,
 * `src/router.tsx` içindeki `adminRoutes` listesine de sayfa eklenir.
 */
export const ADMIN_BLOG_PATH = `${ADMIN_PATH}/blog`;

export const ADMIN_STATS_PATH = `${ADMIN_PATH}/statistics`;

export const ADMIN_NAV = [
  { id: 'overview', path: ADMIN_PATH },
  { id: 'statistics', path: ADMIN_STATS_PATH },
  { id: 'blog', path: ADMIN_BLOG_PATH },
] as const;

export const ADMIN_MAIN_ID = 'admin-main';
