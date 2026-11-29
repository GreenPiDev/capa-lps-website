import { useRef } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { gsap, MEDIA, SplitText, useGSAP } from '../../animations/gsap';
import { isPageCovered, onPageReveal } from '../../animations/pageGate';
import button from '../../components/ui/Button.module.css';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { Picture } from '../../components/ui/Picture';
import { IMAGES } from '../../content/images';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './Hero.module.css';

const FACTS = ['standard', 'scope', 'spd'] as const;

export function Hero() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add({ motion: MEDIA.motion, finePointer: MEDIA.finePointer }, (context) => {
        const { motion, finePointer } = context.conditions as Record<'motion' | 'finePointer', boolean>;
        if (!motion) return;

        const q = gsap.utils.selector(rootRef);
        const cancels: Array<() => void> = [];

        // Giriş: görsel uzaktan yerine oturur, metinler sırayla gelir.
        const intro = gsap
          .timeline({ defaults: { ease: 'expo.out', duration: 1.4 }, paused: true })
          .from(q('[data-anim="image"]'), { autoAlpha: 0, scale: 1.2, duration: 2.4 }, 0)
          .from(q('[data-anim="fade"]'), { autoAlpha: 0, y: 28, stagger: 0.1 }, 0.5);
        cancels.push(onPageReveal(() => intro.play()));

        if (titleRef.current) {
          SplitText.create(titleRef.current, {
            type: 'lines',
            mask: 'lines',
            linesClass: styles.line,
            autoSplit: true,
            onSplit: (self) => {
              const tween = gsap.from(self.lines, {
                yPercent: 110,
                duration: 1.4,
                ease: 'expo.out',
                stagger: 0.1,
                delay: 0.2,
                paused: isPageCovered(),
              });
              cancels.push(onPageReveal(() => tween.play()));
              return tween;
            },
          });
        }

        // Aralıklı şimşek çakması: yalnızca opacity ile.
        gsap
          .timeline({ repeat: -1, repeatDelay: 5, delay: 3 })
          .to(q('[data-flash]'), { opacity: 1, duration: 0.05, ease: 'none' })
          .to(q('[data-flash]'), { opacity: 0.2, duration: 0.07, ease: 'none' })
          .to(q('[data-flash]'), { opacity: 0.8, duration: 0.05, ease: 'none' })
          .to(q('[data-flash]'), { opacity: 0, duration: 1.4, ease: 'power3.out' });

        // Paralaks: kaydırdıkça görsel yavaş, metin hızlı ayrılır.
        const scrub = { trigger: rootRef.current, start: 'top top', end: 'bottom top', scrub: true };
        gsap.to(q('[data-anim="media"]'), { yPercent: 22, ease: 'none', scrollTrigger: { ...scrub } });
        gsap.to(q('[data-anim="content"]'), { y: -80, autoAlpha: 0.2, ease: 'none', scrollTrigger: { ...scrub } });

        const cleanup = () => cancels.forEach((cancel) => cancel());
        if (!finePointer) return cleanup;

        // Fare ile hafif derinlik hissi.
        const [layer] = q('[data-depth]');
        const x = gsap.quickTo(layer, 'x', { duration: 1.2, ease: 'power3.out' });
        const y = gsap.quickTo(layer, 'y', { duration: 1.2, ease: 'power3.out' });
        const onPointerMove = (event: PointerEvent) => {
          x((event.clientX / window.innerWidth - 0.5) * -24);
          y((event.clientY / window.innerHeight - 0.5) * -16);
        };

        window.addEventListener('pointermove', onPointerMove);
        return () => {
          cleanup();
          window.removeEventListener('pointermove', onPointerMove);
        };
      });
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className={styles.hero} aria-labelledby="hero-title">
      <div className={styles.media} data-anim="media">
        <div className={styles.depth} data-depth>
          <div className={styles.frame} data-anim="image">
            <Picture
              className={styles.image}
              image={IMAGES.hero}
              alt={t('home.hero.imageAlt')}
              sizes="(min-width: 900px) 62vw, 100vw"
              loading="eager"
              fetchPriority="high"
            />
            <div className={styles.flash} data-flash />
          </div>
        </div>
      </div>

      <div className={styles.content} data-anim="content">
        <p className={eyebrow.eyebrow} data-anim="fade">
          {t('home.hero.eyebrow')}
        </p>
        <h1 ref={titleRef} id="hero-title" className={styles.title}>
          <Trans i18nKey="home.hero.title" components={{ accent: <span className={styles.accent} /> }} />
        </h1>
        <p className={styles.lead} data-anim="fade">
          {t('home.hero.lead')}
        </p>

        <div className={styles.actions} data-anim="fade">
          <Link className={button.primary} to={ROUTES.contact[locale]}>
            {t('home.hero.primary')}
          </Link>
          <Link className={button.ghost} to={ROUTES.services[locale]}>
            {t('home.hero.secondary')}
          </Link>
        </div>
      </div>

      <ul className={styles.facts}>
        {FACTS.map((fact) => (
          <li key={fact} data-anim="fade">
            <strong>{t(`home.hero.facts.${fact}.value`)}</strong>
            <span>{t(`home.hero.facts.${fact}.label`)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
