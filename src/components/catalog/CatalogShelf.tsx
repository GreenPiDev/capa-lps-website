import { type ReactNode, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { gsap, MEDIA, MOTION, ScrollTrigger, useGSAP } from '../../animations/gsap';
import { onPageReveal } from '../../animations/pageGate';
import type { ShelfItem } from '../../content/citel';
import styles from './CatalogShelf.module.css';

// `CatalogShelf.module.css` içindeki sütun sayılarıyla uyumludur.
const COVER_SIZES = '(min-width: 1600px) 240px, (min-width: 900px) 280px, (min-width: 600px) 30vw, 45vw';
// İlk satırdaki kapaklar bekletilmeden indirilir.
const EAGER_COUNT = 4;

/** Birden fazla kataloğu olan sekmede kapaklar; her biri kendi kataloğunu açar. */
export function CatalogShelf({ items, heading }: { items: readonly ShelfItem[]; heading: ReactNode }) {
  const { t } = useTranslation();
  const rootRef = useRef<HTMLDivElement>(null);

  // Giriş: başlık yukarıdan iner, kapaklar görüş alanına girdikçe sırayla yükselir.
  useGSAP(
    (_context, contextSafe) => {
      if (!contextSafe) return;

      gsap.matchMedia().add(MEDIA.motion, () => {
        const cards = gsap.utils.toArray<HTMLElement>('[data-card]', rootRef.current);
        let triggers: ScrollTrigger[] = [];
        const intro = gsap.from('[data-intro] > *', {
          y: -48,
          autoAlpha: 0,
          duration: MOTION.slow,
          ease: MOTION.ease,
          stagger: MOTION.stagger,
          paused: true,
        });
        // `visibility` kullanılmaz; henüz görünmeyen kapak da klavyeyle odaklanabilir.
        gsap.set(cards, { y: 56, opacity: 0 });

        const show = contextSafe((batch: Element[]) => {
          gsap.to(batch, {
            y: 0,
            opacity: 1,
            duration: MOTION.slow,
            ease: MOTION.ease,
            stagger: MOTION.stagger,
            overwrite: true,
          });
        });
        const cancel = onPageReveal(() => {
          intro.play();
          triggers = ScrollTrigger.batch(cards, { start: 'top 96%', once: true, onEnter: show });
        });

        return () => {
          cancel();
          triggers.forEach((trigger) => trigger.kill());
          gsap.killTweensOf(cards);
        };
      });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className={styles.shelf}>
      <div className={styles.header} data-intro>
        {heading}
      </div>

      <ul className={styles.grid} aria-label={t('catalog.shelf.label')}>
        {items.map(({ slug, name, catalog }, index) => {
          const title = t(`catalog.citel.${slug}`);
          return (
            <li key={slug} className={styles.item} data-card>
              <Link className={styles.card} to={{ search: `?catalog=${slug}` }} data-slug={slug}>
                <span className={styles.cover}>
                  {/* Kapağın adı hemen altında yazar. */}
                  <img
                    {...catalog.pageImage(1)}
                    sizes={COVER_SIZES}
                    alt=""
                    loading={index < EAGER_COUNT ? 'eager' : 'lazy'}
                    decoding="async"
                  />
                  <span className={styles.badge} aria-hidden="true">
                    →
                  </span>
                </span>
                {/* Sayfa dilindeki başlık özgün adla aynıysa ad tekrarlanmaz. */}
                {title !== name && (
                  <span className={styles.name} lang="en">
                    {name}
                  </span>
                )}
                <span className={styles.title}>{title}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
