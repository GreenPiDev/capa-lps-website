import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { Picture } from '../../components/ui/Picture';
import { PROCESS_STEPS } from '../../content/services';
import styles from './Process.module.css';

// Yatay moda yalnızca yeterince geniş ve yüksek ekranlarda geçilir. Aksi hâlde adımlar alt alta durur.
const HORIZONTAL = '(min-width: 900px) and (min-height: 600px)';

/** Süreç adımları: geniş ekranda sayfa sabitlenip yatay akar, mobilde dikey zaman çizelgesidir. */
export function Process() {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        { horizontal: `${HORIZONTAL} and ${MEDIA.motion}`, motion: MEDIA.motion },
        (context) => {
          const { horizontal, motion } = context.conditions as Record<'horizontal' | 'motion', boolean>;
          if (!motion) return;

          const root = rootRef.current!;
          const q = gsap.utils.selector(root);
          const [pin] = q('[data-pin]');
          const [track] = q('[data-track]');
          const line = q('[data-line]');

          if (!horizontal) {
            // Dikey düzende akım çizgisi kaydırdıkça aşağı iner.
            gsap.fromTo(
              line,
              { scaleY: 0 },
              {
                scaleY: 1,
                ease: 'none',
                scrollTrigger: { trigger: track, start: 'top 70%', end: 'bottom 70%', scrub: true },
              },
            );
            return revealOnScroll();
          }

          root.dataset.horizontal = 'true';
          const distance = () => Math.max(0, track.scrollWidth - track.parentElement!.clientWidth);

          gsap
            .timeline({
              scrollTrigger: {
                trigger: pin,
                start: 'top top',
                end: () => `+=${distance()}`,
                pin: true,
                scrub: true,
                invalidateOnRefresh: true,
                // Sabitlenen alan sayfayı uzattığı için sonraki tetikleyicilerden önce hesaplanır.
                refreshPriority: 1,
              },
            })
            .to(track, { x: () => -distance(), ease: 'none' }, 0)
            .fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: 'none' }, 0);

          return () => {
            delete root.dataset.horizontal;
          };
        },
      );
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className={styles.process} aria-labelledby="process-title">
      <div className={styles.pin} data-pin>
        <header className={styles.head}>
          <p className={eyebrow.eyebrow}>{t('home.process.eyebrow')}</p>
          <h2 id="process-title" className={styles.title}>
            {t('home.process.title')}
          </h2>
        </header>

        <div className={styles.viewport}>
          <ol className={styles.track} data-track>
            {PROCESS_STEPS.map(({ id, image }, index) => (
              <li key={id} className={styles.step} data-reveal>
                <div className={styles.frame}>
                  <Picture
                    className={styles.image}
                    image={image}
                    alt=""
                    sizes="(min-width: 900px) 720px, 100vw"
                  />
                </div>
                <div className={styles.body}>
                  <span className={styles.number} aria-hidden="true">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h3 className={styles.stepTitle}>{t(`home.process.steps.${id}.title`)}</h3>
                    <p className={styles.stepText}>{t(`home.process.steps.${id}.text`)}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <span className={styles.line} data-line aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
