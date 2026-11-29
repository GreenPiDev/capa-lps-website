import { type FocusEvent, type PointerEvent, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { BRAND_NAMES } from '../../../content/catalog';
import { getSection, PRODUCT_KEYS, type RouteKey, ROUTES } from '../../../content/navigation';
import type { Locale } from '../../../i18n/locale';
import styles from './Header.module.css';

const MENU_ID = 'products-menu';

/**
 * "Ürünler" bağlantısı ve marka listesi. Liste fareyle üzerine gelince veya klavyeyle odaklanınca açılır.
 * Bağlantının kendisi ürünler sayfasına gider; dokunmatik cihazda markalar oradaki sekmelerden seçilir.
 */
export function ProductsMenu({ locale, routeKey }: { locale: Locale; routeKey: RouteKey | null }) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const label = t('nav.items.products');

  // Escape, odak veya fare nerede olursa olsun listeyi kapatır.
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handlePointer = (event: PointerEvent, open: boolean) => {
    if (event.pointerType === 'mouse') setIsOpen(open);
  };

  // Odak dışarıdan girince açılır, tamamen çıkınca kapanır.
  const handleFocus = (event: FocusEvent, open: boolean) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setIsOpen(open);
  };

  const close = () => setIsOpen(false);

  return (
    <li
      className={styles.dropdown}
      data-open={isOpen}
      onPointerEnter={(event) => handlePointer(event, true)}
      onPointerLeave={(event) => handlePointer(event, false)}
      onFocus={(event) => handleFocus(event, true)}
      onBlur={(event) => handleFocus(event, false)}
    >
      <Link
        className={styles.link}
        to={ROUTES.products[locale]}
        aria-current={routeKey === 'products' ? 'page' : getSection(routeKey) === 'products' ? 'true' : undefined}
        aria-expanded={isOpen}
        aria-controls={MENU_ID}
        onClick={close}
      >
        <span className={styles.roll}>
          <span>{label}</span>
          <span aria-hidden="true">{label}</span>
        </span>
        <svg className={styles.chevron} viewBox="0 0 12 8" aria-hidden="true">
          <path d="m1 1.5 5 5 5-5" />
        </svg>
      </Link>

      <div id={MENU_ID} className={styles.panel}>
        <ul className={styles.panelList}>
          {PRODUCT_KEYS.map((key) => (
            <li key={key}>
              <Link
                className={styles.panelLink}
                to={ROUTES[key][locale]}
                aria-current={key === routeKey ? 'page' : undefined}
                onClick={close}
              >
                {BRAND_NAMES[key]}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </li>
  );
}
