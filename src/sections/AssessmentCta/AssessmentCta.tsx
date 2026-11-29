import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import button from '../../components/ui/Button.module.css';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './AssessmentCta.module.css';

/** Risk ön değerlendirmesine yönlendiren şerit. */
export function AssessmentCta() {
  const { t } = useTranslation('risk');
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, revealOnScroll);
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className={styles.section} aria-labelledby="assessment-cta">
      <div className={styles.card} data-reveal>
        <div>
          <p className={eyebrow.eyebrow}>{t('cta.eyebrow')}</p>
          <h2 id="assessment-cta" className={styles.title}>
            {t('cta.title')}
          </h2>
          <p className={styles.text}>{t('cta.text')}</p>
        </div>
        <Link className={button.primary} to={ROUTES.assessment[locale]}>
          {t('cta.action')}
        </Link>
      </div>
    </section>
  );
}
