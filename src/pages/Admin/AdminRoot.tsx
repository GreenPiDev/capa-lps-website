import '../../i18n/admin';

import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { SITE } from '../../content/site';
import { type AdminUser, fetchSession, logout } from './adminApi';
import styles from './Admin.module.css';
import { AdminLogin } from './AdminLogin';
import { AdminShell } from './AdminShell';

type Auth = { status: 'loading' } | { status: 'guest' } | { status: 'signedIn'; user: AdminUser };

/** `/admin-panel` ve altı: oturum yoksa hangi adres açılırsa açılsın giriş formu, varsa panel. */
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
    <>
      {/* React 19 bu etiketi <head> içine taşır. Yayında ayrıca X-Robots-Tag gönderilir (vercel.json). */}
      <meta name="robots" content="noindex, nofollow" />

      {auth.status === 'signedIn' ? (
        <AdminShell user={auth.user} expireSession={expireSession} onSignOut={() => void signOut()} />
      ) : (
        <main className={styles.gate}>
          {auth.status === 'loading' ? (
            <p className={styles.muted}>{t('loading')}</p>
          ) : (
            <AdminLogin onSuccess={(user) => setAuth({ status: 'signedIn', user })} />
          )}
        </main>
      )}
    </>
  );
}
