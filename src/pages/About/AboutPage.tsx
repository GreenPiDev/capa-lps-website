import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { parallaxImages, revealOnScroll } from '../../animations/reveal';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { Picture } from '../../components/ui/Picture';
import { ScrubText } from '../../components/ui/ScrubText';
import { IMAGES } from '../../content/images';
import { Closing } from '../../sections/Closing/Closing';
import { Process } from '../../sections/Process/Process';
import styles from './AboutPage.module.css';

const SCOPE = ['external', 'internal', 'control'] as const;

export function AboutPage() {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, () => {
        parallaxImages();
      });
    },
    { scope: rootRef },
  );

  return (
    <>
      <div ref={rootRef}>
        <PageHero
          eyebrow={t('pages.about.eyebrow')}
          title={t('pages.about.title')}
          lead={t('pages.about.lead')}
        />

        <section className={styles.statement} aria-label={t('pages.about.eyebrow')}>
          <ScrubText className={styles.text} text={t('about.statement')} />
        </section>

        <div className={styles.banner}>
          <Picture
            className={styles.bannerImage}
            image={IMAGES.risk}
            alt={t('services.risk.imageAlt')}
            sizes="100vw"
            data-parallax-image
          />
        </div>
      </div>

      <Process />
      <AboutScope />
      <Closing />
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
      <p className={eyebrow.onLight}>{t('about.scope.eyebrow')}</p>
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
