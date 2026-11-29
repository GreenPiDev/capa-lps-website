import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { BRAND_NAMES } from '../../content/catalog';
import { PRODUCT_KEYS, type ProductKey, ROUTES } from '../../content/navigation';
import type { Locale } from '../../i18n/locale';
import styles from './ProductTabs.module.css';

/** Markalar arasında geçiş. Her sekmenin kendi adresi olduğu için bağlantı olarak çalışır. */
export function ProductTabs({ active, locale }: { active: ProductKey; locale: Locale }) {
  const { t } = useTranslation();

  return (
    <nav className={styles.tabs} aria-label={t('catalog.tabsLabel')}>
      <ul className={styles.list}>
        {PRODUCT_KEYS.map((key) => (
          <li key={key}>
            <Link className={styles.tab} to={ROUTES[key][locale]} aria-current={key === active ? 'page' : undefined}>
              <span className={styles.name}>{BRAND_NAMES[key]}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
