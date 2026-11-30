import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { ADMIN_NAV } from '../../content/adminNavigation';
import styles from './Admin.module.css';

/** Panelin giriş sayfası (`/admin-panel`): yönetilebilen bölümlere kısayollar. */
export function AdminOverviewPage() {
  const { t } = useTranslation('admin');

  return (
    <>
      <div className={styles.titleRow}>
        <h1 className={styles.heading}>{t('overview.title')}</h1>
      </div>
      <ul className={styles.modules}>
        {ADMIN_NAV.filter((item) => item.id !== 'overview').map((item) => (
          <li key={item.id}>
            <Link className={styles.module} to={item.path}>
              <h2 className={styles.itemTitle}>{t(`nav.${item.id}`)}</h2>
              <p className={styles.hint}>{t(`overview.modules.${item.id}`)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
