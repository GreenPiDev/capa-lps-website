import { gsap, MOTION, ScrollTrigger, SplitText } from './gsap';
import { onPageReveal } from './pageGate';

/**
 * Kapsamdaki `data-reveal` öğeleri ekrana girerken aşağıdan yerine oturur.
 * `useGSAP` içinde çağrılır, dönen fonksiyon temizlik için geri döndürülür.
 */
export function revealOnScroll(): () => void {
  const cancels = gsap.utils.toArray<HTMLElement>('[data-reveal]').map((element) => {
    const tween = gsap.from(element, {
      y: 48,
      autoAlpha: 0,
      duration: MOTION.slow,
      ease: MOTION.ease,
      paused: true,
    });
    let cancel: () => void = () => undefined;
    ScrollTrigger.create({
      trigger: element,
      start: 'top 92%',
      once: true,
      onEnter: () => {
        cancel = onPageReveal(() => tween.play());
      },
    });
    return () => cancel();
  });

  return () => cancels.forEach((cancel) => cancel());
}

/**
 * Kapsamdaki `data-parallax-image` görselleri çerçevesinin içinde kaydırmadan yavaş hareket eder.
 * Görsel, boşluk açılmaması için CSS'te çerçeveden büyük tutulur. `useGSAP` içinde çağrılır.
 */
export function parallaxImages(): void {
  gsap.utils.toArray<HTMLElement>('[data-parallax-image]').forEach((image) => {
    gsap.fromTo(
      image,
      { yPercent: -6 },
      {
        yPercent: 6,
        ease: 'none',
        scrollTrigger: { trigger: image.parentElement, start: 'top bottom', end: 'bottom top', scrub: true },
      },
    );
  });
}

/** Başlık satırları maskesinden çıkar. `useGSAP` içinde çağrılır, dönen fonksiyon temizlik içindir. */
export function revealTitle(title: HTMLElement, lineClass: string): () => void {
  let cancel: () => void = () => undefined;
  SplitText.create(title, {
    type: 'lines',
    mask: 'lines',
    linesClass: lineClass,
    autoSplit: true,
    onSplit: (self) => {
      const tween = gsap.from(self.lines, {
        yPercent: 110,
        duration: MOTION.slow,
        ease: MOTION.ease,
        stagger: 0.1,
        paused: true,
      });
      ScrollTrigger.create({
        trigger: title,
        start: 'top 90%',
        once: true,
        onEnter: () => {
          cancel = onPageReveal(() => tween.play());
        },
      });
      return tween;
    },
  });
  return () => cancel();
}
