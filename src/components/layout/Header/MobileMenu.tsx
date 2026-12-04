import type { CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { CONTACT } from '../../../content/contact';
import { getPostSlug, getRouteKey, getSection, HEADER_KEYS, ROUTES } from '../../../content/navigation';
import { getLocaleFromPathname } from '../../../i18n/locale';
import { LanguageSwitch } from './LanguageSwitch';
import styles from './MobileMenu.module.css';

interface MobileMenuProps {
  id: string;
  isOpen: boolean;
  onNavigate: () => void;
}

export function MobileMenu({ id, isOpen, onNavigate }: MobileMenuProps) {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const locale = getLocaleFromPathname(pathname);
  const routeKey = getRouteKey(pathname);
  const section = getPostSlug(pathname) ? 'blog' : getSection(routeKey);

  return (
    <div id={id} className={styles.menu} data-open={isOpen} inert={!isOpen} data-lenis-prevent>
      <nav aria-label={t('nav.label')}>
        <ul className={styles.list}>
          {HEADER_KEYS.map((key, index) => (
            <li key={key} className={styles.item} style={{ '--index': index } as CSSProperties}>
              <Link
                className={styles.link}
                to={ROUTES[key][locale]}
                aria-current={key === routeKey ? 'page' : key === section ? 'true' : undefined}
                onClick={onNavigate}
              >
                {t(`nav.items.${key}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className={styles.footer}>
        <div className={styles.contact}>
          <a href={CONTACT.phone.href}>{CONTACT.phone.display}</a>
          <a href={CONTACT.email.href}>{CONTACT.email.display}</a>
        </div>
        {/* Dil değişimi menüyü kapatmaz; bu yüzden onNavigate bağlanmaz. */}
        <LanguageSwitch className={styles.language} />
      </div>
    </div>
  );
}
