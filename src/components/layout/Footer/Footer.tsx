import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { gsap, MEDIA, useGSAP } from '../../../animations/gsap';
import { CONTACT } from '../../../content/contact';
import { NAV_KEYS, ROUTES } from '../../../content/navigation';
import { SITE } from '../../../content/site';
import { getLocaleFromPathname } from '../../../i18n/locale';
import styles from './Footer.module.css';

const CURRENT_YEAR = new Date().getFullYear();

export function Footer() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const locale = getLocaleFromPathname(pathname);
  const rootRef = useRef<HTMLElement>(null);

  // Dev marka yazısı, alt bilgi açılırken aşağıdan yükselir.
  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, () => {
        gsap.fromTo(
          '[data-wordmark]',
          { yPercent: 60 },
          {
            yPercent: 0,
            ease: 'none',
            scrollTrigger: { trigger: rootRef.current, start: 'top bottom', end: 'bottom bottom', scrub: true },
          },
        );
      });
    },
    // Sayfa değişince yükseklik değiştiği için tetikleyici yeniden kurulur.
    { scope: rootRef, dependencies: [pathname], revertOnUpdate: true },
  );

  return (
    <footer ref={rootRef} className={styles.footer}>
      <div className={styles.grid}>
        <div className={styles.brand}>
          <img {...SITE.logo} alt={t('logoAlt', { brand: SITE.brand })} loading="lazy" />
          <p>{t('footer.tagline')}</p>
        </div>

        <nav aria-label={t('footer.pages')}>
          <h2 className={styles.heading}>{t('footer.pages')}</h2>
          <ul className={styles.list}>
            {NAV_KEYS.map((key) => (
              <li key={key}>
                <Link className={styles.link} to={ROUTES[key][locale]}>
                  {t(`nav.items.${key}`)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className={styles.heading}>{t('footer.contact')}</h2>
          <address className={styles.address}>
            <a className={styles.link} href={CONTACT.email.href}>
              {CONTACT.email.display}
            </a>
            <a className={styles.link} href={CONTACT.phone.href}>
              {CONTACT.phone.display}
            </a>
            <p>
              {CONTACT.address.lines.map((line) => (
                <span key={line}>{line}</span>
              ))}
            </p>
          </address>
        </div>
      </div>

      <div className={styles.wordmarkMask} aria-hidden="true">
        <svg className={styles.wordmark} viewBox="0 0 1000 180" data-wordmark>
          <text x="500" y="160" textAnchor="middle" textLength="996" lengthAdjust="spacingAndGlyphs">
            {SITE.brand.toLocaleUpperCase('tr')}
          </text>
        </svg>
      </div>

      <p className={styles.copyright}>{t('footer.copyright', { year: CURRENT_YEAR, brand: SITE.brand })}</p>
    </footer>
  );
}
