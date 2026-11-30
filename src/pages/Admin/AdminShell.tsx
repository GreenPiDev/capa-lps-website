import { useTranslation } from 'react-i18next';
import { Link, NavLink, Outlet } from 'react-router';
import { Button } from '../../components/ui/Button';
import { ADMIN_MAIN_ID, ADMIN_NAV } from '../../content/adminNavigation';
import { ADMIN_PATH, ROUTES } from '../../content/navigation';
import { SITE } from '../../content/site';
import type { AdminContext } from './adminContext';
import styles from './AdminShell.module.css';

interface AdminShellProps extends AdminContext {
  onSignOut: () => void;
}

/** Giriş yapılmış panelin iskeleti: solda menü ve hesap, sağda seçili sayfa. Dar ekranda menü üste geçer. */
export function AdminShell({ user, expireSession, onSignOut }: AdminShellProps) {
  const { t } = useTranslation('admin');
  const context: AdminContext = { user, expireSession };

  return (
    <div className={styles.shell}>
      <a className={styles.skipLink} href={`#${ADMIN_MAIN_ID}`}>
        {t('skipToContent')}
      </a>

      <aside className={styles.sidebar}>
        <Link className={styles.brand} to={ADMIN_PATH}>
          <img className={styles.logo} {...SITE.logo} alt={SITE.brand} />
        </Link>

        <nav aria-label={t('nav.label')}>
          <ul className={styles.navList}>
            {ADMIN_NAV.map((item) => (
              <li key={item.id}>
                <NavLink className={styles.navLink} to={item.path} end={item.path === ADMIN_PATH}>
                  {t(`nav.${item.id}`)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className={styles.account}>
          <span className={styles.email}>{user.email}</span>
          <div className={styles.accountActions}>
            <Button href={ROUTES.home.tr} target="_blank" rel="noopener" variant="ghost" size="sm">
              {t('account.viewSite')}
              <span className="visually-hidden"> {t('account.newTab')}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={onSignOut}>
              {t('account.signOut')}
            </Button>
          </div>
        </div>
      </aside>

      <main id={ADMIN_MAIN_ID} className={styles.main} tabIndex={-1}>
        <div className={styles.content}>
          <Outlet context={context} />
        </div>
      </main>
    </div>
  );
}
