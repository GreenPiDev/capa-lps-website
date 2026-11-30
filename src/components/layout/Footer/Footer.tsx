import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { addCurrent } from '../../../animations/current';
import { gsap, MEDIA, useGSAP } from '../../../animations/gsap';
import { Button } from '../../ui/Button';
import { CONTACT } from '../../../content/contact';
import { getRouteKey, NAV_KEYS, ROUTES } from '../../../content/navigation';
import { SITE } from '../../../content/site';
import { getLocaleFromPathname } from '../../../i18n/locale';
import { Earthing } from './Earthing';
import styles from './Footer.module.css';

const CURRENT_YEAR = new Date().getFullYear();

/**
 * Alt bilgi ve iletişim çağrısı tek bölümdür.
 * Ana sayfada, sayfa boyunca inen iletken burada toprağa varır.
 */
export function Footer() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const locale = getLocaleFromPathname(pathname);
  const routeKey = getRouteKey(pathname);
  const linked = routeKey === 'home';
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      if (!linked) return;
      gsap.matchMedia().add(MEDIA.motion, () => {
        const q = gsap.utils.selector(rootRef);
        const [trunk] = q('[data-current="trunk"]');
        const [across] = q('[data-current="across"]');
        const [drop] = q('[data-current="drop"]');
        const [ground] = q('[data-earthing]');
        // Sayfanın en altında akım son noktaya varır: aralık ekran yüksekliği ne olursa olsun `max`'ta biter.
        const earth = gsap.timeline({
          scrollTrigger: { trigger: ground, start: 'clamp(top 90%)', end: 'max', scrub: true },
        });
        const cancels = [
          addCurrent(earth, trunk, { duration: 0.1 }),
          addCurrent(earth, across),
          addCurrent(earth, drop, { duration: 0.25 }),
        ];
        earth
          .fromTo(q('[data-rod]'), { scaleY: 0, svgOrigin: '200 0' }, { scaleY: 1, ease: 'none', duration: 0.3 })
          .fromTo(
            q('[data-ring]'),
            { scale: 0.2, autoAlpha: 0, svgOrigin: '200 0' },
            { scale: 1, autoAlpha: 1, ease: 'none', duration: 0.6, stagger: 0.15 },
          );

        return () => cancels.forEach((cancel) => cancel());
      });
    },
    // Sayfa veya dil değişince yükseklik değiştiği için tetikleyiciler yeniden kurulur.
    { scope: rootRef, dependencies: [pathname, t], revertOnUpdate: true },
  );

  return (
    <footer ref={rootRef} className={styles.footer} data-linked={linked || undefined}>
      {linked && <Earthing />}
      <div className={styles.grid}>
        <div className={styles.brand}>
          <img {...SITE.logo} alt={t('logoAlt', { brand: SITE.brand })} loading="lazy" />
          {routeKey !== 'contact' && (
            <>
              <h2 className={styles.title}>{t('footer.ctaTitle')}</h2>
              <Button to={ROUTES.contact[locale]}>
                {t('footer.ctaAction')}
              </Button>
            </>
          )}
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

      <div className={styles.bottom}>
        <p>{t('footer.copyright', { year: CURRENT_YEAR, brand: SITE.brand })}</p>
        <a className={styles.developer} href={SITE.developer.url} target="_blank" rel="noopener">
          <span className={styles.mark} aria-hidden="true">
            <svg viewBox="0 0 24 24">
              <path d="M7 7l-5 5 5 5M17 7l5 5-5 5M14 4l-4 16" />
            </svg>
          </span>
          <span className={styles.creditName}>
            {SITE.developer.name}
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M3 9l6-6M4 3h5v5" />
            </svg>
          </span>
        </a>
      </div>
    </footer>
  );
}
