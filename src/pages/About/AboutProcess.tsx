import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { scrubCurrent } from '../../animations/current';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { CurrentRail } from '../../components/ui/CurrentRail';
import { PROCESS_STEPS } from '../../content/services';
import styles from './AboutProcess.module.css';

/** `AboutProcess.module.css` içindeki yatay düzen eşiğiyle aynıdır. */
const WIDE = '(min-width: 1000px)';

/** Sürecin tek bakışta görülen özeti: geniş ekranda yatay, dar ekranda dikey iletken üzerinde beş adım. */
export function AboutProcess() {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add({ wide: WIDE, motion: MEDIA.motion }, (context) => {
        const { wide, motion } = context.conditions as Record<'wide' | 'motion', boolean>;
        if (!motion) return;

        const q = gsap.utils.selector(rootRef);
        const [flow] = q('[data-flow]');
        const [rail] = q(`[data-current="${wide ? 'across' : 'down'}"]`);
        return scrubCurrent(rail, { trigger: flow, ...(wide && { start: 'top 85%', end: 'top 40%' }) });
      });
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className={styles.process} aria-labelledby="about-process">
      <h2 id="about-process" className={styles.title} data-reveal>
        {t('home.process.title')}
      </h2>
      <div className={styles.flow} data-flow>
        <CurrentRail axis="down" className={styles.down} name="down" />
        <CurrentRail axis="right" className={styles.across} name="across" />
        <ol className={styles.steps}>
          {PROCESS_STEPS.map(({ id }, index) => (
            <li key={id} className={styles.step} data-reveal>
              <span className={styles.number} aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3 className={styles.stepTitle}>{t(`home.process.steps.${id}.title`)}</h3>
              <p className={styles.stepText}>{t(`home.process.steps.${id}.text`)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
