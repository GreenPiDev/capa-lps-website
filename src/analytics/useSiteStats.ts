import { useEffect } from 'react';
import type { StatsPage } from '../../shared/stats';
import { CONTACT } from '../content/contact';
import type { RouteKey } from '../content/navigation';
import type { Locale } from '../i18n/locale';
import { sendStat, trackView } from './stats';

// İndirme bağlantısı dosya adını `?name=` ile taşır (`server/catalog.ts`).
const CATALOG_PDF = /^\/catalog\/([a-z0-9-]+\/[a-z0-9-]+)\.pdf(?:\?|$)/;

function trackLinkClick(event: MouseEvent): void {
  const href = (event.target as Element | null)?.closest?.('a[href]')?.getAttribute('href');
  if (!href) return;
  // E-posta bağlantısı konu satırı alabildiği için başlangıcı karşılaştırılır.
  if (href.startsWith(CONTACT.email.href)) return sendStat({ type: 'contact', channel: 'email' });
  if (href === CONTACT.phone.href) return sendStat({ type: 'contact', channel: 'phone' });
  // WhatsApp bağlantısı hazır mesaj alabildiği için başlangıcı karşılaştırılır.
  if (href.startsWith(CONTACT.whatsapp.href)) return sendStat({ type: 'contact', channel: 'whatsapp' });
  const pdf = CATALOG_PDF.exec(href);
  if (pdf) sendStat({ type: 'download', id: pdf[1] });
}

/**
 * Sitenin sayaçları: sayfa görüntülenmesi, iletişim bağlantısı tıklaması ve katalog indirmesi.
 * Blog yazıları yazı yüklenince (`PostPage`), açılan kataloglar `ProductsPage` içinde sayılır.
 */
export function useSiteStats(routeKey: RouteKey | null, locale: Locale): void {
  useEffect(() => {
    // `STATS_PAGES` listesinde olmayan yeni bir sayfa burada tip hatası verir.
    const page: StatsPage | null = routeKey;
    if (page) trackView(page, locale);
  }, [routeKey, locale]);

  useEffect(() => {
    // Yakalama aşaması: bir bileşen olayı durdursa da tıklama sayılır.
    document.addEventListener('click', trackLinkClick, true);
    return () => document.removeEventListener('click', trackLinkClick, true);
  }, []);
}
