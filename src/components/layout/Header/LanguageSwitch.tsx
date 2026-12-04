import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { getPostPath, getPostSlug, getRouteKey, ROUTES } from '../../../content/navigation';
import { getLocaleFromPathname, LOCALES } from '../../../i18n/locale';
import styles from './LanguageSwitch.module.css';

interface LanguageSwitchProps {
  className?: string;
}

export function LanguageSwitch({ className }: LanguageSwitchProps) {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const current = getLocaleFromPathname(pathname);
  const routeKey = getRouteKey(pathname) ?? 'home';
  const slug = getPostSlug(pathname);

  return (
    <ul className={className ? `${styles.list} ${className}` : styles.list} aria-label={t('language.label')}>
      {LOCALES.map((locale) => (
        <li key={locale}>
          <Link
            className={styles.link}
            // Açık katalog gibi adres parametreleri dil değişiminde korunur.
            to={{ pathname: slug ? getPostPath(slug, locale) : ROUTES[routeKey][locale], search }}
            lang={locale}
            hrefLang={locale}
            aria-current={locale === current ? 'true' : undefined}
          >
            {locale.toUpperCase()}
            <span className="visually-hidden"> {t(`language.${locale}`)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
