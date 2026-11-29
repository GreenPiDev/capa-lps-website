import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { addCurrent, PROCESS_HORIZONTAL, scrubCurrent } from '../../animations/current';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { parallaxImages, revealOnScroll, revealTitle } from '../../animations/reveal';
import { CurrentRail } from '../../components/ui/CurrentRail';
import { Picture } from '../../components/ui/Picture';
import { ROUTES } from '../../content/navigation';
import { FEATURED_SERVICES, OTHER_SERVICES } from '../../content/services';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './Services.module.css';

// `Services.module.css` içindeki üst üste binme kırılımıyla aynıdır.
const STACK = '(min-width: 900px) and (min-height: 640px)';

/** Hizmetler: geniş ekranda kartlar kaydırdıkça üst üste dizilir. */
export function Services() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MEDIA.motion, () => {
        parallaxImages();
        const cancelTitle = revealTitle(titleRef.current!, styles.line);
        const cancelReveal = revealOnScroll();
        return () => {
          cancelTitle();
          cancelReveal();
        };
      });

      // İletken: yatay süreçten gelen akım sol kenara döner ve aşağı iner.
      mm.add({ across: `${PROCESS_HORIZONTAL} and ${MEDIA.motion}`, motion: MEDIA.motion }, (context) => {
        const { across, motion } = context.conditions as Record<'across' | 'motion', boolean>;
        if (!motion) return;

        const root = rootRef.current!;
        const q = gsap.utils.selector(root);
        const [stub] = q('[data-current="stub"]');
        const [turn] = q('[data-current="turn"]');
        const [trunk] = q('[data-current="trunk"]');

        // Yatay süreçten gelen akım biraz daha iner, sola döner ve oradan devam eder.
        const turnEnd = () => `top+=${turn.offsetTop} 45%`;
        const cancels = [scrubCurrent(trunk, { trigger: root, start: across ? turnEnd : 'top 70%' })];

        if (across) {
          const corner = gsap.timeline({
            scrollTrigger: { trigger: root, start: 'top 70%', end: turnEnd, scrub: true },
          });
          cancels.push(addCurrent(corner, stub, { duration: 0.2 }), addCurrent(corner, turn));
        }

        return () => cancels.forEach((cancel) => cancel());
      });

      // Alttaki kart, üstüne gelen kart yaklaştıkça geri çekilir.
      mm.add(`${STACK} and ${MEDIA.motion}`, () => {
        const items = gsap.utils.toArray<HTMLElement>('[data-stack]');
        items.slice(0, -1).forEach((item, index) => {
          gsap.to(item.firstElementChild, {
            scale: 0.92 + index * 0.02,
            ease: 'none',
            scrollTrigger: { trigger: items[index + 1], start: 'top bottom', end: 'top 20%', scrub: true },
          });
        });
      });
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className={styles.services} aria-labelledby="services-title">
      <CurrentRail axis="down" className={styles.stub} name="stub" />
      <CurrentRail axis="left" className={styles.turn} name="turn" />
      <CurrentRail axis="down" className={styles.trunk} name="trunk" />

      <header className={styles.head}>
        <h2 ref={titleRef} id="services-title" className={styles.title}>
          {t('home.services.title')}
        </h2>
      </header>

      <ul className={styles.stack}>
        {FEATURED_SERVICES.map(({ id, image }) => (
          <li key={id} className={styles.item} data-stack>
            <Link className={styles.card} to={ROUTES[id][locale]}>
              <div className={styles.body}>
                <h3 className={styles.cardTitle}>{t(`services.${id}.title`)}</h3>
                <p className={styles.cardText}>{t(`services.${id}.summary`)}</p>
                <span className={styles.more}>
                  {t('home.services.view')}
                  <span aria-hidden="true">→</span>
                </span>
              </div>
              <div className={styles.frame}>
                <Picture
                  className={styles.image}
                  image={image}
                  alt={t(`services.${id}.imageAlt`)}
                  sizes="(min-width: 900px) 55vw, 100vw"
                  data-parallax-image
                />
              </div>
            </Link>
          </li>
        ))}
      </ul>

      <ul className={styles.others}>
        {OTHER_SERVICES.map((id) => (
          <li key={id} className={styles.other} data-reveal>
            <Link className={styles.otherLink} to={ROUTES[id][locale]}>
              <h3 className={styles.otherTitle}>{t(`services.${id}.title`)}</h3>
              <p>{t(`services.${id}.summary`)}</p>
              <span className={styles.otherMore}>
                {t('home.services.view')}
                <span aria-hidden="true">→</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
