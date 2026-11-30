import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { type BlockerFunction, useBlocker } from 'react-router';
import { gsap, MEDIA, MOTION, useGSAP } from '../../../animations/gsap';
import { coverPage, revealPage } from '../../../animations/pageGate';
import {
  getPostSlug,
  getRouteId,
  getRouteKey,
  getSection,
  isProductKey,
  isServiceId,
} from '../../../content/navigation';
import { SITE } from '../../../content/site';
import { getLocaleFromPathname } from '../../../i18n/locale';
import styles from './PageTransition.module.css';

type Phase = 'idle' | 'entering' | 'covered' | 'leaving';

// Dil veya ürün sekmesi değişiminde sayfa aynı kaldığı için perde çalışmaz.
const isPageChange: BlockerFunction = ({ currentLocation, nextLocation }) => {
  const current = getRouteId(currentLocation.pathname);
  const next = getRouteId(nextLocation.pathname);
  const isTabChange =
    isProductKey(getRouteKey(currentLocation.pathname)) && isProductKey(getRouteKey(nextLocation.pathname));
  return current !== next && !isTabChange;
};

/**
 * Sayfa değişimini perde ekranı kaplayana kadar bekletir, yeni sayfa perdenin arkasında açılır.
 * Linkler ve tarayıcının geri/ileri tuşları aynı yoldan geçer.
 */
export function PageTransition() {
  const { i18n } = useTranslation();
  const blocker = useBlocker(isPageChange);
  const blockerRef = useRef(blocker);
  const syncRef = useRef<(() => void) | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const [targetPathname, setTargetPathname] = useState('/');

  // Perde kalkarken blocker boşa düşer, hedef sayfa bilgisi burada saklanır.
  if (blocker.state === 'blocked' && blocker.location.pathname !== targetPathname) {
    setTargetPathname(blocker.location.pathname);
  }

  useGSAP(
    (_context, contextSafe) => {
      const root = rootRef.current;
      if (!root || !contextSafe) return;

      const panels = gsap.utils.toArray<HTMLElement>('[data-panel]');
      const label = '[data-label]';
      const line = '[data-line]';
      let phase: Phase = 'idle';
      const isReduced = () => window.matchMedia(MEDIA.reduced).matches;

      const handleCovered = () => {
        phase = 'covered';
        sync();
      };

      const handleLeft = () => {
        gsap.set(root, { autoAlpha: 0 });
        phase = 'idle';
        sync();
      };

      const enter = () => {
        phase = 'entering';
        coverPage();

        if (isReduced()) {
          gsap.set([...panels, label], { yPercent: 0 });
          gsap.to(root, { autoAlpha: 1, duration: MOTION.fast, ease: 'none', onComplete: handleCovered });
          return;
        }

        gsap
          .timeline({ defaults: { ease: MOTION.curtainEase, duration: MOTION.transition }, onComplete: handleCovered })
          .set(root, { autoAlpha: 1 })
          .fromTo(panels, { yPercent: 100 }, { yPercent: 0, stagger: MOTION.transitionStagger }, 0)
          .fromTo(label, { yPercent: 110 }, { yPercent: 0, ease: MOTION.ease, duration: MOTION.transitionText }, 0.32)
          .fromTo(line, { scaleX: 0 }, { scaleX: 1, ease: MOTION.ease, duration: MOTION.transitionText }, 0.32);
      };

      const leave = () => {
        phase = 'leaving';

        if (isReduced()) {
          revealPage();
          gsap.to(root, { autoAlpha: 0, duration: MOTION.fast, ease: 'none', onComplete: handleLeft });
          return;
        }

        gsap
          .timeline({
            delay: MOTION.transitionHold,
            defaults: { ease: MOTION.curtainEase, duration: MOTION.transition },
            onComplete: handleLeft,
          })
          .to(label, { yPercent: -110, duration: 0.3, ease: 'power3.in' }, 0)
          // Önde duran panel önce kalkar.
          .to([...panels].reverse(), { yPercent: -100, stagger: MOTION.transitionStagger }, 0.08)
          .call(revealPage, undefined, 0.4);
      };

      // Animasyon sürerken gelen yeni bir gezinmede en son hedefe gidilir.
      const sync = contextSafe(() => {
        const current = blockerRef.current;

        if (phase === 'idle' && current.state === 'blocked') enter();
        else if (phase === 'covered' && current.state === 'blocked') current.proceed();
        else if (phase === 'covered' && current.state === 'unblocked') leave();
      });

      syncRef.current = sync;
      return () => {
        syncRef.current = null;
      };
    },
    { scope: rootRef },
  );

  useEffect(() => {
    blockerRef.current = blocker;
    syncRef.current?.();
  }, [blocker]);

  const locale = getLocaleFromPathname(targetPathname);
  const routeKey = getRouteKey(targetPathname);
  const t = i18n.getFixedT(locale);
  let label: string = SITE.brand;
  if (isServiceId(routeKey)) label = t(`services.${routeKey}.title`);
  else if (getPostSlug(targetPathname)) label = t('nav.items.blog');
  else {
    const section = getSection(routeKey);
    if (section && section !== 'home') label = t(`nav.items.${section}`);
  }

  return (
    <div ref={rootRef} className={styles.curtain} aria-hidden="true">
      <div className={styles.accentPanel} data-panel />
      <div className={styles.panel} data-panel>
        <div className={styles.mask}>
          <span className={styles.label} data-label>
            {routeKey === 'home' ? <img className={styles.logo} {...SITE.logo} alt="" /> : label}
          </span>
        </div>
        <span className={styles.line} data-line />
      </div>
    </div>
  );
}
