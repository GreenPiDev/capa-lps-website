import '../../i18n/admin';

import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/Button';
import { ROUTES } from '../../content/navigation';
import { SITE } from '../../content/site';
import { type AdminUser, fetchSession, logout } from './adminApi';
import styles from './Admin.module.css';
import { AdminLogin } from './AdminLogin';
import { PostManager } from './PostManager';

type Auth = { status: 'loading' } | { status: 'guest' } | { status: 'signedIn'; user: AdminUser };

/** `/admin-panel`: oturum yoksa giriş formu, varsa blog yönetimi. */
export function AdminRoot() {
  const { t } = useTranslation('admin');
  const [auth, setAuth] = useState<Auth>({ status: 'loading' });

  useEffect(() => {
    document.title = t('meta.title', { brand: SITE.brand });
  }, [t]);

  useEffect(() => {
    let isActive = true;
    fetchSession()
      .then((user) => isActive && setAuth(user ? { status: 'signedIn', user } : { status: 'guest' }))
      .catch(() => isActive && setAuth({ status: 'guest' }));
    return () => {
      isActive = false;
    };
  }, []);

  const expireSession = useCallback(() => setAuth({ status: 'guest' }), []);

  const signOut = async () => {
    // Sunucuya ulaşılamasa da arayüzde oturum kapanır; çerez süresi dolunca geçersiz olur.
    await logout().catch(() => undefined);
    setAuth({ status: 'guest' });
  };

  return (
    <div className={styles.page}>
      {/* React 19 bu etiketi <head> içine taşır. Yayında ayrıca X-Robots-Tag gönderilir (vercel.json). */}
      <meta name="robots" content="noindex, nofollow" />

      <header className={styles.topBar}>
        <img className={styles.logo} {...SITE.logo} alt={SITE.brand} />
        {auth.status === 'signedIn' && (
          <div className={styles.account}>
            <span className={styles.email}>{auth.user.email}</span>
            <Button href={ROUTES.blog.tr} target="_blank" rel="noopener" variant="ghost" size="sm">
              {t('account.viewBlog')}
              <span className="visually-hidden"> {t('account.newTab')}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={() => void signOut()}>
              {t('account.signOut')}
            </Button>
          </div>
        )}
      </header>

      <main className={styles.main}>
        {auth.status === 'loading' && <p className={styles.muted}>{t('loading')}</p>}
        {auth.status === 'guest' && <AdminLogin onSuccess={(user) => setAuth({ status: 'signedIn', user })} />}
        {auth.status === 'signedIn' && <PostManager onSessionExpired={expireSession} />}
      </main>
    </div>
  );
}
