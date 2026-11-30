import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { revealOnScroll } from '../../animations/reveal';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import { Picture } from '../../components/ui/Picture';
import { ROUTES } from '../../content/navigation';
import type { ResponsiveImage } from '../../content/images';
import { SERVICES } from '../../content/services';
import { getLocaleFromPathname } from '../../i18n/locale';
import styles from './ServicesPage.module.css';

/** Kart çerçevesinin oranı; CSS'teki `.frame` ile aynıdır. */
const CARD_RATIO = 16 / 9;

/** Çerçeveden geniş görsel kenarlarından kırpıldığı için, kırpılan oranda daha büyük kaynak istenir. */
function getSizes(variant: 'feature' | 'card', { width, height }: ResponsiveImage): string {
  if (variant === 'feature') return '(min-width: 900px) 58vw, 100vw';

  const scale = Math.max(1, width / height / CARD_RATIO);
  const vw = (share: number) => `${Math.round(share * scale)}vw`;
  return `(min-width: 1280px) ${vw(25)}, (min-width: 760px) ${vw(50)}, ${vw(100)}`;
}

export function ServicesPage() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, () => revealOnScroll());
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef} className={styles.page}>
      <PageHero title={t('pages.services.title')} lead={t('pages.services.lead')} compact />

      <ol className={styles.list}>
        {SERVICES.map(({ id, image, full }, index) => {
          // İlk hizmet bütünü anlatır. Görsel yalnızca ona ve firmanın görsel verdiği hizmetlere konur.
          const variant = index === 0 ? 'feature' : full ? 'card' : 'compact';

          return (
            <li key={id} className={styles[variant]} data-reveal>
              <Link className={styles.link} to={ROUTES[id][locale]}>
                {variant !== 'compact' && (
                  <div className={styles.frame}>
                    <Picture className={styles.image} image={image} alt="" sizes={getSizes(variant, image)} />
                  </div>
                )}
                <div className={styles.body}>
                  <div className={styles.meta} aria-hidden="true">
                    <span>{String(index + 1).padStart(2, '0')}</span>
                    {variant !== 'feature' && <span className={styles.arrow}>→</span>}
                  </div>
                  <h2 className={styles.title}>{t(`services.${id}.title`)}</h2>
                  <p className={styles.text}>{t(`services.${id}.summary`)}</p>
                  {variant === 'feature' && (
                    <span className={styles.more}>
                      {t('home.services.view')}
                      <span className={styles.arrow} aria-hidden="true">
                        →
                      </span>
                    </span>
                  )}
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
