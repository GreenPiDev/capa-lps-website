import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import { Process } from '../../sections/Process/Process';
import styles from './AboutPage.module.css';

const SCOPE = ['external', 'internal', 'control'] as const;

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
    <>
      <div ref={rootRef}>
        <PageHero title={t('pages.about.title')} lead={t('pages.about.lead')} compact />

        <section className={styles.statement}>
          <p className={styles.text} data-reveal>
            {t('about.statement')}
          </p>
        </section>
      </div>

      <Process />
      <AboutScope />
    </>
  );
}

function AboutScope() {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, revealOnScroll);
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className={styles.scope} aria-labelledby="about-scope">
      <h2 id="about-scope" className={styles.title} data-reveal>
        {t('about.scope.title')}
      </h2>
      <ul className={styles.list}>
        {SCOPE.map((item) => (
          <li key={item} className={styles.item} data-reveal>
            <h3>{t(`about.scope.items.${item}.title`)}</h3>
            <p>{t(`about.scope.items.${item}.text`)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
