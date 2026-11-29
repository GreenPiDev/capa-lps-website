import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { addCurrent, scrubCurrent } from '../../animations/current';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import { Button } from '../../components/ui/Button';
import { CurrentRail } from '../../components/ui/CurrentRail';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './AssessmentCta.module.css';

/**
 * Risk ön değerlendirmesine yönlendiren şerit.
 * `linked`: sayfa boyunca inen iletken kartın çevresini dolaşır (ana sayfa).
 */
export function AssessmentCta({ linked = false }: { linked?: boolean }) {
  const { t } = useTranslation('risk');
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, () => {
        const cancelReveal = revealOnScroll();
        if (!linked) return cancelReveal;

        const root = rootRef.current!;
        const q = gsap.utils.selector(root);
        const [trunk] = q('[data-current="trunk"]');
        const [tap] = q('[data-current="tap"]');
        const cancelTrunk = scrubCurrent(trunk, { trigger: root });

        // Akım karta ayrılır ve çevresinde koruma çerçevesini çizer.
        const frame = gsap.timeline({
          scrollTrigger: { trigger: q('[data-card]'), start: 'top 70%', end: 'bottom 55%', scrub: true },
        });
        const cancelTap = addCurrent(frame, tap, { duration: 0.1 });
        frame.fromTo(q('[data-frame]'), { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, ease: 'none', duration: 1 });

        return () => {
          cancelReveal();
          cancelTrunk();
          cancelTap();
        };
      });
    },
    { scope: rootRef, dependencies: [linked] },
  );

  return (
    <section ref={rootRef} className={styles.section} aria-labelledby="assessment-cta">
      {linked && <CurrentRail axis="down" className={styles.trunk} name="trunk" />}
      <div className={styles.card} data-reveal data-card>
        {linked && (
          <>
            <CurrentRail axis="right" className={styles.tap} name="tap" />
            <svg className={styles.frame} aria-hidden="true">
              <rect width="100%" height="100%" rx="20" pathLength={1} data-frame />
            </svg>
          </>
        )}
        <div>
          <h2 id="assessment-cta" className={styles.title}>
            {t('cta.title')}
          </h2>
          <p className={styles.text}>{t('cta.text')}</p>
        </div>
        <Button to={ROUTES.assessment[locale]}>
          {t('cta.action')}
        </Button>
      </div>
    </section>
  );
}
