import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import styles from './Admin.module.css';

/** Şifre alanı; göz düğmesi yazılan şifreyi gösterir veya gizler. */
export function PasswordField() {
  const { t } = useTranslation('admin');
  const id = useId();
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className={styles.field}>
      <label htmlFor={id}>{t('login.password')}</label>
      <div className={styles.passwordControl}>
        <input
          id={id}
          className={styles.input}
          name="password"
          type={isVisible ? 'text' : 'password'}
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          required
        />
        <button
          type="button"
          className={styles.reveal}
          aria-label={t(isVisible ? 'login.hidePassword' : 'login.showPassword')}
          onClick={() => setIsVisible((visible) => !visible)}
        >
          {/* Şifre gizliyken göz, görünürken üstü çizili göz. */}
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" strokeLinejoin="round" />
            <circle cx="12" cy="12" r="3" />
            {isVisible && <path d="M4 20 20 4" strokeLinecap="round" />}
          </svg>
        </button>
      </div>
    </div>
  );
}
