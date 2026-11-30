import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/ui/Button';
import { type AdminErrorCode, type AdminUser, errorCode, login } from './adminApi';
import styles from './Admin.module.css';

export function AdminLogin({ onSuccess }: { onSuccess: (user: AdminUser) => void }) {
  const { t } = useTranslation('admin');
  const [error, setError] = useState<AdminErrorCode | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setIsBusy(true);
    setError(null);
    try {
      onSuccess(await login(String(data.get('email')), String(data.get('password'))));
    } catch (cause) {
      setError(errorCode(cause));
      setIsBusy(false);
    }
  };

  return (
    <form className={styles.login} onSubmit={submit}>
      <h1 className={styles.heading}>{t('login.title')}</h1>
      <label className={styles.field}>
        {t('login.email')}
        <input className={styles.input} name="email" type="email" autoComplete="username" required />
      </label>
      <label className={styles.field}>
        {t('login.password')}
        <input className={styles.input} name="password" type="password" autoComplete="current-password" required />
      </label>
      <p className={styles.alert} role="alert">
        {error &&
          t(
            error === 'invalid_credentials'
              ? 'login.errors.invalidCredentials'
              : error === 'not_configured'
                ? 'login.errors.notConfigured'
                : 'errors.unknown',
          )}
      </p>
      <Button type="submit" disabled={isBusy}>
        {t(isBusy ? 'login.submitting' : 'login.submit')}
      </Button>
    </form>
  );
}
