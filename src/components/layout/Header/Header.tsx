import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { getPostSlug, getRouteKey, getSection, HEADER_KEYS, isProductKey, MAIN_CONTENT_ID, ROUTES } from '../../../content/navigation';
import { SITE } from '../../../content/site';
import { useHeaderScroll } from '../../../hooks/useHeaderScroll';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { useScrollLock } from '../../../hooks/useSmoothScroll';
import { getLocaleFromPathname } from '../../../i18n/locale';
import { Button } from '../../ui/Button';
import styles from './Header.module.css';
import { LanguageSwitch } from './LanguageSwitch';
import { MobileMenu } from './MobileMenu';
import { ProductsMenu } from './ProductsMenu';

const MOBILE_MENU_ID = 'mobile-menu';
// `Header.module.css` içindeki kırılımla aynı olmalıdır.
const COLLAPSED_QUERY = '(max-width: 1279.98px)';

export function Header() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const locale = getLocaleFromPathname(pathname);
  const routeKey = getRouteKey(pathname);
  // Blog yazısı açıkken menüde Blog işaretli kalır.
  const section = getPostSlug(pathname) ? 'blog' : getSection(routeKey);
  const isCollapsed = useMediaQuery(COLLAPSED_QUERY);
  const { isScrolled, isHidden } = useHeaderScroll();
  const toggleRef = useRef<HTMLButtonElement>(null);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [previousRouteKey, setPreviousRouteKey] = useState(routeKey);

  // Sayfa değişince veya geniş düzene geçilince menü kapanır. Dil değişimi menüyü kapatmaz.
  if (routeKey !== previousRouteKey) {
    setPreviousRouteKey(routeKey);
    setIsMenuOpen(false);
  }
  if (isMenuOpen && !isCollapsed) setIsMenuOpen(false);

  useScrollLock(isMenuOpen);

  useEffect(() => {
    if (!isMenuOpen) return;

    const outside = [document.getElementById(MAIN_CONTENT_ID), document.querySelector('footer')];
    outside.forEach((element) => element?.setAttribute('inert', ''));

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsMenuOpen(false);
      toggleRef.current?.focus();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      outside.forEach((element) => element?.removeAttribute('inert'));
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isMenuOpen]);

  const closeMenu = () => setIsMenuOpen(false);

  return (
    <>
      <header
        className={styles.header}
        data-scrolled={isScrolled && !isMenuOpen}
        data-hidden={isHidden && !isMenuOpen}
        // Katalog ve blog sayfalarında içerik ilk ekrana sığsın diye logo baştan küçük durur.
        data-compact={isProductKey(routeKey) || section === 'blog'}
      >
        <Link
          className={styles.logo}
          to={ROUTES.home[locale]}
          aria-label={t('a11y.homeLink', { brand: SITE.brand })}
          onClick={closeMenu}
        >
          <img {...SITE.logo} alt="" fetchPriority="high" />
        </Link>

        <nav className={styles.nav} aria-label={t('nav.label')}>
          <ul className={styles.navList}>
            {HEADER_KEYS.map((key) => {
              // İletişim geniş düzende sağdaki butondur; mobil menüde listede kalır.
              if (key === 'contact') return null;
              if (key === 'products') return <ProductsMenu key={key} locale={locale} routeKey={routeKey} />;
              const label = t(`nav.items.${key}`);
              return (
                <li key={key}>
                  <Link
                    className={styles.link}
                    to={ROUTES[key][locale]}
                    aria-current={key === routeKey ? 'page' : key === section ? 'true' : undefined}
                  >
                    {/* Üzerine gelince yazı yukarı kayar, kopyası alttan gelir. */}
                    <span className={styles.roll}>
                      <span>{label}</span>
                      <span aria-hidden="true">{label}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className={styles.actions}>
          <Button
            to={ROUTES.contact[locale]}
            variant="ghost"
            size="sm"
            className={styles.contact}
            aria-current={routeKey === 'contact' ? 'page' : undefined}
          >
            {t('nav.items.contact')}
          </Button>
          {/* Dar düzende dil seçici mobil menünün içindedir. */}
          <LanguageSwitch className={styles.language} />
          <Button
            ref={toggleRef}
            variant="ghost"
            size="icon"
            className={styles.toggle}
            aria-expanded={isMenuOpen}
            aria-controls={MOBILE_MENU_ID}
            aria-label={t(isMenuOpen ? 'a11y.closeMenu' : 'a11y.openMenu')}
            onClick={() => setIsMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </Button>
        </div>
      </header>

      <MobileMenu id={MOBILE_MENU_ID} isOpen={isMenuOpen} onNavigate={closeMenu} />
    </>
  );
}
