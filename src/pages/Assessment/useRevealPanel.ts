import { type RefObject, useCallback } from 'react';
import { ScrollTrigger } from '../../animations/gsap';
import { useSmoothScroll } from '../../hooks/useSmoothScroll';

/**
 * Form veya sonuç değişince görünümü başına getirir: öğe ilk ekrana sığıyorsa sayfanın en üstüne,
 * sığmıyorsa öğenin başına kaydırır.
 */
export function useRevealPanel(ref: RefObject<HTMLElement | null>): () => void {
  const lenisRef = useSmoothScroll();

  return useCallback(() => {
    const element = ref.current;
    if (!element) return;
    ScrollTrigger.refresh();

    const { top, bottom } = element.getBoundingClientRect();
    const margin = parseFloat(getComputedStyle(element).scrollMarginTop) || 0;
    const fitsFirstScreen = bottom + window.scrollY <= window.innerHeight;
    const target = fitsFirstScreen ? 0 : Math.max(0, top + window.scrollY - margin);

    const lenis = lenisRef.current;
    if (lenis) {
      // Adım değişince sayfa yüksekliği de değişir; sınır eski kalmasın.
      lenis.resize();
      lenis.scrollTo(target);
    } else {
      window.scrollTo(0, target);
    }
  }, [ref, lenisRef]);
}
