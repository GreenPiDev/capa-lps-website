import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import button from '../../components/ui/Button.module.css';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { ScrubText } from '../../components/ui/ScrubText';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './Intro.module.css';

const STRIP_ITEMS = ['iec', 'ts', 'risk', 'earthing', 'spd'] as const;
// Şerit ekranı her genişlikte doldursun diye liste tekrarlanır.
const STRIP_COPIES = [0, 1, 2];

/** Standart şeridi ve kaydırdıkça aydınlanan tanıtım metni. */
export function Intro() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, () => {
        // Şerit, kaydırma yönüne bağlı olarak yatayda akar.
        gsap.fromTo(
          '[data-strip]',
          { xPercent: 0 },
          {
            xPercent: -33.333,
            ease: 'none',
            scrollTrigger: { trigger: '[data-strip]', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
          },
        );
      });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef}>
      <div className={styles.strip} aria-hidden="true">
        <div className={styles.track} data-strip>
          {STRIP_COPIES.map((copy) => (
            <ul key={copy} className={styles.group}>
              {STRIP_ITEMS.map((item) => (
                <li key={item}>{t(`home.strip.${item}`)}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <section className={styles.intro} aria-labelledby="intro-title">
        <h2 id="intro-title" className={eyebrow.eyebrow}>
          {t('home.intro.eyebrow')}
        </h2>
        <ScrubText className={styles.text} text={t('home.intro.text')} />
        <Link className={button.ghost} to={ROUTES.about[locale]}>
          {t('home.intro.action')}
        </Link>
      </section>
    </div>
  );
}
