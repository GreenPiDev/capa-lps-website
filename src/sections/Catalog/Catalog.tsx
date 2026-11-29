import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocation } from 'react-router';
import { addCurrent, scrubCurrent } from '../../animations/current';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import { Button } from '../../components/ui/Button';
import { CurrentRail } from '../../components/ui/CurrentRail';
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
        // İletken klemensten geçer, bir kol sayfa yelpazesinin altına ayrılır.
        const root = rootRef.current!;
        const q = gsap.utils.selector(root);
        const [trunk] = q('[data-current="trunk"]');
        const [branch] = q('[data-current="branch"]');
        const [clamp] = q('[data-clamp]');
        const [end] = q('[data-end]');
        root.dataset.live = 'true';

        // Alt bilgideki iletken, bu parçanın bittiği yerde (ekranın %90 hizası) başlar.
        const cancelTrunk = scrubCurrent(trunk, { trigger: root, end: 'bottom 90%' });
        const split = gsap.timeline({
          scrollTrigger: {
            trigger: clamp,
            // `clamp`: yüksek ekranlarda sayfa erken bitse de kol ucuna ulaşır.
            start: 'clamp(center 88%)',
            end: 'clamp(center 68%)',
            scrub: true,
            onUpdate: (self) => {
              clamp.toggleAttribute('data-lit', self.progress > 0);
              end.toggleAttribute('data-lit', self.progress === 1);
            },
          },
        });
        const cancelBranch = addCurrent(split, branch);
        const cancelReveal = revealOnScroll();

        return () => {
          cancelTrunk();
          cancelBranch();
          cancelReveal();
          delete root.dataset.live;
        };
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
      <CurrentRail axis="down" className={styles.trunk} name="trunk" />
      <CurrentRail axis="right" className={styles.branch} name="branch" />
      <span className={styles.clamp} data-clamp aria-hidden="true" />
      <span className={styles.end} data-end aria-hidden="true" />

      <div className={styles.text} data-reveal>
        <h2 id="catalog-title" className={styles.title}>
          {t('home.catalog.title')}
        </h2>
        <p className={styles.lead}>{t('home.catalog.text')}</p>
        <ul className={styles.categories}>
          {CATEGORIES.map((category) => (
            <li key={category}>{t(`home.catalog.categories.${category}`)}</li>
          ))}
        </ul>
        <Button to={ROUTES.products[locale]}>
          {t('home.catalog.action')}
        </Button>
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
