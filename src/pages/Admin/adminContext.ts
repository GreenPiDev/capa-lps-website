import { useOutletContext } from 'react-router';
import type { AdminUser } from './adminApi';

/** Panel sayfalarının `Outlet` üzerinden aldığı oturum bilgisi. */
export interface AdminContext {
  user: AdminUser;
  /** Sunucu oturumun bittiğini bildirirse giriş formuna döner. */
  expireSession: () => void;
}

export const useAdminContext = () => useOutletContext<AdminContext>();
