import { type ReactNode, useRef } from 'react';
import { gsap, MEDIA, MOTION, SplitText, useGSAP } from '../../../animations/gsap';
import { isPageCovered, onPageReveal } from '../../../animations/pageGate';
import { BackdropImage } from '../../ui/BackdropImage';
import { LightningArt } from '../../ui/LightningArt';
import styles from './PageHero.module.css';

interface PageHeroProps {
  title: string;
  lead: string;
  /** Giriş metninin altında kısa uyarı. */
  note?: string;
  /** Metnin altındaki ana içerik; verilirse bölüm ortalanmış tek sütun olur. */
  children?: ReactNode;
  /** Ortalanmış düzende içerik geniş ekranlara yayılır, yazılar ekranla birlikte büyür. */
  wide?: boolean;
  /** Kısa giriş: asıl içerik (ör. yazı listesi) ilk ekranda görünsün diye alçak tutulur. */
  compact?: boolean;
}

/** İç sayfaların ortak girişi: satır satır açılan başlık ve yıldırımlı, kaydırdıkça ayrışan arka plan. */
export function PageHero({ title, lead, note, children, wide = false, compact = false }: PageHeroProps) {
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MEDIA.motion, () => {
        const cancels: Array<() => void> = [];

        const fade = gsap.from('[data-fade]', {
          autoAlpha: 0,
          y: 28,
          duration: MOTION.slow,
          ease: MOTION.ease,
          stagger: MOTION.stagger,
          delay: 0.15,
          paused: true,
        });
        cancels.push(onPageReveal(() => fade.play()));

        if (titleRef.current) {
          SplitText.create(titleRef.current, {
            type: 'lines',
            mask: 'lines',
            linesClass: styles.line,
            autoSplit: true,
            onSplit: (self) => {
              const tween = gsap.from(self.lines, {
                yPercent: 110,
                duration: MOTION.slow,
                ease: MOTION.ease,
                stagger: 0.1,
                paused: isPageCovered(),
              });
              cancels.push(onPageReveal(() => tween.play()));
              return tween;
            },
          });
        }

        // Yıldırım yukarıdan iner, bir kez daha parlayıp sakin hâline döner.
        const strike = gsap
          .timeline({ delay: 0.35, paused: true })
          .fromTo(
            '[data-lightning]',
            { autoAlpha: 0, clipPath: 'inset(0% -50% 100% -50%)' },
            { autoAlpha: 1, clipPath: 'inset(0% -50% 0% -50%)', duration: 0.45, ease: 'power2.in' },
          )
          .to('[data-lightning]', { opacity: 0.35, duration: 0.12 })
          .to('[data-lightning]', { opacity: 1, duration: 0.08 })
          .to('[data-lightning]', { opacity: 0.78, duration: 1.4, ease: 'power2.out' });
        cancels.push(onPageReveal(() => strike.play()));

        // Paralaks: arka plan içerikten yavaş hareket eder.
        gsap.to('[data-parallax]', {
          yPercent: 28,
          ease: 'none',
          scrollTrigger: { trigger: rootRef.current, start: 'top top', end: 'bottom top', scrub: true },
        });

        return () => cancels.forEach((cancel) => cancel());
      });
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      className={[styles.hero, children && styles.centered, wide && styles.wide, compact && styles.compact]
        .filter(Boolean)
        .join(' ')}
      aria-labelledby="page-title"
    >
      <BackdropImage />
      <div className={styles.backdrop} data-parallax aria-hidden="true">
        <LightningArt className={styles.lightning} />
      </div>
      <div className={styles.intro}>
        <h1 ref={titleRef} id="page-title" className={styles.title}>
          {title}
        </h1>
        <p className={styles.lead} data-fade>
          {lead}
        </p>
        {note && (
          <p className={styles.note} data-fade>
            {note}
          </p>
        )}
      </div>
      {children && <div className={styles.body}>{children}</div>}
    </section>
  );
}
