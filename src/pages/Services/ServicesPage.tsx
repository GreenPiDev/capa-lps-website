import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { gsap, MEDIA, useGSAP } from '../../animations/gsap';
import { parallaxImages, revealOnScroll } from '../../animations/reveal';
import { PageHero } from '../../components/layout/PageHero/PageHero';
import { Picture } from '../../components/ui/Picture';
import { ROUTES } from '../../content/navigation';
import { SERVICES } from '../../content/services';
import { getLocaleFromPathname } from '../../i18n/locale';
import { Closing } from '../../sections/Closing/Closing';
import styles from './ServicesPage.module.css';

export function ServicesPage() {
  const { t } = useTranslation();
  const locale = getLocaleFromPathname(useLocation().pathname);
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.matchMedia().add(MEDIA.motion, () => {
        parallaxImages();
        return revealOnScroll();
      });
    },
    { scope: rootRef },
  );

  return (
    <div ref={rootRef}>
      <PageHero
        eyebrow={t('pages.services.eyebrow')}
        title={t('pages.services.title')}
        lead={t('pages.services.lead')}
      />

      <ol className={styles.list}>
        {SERVICES.map(({ id, image }, index) => (
          <li key={id} data-reveal>
            <Link className={styles.row} to={ROUTES[id][locale]}>
              <div className={styles.frame}>
                <Picture
                  className={styles.image}
                  image={image}
                  alt=""
                  sizes="(min-width: 900px) 50vw, 100vw"
                  data-parallax-image
                />
              </div>
              <div className={styles.body}>
                <span className={styles.number} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <h2 className={styles.title}>{t(`services.${id}.title`)}</h2>
                <p className={styles.text}>{t(`services.${id}.summary`)}</p>
                <span className={styles.more}>
                  {t('home.services.view')}
                  <span aria-hidden="true">→</span>
                </span>
              </div>
            </Link>
          </li>
        ))}
      </ol>

      <Closing />
    </div>
  );
}
