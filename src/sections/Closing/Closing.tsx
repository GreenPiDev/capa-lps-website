import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll, revealTitle } from '../../animations/reveal';
import { BOLT_PATH } from '../../components/ui/boltPath';
import button from '../../components/ui/Button.module.css';
import { CONTACT } from '../../content/contact';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './Closing.module.css';

/** Sayfanın sonundaki iletişim çağrısı. */
export function Closing({ text }: { text?: string }) {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, () => {
        // Yıldırım konturu kaydırdıkça çizilir.
        gsap.fromTo(
          '[data-bolt]',
          { strokeDasharray: 1, strokeDashoffset: 1 },
          {
            strokeDashoffset: 0,
            ease: 'none',
            scrollTrigger: { trigger: rootRef.current, start: 'top 80%', end: 'center center', scrub: true },
          },
        );
        const cancelTitle = revealTitle(titleRef.current!, styles.line);
        const cancelReveal = revealOnScroll();
        return () => {
          cancelTitle();
          cancelReveal();
        };
      });
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className={styles.closing} aria-labelledby="closing-title">
      <svg className={styles.bolt} viewBox="0 0 600 1000" aria-hidden="true">
        <path d={BOLT_PATH} pathLength={1} data-bolt />
      </svg>
      <h2 ref={titleRef} id="closing-title" className={styles.title}>
        {t('home.closing.title')}
      </h2>
      <p className={styles.text} data-reveal>
        {text ?? t('home.closing.text')}
      </p>
      <div className={styles.actions} data-reveal>
        <Link className={button.primary} to={ROUTES.contact[locale]}>
          {t('home.closing.action')}
        </Link>
        <a className={button.ghost} href={CONTACT.phone.href}>
          {CONTACT.phone.display}
        </a>
      </div>
    </section>
  );
}
