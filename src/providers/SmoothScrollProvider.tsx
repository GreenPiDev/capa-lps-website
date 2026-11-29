import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { gsap, MEDIA, ScrollTrigger } from '../animations/gsap';
import { SmoothScrollContext } from '../hooks/useSmoothScroll';

export function SmoothScrollProvider({ routeId, children }: { routeId: string; children: ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null);
  const previousRouteRef = useRef(routeId);

  useEffect(() => {
    const mm = gsap.matchMedia();

    // Dokunmatik cihazlarda Lenis varsayılan olarak doğal kaydırmaya dokunmaz.
    mm.add(MEDIA.motion, () => {
      const lenis = new Lenis({ autoRaf: false });
      lenisRef.current = lenis;
      if (document.documentElement.dataset.scrollLocked) lenis.stop();
      lenis.on('scroll', ScrollTrigger.update);

      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);

      return () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
        lenisRef.current = null;
      };
    });

    return () => mm.revert();
  }, []);

  // Dil değişiminde konum korunur, yalnızca gerçek sayfa değişiminde başa dönülür.
  useLayoutEffect(() => {
    ScrollTrigger.clearScrollMemory('manual');
    if (previousRouteRef.current === routeId) return;
    previousRouteRef.current = routeId;

    if (lenisRef.current) lenisRef.current.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
    ScrollTrigger.refresh();
  }, [routeId]);

  return <SmoothScrollContext value={lenisRef}>{children}</SmoothScrollContext>;
}
