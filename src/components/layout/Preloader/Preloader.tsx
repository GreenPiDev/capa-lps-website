import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { gsap, MEDIA, MOTION, useGSAP } from '../../../animations/gsap';
import { revealPage } from '../../../animations/pageGate';
import { SITE } from '../../../content/site';
import { useScrollLock } from '../../../hooks/useSmoothScroll';
import { BOLT_PATH } from '../../ui/boltPath';
import styles from './Preloader.module.css';

// Yavaş bağlantıda yükleme ekranı en fazla bu kadar bekler.
const MAX_WAIT_MS = 4000;

function whenAssetsReady(): Promise<unknown> {
  const logo = new Image();
  logo.src = SITE.logo.src;
  const assets = Promise.allSettled([document.fonts.ready, logo.decode()]);
  const timeout = new Promise((resolve) => window.setTimeout(resolve, MAX_WAIT_MS));
  return Promise.race([assets, timeout]);
}

/** Site ilk açılırken 0'dan 100'e sayan yükleme ekranı. Sayfa geçişlerinde tekrar görünmez. */
export function Preloader() {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);
  const [isDone, setIsDone] = useState(false);

  useScrollLock(!isDone);

  useGSAP(
    (_context, contextSafe) => {
      const root = rootRef.current;
      if (!root || !contextSafe) return;

      const q = gsap.utils.selector(root);
      const [count] = q('[data-count]');
      const reduced = window.matchMedia(MEDIA.reduced).matches;
      const progress = { value: 0 };
      let cancelled = false;

      const render = () => {
        const value = Math.round(progress.value);
        count.textContent = String(value);
        root.style.setProperty('--progress', String(progress.value / 100));
        root.setAttribute('aria-valuenow', String(value));
      };

      const exit = contextSafe(() => {
        if (reduced) {
          revealPage();
          gsap.to(root, { autoAlpha: 0, duration: MOTION.fast, onComplete: () => setIsDone(true) });
          return;
        }

        gsap
          .timeline({ onComplete: () => setIsDone(true) })
          .to(q('[data-flash]'), { opacity: 0.9, duration: 0.06, ease: 'none' })
          .to(q('[data-flash]'), { opacity: 0, duration: 0.35, ease: 'power2.out' })
          .to(q('[data-content]'), { yPercent: -12, autoAlpha: 0, duration: 0.45, ease: 'power3.in' }, 0.15)
          .to(q('[data-panel]'), { yPercent: -100, duration: MOTION.curtain, ease: MOTION.curtainEase }, 0.45)
          .to(q('[data-accent]'), { yPercent: -100, duration: MOTION.curtain, ease: MOTION.curtainEase }, 0.55)
          .call(revealPage, undefined, 0.9);
      });

      const finish = contextSafe(() => {
        gsap.to(progress, {
          value: 100,
          duration: reduced ? 0 : 0.5,
          ease: 'power2.out',
          overwrite: true,
          onUpdate: render,
          onComplete: () => {
            render();
            exit();
          },
        });
      });

      // Sayaç varlıklar hazır olana kadar 90'a ilerler, sonra 100'e tamamlanır.
      const climb = gsap.to(progress, {
        value: 90,
        duration: reduced ? 0 : 1.5,
        ease: 'power2.inOut',
        onUpdate: render,
      });

      void Promise.all([whenAssetsReady(), climb.then()]).then(() => {
        if (!cancelled) finish();
      });

      return () => {
        cancelled = true;
      };
    },
    { scope: rootRef },
  );

  if (isDone) return null;

  return (
    <div
      ref={rootRef}
      className={styles.preloader}
      role="progressbar"
      aria-label={t('a11y.loading')}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
    >
      <div className={styles.accent} data-accent />
      <div className={styles.panel} data-panel>
        <div className={styles.flash} data-flash />
        <div className={styles.content} data-content aria-hidden="true">
          <img className={styles.logo} {...SITE.logo} alt="" />

          {/* Yıldırım, ilerleme oranında alttan yukarı dolar. */}
          <svg className={styles.bolt} viewBox="0 0 600 1000">
            <path className={styles.boltOutline} d={BOLT_PATH} />
            <path className={styles.boltFill} d={BOLT_PATH} />
          </svg>

          <div className={styles.status}>
            <p className={styles.caption}>{t('preloader.caption')}</p>
            <p className={styles.count} data-count>
              0
            </p>
          </div>
          <span className={styles.bar} />
        </div>
      </div>
    </div>
  );
}
