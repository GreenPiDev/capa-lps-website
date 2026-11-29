import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import button from '../../components/ui/Button.module.css';
import eyebrow from '../../components/ui/Eyebrow.module.css';
import { Picture } from '../../components/ui/Picture';
import { catalogImage } from '../../content/images';
import { ROUTES } from '../../content/navigation';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './Catalog.module.css';

const CATEGORIES = ['connectors', 'earthing', 'protection'] as const;
// Yelpazede ortadaki sayfa en üstte durur.
const PAGES = [
  { index: 2, shift: -52, angle: -9 },
  { index: 3, shift: 52, angle: 9 },
  { index: 1, shift: 0, angle: 0 },
] as const;

/** Katalog tanıtımı: kaydırdıkça açılan sayfa yelpazesi. */
export function Catalog() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(MEDIA.motion, () => {
        gsap.utils.toArray<HTMLElement>('[data-page]').forEach((page) => {
          gsap.fromTo(
            page,
            { xPercent: 0, rotation: 0, y: 60 },
            {
              xPercent: Number(page.dataset.shift),
              rotation: Number(page.dataset.angle),
              y: 0,
              ease: 'none',
              scrollTrigger: { trigger: '[data-fan]', start: 'top bottom', end: 'center 55%', scrub: true },
            },
          );
        });
        return revealOnScroll();
      });

      // Hareket azaltılmışsa yelpaze açık hâliyle durur.
      mm.add(MEDIA.reduced, () => {
        gsap.utils.toArray<HTMLElement>('[data-page]').forEach((page) => {
          gsap.set(page, { xPercent: Number(page.dataset.shift), rotation: Number(page.dataset.angle) });
        });
      });
    },
    { scope: rootRef },
  );

  return (
    <section ref={rootRef} className={styles.catalog} aria-labelledby="catalog-title">
      <div className={styles.text} data-reveal>
        <p className={eyebrow.eyebrow}>{t('home.catalog.eyebrow')}</p>
        <h2 id="catalog-title" className={styles.title}>
          {t('home.catalog.title')}
        </h2>
        <p className={styles.lead}>{t('home.catalog.text')}</p>
        <ul className={styles.categories}>
          {CATEGORIES.map((category) => (
            <li key={category}>{t(`home.catalog.categories.${category}`)}</li>
          ))}
        </ul>
        <Link className={button.primary} to={ROUTES.products[locale]}>
          {t('home.catalog.action')}
        </Link>
      </div>

      <div className={styles.fan} data-fan>
        {PAGES.map(({ index, shift, angle }) => (
          <div key={index} className={styles.page} data-page data-shift={shift} data-angle={angle}>
            <Picture
              image={catalogImage(locale, index)}
              alt={t('home.catalog.pageAlt', { number: index })}
              sizes="(min-width: 900px) 320px, 52vw"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
