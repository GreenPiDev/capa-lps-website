import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import { Picture } from '../../components/ui/Picture';
import { IMAGES } from '../../content/images';
import { AboutProcess } from './AboutProcess';
import { AboutScope } from './AboutScope';
import styles from './AboutPage.module.css';

const FACTS = ['iec', 'tsen', 'spd'] as const;

export function AboutPage() {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, revealOnScroll);
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef}>
      <PageHero title={t('pages.about.title')} lead={t('pages.about.lead')} compact />

      <section className={styles.intro}>
        <div className={styles.story}>
          <div className={styles.copy} data-reveal>
            <p className={styles.statement}>{t('about.statement')}</p>
            <p className={styles.body}>{t('about.body')}</p>
          </div>
          <div className={styles.frame} data-reveal>
            <Picture
              className={styles.image}
              image={IMAGES.report}
              alt=""
              sizes="(min-width: 900px) 45vw, 100vw"
              loading="eager"
            />
          </div>
        </div>

        <dl className={styles.facts} data-reveal>
          {FACTS.map((fact) => (
            <div key={fact} className={styles.fact}>
              <dt>{t(`about.facts.${fact}.value`)}</dt>
              <dd>{t(`about.facts.${fact}.label`)}</dd>
            </div>
          ))}
        </dl>
      </section>

      <AboutProcess />
      <AboutScope />
    </div>
  );
}
