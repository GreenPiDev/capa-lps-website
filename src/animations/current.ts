import { gsap } from './gsap';

/** Süreç bölümünün yatay aktığı ekranlar. `Process.module.css` ve `Services.module.css` ile aynıdır. */
export const PROCESS_HORIZONTAL = '(min-width: 900px) and (min-height: 600px)';

interface Options {
  /** Zaman çizelgesindeki süre; parçaların birbirine oranını belirler. */
  duration?: number;
  /** Akım parçanın sonuna vardığında ucu görünür kalsın. */
  keepHead?: boolean;
}

/**
 * `CurrentRail` parçasını verilen zaman çizelgesine ekler: iletken dolar, ucu birlikte ilerler.
 * `useGSAP` içinde çağrılır, dönen fonksiyon temizlik içindir.
 */
export function addCurrent(
  timeline: gsap.core.Timeline,
  rail: Element,
  { duration = 1, keepHead = false }: Options = {},
): () => void {
  const axis = rail.getAttribute('data-axis');
  const scale = axis === 'down' ? 'scaleY' : 'scaleX';
  const percent = axis === 'down' ? 'yPercent' : 'xPercent';
  const position = timeline.duration();

  timeline
    .fromTo(
      rail.querySelector('[data-current-fill]'),
      { [scale]: 0 },
      {
        [scale]: 1,
        duration,
        ease: 'none',
        onUpdate() {
          const progress = (this as unknown as gsap.core.Tween).progress();
          rail.toggleAttribute('data-active', progress > 0 && (keepHead || progress < 1));
        },
      },
      position,
    )
    .fromTo(
      rail.querySelector('[data-current-runner]'),
      { [percent]: axis === 'left' ? 100 : -100 },
      { [percent]: 0, duration, ease: 'none' },
      position,
    );

  return () => rail.removeAttribute('data-active');
}

/**
 * Tek bir parçayı kendi kaydırma aralığına bağlar. Akımın ucu ekranın %70 hizasında ilerlediği için
 * varsayılan aralıkla art arda gelen bölümlerin parçaları kesintisiz birleşir.
 */
export function scrubCurrent(rail: Element, scrollTrigger: ScrollTrigger.Vars): () => void {
  const timeline = gsap.timeline({
    scrollTrigger: { start: 'top 70%', end: 'bottom 70%', scrub: true, ...scrollTrigger },
  });
  return addCurrent(timeline, rail);
}
